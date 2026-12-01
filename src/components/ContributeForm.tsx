"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { IS_STATIC, api } from "@/lib/env";
import { StaticNotice } from "./StaticNotice";
import { Icon } from "./Icon";

const CATS = [
  ["general", "Whole campground"],
  ["tent-pads", "Tent pads / sites"],
  ["food-storage", "Food lockers / bear poles"],
  ["cooking-area", "Cooking / eating area"],
  ["toilet", "Toilet"],
  ["water", "Water source"],
  ["fire", "Fire pit / grill"],
  ["layout", "Signs / map / layout"],
  ["shelter", "Shelter or hut"],
] as const;

const FACILITIES = [
  ["tentPads", "Built tent pads"],
  ["bearStorage", "Food lockers, bear poles or cables"],
  ["cookingArea", "Communal cooking/eating area"],
  ["picnicTables", "Picnic tables"],
  ["firePits", "Fire pits or rings"],
  ["toilets", "Toilet / privy"],
  ["water", "Water source nearby"],
] as const;

type Kind = "photos" | "facilities" | "correction" | "new-campground";

export function ContributeForm({ options }: { options: { s: string; n: string; p: string }[] }) {
  const sp = useSearchParams();
  const initial = sp.get("campground") || "";
  const initialKind = (sp.get("type") as Kind) || "photos";
  const [campground, setCampground] = useState(initial);
  const [query, setQuery] = useState(() => options.find((o) => o.s === initial)?.n || "");
  const [kind, setKind] = useState<Kind>(initialKind);
  const [files, setFiles] = useState<{ file: File; url: string; category: string; caption: string }[]>([]);
  const [facilities, setFacilities] = useState<Record<string, "yes" | "no" | "unsure">>({});
  const [state, setState] = useState<{ kind: "idle" | "sending" | "done" | "error"; msg?: string }>({ kind: "idle" });

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || options.find((o) => o.s === campground && o.n === query)) return [];
    return options.filter((o) => o.n.toLowerCase().includes(q) || o.p.toLowerCase().includes(q)).slice(0, 8);
  }, [query, options, campground]);
  const selected = options.find((o) => o.s === campground);

  if (IS_STATIC) return <div className="mt-8"><StaticNotice what="Photo uploads and corrections" /></div>;

  if (state.kind === "done")
    return (
      <div className="mt-8 border border-forest-600/30 bg-forest-100 p-6 text-forest-900">
        <p className="font-display text-xl">Thank you!</p>
        <p className="mt-2 text-sm">
          A moderator will check your submission, usually within a few days. Approved photos are credited to the name you gave and stay linked to your contribution.
        </p>
        <div className="mt-4 flex gap-4 text-sm">
          {selected ? <Link href={`/campgrounds/${selected.s}/`} className="underline">Back to {selected.n}</Link> : null}
          <button type="button" className="underline" onClick={() => { setFiles([]); setFacilities({}); setState({ kind: "idle" }); }}>Share another</button>
        </div>
      </div>
    );

  return (
    <form
      className="mt-8 space-y-8"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        if (kind !== "new-campground" && !selected) return setState({ kind: "error", msg: "Choose a campground from the list." });
        const out = new FormData();
        out.set("campground", kind === "new-campground" ? "new" : campground);
        out.set("kind", kind);
        out.set("visitMonth", String(fd.get("visitMonth") || ""));
        const fac = Object.fromEntries(Object.entries(facilities).filter(([, v]) => v !== "unsure"));
        if (Object.keys(fac).length) out.set("facilities", JSON.stringify(fac));
        const msg = String(fd.get("message") || "").trim();
        if (msg) out.set("message", msg);
        out.set("name", String(fd.get("name") || ""));
        out.set("email", String(fd.get("email") || ""));
        out.set("consent", fd.get("consent") ? "true" : "false");
        out.set("website", String(fd.get("website") || ""));
        files.forEach((f) => {
          out.append("photos", f.file);
          out.append("categories", f.category);
          out.append("captions", f.caption);
        });
        setState({ kind: "sending" });
        try {
          const r = await fetch(api("/contributions"), { method: "POST", body: out });
          const j = await r.json().catch(() => ({}));
          if (r.ok) setState({ kind: "done" });
          else setState({ kind: "error", msg: j.issues?.map((i: any) => `${i.path}: ${i.message}`).join(" ") || j.error || "Something went wrong." });
        } catch {
          setState({ kind: "error", msg: "Network error — please try again." });
        }
      }}
    >
      <fieldset>
        <legend className="text-sm font-medium uppercase tracking-wide text-stone-500">1 · What are you sharing?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {([["photos", "Photos & facilities"], ["correction", "A correction"], ["new-campground", "A missing campground"]] as [Kind, string][]).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={kind === k || (k === "photos" && kind === "facilities")} onClick={() => setKind(k)}
              className={`rounded-sm border px-3 py-1.5 text-sm ${kind === k || (k === "photos" && kind === "facilities") ? "border-forest-700 bg-forest-700 text-white" : "border-stone-300 bg-white"}`}>
              {l}
            </button>
          ))}
        </div>
      </fieldset>

      {kind !== "new-campground" ? (
        <div className="relative">
          <label className="text-sm font-medium uppercase tracking-wide text-stone-500" htmlFor="cg">2 · Which campground did you visit?</label>
          <input id="cg" value={query} onChange={(e) => { setQuery(e.target.value); setCampground(""); }} autoComplete="off" placeholder="Start typing, e.g. Egypt Lake"
            className="mt-2 block w-full border border-stone-300 bg-white px-3 py-2.5 text-base" />
          {matches.length ? (
            <ul className="absolute z-10 mt-1 w-full border border-stone-300 bg-white shadow-lg">
              {matches.map((m) => (
                <li key={m.s}>
                  <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-cream-100" onClick={() => { setCampground(m.s); setQuery(m.n); }}>
                    {m.n} <span className="text-stone-500">· {m.p}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {selected ? <p className="mt-1 text-xs text-forest-700">✓ {selected.n}, {selected.p}</p> : null}
        </div>
      ) : null}

      <label className="block">
        <span className="text-sm font-medium uppercase tracking-wide text-stone-500">{kind === "new-campground" ? "2" : "3"} · When did you visit?</span>
        <input type="month" name="visitMonth" required={kind !== "new-campground"} max={new Date().toISOString().slice(0, 7)} className="mt-2 block border border-stone-300 bg-white px-3 py-2" />
      </label>

      {kind === "photos" || kind === "facilities" ? (
        <>
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-stone-500">4 · Photos</p>
            <label className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-stone-400 bg-white px-4 py-8 text-center hover:border-forest-600">
              <Icon name="camera" className="h-8 w-8 text-forest-700" />
              <span className="font-medium text-forest-900">Add photos</span>
              <span className="text-xs text-stone-500">JPEG, PNG, HEIC or WebP · up to 6 · location data is removed automatically</span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
                const list = Array.from(e.target.files || []).slice(0, 6 - files.length);
                setFiles((f) => [...f, ...list.map((file) => ({ file, url: URL.createObjectURL(file), category: "general", caption: "" }))]);
                e.target.value = "";
              }} />
            </label>
            {files.length ? (
              <ul className="mt-4 space-y-3">
                {files.map((f, i) => (
                  <li key={f.url} className="flex gap-3 border border-stone-300 bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.url} alt="" className="h-20 w-24 flex-none object-cover" />
                    <div className="flex-1 space-y-1.5 text-sm">
                      <select aria-label="What does this photo show?" value={f.category} onChange={(e) => setFiles((all) => all.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)))} className="w-full border border-stone-300 bg-white px-2 py-1">
                        {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                      <input aria-label="Caption" placeholder="Caption (optional), e.g. Site 4, gravel pad" value={f.caption} maxLength={300} onChange={(e) => setFiles((all) => all.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))} className="w-full border border-stone-300 px-2 py-1" />
                    </div>
                    <button type="button" aria-label="Remove photo" onClick={() => setFiles((all) => all.filter((_, j) => j !== i))} className="self-start p-1 text-stone-500"><Icon name="close" className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <fieldset>
            <legend className="text-sm font-medium uppercase tracking-wide text-stone-500">5 · What facilities can you confirm?</legend>
            <ul className="mt-2 divide-y divide-stone-200 border border-stone-300 bg-white">
              {FACILITIES.map(([k, l]) => (
                <li key={k} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span>{l}</span>
                  <span className="flex gap-1">
                    {(["yes", "no", "unsure"] as const).map((v) => (
                      <button key={v} type="button" aria-pressed={facilities[k] === v} onClick={() => setFacilities((f) => ({ ...f, [k]: v }))}
                        className={`min-w-14 border px-2 py-1 text-xs capitalize ${facilities[k] === v ? "border-forest-700 bg-forest-700 text-white" : "border-stone-300"}`}>
                        {v === "unsure" ? "Not sure" : v}
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </fieldset>
        </>
      ) : null}

      <label className="block">
        <span className="text-sm font-medium uppercase tracking-wide text-stone-500">
          {kind === "correction" ? "What's wrong or out of date?" : kind === "new-campground" ? "Which designated campground is missing? (name, park, official link if you have one)" : "Anything useful another backpacker should know?"}
        </span>
        <textarea name="message" rows={4} maxLength={3000} required={kind !== "photos"} className="mt-2 block w-full border border-stone-300 bg-white px-3 py-2" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium">Name for photo credit (optional)</span>
          <input name="name" maxLength={80} className="mt-1 block w-full border border-stone-300 bg-white px-3 py-2" />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Email (optional, never shown)</span>
          <input name="email" type="email" maxLength={200} className="mt-1 block w-full border border-stone-300 bg-white px-3 py-2" />
        </label>
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      {files.length ? (
        <label className="flex gap-3 border border-stone-300 bg-cream-100 p-3 text-sm">
          <input type="checkbox" name="consent" required className="mt-1" />
          <span>
            I took these photos (or have the photographer's permission). I keep ownership and grant {""}
            the site a non-exclusive licence to display them with credit, as described in the{" "}
            <Link href="/legal/photo-policy/" className="underline" target="_blank">photo contribution policy</Link>. The photos don't show identifiable people without their consent.
          </span>
        </label>
      ) : null}

      {state.kind === "error" ? <p className="text-sm text-rust-600" role="alert">{state.msg}</p> : null}
      <button disabled={state.kind === "sending"} className="w-full rounded-sm bg-forest-800 px-6 py-3 font-medium text-white hover:bg-forest-700 disabled:opacity-60 sm:w-auto">
        {state.kind === "sending" ? "Uploading…" : "Send"}
      </button>
    </form>
  );
}
