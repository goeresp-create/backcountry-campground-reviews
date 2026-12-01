import fs from "node:fs";
import path from "node:path";
import { audit, db } from "@/server/db";
import { isAdmin } from "@/server/security";

/** Full export: campground reference data + community database (contributor emails included — admin only). */
export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const d = db();
  const tables = ["contributions", "photos", "reviews", "votes", "reports", "audit_log"];
  const community = Object.fromEntries(tables.map((t) => [t, d.prepare(`SELECT * FROM ${t}`).all()]));
  const campgrounds = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/generated/campgrounds.json"), "utf8"));
  audit("admin", "export");
  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), campgrounds, community }, null, 1), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="tentpad-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
