import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROVINCES, getIndex, getParks, type ProvinceSlug } from "@/lib/data";
import { CampgroundCard } from "@/components/CampgroundCard";

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(PROVINCES).map((province) => ({ province }));
}

export async function generateMetadata({ params }: PageProps<"/regions/[province]">): Promise<Metadata> {
  const { province } = await params;
  const p = PROVINCES[province as ProvinceSlug];
  if (!p) return {};
  return {
    title: `Backcountry campgrounds in ${p.name}`,
    description: `Designated backcountry campgrounds in ${p.name}'s national and provincial parks — facilities, tent pads, food storage, photos and booking links.`,
    alternates: { canonical: `/regions/${province}/` },
  };
}

export default async function RegionPage({ params }: PageProps<"/regions/[province]">) {
  const { province } = await params;
  const p = PROVINCES[province as ProvinceSlug];
  if (!p) notFound();
  const parks = getParks().filter((x) => x.province === p.code).sort((a, b) => b.campgroundCount - a.campgroundCount);
  const entries = getIndex().filter((e) => e.pv === p.code);
  const featured = [...entries].sort((a, b) => b.ph - a.ph || b.c - a.c).slice(0, 6);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900 sm:text-4xl">Backcountry campgrounds in {p.name}</h1>
      <p className="mt-2 text-stone-700">{entries.length} designated campgrounds across {parks.length} parks and protected areas.</p>
      <h2 className="mt-10 text-2xl text-forest-900">Best documented</h2>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{featured.map((e) => <li key={e.s}><CampgroundCard e={e} /></li>)}</ul>
      <h2 className="mt-12 text-2xl text-forest-900">By park</h2>
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {parks.map((x) => (
          <li key={x.slug} className="border-b border-stone-200">
            <Link href={`/parks/${x.slug}/`} className="flex justify-between py-2 hover:text-forest-800"><span>{x.name}</span><span className="text-xs text-stone-500">{x.campgroundCount}</span></Link>
          </li>
        ))}
      </ul>
      <Link href={`/campgrounds/?province=${p.code}`} className="mt-8 inline-block text-sm font-medium text-forest-800 underline">Search and filter all {p.name} campgrounds →</Link>
    </div>
  );
}
