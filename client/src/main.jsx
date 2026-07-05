import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  Building2,
  Bot,
  CircleDollarSign,
  ClipboardCheck,
  Paperclip,
  Globe2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ComposableMap, Geographies, Geography, Marker } from 'react-simple-maps';
const WORLD_TOPO_JSON = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const bubbleCoords = {
  USA: [-98.5795, 39.8283],
  Canada: [-106.3468, 56.1304],
  Mexico: [-102.5528, 23.6345],
  Brazil: [-51.9253, -14.235],
  'United Kingdom': [-3.435973, 55.378051],
  Germany: [10.4515, 51.1657],
  France: [2.2137, 46.2276],
  Spain: [-3.7492, 40.4637],
  Italy: [12.5674, 41.8719],
  Netherlands: [5.2913, 52.1326],
  Australia: [133.7751, -25.2744],
  Japan: [138.2529, 36.2048],
  Singapore: [103.8198, 1.3521],
  UAE: [53.8478, 23.4241],
  India: [78.9629, 20.5937],
  'South Africa': [22.9375, -30.5595],
  Belgium: [4.4699, 50.5039],
  Switzerland: [8.2275, 46.8182],
  Sweden: [18.6435, 60.1282],
  Norway: [8.4689, 60.472],
  Denmark: [9.5018, 56.2639],
  Ireland: [-8.2439, 53.4129],
  'South Korea': [127.7669, 35.9078],
  China: [104.1954, 35.8617],
  'Hong Kong': [114.1694, 22.3193],
  Malaysia: [101.9758, 4.2105],
  Thailand: [100.9925, 15.87],
  Philippines: [121.774, 12.8797],
  Indonesia: [113.9213, -0.7893],
  Argentina: [-63.6167, -38.4161],
  Chile: [-71.543, -35.6751],
  Colombia: [-74.2973, 4.5709],
  Peru: [-75.0152, -9.19],
  'Saudi Arabia': [45.0792, 23.8859],
  Egypt: [30.8025, 26.8206],
  Nigeria: [8.6753, 9.082],
  Kenya: [37.9062, -0.0236],
  Turkey: [35.2433, 38.9637],
};
import { scaleSequential } from 'd3-scale';
import { interpolateTurbo, interpolateYlOrRd } from 'd3-scale-chromatic';
import './styles.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';
const US_TOPO_JSON = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json';

function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value || 0));
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value || 0));
}

function useCountUp(value, duration = 900) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value || 0);
    const startTime = performance.now();

    function tick(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }, [value, duration]);

  return display;
}

const chartColors = ['#175cd3', '#088ab2', '#6941c6', '#dc6803', '#039855', '#c01048', '#344054', '#b54708'];
const fakeUsaMapStates = [
  { state: 'CA', tiv: 184000000, locations: 42 },
  { state: 'TX', tiv: 156500000, locations: 36 },
  { state: 'FL', tiv: 133200000, locations: 29 },
  { state: 'NY', tiv: 121800000, locations: 24 },
  { state: 'IL', tiv: 101400000, locations: 19 },
  { state: 'PA', tiv: 93200000, locations: 17 },
  { state: 'GA', tiv: 87600000, locations: 15 },
  { state: 'NC', tiv: 84500000, locations: 14 },
  { state: 'NJ', tiv: 79200000, locations: 13 },
  { state: 'VA', tiv: 74800000, locations: 12 },
  { state: 'WA', tiv: 72100000, locations: 12 },
  { state: 'CO', tiv: 68300000, locations: 11 },
  { state: 'AZ', tiv: 65100000, locations: 11 },
  { state: 'OH', tiv: 61400000, locations: 10 },
  { state: 'TN', tiv: 57800000, locations: 9 },
  { state: 'MI', tiv: 55200000, locations: 9 },
  { state: 'MO', tiv: 51700000, locations: 8 },
  { state: 'MN', tiv: 49300000, locations: 8 },
  { state: 'MA', tiv: 46800000, locations: 7 },
  { state: 'IN', tiv: 44500000, locations: 7 },
  { state: 'OR', tiv: 42100000, locations: 7 },
  { state: 'SC', tiv: 39600000, locations: 6 },
  { state: 'MD', tiv: 37400000, locations: 6 },
  { state: 'WI', tiv: 35200000, locations: 6 },
  { state: 'NV', tiv: 33100000, locations: 5 },
  { state: 'LA', tiv: 30900000, locations: 5 },
  { state: 'KY', tiv: 28800000, locations: 5 },
  { state: 'OK', tiv: 26700000, locations: 4 },
  { state: 'UT', tiv: 24600000, locations: 4 },
  { state: 'CT', tiv: 22500000, locations: 4 },
  { state: 'IA', tiv: 20400000, locations: 4 },
  { state: 'KS', tiv: 18600000, locations: 3 },
  { state: 'AL', tiv: 16900000, locations: 3 },
  { state: 'AR', tiv: 15400000, locations: 3 },
  { state: 'NM', tiv: 14100000, locations: 2 },
  { state: 'NE', tiv: 12900000, locations: 2 },
  { state: 'MS', tiv: 10800000, locations: 2 },
  { state: 'ID', tiv: 9800000, locations: 2 },
  { state: 'NH', tiv: 8900000, locations: 2 },
  { state: 'ME', tiv: 8200000, locations: 2 },
  { state: 'RI', tiv: 7600000, locations: 1 },
  { state: 'MT', tiv: 7100000, locations: 1 },
  { state: 'DE', tiv: 6700000, locations: 1 },
  { state: 'WV', tiv: 6200000, locations: 1 },
  { state: 'SD', tiv: 5800000, locations: 1 },
  { state: 'ND', tiv: 5400000, locations: 1 },
  { state: 'VT', tiv: 4900000, locations: 1 },
  { state: 'AK', tiv: 4300000, locations: 1 },
  { state: 'HI', tiv: 3900000, locations: 1 },
  { state: 'DC', tiv: 3400000, locations: 1 },
];
const stateNameToAbbr = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE',
  Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY',
  Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO',
  Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY',
  'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA',
  'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY', 'District of Columbia': 'DC',
};

function compactMoney(value) {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value || 0));
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      {label && <strong>{label}</strong>}
      {payload.map((item) => (
        <p key={item.dataKey} style={{ color: item.color }}>
          {item.name}: {item.dataKey?.toLowerCase().includes('count') ? formatNumber(item.value) : formatMoney(item.value)}
        </p>
      ))}
    </div>
  );
}

function ChartMetric({ label, value, tone = 'blue' }) {
  const numeric = typeof value === 'number' || (!Number.isNaN(Number(value)) && value !== '' && value !== null);
  return (
    <div className={`chart-metric ${tone}`}>
      <span>{label}</span>
      <strong>{numeric && label.toLowerCase().includes('pml') || numeric && label.toLowerCase().includes('tiv') ? formatMoney(Number(value)) : numeric ? formatNumber(Number(value)) : value}</strong>
    </div>
  );
}

function ClaimsLegend({ data }) {
  return (
    <div className="claims-legend">
      {data.map((item, index) => (
        <div key={item.name}>
          <i style={{ background: chartColors[index % chartColors.length] }} />
          <span>{item.name}</span>
          <b>{formatNumber(item.count)}</b>
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note }) {
  const animatedValue = useCountUp(value);
  const isMoney = label.toLowerCase().includes('value');

  return (
    <article className="stat-card">
      <div className="stat-icon">
        <Icon size={22} />
      </div>
      <div>
        <p>{label}</p>
        <strong>{isMoney ? formatMoney(animatedValue) : formatNumber(animatedValue)}</strong>
        <span>{note}</span>
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <article className="stat-card skeleton-card">
      <div className="skeleton-icon" />
      <div>
        <span className="skeleton-line short" />
        <span className="skeleton-line large" />
        <span className="skeleton-line" />
      </div>
    </article>
  );
}

const suggestedQuestions = [
  { label: 'Portfolio TIV', prompt: 'What is the total insured value?' },
  { label: 'Top states', prompt: 'Top states by TIV' },
  { label: 'Claims', prompt: 'Claims by status' },
  { label: 'Policy lines', prompt: 'Policies by line of business' },
  { label: 'CA locations', prompt: 'How many locations are in CA?' },
  { label: 'Occupancies', prompt: 'Top occupancies' },
];

function PropertyCard({ property }) {
  return (
    <article className="property-card">
      <div className="property-art" style={{ background: property.imageGradient }}>
        <span>{property.state}</span>
      </div>
      <div className="property-body">
        <div className="property-title">
          <div>
            <h3>{property.name}</h3>
            <p>
              <MapPin size={15} /> {property.city}, {property.state}
            </p>
          </div>
          <b>{property.riskScore}</b>
        </div>
        <div className="property-grid">
          <span>
            TIV <strong>{formatMoney(property.totalInsuredValue)}</strong>
          </span>
          <span>
            Premium <strong>{formatMoney(property.annualPremium)}</strong>
          </span>
          <span>
            Sq Ft <strong>{formatNumber(property.squareFeet)}</strong>
          </span>
          <span>
            Built <strong>{property.yearBuilt}</strong>
          </span>
        </div>
        <div className="chips">
          <span>{property.occupancy}</span>
          <span>{property.floodZone}</span>
          <span>{property.windZone}</span>
        </div>
      </div>
    </article>
  );
}

function UsaExposureMap({ states }) {
  const [hoveredState, setHoveredState] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [showLabels, setShowLabels] = useState(true);
  const mapData = useMemo(() => (states?.length ? states : fakeUsaMapStates), [states]);
  const exposureByState = useMemo(() => Object.fromEntries(mapData.map((state) => [state.state, state])), [mapData]);
  const maxTiv = Math.max(...mapData.map((state) => state.tiv), 1);
  const colorScale = useMemo(
    () => scaleSequential(interpolateYlOrRd).domain([0, maxTiv]),
    [maxTiv]
  );
  const topLabels = useMemo(() => [...mapData].sort((a, b) => b.tiv - a.tiv).slice(0, 5), [mapData]);

  return (
    <div className="map-card">
      <div className="chart-card-header">
        <div>
          <p>U.S. portfolio footprint</p>
          <h3>Total insured value by state</h3>
        </div>
        <button className="map-toggle" type="button" onClick={() => setShowLabels((value) => !value)}>
          {showLabels ? 'Hide labels' : 'Show labels'}
        </button>
          <span>{hoveredState ? `${hoveredState.state} · ${formatMoney(hoveredState.tiv)}` : 'Hover states'}</span>
      </div>
      <div className="map-wrap">
        {showLabels && (
          <div className="map-label-layer">
            {topLabels.map((state) => (
              <div key={state.state} className="map-label">
                <strong>{state.state}</strong>
                <span>{formatMoney(state.tiv)}</span>
              </div>
            ))}
          </div>
        )}
        {hoveredState && (
          <div className="map-tooltip" style={{ left: tooltipPosition.x + 16, top: tooltipPosition.y + 16 }}>
            <strong>{hoveredState.state}</strong>
            <span>Total insured value</span>
            <b>{formatMoney(hoveredState.tiv)}</b>
            <small>{formatNumber(hoveredState.locations)} locations</small>
          </div>
        )}
        <ComposableMap projection="geoAlbersUsa" width={980} height={560}>
          <Geographies geography={US_TOPO_JSON}>
              {({ geographies }) =>
              geographies.map((geo) => {
                const abbr = stateNameToAbbr[geo.properties.name];
                const exposure = exposureByState[abbr];
                const fill = exposure ? colorScale(exposure.tiv) : '#eef2f7';

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={fill}
                    stroke="#ffffff"
                    strokeWidth={0.75}
                    onMouseEnter={(event) => {
                      setHoveredState(exposure || { state: abbr || geo.properties.name, tiv: 0, locations: 0 });
                      setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY });
                    }}
                    onMouseMove={(event) => setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY })}
                    onMouseLeave={() => setHoveredState(null)}
                    style={{
                      default: { outline: 'none' },
                      hover: { outline: 'none', fill: exposure ? '#0f172a' : '#d9e2ec', cursor: 'pointer' },
                      pressed: { outline: 'none' },
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ComposableMap>
      </div>
      <div className="map-legend heatmap-legend">
        <span>Low TIV{states?.length ? '' : ' (demo data)'}</span>
        <div>
          <i style={{ background: colorScale(maxTiv * 0.05) }} />
          <i style={{ background: colorScale(maxTiv * 0.25) }} />
          <i style={{ background: colorScale(maxTiv * 0.5) }} />
          <i style={{ background: colorScale(maxTiv * 0.75) }} />
          <i style={{ background: colorScale(maxTiv) }} />
        </div>
        <span>High TIV</span>
      </div>
    </div>
  );
}

const fakeWorldMapCountries = [
  { country: 'USA', tiv: 312000000, locations: 88 },
  { country: 'Canada', tiv: 198000000, locations: 41 },
  { country: 'United Kingdom', tiv: 176000000, locations: 38 },
  { country: 'Germany', tiv: 168000000, locations: 36 },
  { country: 'France', tiv: 151000000, locations: 33 },
  { country: 'Japan', tiv: 142000000, locations: 31 },
  { country: 'Australia', tiv: 133000000, locations: 29 },
  { country: 'India', tiv: 124000000, locations: 27 },
  { country: 'Brazil', tiv: 115000000, locations: 25 },
  { country: 'Mexico', tiv: 106000000, locations: 23 },
  { country: 'Spain', tiv: 98000000, locations: 21 },
  { country: 'Italy', tiv: 91000000, locations: 19 },
  { country: 'Netherlands', tiv: 84000000, locations: 18 },
  { country: 'Singapore', tiv: 76000000, locations: 16 },
  { country: 'UAE', tiv: 69000000, locations: 14 },
  { country: 'South Africa', tiv: 62000000, locations: 12 },
  { country: 'Belgium', tiv: 59000000, locations: 12 },
  { country: 'Switzerland', tiv: 57000000, locations: 11 },
  { country: 'Sweden', tiv: 55000000, locations: 11 },
  { country: 'Norway', tiv: 53000000, locations: 10 },
  { country: 'Denmark', tiv: 51000000, locations: 10 },
  { country: 'Ireland', tiv: 49000000, locations: 9 },
  { country: 'South Korea', tiv: 47000000, locations: 9 },
  { country: 'China', tiv: 45000000, locations: 9 },
  { country: 'Hong Kong', tiv: 43000000, locations: 8 },
  { country: 'Malaysia', tiv: 41000000, locations: 8 },
  { country: 'Thailand', tiv: 39000000, locations: 8 },
  { country: 'Philippines', tiv: 37000000, locations: 7 },
  { country: 'Indonesia', tiv: 35000000, locations: 7 },
  { country: 'Argentina', tiv: 33000000, locations: 7 },
  { country: 'Chile', tiv: 31000000, locations: 6 },
  { country: 'Colombia', tiv: 29000000, locations: 6 },
  { country: 'Peru', tiv: 27000000, locations: 6 },
  { country: 'Saudi Arabia', tiv: 25000000, locations: 5 },
  { country: 'Egypt', tiv: 23000000, locations: 5 },
  { country: 'Nigeria', tiv: 21000000, locations: 5 },
  { country: 'Kenya', tiv: 19000000, locations: 4 },
  { country: 'Turkey', tiv: 17000000, locations: 4 },
];

const countryNameAliases = {
  'United States of America': 'USA',
  UnitedStates: 'USA',
  'United States': 'USA',
  Canada: 'Canada',
  Mexico: 'Mexico',
  Brazil: 'Brazil',
  'South Africa': 'South Africa',
  Australia: 'Australia',
  Japan: 'Japan',
  Singapore: 'Singapore',
  India: 'India',
  France: 'France',
  Germany: 'Germany',
  Spain: 'Spain',
  Italy: 'Italy',
  Netherlands: 'Netherlands',
  'United Kingdom': 'United Kingdom',
  'United Arab Emirates': 'UAE',
  UAE: 'UAE',
};

function WorldExposureMap({ countries, selectedCountry, onSelectCountry }) {
  const [hoveredCountry, setHoveredCountry] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [showLabels, setShowLabels] = useState(true);
  const mapData = useMemo(() => (countries?.length ? countries : fakeWorldMapCountries), [countries]);
  const mapDataNormalized = useMemo(() => mapData.map((c) => ({
    code: String(c.code || c._id || c.country || c.name || '').trim(),
    name: String(c.name || c.country || c.code || c._id || '').trim(),
    tiv: Number(c.tiv || 0),
    locations: Number(c.locations || 0),
  })).filter((c) => c.code || c.name), [mapData]);
  const sortedCountries = useMemo(() => [...mapDataNormalized].sort((a, b) => b.tiv - a.tiv), [mapDataNormalized]);
  const exposureByCountry = useMemo(() => {
    const mapped = {};
    mapDataNormalized.forEach((country) => {
      if (country.name) mapped[country.name] = country;
      if (country.code) mapped[country.code] = country;
    });
    Object.entries(countryNameAliases).forEach(([key, alias]) => {
      if (mapped[key] && !mapped[alias]) mapped[alias] = mapped[key];
    });
    return mapped;
  }, [mapDataNormalized]);
  const maxTiv = Math.max(...mapData.map((country) => country.tiv), 1);
  const colorScale = useMemo(() => scaleSequential(interpolateTurbo).domain([0, maxTiv]), [maxTiv]);
  const topCountries = useMemo(() => sortedCountries.slice(0, 5), [sortedCountries]);
  const bubbleCountries = sortedCountries.filter((country) => (country.name || country.code) !== 'Unknown');
  const labelCountries = topCountries.filter((country) => bubbleCoords[country.name]);
  const selectedCountryData = mapDataNormalized.find((country) => country.code === selectedCountry || country.name === selectedCountry) || exposureByCountry[selectedCountry] || null;

  return (
    <div className="map-card">
      <div className="chart-card-header">
        <div>
          <p>Worldwide portfolio footprint</p>
          <h3>Total insured value by country</h3>
        </div>
      </div>
      <div className="world-map-layout">
        <div className="map-wrap world-map-wrap">
          {showLabels && (
            <div className="world-label-pills">
              {labelCountries.map((country) => (
                <button key={country.code || country.name} type="button" onClick={() => onSelectCountry?.(country.code || country.name)}>
                  {country.name || country.code}
                </button>
              ))}
            </div>
          )}
          {hoveredCountry && (
            <div className="map-tooltip" style={{ left: tooltipPosition.x + 16, top: tooltipPosition.y + 16 }}>
              <strong>{hoveredCountry.name || hoveredCountry.country}</strong>
              <span>Total insured value</span>
              <b>{formatMoney(hoveredCountry.tiv)}</b>
              <small>{formatNumber(hoveredCountry.locations)} locations</small>
            </div>
          )}
          <ComposableMap projection="geoNaturalEarth1" width={980} height={560}>
            <Geographies geography={WORLD_TOPO_JSON}>
              {({ geographies }) => geographies.map((geo) => {
                const geoName = geo.properties.name;
                const alias = countryNameAliases[geoName] || geoName;
                const exposure = exposureByCountry[alias] || exposureByCountry[geoName] || exposureByCountry[geo.properties.iso_a3];
                const isSelected = alias === selectedCountry || geoName === selectedCountry || (exposure && (exposure.code === selectedCountry));
                const fill = exposure ? colorScale(exposure.tiv) : '#eef2f7';

                const target = exposure || (exposureByCountry[alias] || exposureByCountry[geoName]);

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={fill}
                    stroke={isSelected ? '#111827' : '#ffffff'}
                    strokeWidth={isSelected ? 1.8 : 0.55}
                    onClick={() => {
                      const code = target?.code || target?.name || alias;
                      onSelectCountry?.(code);
                    }}
                    onMouseEnter={(event) => {
                      setHoveredCountry(exposure || { name: alias, tiv: 0, locations: 0 });
                      setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY });
                    }}
                    onMouseMove={(event) => setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY })}
                    onMouseLeave={() => setHoveredCountry(null)}
                    style={{
                      default: { outline: 'none' },
                      hover: { outline: 'none', fill: exposure ? '#4c1d95' : '#d9e2ec', cursor: 'pointer' },
                      pressed: { outline: 'none' },
                    }}
                  />
                );
              })}
            </Geographies>

            {bubbleCountries.map((country) => {
              const coords = bubbleCoords[country.name];
              if (!coords) return null;

              const bubbleSize = Math.max(5, Math.sqrt((country.tiv || 0) / maxTiv) * 18);

              return (
                <Marker key={country.code || country.name || country.country} coordinates={coords}>
                  <g
                    onClick={() => onSelectCountry?.(country.code || country.name)}
                    onMouseEnter={(event) => {
                      setHoveredCountry(country);
                      setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY });
                    }}
                    onMouseMove={(event) => setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY })}
                    onMouseLeave={() => setHoveredCountry(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle r={bubbleSize + 3} fill="rgba(255,255,255,0.38)" />
                    <circle r={bubbleSize} fill={colorScale(country.tiv)} fillOpacity="0.76" stroke="#fff" strokeWidth={1.6} />
                  </g>
                </Marker>
              );
            })}
          </ComposableMap>
        </div>

        <aside className="world-country-list">
          <div className="world-country-list-header">
            <strong>All countries</strong>
            <span>{formatNumber(sortedCountries.length)} markets</span>
          </div>
          <div className="world-country-items">
            {sortedCountries.map((country, index) => {
              const isActive = country.code === selectedCountry || country.name === selectedCountry;

              return (
                <button
                  key={country.code || country.name}
                  type="button"
                  className={`world-country-item${isActive ? ' active' : ''}`}
                  onClick={() => onSelectCountry?.(country.code || country.name)}
                >
                  <span className="world-country-rank">{index + 1}</span>
                  <span className="world-country-copy">
                    <strong>{country.name || country.code}</strong>
                    <small>{formatNumber(country.locations)} locations</small>
                  </span>
                  <span className="world-country-value">{formatMoney(country.tiv)}</span>
                </button>
              );
            })}
          </div>
        </aside>
    </div>
      <div className="map-legend heatmap-legend">
        <span>Low TIV{countries?.length ? '' : ' (demo data)'}</span>
        <div>
          <i style={{ background: colorScale(maxTiv * 0.05) }} />
          <i style={{ background: colorScale(maxTiv * 0.25) }} />
          <i style={{ background: colorScale(maxTiv * 0.5) }} />
          <i style={{ background: colorScale(maxTiv * 0.75) }} />
          <i style={{ background: colorScale(maxTiv) }} />
        </div>
        <span>High TIV{countries?.length ? '' : ' (demo data)'}</span>
      </div>

      <div className="selected-country-callout">
        <strong>{selectedCountryData?.name || selectedCountry || 'Global'} selected</strong>
        <span>
          {selectedCountryData
            ? `${formatMoney(selectedCountryData.tiv)} total insured value across ${formatNumber(selectedCountryData.locations)} scheduled locations.`
            : 'Select a country from the map or list to scope the dashboard.'}
        </span>
      </div>
    </div>
  );
}

function normalizeMapStates(states = []) {
  return states
    .map((state) => ({
      state: String(state.state || state._id || '').trim(),
      tiv: Number(state.tiv || 0),
      locations: Number(state.locations || state.count || 0),
    }))
    .filter((state) => state.state);
}

function SelectedCountryMap({ country, locations = [], countries = [] }) {
  const [hoveredLocation, setHoveredLocation] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const mapLocations = useMemo(
    () => (locations || []).filter((loc) => Number.isFinite(Number(loc.address?.longitude)) && Number.isFinite(Number(loc.address?.latitude))),
    [locations]
  );

  const selectedCountryData = useMemo(() => {
    const match = (countries || []).find((c) => c.code === country || c.name === country || c.country === country);
    return match || null;
  }, [countries, country]);

  const totalSelectedTiv = useMemo(
    () => mapLocations.reduce((sum, loc) => sum + Number(loc.values?.total_insured_value || 0), 0),
    [mapLocations]
  );
  const totalSelectedLocations = mapLocations.length;
  const countryDisplayName = selectedCountryData?.name || country;
  const displayTiv = selectedCountryData?.tiv || totalSelectedTiv;
  const displayLocations = selectedCountryData?.locations || totalSelectedLocations;

  const countryCenter = bubbleCoords[country] || bubbleCoords[countryNameAliases?.[country]] || null;
  const projection = countryCenter ? 'geoMercator' : 'geoNaturalEarth1';
  const projectionConfig = countryCenter ? { center: countryCenter, scale: 700 } : undefined;

  return (
    <div className="map-card selected-country-map">
      <div className="chart-card-header selected-country-summary">
        <div>
          <p>{countryDisplayName} portfolio footprint</p>
          <h3>Total insured value in {countryDisplayName}</h3>
        </div>
        <span>{formatMoney(displayTiv)} · {formatNumber(displayLocations)} locations</span>
      </div>
      <div className="map-wrap world-map-wrap">
        {hoveredLocation && (
          <div className="map-tooltip" style={{ left: tooltipPosition.x + 16, top: tooltipPosition.y + 16 }}>
            <strong>{hoveredLocation.building_name || hoveredLocation.address?.city || 'Location'}</strong>
            <span>{hoveredLocation.address?.state || hoveredLocation.address?.city || countryDisplayName}</span>
            <b>{formatMoney(hoveredLocation.values?.total_insured_value)}</b>
            <small>{hoveredLocation.address?.country || countryDisplayName}</small>
          </div>
        )}
        <ComposableMap projection={projection} projectionConfig={projectionConfig} width={980} height={560}>
          <Geographies geography={WORLD_TOPO_JSON}>
            {({ geographies }) => geographies.map((geo) => {
              const geoName = geo.properties.name;
              const alias = countryNameAliases[geoName] || geoName;
              if (!(alias === country || geoName === country)) return null;
              return (
                <Geography key={geo.rsmKey} geography={geo} fill={'#f1f5f9'} stroke={'#1e3a8a'} strokeWidth={1} />
              );
            })}
          </Geographies>

          {mapLocations.map((loc) => (
            <Marker key={loc._id} coordinates={[Number(loc.address.longitude), Number(loc.address.latitude)]}>
              <g
                onMouseEnter={(event) => {
                  setHoveredLocation(loc);
                  setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY });
                }}
                onMouseMove={(event) => setTooltipPosition({ x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY })}
                onMouseLeave={() => setHoveredLocation(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle r={8} fill="#c026d3" stroke="#fff" strokeWidth={1} />
              </g>
            </Marker>
          ))}
        </ComposableMap>
      </div>
      <div className="selected-country-callout">
        <strong>{countryDisplayName} exposure</strong>
        <span>{formatMoney(displayTiv)} total insured value across {formatNumber(displayLocations)} SOV locations in {countryDisplayName}.</span>
      </div>
    </div>
  );
}

function buildFallbackMapStates(sourceStates = []) {
  const normalized = normalizeMapStates(sourceStates);
  if (normalized.length) return normalized;
  return fakeUsaMapStates;
}

function App() {
  const [session, setSession] = useState(() => {
    const token = localStorage.getItem('propertySovToken');
    const user = localStorage.getItem('propertySovUser');
    return token && user ? { token, user: JSON.parse(user) } : null;
  });
  const [loginForm, setLoginForm] = useState({ email: 'admin@propertysov.com', password: 'Property@123' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [properties, setProperties] = useState([]);
  const [locations, setLocations] = useState([]);
  const [countries, setCountries] = useState([]);
  const [insights, setInsights] = useState(null);
  const [copeOverview, setCopeOverview] = useState(null);
  const [catOverview, setCatOverview] = useState(null);
  const [mapStates, setMapStates] = useState([]);
  const [demoMode, setDemoMode] = useState('all');
  const [copeCatFilters, setCopeCatFilters] = useState({ state: '', occupancy: '', construction: '', peril: 'overall' });
  const [selectedCountry, setSelectedCountry] = useState('USA');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatDocument, setChatDocument] = useState(null);
  const chatMessagesRef = useRef(null);
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: 'Hi, I can answer questions about portfolio TIV, premiums, claims, policies, clients, locations, states, and occupancies.' },
  ]);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [chatMessages, chatLoading, chatOpen]);

  async function apiFetch(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(options.headers || {}),
    };

    return fetch(`${API_BASE}${path}`, { ...options, headers });
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('propertySovToken', data.token);
      localStorage.setItem('propertySovUser', JSON.stringify(data.user));
      setSession({ token: data.token, user: data.user });
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('propertySovToken');
    localStorage.removeItem('propertySovUser');
    setSession(null);
    setDashboard(null);
    setProperties([]);
    setLocations([]);
  }

  async function loadLocations(query = '') {
    const params = new URLSearchParams({ limit: '8' });
    if (query) params.set('search', query);
    if (selectedCountry) params.set('country', selectedCountry);
    params.set('demoMode', demoMode);
    const response = await apiFetch(`/api/sov-locations?${params}`);
    const data = await response.json();
    setLocations(data.items || []);
  }

  async function loadCountries() {
    const response = await apiFetch(`/api/countries?demoMode=${encodeURIComponent(demoMode)}`);
    if (!response.ok) return;
    const data = await response.json();
    setCountries(data);
    if (data?.[0]?.code && !selectedCountry) setSelectedCountry(data[0].code);
  }

  async function loadDashboardData({ showRefreshing = false } = {}) {
    if (!session?.token) return;

    try {
      setError('');
      if (showRefreshing) setRefreshing(true);
      else setLoading(true);

      const filterParams = new URLSearchParams();
      if (copeCatFilters.state) filterParams.set('state', copeCatFilters.state);
      if (copeCatFilters.occupancy) filterParams.set('occupancy', copeCatFilters.occupancy);
      if (copeCatFilters.construction) filterParams.set('construction', copeCatFilters.construction);
      if (copeCatFilters.peril) filterParams.set('peril', copeCatFilters.peril);
      if (selectedCountry) filterParams.set('country', selectedCountry);
      filterParams.set('demoMode', demoMode);
      const dashboardParams = new URLSearchParams({ demoMode });
      if (selectedCountry) dashboardParams.set('country', selectedCountry);
      const propertiesParams = new URLSearchParams();
      if (selectedCountry) propertiesParams.set('country', selectedCountry);
      const [dashboardRes, propertiesRes, copeRes, catRes, mapStatesRes] = await Promise.all([
        apiFetch(`/api/dashboard?${dashboardParams}`),
        apiFetch(`/api/properties?${propertiesParams}`),
        apiFetch(`/api/cope-overview?${filterParams}`),
        apiFetch(`/api/cat-overview?${filterParams}`),
        apiFetch(`/api/map-states?${filterParams}`),
      ]);

      if (!dashboardRes.ok || !propertiesRes.ok) {
        if (dashboardRes.status === 401 || propertiesRes.status === 401) {
          handleLogout();
          throw new Error('Your session expired. Please sign in again.');
        }
        throw new Error('Could not load API data. Start the backend with npm run server.');
      }

      setDashboard(await dashboardRes.json());
      setProperties(await propertiesRes.json());
      if (copeRes.ok) setCopeOverview(await copeRes.json());
      if (catRes.ok) setCatOverview(await catRes.json());
      if (mapStatesRes.ok) {
        const mapPayload = await mapStatesRes.json();
        setMapStates(buildFallbackMapStates(mapPayload.states));
      } else {
        setMapStates(buildFallbackMapStates());
      }
      const insightsParams = new URLSearchParams({ demoMode });
      if (selectedCountry) insightsParams.set('country', selectedCountry);
      const insightsRes = await apiFetch(`/api/insights?${insightsParams}`);
      if (insightsRes.ok) setInsights(await insightsRes.json());
      await loadCountries();
      await loadLocations();
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDashboardData();
  }, [session?.token, selectedCountry, copeCatFilters.state, copeCatFilters.occupancy, copeCatFilters.construction, copeCatFilters.peril, demoMode]);

  const topLob = useMemo(() => dashboard?.lobBreakdown?.slice(0, 5) || [], [dashboard]);
  const lobChart = useMemo(
    () => (dashboard?.lobBreakdown || []).map((item) => ({ name: item._id, premium: item.premium, policies: item.count })),
    [dashboard]
  );
  const stateChart = useMemo(
    () => (dashboard?.topStates || []).map((item) => ({ state: item._id, tiv: item.tiv, locations: item.count })),
    [dashboard]
  );
  const claimsChart = useMemo(
    () => (dashboard?.claimStatus || []).map((item) => ({ name: item._id, count: item.count, amount: item.amount })),
    [dashboard]
  );
  const totalClaimAmount = useMemo(() => claimsChart.reduce((sum, item) => sum + Number(item.amount || 0), 0), [claimsChart]);
  const topState = stateChart[0];
  const topLobItem = lobChart[0];

  async function handleSearch(event) {
    event.preventDefault();
    await loadLocations(search);
  }

  function downloadSovCsv() {
    // Use fetch so we can send Authorization header, then trigger browser download.
    apiFetch(`/api/export/sov-locations.csv?country=${encodeURIComponent(selectedCountry || '')}`)
      .then((response) => response.blob())
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `sov-locations-${selectedCountry || 'all'}.csv`;
        link.click();
        URL.revokeObjectURL(objectUrl);
      });
  }

  async function sendChatMessage(message) {
    const prompt = String(message || chatInput).trim();
    if (!prompt) return;

    setChatInput('');
    setChatMessages((items) => [...items, { role: 'user', content: prompt }]);
    setChatLoading(true);

    try {
      const response = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message: prompt, documentId: chatDocument?.documentId || null }),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Chat request failed');

      setChatMessages((items) => [...items, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      setChatMessages((items) => [...items, { role: 'assistant', content: err.message }]);
    } finally {
      setChatLoading(false);
    }
  }

  function clearChat() {
    setChatMessages([
      { role: 'assistant', content: 'Chat cleared. Ask me about portfolio exposure, claims, premiums, SOV locations, or policy lines.' },
    ]);
    setChatDocument(null);
  }

  async function handleChatFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    setChatLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/chat/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.token}`,
        },
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Upload failed');

      setChatDocument(data);
      setChatMessages((items) => [...items, { role: 'assistant', content: `Uploaded ${data.filename}. ${data.summary}` }]);
    } catch (err) {
      setChatMessages((items) => [...items, { role: 'assistant', content: err.message }]);
    } finally {
      setChatLoading(false);
      event.target.value = '';
    }
  }

  if (!session) {
    return (
      <main className="login-shell">
        <section className="login-panel">
          <div className="login-brand">
            <div className="brand-mark"><ShieldCheck size={22} /></div>
            <div>
              <strong>Property SOV</strong>
              <span>Secure portfolio access</span>
            </div>
          </div>
          <h1>Sign in to continue</h1>
          <p>Access portfolio analytics, SOV locations, property risk profiles, and claims intelligence.</p>

          <form className="login-form" onSubmit={handleLogin}>
            <label>
              Email
              <input
                value={loginForm.email}
                onChange={(event) => setLoginForm((form) => ({ ...form, email: event.target.value }))}
                type="email"
                autoComplete="email"
              />
            </label>
            <label>
              Password
              <input
                value={loginForm.password}
                onChange={(event) => setLoginForm((form) => ({ ...form, password: event.target.value }))}
                type="password"
                autoComplete="current-password"
              />
            </label>
            {loginError && <div className="login-error">{loginError}</div>}
            <button type="submit" disabled={loginLoading}>{loginLoading ? 'Signing in...' : 'Sign in'}</button>
          </form>
          <div className="demo-credentials">
            Demo account: <b>admin@propertysov.com</b> / <b>Property@123</b>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark"><ShieldCheck size={20} /></div>
          <div>
            <strong>Property SOV</strong>
            <span>Risk Platform</span>
          </div>
        </div>
        <div className="sidebar-section-label">Workspace</div>
        <a className="side-link active" href="#portfolio"><Building2 size={18} /> Portfolio</a>
        <a className="side-link" href="#analytics"><Activity size={18} /> Analytics</a>
        <a className="side-link" href="#locations"><Search size={18} /> Locations</a>
        <a className="side-link" href="#profiles"><ShieldCheck size={18} /> Risk Profiles</a>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Insurance / Property / SOV</span>
            <h1>Portfolio Dashboard</h1>
          </div>
          <div className="topbar-actions">
            <span>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Preparing workspace'}</span>
            <button className="button ghost-button" type="button" onClick={() => loadDashboardData({ showRefreshing: true })} disabled={refreshing}>{refreshing ? 'Refreshing...' : 'Refresh'}</button>
            <span>{session.user?.fullName || session.user?.email}</span>
            <button className="button ghost-button" type="button" onClick={handleLogout}>Logout</button>
            <a className="button primary" href="#analytics">View Analytics</a>
          </div>
        </header>

        <section className="page-summary">
          <p>
            Operational view of insured values, policy performance, claim severity, geographic exposure, and scheduled location risk.
          </p>
        </section>

        <section className="section country-control-section">
          <div className="country-control">
            <div>
              <p className="eyebrow dark"><Globe2 size={16} /> Country scope</p>
              <h2>Geographic portfolio selection</h2>
              <span>Select a geography to scope portfolio locations, exposure analytics, and map views.</span>
            </div>
            <div className="country-picker">
              <select value={selectedCountry} onChange={(event) => setSelectedCountry(event.target.value)}>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>{country.name}</option>
                ))}
              </select>
              <div className="country-summary">
                <strong>{selectedCountry || 'No country selected'}</strong>
                <small>{formatNumber(countries.find((country) => country.code === selectedCountry)?.locations)} locations · {formatMoney(countries.find((country) => country.code === selectedCountry)?.tiv)}</small>
              </div>
            </div>
            <div className={`country-scope-check ${dashboard?.metadata?.selectedCountry === selectedCountry ? 'valid' : 'invalid'}`}>
              {dashboard?.metadata?.selectedCountry === selectedCountry
                ? `Country data is scoped to ${selectedCountry}.`
                : `Selected country: ${selectedCountry} — refresh if the data does not match.`}
            </div>
          </div>
        </section>

      {error && <div className="error">{error}</div>}

      <section className="section stats" id="portfolio">
        {loading ? (
          Array.from({ length: 5 }).map((_, index) => <SkeletonCard key={index} />)
        ) : (
          <>
            <StatCard icon={Building2} label="SOV Locations" value={dashboard?.totals?.locations} note="property schedules" />
            <StatCard icon={CircleDollarSign} label="Total Insured Value" value={dashboard?.totals?.totalInsuredValue} note="building + contents + BI" />
            <StatCard icon={ClipboardCheck} label="Policies" value={dashboard?.totals?.policies} note="active and historical" />
            <StatCard icon={Activity} label="Claims" value={dashboard?.totals?.claims} note="loss history" />
            <StatCard icon={Users} label="Clients" value={dashboard?.totals?.clients} note="insured accounts" />
          </>
        )}
      </section>

      <section className="section insights-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><Bot size={16} /> Portfolio intelligence</p>
            <h2>Portfolio risk signals and recommended actions</h2>
          </div>
          <button className="button ghost-button" type="button" onClick={downloadSovCsv}>Export SOV CSV</button>
        </div>
        <div className="insight-grid">
          {(insights?.cards || []).map((card) => (
            <article className="insight-card" key={card.type}>
              <div className="insight-card-top">
                <span>{card.type}</span>
                <b className={`severity ${card.severity.toLowerCase()}`}>{card.severity}</b>
              </div>
              <h3>{card.title}</h3>
              <strong>{card.value}</strong>
              <p>{card.recommendation}</p>
            </article>
          ))}
          {!insights && Array.from({ length: 4 }).map((_, index) => <SkeletonCard key={index} />)}
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><ShieldCheck size={16} /> COPE modelling</p>
            <h2>Construction, occupancy, protection and exposure intelligence</h2>
          </div>
        </div>
        <div className="filter-row">
          <select value={copeCatFilters.state} onChange={(e) => setCopeCatFilters((f) => ({ ...f, state: e.target.value }))}>
            <option value="">All states</option>
            {(dashboard?.topStates || []).map((state) => <option key={state._id} value={state._id}>{state._id}</option>)}
          </select>
          <input placeholder="Filter occupancy" value={copeCatFilters.occupancy} onChange={(e) => setCopeCatFilters((f) => ({ ...f, occupancy: e.target.value }))} />
          <input placeholder="Filter construction" value={copeCatFilters.construction} onChange={(e) => setCopeCatFilters((f) => ({ ...f, construction: e.target.value }))} />
        </div>
        <div className="chart-metrics-row">
          <ChartMetric label="Average COPE score" value={copeOverview?.summary?.avgCopeScore ? copeOverview.summary.avgCopeScore.toFixed(1) : '0'} tone="blue" />
          <ChartMetric label="COPE locations" value={copeOverview?.summary?.totalLocations || 0} tone="green" />
          <ChartMetric label="Avg maintenance" value={copeOverview?.summary?.avgMaintenance ? copeOverview.summary.avgMaintenance.toFixed(1) : '0'} tone="purple" />
          <ChartMetric label="Most challenged" value={copeOverview?.topRisk?.[0]?.state || 'N/A'} tone="orange" />
        </div>
        <div className="charts-grid">
          <div className="chart-card chart-card-wide">
            <div className="chart-card-header"><div><p>Underwriting tier mix</p><h3>COPE underwriting distribution</h3></div></div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={(copeOverview?.tiers || []).map((item) => ({ name: item._id, count: item.count }))} margin={{ top: 18, right: 18, left: 8, bottom: 18 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(102,112,133,.18)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Locations" radius={[10, 10, 0, 0]} fill="#175cd3" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <div className="chart-card-header compact"><div><p>Challenged risks</p><h3>Lowest COPE scores</h3></div></div>
            <div className="mini-list">
              {(copeOverview?.topRisk || []).slice(0, 6).map((item) => (
                <div key={item._id}><span>{item.building_name || 'Unnamed'}</span><b>{item.cope_score}</b><small>{item.state} · {item.underwriting_tier}</small></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><Activity size={16} /> SOV CAT analyser</p>
            <h2>Catastrophe score and probable maximum loss analysis</h2>
          </div>
        </div>
        <div className="filter-row">
          <select value={copeCatFilters.peril} onChange={(e) => setCopeCatFilters((f) => ({ ...f, peril: e.target.value }))}>
            <option value="overall">Overall CAT</option>
            <option value="wildfire">Wildfire</option>
            <option value="flood">Flood</option>
            <option value="hurricane">Hurricane</option>
            <option value="earthquake">Earthquake</option>
            <option value="convective_storm">Convective Storm</option>
          </select>
          <span className="scenario-pill">Scenario model active</span>
        </div>
        <div className="chart-metrics-row">
          <ChartMetric label="Average CAT score" value={catOverview?.summary?.avgCatScore ? catOverview.summary.avgCatScore.toFixed(1) : '0'} tone="blue" />
          <ChartMetric label="CAT locations" value={catOverview?.summary?.totalLocations || 0} tone="green" />
          <ChartMetric label="Total CAT TIV" value={catOverview?.summary?.totalTiv || 0} tone="purple" />
          <ChartMetric label="Top hotspot" value={catOverview?.perilHotspots?.[0]?._id || 'N/A'} tone="orange" />
        </div>
        <div className="chart-metrics-row scenario-row">
          <ChartMetric label="Scenario PML 100yr" value={catOverview?.scenario?.totalScenario100 || 0} tone="blue" />
          <ChartMetric label="Scenario PML 250yr" value={catOverview?.scenario?.totalScenario250 || 0} tone="green" />
          <ChartMetric label="Scenario PML 500yr" value={catOverview?.scenario?.totalScenario500 || 0} tone="purple" />
          <ChartMetric label="Peril focus" value={catOverview?.peril || 'overall'} tone="orange" />
        </div>
        <div className="charts-grid">
          <div className="chart-card chart-card-wide">
            <div className="chart-card-header"><div><p>CAT hotspot states</p><h3>Average catastrophe score by state</h3></div></div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={(catOverview?.perilHotspots || []).map((item) => ({ name: item._id, avgCat: item.avgCat }))} margin={{ top: 18, right: 18, left: 8, bottom: 18 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(102,112,133,.18)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="avgCat" name="CAT Score" radius={[10, 10, 0, 0]} fill="#b54708" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <div className="chart-card-header compact"><div><p>Top CAT locations</p><h3>Highest CAT scores</h3></div></div>
            <div className="mini-list">
              {(catOverview?.topCatLocations || []).slice(0, 6).map((item) => (
                <div key={item._id}><span>{item.building_name || 'Unnamed'}</span><b>{item.overall_cat_score}</b><small>{item.state} · {item.cat_band}</small></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section split">
        <div className="panel">
          <h2>Line of business premium mix</h2>
          <div className="bars">
            {topLob.map((item) => {
              const max = Math.max(...topLob.map((lob) => lob.premium), 1);
              return (
                <div className="bar-row" key={item._id}>
                  <span>{item._id}</span>
                  <div><i style={{ width: `${(item.premium / max) * 100}%` }} /></div>
                  <b>{formatMoney(item.premium)}</b>
                </div>
              );
            })}
          </div>
        </div>
        <div className="panel dark-panel">
          <h2>Top states by insured value</h2>
          <div className="state-list">
            {(dashboard?.topStates || []).map((state) => (
              <div key={state._id}>
                <span>{state._id}</span>
                <strong>{formatMoney(state.tiv)}</strong>
                <small>{formatNumber(state.count)} locations</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section charts-section" id="analytics">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><Activity size={16} /> Executive analytics</p>
            <h2>Premium, claim, and geographic exposure analytics</h2>
          </div>
        </div>

        <div className="chart-metrics-row">
          <ChartMetric label="Total annual premium" value={formatMoney(dashboard?.totals?.annualPremium)} tone="blue" />
          <ChartMetric label="Total insured value" value={formatMoney(dashboard?.totals?.totalInsuredValue)} tone="green" />
          <ChartMetric label="Claim severity" value={formatMoney(totalClaimAmount)} tone="purple" />
          <ChartMetric label="Largest state exposure" value={topState ? `${topState.state} · ${formatMoney(topState.tiv)}` : '—'} tone="orange" />
        </div>

        {loading ? (
          <div className="map-card dynamic-placeholder"><div className="pulse-dot" /> Loading geographic exposure...</div>
        ) : (
          <div className="maps-split">
            <WorldExposureMap countries={countries} selectedCountry={selectedCountry} onSelectCountry={setSelectedCountry} />
            {selectedCountry === 'USA' ? (
              <UsaExposureMap states={mapStates} />
            ) : (
              <SelectedCountryMap country={selectedCountry} locations={locations} countries={countries} />
            )}
          </div>
        )}

        <div className="charts-grid">
          <div className="chart-card chart-card-wide">
            <div className="chart-card-header">
              <div>
                <p>Premium concentration</p>
                <h3>Annual premium by line of business</h3>
                <small>Ranked view of premium contribution by portfolio segment.</small>
              </div>
              <span>{topLobItem ? `${topLobItem.name} leads` : 'Portfolio'}</span>
            </div>
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={lobChart} margin={{ top: 18, right: 18, left: 8, bottom: 54 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(102,112,133,.18)" />
                <XAxis dataKey="name" angle={-24} textAnchor="end" interval={0} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tickFormatter={compactMoney} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="premium" name="Premium" radius={[14, 14, 0, 0]}>
                  {lobChart.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="chart-card-header compact">
              <div>
                <p>Claims operations</p>
                <h3>Claims by status</h3>
                <small>Distribution of claim inventory across operational states.</small>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={claimsChart} dataKey="count" nameKey="name" innerRadius={74} outerRadius={118} paddingAngle={4}>
                  {claimsChart.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <ClaimsLegend data={claimsChart} />
          </div>

          <div className="chart-card chart-card-wide">
            <div className="chart-card-header">
              <div>
                <p>Geographic exposure</p>
                <h3>Top states by total insured value</h3>
                <small>Exposure ranking based on scheduled location values.</small>
              </div>
              <span>{formatNumber(dashboard?.totals?.locations)} locations</span>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={stateChart} margin={{ top: 18, right: 24, left: 8, bottom: 8 }}>
                <defs>
                  <linearGradient id="tivGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(100,116,139,.2)" />
                <XAxis dataKey="state" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tickFormatter={compactMoney} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="tiv" name="Total Insured Value" stroke="#2563eb" strokeWidth={4} fill="url(#tivGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="chart-card-header compact">
              <div>
                <p>Claim severity</p>
                <h3>Loss amount by status</h3>
                <small>Severity view using aggregate claim amount by status.</small>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={claimsChart} layout="vertical" margin={{ top: 12, right: 22, left: 42, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(100,116,139,.2)" />
                <XAxis type="number" tickFormatter={compactMoney} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} width={82} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="amount" name="Claim Amount" radius={[0, 14, 14, 0]} fill="#7c3aed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="section" id="profiles">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><ShieldCheck size={16} /> Curated portfolio records</p>
            <h2>Featured property risk profiles</h2>
          </div>
        </div>
        <div className="property-list">
          {properties.map((property) => <PropertyCard key={property._id} property={property} />)}
        </div>
      </section>

      <section className="section locations" id="locations">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark"><Search size={16} /> Location intelligence</p>
            <h2>Search scheduled property locations {selectedCountry ? `in ${selectedCountry}` : ''}</h2>
          </div>
          <form onSubmit={handleSearch}>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search city, state, occupancy..." />
            <button>Search</button>
          </form>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Building</th>
                <th>City</th>
                <th>Occupancy</th>
                <th>Construction</th>
                <th>TIV</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="table-skeleton-row"><td colSpan="5"><span /></td></tr>
                ))
              ) : locations.map((location) => (
                <tr key={location._id}>
                  <td>{location.building_name}</td>
                  <td>{location.address?.city}, {location.address?.state}</td>
                  <td>{location.occupancy}</td>
                  <td>{location.construction_type}</td>
                  <td>{formatMoney(location.values?.total_insured_value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
        <div className={`chatbot ${chatOpen ? 'open' : ''}`}>
          {chatOpen && (
            <section className="chat-panel">
              <div className="chat-header">
                <div>
                  <strong>Portfolio Assistant</strong>
                  <span>MongoDB portfolio intelligence</span>
                </div>
                <div className="chat-header-actions">
                  <button type="button" onClick={clearChat}>Clear</button>
                  <button type="button" onClick={() => setChatOpen(false)}><X size={18} /></button>
                </div>
              </div>
              <div className="chat-suggestions">
                {suggestedQuestions.map((question) => (
                  <button key={question.label} type="button" onClick={() => sendChatMessage(question.prompt)} disabled={chatLoading}>{question.label}</button>
                ))}
              </div>
              {chatDocument && <div className="chat-upload-row"><span className="uploaded-file-pill">{chatDocument.filename}</span></div>}
              <div className="chat-messages" ref={chatMessagesRef}>
                {chatMessages.map((message, index) => (
                  <div key={index} className={`chat-message ${message.role}`}>
                    <span>{message.role === 'assistant' ? 'Assistant' : 'You'}</span>
                    <p>{message.content}</p>
                  </div>
                ))}
                {chatLoading && <div className="chat-message assistant typing"><span>Assistant</span><p>Analyzing MongoDB data...</p></div>}
              </div>
              <form className="chat-input" onSubmit={(event) => { event.preventDefault(); sendChatMessage(); }}>
                <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Ask about claims, policies, TIV..." />
                <label className="upload-button compact-upload-button" title="Upload .txt, .csv, or .json">
                  <Paperclip size={16} />
                  <input type="file" accept=".txt,.csv,.json" onChange={handleChatFileUpload} hidden />
                </label>
                <button type="submit" disabled={chatLoading || !chatInput.trim()}>{chatLoading ? '...' : 'Send'}</button>
              </form>
            </section>
          )}
          <button className="chat-launcher" type="button" onClick={() => setChatOpen((open) => !open)}>
            <Bot size={22} />
            Ask Data
          </button>
        </div>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);