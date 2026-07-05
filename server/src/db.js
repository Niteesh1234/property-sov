import { MongoClient } from 'mongodb';

let client;
let db;
let indexesReadyPromise;

async function ensureIndexes(database) {
  if (!indexesReadyPromise) {
    indexesReadyPromise = Promise.all([
      database.collection('sov_locations').createIndexes([
        { key: { 'address.country': 1, is_demo_seed: 1, 'values.total_insured_value': -1 } },
        { key: { sov_id: 1 } },
        { key: { 'address.country': 1, 'address.state': 1 } },
      ]),
      database.collection('policies').createIndexes([
        { key: { sov_id: 1 } },
        { key: { client_id: 1 } },
        { key: { line_of_business: 1 } },
        { key: { demo_country: 1, is_demo_seed: 1 } },
      ]),
      database.collection('claims').createIndexes([
        { key: { client_id: 1 } },
        { key: { policy_id: 1 } },
        { key: { demo_country: 1, is_demo_seed: 1 } },
      ]),
      database.collection('clients').createIndexes([
        { key: { demo_country: 1, is_demo_seed: 1 } },
      ]),
      database.collection('cope_models').createIndexes([
        { key: { country: 1, state: 1 } },
        { key: { country: 1, underwriting_tier: 1 } },
        { key: { location_id: 1 }, unique: true },
      ]),
      database.collection('cat_analysis').createIndexes([
        { key: { country: 1, state: 1 } },
        { key: { country: 1, cat_band: 1 } },
        { key: { location_id: 1 }, unique: true },
      ]),
      database.collection('renewals').createIndexes([
        { key: { policy_id: 1 } },
        { key: { demo_country: 1, is_demo_seed: 1 } },
      ]),
      database.collection('property').createIndexes([
        { key: { country: 1, type: 1, totalInsuredValue: -1 } },
      ]),
    ]).catch((error) => {
      indexesReadyPromise = undefined;
      throw error;
    });
  }

  return indexesReadyPromise;
}

export async function getDb() {
  if (db) return db;

  if (!process.env.MONGODB_URI) {
    throw new Error('Missing MONGODB_URI in server/.env');
  }

  client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  db = client.db(process.env.MONGODB_DB || 'property');
   await ensureIndexes(db);
  return db;
}

export async function closeDb() {
  if (client) {
    await client.close();
  }
  client = undefined;
  db = undefined;
}