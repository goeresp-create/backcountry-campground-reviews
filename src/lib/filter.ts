import type { CampgroundIndexEntry, FactKey, ReservationType } from "./types";

export interface Filters {
  q: string;
  province: "" | "AB" | "BC";
  park: string;
  includeReported: boolean;
  wooden: boolean;
  lockers: boolean;
  hanging: boolean;
  shelter: boolean;
  fires: boolean;
  water: boolean;
  toilets: boolean;
  lakeside: boolean;
  paddle: boolean;
  photos: boolean;
  reports: boolean;
  maxDistance: number | null;
  maxElevation: number | null;
  reservation: "" | ReservationType;
}

export const DEFAULT_FILTERS: Filters = {
  q: "",
  province: "",
  park: "",
  includeReported: true,
  wooden: false,
  lockers: false,
  hanging: false,
  shelter: false,
  fires: false,
  water: false,
  toilets: false,
  lakeside: false,
  paddle: false,
  photos: false,
  reports: false,
  maxDistance: null,
  maxElevation: null,
  reservation: "",
};

/** A filter on a facility: returns "match" | "no" | "unknown". */
type Tri = "match" | "no" | "unknown";

const valStr = (v: unknown) => JSON.stringify(v ?? "").toLowerCase();

export function facilityTest(e: CampgroundIndexEntry, key: FactKey, pred: (v: unknown) => boolean, includeReported: boolean): Tri {
  const f = e.f[key];
  if (!f || f.s === "unknown" || f.s === "conflicting") return "unknown";
  if (f.s === "reported" && !includeReported) return "unknown";
  if (f.s === "not_available") return "no";
  return pred(f.v) ? "match" : "no";
}

export const FACILITY_FILTERS: { key: keyof Filters; fact: FactKey; label: string; pred: (v: unknown) => boolean }[] = [
  { key: "wooden", fact: "tentPads", label: "Wooden tent platforms", pred: (v) => /wood|platform/.test(valStr(v)) },
  { key: "lockers", fact: "bearStorage", label: "Food lockers", pred: (v) => /locker|cache|box/.test(valStr(v)) },
  { key: "hanging", fact: "bearStorage", label: "Bear poles / hanging cables", pred: (v) => /pole|cable|hang/.test(valStr(v)) },
  { key: "shelter", fact: "cookingShelter", label: "Cooking shelter", pred: (v) => v === true || /yes|true|shelter/.test(valStr(v)) },
  { key: "fires", fact: "firesNormallyAllowed", label: "Campfires normally permitted", pred: (v) => v === true || /yes|true|allowed|permitted/.test(valStr(v)) },
  { key: "water", fact: "water", label: "Water source nearby", pred: (v) => !/^"?none"?$/.test(valStr(v)) },
  { key: "toilets", fact: "toilets", label: "Toilets", pred: (v) => !/^"?none"?$/.test(valStr(v)) && v !== false },
];

export function normalizeSearch(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function searchScore(e: CampgroundIndexEntry, q: string): number {
  if (!q) return 1;
  const name = normalizeSearch(e.n);
  const terms = normalizeSearch(q).split(" ").filter(Boolean);
  const hay = normalizeSearch([e.n, ...e.a, e.p, e.r, e.k, e.pv === "AB" ? "alberta" : "british columbia bc"].join(" | "));
  if (!terms.every((t) => hay.includes(t))) return 0;
  let s = 1;
  if (name.startsWith(terms.join(" "))) s += 3;
  else if (name.includes(terms.join(" "))) s += 2;
  return s;
}

export interface FilterResult {
  results: CampgroundIndexEntry[];
  /** For each active facility filter: how many otherwise-matching campgrounds have unknown info */
  unknownCounts: Record<string, number>;
}

export function applyFilters(index: CampgroundIndexEntry[], f: Filters): FilterResult {
  const unknownCounts: Record<string, number> = {};
  const active = FACILITY_FILTERS.filter((x) => f[x.key]);
  const results: { e: CampgroundIndexEntry; s: number }[] = [];
  for (const e of index) {
    const s = searchScore(e, f.q);
    if (!s) continue;
    if (f.province && e.pv !== f.province) continue;
    if (f.park && e.ps !== f.park) continue;
    if (f.lakeside && !e.lk) continue;
    if (f.paddle && !e.m.includes("paddle")) continue;
    if (f.photos && !e.ph) continue;
    if (f.reports && !e.ex) continue;
    if (f.reservation && e.rt !== f.reservation) continue;
    if (f.maxDistance != null && (e.d == null || e.d > f.maxDistance)) continue;
    if (f.maxElevation != null && (e.e == null || e.e > f.maxElevation)) continue;
    let ok = true;
    const unknownFor: string[] = [];
    for (const a of active) {
      const t = facilityTest(e, a.fact, a.pred, f.includeReported);
      if (t === "no") ok = false;
      else if (t === "unknown") unknownFor.push(a.key);
    }
    if (!ok) continue;
    if (unknownFor.length) {
      for (const k of unknownFor) unknownCounts[k] = (unknownCounts[k] || 0) + 1;
      continue;
    }
    results.push({ e, s });
  }
  results.sort((a, b) => b.s - a.s || b.e.c - a.e.c || a.e.n.localeCompare(b.e.n));
  return { results: results.map((r) => r.e), unknownCounts };
}
