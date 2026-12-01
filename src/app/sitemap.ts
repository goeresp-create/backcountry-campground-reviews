import type { MetadataRoute } from "next";
import { getCampgrounds, getParks } from "@/lib/data";
import { BRAND } from "@/lib/brand";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string) => `${BRAND.siteUrl}${p}`;
  const staticPages = ["/", "/campgrounds/", "/map/", "/parks/", "/regions/alberta/", "/regions/british-columbia/", "/about/", "/about/sources/", "/contribute/"];
  return [
    ...staticPages.map((p) => ({ url: u(p), changeFrequency: "weekly" as const, priority: p === "/" ? 1 : 0.7 })),
    ...getParks().map((p) => ({ url: u(`/parks/${p.slug}/`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...getCampgrounds().filter((c) => c.indexable).map((c) => ({ url: u(`/campgrounds/${c.slug}/`), lastModified: c.checkedAt, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
