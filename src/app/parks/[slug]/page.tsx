import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getIndex, getPark, getParks, getCampgrounds, provinceSlug } from "@/lib/data";
import { CampgroundCard } from "@/components/CampgroundCard";
import { MapLoader } from "@/components/MapLoader";
import { hostname } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return getParks().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/parks/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getPark(slug);
  if (!p) return {};
  return {
    title: `${p.name} backcountry campgrounds — facilities, photos & tent pads`,
    description: `All ${p.campgroundCount} designated backcountry campgrounds in ${p.name}: food storage, tent pads, toilets, water, access distances and booking links.`,
    alternates: { canonical: `/parks/${p.slug}/` },
  };
}

export default async function ParkPage({ params }: PageProps<"/parks/[slug]">) {
  const { slug } = await params;
  const p = getPark(slug);
  if (!p) notFound();
  const entries = getIndex().filter((e) => e.ps === slug).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n));
  const cgs = getCampgrounds().filter((c) => c.parkSlug === slug);
  const officialLinks = [...new Map(cgs.flatMap((c) => c.sources.filter((s) => s.type === "official")).map((s) => [s.url, s])).values()].slice(0, 8);
  const lockers = entries.filter((e) => /locker|cache/.test(JSON.stringify(e.f.bearStorage?.v ?? ""))).length;
  const poles = entries.filter((e) => /pole|cable|hang/.test(JSON.stringify(e.f.bearStorage?.v ?? ""))).length;
  const mapped = entries.filter((e) => e.lat !== null);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link href={`/regions/${provinceSlug(p.province)}/`} className="hover:underline">{p.province === "AB" ? "Alberta" : "British Columbia"}</Link> / <Link href="/parks/" className="hover:underline">Parks</Link>
      </nav>
      <h1 className="mt-2 text-3xl text-forest-900 sm:text-4xl">{p.name}</h1>
      <p className="mt-2 max-w-3xl text-stone-700">
        {p.campgroundCount} designated backcountry campground{p.campgroundCount === 1 ? "" : "s"}
        {p.regions.length ? ` across ${p.regions.slice(0, 6).join(", ")}` : ""}.
        {lockers ? ` ${lockers} have food lockers on record` : ""}{poles ? `${lockers ? "," : ""} ${poles} have bear poles or cables` : ""}{lockers || poles ? "." : ""}
        {" "}{p.withPhotos} have licensed campground photos so far.
      </p>
      {mapped.length ? <div className="mt-6"><MapLoader entries={mapped} height="h-80" /></div> : null}
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((e) => <li key={e.s}><CampgroundCard e={e} /></li>)}
      </ul>
      {officialLinks.length ? (
        <section className="mt-12 border-t border-stone-300 pt-6">
          <h2 className="text-xl text-forest-900">Official information</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {officialLinks.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener" className="text-alpine-600 underline">{s.title}</a> <span className="text-xs text-stone-500">{hostname(s.url)}</span></li>)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
