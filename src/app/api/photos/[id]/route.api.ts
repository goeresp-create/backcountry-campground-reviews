import fs from "node:fs";
import { db } from "@/server/db";
import { photoPath } from "@/server/community";
import { isAdmin } from "@/server/security";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let p: string;
  try {
    p = photoPath(id);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const row = db().prepare("SELECT status FROM photos WHERE id = ?").get(id) as { status: string } | undefined;
  if (!row) return new Response("Not found", { status: 404 });
  const admin = await isAdmin();
  if (row.status !== "approved" && !admin) return new Response("Not found", { status: 404 });
  if (!fs.existsSync(p)) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(fs.readFileSync(p)), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": row.status === "approved" ? "public, max-age=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
