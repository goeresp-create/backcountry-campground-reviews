/**
 * Data build / ingestion pipeline.
 *
 * Inputs (all version-controlled, reviewable JSON):
 *   data/research/*.json        research workstream files (see data/research/SCHEMA.md)
 *   data/research/photos.json   licensed photographs with provenance
 *   data/manual/*.json          manual corrections / overrides (same record shape, partial)
 *
 * Outputs (data/generated/):
 *   campgrounds.json  full normalized records (used for static page generation)
 *   index.json        compact records for client-side search, filters and the map
 *   parks.json        park list
 *   coverage.json     measured coverage statistics (admin dashboard, DATA_COVERAGE.md)
 *   conflicts.json    duplicate merges and disagreements preserved for review
 *
 * Deterministic: same inputs → same outputs. No network access.
 */
import fs from "node:fs";
import path from "node:path";
import type {
  Campground,
  CampgroundIndexEntry,
  Fact,
  FactKey,
  FactStatus,
  Park,
  Photo,
  PhotoCategory,
} from "../src/lib/types";
import { FACT_KEYS } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const RESEARCH = path.join(ROOT, "data/research");
const MANUAL = path.join(ROOT, "data/manual");
const OUT = path.join(ROOT, "data/generated");
const NON_CAMPGROUND_FILES = new Set(["photos.json", "sources.json"]);

type Raw = Record<string, any>;

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const normName = (s: string) =>
  slugify(s)
    .replace(/-(backcountry-)?(campground|campsite|camp|campsites|wilderness-campground|camping-area)s?$/g, "")
    .replace(/^the-/, "");

const STATUS_MAP: Record<string, FactStatus> = {
  confirmed: "confirmed",
  reported: "reported",
  not_available: "not_available",
  "not available": "not_available",
  "not-available": "not_available",
  none: "not_available",
  unknown: "unknown",
  conflicting: "conflicting",
};

function normStatus(s: unknown): FactStatus {
  if (typeof s !== "string") return "unknown";
  return STATUS_MAP[s.toLowerCase().trim()] ?? "unknown";
}

function normFact(f: unknown): Fact {
  if (!f || typeof f !== "object") return { status: "unknown" };
  const r = f as Raw;
  const status = normStatus(r.status);
  const out: Fact = { status };
  if (r.value !== undefined && r.value !== null && r.value !== "") out.value = r.value;
  if (typeof r.note === "string" && r.note.trim()) out.note = r.note.trim();
  if (typeof r.source === "string" && /^https?:\/\//.test(r.source)) out.source = r.source;
  // A "known" status without any source is downgraded: we never show unsourced claims as facts.
  if ((status === "confirmed" || status === "reported" || status === "not_available") && !out.source) {
    out.status = "unknown";
    out.note = out.note ? `${out.note} (no source recorded)` : undefined;
    delete out.value;
  }
  return out;
}

const known = (f?: Fact) => !!f && f.status !== "unknown";
const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};
const url = (v: unknown) => (typeof v === "string" && /^https?:\/\//.test(v) ? v : undefined);

function inCanadaWest(lat: number | null, lon: number | null) {
  return lat !== null && lon !== null && lat > 48 && lat < 60.1 && lon > -139.5 && lon < -109.9;
}

/** Research notes mix visitor-relevant info with internal method notes; only the former are shown publicly. */
const INTERNAL = /schema|enum|\bUTM\b|WGS ?84|convert|grid reference|OSM (node|way)|overpass|nominatim|coordinate|coordSource|confidence|geocod|unnamed .*node|bbox|mirror|spot-check|this record|research(er)?\b|agent|\bAPI\b|sub-area|stale/i;
function splitNotes(text: string): { notes?: string; researchNotes?: string } {
  const sentences = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z(])/).filter(Boolean);
  const pub = sentences.filter((x) => !INTERNAL.test(x));
  const internal = sentences.filter((x) => INTERNAL.test(x));
  return { notes: pub.join(" ") || undefined, researchNotes: internal.join(" ") || undefined };
}

function normalize(r: Raw, workstream: string, checkedAt: string): Campground | null {
  if (!r || typeof r.name !== "string" || !r.name.trim()) return null;
  const province = r.province === "BC" || r.province === "AB" ? r.province : null;
  if (!province) return null;
  const park = typeof r.park === "string" && r.park.trim() ? r.park.trim() : "Unknown park";
  let lat = num(r.lat);
  let lon = num(r.lon);
  if (!inCanadaWest(lat, lon)) {
    lat = null;
    lon = null;
  }
  const facts = {} as Record<FactKey, Fact>;
  for (const k of FACT_KEYS) facts[k] = normFact(r.facts?.[k]);

  const routes = Array.isArray(r.access?.routes)
    ? r.access.routes
        .filter((x: Raw) => x && typeof x.trailhead === "string")
        .map((x: Raw) => ({
          trailhead: x.trailhead,
          distanceKm: num(x.distanceKm),
          elevationGainM: num(x.elevationGainM),
          note: typeof x.note === "string" ? x.note : undefined,
          source: url(x.source),
        }))
    : [];

  const sitesCount = num(r.sites?.count);
  const sites = {
    count: sitesCount,
    status: sitesCount !== null && url(r.sites?.source) ? normStatus(r.sites?.status ?? "reported") : "unknown",
    note: typeof r.sites?.note === "string" ? r.sites.note : undefined,
    source: url(r.sites?.source),
  } as Campground["sites"];
  if (sites.status === "unknown") sites.count = sitesCount !== null && sites.source ? sitesCount : null;

  const resType = ["reservation-required", "first-come", "permit-required", "mixed", "unknown"].includes(
    r.reservation?.type,
  )
    ? r.reservation.type
    : "unknown";

  const experience = (Array.isArray(r.experience) ? r.experience : [])
    .filter((e: Raw) => e && typeof e.text === "string" && url(e.sourceUrl))
    .map((e: Raw) => ({
      text: e.text.trim(),
      sourceName: String(e.sourceName || new URL(e.sourceUrl).hostname),
      sourceUrl: e.sourceUrl,
      visitDate: typeof e.visitDate === "string" ? e.visitDate : undefined,
    }));
  const tripReports = (Array.isArray(r.tripReports) ? r.tripReports : [])
    .filter((t: Raw) => t && url(t.url))
    .map((t: Raw) => ({
      title: String(t.title || t.url),
      url: t.url,
      site: String(t.site || new URL(t.url).hostname),
      date: typeof t.date === "string" ? t.date : undefined,
    }));
  const sources = (Array.isArray(r.sources) ? r.sources : [])
    .filter((s: Raw) => s && url(s.url))
    .map((s: Raw) => ({ url: s.url, title: String(s.title || s.url), type: String(s.type || "other") }));

  const baseSlug = slugify(typeof r.id === "string" && r.id ? r.id : r.name);

  return {
    slug: baseSlug,
    name: r.name.trim(),
    altNames: Array.isArray(r.altNames) ? r.altNames.filter((x: unknown) => typeof x === "string") : [],
    province,
    park,
    parkSlug: slugify(park),
    parkType: r.parkType || "other",
    region: typeof r.region === "string" ? r.region : undefined,
    manager: typeof r.manager === "string" ? r.manager : undefined,
    officialCode: typeof r.officialCode === "string" && r.officialCode ? r.officialCode : null,
    lat,
    lon,
    coordSource: lat !== null ? url(r.coordSource) : undefined,
    coordConfidence: lat !== null ? r.coordConfidence || "low" : undefined,
    elevationM: num(r.elevationM),
    officialUrl: url(r.officialUrl),
    reservationUrl: url(r.reservationUrl),
    reservation: {
      type: resType,
      provider: typeof r.reservation?.provider === "string" ? r.reservation.provider : undefined,
      feeNote: typeof r.reservation?.feeNote === "string" ? r.reservation.feeNote : undefined,
      source: url(r.reservation?.source),
    },
    season: typeof r.season?.note === "string" ? { note: r.season.note, source: url(r.season.source) } : undefined,
    access: {
      modes: Array.isArray(r.access?.modes) ? r.access.modes : [],
      routes,
    },
    sites,
    facts,
    experience,
    tripReports,
    nearby: Array.isArray(r.nearby) ? r.nearby.filter((x: unknown) => typeof x === "string") : [],
    sources,
    ...splitNotes(typeof r.notes === "string" ? r.notes : ""),
    status: r.status === "closed" || r.status === "open" ? r.status : /\bclosed\b/i.test(String(r.status ?? "")) ? "closed" : undefined,
    photos: [],
    completeness: 0,
    indexable: false,
    lakeside: false,
    workstream,
    checkedAt,
  };
}

const COMPLETENESS_FIELDS = (c: Campground): boolean[] => [
  c.lat !== null,
  c.sites.count != null,
  known(c.facts.tentPads),
  known(c.facts.bearStorage),
  known(c.facts.cookingArea) || known(c.facts.cookingShelter) || known(c.facts.picnicTables),
  known(c.facts.firePits) || known(c.facts.firesNormallyAllowed),
  known(c.facts.toilets),
  known(c.facts.water),
  c.reservation.type !== "unknown",
  c.access.routes.some((r) => r.distanceKm != null),
];

function distKm(a: Campground, b: Campground) {
  if (a.lat === null || b.lat === null || a.lon === null || b.lon === null) return Infinity;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

const sameValue = (a: unknown, b: unknown) =>
  JSON.stringify(Array.isArray(a) ? [...a].sort() : a) === JSON.stringify(Array.isArray(b) ? [...b].sort() : b);

const conflicts: Raw[] = [];

function merge(a: Campground, b: Campground): Campground {
  const [pri, sec] = score(a) >= score(b) ? [a, b] : [b, a];
  const out: Campground = structuredClone(pri);
  for (const k of FACT_KEYS) {
    const fa = pri.facts[k];
    const fb = sec.facts[k];
    if (!known(fa) && known(fb)) out.facts[k] = fb;
    else if (known(fa) && known(fb) && fa.value !== undefined && fb.value !== undefined && !sameValue(fa.value, fb.value)) {
      out.facts[k] = {
        status: "conflicting",
        value: fa.value,
        note: `Sources disagree: "${JSON.stringify(fa.value)}" (${fa.source}) vs "${JSON.stringify(fb.value)}" (${fb.source}).`,
        source: fa.source,
      };
      conflicts.push({ type: "fact", slug: pri.slug, field: k, a: fa, b: fb });
    }
  }
  if (out.lat === null && sec.lat !== null) {
    out.lat = sec.lat;
    out.lon = sec.lon;
    out.coordSource = sec.coordSource;
    out.coordConfidence = sec.coordConfidence;
  } else if (out.lat !== null && sec.lat !== null && distKm(pri, sec) > 0.5) {
    conflicts.push({
      type: "coordinates",
      slug: pri.slug,
      a: [pri.lat, pri.lon, pri.coordSource],
      b: [sec.lat, sec.lon, sec.coordSource],
      km: +distKm(pri, sec).toFixed(2),
    });
  }
  if (out.sites.count == null && sec.sites.count != null) out.sites = sec.sites;
  else if (out.sites.count != null && sec.sites.count != null && out.sites.count !== sec.sites.count) {
    conflicts.push({ type: "sites", slug: pri.slug, a: pri.sites, b: sec.sites });
    out.sites = { ...out.sites, status: "conflicting", note: `Sources list ${pri.sites.count} and ${sec.sites.count} sites.` };
  }
  for (const key of ["officialUrl", "reservationUrl", "officialCode", "elevationM", "region", "season"] as const) {
    if (out[key] == null && sec[key] != null) (out as Raw)[key] = sec[key];
  }
  if (out.reservation.type === "unknown") out.reservation = sec.reservation;
  if (!out.access.routes.length) out.access.routes = sec.access.routes;
  out.access.modes = [...new Set([...out.access.modes, ...sec.access.modes])];
  const dedupe = <T,>(arr: T[], key: (x: T) => string) => [...new Map(arr.map((x) => [key(x), x])).values()];
  out.experience = dedupe([...pri.experience, ...sec.experience], (x) => x.sourceUrl + x.text.slice(0, 40));
  out.tripReports = dedupe([...pri.tripReports, ...sec.tripReports], (x) => x.url);
  out.sources = dedupe([...pri.sources, ...sec.sources], (x) => x.url);
  out.altNames = [...new Set([...pri.altNames, ...sec.altNames, sec.name].filter((n) => n !== out.name))];
  out.nearby = [...new Set([...pri.nearby, ...sec.nearby])];
  if (sec.notes && sec.notes !== out.notes) out.notes = [out.notes, sec.notes].filter(Boolean).join(" ");
  out.workstream = [...new Set([pri.workstream, sec.workstream])].join("+");
  conflicts.push({ type: "merged-duplicate", kept: pri.slug, merged: sec.slug, from: [pri.workstream, sec.workstream] });
  return out;
}

const score = (c: Campground) => COMPLETENESS_FIELDS(c).filter(Boolean).length + c.experience.length * 0.1;

function readJson(p: string): any {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) {
    console.warn(`! Could not parse ${path.relative(ROOT, p)}: ${(e as Error).message}`);
    return null;
  }
}

const PHOTO_CATEGORIES: PhotoCategory[] = [
  "general",
  "tent-pads",
  "food-storage",
  "cooking-area",
  "fire",
  "toilet",
  "water",
  "layout",
  "shelter",
  "scenery-near",
];

function loadPhotos(): Raw[] {
  const p = path.join(RESEARCH, "photos.json");
  if (!fs.existsSync(p)) return [];
  const j = readJson(p);
  return Array.isArray(j?.photos) ? j.photos : [];
}

// ---------------- Official open data (scripts/ingest/official.ts) ----------------
const parkKey = (p: string) =>
  slugify(p)
    .replace(/-(national-park-reserve|national-park|provincial-park|wildland-provincial-park|marine-provincial-park|marine-park|park|provincial-recreation-area)(-.*)?$/, "")
    .replace(/-of-canada$/, "");

const coreName = (s: string) =>
  normName(s.replace(/\([^)]*\)/g, " "))
    .split("-")
    .filter((w) => w && !["island", "isle", "beach", "campsite", "campground", "backcountry", "camp", "site"].includes(w))
    .join("-");

const nameMatches = (c: Campground, n: string) => {
  const t = normName(n);
  if (coreName(n) && [c.name, ...c.altNames].some((x) => coreName(x) === coreName(n))) return true;
  if (!t) return false;
  return [c.name, ...c.altNames].some((x) => {
    const a = normName(x);
    return a === t || (t.length > 5 && (a.startsWith(t + "-") || t.startsWith(a + "-")) && Math.min(a.length, t.length) / Math.max(a.length, t.length) > 0.6);
  });
};

const ALLOWED_MODES = new Set(["hike", "paddle", "bike", "horse", "ski", "boat"]);

function applyOfficial(merged: Campground[]) {
  const file = path.join(ROOT, "data/sources/official.json");
  if (!fs.existsSync(file)) return;
  const j = readJson(file);
  const checkedAt = j.generatedAt;
  let matched = 0, added = 0, bcMatched = 0, bcAdded = 0;
  const added_: Campground[] = [];

  for (const p of j.parksCanada ?? []) {
    const pk = parkKey(p.park);
    const candidates = merged.filter((c) => c.province === p.province && parkKey(c.park) === pk);
    const pt = { lat: p.lat, lon: p.lon } as Campground;
    const c: Campground | undefined =
      (p.code && candidates.find((x) => x.officialCode && x.officialCode.toLowerCase() === p.code.toLowerCase())) ||
      candidates.find((x) => nameMatches(x, p.name) && (x.lat === null || distKm(x, pt) < 3)) ||
      candidates.find((x) => nameMatches(x, p.name) && x.lat === null);
    const ref = { url: p.sourceUrl, title: `Parks Canada open data – ${p.layer === "pc-facilities" ? "Facilities" : "Accommodation"} layer (OGL-Canada)`, type: "open-data" };
    if (c) {
      matched++;
      if (c.lat !== null && distKm(c, pt) > 0.5)
        conflicts.push({ type: "coordinates", slug: c.slug, a: [c.lat, c.lon, c.coordSource], b: [p.lat, p.lon, p.sourceUrl], km: +distKm(c, pt).toFixed(2), resolution: "official open data preferred" });
      c.lat = p.lat;
      c.lon = p.lon;
      c.coordSource = p.sourceUrl;
      c.coordConfidence = "high";
      if (!c.officialCode && p.code) c.officialCode = p.code;
      if (!c.officialUrl && p.officialUrl) c.officialUrl = p.officialUrl;
      if (!c.sources.some((s) => s.url === ref.url)) c.sources.push(ref);
      continue;
    }
    // A second official point at (nearly) the same position as an existing campground is the same place
    // under a different label (the two Parks Canada layers name things differently) — don't duplicate it.
    const near = [...candidates, ...added_].find((x) => x.lat !== null && distKm(x, pt) < 0.3);
    if (near) {
      conflicts.push({ type: "official-point-near-existing", slug: near.slug, officialName: p.name, source: p.sourceUrl });
      continue;
    }
    // Same-name duplicates inside the official data itself
    const prev = added_.find((x) => x.province === p.province && parkKey(x.park) === pk && nameMatches(x, p.name) && distKm(x, pt) < 2);
    if (prev) continue;
    const parkName = p.park;
    const nc: Campground = {
      slug: slugify(`${p.name}${/camp/i.test(p.name) ? "" : " campground"}`),
      name: /camp/i.test(p.name) ? p.name : `${p.name} Campground`,
      altNames: p.code ? [p.code] : [],
      province: p.province,
      park: parkName,
      parkSlug: slugify(parkName),
      parkType: "national",
      manager: "Parks Canada",
      officialCode: p.code,
      lat: p.lat,
      lon: p.lon,
      coordSource: p.sourceUrl,
      coordConfidence: "high",
      elevationM: null,
      officialUrl: p.officialUrl,
      reservationUrl: undefined,
      reservation: { type: "unknown" },
      access: { modes: [], routes: [] },
      sites: { count: null, status: "unknown" },
      facts: Object.fromEntries(FACT_KEYS.map((k) => [k, { status: "unknown" }])) as Record<FactKey, Fact>,
      experience: [],
      tripReports: [],
      nearby: [],
      sources: [ref, ...(p.officialUrl ? [{ url: p.officialUrl, title: `Parks Canada – ${parkName} backcountry`, type: "official" }] : [])],
      notes: "Basic listing from Parks Canada open data. Facilities have not been researched yet — help by sharing photos or confirming facilities.",
      photos: [],
      completeness: 0,
      indexable: false,
      lakeside: false,
      workstream: "parks-canada-opendata",
      checkedAt,
    };
    added_.push(nc);
    added++;
  }
  merged.push(...added_);

  for (const f of j.bcParks ?? []) {
    const pk = parkKey(f.park);
    const candidates = merged.filter((c) => c.province === "BC" && parkKey(c.park) === pk);
    const c = candidates.find((x) => nameMatches(x, f.area));
    const ref = { url: f.sourceUrl, title: "BC Parks Data API – backcountry feature (OGL-BC)", type: "open-data" };
    const resType = f.reservations ? "reservation-required" : f.permits ? "permit-required" : f.firstCome ? "first-come" : "unknown";
    if (c) {
      bcMatched++;
      if (f.sites != null) {
        if (c.sites.count == null) c.sites = { count: f.sites, status: "confirmed", note: "BC Parks Data API", source: f.sourceUrl };
        else if (c.sites.count !== f.sites) {
          conflicts.push({ type: "sites", slug: c.slug, a: c.sites, b: { count: f.sites, source: f.sourceUrl } });
          c.sites = { ...c.sites, status: "conflicting", note: `${c.sites.note ? c.sites.note + " " : ""}BC Parks Data API lists ${f.sites}.` };
        }
      }
      if (c.reservation.type === "unknown" && resType !== "unknown") c.reservation = { ...c.reservation, type: resType, source: f.sourceUrl };
      if (!c.sources.some((s) => s.url === ref.url)) c.sources.push(ref);
      continue;
    }
    // Only add unmatched entries that are clearly a single named campground.
    if (!/campground$/i.test(f.area)) continue;
    if (candidates.length === 0 && !merged.some((x) => parkKey(x.park) === pk)) {
      // park not covered by research at all — still add; coordinates unknown
    }
    const name = f.area.replace(/\s+/g, " ").trim();
    merged.push({
      slug: slugify(name),
      name,
      altNames: [],
      province: "BC",
      park: f.park,
      parkSlug: slugify(f.park),
      parkType: "provincial",
      manager: "BC Parks",
      officialCode: null,
      lat: null,
      lon: null,
      elevationM: null,
      officialUrl: f.parkUrl,
      reservationUrl: f.reservations ? "https://camping.bcparks.ca/" : undefined,
      reservation: { type: resType, provider: f.reservations ? "BC Parks Reservation Service" : undefined, source: f.sourceUrl },
      access: { modes: [], routes: [] },
      sites: f.sites != null ? { count: f.sites, status: "confirmed", note: "BC Parks Data API", source: f.sourceUrl } : { count: null, status: "unknown" },
      facts: Object.fromEntries(FACT_KEYS.map((k) => [k, { status: "unknown" }])) as Record<FactKey, Fact>,
      experience: [],
      tripReports: [],
      nearby: [],
      sources: [ref, ...(f.parkUrl ? [{ url: f.parkUrl, title: `BC Parks – ${f.park}`, type: "official" }] : [])],
      notes: "Basic listing from the BC Parks Data API. Location and facilities not yet researched.",
      photos: [],
      completeness: 0,
      indexable: false,
      lakeside: false,
      workstream: "bcparks-api",
      checkedAt,
    });
    bcAdded++;
  }
  // BC Recreation Sites and Trails (OGL-BC): trail/boat-access designated rec sites with camping
  let recAdded = 0;
  for (const r of j.recSites ?? []) {
    const pt = { lat: r.lat, lon: r.lon } as Campground;
    const existing = merged.find((x) => x.province === "BC" && x.lat !== null && (distKm(x, pt) < 0.3 || (nameMatches(x, r.name) && distKm(x, pt) < 2)));
    if (existing) {
      conflicts.push({ type: "official-point-near-existing", slug: existing.slug, officialName: r.name, source: r.pageUrl });
      continue;
    }
    const st: string[] = r.structures;
    const has = (re: RegExp) => st.some((x) => re.test(x));
    const src = r.pageUrl;
    const fact = (present: boolean, value: unknown, note: string): Fact =>
      present ? { status: "confirmed", value, note, source: src } : { status: "unknown" };
    const facts = Object.fromEntries(FACT_KEYS.map((k) => [k, { status: "unknown" }])) as Record<FactKey, Fact>;
    facts.tentPads = fact(has(/tent pad|tent platform/i), has(/platform/i) ? "wooden-platform" : undefined, "Tent pad listed in the provincial structure inventory");
    facts.bearStorage = fact(has(/bear|food cache|food locker/i), ["food-cache-building"].filter(() => has(/cache|locker/i)), "Bear-proof food storage listed in the provincial structure inventory");
    if (facts.bearStorage.status === "confirmed" && Array.isArray(facts.bearStorage.value) && !facts.bearStorage.value.length) delete facts.bearStorage.value;
    facts.toilets = fact(has(/toilet|outhouse/i), "outhouse", "Toilet listed in the provincial structure inventory");
    facts.firePits = fact(has(/fire ring|fire pit/i), "per-site", "Fire ring listed in the provincial structure inventory. Fire bans may apply.");
    if (facts.firePits.status === "confirmed") facts.firePits.value = undefined;
    facts.picnicTables = fact(has(/table/i), true, "Table listed in the provincial structure inventory");
    facts.shelterHut = fact(has(/shelter|cabin|hut/i), true, "Shelter listed in the provincial structure inventory");
    const accessText = r.access.join(" ");
    const name = r.name.replace(/\s+Site\b.*$/i, "").replace(/\s*&\s*Trail$/i, "");
    merged.push({
      slug: slugify(`rec ${name} ${r.id}`.replace(/rec(\d+)/i, "$1")),
      name: `${name} Recreation Site`,
      altNames: [r.id, r.name],
      province: "BC",
      park: `BC Recreation Sites – ${r.district}`,
      parkSlug: slugify(`BC Recreation Sites – ${r.district}`),
      parkType: "recreation-site",
      region: r.district,
      manager: "Recreation Sites and Trails BC",
      officialCode: r.id,
      lat: r.lat,
      lon: r.lon,
      coordSource: src,
      coordConfidence: "high",
      elevationM: null,
      officialUrl: r.pageUrl,
      reservation: { type: "unknown" },
      access: { modes: [...(/trail/i.test(accessText) ? ["hike" as const] : []), ...(/boat/i.test(accessText) ? ["paddle" as const, "boat" as const] : [])], routes: [] },
      sites: { count: r.sites, status: "confirmed", note: "Recreation Sites and Trails BC inventory", source: src },
      facts,
      experience: [],
      tripReports: [],
      nearby: [],
      sources: [
        { url: r.pageUrl, title: "Recreation Sites and Trails BC – site page", type: "official" },
        { url: "https://catalogue.data.gov.bc.ca/dataset/recreation-sites-subset-information-purposes-only", title: "BC Data Catalogue – Recreation Sites (OGL-BC)", type: "open-data" },
      ],
      notes: "Listing from the Recreation Sites and Trails BC open dataset (trail or boat access only). Rec sites are usually first come, first served; check the site page for current status.",
      photos: [],
      completeness: 0,
      indexable: false,
      lakeside: false,
      workstream: "rstbc-opendata",
      checkedAt,
    });
    recAdded++;
  }
  console.log(`  official: BC Recreation Sites added ${recAdded}`);
  for (const c of merged) c.access.modes = c.access.modes.filter((m) => ALLOWED_MODES.has(m));
  console.log(`  official: Parks Canada matched ${matched}, added ${added}; BC Parks API matched ${bcMatched}, added ${bcAdded}`);
}

/** Use one display name per park (e.g. "Garibaldi Park" vs "Garibaldi Provincial Park"). Prefers the most common form. */
function canonicalizeParks(merged: Campground[]) {
  const groups = new Map<string, Map<string, number>>();
  for (const c of merged) {
    const k = `${c.province}|${parkKey(c.park)}`;
    const m = groups.get(k) ?? new Map();
    m.set(c.park, (m.get(c.park) || 0) + 1);
    groups.set(k, m);
  }
  for (const c of merged) {
    const m = groups.get(`${c.province}|${parkKey(c.park)}`)!;
    const best = [...m.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0];
    c.park = best;
    c.parkSlug = slugify(best);
  }
}

function main() {
  const files = fs
    .readdirSync(RESEARCH)
    .filter((f) => f.endsWith(".json") && !NON_CAMPGROUND_FILES.has(f))
    .sort();
  const all: Campground[] = [];
  for (const f of files) {
    const j = readJson(path.join(RESEARCH, f));
    if (!j || !Array.isArray(j.campgrounds)) continue;
    const ws = j.workstream || f.replace(/\.json$/, "");
    const checkedAt = j.generatedAt || new Date().toISOString().slice(0, 10);
    let n = 0;
    for (const r of j.campgrounds) {
      const c = normalize(r, ws, checkedAt);
      if (c) {
        all.push(c);
        n++;
      }
    }
    console.log(`  ${f}: ${n} records`);
  }

  // Deduplicate: same official code within a park, or same normalized name in same park,
  // or same normalized name within 1 km.
  const merged: Campground[] = [];
  for (const c of all) {
    const dup = merged.find(
      (m) =>
        m.province === c.province &&
        ((m.officialCode && c.officialCode && m.officialCode === c.officialCode && m.parkSlug === c.parkSlug) ||
          (normName(m.name) === normName(c.name) && (m.parkSlug === c.parkSlug || distKm(m, c) < 1))),
    );
    if (dup) merged[merged.indexOf(dup)] = merge(dup, c);
    else merged.push(c);
  }

  applyOfficial(merged);
  canonicalizeParks(merged);

  // Manual overrides: shallow-merge by slug
  if (fs.existsSync(MANUAL)) {
    for (const f of fs.readdirSync(MANUAL).filter((x) => x.endsWith(".json"))) {
      const j = readJson(path.join(MANUAL, f));
      for (const o of j?.overrides ?? []) {
        const c = merged.find((x) => x.slug === o.slug);
        if (!c) continue;
        if (o.exclude) {
          merged.splice(merged.indexOf(c), 1);
          conflicts.push({ type: "excluded", slug: o.slug, reason: o.reason });
          continue;
        }
        Object.assign(c, o.set ?? {});
        for (const [k, v] of Object.entries(o.facts ?? {})) c.facts[k as FactKey] = normFact(v);
      }
    }
  }


  // Unique slugs
  const seen = new Map<string, number>();
  for (const c of merged) {
    let s = c.slug;
    if (seen.has(s)) {
      s = `${c.parkSlug.replace(/-(national|provincial)-park.*$/, "")}-${c.slug}`;
      conflicts.push({ type: "slug-collision", slug: c.slug, renamedTo: s });
    }
    seen.set(s, 1);
    c.slug = s;
  }

  // Photos
  const photos = loadPhotos();
  let photoMatched = 0;
  photos.forEach((p, i) => {
    if (!p || !url(p.sourceUrl) || !(url(p.thumbUrl) || url(p.imageUrl))) return;
    if (p.verified === false) return;
    // Privacy: skip photos whose description mentions identifiable people.
    if (/\b(people|person|hikers?|campers?|man|woman|child|kids?|group of|friends|dinner)\b/i.test(String(p.depicts || ""))) {
      conflicts.push({ type: "photo-skipped-people", campgroundName: p.campgroundName, sourceUrl: p.sourceUrl });
      return;
    }
    const target = normName(String(p.campgroundName || ""));
    const parkSlug = slugify(String(p.park || ""));
    const c =
      merged.find((m) => (normName(m.name) === target || m.altNames.some((a) => normName(a) === target)) && (!parkSlug || m.parkSlug === parkSlug)) ||
      merged.find((m) => normName(m.name) === target);
    if (!c) {
      conflicts.push({ type: "photo-unmatched", campgroundName: p.campgroundName, park: p.park, sourceUrl: p.sourceUrl });
      return;
    }
    const cat = PHOTO_CATEGORIES.includes(p.category) ? p.category : "general";
    const photo: Photo = {
      id: `${c.slug}-${i}`,
      src: p.thumbUrl || p.imageUrl,
      full: p.imageUrl || p.thumbUrl,
      sourceUrl: p.sourceUrl,
      width: num(p.width) ?? undefined,
      height: num(p.height) ?? undefined,
      photographer: String(p.photographer || "Unknown"),
      licence: String(p.licence || "Unknown"),
      licenceUrl: url(p.licenceUrl),
      commercialUse: p.commercialUse !== false,
      dateTaken: typeof p.dateTaken === "string" ? p.dateTaken : undefined,
      category: cat,
      depicts: String(p.depicts || ""),
      origin: /wikimedia/.test(p.sourceUrl) ? "wikimedia" : /flickr/.test(p.sourceUrl) ? "flickr" : "government",
      noDerivatives: p.noDerivatives === true || /\bND\b/.test(String(p.licence)),
    };
    // Only photos licensed for commercial reuse are displayed (site may become commercial).
    if (!photo.commercialUse) {
      conflicts.push({ type: "photo-noncommercial-skipped", slug: c.slug, sourceUrl: p.sourceUrl });
      return;
    }
    c.photos.push(photo);
    photoMatched++;
  });

  for (const c of merged) {
    const fields = COMPLETENESS_FIELDS(c);
    c.completeness = +(fields.filter(Boolean).length / fields.length).toFixed(2);
    const w = c.facts.water;
    const wv = JSON.stringify(w.value ?? "").toLowerCase();
    c.lakeside = (w.status === "confirmed" || w.status === "reported") && /lake|ocean|sea|beach/.test(wv);
    const knownFacts = FACT_KEYS.filter((k) => known(c.facts[k])).length;
    c.indexable = (c.lat !== null || !!c.officialUrl) && (knownFacts >= 3 || c.experience.length > 0 || c.photos.length > 0);
    c.photos.sort((a, b) => (a.category === "scenery-near" ? 1 : 0) - (b.category === "scenery-near" ? 1 : 0));
  }
  merged.sort((a, b) => a.province.localeCompare(b.province) || a.park.localeCompare(b.park) || a.name.localeCompare(b.name));

  // Parks
  const parks = new Map<string, Park>();
  for (const c of merged) {
    const p = parks.get(c.parkSlug) ?? {
      slug: c.parkSlug,
      name: c.park,
      province: c.province,
      parkType: c.parkType,
      manager: c.manager,
      officialUrl: undefined,
      campgroundCount: 0,
      withPhotos: 0,
      regions: [],
    };
    p.campgroundCount++;
    if (c.photos.some((x) => x.category !== "scenery-near")) p.withPhotos++;
    if (c.region && !p.regions.includes(c.region)) p.regions.push(c.region);
    parks.set(c.parkSlug, p);
  }

  const index: CampgroundIndexEntry[] = merged.map((c) => {
    const f: CampgroundIndexEntry["f"] = {};
    for (const k of FACT_KEYS) if (known(c.facts[k])) f[k] = { s: c.facts[k].status, v: c.facts[k].value };
    const dists = c.access.routes.map((r) => r.distanceKm).filter((d): d is number => d != null);
    const realPhotos = c.photos.filter((p) => p.category !== "scenery-near");
    return {
      s: c.slug,
      n: c.name,
      a: c.altNames,
      p: c.park,
      ps: c.parkSlug,
      pv: c.province,
      r: c.region,
      lat: c.lat,
      lon: c.lon,
      m: c.access.modes,
      d: dists.length ? Math.min(...dists) : null,
      e: c.elevationM,
      rt: c.reservation.type,
      sc: c.sites.count,
      f,
      ph: realPhotos.length,
      th: realPhotos[0]?.src,
      ex: c.experience.length + c.tripReports.length,
      lk: c.lakeside,
      c: c.completeness,
      cl: c.status === "closed" || undefined,
      k: [c.region, ...c.nearby, ...c.access.routes.map((r) => r.trailhead), c.officialCode].filter(Boolean).join(" | "),
    };
  });

  // Coverage
  const count = (pred: (c: Campground) => boolean) => merged.filter(pred).length;
  const k = (key: FactKey) => (c: Campground) => known(c.facts[key]);
  const conf = (key: FactKey) => (c: Campground) => c.facts[key].status === "confirmed";
  const photoCats = PHOTO_CATEGORIES.filter((x) => x !== "scenery-near");
  const coverage = {
    generatedAt: new Date().toISOString(),
    total: merged.length,
    byProvince: { AB: count((c) => c.province === "AB"), BC: count((c) => c.province === "BC") },
    withCoordinates: count((c) => c.lat !== null),
    withHighConfidenceCoordinates: count((c) => c.coordConfidence === "high"),
    withoutCoordinates: count((c) => c.lat === null),
    indexable: count((c) => c.indexable),
    withPhotos: count((c) => c.photos.some((p) => p.category !== "scenery-near")),
    withoutPhotos: count((c) => !c.photos.some((p) => p.category !== "scenery-near")),
    missingPhotoByCategory: Object.fromEntries(photoCats.map((cat) => [cat, count((c) => !c.photos.some((p) => p.category === cat))])),
    photosTotal: merged.reduce((n, c) => n + c.photos.length, 0),
    photoMatched,
    withSiteCount: count((c) => c.sites.count != null),
    facts: Object.fromEntries(
      FACT_KEYS.map((key) => [key, { known: count(k(key)), confirmed: count(conf(key)), conflicting: count((c) => c.facts[key].status === "conflicting") }]),
    ),
    withFoodStorage: count(k("bearStorage")),
    withTentPads: count(k("tentPads")),
    withCooking: count((c) => known(c.facts.cookingArea) || known(c.facts.cookingShelter) || known(c.facts.picnicTables)),
    withFire: count((c) => known(c.facts.firePits) || known(c.facts.firesNormallyAllowed)),
    withToilets: count(k("toilets")),
    withWater: count(k("water")),
    withBookingLink: count((c) => !!c.reservationUrl),
    withOfficialUrl: count((c) => !!c.officialUrl),
    withExperiences: count((c) => c.experience.length > 0),
    withTripReports: count((c) => c.tripReports.length > 0),
    deepProfiles: count((c) => c.completeness >= 0.6 && (c.experience.length > 0 || c.tripReports.length > 0)),
    richFacilityProfiles: count((c) => c.completeness >= 0.6),
    avgCompleteness: merged.length ? +(merged.reduce((n, c) => n + c.completeness, 0) / merged.length).toFixed(2) : 0,
    conflicts: conflicts.filter((x) => ["fact", "coordinates", "sites"].includes(x.type)).length,
    fieldConflicts: merged.reduce((n, c) => n + FACT_KEYS.filter((k) => c.facts[k].status === "conflicting").length + (c.sites.status === "conflicting" ? 1 : 0), 0),
    reviewItems: conflicts.length,
    mergedDuplicates: conflicts.filter((x) => x.type === "merged-duplicate").length,
    byPark: [...parks.values()]
      .map((p) => ({
        park: p.name,
        slug: p.slug,
        province: p.province,
        campgrounds: p.campgroundCount,
        withPhotos: p.withPhotos,
        avgCompleteness: +(
          merged.filter((c) => c.parkSlug === p.slug).reduce((n, c) => n + c.completeness, 0) / p.campgroundCount
        ).toFixed(2),
      }))
      .sort((a, b) => b.campgrounds - a.campgrounds),
    workstreams: files,
  };

  fs.mkdirSync(OUT, { recursive: true });
  const write = (f: string, d: unknown) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(d, null, 1));
  write("campgrounds.json", merged);
  write("index.json", index);
  write("parks.json", [...parks.values()].sort((a, b) => a.name.localeCompare(b.name)));
  write("coverage.json", coverage);
  write("conflicts.json", conflicts);
  console.log(
    `✓ ${merged.length} campgrounds (${coverage.byProvince.AB} AB, ${coverage.byProvince.BC} BC), ${coverage.withCoordinates} with coordinates, ${photoMatched} photos, ${conflicts.length} review items`,
  );
}

main();
