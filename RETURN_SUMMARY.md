# Return summary — 2026-12-01

## Live website

| | |
|---|---|
| **Public URL** | **https://goeresp-create.github.io/backcountry-campground-reviews/**. Live and verified on 2026-12-01: the homepage, directory, campground pages, park pages, map, sitemap.xml and robots.txt all return 200, and the browser shows no console errors. This is the static directory; community features need option B in DEPLOYMENT.md. |
| **Deployment status** | Production builds pass in both modes. The static export (`npm run build:static`: 531 campground pages, all park and region pages, and a sitemap of 541 URLs) was tested locally under the exact GitHub Pages base path. The deploy workflow `.github/workflows/pages.yml` is committed and ready. |
| **Local** | `npm run dev` → http://localhost:3000 (full mode, including contributions and admin) |
| **Screenshots** | `docs/screenshots/`: home, directory with filters, campground page (Lake O'Hara), map, mobile campground page and "at a glance" tiles |
| **Admin dashboard** | `/admin/` in full mode. Sign in with the `ADMIN_PASSWORD` in `.env.local`; a random one was generated locally and never printed or committed. Tabs: Overview (coverage), Moderation (contributions, reviews, reports), Data (completeness and edits), Photos (gap counts and request links), Conflicts. Admin is disabled on the static deployment by design. |

## Actual database coverage (measured — see DATA_COVERAGE.md)

| Measure | Count |
|---|---|
| Designated backcountry campgrounds | **531** |
| Alberta | 192 |
| British Columbia | 339 (including 71 trail- or boat-access BC Recreation Sites) |
| With coordinates | 496, of which 335 are high-confidence official positions |
| With actual (licensed) campground photographs | **8** campgrounds. 14 commercially licensed photos show campground facilities, and another 12 are clearly labelled "nearby scenery" |
| Confirmed or reported tent pad information | 171 (120 confirmed) |
| Confirmed or reported food storage information | 364 (307 confirmed) |
| Cooking facilities (area, shelter or tables) | 260 |
| Fire facilities or fire rules | 427 |
| Toilets | 487 (459 confirmed) |
| Water information | 355 (288 confirmed) |
| Official booking/registration links | 433 |
| Attributed firsthand observations | 69 campgrounds (78 with linked trip reports) |
| Deep profiles (≥60% of key fields **and** firsthand reports) | 81 |
| Rich facility profiles (≥60% of key fields) | 383 |
| Indexable pages (the rest are `noindex` until improved) | 476 |
| Conflicts preserved | 3 coordinate disagreements and 23 field-level "conflicting" facts, shown on the pages; 52 review items in the admin Conflicts tab |
| **Authorized external integrations** | **3 open-data adapters** in `scripts/ingest/official.ts`: <br>• Parks Canada Facilities and Accommodation layers (OGL-Canada): official positions and codes for 180 campgrounds <br>• BC Parks Data API (OGL-BC): site counts and booking types for 26 <br>• BC Recreation Sites and Trails (OGL-BC): 71 trail- or boat-access sites, with tent pad, food cache, toilet and fire-ring inventory. Operator personal fields are never downloaded. <br>Plus OpenStreetMap (ODbL) coordinates gathered during research. |

**Major gaps**
- **Photographs.** This is the core gap: 523 of 531 campgrounds have no real photo, and 530 have no food-storage or tent-pad photo. The photo research found 96 candidates, but most real campground photos are non-commercial (NC) licences, so they're recorded in PHOTO_PERMISSIONS.csv and not displayed. Another 11 were skipped because they show identifiable people. Alberta Parks' Flickr has the best Kananaskis campground photos but is All Rights Reserved, which makes it the top permission request. Photos depend on community contributions and permissions.
- **Tent pad dimensions** are known for only 28 campgrounds. Only Waterton publishes a size.
- **Elevations** are missing for Banff and most BC campgrounds. The planned MRDEM-30 lookup (OGL-Canada) would fill them.
- **35 campgrounds have no coordinates.** These are mostly Valhalla, some Lakeland canoe sites, Golden Ears marine sites and a few Bowron sites.
- **Thin regions:** Castle and Lakeland in Alberta, and Valhalla, Bugaboo and Elk Lakes in BC.
- **Firsthand observations** exist for only 69 campgrounds. Most blogs are link-only, and community reviews will fill this in.

## Completed functionality

**Works and tested in the browser (desktop and mobile), plus build, unit and integration tests:**
- **Homepage:** search with autocomplete, measured stats, featured and well-documented campgrounds, popular parks, and a photo call-to-action that uses real gap counts. The "recent community" section stays hidden while there is no approved content.
- **Campground pages (531):**
  - hero section with Save, Compare and official booking/info buttons
  - "At a glance" tiles with status labels
  - photo section listing which photo categories are missing
  - access routes, mini map with coordinate source and confidence, and a facilities table with source, status and notes per field
  - firsthand experiences with visit dates, trip report links, straight-line "nearby" campgrounds, sources, safety disclaimers and "reported closed" banners
  - JSON-LD structured data, canonical URLs, and `noindex` on thin pages
- **Directory search and filters:**
  - facilities: wooden platforms, lockers, poles/cables, cooking shelter, fires permitted, water, toilets
  - setting and access: lakeside, paddle access, has photos, has firsthand reports
  - distance, elevation and booking type
  - a "confirmed only" toggle, and an explicit count of campgrounds where the answer is *unknown*
  - shareable URLs, grid and list views
- **Map:** Leaflet with clustering, OSM and topographic layers, province, park and park-type filters, a "campgrounds in this map area" list, popups linking to pages, and an opt-in "Near me" location button.
- **Other pages:** park and province landing pages, compare (up to 4 side by side), saved campgrounds and trip plans (named trips, ordering, dates, booking status, notes, print view; stored in the browser, no account), sitemap.xml and robots.txt.
- **About, methodology, sources and attribution, and draft legal pages:** privacy, terms, photo contribution policy, copyright removal, contact.

**Community features, tested end to end against the running server (API and UI):**
- Photo upload with category and caption. Images are re-encoded and **EXIF/GPS stripped** (verified). Non-images are rejected.
- Facility confirmations, corrections, missing-campground suggestions and structured reviews (6 rated aspects plus visit month).
- Validation: future dates rejected, unknown campgrounds rejected, licence consent required for photos, duplicate reviews blocked, honeypot field.
- Same-origin enforcement, rate limits, and helpful votes with **duplicate prevention** (verified).
- Reports and takedown requests.
- Admin: login (wrong password rejected), moderation queue, approve/reject, approved content appearing publicly, pending photos hidden from the public, JSON export, logout.
- All test submissions lived only in the local dev database (`data/runtime/`, gitignored), which has been deleted.

**Limitations**
- On the static (GitHub Pages) deployment, community features show a notice instead of forms. They need the Node deployment (DEPLOYMENT.md, option B).
- The admin dashboard's *logged-in UI* was checked by type-checking and through its API, not clicked through in a browser. The session wasn't allowed to read the generated password. A 5-minute manual check is recommended.
- No contributor accounts, profiles or notifications yet. This was a deliberate v1 scope decision (DECISIONS.md #19).
- Map tiles use OSM and OpenTopoMap community servers. These are fine for a preview but not for a public launch (Decisions required #3).
- The research data was compiled by automated research agents from official pages and blogs. Fields carry sources and confidence, and spot-checks against official data agreed (for example, 178 campground positions matched Parks Canada open data, with 3 logged disagreements of 0.9–1.7 km). A human editorial pass on the top 30 campgrounds is still recommended before promotion.

## Decisions required from you

1. ~~**Publish the site (GitHub Pages).**~~ **Done**: published at the URL above. Source repo: https://github.com/goeresp-create/backcountry-campground-reviews (public). Every push to `main` redeploys.
   Original notes:
   - *Blocked:* creating a public repository and enabling Pages under your GitHub account.
   - *Why it needs you:* it publishes your code and dataset publicly under your account, and the session's guard blocked it.
   - *Recommendation:* publish now. The repo contains no secrets (checked), and the dataset licence is documented.
   - *Next action:* run the three commands in DEPLOYMENT.md §A (`gh repo create … --public --push`, enable Pages, run the workflow).
   - *Cost:* $0.
2. **Hosting for community features.**
   - *Blocked:* live photo uploads, reviews and admin.
   - *Why it needs you:* this requires a server with a persistent disk (or Postgres plus object storage) and an account.
   - *Recommendation:* a small VPS or Fly.io with a volume, using `ADMIN_PASSWORD`, `SESSION_SECRET` and `DATA_DIR`.
   - *Next action:* pick a host and follow DEPLOYMENT.md §B.
   - *Cost:* roughly $5–10 per month, or $0 with Supabase and Vercel free tiers after a small storage refactor.
3. **Map tile provider.**
   - *Why it needs you:* OSM and OpenTopoMap tile policies don't allow heavy production use.
   - *Recommendation:* the MapTiler or Stadia free tier, set via `NEXT_PUBLIC_TILE_URL`.
   - *Cost:* $0 at low traffic.
4. **Name.** "Tentpad" is provisional and hasn't been trademark-searched.
   - *Next action:* run a CIPO trademark and domain check, then edit `src/lib/brand.ts`.
   - *Cost:* about $15–25 per year for a domain, if you choose to buy one.
5. **Data licence stance (ODbL).** The dataset includes OSM-derived coordinates, which triggers share-alike.
   - *Recommendation:* accept ODbL for location data (it's documented); facility research and community content remain yours.
   - *Alternative:* replace OSM coordinates over time.
6. **Legal review before a broader launch:**
   - privacy policy (PIPEDA, BC and Alberta PIPA)
   - terms and liability disclaimer
   - the contributor licence
   - our reliance on facts restated from Parks Canada, bcparks.ca and albertaparks.ca pages, which forbid commercial *reproduction*. We paraphrase facts and link, but counsel should confirm.
7. **Outreach.** The drafts in OUTREACH_DRAFTS.md (bloggers, Facebook and club campaign, FMCBC data partnership, parks agencies) are ready but unsent. Approve and send them from your own account.

## Five highest-value next steps

1. **Publish (#1 above), then deploy the full stack (#2)** so photo contributions can start. This is the product's moat.
2. **Run the photo campaign.** Ask Off Track Travel (40 of our campgrounds) and Happiest Outdoors (25) for permission first, then post the community campaign using the per-campground request links from the admin Photos tab.
3. **Do an editorial pass on the 30 most-searched campgrounds** (Egypt Lake, Lake O'Hara, Berg Lake, Garibaldi Lake, Skyline, Rockwall, WCT and others). Verify each fact against the 2026 official guides, add elevations, and upgrade "reported" facts to confirmed.
4. **Add an MRDEM-30 elevation lookup (OGL-Canada) and a scheduled refresh of advisories and closures** from the BC Parks API (`/public-advisories`, `/fire-ban-prohibitions`, both OGL-BC). Both are scoped in `data/research/datasets-findings.md`.
5. **Switch the map tile provider, add OG images per campground, and submit the sitemap** to Google Search Console. Park landing pages are already in place for SEO.

## Files

README.md · DATA_SOURCES.csv · DATA_COVERAGE.md · PHOTO_PERMISSIONS.csv · COMPETITIVE_ANALYSIS.md · DEPLOYMENT.md · DECISIONS.md · OUTREACH_DRAFTS.md · data/research/SCHEMA.md · data/research/datasets-findings.md · data/LICENSE.md
