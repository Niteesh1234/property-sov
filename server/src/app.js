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
    const locationFilter = {};
    const demoMode = applyDemoMode(locationFilter, req.query);

    const [clients, policies, locations, claims, carriers, premiumAgg, tivAgg, topStates, lobBreakdown, claimStatus] = await Promise.all([
      db.collection('clients').estimatedDocumentCount(),
      db.collection('policies').estimatedDocumentCount(),
      db.collection('sov_locations').countDocuments(locationFilter),
      db.collection('claims').estimatedDocumentCount(),
      db.collection('carriers').estimatedDocumentCount(),
      db.collection('policies').aggregate([{ $group: { _id: null, total: { $sum: '$coverage.annual_premium' } } }]).toArray(),
      db.collection('sov_locations').aggregate([{ $match: locationFilter }, { $group: { _id: null, total: { $sum: '$values.total_insured_value' } } }]).toArray(),
      db.collection('sov_locations').aggregate([
        { $match: locationFilter },
        { $group: { _id: '$address.state', count: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 8 },
      ]).toArray(),
      db.collection('policies').aggregate([
        { $group: { _id: '$line_of_business', count: { $sum: 1 }, premium: { $sum: '$coverage.annual_premium' } } },
        { $sort: { premium: -1 } },
        { $limit: 6 },
      ]).toArray(),
      db.collection('claims').aggregate([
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
    const states = await db.collection('sov_locations').aggregate([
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

    res.json({ demoMode, states });
  } catch (error) {
    next(error);
  }
});

app.get('/api/properties', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const properties = await db.collection('property').find({ type: 'showcase-property' }).sort({ totalInsuredValue: -1 }).toArray();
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
    const countries = await db.collection('sov_locations').aggregate([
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
    const [tivAgg, topStates, claimStatuses, constructionTypes, floodZones, renewals] = await Promise.all([
      db.collection('sov_locations').aggregate([
        { $group: { _id: null, tiv: { $sum: '$values.total_insured_value' }, locations: { $sum: 1 } } },
      ]).toArray(),
      db.collection('sov_locations').aggregate([
        { $group: { _id: '$address.state', tiv: { $sum: '$values.total_insured_value' }, locations: { $sum: 1 } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection('claims').aggregate([
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$claim_amount' } } },
        { $sort: { amount: -1 } },
      ]).toArray(),
      db.collection('sov_locations').aggregate([
        { $group: { _id: '$construction_type', locations: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection('sov_locations').aggregate([
        { $group: { _id: '$flood_zone', locations: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
        { $sort: { tiv: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection('renewals').aggregate([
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
    const [summary, tiers, construction, topRisk] = await Promise.all([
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
    const peril = String(req.query.peril || 'overall').trim();
    const perilField = peril === 'overall' ? '$overall_cat_score' : `$peril_scores.${peril}`;
    const wildfireFactor = Number(req.query.wildfireFactor || 1);
    const floodFactor = Number(req.query.floodFactor || 1);
    const hurricaneFactor = Number(req.query.hurricaneFactor || 1);
    const earthquakeFactor = Number(req.query.earthquakeFactor || 1);
    const [summary, bands, perilHotspots, topCatLocations] = await Promise.all([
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
