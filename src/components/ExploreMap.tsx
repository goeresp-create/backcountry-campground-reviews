"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MarkerClusterGroup } from "leaflet.markercluster";
import type { CampgroundIndexEntry } from "@/lib/types";
import { TILE_LAYERS } from "@/lib/tiles";
import { ACCESS_LABEL, humanize } from "@/lib/format";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

function icon(e: CampgroundIndexEntry) {
  const color = e.ph ? "#a5532a" : e.c >= 0.6 ? "#2e5644" : "#5f594e";
  return L.divIcon({
    className: "",
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid #fcfaf5;box-shadow:0 1px 3px rgba(0,0,0,.45)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function popup(e: CampgroundIndexEntry) {
  const facts: string[] = [];
  if (e.sc != null) facts.push(`${e.sc} sites`);
  if (e.d != null) facts.push(`${e.d} km`);
  if (e.f.bearStorage?.v) facts.push(esc(humanize(e.f.bearStorage.v)));
  return `<div style="min-width:180px;font-size:13px">
    ${e.th ? `<img src="${esc(e.th)}" alt="" style="width:100%;height:96px;object-fit:cover;margin-bottom:6px"/>` : ""}
    <div style="font-size:11px;color:#857e70;text-transform:uppercase;letter-spacing:.04em">${esc(e.p)}</div>
    <div style="font-family:var(--font-serif);font-size:16px;color:#1b3328;margin:2px 0">${esc(e.n)}</div>
    <div style="color:#5f594e">${esc(e.m.map((m) => ACCESS_LABEL[m]).join(" · "))}${facts.length ? " · " + facts.join(" · ") : ""}</div>
    <a href="${base}/campgrounds/${esc(e.s)}/" style="display:inline-block;margin-top:6px;color:#3f6178">View campground →</a>
  </div>`;
}

export default function ExploreMap({ entries, height = "h-[70vh]", onVisible }: { entries: CampgroundIndexEntry[]; height?: string; onVisible?: (slugs: string[]) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [locError, setLocError] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { scrollWheelZoom: true, worldCopyJump: false });
    mapRef.current = map;
    const std = L.tileLayer(TILE_LAYERS.standard.url, { attribution: TILE_LAYERS.standard.attribution, maxZoom: TILE_LAYERS.standard.maxZoom });
    const topo = L.tileLayer(TILE_LAYERS.topo.url, { attribution: TILE_LAYERS.topo.attribution, maxZoom: TILE_LAYERS.topo.maxZoom });
    std.addTo(map);
    L.control.layers({ [TILE_LAYERS.standard.name]: std, [TILE_LAYERS.topo.name]: topo }).addTo(map);
    const cluster = new MarkerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 45 });
    const pts: L.LatLngExpression[] = [];
    for (const e of entries) {
      if (e.lat == null || e.lon == null) continue;
      const m = L.marker([e.lat, e.lon], { icon: icon(e), title: e.n, alt: e.n });
      m.bindPopup(popup(e));
      cluster.addLayer(m);
      pts.push([e.lat, e.lon]);
    }
    map.addLayer(cluster as unknown as L.Layer);
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 12 });
    else map.setView([51.5, -118], 6);
    const report = () => {
      if (!onVisible) return;
      const b = map.getBounds();
      onVisible(entries.filter((e) => e.lat != null && e.lon != null && b.contains([e.lat, e.lon])).map((e) => e.s));
    };
    map.on("moveend", report);
    report();
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [entries, onVisible]);

  return (
    <div className="relative">
      <div ref={ref} className={`${height} w-full border border-stone-300`} role="region" aria-label="Map of campgrounds" />
      <button
        type="button"
        className="absolute bottom-6 left-3 z-[1000] rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs shadow"
        onClick={() => {
          setLocError(null);
          if (!navigator.geolocation) return setLocError("Location not available");
          navigator.geolocation.getCurrentPosition(
            (p) => mapRef.current?.setView([p.coords.latitude, p.coords.longitude], 9),
            () => setLocError("Location permission denied"),
            { timeout: 10000 },
          );
        }}
      >
        Near me
      </button>
      {locError ? <p className="absolute bottom-16 left-3 z-[1000] bg-white px-2 py-1 text-xs text-rust-600 shadow">{locError}</p> : null}
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-stone-600">
        <span className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full bg-rust-600" /> Has campground photos</span>
        <span className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full bg-forest-700" /> Well documented</span>
        <span className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full bg-stone-600" /> Basic information</span>
        <Link href="/about/#locations" className="underline">About locations</Link>
      </div>
    </div>
  );
}
