import 'dotenv/config';
import { closeDb, getDb } from '../src/db.js';

const targetCountries = String(process.env.SEED_COUNTRIES || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

function randomChoice(list) { return list[Math.floor(Math.random() * list.length)]; }
function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }

function buildCopeDoc(loc) {
  const buildingAge = new Date().getFullYear() - (loc.year_built || 2000);
  const roofAge = randInt(1, 25);
  const copeScore = Number((100 - Math.min(buildingAge, 50) * 0.7 - (loc.protection_class || 5) * 3 + (loc.sprinklered ? 8 : -6) - Math.min(roofAge, 30) * 0.5 + (loc.distance_to_fire_station ? Math.max(0, 8 - loc.distance_to_fire_station) : 0)).toFixed(2));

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
    electrical_update_year: randInt(2000, 2025),
    plumbing_update_year: randInt(2000, 2025),
    hvac_update_year: randInt(2000, 2025),
    sprinklered: !!loc.sprinklered,
    fire_alarm_monitoring: randomChoice(['Central Station', 'Local Alarm', 'None']),
    burglar_alarm: randomChoice(['Monitored', 'Local', 'None']),
    construction_quality: randomChoice(['Superior', 'Standard', 'Aging']),
    maintenance_score: Number(rand(55, 98).toFixed(2)),
    protection_class: loc.protection_class,
    distance_to_fire_station: loc.distance_to_fire_station,
    distance_to_hydrant: Number(rand(100, 1500).toFixed(0)),
    cope_score: copeScore,
    underwriting_tier: copeScore >= 82 ? 'Preferred' : copeScore >= 68 ? 'Standard' : 'Challenged',
    is_demo_seed: true,
    created_at: new Date(),
    updated_at: new Date(),
  };
}

function buildCatDoc(loc) {
  const wildfireScore = Number(rand(5, 95).toFixed(2));
  const hurricaneScore = Number(rand(5, 95).toFixed(2));
  const floodScore = Number(rand(5, 95).toFixed(2));
  const convectiveStormScore = Number(rand(5, 95).toFixed(2));
  const earthquakeScore = Number(rand(3, 85).toFixed(2));
  const overallCatScore = Number(((wildfireScore + hurricaneScore + floodScore + convectiveStormScore + earthquakeScore) / 5).toFixed(2));

  return {
    location_id: loc._id,
    sov_id: loc.sov_id,
    building_name: loc.building_name,
    state: loc.address?.state,
    country: loc.address?.country || 'USA',
    coordinates: { latitude: loc.address?.latitude, longitude: loc.address?.longitude },
    tiv: loc.values?.total_insured_value || 0,
    peril_scores: {
      wildfire: wildfireScore,
      hurricane: hurricaneScore,
      flood: floodScore,
      convective_storm: convectiveStormScore,
      earthquake: earthquakeScore,
    },
    probable_max_loss: {
      '100yr': Number(((loc.values?.total_insured_value || 0) * rand(0.08, 0.32)).toFixed(2)),
      '250yr': Number(((loc.values?.total_insured_value || 0) * rand(0.15, 0.48)).toFixed(2)),
      '500yr': Number(((loc.values?.total_insured_value || 0) * rand(0.22, 0.67)).toFixed(2)),
    },
    flood_zone: loc.flood_zone,
    wind_zone: loc.wind_zone,
    nearest_coast_miles: Number(rand(1, 250).toFixed(2)),
    fault_distance_miles: Number(rand(1, 400).toFixed(2)),
    overall_cat_score: overallCatScore,
    cat_band: overallCatScore >= 75 ? 'Severe' : overallCatScore >= 55 ? 'Elevated' : 'Moderate',
    is_demo_seed: true,
    created_at: new Date(),
    updated_at: new Date(),
  };
}

try {
  const db = await getDb();
  const filter = targetCountries.length ? { 'address.country': { $in: targetCountries } } : {};
  const sourceLocations = await db.collection('sov_locations')
    .find(filter, {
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
    .toArray();

  const existingCopeIds = new Set(await db.collection('cope_models').distinct('location_id', filter));
  const existingCatIds = new Set(await db.collection('cat_analysis').distinct('location_id', filter));

  const copeDocs = [];
  const catDocs = [];

  for (const loc of sourceLocations) {
    if (!existingCopeIds.has(loc._id)) copeDocs.push(buildCopeDoc(loc));
    if (!existingCatIds.has(loc._id)) catDocs.push(buildCatDoc(loc));
  }

  if (copeDocs.length) await db.collection('cope_models').insertMany(copeDocs);
  if (catDocs.length) await db.collection('cat_analysis').insertMany(catDocs);

  const summary = {};
  const countries = [...new Set(sourceLocations.map((loc) => loc.address?.country).filter(Boolean))];
  for (const country of countries) {
    summary[country] = {
      sovLocations: await db.collection('sov_locations').countDocuments({ 'address.country': country }),
      copeRecords: await db.collection('cope_models').countDocuments({ country }),
      catRecords: await db.collection('cat_analysis').countDocuments({ country }),
    };
  }

  console.log('Country analytics bulk seed complete.');
  console.log(JSON.stringify({ insertedCope: copeDocs.length, insertedCat: catDocs.length, summary }, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
