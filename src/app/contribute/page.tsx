import type { Metadata } from "next";
import { Suspense } from "react";
import { getIndex } from "@/lib/data";
import { ContributeForm } from "@/components/ContributeForm";

export const metadata: Metadata = {
  title: "Share campsite photos & confirm facilities",
  description: "Help other backpackers: upload photos of tent pads, food lockers and privies, confirm facilities, or correct outdated information. Takes under a minute.",
  alternates: { canonical: "/contribute/" },
};

export default function ContributePage() {
  const options = getIndex().map((e) => ({ s: e.s, n: e.n, p: e.p }));
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900 sm:text-4xl">Share what you saw</h1>
      <p className="mt-3 text-stone-700">
        One photo of the tent pads or the food lockers is worth more than a page of description. Answer what you can and skip the rest. It takes under a minute, and you don't need an account.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse bg-cream-200" />}>
        <ContributeForm options={options} />
      </Suspense>
    </div>
  );
}
