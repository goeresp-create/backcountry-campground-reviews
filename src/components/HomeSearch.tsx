"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { normalizeSearch } from "@/lib/filter";
import { Icon } from "./Icon";

type Opt = { s: string; n: string; p: string; a: string[]; k: string };

export function HomeSearch({ options }: { options: Opt[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(-1);
  const matches = useMemo(() => {
    const t = normalizeSearch(q);
    if (t.length < 2) return [];
    return options
      .filter((o) => normalizeSearch([o.n, ...o.a, o.p, o.k].join(" ")).includes(t))
      .sort((a, b) => Number(normalizeSearch(b.n).startsWith(t)) - Number(normalizeSearch(a.n).startsWith(t)))
      .slice(0, 7);
  }, [q, options]);
  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && matches[active]) router.push(`/campgrounds/${matches[active].s}/`);
        else router.push(`/campgrounds/?q=${encodeURIComponent(q)}`);
      }}
    >
      <label htmlFor="home-q" className="sr-only">Search campgrounds, parks or trails</label>
      <div className="flex items-center bg-cream-50 text-stone-900 shadow-lg">
        <Icon name="search" className="ml-4 h-5 w-5 text-stone-500" />
        <input
          id="home-q"
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(-1); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, matches.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          }}
          placeholder="Campground, park, trail or area — e.g. Egypt Lake, Skyline, Garibaldi"
          autoComplete="off"
          role="combobox"
          aria-expanded={matches.length > 0}
          aria-controls="home-q-list"
          className="w-full bg-transparent px-3 py-4 text-base outline-none sm:text-lg"
        />
        <button className="mr-2 rounded-sm bg-forest-800 px-4 py-2 text-sm font-medium text-cream-50">Search</button>
      </div>
      {matches.length ? (
        <ul id="home-q-list" role="listbox" className="absolute z-20 mt-1 w-full border border-stone-300 bg-white text-stone-900 shadow-xl">
          {matches.map((m, i) => (
            <li key={m.s} role="option" aria-selected={i === active}>
              <button type="button" onClick={() => router.push(`/campgrounds/${m.s}/`)} className={`block w-full px-4 py-2.5 text-left ${i === active ? "bg-cream-100" : "hover:bg-cream-100"}`}>
                <span className="font-medium">{m.n}</span> <span className="text-sm text-stone-500">· {m.p}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
