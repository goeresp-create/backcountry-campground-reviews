"use client";
import dynamic from "next/dynamic";

export const MapLoader = dynamic(() => import("./ExploreMap"), {
  ssr: false,
  loading: () => <div className="h-[60vh] w-full animate-pulse bg-cream-200" />,
});
