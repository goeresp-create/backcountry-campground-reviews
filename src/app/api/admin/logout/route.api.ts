import { destroyAdminSession, json } from "@/server/security";
export async function POST() {
  await destroyAdminSession();
  return json({ ok: true });
}
