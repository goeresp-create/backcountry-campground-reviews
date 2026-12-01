/**
 * Generates DATA_COVERAGE.md and DATA_SOURCES.csv from the current dataset (measured, not estimated).
 *   npx tsx scripts/report-coverage.ts
 */
import fs from "node:fs";
import path from "node:path";
import type { Campground, FactKey } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const cgs: Campground[] = JSON.parse(fs.readFileSync(path.join(ROOT, "data/generated/campgrounds.json"), "utf8"));
const cov = JSON.parse(fs.readFileSync(path.join(ROOT, "data/generated/coverage.json"), "utf8"));
const known = (c: Campground, k: FactKey) => c.facts[k].status !== "unknown";
const pct = (n: number, d = cov.total) => `${n} (${Math.round((n / Math.max(d, 1)) * 100)}%)`;

// The 20 representative campgrounds used for the feasibility study
const SAMPLE = [
  "banff-egypt-lake", "banff-shadow-lake", "banff-merlin-meadows", "banff-aylmer-pass-junction", "jasper-snowbowl",
  "jasper-tekarra", "jasper-amethyst", "jasper-brazeau-lake", "kananaskis-point", "kananaskis-three-isle-lake",
  "lake-ohara", "floe-lake", "eva-lake", "lake-magog", "berg-lake", "garibaldi-lake", "cape-scott-nels-bight",
  "jdf-bear-beach", "strathcona-circlet-lake", "wct-tsusiat-falls",
];
const pick = (slug: string) => cgs.find((c) => c.slug === slug) ?? cgs.find((c) => c.slug.endsWith(slug.split("-").slice(1).join("-")));
const sample = SAMPLE.map(pick).filter((c): c is Campground => !!c);

const mark = (c: Campground, k: FactKey) => {
  const s = c.facts[k].status;
  return s === "confirmed" ? "✅" : s === "reported" ? "🟦" : s === "not_available" ? "⛔" : s === "conflicting" ? "⚠️" : "·";
};
const cols: [string, (c: Campground) => string][] = [
  ["Coords", (c) => (c.lat === null ? "·" : c.coordConfidence === "high" ? "✅" : "🟦")],
  ["Sites", (c) => (c.sites.count != null ? (c.sites.status === "conflicting" ? "⚠️" : "✅") : "·")],
  ["Pad type", (c) => mark(c, "tentPads")],
  ["Pad size", (c) => mark(c, "tentPadSize")],
  ["Food storage", (c) => mark(c, "bearStorage")],
  ["Cooking", (c) => (known(c, "cookingArea") ? mark(c, "cookingArea") : mark(c, "cookingShelter"))],
  ["Fire", (c) => (known(c, "firePits") ? mark(c, "firePits") : mark(c, "firesNormallyAllowed"))],
  ["Toilets", (c) => mark(c, "toilets")],
  ["Water", (c) => mark(c, "water")],
  ["Access dist.", (c) => (c.access.routes.some((r) => r.distanceKm != null) ? "✅" : "·")],
  ["Booking", (c) => (c.reservation.type !== "unknown" ? "✅" : "·")],
  ["Photos", (c) => (c.photos.some((p) => p.category !== "scenery-near") ? "✅" : "·")],
  ["Firsthand", (c) => (c.experience.length ? `${c.experience.length}` : "·")],
];

const lines: string[] = [];
lines.push(`# Data coverage`, ``, `Generated ${new Date().toISOString().slice(0, 10)} from \`data/generated/\` by \`scripts/report-coverage.ts\`. Every number below is measured from the current dataset.`, ``);
lines.push(`## Totals`, ``, `| Measure | Count |`, `|---|---|`);
const rows: [string, string][] = [
  ["Designated backcountry campgrounds", String(cov.total)],
  ["Alberta", String(cov.byProvince.AB)],
  ["British Columbia", String(cov.byProvince.BC)],
  ["With coordinates (any source)", pct(cov.withCoordinates)],
  ["With high-confidence coordinates (official data or official grid refs)", pct(cov.withHighConfidenceCoordinates)],
  ["With site count", pct(cov.withSiteCount)],
  ["With tent pad information", pct(cov.withTentPads)],
  ["With food storage information", pct(cov.withFoodStorage)],
  ["With cooking facility information", pct(cov.withCooking)],
  ["With fire facility / fire rule information", pct(cov.withFire)],
  ["With toilet information", pct(cov.withToilets)],
  ["With water information", pct(cov.withWater)],
  ["With official booking link", pct(cov.withBookingLink)],
  ["With licensed campground photographs", pct(cov.withPhotos)],
  ["With attributed firsthand observations", pct(cov.withExperiences)],
  ["Rich facility profiles (≥60% of key fields)", pct(cov.richFacilityProfiles)],
  ["Deep profiles (≥60% of key fields + firsthand reports)", pct(cov.deepProfiles)],
  ["Indexable pages (enough unique information)", pct(cov.indexable)],
  ["Conflicts preserved for review", String(cov.conflicts)],
];
rows.forEach(([a, b]) => lines.push(`| ${a} | ${b} |`));
lines.push(``, `## Fact-level coverage`, ``, `| Field | Known | Confirmed | Conflicting | Unknown |`, `|---|---|---|---|---|`);
for (const [k, v] of Object.entries(cov.facts as Record<string, any>)) lines.push(`| ${k} | ${v.known} | ${v.confirmed} | ${v.conflicting} | ${cov.total - v.known} |`);
lines.push(``, `## Photo gaps`, ``, `| Category | Campgrounds without a photo |`, `|---|---|`);
lines.push(`| Any real campground photo | ${cov.withoutPhotos} |`);
for (const [k, v] of Object.entries(cov.missingPhotoByCategory as Record<string, number>)) lines.push(`| ${k} | ${v} |`);
lines.push(``, `## By park`, ``, `| Park | Prov. | Campgrounds | With photos | Avg. completeness |`, `|---|---|---|---|---|`);
for (const p of cov.byPark) lines.push(`| ${p.park} | ${p.province} | ${p.campgrounds} | ${p.withPhotos} | ${Math.round(p.avgCompleteness * 100)}% |`);
lines.push(``, `## Feasibility matrix: 20 representative campgrounds`, ``,
  `Legend: ✅ confirmed (official or multiple sources) · 🟦 reported (single independent source) · ⛔ source says absent · ⚠️ sources conflict · · unknown`, ``);
lines.push(`| Campground | ${cols.map((c) => c[0]).join(" | ")} |`, `|---|${cols.map(() => "---").join("|")}|`);
for (const c of sample) lines.push(`| ${c.name} (${c.park}) | ${cols.map(([, f]) => f(c)).join(" | ")} |`);
const colTotals = cols.map(([name, f]) => [name, sample.filter((c) => !["·"].includes(f(c))).length] as const);
lines.push(``, `Fields known for the sample (out of ${sample.length}): ${colTotals.map(([n, v]) => `${n} ${v}`).join(" · ")}.`, ``);
lines.push(`### What the matrix tells us`, ``,
  `- **Easy to get from official sources:** campground inventory, official codes, coordinates (Parks Canada open data, official grid references), site counts, food storage type, toilets, fire rules and booking method. Parks Canada and Alberta Parks publish these per campground, and BC Parks mostly does too.`,
  `- **Hard to find:** tent pad *material* and *dimensions* (only Waterton publishes a size, 2.7 × 2.7 m), cooking shelters, picnic tables, distance to water, elevation for Banff/BC campgrounds, and per-site layout. These show up only in scattered trip reports.`,
  `- **Will need community contributions:** photographs of infrastructure (almost no openly licensed ones exist), privacy and spacing, tent pad quality, current condition of lockers and privies, and water distance. These are exactly the questions the product promises to answer, so contribution flows are the core of the strategy.`,
  ``);
fs.writeFileSync(path.join(ROOT, "DATA_COVERAGE.md"), lines.join("\n"));

// DATA_SOURCES.csv from the source registry + adapters
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "data/research/sources.json"), "utf8"));
const list: any[] = Array.isArray(reg) ? reg : reg.sources ?? [];
const parserStatus: Record<string, string> = {};
const csvRows = [["source_name", "url", "geographic_coverage", "kind", "licence", "permission_status", "attribution_requirements", "available_fields", "last_checked", "update_frequency", "parser_status", "notes"]];
for (const s of list) {
  const name = String(s.name || "");
  const status =
    /Facilities|Accommodation/i.test(name) && /Parks Canada/i.test(name) ? "active: scripts/ingest/official.ts" :
    /BC Parks.*API/i.test(name) ? "active: scripts/ingest/official.ts" :
    /OpenStreetMap/i.test(name) ? "used via research (coordinates); adapter planned" :
    s.permissionStatus === "link-only" ? "manual research (facts paraphrased + linked)" :
    s.permissionStatus === "permission-needed" ? "disabled pending permission" : "not integrated";
  parserStatus[name] = status;
  csvRows.push([name, s.url, s.coverage, s.kind, s.licence, s.permissionStatus, s.attribution, Array.isArray(s.fields) ? s.fields.join("; ") : s.fields, "2026-12-01", s.updateFrequency, status, s.notes].map((x) => String(x ?? "")));
}
const csv = csvRows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\n");
fs.writeFileSync(path.join(ROOT, "DATA_SOURCES.csv"), csv + "\n");
console.log(`✓ DATA_COVERAGE.md (${sample.length} sample campgrounds), DATA_SOURCES.csv (${list.length} sources)`);

// PHOTO_PERMISSIONS.csv — every photo candidate with licence, permission status and whether it is displayed
{
  const p = path.join(ROOT, "data/research/photos.json");
  const photos: any[] = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")).photos ?? [] : [];
  const displayed = new Set(cgs.flatMap((c) => c.photos.map((x) => x.sourceUrl)));
  const head = ["campground", "park", "source_url", "photographer", "licence", "licence_url", "attribution_required", "commercial_use_allowed", "date_taken", "category", "depicts", "verified_depicts_campground", "permission_status", "displayed_on_site", "notes"];
  const rows = photos.map((x) => [
    x.campgroundName, x.park, x.sourceUrl, x.photographer, x.licence, x.licenceUrl, x.attributionRequired, x.commercialUse, x.dateTaken, x.category, x.depicts, x.verified,
    /CC|public domain|CC0|PD/i.test(String(x.licence)) ? "open-licence" : "permission-needed",
    displayed.has(x.sourceUrl) ? "yes" : "no",
    x.commercialUse === false ? "Non-commercial licence: not displayed" : x.verified === false ? "Not verified as depicting the campground" : "",
  ].map((v) => String(v ?? "")));
  const out = [head, ...rows].map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\n");
  fs.writeFileSync(path.join(ROOT, "PHOTO_PERMISSIONS.csv"), out + "\n");
  console.log(`✓ PHOTO_PERMISSIONS.csv (${rows.length} photos, ${rows.filter((r) => r[13] === "yes").length} displayed)`);
}
