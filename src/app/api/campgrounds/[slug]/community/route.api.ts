import { publicCommunity } from "@/server/community";
import { json } from "@/server/security";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  return json(publicCommunity(slug));
}
