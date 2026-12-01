import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Campground } from "@/lib/types";
import { FACT_KEYS } from "@/lib/types";

const cgs: Campground[] = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/generated/campgrounds.json"), "utf8"));

describe("generated dataset integrity", () => {
  it("has unique slugs", () => {
    expect(new Set(cgs.map((c) => c.slug)).size).toBe(cgs.length);
  });
  it("every known facility fact has a source URL", () => {
    for (const c of cgs)
      for (const k of FACT_KEYS) {
        const f = c.facts[k];
        if (["confirmed", "reported", "not_available"].includes(f.status)) expect(f.source, `${c.slug}.${k}`).toMatch(/^https?:\/\//);
      }
  });
  it("every mapped campground has a coordinate source and plausible AB/BC position", () => {
    for (const c of cgs.filter((x) => x.lat !== null)) {
      expect(c.coordSource, c.slug).toMatch(/^https?:\/\//);
      expect(c.lat!).toBeGreaterThan(48);
      expect(c.lat!).toBeLessThan(60.1);
      expect(c.lon!).toBeLessThan(-109.9);
    }
  });
  it("every photo has photographer, licence and source", () => {
    for (const c of cgs)
      for (const p of c.photos) {
        expect(p.photographer).toBeTruthy();
        expect(p.licence).toBeTruthy();
        expect(p.sourceUrl).toMatch(/^https?:\/\//);
        expect(p.commercialUse).toBe(true);
      }
  });
  it("experiences are attributed", () => {
    for (const c of cgs) for (const e of c.experience) expect(e.sourceUrl).toMatch(/^https?:\/\//);
  });
});
