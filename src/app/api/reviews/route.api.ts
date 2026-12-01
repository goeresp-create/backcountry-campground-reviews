import { reviewSchema } from "@/server/community";
import { audit, db, nowIso } from "@/server/db";
import { clientHash, json, newId, rateLimit, sameOrigin } from "@/server/security";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const ip = await clientHash();
  if (!rateLimit(`review:${ip}`, 5, 3600)) return json({ error: "Too many reviews — please try again later." }, 429);
  const body = await req.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Please check the form", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 400);
  const v = parsed.data;
  const dup = db().prepare("SELECT id FROM reviews WHERE campground_slug = ? AND ip_hash = ? AND body = ?").get(v.campground, ip, v.body);
  if (dup) return json({ error: "You've already submitted this review." }, 409);
  const id = newId();
  db()
    .prepare(
      `INSERT INTO reviews (id, campground_slug, visit_month, scenery, privacy, tent_pads, cooking, food_storage, overall, body, author_name, ip_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, v.campground, v.visitMonth, v.scenery ?? null, v.privacy ?? null, v.tentPads ?? null, v.cooking ?? null, v.foodStorage ?? null, v.overall, v.body, v.name || null, ip, nowIso());
  audit("public", "review.create", id, { campground: v.campground });
  return json({ ok: true, id, status: "pending" }, 201);
}
