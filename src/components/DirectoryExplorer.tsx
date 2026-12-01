"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { CampgroundIndexEntry, Park } from "@/lib/types";
import { DEFAULT_FILTERS, FACILITY_FILTERS, applyFilters, type Filters } from "@/lib/filter";
import { CampgroundCard } from "./CampgroundCard";
import { toggleCompare, useCompare } from "@/lib/local";
import { Icon } from "./Icon";

function fromParams(sp: URLSearchParams): Filters {
  const f: Filters = { ...DEFAULT_FILTERS };
  f.q = sp.get("q") || "";
  f.province = (sp.get("province") as Filters["province"]) || "";
  f.park = sp.get("park") || "";
  for (const k of ["wooden", "lockers", "hanging", "shelter", "fires", "water", "toilets", "lakeside", "paddle", "photos", "reports"] as const) f[k] = sp.get(k) === "1";
  f.includeReported = sp.get("confirmed") !== "1";
  f.maxDistance = sp.get("maxkm") ? Number(sp.get("maxkm")) : null;
  f.maxElevation = sp.get("maxelev") ? Number(sp.get("maxelev")) : null;
  f.reservation = (sp.get("booking") as Filters["reservation"]) || "";
  return f;
}

function toParams(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.province) p.set("province", f.province);
  if (f.park) p.set("park", f.park);
  for (const k of ["wooden", "lockers", "hanging", "shelter", "fires", "water", "toilets", "lakeside", "paddle", "photos", "reports"] as const) if (f[k]) p.set(k, "1");
  if (!f.includeReported) p.set("confirmed", "1");
  if (f.maxDistance != null) p.set("maxkm", String(f.maxDistance));
  if (f.maxElevation != null) p.set("maxelev", String(f.maxElevation));
  if (f.reservation) p.set("booking", f.reservation);
  return p.toString();
}

const PAGE = 48;

export function DirectoryExplorer({ index, parks }: { index: CampgroundIndexEntry[]; parks: Park[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const [f, setF] = useState<Filters>(() => fromParams(new URLSearchParams(sp.toString())));
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<"grid" | "list">("grid");
  const compare = useCompare();
  const { results, unknownCounts } = useMemo(() => applyFilters(index, f), [index, f]);

  const update = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch };
    setF(next);
    setShown(PAGE);
    const qs = toParams(next);
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  };
  const activeFacility = FACILITY_FILTERS.filter((x) => f[x.key]);
  const unknownTotal = activeFacility.reduce((n, a) => Math.max(n, unknownCounts[a.key] || 0), 0);
  const visibleParks = parks.filter((p) => !f.province || p.province === f.province);

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside className="space-y-6 text-sm" aria-label="Filters">
        <div>
          <label htmlFor="q" className="sr-only">Search</label>
          <div className="flex items-center gap-2 border border-stone-300 bg-white px-3 py-2">
            <Icon name="search" className="h-4 w-4 text-stone-500" />
            <input id="q" value={f.q} onChange={(e) => update({ q: e.target.value })} placeholder="Campground, park, trail, area" className="w-full bg-transparent outline-none" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <select aria-label="Province" value={f.province} onChange={(e) => update({ province: e.target.value as Filters["province"], park: "" })} className="border border-stone-300 bg-white px-2 py-1.5">
            <option value="">All provinces</option>
            <option value="AB">Alberta</option>
            <option value="BC">British Columbia</option>
          </select>
          <select aria-label="Park" value={f.park} onChange={(e) => update({ park: e.target.value })} className="border border-stone-300 bg-white px-2 py-1.5">
            <option value="">All parks</option>
            {visibleParks.map((p) => <option key={p.slug} value={p.slug}>{p.name} ({p.campgroundCount})</option>)}
          </select>
        </div>
        <fieldset>
          <legend className="text-xs font-medium uppercase tracking-wide text-stone-500">Facilities</legend>
          <div className="mt-2 space-y-1.5">
            {FACILITY_FILTERS.map((x) => (
              <label key={x.key} className="flex items-center gap-2">
                <input type="checkbox" checked={!!f[x.key]} onChange={(e) => update({ [x.key]: e.target.checked } as Partial<Filters>)} />
                {x.label}
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-start gap-2 border-t border-stone-200 pt-3 text-xs text-stone-600">
            <input type="checkbox" checked={!f.includeReported} onChange={(e) => update({ includeReported: !e.target.checked })} className="mt-0.5" />
            Only use officially confirmed facility information (ignore single reports)
          </label>
        </fieldset>
        <fieldset>
          <legend className="text-xs font-medium uppercase tracking-wide text-stone-500">Setting & access</legend>
          <div className="mt-2 space-y-1.5">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.lakeside} onChange={(e) => update({ lakeside: e.target.checked })} /> Lakeside or beach</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.paddle} onChange={(e) => update({ paddle: e.target.checked })} /> Paddle access</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.photos} onChange={(e) => update({ photos: e.target.checked })} /> Has real campground photos</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.reports} onChange={(e) => update({ reports: e.target.checked })} /> Has firsthand reports</label>
          </div>
          <label className="mt-3 block">
            <span className="text-xs text-stone-600">Max. one-way distance {f.maxDistance != null ? `(${f.maxDistance} km)` : ""}</span>
            <select value={f.maxDistance ?? ""} onChange={(e) => update({ maxDistance: e.target.value ? Number(e.target.value) : null })} className="mt-1 block w-full border border-stone-300 bg-white px-2 py-1.5">
              <option value="">Any</option>
              {[3, 5, 8, 10, 15, 20, 30].map((d) => <option key={d} value={d}>Up to {d} km</option>)}
            </select>
          </label>
          <label className="mt-2 block">
            <span className="text-xs text-stone-600">Max. elevation</span>
            <select value={f.maxElevation ?? ""} onChange={(e) => update({ maxElevation: e.target.value ? Number(e.target.value) : null })} className="mt-1 block w-full border border-stone-300 bg-white px-2 py-1.5">
              <option value="">Any</option>
              {[1000, 1500, 1800, 2000, 2200].map((d) => <option key={d} value={d}>Below {d.toLocaleString()} m</option>)}
            </select>
          </label>
          <label className="mt-2 block">
            <span className="text-xs text-stone-600">Booking</span>
            <select value={f.reservation} onChange={(e) => update({ reservation: e.target.value as Filters["reservation"] })} className="mt-1 block w-full border border-stone-300 bg-white px-2 py-1.5">
              <option value="">Any</option>
              <option value="reservation-required">Reservation required</option>
              <option value="first-come">First come, first served</option>
              <option value="permit-required">Permit required</option>
              <option value="mixed">Varies</option>
            </select>
          </label>
        </fieldset>
        <button type="button" onClick={() => update({ ...DEFAULT_FILTERS })} className="text-xs text-alpine-600 underline">Reset all filters</button>
      </aside>

      <section aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-300 pb-3">
          <p className="text-sm text-stone-700"><strong className="font-medium">{results.length}</strong> campground{results.length === 1 ? "" : "s"}</p>
          <div className="flex items-center gap-3 text-sm">
            {compare.length > 1 ? <Link href={`/compare/?c=${compare.join(",")}`} className="font-medium text-forest-800 underline">Compare {compare.length} selected →</Link> : null}
            <button type="button" onClick={() => setView(view === "grid" ? "list" : "grid")} className="text-stone-600 underline">{view === "grid" ? "List view" : "Grid view"}</button>
          </div>
        </div>
        {activeFacility.length && unknownTotal ? (
          <p className="mt-3 border-l-2 border-ochre-500 bg-ochre-100 px-3 py-2 text-xs text-stone-700">
            Showing only campgrounds where the facilities you chose are {f.includeReported ? "confirmed or reported" : "officially confirmed"}. {unknownTotal} more campground{unknownTotal === 1 ? "" : "s"} might qualify, but we don't know yet.
          </p>
        ) : null}
        {results.length === 0 ? (
          <p className="mt-8 text-stone-600">No campgrounds match. Try removing a filter.</p>
        ) : view === "grid" ? (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.slice(0, shown).map((e) => (
              <li key={e.s} className="relative">
                <CampgroundCard e={e} />
                <label className="absolute right-2 top-2 flex items-center gap-1 rounded-sm bg-white/90 px-2 py-1 text-xs shadow-sm">
                  <input type="checkbox" checked={compare.includes(e.s)} onChange={() => toggleCompare(e.s)} /> Compare
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead><tr className="border-b border-stone-300 text-left text-xs uppercase tracking-wide text-stone-500"><th className="py-2">Campground</th><th className="hidden py-2 sm:table-cell">Park</th><th className="py-2">Sites</th><th className="py-2">Distance</th><th className="py-2"><span className="sr-only">Compare</span></th></tr></thead>
            <tbody>
              {results.slice(0, shown).map((e) => (
                <tr key={e.s} className="border-b border-stone-200">
                  <td className="py-2"><Link href={`/campgrounds/${e.s}/`} className="text-forest-900 hover:underline">{e.n}</Link></td>
                  <td className="hidden py-2 text-stone-600 sm:table-cell">{e.p}</td>
                  <td className="py-2">{e.sc ?? "—"}</td>
                  <td className="py-2">{e.d != null ? `${e.d} km` : "—"}</td>
                  <td className="py-2 text-right"><input type="checkbox" aria-label={`Compare ${e.n}`} checked={compare.includes(e.s)} onChange={() => toggleCompare(e.s)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {results.length > shown ? (
          <button type="button" onClick={() => setShown(shown + PAGE)} className="mt-6 rounded-sm border border-stone-300 bg-white px-4 py-2 text-sm hover:border-forest-600">
            Show more ({results.length - shown} remaining)
          </button>
        ) : null}
      </section>
    </div>
  );
}
