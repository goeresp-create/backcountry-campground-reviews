"use client";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import type { CampgroundIndexEntry, Park } from "@/lib/types";
import { MapLoader } from "./MapLoader";

export function MapExplorer({ index, parks }: { index: CampgroundIndexEntry[]; parks: Park[] }) {
  const [province, setProvince] = useState("");
  const [park, setPark] = useState("");
  const [parkType, setParkType] = useState("");
  const [visible, setVisible] = useState<string[]>([]);
  const parkTypeBySlug = useMemo(() => Object.fromEntries(parks.map((p) => [p.slug, p.parkType])), [parks]);
  const entries = useMemo(
    () => index.filter((e) => (!province || e.pv === province) && (!park || e.ps === park) && (!parkType || (parkType === "national" ? parkTypeBySlug[e.ps] === "national" : parkTypeBySlug[e.ps] !== "national"))),
    [index, province, park, parkType, parkTypeBySlug],
  );
  const onVisible = useCallback((s: string[]) => setVisible(s), []);
  const visibleEntries = useMemo(() => entries.filter((e) => visible.includes(e.s)).sort((a, b) => b.c - a.c), [entries, visible]);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          <select aria-label="Province" value={province} onChange={(e) => { setProvince(e.target.value); setPark(""); }} className="border border-stone-300 bg-white px-2 py-1.5">
            <option value="">Alberta & BC</option><option value="AB">Alberta</option><option value="BC">British Columbia</option>
          </select>
          <select aria-label="Park type" value={parkType} onChange={(e) => setParkType(e.target.value)} className="border border-stone-300 bg-white px-2 py-1.5">
            <option value="">National & provincial</option><option value="national">National parks</option><option value="provincial">Provincial parks & areas</option>
          </select>
          <select aria-label="Park" value={park} onChange={(e) => setPark(e.target.value)} className="border border-stone-300 bg-white px-2 py-1.5">
            <option value="">All parks</option>
            {parks.filter((p) => !province || p.province === province).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
        </div>
        <MapLoader entries={entries} onVisible={onVisible} />
      </div>
      <aside aria-label="Campgrounds in view" className="lg:max-h-[75vh] lg:overflow-y-auto">
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500">In this map area · {visibleEntries.length}</p>
        <ul className="mt-2 divide-y divide-stone-200 text-sm">
          {visibleEntries.slice(0, 80).map((e) => (
            <li key={e.s}>
              <Link href={`/campgrounds/${e.s}/`} className="block py-2 hover:text-forest-800">
                <span className="text-stone-900">{e.n}</span>
                <span className="block text-xs text-stone-500">{e.p}{e.sc != null ? ` · ${e.sc} sites` : ""}{e.ph ? " · photos" : ""}</span>
              </Link>
            </li>
          ))}
        </ul>
        {visibleEntries.length > 80 ? <p className="mt-2 text-xs text-stone-500">Zoom in to see the rest.</p> : null}
      </aside>
    </div>
  );
}
