import type { Metadata } from "next";
import { Suspense } from "react";
import { getIndex } from "@/lib/data";
import { CompareView } from "@/components/CompareView";

export const metadata: Metadata = {
  title: "Compare campgrounds",
  description: "Compare backcountry campground facilities side by side.",
  alternates: { canonical: "/compare/" },
  robots: { index: false, follow: true },
};

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900">Compare campgrounds</h1>
      <Suspense fallback={null}><CompareView index={getIndex()} /></Suspense>
    </div>
  );
}
