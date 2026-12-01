import { db, nowIso } from "@/server/db";
import { clientHash, json, rateLimit, sameOrigin } from "@/server/security";

export async function POST(req: Request, ctx: RouteContext<"/api/reviews/[id]/vote">) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { visitor?: string };
  const visitor = typeof body.visitor === "string" ? body.visitor.slice(0, 64) : "";
  const ip = await clientHash();
  if (!rateLimit(`vote:${ip}`, 60, 3600)) return json({ error: "Too many votes" }, 429);
  const review = db().prepare("SELECT id FROM reviews WHERE id = ? AND status = 'approved'").get(id);
  if (!review) return json({ error: "Not found" }, 404);
  // Duplicate prevention: one vote per review per network fingerprint AND per browser id.
  const voterIp = `ip:${ip}`;
  const voterBrowser = visitor ? `v:${await clientHash(visitor)}` : null;
  const d = db();
  const exists = d
    .prepare("SELECT 1 FROM votes WHERE review_id = ? AND voter_hash IN (?, ?)")
    .get(id, voterIp, voterBrowser ?? voterIp);
  if (exists) return json({ ok: false, duplicate: true }, 409);
  d.exec("BEGIN");
  try {
    d.prepare("INSERT INTO votes (review_id, voter_hash, created_at) VALUES (?, ?, ?)").run(id, voterIp, nowIso());
    if (voterBrowser) d.prepare("INSERT OR IGNORE INTO votes (review_id, voter_hash, created_at) VALUES (?, ?, ?)").run(id, voterBrowser, nowIso());
    d.prepare("UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ?").run(id);
    d.exec("COMMIT");
  } catch {
    d.exec("ROLLBACK");
    return json({ ok: false, duplicate: true }, 409);
  }
  const row = d.prepare("SELECT helpful_count FROM reviews WHERE id = ?").get(id) as { helpful_count: number };
  return json({ ok: true, helpful: row.helpful_count });
}
