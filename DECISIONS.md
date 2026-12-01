# Decisions log

Decisions made autonomously on 2026-12-01, with reasons. Items marked **(needs owner)** are open questions that are summarised in RETURN_SUMMARY.md.

## Product & data

1. **Campground is the unit.** Every page is a permanent `/campgrounds/<slug>/` URL. Parks and provinces are landing pages that link down to campgrounds.
2. **Provenance on every fact.** Each facility field is `{status, value, note, source}` with status `confirmed | reported | not_available | unknown | conflicting`. The build pipeline *downgrades any "known" fact without a source URL to unknown*. Unknown is never rendered as "No".
   - `confirmed` means stated by the managing agency's own pages or data, or by several consistent independent sources.
   - `reported` means a single independent source.
3. **Disagreements are preserved, not resolved silently.** When sources disagree (site counts, coordinates, fire rules), the field is marked `conflicting` with both values shown, and the case is logged in `data/generated/conflicts.json` for the admin dashboard. For coordinates we prefer official open data (Parks Canada layers) and log the other position.
4. **Reference data lives in version-controlled JSON, not the database.** Research files (`data/research/*.json`), official open data (`data/sources/official.json`) and manual overrides (`data/manual/*.json`) are merged by a deterministic build (`npm run data`). Every change is reviewable in git, pages can be statically generated, and the site cannot lose its core data to a database failure. Only community submissions live in the database.
5. **Thin pages are `noindex`.** Pages need coordinates or an official URL *and* (≥3 known facts, or a firsthand report, or a photo) to be indexable. Basic listings stay browsable and are excluded from the sitemap until they're improved.
6. **Straight-line "nearby" only, never routes.** Nearby campgrounds are labelled "straight-line distance, not a trail distance". Trip plans never compute distances between campgrounds.
7. **Huts, shelters, RV and drive-in campgrounds are excluded**, even when an official dataset lists them in the same layer. Random or undesignated camping areas are excluded too.
8. **Research-time closure status is shown as "Reported closed (date)"**, never as live status.
9. **Internal research notes are separated from public notes** (`researchNotes`, admin/export only), so method details like UTM conversions don't clutter campground pages.

## Licensing

10. **Photos are displayed only if commercially reusable** (CC BY, CC BY-SA, CC0, public domain), because the site may become commercial. Non-commercial (NC) photos are recorded but not shown. A missing photo is preferred over a misleading one. "Nearby scenery" photos are shown only in a separately labelled strip.
11. **Official web pages (Parks Canada, bcparks.ca, albertaparks.ca) are treated as "facts + link".** Short factual statements in our own words, with a link, and no reproduction of tables, text, maps or photos. The Parks Canada website requires written permission for commercial reproduction. gov.bc.ca and albertaparks.ca require permission for any reproduction. **(needs owner: legal review)**
12. **Openly licensed datasets are integrated directly, with attribution.** These are Parks Canada Facilities and Accommodation layers (OGL-Canada) and the BC Parks Data API (OGL-BC). Attribution is on `/about/sources/` and in the footer.
13. **OSM share-alike.** Our combined campground database includes OSM-derived coordinates, so the location data is published under ODbL (`data/LICENSE.md`). If the owner prefers a proprietary database, keep OSM-derived coordinates in a separate layer and replace them over time with official or community-verified positions. **(needs owner)**
14. **Map tiles.** Development uses openstreetmap.org standard tiles and OpenTopoMap, both with attribution. Neither is suitable for heavy production traffic under their usage policies. Before promotion, switch to a tile provider via `NEXT_PUBLIC_TILE_URL`, e.g. MapTiler, Stadia or Thunderforest free tiers, or self-hosted Protomaps. **(needs owner: choose provider; free tiers exist)**
15. **Blogs and forums are link-only.** Firsthand observations are paraphrased in one or two sentences with attribution and visit date. Permission requests are drafted (OUTREACH_DRAFTS.md) and have not been sent.

## Engineering

16. **Next.js 16 (App Router) + TypeScript + Tailwind v4**, per the brief. `cacheComponents` was turned off: this is a mostly-static site, so plain SSG is simpler and works with static export.
17. **Two build modes from one codebase.**
    - *Full* (`npm run build`): a Node server with API routes for contributions, reviews, votes, reports and admin.
    - *Static* (`npm run build:static`): a pure static export of the directory for free static hosting. Community features show an honest "not enabled on this deployment" notice. API route files are named `route.api.ts` and only load in full mode, via `pageExtensions`.
18. **Community DB: SQLite via Node's built-in `node:sqlite`.** No native build step, no external service, and fully testable locally. The SQL is portable, and a PostgreSQL migration is in `migrations/postgres/001_init.sql` for a later move to Supabase or Neon. Supabase wasn't used because no account or credentials were available and creating accounts needs owner approval.
19. **No contributor accounts in v1.** Contributing needs no account; name and email are optional. Saved campgrounds and trip plans live in `localStorage`. Duplicate helpful-votes are prevented by a keyed hash of IP plus a browser ID, and raw IPs are never stored. The admin uses a single password (`ADMIN_PASSWORD`) with an HMAC-signed, httpOnly, SameSite=strict session cookie. Optional contributor profiles and notifications are deferred until accounts exist.
20. **Every community item is pre-moderated.** Photos and reviews appear only after admin approval. Uploaded images are re-encoded with sharp (auto-rotate, max 2400 px, JPEG), which **strips all EXIF/GPS metadata**. Non-images are rejected.
21. **Security measures:** zod validation on every input, same-origin checks on all POSTs, SQLite-backed rate limits (contributions 10/h, reviews 5/h, votes 60/h, logins 8 per 15 min), a honeypot field, an audit log of admin and public actions, and admin-only export.
22. **Admin edits write to `data/manual/admin-overrides.json`** and are published on the next build and deploy. Changes to reference data stay reviewable in git.
23. **Aggregate ratings appear only after 3 or more reviews.** The homepage "recent community" section renders nothing while there's no approved community content.
24. **Provisional brand: "Tentpad"**, centralised in `src/lib/brand.ts`. It has not been trademark-searched, no domain was purchased, and the name is not presented as cleared. **(needs owner)**
25. **No analytics, ads, affiliate links or tracking** in v1, per the brief.
