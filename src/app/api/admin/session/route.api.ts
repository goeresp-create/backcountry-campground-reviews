import { isAdmin, json } from "@/server/security";
export async function GET() {
  return json({ admin: await isAdmin(), configured: !!process.env.ADMIN_PASSWORD });
}
