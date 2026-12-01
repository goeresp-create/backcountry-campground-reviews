import { audit } from "@/server/db";
import { checkAdminPassword, clientHash, createAdminSession, json, rateLimit, sameOrigin } from "@/server/security";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const ip = await clientHash();
  if (!rateLimit(`login:${ip}`, 8, 900)) return json({ error: "Too many attempts. Wait 15 minutes." }, 429);
  if (!process.env.ADMIN_PASSWORD) return json({ error: "Admin is disabled: ADMIN_PASSWORD is not configured on the server." }, 503);
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  if (typeof body.password !== "string" || !checkAdminPassword(body.password)) {
    audit("public", "admin.login.failed", undefined, { ip });
    return json({ error: "Incorrect password" }, 401);
  }
  await createAdminSession();
  audit("admin", "admin.login");
  return json({ ok: true });
}
