import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { audit } from "@/server/db";
import { isAdmin, json, sameOrigin } from "@/server/security";
import { getCampground } from "@/lib/data";
import { FACT_KEYS } from "@/lib/types";

/**
 * Admin edits are written to data/manual/admin-overrides.json (version-controlled), and applied
 * by `npm run data` on the next build. This keeps every change reviewable in git.
 */
const fact = z.object({
  status: z.enum(["confirmed", "reported", "not_available", "unknown", "conflicting"]),
  value: z.union([z.string(), z.boolean(), z.number(), z.array(z.string())]).optional(),
  note: z.string().max(500).optional(),
  source: z.string().url().optional(),
});
const schema = z.object({
  slug: z.string().refine((s) => !!getCampground(s), "Unknown campground"),
  set: z
    .object({
      lat: z.number().min(48).max(60.1).optional(),
      lon: z.number().min(-139.5).max(-109.9).optional(),
      coordSource: z.string().url().optional(),
      coordConfidence: z.enum(["high", "medium", "low"]).optional(),
      officialUrl: z.string().url().optional(),
      reservationUrl: z.string().url().optional(),
      notes: z.string().max(1000).optional(),
    })
    .optional(),
  facts: z.record(z.enum(FACT_KEYS), fact).optional(),
  source: z.object({ url: z.string().url(), title: z.string().max(200), type: z.string().max(30) }).optional(),
  exclude: z.boolean().optional(),
  reason: z.string().max(500).optional(),
});

const FILE = path.join(process.cwd(), "data/manual/admin-overrides.json");

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  if (!(await isAdmin())) return json({ error: "Unauthorized" }, 401);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid", issues: parsed.error.issues }, 400);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const cur = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { overrides: [] };
  cur.overrides.push({ ...parsed.data, at: new Date().toISOString() });
  fs.writeFileSync(FILE, JSON.stringify(cur, null, 2));
  audit("admin", "campground.override", parsed.data.slug, parsed.data);
  return json({ ok: true, pendingRebuild: true });
}
