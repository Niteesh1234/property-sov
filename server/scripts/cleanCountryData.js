import 'dotenv/config';
import { closeDb, getDb } from '../src/db.js';

try {
  const db = await getDb();

  const usaLegacyIds = [
    'aurora-tower',
    'sunset-logistics',
    'pacific-haven',
    'greenline-medical',
    'canyon-retail',
    'atlantic-cold',
  ];

  const propertyResult = await db.collection('property').updateMany(
    {
      type: 'showcase-property',
      _id: { $in: usaLegacyIds },
      $or: [{ country: { $exists: false } }, { country: null }, { country: '' }],
    },
    {
      $set: {
        country: 'USA',
        updatedAt: new Date(),
      },
    }
  );

  const propertySummary = await db.collection('property').aggregate([
    { $match: { type: 'showcase-property' } },
    { $group: { _id: '$country', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray();

  console.log(`Updated legacy showcase property records: ${propertyResult.modifiedCount}`);
  console.log(propertySummary.map((item) => `${item._id}: ${item.count}`).join('\n'));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}