/**
 * Official open-data ingestion adapters.
 *
 *   npx tsx scripts/ingest/official.ts           # use cached raw files in data/raw/
 *   npx tsx scripts/ingest/official.ts --refresh # re-download (polite: a handful of requests)
 *
 * Sources (see DATA_SOURCES.csv):
 *  - Parks Canada "Facilities – Point" layer (type 3000 backcountry camping) — OGL-Canada 2.0
 *  - Parks Canada "Accommodation" layer (types 12/13 backcountry) — OGL-Canada 2.0
 *  - Parks Canada national park boundaries — OGL-Canada 2.0 (park assignment)
 *  - BC Parks Data API park-features (Backcountry) — OGL-BC 2.0
 *  - BC Recreation Sites and Trails (FTEN_REC_SITE_POINTS_SVW via openmaps.gov.bc.ca WFS) — OGL-BC 2.0.
 *    Only trail- or boat-access sites with camp sites; operator personal fields are never requested or stored.
 *
 * Output: data/sources/official.json — consumed by scripts/build-data.ts. Deterministic given the raw files.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const RAW = path.join(ROOT, "data/raw");
const OUT = path.join(ROOT, "data/sources/official.json");

const PC_BASE = "https://services2.arcgis.com/wCOMu5IS7YdSyPNx/ArcGIS/rest/services";
const PC_FACILITIES = `${PC_BASE}/Facilities_Installations_Point_OpenData/FeatureServer/0`;
const PC_ACCOM = `${PC_BASE}/Accommodation_Hebergement_APCA_OpenOuvert/FeatureServer/0`;
const PC_BOUNDS = `${PC_BASE}/PCA_Boundaries_NP/FeatureServer/8`;
const ENVELOPE = "geometry=-139.1,48.2,-110,60&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outSR=4326&f=geojson";
const BCP_API = "https://bcparks.api.gov.bc.ca/api";

const readJson = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));

async function refresh() {
  const get = async (url: string, file: string) => {
    const r = await fetch(url, { headers: { "User-Agent": "campground-directory-ingest/0.1" } });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, await r.text());
    console.log(`  ↓ ${path.relative(ROOT, file)}`);
  };
  await get(`${PC_FACILITIES}/query?where=Facility_Type_Installation%3D3000&outFields=*&${ENVELOPE}`, path.join(RAW, "parks-canada/pc_facilities_backcountry_ab_bc.geojson"));
  await get(`${PC_ACCOM}/query?where=Accommodation_Type%20IN%20(12,13)&outFields=*&${ENVELOPE}`, path.join(RAW, "parks-canada/pc_backcountry_ab_bc.geojson"));
  await get(`${PC_BOUNDS}/query?where=1%3D1&outFields=parkname_e&maxAllowableOffset=0.002&${ENVELOPE}`, path.join(RAW, "parks-canada/pc_np_boundaries_ab_bc.geojson"));
  // Explicit property list: never download operator personal names / phone numbers.
  const props = ["FOREST_FILE_ID","PROJECT_NAME","NUM_CAMP_SITES","CLOSURE_DESCRIPTION","ACCESS_DESC1","SUB_ACCESS_DESC1","ACCESS_DESC2","SUB_ACCESS_DESC2","MORE_ACCESS_IND",
    ...[1,2,3,4,5,6,7,8,9,10].map((i) => `STRUCTURE_DESC${i}`),"REC_DISTRICT_CODE_DESC","SHAPE"].join(",");
  await get(`${RSTBC_WFS}&propertyName=${props}`, path.join(RAW, "bc-rstbc/rec_site_points.geojson"));
  await get(
    `${BCP_API}/park-features?filters[parkFeatureType][parkFeatureType][$eq]=Backcountry&filters[isActive][$eq]=true&populate[protectedArea][fields][0]=protectedAreaName&populate[protectedArea][fields][1]=orcs&populate[protectedArea][fields][2]=slug&populate[parkArea][fields][0]=parkAreaName&pagination[limit]=200`,
    path.join(RAW, "bc-parks/park_features_Backcountry_active_with_area.json"),
  );
}

// ---------- geometry ----------
type Ring = [number, number][];
function inRing(pt: [number, number], ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inGeom(pt: [number, number], g: any): boolean {
  const polys: Ring[][] = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  return polys.some((rings) => inRing(pt, rings[0]) && !rings.slice(1).some((h) => inRing(pt, h)));
}
export function km(a: [number, number], b: [number, number]) {
  const R = 6371, dLat = ((b[1] - a[1]) * Math.PI) / 180, dLon = ((b[0] - a[0]) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a[1] * Math.PI) / 180) * Math.cos((b[1] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

const PARK_PROVINCE: Record<string, "AB" | "BC"> = {
  "Banff National Park": "AB", "Jasper National Park": "AB", "Waterton Lakes National Park": "AB", "Elk Island National Park": "AB",
  "Yoho National Park": "BC", "Kootenay National Park": "BC", "Glacier National Park": "BC", "Mount Revelstoke National Park": "BC",
  "Pacific Rim National Park Reserve": "BC", "Gulf Islands National Park Reserve": "BC",
};
const PARK_URL: Record<string, string> = {
  "Banff National Park": "https://parks.canada.ca/pn-np/ab/banff/activ/arrierepays-backcountry",
  "Jasper National Park": "https://parks.canada.ca/pn-np/ab/jasper/activ/arrierepays-backcountry",
  "Waterton Lakes National Park": "https://parks.canada.ca/pn-np/ab/waterton/activ/arrierepays-backcountry",
  "Yoho National Park": "https://parks.canada.ca/pn-np/bc/yoho/activ/arrierepays-backcountry",
  "Kootenay National Park": "https://parks.canada.ca/pn-np/bc/kootenay/activ/arrierepays-backcountry",
  "Glacier National Park": "https://parks.canada.ca/pn-np/bc/glacier/activ/passez-stay/arrierepays-backcountry",
  "Mount Revelstoke National Park": "https://parks.canada.ca/pn-np/bc/revelstoke/activ/passez-stay/arrierepays-backcountry",
  "Pacific Rim National Park Reserve": "https://parks.canada.ca/pn-np/bc/pacificrim",
  "Gulf Islands National Park Reserve": "https://parks.canada.ca/pn-np/bc/gulf/activ/camping/arrierepays-backcountry",
  "Elk Island National Park": "https://parks.canada.ca/pn-np/ab/elkisland",
};

export interface OfficialPoint {
  name: string;
  code: string | null;
  park: string;
  province: "AB" | "BC";
  lat: number;
  lon: number;
  sourceUrl: string; // REST feature URL
  layer: "pc-facilities" | "pc-accommodation" | "osm";
  officialUrl?: string;
  padCount?: number;
}
export interface BcParksFeature {
  park: string;
  area: string;
  sites: number | null;
  reservations: boolean;
  permits: boolean;
  firstCome: boolean;
  isOpen: boolean;
  orcs?: number;
  sourceUrl: string;
  parkUrl?: string;
}

const cleanName = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*\(([A-Z]{1,3}\d{1,3})\)\s*$/i, "")
    .replace(/\s+(Backcountry\s+)?Campground$/i, "")
    .replace(/\s+campsite$/i, "");
/** "Paradise Valley Campground (PA10)" → "PA10" */
const codeInName = (s: string) => s.match(/\(([A-Z]{1,3}\d{1,3})\)\s*$/i)?.[1] ?? null;
/** Huts, shelters and cabins are not campgrounds (separate reservations, different product). */
const notCampground = (s: string) => /shelter|\bhut\b|cabin|lodge|closed|\bRV\b/i.test(s);

function parksCanada(): OfficialPoint[] {
  const bounds = readJson(path.join(RAW, "parks-canada/pc_np_boundaries_ab_bc.geojson")).features as any[];
  const parkOf = (pt: [number, number]) => {
    const f = bounds.find((b) => inGeom(pt, b.geometry));
    return f ? String(f.properties.parkname_e).replace(/ of Canada$/, "").replace(/ and Haida Heritage Site$/, "") : null;
  };
  const out: OfficialPoint[] = [];
  const fac = readJson(path.join(RAW, "parks-canada/pc_facilities_backcountry_ab_bc.geojson")).features as any[];
  for (const f of fac) {
    const pt = f.geometry.coordinates as [number, number];
    const park = parkOf(pt);
    if (!park || !PARK_PROVINCE[park]) continue;
    const p = f.properties;
    const label = String(p.Label_e || "").trim();
    if (notCampground(String(p.Name_e))) continue;
    out.push({
      name: cleanName(String(p.Name_e)),
      code: /^[A-Z][a-z]{0,3}\d{1,3}$/.test(label) ? label : codeInName(String(p.Name_e)),
      park,
      province: PARK_PROVINCE[park],
      lat: +pt[1].toFixed(6),
      lon: +pt[0].toFixed(6),
      sourceUrl: `${PC_FACILITIES}/${p.OBJECTID}`,
      layer: "pc-facilities",
      officialUrl: p.URL_e || PARK_URL[park],
    });
  }
  // Accommodation layer: group per-pad points by name within a park → centroid
  const acc = readJson(path.join(RAW, "parks-canada/pc_backcountry_ab_bc.geojson")).features as any[];
  const groups = new Map<string, { pts: [number, number][]; f: any; park: string }>();
  for (const f of acc) {
    const pt = f.geometry.coordinates as [number, number];
    const park = parkOf(pt);
    if (!park || !PARK_PROVINCE[park]) continue;
    const name = cleanName(String(f.properties.Name_e || ""));
    if (!name || notCampground(String(f.properties.Name_e)) || f.properties.Accommodation_Type === 13) continue;
    const key = `${park}|${name.toLowerCase()}`;
    const g = groups.get(key) ?? { pts: [], f, park };
    g.pts.push(pt);
    groups.set(key, g);
  }
  for (const [, g] of groups) {
    const lon = g.pts.reduce((s, p) => s + p[0], 0) / g.pts.length;
    const lat = g.pts.reduce((s, p) => s + p[1], 0) / g.pts.length;
    // Skip if a facilities point with the same name already exists within 2 km
    const name = cleanName(String(g.f.properties.Name_e));
    if (out.some((o) => o.park === g.park && o.name.toLowerCase() === name.toLowerCase() && km([o.lon, o.lat], [lon, lat]) < 2)) continue;
    const code = String(g.f.properties.URL_f || "");
    out.push({
      name,
      code: /^[A-Z][a-z]{0,3}\d{1,3}$/.test(code) ? code : null,
      park: g.park,
      province: PARK_PROVINCE[g.park],
      lat: +lat.toFixed(6),
      lon: +lon.toFixed(6),
      sourceUrl: `${PC_ACCOM}/${g.f.properties.OBJECTID}`,
      layer: "pc-accommodation",
      officialUrl: (g.f.properties.URL_e || PARK_URL[g.park])?.replace("www.pc.gc.ca/en/", "parks.canada.ca/"),
      padCount: g.pts.length > 1 ? g.pts.length : undefined,
    });
  }
  return out;
}

function bcParks(): BcParksFeature[] {
  const j = readJson(path.join(RAW, "bc-parks/park_features_Backcountry_active_with_area.json"));
  return ((j.data || j) as any[]).map((x) => ({
    park: String(x.protectedArea?.protectedAreaName || ""),
    area: String(x.parkArea?.parkAreaName || x.parkFeatureName || "").trim(),
    sites: /^\d+$/.test(String(x.backcountrySites ?? "")) ? Number(x.backcountrySites) : null,
    reservations: !!x.hasBackcountryReservations,
    permits: !!x.hasBackcountryPermits,
    firstCome: !!x.hasFirstComeFirstServed,
    isOpen: x.isOpen !== false,
    orcs: x.protectedArea?.orcs,
    sourceUrl: `${BCP_API}/park-features/${x.documentId}`,
    parkUrl: x.protectedArea?.slug ? `https://bcparks.ca/${x.protectedArea.slug}/` : undefined,
  }));
}

const RSTBC_WFS =
  "https://openmaps.gov.bc.ca/geo/pub/wfs?service=WFS&version=2.0.0&request=GetFeature&typeName=pub:WHSE_FOREST_TENURE.FTEN_REC_SITE_POINTS_SVW&outputFormat=application/json&srsName=EPSG:4326&count=10000";
export interface RecSite {
  id: string;
  name: string;
  lat: number;
  lon: number;
  sites: number;
  district: string;
  structures: string[];
  access: string[];
  sourceUrl: string;
  pageUrl: string;
}

function recSites(): RecSite[] {
  const file = path.join(RAW, "bc-rstbc/rec_site_points.geojson");
  if (!fs.existsSync(file)) return [];
  const out: RecSite[] = [];
  for (const f of readJson(file).features as any[]) {
    const p = f.properties;
    const access = [p.ACCESS_DESC1, p.SUB_ACCESS_DESC1, p.ACCESS_DESC2, p.SUB_ACCESS_DESC2].filter(Boolean).map(String);
    const accessText = access.join(" | ");
    if (!/trail|boat/i.test(accessText)) continue; // must be reached on foot or by water
    if (/road|2 wheel|4 wheel|motorhome|vehicle/i.test(accessText)) continue; // exclude drive-in
    if (p.MORE_ACCESS_IND === "Y") continue; // other access types not listed — could be drive-in
    if (!(Number(p.NUM_CAMP_SITES) > 0)) continue; // camping sites only
    if (p.CLOSURE_DESCRIPTION) continue;
    if (/\bhut\b|cabin|lodge/i.test(String(p.PROJECT_NAME))) continue;
    const [lon, lat] = f.geometry.coordinates as [number, number];
    out.push({
      id: String(p.FOREST_FILE_ID),
      name: String(p.PROJECT_NAME).replace(/\s+/g, " ").trim(),
      lat: +lat.toFixed(6),
      lon: +lon.toFixed(6),
      sites: Number(p.NUM_CAMP_SITES),
      district: String(p.REC_DISTRICT_CODE_DESC || "").replace(/^Rec Dist - /, ""),
      structures: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => p[`STRUCTURE_DESC${i}`]).filter(Boolean).map(String),
      access,
      sourceUrl: `https://catalogue.data.gov.bc.ca/dataset/recreation-sites-subset-information-purposes-only#${p.FOREST_FILE_ID}`,
      pageUrl: `https://www.sitesandtrailsbc.ca/search/search-result.aspx?site=${p.FOREST_FILE_ID}&type=Site`,
    });
  }
  return out;
}

async function main() {
  if (process.argv.includes("--refresh")) await refresh();
  const pc = parksCanada();
  const bc = bcParks();
  const rec = recSites();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), parksCanada: pc, bcParks: bc, recSites: rec }, null, 1));
  const byPark: Record<string, number> = {};
  pc.forEach((p) => (byPark[p.park] = (byPark[p.park] || 0) + 1));
  console.log(`✓ Parks Canada: ${pc.length} backcountry campground points`, byPark);
  console.log(`✓ BC Parks API: ${bc.length} backcountry features`);
  console.log(`✓ BC Recreation Sites: ${rec.length} trail/boat-access camping sites`);
}

main();
