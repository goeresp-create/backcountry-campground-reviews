import type { NextConfig } from "next";

/**
 * Two build modes:
 *  - Full (default): Node server with API routes (community contributions, reviews, votes, admin).
 *    API route files are named `route.api.ts` and are only picked up in this mode.
 *  - Static (STATIC_EXPORT=1): pure static export of the directory for free static hosting
 *    (e.g. GitHub Pages). Community features show a "not enabled on this deployment" notice.
 */
const isStatic = process.env.STATIC_EXPORT === "1";
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  output: isStatic ? "export" : undefined,
  basePath: basePath || undefined,
  trailingSlash: true,
  pageExtensions: isStatic ? ["tsx", "ts"] : ["tsx", "ts", "api.ts"],
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_STATIC: isStatic ? "1" : "0",
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
