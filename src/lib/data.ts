import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Campground, CampgroundIndexEntry, Park } from "./types";

const GEN = path.join(process.cwd(), "data/generated");

function load<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(GEN, file), "utf8")) as T;
  } catch {
    return fallback;
  }
}

let _cgs: Campground[] | null = null;
export function getCampgrounds(): Campground[] {
  if (!_cgs || process.env.NODE_ENV === "development") _cgs = load<Campground[]>("campgrounds.json", []);
  return _cgs;
}

export function getCampground(slug: string): Campground | undefined {
  return getCampgrounds().find((c) => c.slug === slug);
}

export function getIndex(): CampgroundIndexEntry[] {
  return load<CampgroundIndexEntry[]>("index.json", []);
}

export function getParks(): Park[] {
  return load<Park[]>("parks.json", []);
}

export function getPark(slug: string): Park | undefined {
  return getParks().find((p) => p.slug === slug);
}

export function getCoverage(): Record<string, any> {
  return load<Record<string, any>>("coverage.json", {});
}

export function getConflicts(): Record<string, any>[] {
  return load<Record<string, any>[]>("conflicts.json", []);
}

export const PROVINCES = {
  alberta: { code: "AB" as const, name: "Alberta" },
  "british-columbia": { code: "BC" as const, name: "British Columbia" },
};
export type ProvinceSlug = keyof typeof PROVINCES;
export const provinceSlug = (code: "AB" | "BC"): ProvinceSlug => (code === "AB" ? "alberta" : "british-columbia");

/** Nearby campgrounds by straight-line distance (for "nearby" links only — never presented as a route). */
export function nearbyCampgrounds(c: Campground, n = 4): { cg: Campground; km: number }[] {
  if (c.lat === null || c.lon === null) return [];
  return getCampgrounds()
    .filter((o) => o.slug !== c.slug && o.lat !== null && o.lon !== null)
    .map((o) => {
      const dLat = ((o.lat! - c.lat!) * Math.PI) / 180;
      const dLon = ((o.lon! - c.lon!) * Math.PI) / 180;
      const x =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((c.lat! * Math.PI) / 180) * Math.cos((o.lat! * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
      return { cg: o, km: 2 * 6371 * Math.asin(Math.sqrt(x)) };
    })
    .filter((x) => x.km < 25)
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}
