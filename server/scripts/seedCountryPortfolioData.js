import 'dotenv/config';
import { closeDb, getDb } from '../src/db.js';

const countryConfigs = [
  { country: 'USA', state: 'TX', city: 'Houston', brokerState: 'TX', line: 'Commercial Property', branch: 'Houston', carrierName: 'Lone Star Specialty', rating: 'A-' },
  { country: 'Canada', state: 'ON', city: 'Toronto', brokerState: 'ON', line: 'Commercial Property', branch: 'Toronto', carrierName: 'Maple Risk Partners', rating: 'A' },
  { country: 'United Kingdom', state: 'England', city: 'London', brokerState: 'UK', line: 'Commercial Property', branch: 'London', carrierName: 'Thames Underwriters', rating: 'A-' },
  { country: 'Germany', state: 'Hesse', city: 'Frankfurt', brokerState: 'DE', line: 'Commercial Property', branch: 'Frankfurt', carrierName: 'Rhine Industrial Mutual', rating: 'A' },
  { country: 'India', state: 'MH', city: 'Mumbai', brokerState: 'IN', line: 'Commercial Property', branch: 'Mumbai', carrierName: 'Gateway General Insurance', rating: 'A-' },
  { country: 'Singapore', state: 'Central', city: 'Singapore', brokerState: 'SG', line: 'Commercial Property', branch: 'Singapore', carrierName: 'Marina Bay Risk', rating: 'A' },
  { country: 'Spain', state: 'Madrid', city: 'Madrid', brokerState: 'ES', line: 'Commercial Property', branch: 'Madrid', carrierName: 'Iberia Property Mutual', rating: 'A-' },
  { country: 'Italy', state: 'Lombardy', city: 'Milan', brokerState: 'IT', line: 'Commercial Property', branch: 'Milan', carrierName: 'Alpine Commercial Risk', rating: 'A-' },
  { country: 'Japan', state: 'Tokyo', city: 'Tokyo', brokerState: 'JP', line: 'Commercial Property', branch: 'Tokyo', carrierName: 'Pacific Metro Underwriters', rating: 'A' },
  { country: 'UAE', state: 'Dubai', city: 'Dubai', brokerState: 'AE', line: 'Commercial Property', branch: 'Dubai', carrierName: 'Desert Shield Insurance', rating: 'A-' },
  { country: 'Australia', state: 'NSW', city: 'Sydney', brokerState: 'AU', line: 'Commercial Property', branch: 'Sydney', carrierName: 'Southern Cross Specialty', rating: 'A' },
  { country: 'Netherlands', state: 'North Holland', city: 'Amsterdam', brokerState: 'NL', line: 'Commercial Property', branch: 'Amsterdam', carrierName: 'Canal District Risk', rating: 'A-' },
  { country: 'France', state: 'Île-de-France', city: 'Paris', brokerState: 'FR', line: 'Commercial Property', branch: 'Paris', carrierName: 'Seine Portfolio Assurance', rating: 'A' },
  { country: 'Brazil', state: 'SP', city: 'São Paulo', brokerState: 'BR', line: 'Commercial Property', branch: 'São Paulo', carrierName: 'LatAm Industrial Protect', rating: 'A-' },
  { country: 'South Africa', state: 'Gauteng', city: 'Johannesburg', brokerState: 'ZA', line: 'Commercial Property', branch: 'Johannesburg', carrierName: 'Savanna Risk Group', rating: 'A-' },
  { country: 'Mexico', state: 'CDMX', city: 'Mexico City', brokerState: 'MX', line: 'Commercial Property', branch: 'Mexico City', carrierName: 'Azteca Commercial Underwriters', rating: 'A-' },
  { country: 'Switzerland', state: 'Zurich', city: 'Zurich', brokerState: 'CH', line: 'Commercial Property', branch: 'Zurich', carrierName: 'Helvetic Property Re', rating: 'A' },
  { country: 'Pakistan', state: 'Sindh', city: 'Karachi', brokerState: 'PK', line: 'Commercial Property', branch: 'Karachi', carrierName: 'Crescent General Risk', rating: 'A-' },
  { country: 'Hong Kong', state: 'HK', city: 'Hong Kong', brokerState: 'HK', line: 'Commercial Property', branch: 'Hong Kong', carrierName: 'Harbour Specialty Lines', rating: 'A' },
  { country: 'Norway', state: 'Oslo', city: 'Oslo', brokerState: 'NO', line: 'Commercial Property', branch: 'Oslo', carrierName: 'Nordic Property Mutual', rating: 'A' },
  { country: 'Ireland', state: 'Leinster', city: 'Dublin', brokerState: 'IE', line: 'Commercial Property', branch: 'Dublin', carrierName: 'Emerald Commercial Risk', rating: 'A-' },
  { country: 'Malaysia', state: 'Kuala Lumpur', city: 'Kuala Lumpur', brokerState: 'MY', line: 'Commercial Property', branch: 'Kuala Lumpur', carrierName: 'Straits Insurance Group', rating: 'A-' },
  { country: 'China', state: 'Shanghai', city: 'Shanghai', brokerState: 'CN', line: 'Commercial Property', branch: 'Shanghai', carrierName: 'Jade Tower Underwriters', rating: 'A' },
  { country: 'Belgium', state: 'Brussels', city: 'Brussels', brokerState: 'BE', line: 'Commercial Property', branch: 'Brussels', carrierName: 'Benelux Property Risk', rating: 'A-' },
  { country: 'Philippines', state: 'Metro Manila', city: 'Manila', brokerState: 'PH', line: 'Commercial Property', branch: 'Manila', carrierName: 'Archipelago Insurance Co', rating: 'A-' },
  { country: 'South Korea', state: 'Seoul', city: 'Seoul', brokerState: 'KR', line: 'Commercial Property', branch: 'Seoul', carrierName: 'Han River Specialty', rating: 'A' },
];

const targetCountries = String(process.env.SEED_COUNTRIES || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const selectedConfigs = targetCountries.length
  ? countryConfigs.filter((config) => targetCountries.includes(config.country))
  : countryConfigs;

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isoDate(value) {
  return value.toISOString().slice(0, 10);
}

try {
  const db = await getDb();
  let nextClientId = 910000;
  let nextPolicyId = 920000;
  let nextClaimId = 930000;
  let nextCarrierId = 940000;
  let nextBrokerId = 950000;
  let nextQuoteId = 960000;
  let nextRenewalId = 970000;
  let nextCommissionId = 980000;

  const baseDate = new Date('2026-01-01T00:00:00Z');

  for (const [countryIndex, config] of selectedConfigs.entries()) {
    const sovLocations = await db.collection('sov_locations')
      .find({ 'address.country': config.country }, { projection: { _id: 1, sov_id: 1, building_name: 1, values: 1, address: 1 } })
      .sort({ 'values.total_insured_value': -1 })
      .limit(12)
      .toArray();

    if (!sovLocations.length) {
      console.log(`Skipping ${config.country}: no sov_locations found.`);
      continue;
    }

    const carrierId = nextCarrierId++;
    const brokerId = nextBrokerId++;

    await db.collection('carriers').updateOne(
      { _id: carrierId },
      {
        $set: {
          carrier_name: config.carrierName,
          naic_code: `D${carrierId}`,
          am_best_rating: config.rating,
          founded_year: 1998 + countryIndex,
          headquarters_state: config.state,
          phone: `+1-800-55${countryIndex}00${countryIndex}`,
          is_active: true,
          is_demo_seed: true,
          country: config.country,
        },
      },
      { upsert: true }
    );

    await db.collection('brokers').updateOne(
      { _id: brokerId },
      {
        $set: {
          first_name: `${config.city}`,
          last_name: 'Portfolio Broker',
          email: `${slug(config.country)}.broker@propertysov.demo`,
          phone: `+1-844-77${countryIndex}55${countryIndex}`,
          license_number: `${config.brokerState}-DEMO-${brokerId}`,
          license_state: config.brokerState,
          hire_date: isoDate(addDays(baseDate, countryIndex * 17)),
          commission_rate: 0.12 + (countryIndex * 0.005),
          branch: config.branch,
          is_active: true,
          is_demo_seed: true,
          country: config.country,
        },
      },
      { upsert: true }
    );

    for (const [locationIndex, location] of sovLocations.entries()) {
      const clientId = nextClientId++;
      const quoteId = nextQuoteId++;
      const policyId = nextPolicyId++;
      const claimId = nextClaimId++;
      const renewalId = nextRenewalId++;
      const commissionId = nextCommissionId++;
      const effectiveDate = addDays(baseDate, countryIndex * 30 + locationIndex * 11);
      const expirationDate = addDays(effectiveDate, 365);
      const annualPremium = Number(((location.values?.total_insured_value || 5000000) * (0.006 + locationIndex * 0.0004)).toFixed(2));
      const claimAmount = Number((annualPremium * (2.1 + locationIndex * 0.35)).toFixed(2));
      const paidAmount = Number((claimAmount * 0.62).toFixed(2));

      await db.collection('clients').updateOne(
        { _id: clientId },
        {
          $set: {
            client_type: 'business',
            first_name: null,
            last_name: null,
            business_name: `${config.city} ${location.building_name} Holdings`,
            email: `${slug(config.country)}-${locationIndex + 1}@portfolio-demo.com`,
            phone: `+1-833-${countryIndex}${locationIndex}${locationIndex}00${locationIndex}`,
            address: {
              street: location.address?.street || `${100 + locationIndex} Demo Street`,
              city: location.address?.city || config.city,
              state: location.address?.state || config.state,
              postal_code: location.address?.postal_code || '00000',
              country: config.country,
            },
            created_at: effectiveDate.toISOString(),
            broker_id: brokerId,
            is_demo_seed: true,
            demo_country: config.country,
          },
        },
        { upsert: true }
      );

      await db.collection('quotes').updateOne(
        { _id: quoteId },
        {
          $set: {
            quote_number: `QTE-DEMO-${quoteId}`,
            client_id: clientId,
            broker_id: brokerId,
            carrier_id: carrierId,
            line_of_business: config.line,
            requested_coverage: location.values?.total_insured_value || 0,
            quoted_premium: annualPremium,
            status: 'Accepted',
            quote_date: effectiveDate.toISOString(),
            valid_until: isoDate(addDays(effectiveDate, 30)),
            is_demo_seed: true,
            demo_country: config.country,
            sov_id: location.sov_id,
          },
        },
        { upsert: true }
      );

      await db.collection('policies').updateOne(
        { _id: policyId },
        {
          $set: {
            policy_number: `POL-DEMO-${policyId}`,
            client_id: clientId,
            broker_id: brokerId,
            carrier_id: carrierId,
            quote_id: quoteId,
            line_of_business: config.line,
            sov_id: location.sov_id,
            status: locationIndex % 5 === 0 ? 'Pending Renewal' : 'Active',
            effective_date: isoDate(effectiveDate),
            expiration_date: isoDate(expirationDate),
            coverage: {
              annual_premium: annualPremium,
              coverage_limit: location.values?.total_insured_value || 0,
              deductible: 50000 + locationIndex * 25000,
            },
            created_at: effectiveDate.toISOString(),
            is_demo_seed: true,
            demo_country: config.country,
          },
        },
        { upsert: true }
      );

      await db.collection('claims').updateOne(
        { _id: claimId },
        {
          $set: {
            claim_number: `CLM-DEMO-${claimId}`,
            policy_id: policyId,
            client_id: clientId,
            loss_date: isoDate(addDays(effectiveDate, 120 + locationIndex * 10)),
            reported_date: isoDate(addDays(effectiveDate, 123 + locationIndex * 10)),
            claim_type: ['Water Damage', 'Fire', 'Wind', 'Equipment Breakdown'][locationIndex % 4],
            description: `Demo ${config.country} claim for ${location.building_name}.`,
            claim_amount: claimAmount,
            paid_amount: paidAmount,
            status: ['Open', 'Closed', 'Under Review'][locationIndex % 3],
            adjuster: `${config.city} Desk ${locationIndex + 1}`,
            created_at: addDays(effectiveDate, 124 + locationIndex * 10).toISOString(),
            is_demo_seed: true,
            demo_country: config.country,
          },
        },
        { upsert: true }
      );

      await db.collection('renewals').updateOne(
        { _id: renewalId },
        {
          $set: {
            policy_id: policyId,
            previous_premium: Number((annualPremium * 0.92).toFixed(2)),
            renewed_premium: Number((annualPremium * 1.06).toFixed(2)),
            renewal_date: isoDate(addDays(expirationDate, -20)),
            status: locationIndex % 4 === 0 ? 'Quoted' : 'Renewed',
            premium_change_pct: 6,
            created_at: addDays(expirationDate, -45).toISOString(),
            is_demo_seed: true,
            demo_country: config.country,
          },
        },
        { upsert: true }
      );

      await db.collection('commissions').updateOne(
        { _id: commissionId },
        {
          $set: {
            policy_id: policyId,
            broker_id: brokerId,
            annual_premium: annualPremium,
            commission_rate: 0.12 + (countryIndex * 0.005),
            commission_amount: Number((annualPremium * (0.12 + countryIndex * 0.005)).toFixed(2)),
            payment_status: locationIndex % 2 === 0 ? 'Paid' : 'Scheduled',
            earned_date: isoDate(addDays(effectiveDate, 45)),
            is_demo_seed: true,
            demo_country: config.country,
          },
        },
        { upsert: true }
      );
    }
  }

  const summary = {};
  for (const config of selectedConfigs) {
    const sovIds = await db.collection('sov_locations').distinct('sov_id', { 'address.country': config.country });
    const policies = await db.collection('policies').countDocuments({ is_demo_seed: true, demo_country: config.country, sov_id: { $in: sovIds } });
    const claims = await db.collection('claims').countDocuments({ is_demo_seed: true, demo_country: config.country });
    const clients = await db.collection('clients').countDocuments({ is_demo_seed: true, demo_country: config.country });
    summary[config.country] = { clients, policies, claims };
  }

  console.log('Country portfolio demo seed complete.');
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}