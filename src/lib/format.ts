import type { Fact, FactKey, FactStatus, ReservationType, AccessMode, PhotoCategory } from "./types";

export const STATUS_LABEL: Record<FactStatus, string> = {
  confirmed: "Confirmed",
  reported: "Reported",
  not_available: "Not available",
  unknown: "Unknown",
  conflicting: "Conflicting information",
};

export const STATUS_HELP: Record<FactStatus, string> = {
  confirmed: "Stated by an official source or several consistent firsthand reports.",
  reported: "From a single firsthand or independent report. Not officially confirmed.",
  not_available: "A source states this facility is not present.",
  unknown: "We have not found reliable information yet. Can you help?",
  conflicting: "Sources disagree. Details shown below.",
};

export const FACT_LABEL: Record<FactKey, string> = {
  tentPads: "Tent pads",
  tentPadSize: "Tent pad size",
  bearStorage: "Food storage",
  cookingArea: "Cooking / eating area",
  cookingShelter: "Cooking shelter",
  picnicTables: "Picnic tables",
  firePits: "Fire pits",
  firesNormallyAllowed: "Campfires normally permitted",
  firewoodSupplied: "Firewood supplied",
  toilets: "Toilets",
  water: "Water source",
  groupSites: "Group sites",
  shelterHut: "Hut or shelter",
};

const VALUE_LABEL: Record<string, string> = {
  "wooden-platform": "Wooden platforms",
  gravel: "Gravel pads",
  natural: "Natural ground",
  mixed: "Mixed",
  sand: "Sand",
  "food-lockers": "Food lockers",
  "bear-lockers": "Food lockers",
  "bear-poles": "Bear poles",
  "hanging-cables": "Hanging cables",
  "food-cache-building": "Food cache",
  "canister-required": "Canister required",
  communal: "Communal",
  "per-site": "Per site",
  none: "None",
  "pit-privy": "Pit privy",
  composting: "Composting toilet",
  outhouse: "Outhouse",
  lake: "Lake",
  river: "River",
  stream: "Stream",
  creek: "Creek",
  spring: "Spring",
  seasonal: "Seasonal source",
  ocean: "Ocean (not drinkable)",
  "treated-well": "Treated well water",
  other: "Other (see note)",
  "food-cache": "Food cache",
  "bear-boxes": "Food lockers",
};

export function humanize(v: unknown): string {
  if (v === true) return "Yes";
  if (v === false) return "No";
  if (v == null) return "";
  if (Array.isArray(v)) return v.map(humanize).join(", ");
  if (typeof v === "number") return String(v);
  if (typeof v === "object") return JSON.stringify(v);
  const s = String(v);
  return VALUE_LABEL[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");
}

/** Short summary used in the "At a glance" tiles. */
export function factSummary(f: Fact | undefined): string {
  if (!f || f.status === "unknown") return "Unknown";
  if (f.status === "not_available") return f.value !== undefined && f.value !== false ? humanize(f.value) : "None";
  if (f.value === undefined) return f.status === "conflicting" ? STATUS_LABEL[f.status] : "Present";
  return humanize(f.value);
}

export const RESERVATION_LABEL: Record<ReservationType, string> = {
  "reservation-required": "Reservation required",
  "first-come": "First come, first served",
  "permit-required": "Permit required",
  mixed: "Reservation / permit varies",
  unknown: "Unknown",
};

export const ACCESS_LABEL: Record<AccessMode, string> = {
  hike: "Hike-in",
  paddle: "Paddle-in",
  bike: "Bike",
  horse: "Horse",
  ski: "Ski",
  boat: "Boat access",
};

export const PHOTO_CATEGORY_LABEL: Record<PhotoCategory, string> = {
  general: "Campground",
  "tent-pads": "Tent pads",
  "food-storage": "Food storage",
  "cooking-area": "Cooking area",
  fire: "Fire facilities",
  toilet: "Toilets",
  water: "Water source",
  layout: "Layout",
  shelter: "Shelter",
  "scenery-near": "Nearby scenery (not the campground)",
};

export const formatVisitDate = (d?: string) => {
  if (!d) return undefined;
  const m = d.match(/^(\d{4})-(\d{2})/);
  if (!m) return d;
  return new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString("en-CA", { month: "long", year: "numeric" });
};

export const hostname = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

export const withBase = (p: string) => `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${p}`;
