# Deployment

There are two ways to deploy. Start with **A** to get a public URL today at no cost, and move to **B** when community contributions should go live.

## A. Static directory on GitHub Pages (free, no server)

What you get: every campground, park and region page, search, filters, map, compare, saved campgrounds and trip plans. Contribution, review and admin pages show a "not enabled on this deployment" notice.

The workflow `.github/workflows/pages.yml` is ready. It runs tests, then `npm run build:static` with the right base path, then deploys.

**Status: blocked.** The autonomous session couldn't create a public GitHub repository, because the permission classifier blocked it as an outward publication. To deploy, run these from the project folder:

```bash
gh repo create backcountry-campground-reviews --public --source . --remote origin --push
```

```bash
gh api -X POST repos/{owner}/backcountry-campground-reviews/pages -f build_type=workflow
```

```bash
gh workflow run pages.yml && gh run watch
```

The site will then be at `https://<your-github-username>.github.io/backcountry-campground-reviews/`. GitHub Pages on a free account requires a **public** repository, so the code and dataset become public. The dataset licence is in `data/LICENSE.md`. If you'd rather keep the repo private, use option B or Cloudflare Pages/Netlify (free tiers, each needs an account).

Verify after deploying:
```bash
curl -sI https://<user>.github.io/backcountry-campground-reviews/ | head -1
```

## B. Full site with community features (Node server + persistent disk)

Requirements: Node ≥ 22.13 (for `node:sqlite`), a persistent disk for `DATA_DIR` (SQLite DB and uploaded photos), and HTTPS.

```bash
npm ci
```
```bash
npm run build
```
```bash
ADMIN_PASSWORD='<long random>' SESSION_SECRET='<64 hex chars>' DATA_DIR=/var/lib/tentpad SITE_URL=https://your.domain npm start
```

Suitable hosts:

| Host | Notes |
|---|---|
| A small VPS (e.g. Hetzner, DigitalOcean) | Recommended for simplicity. Use Caddy for HTTPS. Low monthly cost. |
| Fly.io / Render / Railway | Need a mounted volume. Each has small monthly costs for volumes. |

Vercel and Netlify serverless **don't** keep files on local disk. To use them, first move the community DB to Postgres (`migrations/postgres/001_init.sql`, e.g. Supabase or Neon free tier) and photos to object storage (S3/R2/Supabase Storage). The data layer is isolated in `src/server/` for this.

Backups: copy `DATA_DIR` daily (SQLite: `sqlite3 community.sqlite ".backup backup.sqlite"`, or a filesystem snapshot). The admin "Export database" button gives a full JSON export.

## Updating data

```bash
npx tsx scripts/ingest/official.ts --refresh   # re-download Parks Canada + BC Parks open data (a handful of requests)
```
```bash
npm run data && npx tsx scripts/report-coverage.ts
```
Commit the result. The Pages workflow redeploys on push to `main`.

Suggested refresh schedule:
- Official open data: monthly.
- Closures and advisories: link to official pages; a scheduled check is a future integration.
- Facility research: seasonally.
- Community content: immediate, after moderation.
