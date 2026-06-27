import 'dotenv/config';
import { getDb, closeDb } from '../src/db.js';

const states = [
  ['AL','Birmingham',33.5186,-86.8104],['AK','Anchorage',61.2181,-149.9003],['AZ','Phoenix',33.4484,-112.074],['AR','Little Rock',34.7465,-92.2896],
  ['CA','Los Angeles',34.0522,-118.2437],['CO','Denver',39.7392,-104.9903],['CT','Hartford',41.7658,-72.6734],['DE','Wilmington',39.7391,-75.5398],
  ['FL','Miami',25.7617,-80.1918],['GA','Atlanta',33.749,-84.388],['HI','Honolulu',21.3069,-157.8583],['IA','Des Moines',41.5868,-93.625],
  ['ID','Boise',43.615,-116.2023],['IL','Chicago',41.8781,-87.6298],['IN','Indianapolis',39.7684,-86.1581],['KS','Wichita',37.6872,-97.3301],
  ['KY','Louisville',38.2527,-85.7585],['LA','New Orleans',29.9511,-90.0715],['MA','Boston',42.3601,-71.0589],['MD','Baltimore',39.2904,-76.6122],
  ['ME','Portland',43.6591,-70.2568],['MI','Detroit',42.3314,-83.0458],['MN','Minneapolis',44.9778,-93.265],['MO','Kansas City',39.0997,-94.5786],
  ['MS','Jackson',32.2988,-90.1848],['MT','Billings',45.7833,-108.5007],['NC','Charlotte',35.2271,-80.8431],['ND','Fargo',46.8772,-96.7898],
  ['NE','Omaha',41.2565,-95.9345],['NH','Manchester',42.9956,-71.4548],['NJ','Newark',40.7357,-74.1724],['NM','Albuquerque',35.0844,-106.6504],
  ['NV','Las Vegas',36.1699,-115.1398],['NY','New York',40.7128,-74.006],['OH','Columbus',39.9612,-82.9988],['OK','Oklahoma City',35.4676,-97.5164],
  ['OR','Portland',45.5152,-122.6784],['PA','Philadelphia',39.9526,-75.1652],['RI','Providence',41.824,-71.4128],['SC','Charleston',32.7765,-79.9311],
  ['SD','Sioux Falls',43.5446,-96.7311],['TN','Nashville',36.1627,-86.7816],['TX','Houston',29.7604,-95.3698],['UT','Salt Lake City',40.7608,-111.891],
  ['VA','Richmond',37.5407,-77.436],['VT','Burlington',44.4759,-73.2121],['WA','Seattle',47.6062,-122.3321],['WI','Milwaukee',43.0389,-87.9065],
  ['WV','Charleston',38.3498,-81.6326],['WY','Cheyenne',41.14,-104.8202],['DC','Washington',38.9072,-77.0369]
];

const occupancies = ['Office', 'Warehouse', 'Retail', 'Hospitality', 'Healthcare', 'Manufacturing', 'Apartment', 'Data Center'];
const constructions = ['Joisted Masonry', 'Frame', 'Non-Combustible', 'Masonry Non-Combustible', 'Fire Resistive', 'Reinforced Concrete'];
const roofs = ['TPO', 'Built-Up', 'Metal', 'EPDM', 'Modified Bitumen'];
const floods = ['X', 'AE', 'VE'];
const winds = ['Non-Coastal', 'Tier 1 (Coastal)', 'Standard'];
const streets = ['Main', 'Market', 'Oak', 'Pine', 'Commerce', 'Industrial', 'Broadway', 'Harbor', 'Sunset'];

function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function choice(list) { return list[Math.floor(Math.random() * list.length)]; }

try {
  const db = await getDb();
  const latest = await db.collection('sov_locations').find().sort({ _id: -1 }).limit(1).toArray();
  let currentId = (latest[0]?._id || 50000) + 1;
  const docs = [];

  for (let i = 0; i < 5000; i += 1) {
    const [state, city, lat, lng] = choice(states);
    const buildingValue = Number(rand(250000, 50000000).toFixed(2));
    const contentsValue = Number((buildingValue * rand(0.15, 0.65)).toFixed(2));
    const businessIncomeValue = Number((buildingValue * rand(0.05, 0.4)).toFixed(2));
    const totalInsuredValue = Number((buildingValue + contentsValue + businessIncomeValue).toFixed(2));
    const occupancy = choice(occupancies);
    const construction = choice(constructions);
    const numStories = randInt(1, 25);
    const sqFt = randInt(5000, 1250000);

    docs.push({
      _id: currentId++,
      sov_id: Math.random().toString(16).slice(2, 26),
      location_number: 1,
      building_name: `${occupancy} ${city} ${randInt(100, 999)}`,
      address: {
        street: `${randInt(100, 9999)} ${choice(streets)} Street`,
        city,
        state,
        postal_code: String(randInt(10000, 99999)),
        country: 'USA',
        latitude: Number((lat + rand(-0.45, 0.45)).toFixed(4)),
        longitude: Number((lng + rand(-0.45, 0.45)).toFixed(4)),
      },
      occupancy,
      construction_type: construction,
      year_built: randInt(1955, 2024),
      num_stories: numStories,
      square_footage: sqFt,
      roof_type: choice(roofs),
      values: {
        building_value: buildingValue,
        contents_value: contentsValue,
        business_income_value: businessIncomeValue,
        total_insured_value: totalInsuredValue,
      },
      protection_class: randInt(1, 10),
      sprinklered: Math.random() > 0.35,
      distance_to_fire_station: Number(rand(0.1, 12).toFixed(2)),
      flood_zone: choice(floods),
      wind_zone: choice(winds),
      buildings: [
        {
          building_number: 1,
          occupancy,
          construction_type: construction,
          year_built: randInt(1955, 2024),
          num_stories: numStories,
          square_footage: sqFt,
          roof_type: choice(roofs),
          building_value: buildingValue,
          contents_value: contentsValue,
          business_income_value: businessIncomeValue,
          total_insured_value: totalInsuredValue,
        },
      ],
      is_demo_seed: true,
      created_at: new Date(),
    });
  }

  await db.collection('sov_locations').insertMany(docs);
  console.log(`Inserted extra sov_locations: ${docs.length}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}