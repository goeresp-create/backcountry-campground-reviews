/**
 * Central branding. "Tentpad" is a provisional working name only — it has not been
 * trademark-searched or legally cleared. Change it here and everywhere updates.
 */
export const BRAND = {
  name: "Tentpad",
  tagline: "Backcountry campsite field guide",
  headline: "Know where you're sleeping before you go.",
  description:
    "Explore backcountry campsites across Alberta and British Columbia. See actual photographs, discover campground facilities and plan your next adventure with confidence.",
  // Public site URL used for canonical URLs / sitemap. Override with SITE_URL at build time.
  siteUrl: (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  repoUrl: process.env.NEXT_PUBLIC_REPO_URL || "",
  contactNote: "Use the corrections form on any campground page, or the contact page.",
};
