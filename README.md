# Tentpad: backcountry campsite field guide

*"Know where you're sleeping before you go."* (Tentpad is a provisional working name; see DECISIONS.md.)

An independent directory of **designated backcountry campgrounds** in Alberta and British Columbia, built so it can later cover all of Canada. Each campground page answers practical questions within seconds: tent pads, food storage, cooking and fire facilities, toilets, water, access and booking. Every fact carries its source and a confidence label.

## Quick start

```bash
npm install
```
```bash
cp .env.example .env.local   # set ADMIN_PASSWORD (>=12 chars) and SESSION_SECRET (>=32 chars)
```
```bash
npm run dev                  # builds data, then starts http://localhost:3000
```

Admin dashboard: `/admin/` (password = `ADMIN_PASSWORD`).

## Scripts

| Command | What it does |
|---|---|
| `npm run data` | Merge research + official open data + manual overrides into `data/generated/` |
| `npm run build` | Full build (Node server, community features) |
| `npm run build:static` | Static export to `out/` (GitHub Pages etc.; community features disabled) |
| `npm test` | Unit and data-integrity tests (vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npx tsx scripts/ingest/official.ts [--refresh]` | Parks Canada + BC Parks open-data adapter |
| `npx tsx scripts/report-coverage.ts` | Regenerate DATA_COVERAGE.md and DATA_SOURCES.csv |

## Architecture

```
data/research/*.json      research workstreams (schema: data/research/SCHEMA.md)
data/sources/official.json  Parks Canada layers + BC Parks API (scripts/ingest/official.ts)
data/manual/*.json        manual and admin overrides
        │  npm run data (scripts/build-data.ts): normalise → dedupe → official merge →
        │  conflicts preserved → coverage measured
        ▼
data/generated/           campgrounds.json, index.json (client search/map), parks.json, coverage.json, conflicts.json
        ▼
Next.js App Router (src/app)   statically generated campground, park and region pages
src/server/ (full mode only)   node:sqlite community DB, uploads (EXIF stripped), moderation, admin
```

- **Pages:** `/`, `/campgrounds/`, `/campgrounds/[slug]/`, `/parks/`, `/parks/[slug]/`, `/regions/[province]/`, `/map/`, `/compare/`, `/saved/` (saved campgrounds and trip plans), `/contribute/`, `/admin/`, `/about/`, `/about/sources/`, `/legal/*`, `/contact/`, plus `sitemap.xml` and `robots.txt`.
- **APIs** (`src/app/api/**/route.api.ts`): contributions (multipart photo upload), reviews, helpful votes, reports and takedowns, approved photo serving, and admin login, queue, moderation, overrides and export.

See DECISIONS.md for the reasoning, DEPLOYMENT.md for hosting, DATA_COVERAGE.md for measured coverage, and DATA_SOURCES.csv and PHOTO_PERMISSIONS.csv for licensing.
