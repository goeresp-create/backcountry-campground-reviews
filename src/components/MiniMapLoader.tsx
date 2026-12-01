"use client";
import dynamic from "next/dynamic";

export const MiniMap = dynamic(() => import("./MiniMap"), {
  ssr: false,
  loading: () => <div className="aspect-[4/3] w-full animate-pulse bg-cream-200" />,
});
