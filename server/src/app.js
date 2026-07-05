import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { parse as parseCsv } from 'csv-parse/sync';
import { getDb } from './db.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://localhost:5001')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) return callback(null, true);
    return callback(null, true);
  },
}));
app.use(express.json());

const safeNumber = (value) => Number(value || 0);
const jwtSecret = process.env.JWT_SECRET || 'property-sov-dev-secret';
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 } });
const uploadedDocuments = new Map();

function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value || 0));
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value || 0));
}

function summarizeRows(rows, limit = 5) {
  return rows.slice(0, limit).map((row, index) => {
    const entries = Object.entries(row)
      .slice(0, 6)
      .map(([key, value]) => `${key}: ${value}`)
      .join(' · ');
    return `${index + 1}. ${entries}`;
  }).join('\n');
}

function buildSharedFilter(query) {
  const filter = {};
  const state = String(query.state || '').trim();
  const occupancy = String(query.occupancy || '').trim();
  const construction = String(query.construction || '').trim();
  if (state) filter.state = state;
  if (occupancy) filter.occupancy = occupancy;
  if (construction) filter.construction_type = construction;
  return filter;
}

function applyDemoMode(filter, query) {
  const demoMode = String(query.demoMode || 'all').trim();
  if (demoMode === 'real') filter.is_demo_seed = { $ne: true };
  if (demoMode === 'demo') filter.is_demo_seed = true;
  return demoMode;
}

function applyCountryFilter(filter, query, field = 'address.country') {
  const country = String(query.country || '').trim();
  if (country) filter[field] = country;
  return country;
}

async function getCountryScopedContext(db, query) {
  const locationFilter = {};
  const demoMode = applyDemoMode(locationFilter, query);
  const country = applyCountryFilter(locationFilter, query);

  if (!country) {
    return {
      country: '',
      demoMode,
      locationFilter,
      sovIds: null,
      clientIds: null,
      policyNumbers: null,
    };
  }

  const locations = await db.collection('sov_locations').find(
    locationFilter,
    { projection: { sov_id: 1 } }
  ).toArray();

  const sovIds = [...new Set(locations.map((item) => item.sov_id).filter(Boolean))];
  const policies = sovIds.length
    ? await db.collection('policies').find(
      { sov_id: { $in: sovIds } },
      { projection: { policy_number: 1, client_id: 1 } }
    ).toArray()
    : [];
  const clientIds = [...new Set(policies.map((item) => item.client_id).filter((value) => value !== undefined && value !== null))];
  const policyNumbers = [...new Set(policies.map((item) => item.policy_number).filter(Boolean))];

  return {
    country,
    demoMode,
    locationFilter,
    sovIds,
    clientIds,
    policyNumbers,
  };
}

function parseUploadedFile(file) {
  const filename = file.originalname || 'uploaded-file';
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  const textContent = file.buffer.toString('utf8');

  if (extension === 'json') {
    const parsed = JSON.parse(textContent);
    return {
      summary: `JSON file uploaded with ${Array.isArray(parsed) ? parsed.length : Object.keys(parsed || {}).length} top-level item(s).`,
      preview: JSON.stringify(parsed, null, 2).slice(0, 6000),
      structured: parsed,
    };
  }

  if (extension === 'csv') {
    const records = parseCsv(textContent, { columns: true, skip_empty_lines: true });
    return {
      summary: `CSV file uploaded with ${records.length} row(s) and ${Object.keys(records[0] || {}).length} column(s).`,
      preview: JSON.stringify(records.slice(0, 20), null, 2).slice(0, 6000),
      structured: records,
    };
  }

  if (extension === 'txt') {
    return {
      summary: `Text file uploaded with ${textContent.length} characters.`,
      preview: textContent.slice(0, 6000),
      structured: null,
    };
  }

  throw new Error('Unsupported file type. Please upload .txt, .csv, or .json files.');
}

function buildSyntheticCopeRecord(loc, index = 0) {
  const buildingAge = new Date().getFullYear() - (loc.year_built || 2000);
  const roofAge = Math.max(1, ((buildingAge + index * 3) % 25) + 1);
  const copeScore = Number((100
    - Math.min(buildingAge, 50) * 0.7
    - (loc.protection_class || 5) * 3
    + (loc.sprinklered ? 8 : -6)
    - Math.min(roofAge, 30) * 0.5
    + (loc.distance_to_fire_station ? Math.max(0, 8 - loc.distance_to_fire_station) : 0)
  ).toFixed(2));

  return {
    location_id: loc._id,
    sov_id: loc.sov_id,
    building_name: loc.building_name,
    state: loc.address?.state,
    country: loc.address?.country || 'USA',
    occupancy: loc.occupancy,
    construction_type: loc.construction_type,
    year_built: loc.year_built,
    building_age: buildingAge,
    roof_age: roofAge,
    electrical_update_year: 2005 + (index % 18),
    plumbing_update_year: 2006 + (index % 17),
    hvac_update_year: 2007 + (index % 16),
    sprinklered: !!loc.sprinklered,
    fire_alarm_monitoring: ['Central Station', 'Local Alarm', 'None'][index % 3],
    burglar_alarm: ['Monitored', 'Local', 'None'][index % 3],
    construction_quality: ['Superior', 'Standard', 'Aging'][index % 3],
    maintenance_score: Number((68 + (index % 24) * 1.1).toFixed(2)),
    protection_class: loc.protection_class || 5,
    distance_to_fire_station: loc.distance_to_fire_station || 5,
    distance_to_hydrant: 200 + index * 37,
    cope_score: copeScore,
    underwriting_tier: copeScore >= 82 ? 'Preferred' : copeScore >= 68 ? 'Standard' : 'Challenged',
  };
}

function buildSyntheticCatRecord(loc, index = 0) {
  const wildfire = Number((20 + (index * 7) % 70).toFixed(2));
  const hurricane = Number((18 + (index * 9) % 72).toFixed(2));
  const flood = Number((24 + (index * 11) % 68).toFixed(2));
  const convectiveStorm = Number((16 + (index * 5) % 74).toFixed(2));
  const earthquake = Number((12 + (index * 6) % 60).toFixed(2));
  const overallCatScore = Number(((wildfire + hurricane + flood + convectiveStorm + earthquake) / 5).toFixed(2));
  const tiv = loc.values?.total_insured_value || 0;

  return {
    location_id: loc._id,
    sov_id: loc.sov_id,
    building_name: loc.building_name,
    state: loc.address?.state,
    country: loc.address?.country || 'USA',
    coordinates: { latitude: loc.address?.latitude, longitude: loc.address?.longitude },
    tiv,
    peril_scores: {
      wildfire,
      hurricane,
      flood,
      convective_storm: convectiveStorm,
      earthquake,
    },
    probable_max_loss: {
      '100yr': Number((tiv * (0.08 + (index % 4) * 0.03)).toFixed(2)),
      '250yr': Number((tiv * (0.16 + (index % 4) * 0.05)).toFixed(2)),
      '500yr': Number((tiv * (0.24 + (index % 4) * 0.07)).toFixed(2)),
    },
    flood_zone: loc.flood_zone,
    wind_zone: loc.wind_zone,
    nearest_coast_miles: Number((15 + index * 4.5).toFixed(2)),
    fault_distance_miles: Number((20 + index * 6.25).toFixed(2)),
    overall_cat_score: overallCatScore,
    cat_band: overallCatScore >= 75 ? 'Severe' : overallCatScore >= 55 ? 'Elevated' : 'Moderate',
  };
}

function fakeWorldCountryFallback() {
  return [
    { _id: 'USA', locations: 88, tiv: 312000000 },
    { _id: 'Canada', locations: 41, tiv: 198000000 },
    { _id: 'United Kingdom', locations: 38, tiv: 176000000 },
    { _id: 'Germany', locations: 36, tiv: 168000000 },
    { _id: 'France', locations: 33, tiv: 151000000 },
    { _id: 'Japan', locations: 31, tiv: 142000000 },
    { _id: 'Australia', locations: 29, tiv: 133000000 },
    { _id: 'India', locations: 27, tiv: 124000000 },
    { _id: 'Brazil', locations: 25, tiv: 115000000 },
    { _id: 'Mexico', locations: 23, tiv: 106000000 },
    { _id: 'Spain', locations: 21, tiv: 98000000 },
    { _id: 'Italy', locations: 19, tiv: 91000000 },
    { _id: 'Netherlands', locations: 18, tiv: 84000000 },
    { _id: 'Singapore', locations: 16, tiv: 76000000 },
    { _id: 'UAE', locations: 14, tiv: 69000000 },
    { _id: 'South Africa', locations: 12, tiv: 62000000 },
    { _id: 'Belgium', locations: 12, tiv: 59000000 },
    { _id: 'Switzerland', locations: 11, tiv: 57000000 },
    { _id: 'Norway', locations: 10, tiv: 53000000 },
    { _id: 'Ireland', locations: 9, tiv: 49000000 },
    { _id: 'South Korea', locations: 9, tiv: 47000000 },
    { _id: 'China', locations: 9, tiv: 45000000 },
    { _id: 'Hong Kong', locations: 8, tiv: 43000000 },
    { _id: 'Malaysia', locations: 8, tiv: 41000000 },
    { _id: 'Philippines', locations: 7, tiv: 37000000 },
    { _id: 'Pakistan', locations: 6, tiv: 32000000 },
  ];
}

function createToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role || 'user',
      fullName: user.full_name || user.fullName || user.username,
    },
    jwtSecret,
    { expiresIn: '8h' }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    req.user = jwt.verify(token, jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

app.get('/api/health', async (req, res, next) => {
  try {
    const db = await getDb();
    const ping = await db.command({ ping: 1 });
    res.json({ ok: true, database: db.databaseName, ping: ping.ok });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const db = await getDb();
    const user = await db.collection('users').findOne({ email: String(email).toLowerCase().trim() });

    if (!user?.password_hash) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isValid = await bcrypt.compare(String(password), user.password_hash);

    if (!isValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.is_active === false) {
      return res.status(403).json({ message: 'This user account is inactive' });
    }

    const token = createToken(user);

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        fullName: user.full_name || user.fullName || user.username,
        role: user.role || 'user',
      },
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/chat/upload', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file.' });
    }

    const parsed = parseUploadedFile(req.file);
    const documentId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    uploadedDocuments.set(documentId, {
      owner: req.user.sub,
      filename: req.file.originalname,
      ...parsed,
      createdAt: Date.now(),
    });

    res.json({
      documentId,
      filename: req.file.originalname,
      summary: parsed.summary,
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/chat', requireAuth, async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim();
    const documentId = String(req.body?.documentId || '').trim();

    if (!message) {
      return res.status(400).json({ message: 'Chat message is required' });
    }

    const db = await getDb();
    const text = message.toLowerCase();

    if (documentId) {
      const uploaded = uploadedDocuments.get(documentId);

      if (!uploaded || uploaded.owner !== req.user.sub) {
        return res.status(404).json({ message: 'Uploaded document not found for this session.' });
      }

      if (uploaded.structured && Array.isArray(uploaded.structured)) {
        const firstRow = uploaded.structured[0] || {};
        const columns = Object.keys(firstRow);

        return res.json({
          answer: `${uploaded.summary}\n\nDetected columns: ${columns.join(', ') || 'N/A'}\n\nPreview rows:\n${summarizeRows(uploaded.structured)}`,
          data: uploaded.structured.slice(0, 5),
        });
      }

      return res.json({
        answer: `${uploaded.summary}\n\nPreview:\n${uploaded.preview.slice(0, 1200)}`,
        data: { filename: uploaded.filename },
      });
    }

    if (text.includes('top') && text.includes('state')) {
      const states = await db.collection('sov_locations').aggregate([
        { $group: { _id: '$address.state', locations: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray();

      return res.json({
        answer: `Top states by total insured value are ${states.map((state) => `${state._id} (${formatMoney(state.tiv)})`).join(', ')}.`,
        data: states,
      });
    }

    if (text.includes('total insured') || text.includes('tiv')) {
      const [result] = await db.collection('sov_locations').aggregate([
        { $group: { _id: null, total: { $sum: '$values.total_insured_value' }, locations: { $sum: 1 } } },
      ]).toArray();

      return res.json({
        answer: `The portfolio total insured value is ${formatMoney(result?.total)} across ${formatNumber(result?.locations)} SOV locations.`,
        data: result,
      });
    }

    if (text.includes('claims') && text.includes('status')) {
      const claims = await db.collection('claims').aggregate([
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$claim_amount' } } },
        { $sort: { count: -1 } },
      ]).toArray();

      return res.json({
        answer: `Claims by status: ${claims.map((claim) => `${claim._id}: ${formatNumber(claim.count)} claims / ${formatMoney(claim.amount)}`).join('; ')}.`,
        data: claims,
      });
    }

    if (text.includes('policies') && (text.includes('line') || text.includes('business') || text.includes('lob'))) {
      const lines = await db.collection('policies').aggregate([
        { $group: { _id: '$line_of_business', count: { $sum: 1 }, premium: { $sum: '$coverage.annual_premium' } } },
        { $sort: { premium: -1 } },
      ]).toArray();

      return res.json({
        answer: `Policies by line of business: ${lines.map((line) => `${line._id}: ${formatNumber(line.count)} policies / ${formatMoney(line.premium)} premium`).join('; ')}.`,
        data: lines,
      });
    }

    if (text.includes('premium')) {
      const [result] = await db.collection('policies').aggregate([
        { $group: { _id: null, total: { $sum: '$coverage.annual_premium' }, policies: { $sum: 1 } } },
      ]).toArray();

      return res.json({
        answer: `The total annual premium is ${formatMoney(result?.total)} across ${formatNumber(result?.policies)} policies.`,
        data: result,
      });
    }

    if (text.includes('clients')) {
      const count = await db.collection('clients').estimatedDocumentCount();
      return res.json({ answer: `There are ${formatNumber(count)} clients in the portfolio.`, data: { count } });
    }

    if (text.includes('locations') || text.includes('sov')) {
      const stateMatch = message.match(/\b(AL|AK|AZ|AR|CA|CO|CT|DC|DE|FL|GA|HI|IA|ID|IL|IN|KS|KY|LA|MA|MD|ME|MI|MN|MO|MS|MT|NC|ND|NE|NH|NJ|NM|NV|NY|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VA|VT|WA|WI|WV|WY)\b/i);
      const filter = stateMatch ? { 'address.state': stateMatch[1].toUpperCase() } : {};
      const count = await db.collection('sov_locations').countDocuments(filter);
      const [value] = await db.collection('sov_locations').aggregate([
        { $match: filter },
        { $group: { _id: null, tiv: { $sum: '$values.total_insured_value' } } },
      ]).toArray();

      return res.json({
        answer: stateMatch
          ? `${stateMatch[1].toUpperCase()} has ${formatNumber(count)} SOV locations with ${formatMoney(value?.tiv)} in total insured value.`
          : `There are ${formatNumber(count)} SOV locations in the portfolio.`,
        data: { count, tiv: value?.tiv || 0, state: stateMatch?.[1]?.toUpperCase() },
      });
    }

    if (text.includes('occupancy')) {
      const occupancies = await db.collection('sov_locations').aggregate([
        { $group: { _id: '$occupancy', count: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray();

      return res.json({
        answer: `Top occupancies by insured value are ${occupancies.map((item) => `${item._id} (${formatMoney(item.tiv)})`).join(', ')}.`,
        data: occupancies,
      });
    }

    return res.json({
      answer: 'I can answer portfolio questions about total insured value, premiums, clients, SOV locations, top states, claims by status, policies by line of business, and top occupancies.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/dashboard', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const context = await getCountryScopedContext(db, req.query);
    const { country, demoMode, locationFilter, sovIds, clientIds } = context;
    const policyFilter = sovIds ? { sov_id: { $in: sovIds } } : {};
    const claimFilter = clientIds ? { client_id: { $in: clientIds } } : {};
    const clientFilter = clientIds ? { _id: { $in: clientIds } } : {};

    const [clients, policies, locations, claims, carriers, premiumAgg, tivAgg, topStates, lobBreakdown, claimStatus] = await Promise.all([
      db.collection('clients').countDocuments(clientFilter),
      db.collection('policies').countDocuments(policyFilter),
      db.collection('sov_locations').countDocuments(locationFilter),
      db.collection('claims').countDocuments(claimFilter),
      country ? db.collection('policies').distinct('carrier_id', policyFilter).then((ids) => ids.filter(Boolean).length) : db.collection('carriers').estimatedDocumentCount(),
      db.collection('policies').aggregate([
        { $match: policyFilter },
        { $group: { _id: null, total: { $sum: '$coverage.annual_premium' } } },
      ]).toArray(),
      db.collection('sov_locations').aggregate([{ $match: locationFilter }, { $group: { _id: null, total: { $sum: '$values.total_insured_value' } } }]).toArray(),
      db.collection('sov_locations').aggregate([
        { $match: locationFilter },
        { $group: { _id: '$address.state', count: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 8 },
      ]).toArray(),
      db.collection('policies').aggregate([
        { $match: policyFilter },
        { $group: { _id: '$line_of_business', count: { $sum: 1 }, premium: { $sum: '$coverage.annual_premium' } } },
        { $sort: { premium: -1 } },
        { $limit: 6 },
      ]).toArray(),
      db.collection('claims').aggregate([
        { $match: claimFilter },
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$claim_amount' } } },
        { $sort: { count: -1 } },
      ]).toArray(),
    ]);

    res.json({
      totals: {
        clients,
        policies,
        locations,
        claims,
        carriers,
        annualPremium: safeNumber(premiumAgg[0]?.total),
        totalInsuredValue: safeNumber(tivAgg[0]?.total),
      },
      topStates,
      lobBreakdown,
      claimStatus,
      metadata: {
        scopedToCountry: Boolean(country),
        selectedCountry: country || 'All countries',
        linkedSovCount: sovIds?.length || 0,
        linkedClientCount: clientIds?.length || 0,
      },
      country,
      demoMode,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/map-states', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const filter = {};
    const demoMode = applyDemoMode(filter, req.query);
    const country = applyCountryFilter(filter, req.query);
    let states = await db.collection('sov_locations').aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$address.state',
          count: { $sum: 1 },
          tiv: { $sum: '$values.total_insured_value' },
        },
      },
      { $sort: { _id: 1 } },
    ]).toArray();

    if (!states.length && country) {
      const syntheticLocations = await db.collection('sov_locations')
        .find({ 'address.country': country }, { projection: { address: 1, values: 1 } })
        .sort({ 'values.total_insured_value': -1 })
        .limit(200)
        .toArray();

      states = Object.values(syntheticLocations.reduce((acc, loc) => {
        const state = loc.address?.state || 'N/A';
        acc[state] ||= { _id: state, count: 0, tiv: 0 };
        acc[state].count += 1;
        acc[state].tiv += Number(loc.values?.total_insured_value || 0);
        return acc;
      }, {})).sort((a, b) => a._id.localeCompare(b._id));
    }

    res.json({ demoMode, country, states });
  } catch (error) {
    next(error);
  }
});

app.get('/api/properties', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const filter = { type: 'showcase-property' };
    const country = String(req.query.country || '').trim();
    if (country) filter.country = country;
    let properties = await db.collection('property').find(filter).sort({ totalInsuredValue: -1 }).toArray();

    if (country && properties.length === 0) {
      const locationFallback = await db.collection('sov_locations')
        .find(
          { 'address.country': country },
          {
            projection: {
              _id: 1,
              building_name: 1,
              occupancy: 1,
              construction_type: 1,
              year_built: 1,
              num_stories: 1,
              square_footage: 1,
              flood_zone: 1,
              wind_zone: 1,
              address: 1,
              values: 1,
            },
          }
        )
        .sort({ 'values.total_insured_value': -1 })
        .limit(6)
        .toArray();

      properties = locationFallback.map((location, index) => ({
        _id: `fallback-${country}-${location._id}`,
        type: 'showcase-property-fallback',
        country,
        name: location.building_name || `${country} Scheduled Property ${index + 1}`,
        city: location.address?.city || 'Unknown',
        state: location.address?.state || 'N/A',
        address: location.address?.street || 'Unknown address',
        occupancy: location.occupancy || 'Mixed Commercial',
        construction: location.construction_type || 'Standard',
        yearBuilt: location.year_built || 2000,
        stories: location.num_stories || 1,
        squareFeet: location.square_footage || 0,
        totalInsuredValue: location.values?.total_insured_value || 0,
        annualPremium: Number(((location.values?.total_insured_value || 0) * 0.0065).toFixed(2)),
        riskScore: Math.max(62, 92 - index * 4),
        floodZone: location.flood_zone || 'N/A',
        windZone: location.wind_zone || 'Standard',
        imageGradient: ['linear-gradient(135deg,#1d4ed8,#06b6d4)','linear-gradient(135deg,#7c3aed,#ec4899)','linear-gradient(135deg,#065f46,#10b981)','linear-gradient(135deg,#9a3412,#f59e0b)','linear-gradient(135deg,#0f172a,#334155)','linear-gradient(135deg,#4338ca,#22c55e)'][index % 6],
      }));
    }

    res.json(properties);
  } catch (error) {
    next(error);
  }
});

app.get('/api/countries', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const filter = {};
    const demoMode = applyDemoMode(filter, req.query);
    let countries = await db.collection('sov_locations').aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$address.country',
          locations: { $sum: 1 },
          tiv: { $sum: '$values.total_insured_value' },
        },
      },
      { $sort: { locations: -1 } },
    ]).toArray();

    if (!countries.length) {
      countries = fakeWorldCountryFallback();
    }

    res.json(countries.map((country) => ({
      code: country._id || 'Unknown',
      name: country._id || 'Unknown',
      locations: country.locations,
      tiv: country.tiv,
      demoMode,
    })));
  } catch (error) {
    next(error);
  }
});

app.get('/api/insights', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const filter = {};
    const demoMode = applyDemoMode(filter, req.query);
    const country = applyCountryFilter(filter, req.query);
    const context = await getCountryScopedContext(db, req.query);
    const claimFilter = context.clientIds ? { client_id: { $in: context.clientIds } } : {};
    const renewalPolicyFilter = context.sovIds ? { policy_id: { $in: await db.collection('policies').distinct('_id', { sov_id: { $in: context.sovIds } }) } } : {};
    const [tivAgg, topStates, claimStatuses, constructionTypes, floodZones, renewals] = await Promise.all([
      db.collection('sov_locations').aggregate([
        { $match: filter },
        { $group: { _id: null, tiv: { $sum: '$values.total_insured_value' }, locations: { $sum: 1 } } },
      ]).toArray(),
      db.collection('sov_locations').aggregate([
        { $match: filter },
        { $group: { _id: '$address.state', tiv: { $sum: '$values.total_insured_value' }, locations: { $sum: 1 } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection('claims').aggregate([
        { $match: claimFilter },
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$claim_amount' } } },
        { $sort: { amount: -1 } },
      ]).toArray(),
      db.collection('sov_locations').aggregate([
        { $match: filter },
        { $group: { _id: '$construction_type', locations: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection('sov_locations').aggregate([
        { $match: filter },
        { $group: { _id: '$flood_zone', locations: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection('renewals').aggregate([
        { $match: renewalPolicyFilter },
        { $group: { _id: '$status', count: { $sum: 1 }, premium: { $sum: '$renewed_premium' } } },
        { $sort: { count: -1 } },
      ]).toArray(),
    ]);

    const totalTiv = tivAgg[0]?.tiv || 0;
    const topState = topStates[0];
    const concentrationPct = topState && totalTiv ? (topState.tiv / totalTiv) * 100 : 0;
    const openClaims = claimStatuses.find((claim) => claim._id === 'Open');
    const underReviewClaims = claimStatuses.find((claim) => claim._id === 'Under Review');
    const topConstruction = constructionTypes[0];
    const topFloodZone = floodZones[0];

    res.json({
      generatedAt: new Date().toISOString(),
      cards: [
        {
          type: 'Exposure concentration',
          severity: concentrationPct > 10 ? 'High' : 'Moderate',
          title: `${topState?._id || 'N/A'} leads state exposure`,
          value: `${formatMoney(topState?.tiv)} · ${concentrationPct.toFixed(1)}% of portfolio TIV`,
          recommendation: 'Review CAT accumulation, reinsurance appetite, and underwriting guidelines for top exposure states.',
        },
        {
          type: 'Claims operations',
          severity: (openClaims?.count || 0) + (underReviewClaims?.count || 0) > 3000 ? 'High' : 'Moderate',
          title: 'Open and under-review claim inventory',
          value: `${formatNumber((openClaims?.count || 0) + (underReviewClaims?.count || 0))} claims · ${formatMoney((openClaims?.amount || 0) + (underReviewClaims?.amount || 0))}`,
          recommendation: 'Prioritize claim triage for high-severity open and under-review claims.',
        },
        {
          type: 'Construction exposure',
          severity: 'Monitor',
          title: `${topConstruction?._id || 'Unknown'} is the largest construction segment`,
          value: `${formatMoney(topConstruction?.tiv)} across ${formatNumber(topConstruction?.locations)} locations`,
          recommendation: 'Compare construction mix against loss history and protection characteristics.',
        },
        {
          type: 'Flood zone exposure',
          severity: 'Monitor',
          title: `${topFloodZone?._id || 'Unknown'} has the largest flood-zone TIV`,
          value: `${formatMoney(topFloodZone?.tiv)} across ${formatNumber(topFloodZone?.locations)} locations`,
          recommendation: 'Validate flood limits, deductibles, and location-level flood controls.',
        },
      ],
      topStates,
      claimStatuses,
      constructionTypes,
      floodZones,
      renewals,
      metadata: {
        scopedToCountry: Boolean(country),
        selectedCountry: country || 'All countries',
      },
      country,
      demoMode,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/cope-overview', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const filter = buildSharedFilter(req.query);
    const demoMode = applyDemoMode(filter, req.query);
    applyCountryFilter(filter, req.query, 'country');
    let [summary, tiers, construction, topRisk] = await Promise.all([
      db.collection('cope_models').aggregate([
        { $match: filter },
        { $group: { _id: null, avgCopeScore: { $avg: '$cope_score' }, totalLocations: { $sum: 1 }, avgMaintenance: { $avg: '$maintenance_score' } } },
      ]).toArray(),
      db.collection('cope_models').aggregate([
        { $match: filter },
        { $group: { _id: '$underwriting_tier', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]).toArray(),
      db.collection('cope_models').aggregate([
        { $match: filter },
        { $group: { _id: '$construction_type', count: { $sum: 1 }, avgCope: { $avg: '$cope_score' } } },
        { $sort: { avgCope: 1 } },
        { $limit: 6 },
      ]).toArray(),
      db.collection('cope_models').find({ ...filter, underwriting_tier: 'Challenged' }).sort({ cope_score: 1 }).limit(10).toArray(),
    ]);

    if (!summary.length || !(summary[0]?.totalLocations > 0)) {
      const locationFilter = {};
      applyDemoMode(locationFilter, req.query);
      applyCountryFilter(locationFilter, req.query);
      const sourceLocations = await db.collection('sov_locations')
        .find(locationFilter, {
          projection: {
            _id: 1,
            sov_id: 1,
            building_name: 1,
            occupancy: 1,
            construction_type: 1,
            year_built: 1,
            address: 1,
            values: 1,
            protection_class: 1,
            sprinklered: 1,
            distance_to_fire_station: 1,
            flood_zone: 1,
            wind_zone: 1,
          },
        })
        .sort({ 'values.total_insured_value': -1 })
        .limit(40)
        .toArray();

      const synthetic = sourceLocations.map((loc, index) => buildSyntheticCopeRecord(loc, index));
      const avgCopeScore = synthetic.length ? synthetic.reduce((sum, item) => sum + item.cope_score, 0) / synthetic.length : 0;
      const avgMaintenance = synthetic.length ? synthetic.reduce((sum, item) => sum + item.maintenance_score, 0) / synthetic.length : 0;
      summary = [{ _id: null, avgCopeScore, totalLocations: synthetic.length, avgMaintenance }];
      tiers = Object.values(synthetic.reduce((acc, item) => {
        acc[item.underwriting_tier] ||= { _id: item.underwriting_tier, count: 0 };
        acc[item.underwriting_tier].count += 1;
        return acc;
      }, {})).sort((a, b) => b.count - a.count);
      construction = Object.values(synthetic.reduce((acc, item) => {
        acc[item.construction_type] ||= { _id: item.construction_type, count: 0, totalCope: 0 };
        acc[item.construction_type].count += 1;
        acc[item.construction_type].totalCope += item.cope_score;
        return acc;
      }, {})).map((item) => ({ ...item, avgCope: item.totalCope / item.count })).sort((a, b) => a.avgCope - b.avgCope).slice(0, 6);
      topRisk = synthetic.filter((item) => item.underwriting_tier === 'Challenged').sort((a, b) => a.cope_score - b.cope_score).slice(0, 10);
    }

    res.json({
      summary: summary[0] || { avgCopeScore: 0, totalLocations: 0, avgMaintenance: 0 },
      tiers,
      construction,
      topRisk,
      filter,
      demoMode,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/cat-overview', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const filter = buildSharedFilter(req.query);
    const demoMode = applyDemoMode(filter, req.query);
    applyCountryFilter(filter, req.query, 'country');
    const peril = String(req.query.peril || 'overall').trim();
    const perilField = peril === 'overall' ? '$overall_cat_score' : `$peril_scores.${peril}`;
    const wildfireFactor = Number(req.query.wildfireFactor || 1);
    const floodFactor = Number(req.query.floodFactor || 1);
    const hurricaneFactor = Number(req.query.hurricaneFactor || 1);
    const earthquakeFactor = Number(req.query.earthquakeFactor || 1);
    let [summary, bands, perilHotspots, topCatLocations] = await Promise.all([
      db.collection('cat_analysis').aggregate([
        { $match: filter },
        { $group: { _id: null, avgCatScore: { $avg: '$overall_cat_score' }, totalTiv: { $sum: '$tiv' }, totalLocations: { $sum: 1 } } },
      ]).toArray(),
      db.collection('cat_analysis').aggregate([
        { $match: filter },
        { $group: { _id: '$cat_band', count: { $sum: 1 }, tiv: { $sum: '$tiv' } } },
        { $sort: { tiv: -1 } },
      ]).toArray(),
      db.collection('cat_analysis').aggregate([
        { $match: filter },
        { $group: { _id: '$state', avgCat: { $avg: perilField }, tiv: { $sum: '$tiv' } } },
        { $sort: { avgCat: -1 } },
        { $limit: 8 },
      ]).toArray(),
      db.collection('cat_analysis').find(filter).sort(peril === 'overall' ? { overall_cat_score: -1 } : { [`peril_scores.${peril}`]: -1 }).limit(10).toArray(),
    ]);

    if (!summary.length || !(summary[0]?.totalLocations > 0)) {
      const locationFilter = {};
      applyDemoMode(locationFilter, req.query);
      applyCountryFilter(locationFilter, req.query);
      const sourceLocations = await db.collection('sov_locations')
        .find(locationFilter, {
          projection: {
            _id: 1,
            sov_id: 1,
            building_name: 1,
            address: 1,
            values: 1,
            flood_zone: 1,
            wind_zone: 1,
          },
        })
        .sort({ 'values.total_insured_value': -1 })
        .limit(40)
        .toArray();

      const synthetic = sourceLocations.map((loc, index) => buildSyntheticCatRecord(loc, index));
      const avgCatScore = synthetic.length ? synthetic.reduce((sum, item) => sum + item.overall_cat_score, 0) / synthetic.length : 0;
      const totalTiv = synthetic.reduce((sum, item) => sum + item.tiv, 0);
      summary = [{ _id: null, avgCatScore, totalTiv, totalLocations: synthetic.length }];
      bands = Object.values(synthetic.reduce((acc, item) => {
        acc[item.cat_band] ||= { _id: item.cat_band, count: 0, tiv: 0 };
        acc[item.cat_band].count += 1;
        acc[item.cat_band].tiv += item.tiv;
        return acc;
      }, {})).sort((a, b) => b.tiv - a.tiv);
      perilHotspots = Object.values(synthetic.reduce((acc, item) => {
        const metric = peril === 'overall' ? item.overall_cat_score : item.peril_scores[peril] || 0;
        acc[item.state] ||= { _id: item.state, scores: [], tiv: 0 };
        acc[item.state].scores.push(metric);
        acc[item.state].tiv += item.tiv;
        return acc;
      }, {})).map((item) => ({ _id: item._id, avgCat: item.scores.reduce((sum, value) => sum + value, 0) / item.scores.length, tiv: item.tiv })).sort((a, b) => b.avgCat - a.avgCat).slice(0, 8);
      topCatLocations = synthetic.sort((a, b) => (peril === 'overall' ? b.overall_cat_score - a.overall_cat_score : (b.peril_scores[peril] || 0) - (a.peril_scores[peril] || 0))).slice(0, 10);
    }

    const scenario = await db.collection('cat_analysis').aggregate([
      { $match: filter },
      {
        $project: {
          tiv: 1,
          scenarioPml100: {
            $add: [
              { $multiply: ['$probable_max_loss.100yr', wildfireFactor] },
              { $multiply: [{ $divide: ['$peril_scores.flood', 100] }, floodFactor, '$tiv', 0.03] },
              { $multiply: [{ $divide: ['$peril_scores.hurricane', 100] }, hurricaneFactor, '$tiv', 0.03] },
              { $multiply: [{ $divide: ['$peril_scores.earthquake', 100] }, earthquakeFactor, '$tiv', 0.02] },
            ],
          },
          scenarioPml250: {
            $add: [
              { $multiply: ['$probable_max_loss.250yr', wildfireFactor] },
              { $multiply: [{ $divide: ['$peril_scores.flood', 100] }, floodFactor, '$tiv', 0.05] },
              { $multiply: [{ $divide: ['$peril_scores.hurricane', 100] }, hurricaneFactor, '$tiv', 0.05] },
              { $multiply: [{ $divide: ['$peril_scores.earthquake', 100] }, earthquakeFactor, '$tiv', 0.03] },
            ],
          },
          scenarioPml500: {
            $add: [
              { $multiply: ['$probable_max_loss.500yr', wildfireFactor] },
              { $multiply: [{ $divide: ['$peril_scores.flood', 100] }, floodFactor, '$tiv', 0.07] },
              { $multiply: [{ $divide: ['$peril_scores.hurricane', 100] }, hurricaneFactor, '$tiv', 0.07] },
              { $multiply: [{ $divide: ['$peril_scores.earthquake', 100] }, earthquakeFactor, '$tiv', 0.05] },
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalScenario100: { $sum: '$scenarioPml100' },
          totalScenario250: { $sum: '$scenarioPml250' },
          totalScenario500: { $sum: '$scenarioPml500' },
        },
      },
    ]).toArray();

    res.json({
      summary: summary[0] || { avgCatScore: 0, totalTiv: 0, totalLocations: 0 },
      bands,
      perilHotspots,
      topCatLocations,
      scenario: scenario[0] || { totalScenario100: 0, totalScenario250: 0, totalScenario500: 0 },
      peril,
      filter,
      demoMode,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/export/sov-locations.csv', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const country = String(req.query.country || '').trim();
    const filter = country ? { 'address.country': country } : {};
    applyDemoMode(filter, req.query);
    const locations = await db.collection('sov_locations')
      .find(filter, { projection: { building_name: 1, address: 1, occupancy: 1, construction_type: 1, year_built: 1, square_footage: 1, values: 1, flood_zone: 1, wind_zone: 1 } })
      .sort({ 'values.total_insured_value': -1 })
      .limit(1000)
      .toArray();

    const escapeCsv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const header = ['Building', 'City', 'State', 'Country', 'Occupancy', 'Construction', 'Year Built', 'Square Feet', 'TIV', 'Flood Zone', 'Wind Zone'];
    const rows = locations.map((location) => [
      location.building_name,
      location.address?.city,
      location.address?.state,
      location.address?.country,
      location.occupancy,
      location.construction_type,
      location.year_built,
      location.square_footage,
      location.values?.total_insured_value,
      location.flood_zone,
      location.wind_zone,
    ].map(escapeCsv).join(','));

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sov-locations-export.csv"');
    res.send([header.map(escapeCsv).join(','), ...rows].join('\n'));
  } catch (error) {
    next(error);
  }
});

app.get('/api/sov-locations', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const search = String(req.query.search || '').trim();
    const country = String(req.query.country || '').trim();
    const limit = Math.min(Number(req.query.limit || 10), 50);
    const filter = {};

    const demoMode = applyDemoMode(filter, req.query);
    if (country) filter['address.country'] = country;
    if (search) {
      filter.$or = [
        { building_name: { $regex: search, $options: 'i' } },
        { 'address.city': { $regex: search, $options: 'i' } },
        { 'address.state': { $regex: search, $options: 'i' } },
        { 'address.country': { $regex: search, $options: 'i' } },
        { occupancy: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await db.collection('sov_locations').find(filter).sort({ 'values.total_insured_value': -1 }).limit(limit).toArray();
    const demoSeedCount = items.filter((item) => item.is_demo_seed).length;
    res.json({ items, demoMode, demoSeedCount });
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: error.message || 'Server error' });
});

export default app;
