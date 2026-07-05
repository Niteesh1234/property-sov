import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { closeDb, getDb } from '../src/db.js';

const countryProperties = [
  {
    country: 'USA',
    items: [
      {
        _id: 'usa-aurora-tower',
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
        _id: 'usa-atlantic-cold',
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
    ],
  },
  {
    country: 'United Kingdom',
    items: [
      {
        _id: 'uk-thames-exchange',
        type: 'showcase-property',
        name: 'Thames Exchange Campus',
        city: 'London',
        state: 'England',
        address: '18 Bishopsgate Plaza',
        occupancy: 'Mixed Commercial',
        construction: 'Reinforced Concrete',
        yearBuilt: 2017,
        stories: 28,
        squareFeet: 620000,
        totalInsuredValue: 241300000,
        annualPremium: 1490000,
        riskScore: 83,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#1f4037,#99f2c8)',
      },
      {
        _id: 'uk-manchester-logistics',
        type: 'showcase-property',
        name: 'Manchester Logistics Terminal',
        city: 'Manchester',
        state: 'England',
        address: '220 Meridian Freight Way',
        occupancy: 'Warehouse',
        construction: 'Non-Combustible',
        yearBuilt: 2021,
        stories: 2,
        squareFeet: 940000,
        totalInsuredValue: 163800000,
        annualPremium: 1040000,
        riskScore: 78,
        floodZone: 'Moderate',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#3a1c71,#d76d77)',
      },
    ],
  },
  {
    country: 'Canada',
    items: [
      {
        _id: 'canada-maple-hub',
        type: 'showcase-property',
        name: 'Maple Financial Centre',
        city: 'Toronto',
        state: 'ON',
        address: '77 Bay Street',
        occupancy: 'Office',
        construction: 'Fire Resistive',
        yearBuilt: 2015,
        stories: 34,
        squareFeet: 710000,
        totalInsuredValue: 198200000,
        annualPremium: 1190000,
        riskScore: 81,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#355c7d,#6c5b7b)',
      },
      {
        _id: 'canada-pacific-port',
        type: 'showcase-property',
        name: 'Pacific Port Distribution',
        city: 'Vancouver',
        state: 'BC',
        address: '900 Terminal Avenue',
        occupancy: 'Distribution',
        construction: 'Steel Frame',
        yearBuilt: 2019,
        stories: 3,
        squareFeet: 880000,
        totalInsuredValue: 154400000,
        annualPremium: 970000,
        riskScore: 76,
        floodZone: 'Moderate',
        windZone: 'Coastal',
        imageGradient: 'linear-gradient(135deg,#134e5e,#71b280)',
      },
    ],
  },
  {
    country: 'Germany',
    items: [
      {
        _id: 'germany-rhine-tech-park',
        type: 'showcase-property',
        name: 'Rhine Tech Park',
        city: 'Frankfurt',
        state: 'Hesse',
        address: '5 Europa Allee',
        occupancy: 'Technology Campus',
        construction: 'Reinforced Concrete',
        yearBuilt: 2020,
        stories: 16,
        squareFeet: 530000,
        totalInsuredValue: 187900000,
        annualPremium: 1120000,
        riskScore: 80,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#232526,#414345)',
      },
      {
        _id: 'germany-bavaria-biotech',
        type: 'showcase-property',
        name: 'Bavaria Biotech Labs',
        city: 'Munich',
        state: 'Bavaria',
        address: '48 Innovation Ring',
        occupancy: 'Life Sciences',
        construction: 'Non-Combustible',
        yearBuilt: 2018,
        stories: 8,
        squareFeet: 390000,
        totalInsuredValue: 166700000,
        annualPremium: 1215000,
        riskScore: 84,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#0f0c29,#302b63)',
      },
    ],
  },
  {
    country: 'India',
    items: [
      {
        _id: 'india-gateway-it-park',
        type: 'showcase-property',
        name: 'Gateway IT Park',
        city: 'Mumbai',
        state: 'MH',
        address: '250 Bandra Kurla Complex',
        occupancy: 'Office',
        construction: 'Reinforced Concrete',
        yearBuilt: 2016,
        stories: 24,
        squareFeet: 670000,
        totalInsuredValue: 143600000,
        annualPremium: 980000,
        riskScore: 79,
        floodZone: 'Moderate',
        windZone: 'Monsoon',
        imageGradient: 'linear-gradient(135deg,#42275a,#734b6d)',
      },
      {
        _id: 'india-bengaluru-data-campus',
        type: 'showcase-property',
        name: 'Bengaluru Data Campus',
        city: 'Bengaluru',
        state: 'KA',
        address: '18 Electronics City Drive',
        occupancy: 'Data Center',
        construction: 'Fire Resistive',
        yearBuilt: 2022,
        stories: 5,
        squareFeet: 310000,
        totalInsuredValue: 214500000,
        annualPremium: 1560000,
        riskScore: 89,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#141e30,#243b55)',
      },
    ],
  },
  {
    country: 'Singapore',
    items: [
      {
        _id: 'singapore-marina-financial',
        type: 'showcase-property',
        name: 'Marina Financial Hub',
        city: 'Singapore',
        state: 'Central',
        address: '12 Marina Boulevard',
        occupancy: 'Office',
        construction: 'Fire Resistive',
        yearBuilt: 2019,
        stories: 38,
        squareFeet: 540000,
        totalInsuredValue: 226800000,
        annualPremium: 1380000,
        riskScore: 85,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#1d4350,#a43931)',
      },
      {
        _id: 'singapore-jurong-manufacturing',
        type: 'showcase-property',
        name: 'Jurong Advanced Manufacturing',
        city: 'Singapore',
        state: 'West',
        address: '88 Pioneer Sector Road',
        occupancy: 'Manufacturing',
        construction: 'Non-Combustible',
        yearBuilt: 2017,
        stories: 6,
        squareFeet: 450000,
        totalInsuredValue: 171400000,
        annualPremium: 1165000,
        riskScore: 82,
        floodZone: 'Low',
        windZone: 'Standard',
        imageGradient: 'linear-gradient(135deg,#0b486b,#f56217)',
      },
    ],
  },
];

try {
  const db = await getDb();

  for (const group of countryProperties) {
    for (const property of group.items) {
      await db.collection('property').updateOne(
        { _id: property._id },
        {
          $set: { ...property, country: group.country, updatedAt: new Date() },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    }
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

  const summary = await db.collection('property').aggregate([
    { $match: { type: 'showcase-property' } },
    { $group: { _id: '$country', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray();

  console.log('Country showcase property seed complete.');
  console.log(summary.map((item) => `${item._id}: ${item.count}`).join('\n'));
  console.log('Demo login: admin@propertysov.com / Property@123');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}