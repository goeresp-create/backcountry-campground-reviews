"use client";
import { useSyncExternalStore } from "react";

/** Tiny localStorage-backed stores (saved campgrounds, compare list, trips). No account needed. */
type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();
const cache = new Map<string, { raw: string | null; val: unknown }>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  const c = cache.get(key);
  if (c && c.raw === raw) return c.val as T;
  let val: T = fallback;
  try {
    val = raw ? (JSON.parse(raw) as T) : fallback;
  } catch {}
  cache.set(key, { raw, val });
  return val;
}

export function writeStore<T>(key: string, val: T) {
  window.localStorage.setItem(key, JSON.stringify(val));
  listeners.get(key)?.forEach((l) => l());
}

export function useStore<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    (cb) => {
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key)!.add(cb);
      const onStorage = (e: StorageEvent) => e.key === key && cb();
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.get(key)!.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    () => read(key, fallback),
    () => fallback,
  );
}

export interface SavedItem { slug: string; name: string; addedAt: string }
export interface TripStop { slug: string; name: string; date?: string; reservation?: "not-booked" | "booked" | "waitlist" | "not-required"; notes?: string }
export interface Trip { id: string; name: string; stops: TripStop[]; notes?: string; createdAt: string }

export const KEYS = { saved: "tentpad:saved", compare: "tentpad:compare", trips: "tentpad:trips" };
const EMPTY_SAVED: SavedItem[] = [];
const EMPTY_SLUGS: string[] = [];
const EMPTY_TRIPS: Trip[] = [];
export const useSaved = () => useStore<SavedItem[]>(KEYS.saved, EMPTY_SAVED);
export const useCompare = () => useStore<string[]>(KEYS.compare, EMPTY_SLUGS);
export const useTrips = () => useStore<Trip[]>(KEYS.trips, EMPTY_TRIPS);

export function toggleSaved(slug: string, name: string) {
  const cur = read<SavedItem[]>(KEYS.saved, []);
  writeStore(KEYS.saved, cur.some((s) => s.slug === slug) ? cur.filter((s) => s.slug !== slug) : [...cur, { slug, name, addedAt: new Date().toISOString() }]);
}
export const MAX_COMPARE = 4;
export function toggleCompare(slug: string) {
  const cur = read<string[]>(KEYS.compare, []);
  writeStore(KEYS.compare, cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug].slice(-MAX_COMPARE));
}
export function saveTrips(trips: Trip[]) { writeStore(KEYS.trips, trips); }
