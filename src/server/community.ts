import "server-only";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { db, nowIso, UPLOAD_DIR, audit } from "./db";
import { newId } from "./security";
import { getCampground } from "@/lib/data";
import { FACT_KEYS } from "@/lib/types";

export const PHOTO_CATEGORIES = ["general", "tent-pads", "food-storage", "cooking-area", "fire", "toilet", "water", "layout", "shelter"] as const;
export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");
const notFuture = (m: string) => m <= new Date().toISOString().slice(0, 7);
const cleanText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""));

const facilityAnswer = z.enum(["yes", "no", "unsure"]);
export const facilitiesSchema = z
  .record(z.string(), facilityAnswer)
  .refine((o) => Object.keys(o).every((k) => (FACT_KEYS as readonly string[]).includes(k)), "Unknown facility");

export const contributionSchema = z
  .object({
    campground: z.string().min(1).max(120),
    kind: z.enum(["photos", "facilities", "correction", "new-campground"]),
    visitMonth: month.refine(notFuture, "Visit date can't be in the future").optional().or(z.literal("")),
    facilities: facilitiesSchema.optional(),
    message: cleanText(3000).optional(),
    name: cleanText(80).optional(),
    email: z.string().trim().email().max(200).optional().or(z.literal("")),
    consent: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.kind !== "new-campground" && !getCampground(v.campground))
      ctx.addIssue({ code: "custom", path: ["campground"], message: "Unknown campground" });
  });

export const reviewSchema = z.object({
  campground: z.string().min(1).max(120).refine((s) => !!getCampground(s), "Unknown campground"),
  visitMonth: month.refine(notFuture, "Visit date can't be in the future"),
  scenery: z.number().int().min(1).max(5).optional(),
  privacy: z.number().int().min(1).max(5).optional(),
  tentPads: z.number().int().min(1).max(5).optional(),
  cooking: z.number().int().min(1).max(5).optional(),
  foodStorage: z.number().int().min(1).max(5).optional(),
  overall: z.number().int().min(1).max(5),
  body: cleanText(4000).pipe(z.string().min(20, "Please write at least a sentence or two")),
  name: cleanText(80).optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const reportSchema = z.object({
  targetType: z.enum(["review", "photo", "campground", "copyright"]),
  targetId: z.string().min(1).max(200),
  reason: z.enum(["inaccurate", "inappropriate", "copyright", "privacy", "spam", "other"]),
  details: cleanText(3000).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
});

/** Re-encode an uploaded image: validates it is a real image, auto-rotates, resizes and strips ALL metadata (EXIF/GPS). */
export async function processPhoto(buf: Buffer): Promise<{ data: Buffer; width: number; height: number }> {
  const img = sharp(buf, { failOn: "error", limitInputPixels: 80_000_000 });
  const meta = await img.metadata();
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif", "tiff"].includes(meta.format)) {
    throw new Error("Unsupported image format");
  }
  // sharp drops metadata by default unless .withMetadata() is called — we never call it.
  const out = await img
    .rotate()
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  return { data: out.data, width: out.info.width, height: out.info.height };
}

export function photoPath(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("bad id");
  return path.join(UPLOAD_DIR, `${id}.jpg`);
}

export async function saveContribution(
  input: z.infer<typeof contributionSchema>,
  files: { file: File; category: string; caption: string }[],
  ipHash: string,
) {
  const processed: { id: string; data: Buffer; width: number; height: number; category: string; caption: string }[] = [];
  for (const f of files) {
    if (f.file.size > MAX_PHOTO_BYTES) throw new Error(`${f.file.name} is larger than 15 MB`);
    const p = await processPhoto(Buffer.from(await f.file.arrayBuffer()));
    const category = (PHOTO_CATEGORIES as readonly string[]).includes(f.category) ? f.category : "general";
    processed.push({ id: newId(), ...p, category, caption: f.caption.slice(0, 300) });
  }
  const id = newId();
  const d = db();
  const created = nowIso();
  d.exec("BEGIN");
  try {
    d.prepare(
      `INSERT INTO contributions (id, campground_slug, kind, visit_month, facilities_json, message, contributor_name, contributor_email, consent_licence, ip_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.campground,
      input.kind,
      input.visitMonth || null,
      input.facilities ? JSON.stringify(input.facilities) : null,
      input.message || null,
      input.name || null,
      input.email || null,
      input.consent ? 1 : 0,
      ipHash,
      created,
    );
    for (const p of processed) {
      fs.writeFileSync(photoPath(p.id), p.data);
      d.prepare(
        "INSERT INTO photos (id, contribution_id, campground_slug, category, caption, width, height, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ).run(p.id, id, input.campground, p.category, p.caption || null, p.width, p.height, p.data.length, created);
    }
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    for (const p of processed) fs.rmSync(photoPath(p.id), { force: true });
    throw e;
  }
  audit("public", "contribution.create", id, { kind: input.kind, campground: input.campground, photos: processed.length });
  return { id, photos: processed.length };
}

export function publicCommunity(slug: string) {
  const d = db();
  const reviews = d
    .prepare(
      `SELECT id, visit_month, scenery, privacy, tent_pads, cooking, food_storage, overall, body, author_name, helpful_count, created_at
       FROM reviews WHERE campground_slug = ? AND status = 'approved' ORDER BY helpful_count DESC, visit_month DESC`,
    )
    .all(slug);
  const photos = d
    .prepare(
      `SELECT p.id, p.category, p.caption, p.width, p.height, c.visit_month, c.contributor_name
       FROM photos p JOIN contributions c ON c.id = p.contribution_id
       WHERE p.campground_slug = ? AND p.status = 'approved' ORDER BY p.created_at DESC`,
    )
    .all(slug);
  const confirmations = d
    .prepare(
      `SELECT facilities_json, visit_month FROM contributions WHERE campground_slug = ? AND status = 'approved' AND facilities_json IS NOT NULL`,
    )
    .all(slug) as { facilities_json: string; visit_month: string | null }[];
  const facilityVotes: Record<string, { yes: number; no: number; latest?: string }> = {};
  for (const r of confirmations) {
    const f = JSON.parse(r.facilities_json) as Record<string, string>;
    for (const [k, v] of Object.entries(f)) {
      if (v === "unsure") continue;
      const e = (facilityVotes[k] ||= { yes: 0, no: 0 });
      e[v as "yes" | "no"]++;
      if (r.visit_month && (!e.latest || r.visit_month > e.latest)) e.latest = r.visit_month;
    }
  }
  return { reviews, photos, facilityVotes };
}

export function recentApproved(limit = 6) {
  const d = db();
  return {
    reviews: d
      .prepare("SELECT id, campground_slug, visit_month, overall, body, author_name FROM reviews WHERE status='approved' ORDER BY moderated_at DESC LIMIT ?")
      .all(limit),
    photos: d
      .prepare("SELECT id, campground_slug, category, caption FROM photos WHERE status='approved' ORDER BY created_at DESC LIMIT ?")
      .all(limit),
  };
}
