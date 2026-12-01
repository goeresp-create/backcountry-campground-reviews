import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-stone-300 bg-cream-100 text-sm text-stone-600">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-lg text-forest-900">{BRAND.name}</p>
          <p className="mt-2 max-w-md">
            An independent guide to designated backcountry campgrounds. Not affiliated with or endorsed by Parks Canada, BC Parks, Alberta Parks or any government agency.
          </p>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-stone-500">
            Official park regulations take precedence. Facilities change, and temporary closures and fire bans supersede anything published here. Never assume untreated water is safe to drink. Food storage rules vary by park. Always check current conditions with the managing agency before you leave.
          </p>
        </div>
        <div>
          <p className="font-medium text-stone-900">Explore</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/campgrounds/">All campgrounds</Link></li>
            <li><Link href="/regions/alberta/">Alberta</Link></li>
            <li><Link href="/regions/british-columbia/">British Columbia</Link></li>
            <li><Link href="/map/">Map</Link></li>
            <li><Link href="/compare/">Compare</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-medium text-stone-900">About</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/about/">About & methodology</Link></li>
            <li><Link href="/about/sources/">Data sources & attribution</Link></li>
            <li><Link href="/contribute/">Contribute</Link></li>
            <li><Link href="/legal/privacy/">Privacy</Link></li>
            <li><Link href="/legal/terms/">Terms of use</Link></li>
            <li><Link href="/legal/photo-policy/">Photo contribution policy</Link></li>
            <li><Link href="/legal/copyright/">Copyright removal</Link></li>
            <li><Link href="/contact/">Contact & corrections</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-300/70 py-4 text-center text-xs text-stone-500">
        Map data © OpenStreetMap contributors (ODbL). Photographs © their respective authors under the licences shown. Contains information licensed under the Open Government Licence – Canada, – British Columbia and – Alberta where indicated.
      </div>
    </footer>
  );
}
