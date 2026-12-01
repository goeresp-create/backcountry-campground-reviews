export type FactStatus = "confirmed" | "reported" | "not_available" | "unknown" | "conflicting";

export interface Fact<V = unknown> {
  status: FactStatus;
  value?: V;
  note?: string;
  source?: string;
}

export const FACT_KEYS = [
  "tentPads",
  "tentPadSize",
  "bearStorage",
  "cookingArea",
  "cookingShelter",
  "picnicTables",
  "firePits",
  "firesNormallyAllowed",
  "firewoodSupplied",
  "toilets",
  "water",
  "groupSites",
  "shelterHut",
] as const;
export type FactKey = (typeof FACT_KEYS)[number];

export type Province = "AB" | "BC";
export type ParkType =
  | "national"
  | "provincial"
  | "wildland"
  | "provincial-recreation-area"
  | "recreation-site"
  | "other";
export type ReservationType = "reservation-required" | "first-come" | "permit-required" | "mixed" | "unknown";
export type AccessMode = "hike" | "paddle" | "bike" | "horse" | "ski" | "boat";

export interface Route {
  trailhead: string;
  distanceKm?: number | null;
  elevationGainM?: number | null;
  note?: string;
  source?: string;
}

export interface Experience {
  text: string;
  sourceName: string;
  sourceUrl: string;
  visitDate?: string;
}

export interface TripReport {
  title: string;
  url: string;
  site: string;
  date?: string;
}

export interface SourceRef {
  url: string;
  title: string;
  type: "official" | "open-data" | "blog" | "forum" | "osm" | "wiki" | string;
}

export type PhotoCategory =
  | "general"
  | "tent-pads"
  | "food-storage"
  | "cooking-area"
  | "fire"
  | "toilet"
  | "water"
  | "layout"
  | "shelter"
  | "scenery-near";

export interface Photo {
  id: string;
  src: string; // display URL (thumbnail)
  full: string;
  sourceUrl: string;
  width?: number;
  height?: number;
  photographer: string;
  licence: string;
  licenceUrl?: string;
  commercialUse: boolean;
  dateTaken?: string;
  category: PhotoCategory;
  depicts: string;
  origin: "wikimedia" | "flickr" | "government" | "community";
  /** Licence forbids derivatives: shown unmodified, never as a darkened hero background. */
  noDerivatives?: boolean;
}

export interface Campground {
  slug: string;
  name: string;
  altNames: string[];
  province: Province;
  park: string;
  parkSlug: string;
  parkType: ParkType;
  region?: string;
  manager?: string;
  officialCode?: string | null;
  lat: number | null;
  lon: number | null;
  coordSource?: string;
  coordConfidence?: "high" | "medium" | "low";
  elevationM?: number | null;
  officialUrl?: string;
  reservationUrl?: string;
  reservation: { type: ReservationType; provider?: string; feeNote?: string; source?: string };
  season?: { note: string; source?: string };
  access: { modes: AccessMode[]; routes: Route[] };
  sites: { count?: number | null; status: FactStatus; note?: string; source?: string };
  facts: Record<FactKey, Fact>;
  experience: Experience[];
  tripReports: TripReport[];
  nearby: string[];
  sources: SourceRef[];
  notes?: string;
  /** Internal methodology notes (admin only, not displayed publicly). */
  researchNotes?: string;
  /** Operational status reported by the managing agency at research time (not live). */
  status?: "open" | "closed" | "unknown";
  photos: Photo[];
  /** 0..1 share of key facts that are confirmed/reported */
  completeness: number;
  /** Has enough useful information to be indexed by search engines */
  indexable: boolean;
  lakeside: boolean;
  workstream: string;
  checkedAt: string;
}

/** Compact record shipped to the browser for search, filters and map. */
export interface CampgroundIndexEntry {
  s: string; // slug
  n: string; // name
  a: string[]; // alt names
  p: string; // park
  ps: string; // park slug
  pv: Province;
  r?: string; // region
  lat: number | null;
  lon: number | null;
  m: AccessMode[];
  d?: number | null; // shortest listed distance km
  e?: number | null; // elevation
  rt: ReservationType;
  sc?: number | null; // site count
  f: Partial<Record<FactKey, { s: FactStatus; v?: unknown }>>;
  ph: number; // number of verified campground photos
  th?: string; // thumbnail
  ex: number; // firsthand experiences count
  lk: boolean; // lakeside
  c: number; // completeness
  cl?: boolean; // reported closed at research time
  k: string; // extra search keywords (region, trailheads, nearby features)
}

export interface Park {
  slug: string;
  name: string;
  province: Province;
  parkType: ParkType;
  manager?: string;
  officialUrl?: string;
  campgroundCount: number;
  withPhotos: number;
  regions: string[];
}
