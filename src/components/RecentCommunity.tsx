"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IS_STATIC, api } from "@/lib/env";

/** Shows recently approved community content. Renders nothing when there is none — we never invent activity. */
export function RecentCommunity() {
  const [data, setData] = useState<{ reviews: any[] } | null>(null);
  useEffect(() => {
    if (IS_STATIC) return;
    fetch(api("/community/recent")).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => {});
  }, []);
  if (!data || !data.reviews.length) return null;
  return (
    <section className="border-t border-stone-300 py-14">
      <h2 className="text-3xl text-forest-900">Recently from the community</h2>
      <ul className="mt-6 grid gap-6 md:grid-cols-3">
        {data.reviews.map((r) => (
          <li key={r.id} className="border-l-2 border-forest-600/40 pl-4">
            <Link href={`/campgrounds/${r.campground_slug}/`} className="text-sm font-medium text-forest-900 hover:underline">{r.campground_slug.replace(/-/g, " ")}</Link>
            <p className="mt-1 line-clamp-4 text-sm text-stone-700">{r.body}</p>
            <p className="mt-1 text-xs text-stone-500">{r.author_name || "Community member"} · visited {r.visit_month}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
