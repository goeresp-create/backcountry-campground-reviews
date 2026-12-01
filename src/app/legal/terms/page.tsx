import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
export const metadata: Metadata = { title: "Terms of use", alternates: { canonical: "/legal/terms/" } };
export default function Terms() {
  return (
    <Prose title="Terms of use" updated="2026-12-01">
      <p><em>Draft for professional legal review before broader commercial launch.</em></p>
      <h2>Information only, not safety advice</h2>
      <p>Campground information is compiled from official sources, open data, independent reports and community contributions. It may be incomplete, outdated or wrong. Official park regulations take precedence. Facilities change, and temporary closures, fire bans and wildlife restrictions supersede anything published here. Untreated water should never be presumed potable, and food storage requirements vary by jurisdiction. You are responsible for checking current access, regulations and safety information with the managing agency before you leave, and for your own safety in the backcountry.</p>
      <h2>No affiliation</h2>
      <p>This site is independent and not affiliated with or endorsed by Parks Canada, BC Parks, Alberta Parks, or any government. Booking links go to official reservation services. We don't show live availability.</p>
      <h2>Contributions</h2>
      <p>By submitting content you confirm you have the right to do so and that it is accurate to the best of your knowledge. Photo licensing is described in the <a href="/legal/photo-policy/">photo contribution policy</a>. We may moderate, edit for length, decline or remove contributions.</p>
      <h2>Acceptable use</h2>
      <p>Don't post false information, other people's personal information, unofficial or environmentally sensitive camping locations, spam, or content you don't have rights to. Don't scrape the site in ways that harm its availability.</p>
      <h2>Third-party content</h2>
      <p>Photos are shown under the licences stated beside them. Map data © OpenStreetMap contributors (ODbL).</p>
      <h2>Limitation of liability</h2>
      <p>To the extent permitted by law, the site is provided “as is” without warranties, and we aren't liable for losses arising from reliance on its information.</p>
    </Prose>
  );
}
