import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { StatusLegend } from "@/components/Status";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "About & methodology", alternates: { canonical: "/about/" } };

export default function About() {
  return (
    <Prose title={`About ${BRAND.name}`}>
      <p>{BRAND.name} is an independent field guide to <strong>designated</strong> backcountry campgrounds, starting with Alberta and British Columbia. The campground is the unit of the site, not the trail. Each campground page should answer, within seconds, what you'll find when you arrive: tent pads, food storage, cooking areas, fire facilities, toilets and water.</p>
      <h2>Principles</h2>
      <ul>
        <li>Real information only. We never invent reviews, ratings, photographs or facilities.</li>
        <li>Every fact links to its source and shows how certain it is.</li>
        <li>Unknown stays unknown. A missing fact is never shown as “no”.</li>
        <li>A missing photograph is better than a misleading one. Nearby scenery is always labelled as such.</li>
        <li>Only publicly designated campgrounds. We don't publish unofficial or sensitive camping spots.</li>
      </ul>
      <h2>How to read the labels</h2>
      <StatusLegend />
      <h2 id="locations">Locations</h2>
      <p>Coordinates come from official open data (e.g. the Parks Canada open-data layers) or OpenStreetMap, and each campground page says which. Positions from different sources don't always refer to exactly the same point. Where sources disagree by more than 500&nbsp;m, the disagreement is kept for review. Campgrounds without a traceable position are listed but not mapped. We never draw routes between campgrounds.</p>
      <h2>Firsthand experiences</h2>
      <p>Observations from independent trip reports are short paraphrases with a link and, where stated, the month of the visit. Community reviews are moderated before they appear, and aggregate ratings only appear once enough people have reviewed a campground.</p>
      <h2>Safety</h2>
      <p>Official park regulations take precedence over anything here. Facilities change. Closures, fire bans and wildlife warnings supersede published information. Untreated water should never be presumed potable, and food storage requirements vary by park. Check current conditions with the managing agency before you leave.</p>
      <p>See also <Link href="/about/sources/">data sources & attribution</Link>.</p>
    </Prose>
  );
}
