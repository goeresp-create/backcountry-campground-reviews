import type { Metadata } from "next";
import { Suspense } from "react";
import { getIndex, getParks } from "@/lib/data";
import { DirectoryExplorer } from "@/components/DirectoryExplorer";

export const metadata: Metadata = {
  title: "Backcountry campgrounds in Alberta & British Columbia",
  description: "Search and filter designated backcountry campgrounds by tent pads, food lockers, bear poles, cooking shelters, toilets, water and distance — with sources for every fact.",
  alternates: { canonical: "/campgrounds/" },
};

export default function CampgroundsPage() {
  const index = getIndex();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900 sm:text-4xl">Backcountry campgrounds</h1>
      <p className="mt-2 max-w-2xl text-stone-700">
        {index.length} designated campgrounds in Alberta and British Columbia. Filters only match facilities we can back with a source, and unknown stays unknown.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse bg-cream-200" />}>
          <DirectoryExplorer index={index} parks={getParks()} />
        </Suspense>
      </div>
    </div>
  );
}
