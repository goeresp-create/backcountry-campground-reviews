"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { IS_STATIC, api } from "@/lib/env";
import { FACT_LABEL, PHOTO_CATEGORY_LABEL } from "@/lib/format";
import type { FactKey, PhotoCategory } from "@/lib/types";

type Row = { slug: string; name: string; park: string; province: string; c: number; coords: boolean; conf: string | null; photos: string[]; unknown: string[]; conflicting: string[] };
const CATS: PhotoCategory[] = ["general", "tent-pads", "food-storage", "cooking-area", "toilet", "water"];

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="border border-stone-300 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 font-display text-3xl text-forest-900">{value}</p>
      {sub ? <p className="text-xs text-stone-500">{sub}</p> : null}
    </div>
  );
}

export function AdminDashboard({ coverage, conflicts, completeness }: { coverage: any; conflicts: any[]; completeness: Row[] }) {
  const [session, setSession] = useState<{ admin: boolean; configured: boolean } | null>(null);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [queue, setQueue] = useState<any>(null);
  const [tab, setTab] = useState<"overview" | "queue" | "data" | "photos" | "conflicts">("overview");

  const loadQueue = useCallback(() => fetch(api("/admin/queue")).then((r) => (r.ok ? r.json() : null)).then(setQueue), []);
  useEffect(() => {
    if (IS_STATIC) return;
    fetch(api("/admin/session")).then((r) => r.json()).then((s) => { setSession(s); if (s.admin) loadQueue(); });
  }, [loadQueue]);

  if (IS_STATIC) return <p className="text-stone-600">The admin dashboard needs the server deployment (see DEPLOYMENT.md). It is not available on this static preview.</p>;
  if (!session) return <p>Loading…</p>;
  if (!session.admin)
    return (
      <form className="mx-auto mt-10 max-w-sm space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr("");
        const r = await fetch(api("/admin/login"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
        const j = await r.json();
        if (r.ok) { setSession({ admin: true, configured: true }); loadQueue(); } else setErr(j.error);
      }}>
        <h1 className="text-2xl text-forest-900">Admin sign-in</h1>
        {!session.configured ? <p className="text-sm text-rust-600">ADMIN_PASSWORD isn't set on this server, so admin is disabled.</p> : null}
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Password" autoComplete="current-password" className="w-full border border-stone-300 px-3 py-2" />
        {err ? <p className="text-sm text-rust-600">{err}</p> : null}
        <button className="rounded-sm bg-forest-800 px-4 py-2 text-white">Sign in</button>
      </form>
    );

  const moderate = async (type: string, id: string, action: string) => {
    await fetch(api("/admin/moderate"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, id, action }) });
    loadQueue();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-stone-300 pb-3">
        <h1 className="mr-4 text-2xl text-forest-900">Admin</h1>
        {(["overview", "queue", "data", "photos", "conflicts"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-2 py-1 text-sm capitalize ${tab === t ? "border-b-2 border-forest-700 font-medium" : "text-stone-600"}`}>
            {t === "queue" ? `Moderation (${(queue?.counts.contributionsPending ?? 0) + (queue?.counts.reviewsPending ?? 0) + (queue?.counts.reportsOpen ?? 0)})` : t}
          </button>
        ))}
        <a href={api("/admin/export")} className="ml-auto text-sm text-alpine-600 underline">Export database (JSON)</a>
        <button type="button" className="text-sm text-stone-500 underline" onClick={async () => { await fetch(api("/admin/logout"), { method: "POST" }); setSession({ admin: false, configured: true }); }}>Sign out</button>
      </div>

      {tab === "overview" ? <Overview coverage={coverage} queue={queue} /> : null}
      {tab === "queue" ? <Queue queue={queue} moderate={moderate} /> : null}
      {tab === "data" ? <DataTable rows={completeness} /> : null}
      {tab === "photos" ? <PhotoGaps rows={completeness} coverage={coverage} /> : null}
      {tab === "conflicts" ? <Conflicts conflicts={conflicts} /> : null}
    </div>
  );
}

function Overview({ coverage: c, queue }: { coverage: any; queue: any }) {
  return (
    <div className="mt-6 space-y-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Campgrounds" value={c.total} sub={`${c.byProvince.AB} AB · ${c.byProvince.BC} BC`} />
        <Stat label="With coordinates" value={c.withCoordinates} sub={`${c.withHighConfidenceCoordinates} high confidence · ${c.withoutCoordinates} unverified`} />
        <Stat label="With real photos" value={c.withPhotos} sub={`${c.photosTotal} licensed photos`} />
        <Stat label="Deep profiles" value={c.deepProfiles} sub={`≥60% key facts · avg ${Math.round(c.avgCompleteness * 100)}%`} />
        <Stat label="Food storage known" value={c.withFoodStorage} />
        <Stat label="Tent pads known" value={c.withTentPads} />
        <Stat label="Booking links" value={c.withBookingLink} />
        <Stat label="Conflicts to review" value={c.conflicts} sub={`${c.mergedDuplicates} duplicates merged`} />
        <Stat label="Pending contributions" value={queue?.counts.contributionsPending ?? "–"} />
        <Stat label="Pending reviews" value={queue?.counts.reviewsPending ?? "–"} />
        <Stat label="Open reports" value={queue?.counts.reportsOpen ?? "–"} />
        <Stat label="Indexable pages" value={c.indexable} sub="others are noindex until improved" />
      </div>
      <div>
        <h2 className="text-xl text-forest-900">Missing facility information</h2>
        <table className="mt-3 w-full max-w-2xl text-sm">
          <thead><tr className="text-left text-xs uppercase text-stone-500"><th className="py-1">Field</th><th>Known</th><th>Confirmed</th><th>Unknown</th><th>Conflicting</th></tr></thead>
          <tbody>
            {Object.entries(c.facts as Record<string, any>).map(([k, v]) => (
              <tr key={k} className="border-t border-stone-200"><td className="py-1">{FACT_LABEL[k as FactKey]}</td><td>{v.known}</td><td>{v.confirmed}</td><td>{c.total - v.known}</td><td>{v.conflicting}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h2 className="text-xl text-forest-900">Coverage by park</h2>
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-left text-xs uppercase text-stone-500"><th className="py-1">Park</th><th>Prov.</th><th>Campgrounds</th><th>With photos</th><th>Avg completeness</th></tr></thead>
          <tbody>
            {c.byPark.map((p: any) => (
              <tr key={p.slug} className="border-t border-stone-200"><td className="py-1"><Link href={`/parks/${p.slug}/`} className="underline">{p.park}</Link></td><td>{p.province}</td><td>{p.campgrounds}</td><td>{p.withPhotos}</td>
                <td><span className="inline-block h-2 bg-forest-600" style={{ width: `${p.avgCompleteness * 100}px` }} /> {Math.round(p.avgCompleteness * 100)}%</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {queue?.audit?.length ? (
        <div>
          <h2 className="text-xl text-forest-900">Recent activity</h2>
          <ul className="mt-2 text-xs text-stone-600">{queue.audit.slice(0, 15).map((a: any) => <li key={a.id}>{a.created_at} · {a.actor} · {a.action} · {a.target}</li>)}</ul>
        </div>
      ) : null}
    </div>
  );
}

function Queue({ queue, moderate }: { queue: any; moderate: (t: string, id: string, a: string) => void }) {
  if (!queue) return <p className="mt-6">Loading…</p>;
  return (
    <div className="mt-6 space-y-10">
      <section>
        <h2 className="text-xl text-forest-900">Contributions ({queue.contributions.length})</h2>
        {queue.contributions.length === 0 ? <p className="mt-2 text-sm text-stone-500">Nothing pending.</p> : null}
        <ul className="mt-3 space-y-4">
          {queue.contributions.map((c: any) => (
            <li key={c.id} className="border border-stone-300 bg-white p-4 text-sm">
              <p><strong>{c.kind}</strong> · <Link href={`/campgrounds/${c.campground_slug}/`} className="underline">{c.campground_slug}</Link> · visited {c.visit_month || "?"} · {c.created_at.slice(0, 16)}</p>
              <p className="text-xs text-stone-500">{c.contributor_name || "anonymous"} {c.contributor_email ? `<${c.contributor_email}>` : ""} · licence consent: {c.consent_licence ? "yes" : "no"}</p>
              {c.facilities ? <p className="mt-1">Facilities: {Object.entries(c.facilities).map(([k, v]) => `${FACT_LABEL[k as FactKey] ?? k}: ${v}`).join(", ")}</p> : null}
              {c.message ? <p className="mt-1 whitespace-pre-line">{c.message}</p> : null}
              {c.photos.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {c.photos.map((p: any) => (
                    <li key={p.id} className="w-40 text-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={api(`/photos/${p.id}`)} alt={p.caption || p.category} className="aspect-[4/3] w-full object-cover" />
                      <p>{p.category} {p.caption ? `· ${p.caption}` : ""}</p>
                      <button type="button" className="text-rust-600 underline" onClick={() => moderate("photo", p.id, "reject")}>Reject this photo</button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => moderate("contribution", c.id, "approve")} className="rounded-sm bg-forest-800 px-3 py-1 text-white">Approve</button>
                <button type="button" onClick={() => moderate("contribution", c.id, "reject")} className="rounded-sm border border-stone-300 px-3 py-1">Reject</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-xl text-forest-900">Reviews ({queue.reviews.length})</h2>
        {queue.reviews.length === 0 ? <p className="mt-2 text-sm text-stone-500">Nothing pending.</p> : null}
        <ul className="mt-3 space-y-4">
          {queue.reviews.map((r: any) => (
            <li key={r.id} className="border border-stone-300 bg-white p-4 text-sm">
              <p><Link href={`/campgrounds/${r.campground_slug}/`} className="underline">{r.campground_slug}</Link> · overall {r.overall}/5 · visited {r.visit_month} · {r.author_name || "anonymous"}</p>
              <p className="mt-1 whitespace-pre-line">{r.body}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => moderate("review", r.id, "approve")} className="rounded-sm bg-forest-800 px-3 py-1 text-white">Approve</button>
                <button type="button" onClick={() => moderate("review", r.id, "reject")} className="rounded-sm border border-stone-300 px-3 py-1">Reject</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-xl text-forest-900">Reports & takedown requests ({queue.reports.length})</h2>
        <ul className="mt-3 space-y-3">
          {queue.reports.map((r: any) => (
            <li key={r.id} className="border border-stone-300 bg-white p-4 text-sm">
              <p><strong>{r.reason}</strong> · {r.target_type} {r.target_id} · {r.created_at.slice(0, 16)}</p>
              {r.details ? <p className="mt-1">{r.details}</p> : null}
              <div className="mt-2 flex flex-wrap gap-2">
                {r.target_type === "review" || r.target_type === "photo" ? <button type="button" onClick={() => { moderate(r.target_type, r.target_id, "remove"); moderate("report", r.id, "resolve"); }} className="rounded-sm bg-rust-600 px-3 py-1 text-white">Remove content</button> : null}
                <button type="button" onClick={() => moderate("report", r.id, "resolve")} className="rounded-sm border border-stone-300 px-3 py-1">Mark resolved</button>
                <button type="button" onClick={() => moderate("report", r.id, "dismiss")} className="rounded-sm border border-stone-300 px-3 py-1">Dismiss</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function DataTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"c" | "name">("c");
  const [edit, setEdit] = useState<string | null>(null);
  const list = useMemo(() => rows.filter((r) => !q || (r.name + r.park).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (sort === "c" ? a.c - b.c : a.name.localeCompare(b.name))), [rows, q, sort]);
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" className="border border-stone-300 px-2 py-1 text-sm" />
        <select value={sort} onChange={(e) => setSort(e.target.value as "c" | "name")} className="border border-stone-300 px-2 py-1 text-sm"><option value="c">Least complete first</option><option value="name">Name</option></select>
        <span className="text-xs text-stone-500">Edits are saved to data/manual/admin-overrides.json and go live on the next data build + deploy.</span>
      </div>
      <table className="mt-3 w-full text-xs">
        <thead><tr className="text-left uppercase text-stone-500"><th className="py-1">Campground</th><th>Park</th><th>Complete</th><th>Location</th><th>Photos</th><th>Unknown fields</th><th /></tr></thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.slug} className="border-t border-stone-200 align-top">
              <td className="py-1"><Link href={`/campgrounds/${r.slug}/`} className="underline">{r.name}</Link></td>
              <td>{r.park}</td>
              <td>{Math.round(r.c * 100)}%</td>
              <td>{r.coords ? r.conf : <span className="text-rust-600">missing</span>}</td>
              <td>{r.photos.length}</td>
              <td className="max-w-xs">{r.unknown.length}{r.conflicting.length ? <span className="text-rust-600"> · {r.conflicting.length} conflicting</span> : null}</td>
              <td><button type="button" className="text-alpine-600 underline" onClick={() => setEdit(edit === r.slug ? null : r.slug)}>Edit</button>{edit === r.slug ? <EditForm slug={r.slug} /> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EditForm({ slug }: { slug: string }) {
  const [msg, setMsg] = useState("");
  return (
    <form className="mt-2 w-72 space-y-1 border border-stone-300 bg-cream-100 p-2" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const set: Record<string, unknown> = {};
      if (f.get("lat")) set.lat = Number(f.get("lat"));
      if (f.get("lon")) set.lon = Number(f.get("lon"));
      if (f.get("coordSource")) { set.coordSource = f.get("coordSource"); set.coordConfidence = "high"; }
      if (f.get("reservationUrl")) set.reservationUrl = f.get("reservationUrl");
      const facts: Record<string, unknown> = {};
      if (f.get("fact") && f.get("factStatus")) facts[String(f.get("fact"))] = { status: f.get("factStatus"), value: f.get("factValue") || undefined, source: f.get("factSource") || undefined, note: f.get("factNote") || undefined };
      const r = await fetch(api("/admin/override"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, set, facts }) });
      setMsg(r.ok ? "Saved. Rebuild to publish." : "Error: " + (await r.text()));
    }}>
      <input name="lat" placeholder="Latitude" className="w-full border px-1" />
      <input name="lon" placeholder="Longitude" className="w-full border px-1" />
      <input name="coordSource" placeholder="Coordinate source URL" className="w-full border px-1" />
      <input name="reservationUrl" placeholder="Booking URL" className="w-full border px-1" />
      <select name="fact" className="w-full border px-1"><option value="">Facility…</option>{Object.entries(FACT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <select name="factStatus" className="w-full border px-1"><option value="">Status…</option><option>confirmed</option><option>reported</option><option value="not_available">not available</option><option>unknown</option></select>
      <input name="factValue" placeholder="Value (e.g. food-lockers)" className="w-full border px-1" />
      <input name="factSource" placeholder="Source URL (required for known values)" className="w-full border px-1" />
      <input name="factNote" placeholder="Note" className="w-full border px-1" />
      <button className="bg-forest-800 px-2 py-0.5 text-white">Save</button> <span>{msg}</span>
    </form>
  );
}

function PhotoGaps({ rows, coverage }: { rows: Row[]; coverage: any }) {
  const [copied, setCopied] = useState("");
  const origin = typeof window !== "undefined" ? window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH || "") : "";
  return (
    <div className="mt-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="No campground photo at all" value={coverage.withoutPhotos} />
        {CATS.slice(1).map((c) => <Stat key={c} label={`No ${PHOTO_CATEGORY_LABEL[c].toLowerCase()} photo`} value={coverage.missingPhotoByCategory[c]} />)}
      </div>
      <p className="mt-4 text-xs text-stone-500">Measured from the current dataset. Share a campground's link to ask for specific photos.</p>
      <table className="mt-3 w-full text-xs">
        <thead><tr className="text-left uppercase text-stone-500"><th className="py-1">Campground</th>{CATS.map((c) => <th key={c}>{PHOTO_CATEGORY_LABEL[c]}</th>)}<th>Request link</th></tr></thead>
        <tbody>
          {rows.slice().sort((a, b) => a.photos.length - b.photos.length || b.c - a.c).map((r) => {
            const link = `${origin}/contribute/?campground=${r.slug}`;
            return (
              <tr key={r.slug} className="border-t border-stone-200">
                <td className="py-1">{r.name}<span className="block text-stone-500">{r.park}</span></td>
                {CATS.map((c) => <td key={c}>{r.photos.includes(c) ? "✓" : <span className="text-stone-400">—</span>}</td>)}
                <td><button type="button" className="text-alpine-600 underline" onClick={() => { navigator.clipboard.writeText(link); setCopied(r.slug); }}>{copied === r.slug ? "Copied" : "Copy link"}</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Conflicts({ conflicts }: { conflicts: any[] }) {
  const real = conflicts.filter((c) => c.type !== "merged-duplicate");
  const merged = conflicts.filter((c) => c.type === "merged-duplicate");
  return (
    <div className="mt-6 space-y-6 text-sm">
      <section>
        <h2 className="text-xl text-forest-900">Disagreements & review items ({real.length})</h2>
        <ul className="mt-2 space-y-2">
          {real.map((c, i) => <li key={i} className="border border-stone-300 bg-white p-2 font-mono text-xs">{JSON.stringify(c)}</li>)}
        </ul>
      </section>
      <section>
        <h2 className="text-xl text-forest-900">Merged duplicates ({merged.length})</h2>
        <ul className="mt-2 text-xs">{merged.map((c, i) => <li key={i}>{c.kept} ← {c.merged} ({c.from.join(" / ")})</li>)}</ul>
      </section>
    </div>
  );
}
