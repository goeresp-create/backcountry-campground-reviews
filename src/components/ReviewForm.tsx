"use client";
import { useState } from "react";
import { api } from "@/lib/env";

const ASPECTS = [
  ["overall", "Overall experience"],
  ["scenery", "Scenery"],
  ["privacy", "Privacy between sites"],
  ["tentPads", "Tent pad quality"],
  ["cooking", "Cooking facilities"],
  ["foodStorage", "Food storage convenience"],
] as const;

export function ReviewForm({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [state, setState] = useState<{ kind: "idle" | "sending" | "done" | "error"; msg?: string }>({ kind: "idle" });
  if (state.kind === "done")
    return <p className="mt-6 border border-forest-600/30 bg-forest-100 p-4 text-sm text-forest-800">Thanks! Your review of {name} will appear once a moderator has checked it — usually within a few days.</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-6 rounded-sm border border-forest-700 px-4 py-2 text-sm font-medium text-forest-800 hover:bg-forest-100">
        Write a short review
      </button>
    );
  return (
    <form
      className="mt-6 space-y-4 border border-stone-300 bg-white p-4 sm:p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (!ratings.overall) return setState({ kind: "error", msg: "Please give an overall rating." });
        setState({ kind: "sending" });
        const r = await fetch(api("/reviews"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ campground: slug, visitMonth: f.get("visitMonth"), body: f.get("body"), name: f.get("name") || undefined, website: f.get("website") || undefined, ...ratings }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok) setState({ kind: "done" });
        else setState({ kind: "error", msg: j.issues?.map((i: any) => i.message).join(" ") || j.error || "Something went wrong" });
      }}
    >
      <p className="font-display text-lg text-forest-900">Your review of {name}</p>
      <label className="block text-sm">
        <span className="font-medium">When did you stay?</span>
        <input required type="month" name="visitMonth" max={new Date().toISOString().slice(0, 7)} className="mt-1 block border border-stone-300 px-2 py-1.5" />
      </label>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-medium">Ratings (1 = poor, 5 = excellent). Skip any you can't judge.</legend>
        {ASPECTS.map(([k, label]) => (
          <div key={k} className="text-sm">
            <span className="block text-stone-700">{label}{k === "overall" ? " *" : ""}</span>
            <div className="mt-1 flex gap-1" role="radiogroup" aria-label={label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={ratings[k] === n} onClick={() => setRatings((r) => ({ ...r, [k]: n }))}
                  className={`h-8 w-8 border text-sm ${ratings[k] && ratings[k] >= n ? "border-forest-700 bg-forest-700 text-white" : "border-stone-300 bg-white"}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      <label className="block text-sm">
        <span className="font-medium">What should the next backpacker know?</span>
        <textarea required name="body" minLength={20} maxLength={4000} rows={5} className="mt-1 block w-full border border-stone-300 px-2 py-1.5" placeholder="Tent pads, privacy, where the water is, food storage, bugs, wind, views…" />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Name to display (optional)</span>
        <input name="name" maxLength={80} className="mt-1 block w-full border border-stone-300 px-2 py-1.5 sm:w-72" />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <p className="text-xs text-stone-500">Reviews are checked by a moderator before they appear. Please don't include other people's personal information.</p>
      {state.kind === "error" ? <p className="text-sm text-rust-600">{state.msg}</p> : null}
      <button disabled={state.kind === "sending"} className="rounded-sm bg-forest-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {state.kind === "sending" ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}
