import fs from "node:fs";
import { z } from "zod";
import { audit, db, nowIso } from "@/server/db";
import { photoPath } from "@/server/community";
import { isAdmin, json, sameOrigin } from "@/server/security";

const schema = z.object({
  type: z.enum(["contribution", "photo", "review", "report"]),
  id: z.string().min(1).max(100),
  action: z.enum(["approve", "reject", "remove", "resolve", "dismiss"]),
  note: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  if (!(await isAdmin())) return json({ error: "Unauthorized" }, 401);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const { type, id, action, note } = parsed.data;
  const d = db();
  const t = nowIso();
  if (type === "contribution") {
    const status = action === "approve" ? "approved" : "rejected";
    d.prepare("UPDATE contributions SET status = ?, moderator_note = ?, moderated_at = ? WHERE id = ?").run(status, note ?? null, t, id);
    // Photos follow the contribution unless individually rejected already.
    d.prepare("UPDATE photos SET status = ? WHERE contribution_id = ? AND status = 'pending'").run(status, id);
    if (status === "rejected") {
      for (const p of d.prepare("SELECT id FROM photos WHERE contribution_id = ?").all(id) as { id: string }[]) fs.rmSync(photoPath(p.id), { force: true });
    }
  } else if (type === "photo") {
    const status = action === "approve" ? "approved" : action === "remove" ? "removed" : "rejected";
    d.prepare("UPDATE photos SET status = ? WHERE id = ?").run(status, id);
    if (status !== "approved") fs.rmSync(photoPath(id), { force: true });
  } else if (type === "review") {
    const status = action === "approve" ? "approved" : action === "remove" ? "removed" : "rejected";
    d.prepare("UPDATE reviews SET status = ?, moderated_at = ? WHERE id = ?").run(status, t, id);
  } else {
    d.prepare("UPDATE reports SET status = ? WHERE id = ?").run(action === "resolve" ? "resolved" : "dismissed", id);
  }
  audit("admin", `${type}.${action}`, id, note ? { note } : undefined);
  return json({ ok: true });
}
