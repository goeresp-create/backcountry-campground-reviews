import type { Metadata } from "next";
import { getConflicts, getCoverage, getCampgrounds } from "@/lib/data";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { FACT_KEYS } from "@/lib/types";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  // Only aggregate data and public campground info are embedded; community data requires an admin session.
  const isStatic = process.env.STATIC_EXPORT === "1";
  const completeness = isStatic
    ? []
    : getCampgrounds().map((c) => ({
        slug: c.slug, name: c.name, park: c.park, province: c.province, c: c.completeness, coords: c.lat !== null, conf: c.coordConfidence ?? null,
        photos: c.photos.filter((p) => p.category !== "scenery-near").map((p) => p.category),
        unknown: FACT_KEYS.filter((k) => c.facts[k].status === "unknown"),
        conflicting: FACT_KEYS.filter((k) => c.facts[k].status === "conflicting"),
      }));
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminDashboard coverage={isStatic ? null : getCoverage()} conflicts={isStatic ? [] : getConflicts()} completeness={completeness} />
    </div>
  );
}
