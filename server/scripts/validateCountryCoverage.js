import 'dotenv/config';

const API_BASE = process.env.VALIDATION_API_BASE || 'http://localhost:5001';
const LOGIN = { email: 'admin@propertysov.com', password: 'Property@123' };

async function login() {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(LOGIN),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`Login failed: ${data.message || response.statusText}`);
  return data.token;
}

async function fetchJson(path, token) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${path} failed: ${data.message || response.statusText}`);
  return data;
}

const targetCountries = String(process.env.VALIDATE_COUNTRIES || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

try {
  const token = await login();
  const countries = await fetchJson('/api/countries?demoMode=all', token);
  const selectedCountries = targetCountries.length
    ? countries.filter((country) => targetCountries.includes(country.code))
    : countries;

  const report = [];
  for (const country of selectedCountries) {
    const encoded = encodeURIComponent(country.code);
    const [dashboard, properties, cope, cat, insights, mapStates] = await Promise.all([
      fetchJson(`/api/dashboard?country=${encoded}&demoMode=all`, token),
      fetchJson(`/api/properties?country=${encoded}`, token),
      fetchJson(`/api/cope-overview?country=${encoded}&demoMode=all&peril=overall`, token),
      fetchJson(`/api/cat-overview?country=${encoded}&demoMode=all&peril=overall`, token),
      fetchJson(`/api/insights?country=${encoded}&demoMode=all`, token),
      fetchJson(`/api/map-states?country=${encoded}&demoMode=all`, token),
    ]);

    report.push({
      country: country.code,
      dashboardTotals: dashboard.totals,
      propertiesCount: properties.length,
      copeLocations: cope.summary?.totalLocations || 0,
      catLocations: cat.summary?.totalLocations || 0,
      copeTierCount: cope.tiers?.length || 0,
      catBandCount: cat.bands?.length || 0,
      insightsCards: insights.cards?.length || 0,
      mapStatesCount: mapStates.states?.length || 0,
      topStatesCount: dashboard.topStates?.length || 0,
      lobCount: dashboard.lobBreakdown?.length || 0,
      claimsCount: dashboard.claimStatus?.length || 0,
    });
  }

  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}