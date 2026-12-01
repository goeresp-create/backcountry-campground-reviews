import type { Metadata } from "next";
import Link from "next/link";
import { getParks } from "@/lib/data";

export const metadata: Metadata = {
  title: "Parks with backcountry campgrounds",
  description: "National and provincial parks in Alberta and British Columbia with designated backcountry campgrounds.",
  alternates: { canonical: "/parks/" },
};

const TYPE: Record<string, string> = { national: "National parks", provincial: "Provincial parks", wildland: "Wildland provincial parks", "provincial-recreation-area": "Provincial recreation areas", "recreation-site": "Recreation sites", other: "Other areas" };

export default function ParksPage() {
  const parks = getParks();
  const provinces = [["AB", "Alberta"], ["BC", "British Columbia"]] as const;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900 sm:text-4xl">Parks</h1>
      <div className="mt-8 grid gap-10 md:grid-cols-2">
        {provinces.map(([code, name]) => (
          <section key={code}>
            <h2 className="border-b border-stone-300 pb-2 text-2xl text-forest-900">{name}</h2>
            {Object.entries(TYPE).map(([t, label]) => {
              const list = parks.filter((p) => p.province === code && p.parkType === t);
              if (!list.length) return null;
              return (
                <div key={t} className="mt-5">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</h3>
                  <ul className="mt-2 divide-y divide-stone-200">
                    {list.map((p) => (
                      <li key={p.slug}>
                        <Link href={`/parks/${p.slug}/`} className="flex items-baseline justify-between py-2 hover:text-forest-800">
                          <span className="text-stone-900">{p.name}</span>
                          <span className="text-xs text-stone-500">{p.campgroundCount} campground{p.campgroundCount === 1 ? "" : "s"}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
