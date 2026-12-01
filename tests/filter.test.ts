import { describe, expect, it } from "vitest";
import { applyFilters, DEFAULT_FILTERS, searchScore } from "@/lib/filter";
import type { CampgroundIndexEntry } from "@/lib/types";

const base = (o: Partial<CampgroundIndexEntry>): CampgroundIndexEntry => ({
  s: "x", n: "X", a: [], p: "Banff National Park", ps: "banff-national-park", pv: "AB", lat: 51, lon: -116, m: ["hike"],
  d: 10, e: 2000, rt: "reservation-required", sc: 10, f: {}, ph: 0, ex: 0, lk: false, c: 0.5, k: "", ...o,
});

const idx = [
  base({ s: "lockers", n: "Egypt Lake Campground", f: { bearStorage: { s: "confirmed", v: ["food-lockers"] } } }),
  base({ s: "poles", n: "Pole Camp", f: { bearStorage: { s: "reported", v: ["bear-poles"] } } }),
  base({ s: "unknown", n: "Mystery Camp" }),
  base({ s: "none", n: "No Storage Camp", f: { bearStorage: { s: "not_available" } } }),
  base({ s: "bc", n: "Garibaldi Lake", pv: "BC", p: "Garibaldi Park", ps: "garibaldi-park", k: "Rubble Creek" }),
];

describe("filters", () => {
  it("never treats unknown as a match or as 'no' — it is counted separately", () => {
    const r = applyFilters(idx, { ...DEFAULT_FILTERS, lockers: true });
    expect(r.results.map((e) => e.s)).toEqual(["lockers"]);
    expect(r.unknownCounts.lockers).toBe(2); // "Mystery" and "Garibaldi": unknown. Poles-only and not_available are "no".
  });
  it("can exclude single reports when only confirmed info is wanted", () => {
    expect(applyFilters(idx, { ...DEFAULT_FILTERS, hanging: true }).results.map((e) => e.s)).toEqual(["poles"]);
    expect(applyFilters(idx, { ...DEFAULT_FILTERS, hanging: true, includeReported: false }).results).toHaveLength(0);
  });
  it("filters by province and search terms including trailheads and accents", () => {
    expect(applyFilters(idx, { ...DEFAULT_FILTERS, province: "BC" }).results.map((e) => e.s)).toEqual(["bc"]);
    expect(searchScore(idx[4], "rubble creek")).toBeGreaterThan(0);
    expect(searchScore(idx[0], "égypt")).toBeGreaterThan(0);
    expect(searchScore(idx[0], "garibaldi")).toBe(0);
  });
});
