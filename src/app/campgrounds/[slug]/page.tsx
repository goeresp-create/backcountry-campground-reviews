import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCampground, getCampgrounds, nearbyCampgrounds, provinceSlug } from "@/lib/data";
import { BRAND } from "@/lib/brand";
import type { Campground, FactKey, FactStatus, PhotoCategory } from "@/lib/types";
import {
  ACCESS_LABEL,
  FACT_LABEL,
  PHOTO_CATEGORY_LABEL,
  RESERVATION_LABEL,
  factSummary,
  formatVisitDate,
  hostname,
  humanize,
} from "@/lib/format";
import { Icon } from "@/components/Icon";
import { StatusPill, StatusLegend } from "@/components/Status";
import { SaveButton, CompareButton } from "@/components/SaveButton";
import { MiniMap } from "@/components/MiniMapLoader";
import { CommunitySection } from "@/components/CommunitySection";

export const dynamicParams = false;

export function generateStaticParams() {
  return getCampgrounds().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/campgrounds/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCampground(slug);
  if (!c) return {};
  const bits: string[] = [];
  if (c.sites.count) bits.push(`${c.sites.count} sites`);
  const bs = c.facts.bearStorage;
  if (bs.status === "confirmed" || bs.status === "reported") bits.push(`food storage: ${humanize(bs.value).toLowerCase()}`);
  const tp = c.facts.tentPads;
  if (tp.value) bits.push(`${humanize(tp.value).toLowerCase()} tent pads`);
  const description = `${c.name} in ${c.park}, ${c.province === "AB" ? "Alberta" : "British Columbia"}: ${
    bits.length ? bits.join(", ") + ". " : ""
  }Facilities, tent pads, food storage, water, toilets, photos and how to get there — with sources.`;
  const photo = c.photos.find((p) => p.category !== "scenery-near");
  return {
    title: `${c.name} — ${c.park} campground facilities & photos`,
    description,
    alternates: { canonical: `/campgrounds/${c.slug}/` },
    robots: c.indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: `${c.name} · ${c.park}`,
      description,
      images: photo ? [{ url: photo.src }] : undefined,
    },
  };
}

const GLANCE: { key: FactKey | "sites" | "access" | "elevation" | "reservation"; icon: string; label: string }[] = [
  { key: "sites", icon: "tent", label: "Campsites" },
  { key: "tentPads", icon: "pad", label: "Tent pads" },
  { key: "bearStorage", icon: "bear", label: "Food storage" },
  { key: "cookingArea", icon: "pot", label: "Cooking area" },
  { key: "firePits", icon: "flame", label: "Fire facilities" },
  { key: "toilets", icon: "toilet", label: "Toilets" },
  { key: "water", icon: "water", label: "Water" },
  { key: "access", icon: "route", label: "Access distance" },
  { key: "elevation", icon: "mountain", label: "Elevation" },
  { key: "reservation", icon: "calendar", label: "Booking" },
];

function glanceValue(c: Campground, key: (typeof GLANCE)[number]["key"]) {
  if (key === "sites")
    return c.sites.count != null
      ? { text: `${c.sites.count}`, status: c.sites.status }
      : { text: "Unknown", status: "unknown" as const };
  if (key === "access") {
    const d = c.access.routes.filter((r) => r.distanceKm != null).sort((a, b) => a.distanceKm! - b.distanceKm!)[0];
    return d ? { text: `${d.distanceKm} km`, sub: `from ${d.trailhead}`, status: (d.source ? "confirmed" : "reported") as FactStatus } : { text: "Unknown", status: "unknown" as const };
  }
  if (key === "elevation")
    return c.elevationM ? { text: `${c.elevationM.toLocaleString("en-CA")} m`, status: "reported" as const } : { text: "Unknown", status: "unknown" as const };
  if (key === "reservation")
    return { text: RESERVATION_LABEL[c.reservation.type], status: c.reservation.type === "unknown" ? ("unknown" as const) : ("confirmed" as const) };
  if (key === "cookingArea") {
    const f = c.facts.cookingArea.status !== "unknown" ? c.facts.cookingArea : c.facts.cookingShelter.status !== "unknown" ? c.facts.cookingShelter : c.facts.picnicTables;
    const label = f === c.facts.cookingShelter && f.value === true ? "Shelter" : f === c.facts.picnicTables && f.value === true ? "Picnic tables" : factSummary(f);
    return { text: label, status: f.status };
  }
  if (key === "firePits") {
    const f = c.facts.firePits.status !== "unknown" ? c.facts.firePits : c.facts.firesNormallyAllowed;
    const text = f === c.facts.firesNormallyAllowed ? (f.value === true ? "Fires permitted*" : f.value === false ? "No fires" : factSummary(f)) : factSummary(f);
    return { text, status: f.status };
  }
  const f = c.facts[key];
  return { text: factSummary(f), status: f.status };
}

const PHOTO_SLOTS: PhotoCategory[] = ["general", "tent-pads", "food-storage", "cooking-area", "toilet", "water", "fire", "layout"];

export default async function CampgroundPage({ params }: PageProps<"/campgrounds/[slug]">) {
  const { slug } = await params;
  const c = getCampground(slug);
  if (!c) notFound();
  const realPhotos = c.photos.filter((p) => p.category !== "scenery-near");
  const sceneryPhotos = c.photos.filter((p) => p.category === "scenery-near");
  // Hero must represent normal conditions: skip photos of floods/fires/closures and ND-licensed images.
  const hero = realPhotos.find((p) => !p.noDerivatives && p.category !== "shelter" && !/flood|fire damage|burn|wildfire|washout|closure/i.test(p.depicts));
  const missingCats = PHOTO_SLOTS.filter((cat) => !c.photos.some((p) => p.category === cat));
  const nearby = nearbyCampgrounds(c);
  const provinceName = c.province === "AB" ? "Alberta" : "British Columbia";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Campground",
    name: c.name,
    alternateName: c.altNames.length ? c.altNames : undefined,
    url: `${BRAND.siteUrl}/campgrounds/${c.slug}/`,
    geo: c.lat !== null ? { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lon, elevation: c.elevationM ?? undefined } : undefined,
    containedInPlace: { "@type": "Park", name: c.park },
    address: { "@type": "PostalAddress", addressRegion: c.province, addressCountry: "CA" },
    image: hero ? hero.src : undefined,
    publicAccess: true,
    isAccessibleForFree: false,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Top */}
      <section className={`relative ${hero ? "bg-stone-900" : "topo-bg"} text-cream-50`}>
        {hero ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero.src} alt={hero.depicts || c.name} className="absolute inset-0 h-full w-full object-cover opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/30 to-transparent" />
          </>
        ) : null}
        <div className={`relative mx-auto max-w-6xl px-4 sm:px-6 ${hero ? "pt-48 pb-8 sm:pt-72" : "py-12 sm:py-16"}`}>
          <nav aria-label="Breadcrumb" className="text-xs text-cream-100/80">
            <Link href={`/regions/${provinceSlug(c.province)}/`} className="hover:underline">{provinceName}</Link>
            <span className="mx-1.5">/</span>
            <Link href={`/parks/${c.parkSlug}/`} className="hover:underline">{c.park}</Link>
          </nav>
          <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-5xl">{c.name}</h1>
          {c.altNames.length ? <p className="mt-1 text-sm text-cream-100/80">Also known as {c.altNames.join(", ")}</p> : null}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-cream-100/90">
            <span>{c.park} · {provinceName}</span>
            {c.access.modes.length ? <span>{c.access.modes.map((m) => ACCESS_LABEL[m]).join(" · ")}</span> : null}
            {c.officialCode ? <span>Official code {c.officialCode}</span> : null}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {c.reservationUrl ? (
              <a href={c.reservationUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-sm bg-cream-50 px-4 py-2 text-sm font-medium text-forest-900 hover:bg-white">
                Official booking <Icon name="external" className="h-4 w-4" />
              </a>
            ) : null}
            {c.officialUrl ? (
              <a href={c.officialUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-sm border border-cream-100/50 px-4 py-2 text-sm hover:bg-white/10">
                Official park info <Icon name="external" className="h-4 w-4" />
              </a>
            ) : null}
            <SaveButton slug={c.slug} name={c.name} variant="dark" />
            <CompareButton slug={c.slug} variant="dark" />
          </div>
          {hero ? (
            <p className="mt-4 text-[11px] text-cream-100/70">
              Photo: {hero.depicts ? `${hero.depicts} — ` : ""}
              <a href={hero.sourceUrl} target="_blank" rel="noopener" className="underline">{hero.photographer}</a>, {hero.licenceUrl ? <a href={hero.licenceUrl} className="underline" target="_blank" rel="noopener license">{hero.licence}</a> : hero.licence}
              {hero.dateTaken ? `, ${hero.dateTaken.slice(0, 7)}` : ""}
            </p>
          ) : null}
        </div>
      </section>

      {c.status === "closed" ? (
        <div className="border-b border-rust-600/30 bg-rust-100">
          <p className="mx-auto max-w-6xl px-4 py-3 text-sm text-rust-600 sm:px-6">
            <strong className="font-medium">Reported closed</strong> by {c.manager || "the managing agency"} when this page was compiled ({c.checkedAt}). Check the official site for current status.
          </p>
        </div>
      ) : null}
      {c.notes ? (
        <div className="border-b border-ochre-500/30 bg-ochre-100">
          <p className="mx-auto max-w-6xl px-4 py-3 text-sm text-stone-700 sm:px-6">
            <strong className="font-medium">Note:</strong> {c.notes}
          </p>
        </div>
      ) : null}

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* At a glance */}
        <section aria-labelledby="glance" className="py-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="glance" className="text-2xl text-forest-900">At a glance</h2>
            <a href="#facilities" className="text-sm text-alpine-600 hover:underline">Details & sources ↓</a>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-px overflow-hidden border border-stone-300 bg-stone-300 sm:grid-cols-3 lg:grid-cols-5">
            {GLANCE.map((g) => {
              const v = glanceValue(c, g.key);
              const unknown = v.status === "unknown";
              return (
                <li key={g.key} className="flex flex-col gap-1 bg-white p-4">
                  <div className="flex items-center gap-2 text-stone-500">
                    <Icon name={g.icon} className="h-5 w-5" />
                    <span className="text-xs uppercase tracking-wide">{g.label}</span>
                  </div>
                  <p className={`text-base font-medium leading-snug ${unknown ? "text-stone-400" : "text-stone-900"}`}>{v.text}</p>
                  {"sub" in v && v.sub ? <p className="text-xs text-stone-500">{v.sub}</p> : null}
                  {!unknown ? <StatusPill status={v.status} className="self-start" /> : null}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-stone-500">
            * A fire pit or a “fires normally permitted” rule never means fires are allowed today. Check current fire bans with {c.manager || "the park"} before you go.
          </p>
        </section>

        {/* Photos */}
        <section aria-labelledby="photos" className="border-t border-stone-300 py-10">
          <h2 id="photos" className="text-2xl text-forest-900">Photographs</h2>
          {realPhotos.length ? (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {realPhotos.map((p) => (
                <li key={p.id}>
                  <figure>
                    <a href={p.sourceUrl} target="_blank" rel="noopener" className="block aspect-[4/3] overflow-hidden bg-cream-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.src} alt={p.depicts || c.name} loading="lazy" className="h-full w-full object-cover" />
                    </a>
                    <figcaption className="mt-1.5 text-xs text-stone-600">
                      <span className="font-medium text-stone-800">{PHOTO_CATEGORY_LABEL[p.category]}.</span> {p.depicts}
                      <span className="block text-stone-500">
                        {p.photographer}, {p.licenceUrl ? <a href={p.licenceUrl} target="_blank" rel="noopener license" className="underline">{p.licence}</a> : p.licence}
                        {p.dateTaken ? ` · ${p.dateTaken.slice(0, 7)}` : ""} · <a href={p.sourceUrl} target="_blank" rel="noopener" className="underline">source</a>
                      </span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 max-w-2xl text-stone-600">
              We don't have a properly licensed photograph of this campground yet. We'd rather show nothing than a misleading picture of a nearby lake.
            </p>
          )}
          {sceneryPhotos.length ? (
            <div className="mt-6">
              <h3 className="text-sm font-medium uppercase tracking-wide text-stone-500">Nearby scenery — not the campground itself</h3>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {sceneryPhotos.map((p) => (
                  <li key={p.id} className="text-xs text-stone-500">
                    <a href={p.sourceUrl} target="_blank" rel="noopener" className="block aspect-[4/3] overflow-hidden bg-cream-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.src} alt={p.depicts} loading="lazy" className="h-full w-full object-cover" />
                    </a>
                    <p className="mt-1">{p.depicts} · {p.photographer}, {p.licence}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {missingCats.length ? (
            <div className="mt-6 border border-dashed border-stone-400 bg-cream-100 p-4">
              <p className="text-sm text-stone-700">
                <strong className="font-medium">Photos needed:</strong> {missingCats.map((m) => PHOTO_CATEGORY_LABEL[m].toLowerCase()).join(", ")}.
              </p>
              <Link href={`/contribute/?campground=${c.slug}`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline">
                <Icon name="camera" className="h-4 w-4" /> Share your photos of {c.name}
              </Link>
            </div>
          ) : null}
        </section>

        {/* Getting there */}
        <section aria-labelledby="getting-there" className="grid gap-8 border-t border-stone-300 py-10 lg:grid-cols-2">
          <div>
            <h2 id="getting-there" className="text-2xl text-forest-900">Getting there</h2>
            {c.access.routes.length ? (
              <table className="mt-4 w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-300 text-left text-xs uppercase tracking-wide text-stone-500">
                    <th className="py-2 pr-2 font-medium">From</th>
                    <th className="py-2 pr-2 font-medium">Distance</th>
                    <th className="py-2 font-medium">Gain</th>
                  </tr>
                </thead>
                <tbody>
                  {c.access.routes.map((r, i) => (
                    <tr key={i} className="border-b border-stone-200 align-top">
                      <td className="py-2 pr-2">
                        {r.trailhead}
                        {r.note ? <span className="block text-xs text-stone-500">{r.note}</span> : null}
                        {r.source ? <a href={r.source} target="_blank" rel="noopener" className="text-xs text-alpine-600 underline">{hostname(r.source)}</a> : null}
                      </td>
                      <td className="py-2 pr-2 whitespace-nowrap">{r.distanceKm != null ? `${r.distanceKm} km` : "—"}</td>
                      <td className="py-2 whitespace-nowrap">{r.elevationGainM != null ? `${r.elevationGainM} m` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-3 text-stone-600">We haven't verified access routes for this campground yet. Check the official park information.</p>
            )}
            <p className="mt-3 text-xs text-stone-500">Distances are one-way as published by the cited source. We never draw or estimate routes between campgrounds.</p>
            {c.season ? (
              <p className="mt-4 text-sm text-stone-700">
                <strong className="font-medium">Season:</strong> {c.season.note}{" "}
                {c.season.source ? <a href={c.season.source} className="text-xs text-alpine-600 underline" target="_blank" rel="noopener">source</a> : null}
              </p>
            ) : null}
            <div className="mt-4 text-sm text-stone-700">
              <strong className="font-medium">Booking:</strong> {RESERVATION_LABEL[c.reservation.type]}
              {c.reservation.provider ? ` — ${c.reservation.provider}` : ""}. {c.reservation.feeNote}
              {c.reservation.source ? <> <a href={c.reservation.source} className="text-xs text-alpine-600 underline" target="_blank" rel="noopener">source</a></> : null}
              <p className="mt-1 text-xs text-stone-500">We don't show live availability. Check the official reservation service.</p>
            </div>
          </div>
          <div>
            {c.lat !== null && c.lon !== null ? (
              <>
                <MiniMap lat={c.lat} lon={c.lon} name={c.name} />
                <p className="mt-2 text-xs text-stone-500">
                  {c.lat.toFixed(5)}, {c.lon.toFixed(5)} · location confidence: {c.coordConfidence}
                  {c.coordSource ? <> · <a href={c.coordSource} className="underline" target="_blank" rel="noopener">{hostname(c.coordSource)}</a></> : null}
                </p>
              </>
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center border border-dashed border-stone-400 bg-cream-100 p-6 text-center text-sm text-stone-600">
                Location not yet verified. We only map campgrounds whose position comes from an identifiable source.
              </div>
            )}
          </div>
        </section>

        {/* Facilities */}
        <section aria-labelledby="facilities" id="facilities" className="border-t border-stone-300 py-10">
          <h2 className="text-2xl text-forest-900">Facilities in detail</h2>
          <p className="mt-1 text-sm text-stone-600">Information last compiled {c.checkedAt}. Every entry shows where it came from.</p>
          <dl className="mt-5 divide-y divide-stone-200 border-y border-stone-300">
            <div className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr]">
              <dt className="text-sm font-medium text-stone-800">Number of campsites</dt>
              <dd className="text-sm text-stone-700">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{c.sites.count ?? "Unknown"}</span>
                  {c.sites.status !== "unknown" ? <StatusPill status={c.sites.status} /> : null}
                  {c.sites.source ? <a href={c.sites.source} className="text-xs text-alpine-600 underline" target="_blank" rel="noopener">{hostname(c.sites.source)}</a> : null}
                </div>
                {c.sites.note ? <p className="mt-0.5 text-xs text-stone-500">{c.sites.note}</p> : null}
              </dd>
            </div>
            {(Object.keys(FACT_LABEL) as FactKey[]).map((k) => {
              const f = c.facts[k];
              return (
                <div key={k} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr]">
                  <dt className="text-sm font-medium text-stone-800">{FACT_LABEL[k]}</dt>
                  <dd className="text-sm text-stone-700">
                    <div className="flex flex-wrap items-center gap-2">
                      {f.status !== "unknown" && f.value !== undefined ? <span>{humanize(f.value)}</span> : null}
                      <StatusPill status={f.status} />
                      {f.source ? <a href={f.source} className="text-xs text-alpine-600 underline" target="_blank" rel="noopener">{hostname(f.source)}</a> : null}
                    </div>
                    {f.note ? <p className="mt-0.5 text-xs text-stone-500">{f.note}</p> : null}
                    {k === "water" ? <p className="mt-0.5 text-xs text-stone-500">Treat all natural water. We never describe untreated water as drinkable.</p> : null}
                    {k === "bearStorage" && f.status !== "unknown" ? (
                      <p className="mt-0.5 text-xs text-stone-500">Presence of infrastructure is not a statement that it meets current park requirements. Follow {c.manager || "the park"}'s current food storage rules.</p>
                    ) : null}
                  </dd>
                </div>
              );
            })}
          </dl>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-alpine-600">What do these labels mean?</summary>
            <div className="mt-3"><StatusLegend /></div>
          </details>
          <Link href={`/contribute/?campground=${c.slug}&type=correction`} className="mt-4 inline-block text-sm font-medium text-forest-800 hover:underline">
            Something wrong or missing? Suggest a correction →
          </Link>
        </section>

        {/* Experiences */}
        <section aria-labelledby="experiences" className="border-t border-stone-300 py-10">
          <h2 id="experiences" className="text-2xl text-forest-900">Firsthand experiences</h2>
          {c.experience.length ? (
            <ul className="mt-5 grid gap-4 md:grid-cols-2">
              {c.experience.map((e, i) => (
                <li key={i} className="border-l-2 border-forest-600/40 pl-4">
                  <p className="text-stone-800">{e.text}</p>
                  <p className="mt-1 text-xs text-stone-500">
                    Paraphrased from <a href={e.sourceUrl} target="_blank" rel="noopener" className="underline">{e.sourceName}</a>
                    {e.visitDate ? ` · visited ${formatVisitDate(e.visitDate)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-stone-600">No firsthand observations recorded yet.</p>
          )}
          {c.tripReports.length ? (
            <div className="mt-8">
              <h3 className="text-sm font-medium uppercase tracking-wide text-stone-500">Trip reports elsewhere</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {c.tripReports.map((t) => (
                  <li key={t.url}>
                    <a href={t.url} target="_blank" rel="noopener" className="text-alpine-600 underline">{t.title}</a>
                    <span className="text-stone-500"> — {t.site}{t.date ? `, ${formatVisitDate(t.date)}` : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <CommunitySection slug={c.slug} name={c.name} />
        </section>

        {nearby.length ? (
          <section aria-labelledby="nearby" className="border-t border-stone-300 py-10">
            <h2 id="nearby" className="text-2xl text-forest-900">Other campgrounds nearby</h2>
            <p className="mt-1 text-xs text-stone-500">Straight-line distance only — not a trail distance.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {nearby.map(({ cg, km }) => (
                <li key={cg.slug}>
                  <Link href={`/campgrounds/${cg.slug}/`} className="flex items-baseline justify-between gap-3 border border-stone-300 bg-white px-3 py-2 hover:border-forest-600">
                    <span className="text-forest-900">{cg.name}</span>
                    <span className="text-xs text-stone-500">{km.toFixed(1)} km away</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Sources */}
        <section aria-labelledby="sources" className="border-t border-stone-300 py-10">
          <h2 id="sources" className="text-2xl text-forest-900">Sources</h2>
          <ul className="mt-4 space-y-1.5 text-sm">
            {c.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener" className="text-alpine-600 underline">{s.title}</a>
                <span className="ml-2 text-xs uppercase tracking-wide text-stone-500">{s.type}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-3xl text-xs leading-relaxed text-stone-500">
            {BRAND.name} is independent and not affiliated with {c.manager || "the managing agency"}. Official park regulations take precedence. Facilities change, and temporary closures, fire bans and wildlife warnings supersede anything shown here. Verify current conditions before you leave.
          </p>
        </section>

        <section className="mb-4 border border-stone-300 bg-forest-900 p-6 text-cream-50 sm:p-8">
          <h2 className="text-2xl">Been to {c.name}?</h2>
          <p className="mt-2 max-w-2xl text-cream-100/90">
            A photo of the tent pads, the food lockers or the privy helps the next backpacker more than any description. It takes under a minute.
          </p>
          <Link href={`/contribute/?campground=${c.slug}`} className="mt-4 inline-flex items-center gap-2 rounded-sm bg-cream-50 px-4 py-2 text-sm font-medium text-forest-900">
            <Icon name="camera" className="h-4 w-4" /> Share photos or confirm facilities
          </Link>
        </section>
      </div>
    </article>
  );
}
