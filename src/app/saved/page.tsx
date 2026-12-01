import type { Metadata } from "next";
import { getIndex } from "@/lib/data";
import { SavedAndTrips } from "@/components/SavedAndTrips";

export const metadata: Metadata = {
  title: "Saved campgrounds & trip plans",
  robots: { index: false, follow: false },
  alternates: { canonical: "/saved/" },
};

export default function SavedPage() {
  const lite = getIndex().map((e) => ({ s: e.s, n: e.n, p: e.p, rt: e.rt }));
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900 no-print">Saved campgrounds & trips</h1>
      <p className="mt-2 text-sm text-stone-600 no-print">Stored only in this browser. No account needed, and nothing is sent to us.</p>
      <SavedAndTrips index={lite} />
    </div>
  );
}
