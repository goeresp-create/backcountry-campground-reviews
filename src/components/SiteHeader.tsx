import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { Icon } from "./Icon";

const NAV = [
  { href: "/campgrounds/", label: "Campgrounds" },
  { href: "/map/", label: "Map" },
  { href: "/parks/", label: "Parks" },
  { href: "/saved/", label: "Saved & trips" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-300/70 bg-cream-50/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-forest-900">
          <Icon name="tent" className="h-6 w-6" />
          <span className="font-display text-xl font-semibold tracking-tight">{BRAND.name}</span>
        </Link>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-6 text-sm text-stone-700 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-forest-800">
              {n.label}
            </Link>
          ))}
          <Link href="/contribute/" className="rounded-sm bg-forest-800 px-3 py-1.5 font-medium text-cream-50 hover:bg-forest-700">
            Share photos
          </Link>
        </nav>
        <details className="relative ml-auto md:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-1 rounded-sm border border-stone-300 px-3 py-1.5 text-sm">
            Menu
          </summary>
          <div className="absolute right-0 mt-2 w-56 border border-stone-300 bg-cream-50 p-2 shadow-lg">
            {[...NAV, { href: "/contribute/", label: "Share photos" }].map((n) => (
              <Link key={n.href} href={n.href} className="block px-3 py-2 text-sm hover:bg-cream-100">
                {n.label}
              </Link>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
