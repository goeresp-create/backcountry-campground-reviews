"use client";
import { useEffect, useState } from "react";
import { IS_STATIC, api, visitorId } from "@/lib/env";
import { FACT_LABEL, formatVisitDate } from "@/lib/format";
import type { FactKey } from "@/lib/types";
import { StaticNotice } from "./StaticNotice";
import { ReviewForm } from "./ReviewForm";
import { ReportLink } from "./ReportLink";

interface Review {
  id: string; visit_month: string; scenery: number | null; privacy: number | null; tent_pads: number | null;
  cooking: number | null; food_storage: number | null; overall: number; body: string; author_name: string | null; helpful_count: number;
}
interface CPhoto { id: string; category: string; caption: string | null; visit_month: string | null; contributor_name: string | null }
interface Data { reviews: Review[]; photos: CPhoto[]; facilityVotes: Record<string, { yes: number; no: number; latest?: string }> }

const MIN_FOR_AGGREGATE = 3;
const ASPECTS: [keyof Review, string][] = [["scenery", "Scenery"], ["privacy", "Privacy"], ["tent_pads", "Tent pads"], ["cooking", "Cooking facilities"], ["food_storage", "Food storage convenience"], ["overall", "Overall"]];

function Dots({ n }: { n: number }) {
  return (
    <span aria-label={`${n} out of 5`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-2 w-2 rounded-full ${i <= n ? "bg-forest-700" : "bg-stone-300"}`} />)}
    </span>
  );
}

export function CommunitySection({ slug, name }: { slug: string; name: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState(false);
  const [voted, setVoted] = useState<Record<string, string>>({});
  useEffect(() => {
    if (IS_STATIC) return;
    fetch(api(`/campgrounds/${slug}/community`)).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setErr(true));
  }, [slug]);

  async function vote(id: string) {
    const r = await fetch(api(`/reviews/${id}/vote`), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor: visitorId() }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      setData((d) => d && { ...d, reviews: d.reviews.map((x) => (x.id === id ? { ...x, helpful_count: j.helpful } : x)) });
      setVoted((v) => ({ ...v, [id]: "Thanks!" }));
    } else setVoted((v) => ({ ...v, [id]: j.duplicate ? "Already marked helpful" : j.error || "Couldn't record vote" }));
  }

  return (
    <div className="mt-10">
      <h3 className="text-xl text-forest-900">Reviews from the community</h3>
      {IS_STATIC ? (
        <div className="mt-3"><StaticNotice what="Reviews and photo uploads" /></div>
      ) : err ? (
        <p className="mt-2 text-sm text-stone-500">Community content couldn't be loaded right now.</p>
      ) : !data ? (
        <p className="mt-2 text-sm text-stone-500">Loading…</p>
      ) : (
        <>
          {data.photos.length ? (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {data.photos.map((p) => (
                <li key={p.id} className="text-xs text-stone-600">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={api(`/photos/${p.id}`)} alt={p.caption || `${name} — ${p.category}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <p className="mt-1">{p.caption || p.category} · {p.contributor_name || "Community member"}{p.visit_month ? `, ${formatVisitDate(p.visit_month)}` : ""}</p>
                  <ReportLink targetType="photo" targetId={p.id} />
                </li>
              ))}
            </ul>
          ) : null}
          {Object.keys(data.facilityVotes).length ? (
            <div className="mt-4 text-sm">
              <p className="font-medium text-stone-800">Facilities confirmed by visitors</p>
              <ul className="mt-1 text-stone-700">
                {Object.entries(data.facilityVotes).map(([k, v]) => (
                  <li key={k}>{FACT_LABEL[k as FactKey] ?? k}: {v.yes} yes, {v.no} no{v.latest ? ` (latest visit ${formatVisitDate(v.latest)})` : ""}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {data.reviews.length >= MIN_FOR_AGGREGATE ? (
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              {ASPECTS.map(([k, label]) => {
                const vals = data.reviews.map((r) => r[k] as number | null).filter((x): x is number => x != null);
                if (vals.length < MIN_FOR_AGGREGATE) return null;
                const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
                return (<div key={k}><dt className="text-stone-500">{label}</dt><dd><Dots n={Math.round(avg)} /> <span className="text-xs text-stone-500">({vals.length})</span></dd></div>);
              })}
            </dl>
          ) : null}
          {data.reviews.length ? (
            <ul className="mt-5 space-y-5">
              {data.reviews.map((r) => (
                <li key={r.id} className="border-t border-stone-200 pt-4">
                  <p className="text-xs text-stone-500">{r.author_name || "Community member"} · visited {formatVisitDate(r.visit_month)}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                    {ASPECTS.map(([k, label]) => (r[k] != null ? <span key={k}>{label} <Dots n={r[k] as number} /></span> : null))}
                  </div>
                  <p className="mt-2 whitespace-pre-line text-stone-800">{r.body}</p>
                  <div className="mt-2 flex items-center gap-4 text-xs">
                    <button type="button" onClick={() => vote(r.id)} disabled={!!voted[r.id]} className="rounded-sm border border-stone-300 px-2 py-1 hover:border-forest-600 disabled:opacity-60">
                      Helpful{r.helpful_count ? ` · ${r.helpful_count}` : ""}
                    </button>
                    {voted[r.id] ? <span className="text-stone-500">{voted[r.id]}</span> : null}
                    <ReportLink targetType="review" targetId={r.id} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-stone-600">No reviews yet. Be the first to describe what it's really like.</p>
          )}
          <ReviewForm slug={slug} name={name} />
        </>
      )}
    </div>
  );
}
