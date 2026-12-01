import { db } from "@/server/db";
import { isAdmin, json } from "@/server/security";

export async function GET() {
  if (!(await isAdmin())) return json({ error: "Unauthorized" }, 401);
  const d = db();
  const contributions = d
    .prepare("SELECT * FROM contributions WHERE status = 'pending' ORDER BY created_at ASC LIMIT 200")
    .all()
    .map((c: any) => ({
      ...c,
      facilities: c.facilities_json ? JSON.parse(c.facilities_json) : null,
      photos: d.prepare("SELECT id, category, caption, width, height, status FROM photos WHERE contribution_id = ?").all(c.id),
    }));
  const reviews = d.prepare("SELECT * FROM reviews WHERE status = 'pending' ORDER BY created_at ASC LIMIT 200").all();
  const reports = d.prepare("SELECT * FROM reports WHERE status = 'open' ORDER BY created_at ASC LIMIT 200").all();
  const counts = {
    contributionsPending: (d.prepare("SELECT COUNT(*) n FROM contributions WHERE status='pending'").get() as any).n,
    contributionsApproved: (d.prepare("SELECT COUNT(*) n FROM contributions WHERE status='approved'").get() as any).n,
    photosApproved: (d.prepare("SELECT COUNT(*) n FROM photos WHERE status='approved'").get() as any).n,
    reviewsPending: (d.prepare("SELECT COUNT(*) n FROM reviews WHERE status='pending'").get() as any).n,
    reviewsApproved: (d.prepare("SELECT COUNT(*) n FROM reviews WHERE status='approved'").get() as any).n,
    reportsOpen: (d.prepare("SELECT COUNT(*) n FROM reports WHERE status='open'").get() as any).n,
  };
  const audit = d.prepare("SELECT * FROM audit_log ORDER BY id DESC LIMIT 50").all();
  return json({ contributions, reviews, reports, counts, audit });
}
