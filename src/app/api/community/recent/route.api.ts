import { recentApproved } from "@/server/community";
import { json } from "@/server/security";
export async function GET() {
  return json(recentApproved(6));
}
