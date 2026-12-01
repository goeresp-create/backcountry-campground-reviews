"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { CampgroundIndexEntry, FactKey } from "@/lib/types";
import { ACCESS_LABEL, FACT_LABEL, RESERVATION_LABEL, humanize } from "@/lib/format";
import { StatusPill } from "./Status";
import { MAX_COMPARE, toggleCompare, useCompare, writeStore, KEYS } from "@/lib/local";

const ROWS: FactKey[] = ["tentPads", "tentPadSize", "bearStorage", "cookingArea", "cookingShelter", "picnicTables", "firePits", "firesNormallyAllowed", "toilets", "water", "shelterHut"];

export function CompareView({ index }: { index: CampgroundIndexEntry[] }) {
  const sp = useSearchParams();
  const stored = useCompare();
  const fromUrl = sp.get("c");
  useEffect(() => {
    if (fromUrl) writeStore(KEYS.compare, fromUrl.split(",").filter(Boolean).slice(0, MAX_COMPARE));
  }, [fromUrl]);
  const slugs = fromUrl ? fromUrl.split(",").slice(0, MAX_COMPARE) : stored;
  const items = slugs.map((s) => index.find((e) => e.s === s)).filter((e): e is CampgroundIndexEntry => !!e);
  const [q, setQ] = useState("");
  const matches = useMemo(() => (q.length > 1 ? index.filter((e) => e.n.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []), [q, index]);

  return (
    <div className="mt-6">
      {items.length < MAX_COMPARE ? (
        <div className="relative max-w-md">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a campground to compare…" aria-label="Add campground" className="w-full border border-stone-300 bg-white px-3 py-2 text-sm" />
          {matches.length ? (
            <ul className="absolute z-10 mt-1 w-full border border-stone-300 bg-white shadow">
              {matches.map((m) => (
                <li key={m.s}><button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-cream-100" onClick={() => { if (!slugs.includes(m.s)) writeStore(KEYS.compare, [...slugs, m.s].slice(-MAX_COMPARE)); setQ(""); if (fromUrl) history.replaceState(null, "", "?c=" + [...slugs, m.s].join(",")); }}>{m.n} <span className="text-stone-500">· {m.p}</span></button></li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {items.length === 0 ? (
        <p className="mt-6 text-stone-600">Choose up to {MAX_COMPARE} campgrounds with the “Compare” button on any campground or in the <Link href="/campgrounds/" className="underline">directory</Link>.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-40" />
                {items.map((e) => (
                  <th key={e.s} className="border-b border-stone-300 p-2 text-left align-bottom font-normal">
                    <Link href={`/campgrounds/${e.s}/`} className="font-display text-lg text-forest-900 hover:underline">{e.n}</Link>
                    <span className="block text-xs text-stone-500">{e.p}</span>
                    <button type="button" className="mt-1 text-xs text-stone-500 underline" onClick={() => { toggleCompare(e.s); if (fromUrl) history.replaceState(null, "", "?c=" + slugs.filter((s) => s !== e.s).join(",")); }}>Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Access", (e: CampgroundIndexEntry) => e.m.map((m) => ACCESS_LABEL[m]).join(", ") || "Unknown"],
                ["Shortest distance", (e: CampgroundIndexEntry) => (e.d != null ? `${e.d} km` : "Unknown")],
                ["Elevation", (e: CampgroundIndexEntry) => (e.e ? `${e.e} m` : "Unknown")],
                ["Campsites", (e: CampgroundIndexEntry) => e.sc ?? "Unknown"],
                ["Booking", (e: CampgroundIndexEntry) => RESERVATION_LABEL[e.rt]],
                ["Campground photos", (e: CampgroundIndexEntry) => e.ph || "None yet"],
              ].map(([label, fn]) => (
                <tr key={label as string} className="border-b border-stone-200">
                  <th scope="row" className="p-2 text-left font-medium text-stone-700">{label as string}</th>
                  {items.map((e) => <td key={e.s} className="p-2">{String((fn as (e: CampgroundIndexEntry) => unknown)(e))}</td>)}
                </tr>
              ))}
              {ROWS.map((k) => (
                <tr key={k} className="border-b border-stone-200">
                  <th scope="row" className="p-2 text-left font-medium text-stone-700">{FACT_LABEL[k]}</th>
                  {items.map((e) => {
                    const f = e.f[k];
                    return (
                      <td key={e.s} className="p-2">
                        {f ? (<span className="flex flex-wrap items-center gap-1.5">{f.v !== undefined ? humanize(f.v) : null}<StatusPill status={f.s} /></span>) : <span className="text-stone-400">Unknown</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-stone-500">Open each campground for sources and notes. Unknown means we have no reliable information, not that the facility is missing.</p>
        </div>
      )}
    </div>
  );
}
