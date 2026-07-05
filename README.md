# Property SOV Dashboard

A full-stack Property SOV web app built with React, JavaScript, Node/Express, and MongoDB Atlas.

## What each part does

- `client/` is the React website you see in the browser.
- `server/` is the Express API. It safely connects to MongoDB.
- MongoDB database `property` stores your imported insurance dataset and the fake showcase records.

## Why the backend exists

Never put a MongoDB password inside React. React runs in the browser, so users can inspect it. The backend keeps the secret connection string inside `server/.env` and React only calls backend URLs like `/api/dashboard`.

## Run the project

### Development mode

This starts both the API and the React dev server.

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run seed:fake
npm run dev
```

Open:

```text
http://localhost:5173
```

Backend health check:

```text
http://localhost:5001/api/health
```

### Production-style local mode

This builds React and lets Express serve the finished website.

```bash
npm run build
npm start
```

Open:

```text
http://localhost:5001
```

## Useful commands

```bash
npm run server      # backend only
npm run client      # frontend only
npm run build       # build React app
npm run seed:fake   # add fake showcase records to MongoDB collection property
```

## Deploy to Vercel

This project is Vercel-ready.

### Required Vercel environment variables

Set these in Vercel Project Settings → Environment Variables:

```text
MONGODB_URI=your MongoDB Atlas connection string
MONGODB_DB=property
JWT_SECRET=a long random secret value
CLIENT_ORIGIN=https://your-vercel-domain.vercel.app
```

### Vercel configuration

- `vercel.json` builds the React app from `client/`.
- `api/[...path].js` runs the Express API as a Vercel serverless function.
- API routes stay under `/api/*`.
- The React frontend is served from `client/dist`.

### Deploy steps

```bash
npm install -g vercel
vercel login
vercel
```

For production:

```bash
vercel --prod
```

Important: Do not commit `server/.env`. Add the same values in Vercel instead.

## API endpoints

- `GET /api/health` checks MongoDB connection.
- `GET /api/dashboard` returns totals and chart data.
- `GET /api/properties` returns fake showcase properties from collection `property`.
- `GET /api/sov-locations?search=TX&limit=8` searches real SOV locations.

## MongoDB collections used

- Real imported data: `clients`, `policies`, `sov_locations`, `claims`, `premiums`, `quotes`, `renewals`, `commissions`, `brokers`, `carriers`, `users`
- Fake showcase data: `property`

## Demo seeding scripts

- `npm run seed:fake` seeds showcase property records.
- `npm run seed:extra-map` adds extra U.S. map exposure records.
- `npm run seed:worldwide` bulk-inserts worldwide demo SOV locations into `sov_locations`.