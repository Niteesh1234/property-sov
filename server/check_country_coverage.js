import 'dotenv/config';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'property';
const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(dbName);
  const countries = await db.collection('sov_locations').distinct('address.country');
  console.log('countries:', countries.length, countries.slice(0, 50));
  const counts = await db.collection('sov_locations').aggregate([
    { $group: { _id: '$address.country', count: { $sum: 1 }, tiv: { $sum: '$values.total_insured_value' } } },
    { $sort: { count: -1 } },
  ]).toArray();
  console.log(JSON.stringify(counts, null, 2));
} catch (e) {
  console.error(e);
  process.exit(1);
} finally {
  await client.close();
}
