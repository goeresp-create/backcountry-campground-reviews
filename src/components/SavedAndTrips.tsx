"use client";
import Link from "next/link";
import { useState } from "react";
import { saveTrips, toggleSaved, useSaved, useTrips, type Trip, type TripStop } from "@/lib/local";
import { RESERVATION_LABEL } from "@/lib/format";
import type { ReservationType } from "@/lib/types";

type Lite = { s: string; n: string; p: string; rt: ReservationType };
const STATUS: Record<NonNullable<TripStop["reservation"]>, string> = { "not-booked": "Not booked yet", booked: "Booked", waitlist: "Waitlisted", "not-required": "No booking needed" };

export function SavedAndTrips({ index }: { index: Lite[] }) {
  const saved = useSaved();
  const trips = useTrips();
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = trips.find((t) => t.id === activeId) ?? trips[0];
  const byslug = (s: string) => index.find((x) => x.s === s);

  const update = (t: Trip) => saveTrips(trips.map((x) => (x.id === t.id ? t : x)));
  const newTrip = () => {
    const t: Trip = { id: crypto.randomUUID(), name: `Trip ${trips.length + 1}`, stops: saved.map((s) => ({ slug: s.slug, name: s.name, reservation: "not-booked" })), createdAt: new Date().toISOString() };
    saveTrips([...trips, t]);
    setActiveId(t.id);
  };
  const move = (t: Trip, i: number, d: -1 | 1) => {
    const stops = [...t.stops];
    const j = i + d;
    if (j < 0 || j >= stops.length) return;
    [stops[i], stops[j]] = [stops[j], stops[i]];
    update({ ...t, stops });
  };

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[18rem_1fr]">
      <section className="no-print">
        <h2 className="text-xl text-forest-900">Saved ({saved.length})</h2>
        {saved.length ? (
          <ul className="mt-3 divide-y divide-stone-200 text-sm">
            {saved.map((s) => (
              <li key={s.slug} className="flex items-start justify-between gap-2 py-2">
                <Link href={`/campgrounds/${s.slug}/`} className="hover:underline">{s.name}<span className="block text-xs text-stone-500">{byslug(s.slug)?.p}</span></Link>
                <div className="flex flex-col items-end gap-1 text-xs">
                  {active ? <button type="button" className="text-alpine-600 underline" onClick={() => !active.stops.some((x) => x.slug === s.slug) && update({ ...active, stops: [...active.stops, { slug: s.slug, name: s.name, reservation: "not-booked" }] })}>Add to trip</button> : null}
                  <button type="button" className="text-stone-500 underline" onClick={() => toggleSaved(s.slug, s.name)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-stone-600">Use “Save” on any campground page.</p>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-center gap-3 no-print">
          <h2 className="text-xl text-forest-900">Trip plans</h2>
          {trips.map((t) => (
            <button key={t.id} type="button" onClick={() => setActiveId(t.id)} className={`rounded-sm border px-2 py-1 text-xs ${active?.id === t.id ? "border-forest-700 bg-forest-700 text-white" : "border-stone-300"}`}>{t.name}</button>
          ))}
          <button type="button" onClick={newTrip} className="rounded-sm border border-dashed border-stone-400 px-2 py-1 text-xs">+ New trip{saved.length ? " from saved" : ""}</button>
        </div>
        {active ? (
          <div className="mt-5">
            <input aria-label="Trip name" value={active.name} onChange={(e) => update({ ...active, name: e.target.value })} className="w-full border-b border-stone-300 bg-transparent font-display text-2xl text-forest-900 outline-none" />
            {active.stops.length === 0 ? <p className="mt-4 text-sm text-stone-600">Add saved campgrounds to this trip.</p> : null}
            <ol className="mt-4 space-y-3">
              {active.stops.map((st, i) => {
                const info = byslug(st.slug);
                return (
                  <li key={st.slug} className="border border-stone-300 bg-white p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-stone-500">Night {i + 1}</p>
                        <Link href={`/campgrounds/${st.slug}/`} className="font-medium text-forest-900 hover:underline">{st.name}</Link>
                        <p className="text-xs text-stone-500">{info?.p}{info ? ` · ${RESERVATION_LABEL[info.rt]}` : ""}</p>
                      </div>
                      <div className="flex gap-1 text-xs no-print">
                        <button type="button" aria-label="Move up" onClick={() => move(active, i, -1)} className="border border-stone-300 px-2">↑</button>
                        <button type="button" aria-label="Move down" onClick={() => move(active, i, 1)} className="border border-stone-300 px-2">↓</button>
                        <button type="button" aria-label="Remove from trip" onClick={() => update({ ...active, stops: active.stops.filter((_, j) => j !== i) })} className="border border-stone-300 px-2">✕</button>
                      </div>
                    </div>
                    <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                      <label className="block"><span className="text-xs text-stone-500">Date</span>
                        <input type="date" value={st.date || ""} onChange={(e) => update({ ...active, stops: active.stops.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })} className="block w-full border border-stone-300 px-2 py-1" />
                      </label>
                      <label className="block"><span className="text-xs text-stone-500">Reservation</span>
                        <select value={st.reservation || "not-booked"} onChange={(e) => update({ ...active, stops: active.stops.map((x, j) => (j === i ? { ...x, reservation: e.target.value as TripStop["reservation"] } : x)) })} className="block w-full border border-stone-300 bg-white px-2 py-1">
                          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </label>
                      <label className="block sm:col-span-2"><span className="text-xs text-stone-500">Notes</span>
                        <textarea rows={2} value={st.notes || ""} onChange={(e) => update({ ...active, stops: active.stops.map((x, j) => (j === i ? { ...x, notes: e.target.value } : x)) })} className="block w-full border border-stone-300 px-2 py-1" />
                      </label>
                    </div>
                  </li>
                );
              })}
            </ol>
            <label className="mt-4 block text-sm"><span className="text-xs text-stone-500">Trip notes</span>
              <textarea rows={3} value={active.notes || ""} onChange={(e) => update({ ...active, notes: e.target.value })} className="block w-full border border-stone-300 px-2 py-1" />
            </label>
            <p className="mt-3 text-xs text-stone-500">We don't calculate distances between campgrounds. Use the official trail information for daily distances.</p>
            <div className="mt-4 flex gap-3 no-print">
              <button type="button" onClick={() => window.print()} className="rounded-sm bg-forest-800 px-4 py-2 text-sm text-white">Print itinerary</button>
              <button type="button" onClick={() => { if (confirm(`Delete “${active.name}”?`)) { saveTrips(trips.filter((t) => t.id !== active.id)); setActiveId(null); } }} className="text-sm text-stone-500 underline">Delete trip</button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-stone-600">Create a trip to arrange campgrounds in order, add dates and track bookings.</p>
        )}
      </section>
    </div>
  );
}
