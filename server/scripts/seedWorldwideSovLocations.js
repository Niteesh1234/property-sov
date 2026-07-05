import 'dotenv/config';
import { getDb, closeDb } from '../src/db.js';

const countrySeeds = [
  { country: 'USA', cities: [['New York', 'NY', 40.7128, -74.006], ['Chicago', 'IL', 41.8781, -87.6298], ['Houston', 'TX', 29.7604, -95.3698], ['Los Angeles', 'CA', 34.0522, -118.2437], ['Miami', 'FL', 25.7617, -80.1918]] },
  { country: 'Canada', cities: [['Toronto', 'ON', 43.6532, -79.3832], ['Vancouver', 'BC', 49.2827, -123.1207], ['Montreal', 'QC', 45.5017, -73.5673], ['Calgary', 'AB', 51.0447, -114.0719]] },
  { country: 'United Kingdom', cities: [['London', 'London', 51.5072, -0.1276], ['Manchester', 'England', 53.4808, -2.2426], ['Birmingham', 'England', 52.4862, -1.8904]] },
  { country: 'Germany', cities: [['Berlin', 'Berlin', 52.52, 13.405], ['Hamburg', 'Hamburg', 53.5511, 9.9937], ['Frankfurt', 'Hesse', 50.1109, 8.6821], ['Munich', 'Bavaria', 48.1351, 11.582]] },
  { country: 'France', cities: [['Paris', 'Île-de-France', 48.8566, 2.3522], ['Lyon', 'Auvergne-Rhône-Alpes', 45.764, 4.8357], ['Marseille', 'Provence-Alpes-Côte d’Azur', 43.2965, 5.3698]] },
  { country: 'Spain', cities: [['Madrid', 'Madrid', 40.4168, -3.7038], ['Barcelona', 'Catalonia', 41.3874, 2.1686], ['Valencia', 'Valencian Community', 39.4699, -0.3763]] },
  { country: 'Italy', cities: [['Milan', 'Lombardy', 45.4642, 9.19], ['Rome', 'Lazio', 41.9028, 12.4964], ['Turin', 'Piedmont', 45.0703, 7.6869]] },
  { country: 'Netherlands', cities: [['Amsterdam', 'North Holland', 52.3676, 4.9041], ['Rotterdam', 'South Holland', 51.9244, 4.4777], ['The Hague', 'South Holland', 52.0705, 4.3007]] },
  { country: 'Belgium', cities: [['Brussels', 'Brussels', 50.8503, 4.3517], ['Antwerp', 'Flanders', 51.2194, 4.4025]] },
  { country: 'Switzerland', cities: [['Zurich', 'Zurich', 47.3769, 8.5417], ['Geneva', 'Geneva', 46.2044, 6.1432], ['Basel', 'Basel-Stadt', 47.5596, 7.5886]] },
  { country: 'Sweden', cities: [['Stockholm', 'Stockholm', 59.3293, 18.0686], ['Gothenburg', 'Västra Götaland', 57.7089, 11.9746]] },
  { country: 'Norway', cities: [['Oslo', 'Oslo', 59.9139, 10.7522], ['Bergen', 'Vestland', 60.3913, 5.3221]] },
  { country: 'Denmark', cities: [['Copenhagen', 'Capital Region', 55.6761, 12.5683], ['Aarhus', 'Central Jutland', 56.1629, 10.2039]] },
  { country: 'Ireland', cities: [['Dublin', 'Leinster', 53.3498, -6.2603], ['Cork', 'Munster', 51.8985, -8.4756]] },
  { country: 'Australia', cities: [['Sydney', 'NSW', -33.8688, 151.2093], ['Melbourne', 'VIC', -37.8136, 144.9631], ['Brisbane', 'QLD', -27.4698, 153.0251]] },
  { country: 'Japan', cities: [['Tokyo', 'Tokyo', 35.6762, 139.6503], ['Osaka', 'Osaka', 34.6937, 135.5023], ['Nagoya', 'Aichi', 35.1815, 136.9066]] },
  { country: 'South Korea', cities: [['Seoul', 'Seoul', 37.5665, 126.978], ['Busan', 'Busan', 35.1796, 129.0756]] },
  { country: 'China', cities: [['Shanghai', 'Shanghai', 31.2304, 121.4737], ['Beijing', 'Beijing', 39.9042, 116.4074], ['Shenzhen', 'Guangdong', 22.5431, 114.0579]] },
  { country: 'Hong Kong', cities: [['Hong Kong', 'HK', 22.3193, 114.1694]] },
  { country: 'Singapore', cities: [['Singapore', 'Central', 1.3521, 103.8198]] },
  { country: 'UAE', cities: [['Dubai', 'Dubai', 25.2048, 55.2708], ['Abu Dhabi', 'Abu Dhabi', 24.4539, 54.3773]] },
  { country: 'India', cities: [['Mumbai', 'MH', 19.076, 72.8777], ['Delhi', 'DL', 28.6139, 77.209], ['Bengaluru', 'KA', 12.9716, 77.5946], ['Hyderabad', 'TS', 17.385, 78.4867]] },
  { country: 'Pakistan', cities: [['Karachi', 'Sindh', 24.8607, 67.0011], ['Lahore', 'Punjab', 31.5204, 74.3587]] },
  { country: 'Thailand', cities: [['Bangkok', 'Bangkok', 13.7563, 100.5018], ['Phuket', 'Phuket', 7.8804, 98.3923]] },
  { country: 'Malaysia', cities: [['Kuala Lumpur', 'Kuala Lumpur', 3.139, 101.6869], ['Penang', 'Penang', 5.4141, 100.3288]] },
  { country: 'Philippines', cities: [['Manila', 'NCR', 14.5995, 120.9842], ['Cebu', 'Cebu', 10.3157, 123.8854]] },
  { country: 'Indonesia', cities: [['Jakarta', 'Jakarta', -6.2088, 106.8456], ['Surabaya', 'East Java', -7.2575, 112.7521]] },
  { country: 'Brazil', cities: [['São Paulo', 'SP', -23.5505, -46.6333], ['Rio de Janeiro', 'RJ', -22.9068, -43.1729], ['Belo Horizonte', 'MG', -19.9167, -43.9345]] },
  { country: 'Mexico', cities: [['Mexico City', 'CDMX', 19.4326, -99.1332], ['Monterrey', 'NL', 25.6866, -100.3161], ['Guadalajara', 'JAL', 20.6597, -103.3496]] },
  { country: 'Argentina', cities: [['Buenos Aires', 'Buenos Aires', -34.6037, -58.3816], ['Córdoba', 'Córdoba', -31.4201, -64.1888]] },
  { country: 'Chile', cities: [['Santiago', 'Santiago', -33.4489, -70.6693], ['Valparaíso', 'Valparaíso', -33.0472, -71.6127]] },
  { country: 'Colombia', cities: [['Bogotá', 'Bogotá', 4.711, -74.0721], ['Medellín', 'Antioquia', 6.2442, -75.5812]] },
  { country: 'Peru', cities: [['Lima', 'Lima', -12.0464, -77.0428], ['Arequipa', 'Arequipa', -16.409, -71.5375]] },
  { country: 'Saudi Arabia', cities: [['Riyadh', 'Riyadh', 24.7136, 46.6753], ['Jeddah', 'Makkah', 21.4858, 39.1925]] },
  { country: 'South Africa', cities: [['Johannesburg', 'Gauteng', -26.2041, 28.0473], ['Cape Town', 'Western Cape', -33.9249, 18.4241]] },
  { country: 'Egypt', cities: [['Cairo', 'Cairo', 30.0444, 31.2357], ['Alexandria', 'Alexandria', 31.2001, 29.9187]] },
  { country: 'Nigeria', cities: [['Lagos', 'Lagos', 6.5244, 3.3792], ['Abuja', 'FCT', 9.0765, 7.3986]] },
  { country: 'Kenya', cities: [['Nairobi', 'Nairobi', -1.2921, 36.8219], ['Mombasa', 'Mombasa', -4.0435, 39.6682]] },
  { country: 'Turkey', cities: [['Istanbul', 'Istanbul', 41.0082, 28.9784], ['Ankara', 'Ankara', 39.9334, 32.8597]] },
];

const occupancies = ['Office', 'Warehouse', 'Retail', 'Hospitality', 'Healthcare', 'Manufacturing', 'Apartment', 'Data Center', 'Logistics'];
const constructions = ['Joisted Masonry', 'Frame', 'Non-Combustible', 'Masonry Non-Combustible', 'Fire Resistive', 'Reinforced Concrete'];
const roofs = ['TPO', 'Built-Up', 'Metal', 'EPDM', 'Modified Bitumen'];
const floods = ['X', 'AE', 'VE', 'N/A'];
const winds = ['Low', 'Moderate', 'High'];
const streets = ['Main', 'Market', 'Oak', 'Pine', 'Commerce', 'Industrial', 'Broadway', 'Harbor', 'Sunset', 'Central'];

function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function choice(list) { return list[Math.floor(Math.random() * list.length)]; }

function slugifyCountry(country) {
  return country.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
}

try {
  const db = await getDb();
  const latest = await db.collection('sov_locations').find().sort({ _id: -1 }).limit(1).toArray();
  let currentId = (latest[0]?._id || 100000) + 1;
  const docs = [];

  for (const seed of countrySeeds) {
    for (let i = 0; i < 300; i += 1) {
      const [city, region, lat, lng] = choice(seed.cities);
      const buildingValue = Number(rand(350000, 28000000).toFixed(2));
      const contentsValue = Number((buildingValue * rand(0.12, 0.6)).toFixed(2));
      const businessIncomeValue = Number((buildingValue * rand(0.04, 0.35)).toFixed(2));
      const totalInsuredValue = Number((buildingValue + contentsValue + businessIncomeValue).toFixed(2));
      const occupancy = choice(occupancies);
      const construction = choice(constructions);
      const numStories = randInt(1, 35);
      const sqFt = randInt(4000, 900000);

      docs.push({
        _id: currentId++,
        sov_id: `${slugifyCountry(seed.country)}-${Math.random().toString(16).slice(2, 12)}`,
        location_number: 1,
        building_name: `${seed.country} ${occupancy} ${city} ${randInt(100, 999)}`,
        address: {
          street: `${randInt(1, 9999)} ${choice(streets)} Street`,
          city,
          state: region,
          postal_code: String(randInt(10000, 99999)),
          country: seed.country,
          latitude: Number((lat + rand(-0.35, 0.35)).toFixed(4)),
          longitude: Number((lng + rand(-0.35, 0.35)).toFixed(4)),
        },
        occupancy,
        construction_type: construction,
        year_built: randInt(1960, 2024),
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
        sprinklered: Math.random() > 0.4,
        distance_to_fire_station: Number(rand(0.1, 15).toFixed(2)),
        flood_zone: choice(floods),
        wind_zone: choice(winds),
        buildings: [
          {
            building_number: 1,
            occupancy,
            construction_type: construction,
            year_built: randInt(1960, 2024),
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
  }

  await db.collection('sov_locations').insertMany(docs);
  console.log(`Inserted worldwide demo sov_locations: ${docs.length}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDb();
}