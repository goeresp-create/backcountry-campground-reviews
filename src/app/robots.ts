import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin/", "/api/", "/saved/", "/compare/"] }], sitemap: `${BRAND.siteUrl}/sitemap.xml` };
}
