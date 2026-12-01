"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TILE_LAYERS } from "@/lib/tiles";

export const pinIcon = () =>
  L.divIcon({
    className: "",
    html: '<div style="width:16px;height:16px;border-radius:50%;background:#2e5644;border:2.5px solid #fcfaf5;box-shadow:0 1px 3px rgba(0,0,0,.4)"></div>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

export default function MiniMap({ lat, lon, name }: { lat: number; lon: number; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { scrollWheelZoom: false }).setView([lat, lon], 12);
    const topo = L.tileLayer(TILE_LAYERS.topo.url, { attribution: TILE_LAYERS.topo.attribution, maxZoom: TILE_LAYERS.topo.maxZoom });
    const std = L.tileLayer(TILE_LAYERS.standard.url, { attribution: TILE_LAYERS.standard.attribution, maxZoom: TILE_LAYERS.standard.maxZoom });
    topo.addTo(map);
    L.control.layers({ [TILE_LAYERS.topo.name]: topo, [TILE_LAYERS.standard.name]: std }).addTo(map);
    L.marker([lat, lon], { icon: pinIcon(), title: name }).addTo(map);
    return () => {
      map.remove();
    };
  }, [lat, lon, name]);
  return <div ref={ref} className="aspect-[4/3] w-full border border-stone-300" role="region" aria-label={`Map showing ${name}`} />;
}
