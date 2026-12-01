import type { Metadata } from "next";
import { getIndex, getParks } from "@/lib/data";
import { MapExplorer } from "@/components/MapExplorer";

export const metadata: Metadata = {
  title: "Map of backcountry campgrounds",
  description: "Interactive map of designated backcountry campgrounds in Alberta and British Columbia.",
  alternates: { canonical: "/map/" },
};

export default function MapPage() {
  const index = getIndex();
  const mapped = index.filter((e) => e.lat !== null);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl text-forest-900">Map</h1>
      <p className="mt-1 text-sm text-stone-600">
        {mapped.length} of {index.length} campgrounds have a location from an identifiable source. The others are listed in the directory until their position is verified.
      </p>
      <div className="mt-5"><MapExplorer index={mapped} parks={getParks()} /></div>
    </div>
  );
}
