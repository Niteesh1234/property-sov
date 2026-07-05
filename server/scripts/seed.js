import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { closeDb, getDb } from '../src/db.js';

const properties = [
  {
    _id: 'aurora-tower',
    country: 'USA',
    type: 'showcase-property',
    name: 'Aurora Tower',
    city: 'New York',
    state: 'NY',
    address: '141 Harbor View Avenue',
    occupancy: 'Class A Office',
    construction: 'Fire Resistive',
    yearBuilt: 2018,
    stories: 42,
    squareFeet: 860000,
    totalInsuredValue: 286500000,
    annualPremium: 1850000,
    riskScore: 86,
    floodZone: 'X',
    windZone: 'Standard',
    imageGradient: 'linear-gradient(135deg,#192a56,#12cbc4)',
  },
  {
    _id: 'sunset-logistics',
    country: 'USA',
    type: 'showcase-property',
    name: 'Sunset Logistics Park',
    city: 'Dallas',
    state: 'TX',
    address: '8800 Meridian Freight Road',
    occupancy: 'Warehouse',
    construction: 'Joisted Masonry',
    yearBuilt: 2021,
    stories: 2,
    squareFeet: 1250000,
    totalInsuredValue: 194200000,
    annualPremium: 1240000,
    riskScore: 79,
    floodZone: 'X',
    windZone: 'Tier 1 (Coastal)',
    imageGradient: 'linear-gradient(135deg,#3c1053,#ad5389)',
  },
  {
    _id: 'pacific-haven',
    country: 'USA',
    type: 'showcase-property',
    name: 'Pacific Haven Resort',
    city: 'San Diego',
    state: 'CA',
    address: '55 Coastline Promenade',
    occupancy: 'Hospitality',
    construction: 'Reinforced Concrete',
    yearBuilt: 2016,
    stories: 18,
    squareFeet: 510000,
    totalInsuredValue: 342800000,
    annualPremium: 2380000,
    riskScore: 91,
    floodZone: 'AE',
    windZone: 'Standard',
    imageGradient: 'linear-gradient(135deg,#0f2027,#2c5364)',
  },
  {
    _id: 'greenline-medical',
    country: 'USA',
    type: 'showcase-property',
    name: 'Greenline Medical Campus',
    city: 'Chicago',
    state: 'IL',
    address: '2300 Wellness Parkway',
    occupancy: 'Healthcare',
    construction: 'Non-Combustible',
    yearBuilt: 2019,
    stories: 9,
    squareFeet: 690000,
    totalInsuredValue: 410300000,
    annualPremium: 2910000,
    riskScore: 88,
    floodZone: 'X',
    windZone: 'Standard',
    imageGradient: 'linear-gradient(135deg,#11998e,#38ef7d)',
  },
  {
    _id: 'canyon-retail',
    country: 'USA',
    type: 'showcase-property',
    name: 'Canyon Ridge Retail Village',
    city: 'Phoenix',
    state: 'AZ',
    address: '7000 Desert Ridge Loop',
    occupancy: 'Retail',
    construction: 'Masonry Non-Combustible',
    yearBuilt: 2014,
    stories: 3,
    squareFeet: 380000,
    totalInsuredValue: 128750000,
    annualPremium: 690000,
    riskScore: 72,
    floodZone: 'X',
    windZone: 'Standard',
    imageGradient: 'linear-gradient(135deg,#f12711,#f5af19)',
  },
  {
    _id: 'atlantic-cold',
    country: 'USA',
    type: 'showcase-property',
    name: 'Atlantic Cold Storage Hub',
    city: 'Miami',
    state: 'FL',
    address: '410 Freezer Port Drive',
    occupancy: 'Cold Storage',
    construction: 'Metal Panel',
    yearBuilt: 2020,
    stories: 1,
    squareFeet: 430000,
    totalInsuredValue: 176900000,
    annualPremium: 1730000,
    riskScore: 94,
    floodZone: 'VE',
    windZone: 'Tier 1 (Coastal)',
    imageGradient: 'linear-gradient(135deg,#000428,#004e92)',
  },
];

try {
  const db = await getDb();

  for (const property of properties) {
    await db.collection('property').updateOne(
      { _id: property._id },
      {
        $set: { ...property, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  const passwordHash = await bcrypt.hash('Property@123', 12);
  await db.collection('users').updateOne(
    { email: 'admin@propertysov.com' },
    {
      $set: {
        username: 'admin.propertysov',
        email: 'admin@propertysov.com',
        password_hash: passwordHash,
        role: 'admin',
        full_name: 'Portfolio Administrator',
        is_active: true,
        updated_at: new Date(),
      },
      $setOnInsert: {
        _id: 999001,
        created_at: new Date(),
      },
    },
    { upsert: true }
  );

  const count = await db.collection('property').countDocuments({ type: 'showcase-property' });
  console.log(`Seed complete. Showcase properties in property collection: ${count}`);
  console.log('Demo login: admin@propertysov.com / Property@123');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}