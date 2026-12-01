import Link from "next/link";
import type { CampgroundIndexEntry } from "@/lib/types";
import { ACCESS_LABEL, humanize } from "@/lib/format";
import { Icon } from "./Icon";

export function MiniFacts({ e }: { e: CampgroundIndexEntry }) {
  const items: { icon: string; label: string }[] = [];
  if (e.sc != null) items.push({ icon: "tent", label: `${e.sc} sites` });
  if (e.d != null) items.push({ icon: "route", label: `${e.d} km` });
  const bs = e.f.bearStorage;
  if (bs && bs.s !== "not_available") items.push({ icon: "bear", label: humanize(bs.v) || "Food storage" });
  const tp = e.f.tentPads;
  if (tp && tp.v) items.push({ icon: "pad", label: humanize(tp.v) });
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600">
      {items.slice(0, 4).map((i) => (
        <li key={i.icon} className="flex items-center gap-1">
          <Icon name={i.icon} className="h-3.5 w-3.5" />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export function CampgroundCard({ e }: { e: CampgroundIndexEntry }) {
  return (
    <Link href={`/campgrounds/${e.s}/`} className="group block border border-stone-300 bg-white transition hover:border-forest-600">
      <div className="relative aspect-[3/2] overflow-hidden bg-cream-200">
        {e.th ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.th} alt={`${e.n}`} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-stone-500">
            <Icon name="camera" className="h-6 w-6" />
            <span className="text-xs">No campground photo yet</span>
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="text-xs uppercase tracking-wide text-stone-500">
          {e.p} · {e.pv}
        </p>
        <h3 className="mt-0.5 font-display text-lg leading-snug text-forest-900 group-hover:underline">{e.n}</h3>
        {e.cl ? <p className="mt-1 inline-block bg-rust-100 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-rust-600">Reported closed</p> : null}
        <p className="mt-0.5 text-xs text-stone-500">{e.m.map((m) => ACCESS_LABEL[m]).join(" · ") || "Access type unknown"}</p>
        <div className="mt-2">
          <MiniFacts e={e} />
        </div>
      </div>
    </Link>
  );
}
