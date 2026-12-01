import Link from "next/link";
import { getCoverage, getIndex, getParks } from "@/lib/data";
import { BRAND } from "@/lib/brand";
import { CampgroundCard } from "@/components/CampgroundCard";
import { HomeSearch } from "@/components/HomeSearch";
import { RecentCommunity } from "@/components/RecentCommunity";
import { Icon } from "@/components/Icon";

export default function Home() {
  const index = getIndex();
  const parks = getParks();
  const cov = getCoverage();
  const withPhotos = index.filter((e) => e.ph > 0).sort((a, b) => b.ph - a.ph || b.c - a.c);
  const documented = index.filter((e) => e.ph === 0).sort((a, b) => b.c - a.c || b.ex - a.ex);
  const featured = [...withPhotos.slice(0, 6), ...documented].slice(0, 6);
  const recentlyDocumented = documented.filter((e) => !featured.includes(e)).slice(0, 8);
  const topParks = [...parks].sort((a, b) => b.campgroundCount - a.campgroundCount).slice(0, 10);
  const searchOptions = index.map((e) => ({ s: e.s, n: e.n, p: e.p, a: e.a, k: e.k }));

  return (
    <>
      <section className="topo-bg text-cream-50">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <p className="text-xs uppercase tracking-[0.2em] text-cream-100/70">{BRAND.tagline} · Alberta & British Columbia</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] sm:text-6xl">{BRAND.headline}</h1>
          <p className="mt-5 max-w-2xl text-lg text-cream-100/90">{BRAND.description}</p>
          <div className="mt-8 max-w-2xl"><HomeSearch options={searchOptions} /></div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/map/" className="inline-flex items-center gap-1.5 underline decoration-cream-100/40 hover:decoration-cream-50"><Icon name="map" className="h-4 w-4" /> Explore the map</Link>
            <Link href="/parks/" className="inline-flex items-center gap-1.5 underline decoration-cream-100/40 hover:decoration-cream-50"><Icon name="mountain" className="h-4 w-4" /> Browse by park</Link>
            <Link href="/campgrounds/?lockers=1" className="inline-flex items-center gap-1.5 underline decoration-cream-100/40 hover:decoration-cream-50"><Icon name="bear" className="h-4 w-4" /> Campgrounds with food lockers</Link>
          </div>
        </div>
      </section>

      <section className="border-b border-stone-300 bg-cream-100">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-4 py-6 text-center sm:grid-cols-4 sm:px-6">
          <div><dt className="text-xs uppercase tracking-wide text-stone-500">Campgrounds</dt><dd className="font-display text-3xl text-forest-900">{cov.total ?? 0}</dd></div>
          <div><dt className="text-xs uppercase tracking-wide text-stone-500">Parks</dt><dd className="font-display text-3xl text-forest-900">{parks.length}</dd></div>
          <div><dt className="text-xs uppercase tracking-wide text-stone-500">With food-storage info</dt><dd className="font-display text-3xl text-forest-900">{cov.withFoodStorage ?? 0}</dd></div>
          {cov.withPhotos ? (
            <div><dt className="text-xs uppercase tracking-wide text-stone-500">With real photos</dt><dd className="font-display text-3xl text-forest-900">{cov.withPhotos}</dd></div>
          ) : (
            <div><dt className="text-xs uppercase tracking-wide text-stone-500">On the map</dt><dd className="font-display text-3xl text-forest-900">{cov.withCoordinates ?? 0}</dd></div>
          )}
        </dl>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-14" aria-labelledby="featured">
          <div className="flex items-baseline justify-between">
            <h2 id="featured" className="text-3xl text-forest-900">Featured campgrounds</h2>
            <Link href="/campgrounds/" className="text-sm text-alpine-600 underline">All campgrounds</Link>
          </div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((e) => <li key={e.s}><CampgroundCard e={e} /></li>)}
          </ul>
        </section>

        <section className="grid gap-10 border-t border-stone-300 py-14 lg:grid-cols-[1fr_1.4fr]" aria-labelledby="areas">
          <div>
            <h2 id="areas" className="text-3xl text-forest-900">Popular backpacking areas</h2>
            <p className="mt-3 text-stone-700">From Rockies classics like the Skyline and Rockwall to coastal routes on Vancouver Island. Every park page lists its designated campgrounds and what's actually there.</p>
          </div>
          <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {topParks.map((p) => (
              <li key={p.slug} className="border-b border-stone-200">
                <Link href={`/parks/${p.slug}/`} className="flex items-baseline justify-between py-2.5 hover:text-forest-800">
                  <span>{p.name}</span>
                  <span className="text-xs text-stone-500">{p.campgroundCount} · {p.province}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {recentlyDocumented.length ? (
          <section className="border-t border-stone-300 py-14" aria-labelledby="documented">
            <h2 id="documented" className="text-3xl text-forest-900">Well-documented campgrounds</h2>
            <p className="mt-2 text-stone-700">These profiles have the most sourced facility information so far. Photos are still needed.</p>
            <ul className="mt-6 grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {recentlyDocumented.map((e) => (
                <li key={e.s} className="border-b border-stone-200">
                  <Link href={`/campgrounds/${e.s}/`} className="flex items-baseline justify-between py-2 hover:text-forest-800">
                    <span>{e.n}</span><span className="text-xs text-stone-500">{e.p}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <RecentCommunity />

        <section className="my-8 grid gap-8 border border-stone-300 bg-white p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr]" aria-labelledby="share">
          <div>
            <h2 id="share" className="text-3xl text-forest-900">Your campsite photos are the missing piece</h2>
            <p className="mt-3 text-stone-700">
              Government pages rarely show what a campground looks like. {cov.withoutPhotos ?? 0} of our {cov.total ?? 0} campgrounds still have no real photograph,
              and {cov.missingPhotoByCategory?.["food-storage"] ?? 0} have no photo of their food storage. If you've been, a few pictures of the tent pads, lockers and privy help the next person plan.
            </p>
            <Link href="/contribute/" className="mt-5 inline-flex items-center gap-2 rounded-sm bg-forest-800 px-5 py-2.5 font-medium text-cream-50 hover:bg-forest-700">
              <Icon name="camera" className="h-4 w-4" /> Share campsite photos
            </Link>
          </div>
          <ul className="space-y-3 text-sm text-stone-700">
            <li className="flex gap-3"><Icon name="check" className="h-5 w-5 flex-none text-forest-700" /> Under a minute. No account needed.</li>
            <li className="flex gap-3"><Icon name="check" className="h-5 w-5 flex-none text-forest-700" /> Location data is stripped from your photos automatically.</li>
            <li className="flex gap-3"><Icon name="check" className="h-5 w-5 flex-none text-forest-700" /> You keep ownership. We credit you by name.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
