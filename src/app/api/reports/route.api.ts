import { reportSchema } from "@/server/community";
import { audit, db, nowIso } from "@/server/db";
import { clientHash, json, newId, rateLimit, sameOrigin } from "@/server/security";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const ip = await clientHash();
  if (!rateLimit(`report:${ip}`, 10, 3600)) return json({ error: "Too many reports" }, 429);
  const parsed = reportSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Please check the form" }, 400);
  const v = parsed.data;
  const id = newId();
  db()
    .prepare("INSERT INTO reports (id, target_type, target_id, reason, details, reporter_email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(id, v.targetType, v.targetId, v.reason, v.details || null, v.email || null, nowIso());
  audit("public", "report.create", id, { targetType: v.targetType, targetId: v.targetId, reason: v.reason });
  return json({ ok: true, id }, 201);
}
