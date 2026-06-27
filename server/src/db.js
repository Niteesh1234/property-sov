import { MongoClient } from 'mongodb';

let client;
let db;

export async function getDb() {
  if (db) return db;

  if (!process.env.MONGODB_URI) {
    throw new Error('Missing MONGODB_URI in server/.env');
  }

  client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  db = client.db(process.env.MONGODB_DB || 'property');
  return db;
}

export async function closeDb() {
  if (client) {
    await client.close();
  }
  client = undefined;
  db = undefined;
}