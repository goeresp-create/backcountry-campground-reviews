import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { BRAND } from "@/lib/brand";
export const metadata: Metadata = { title: "Photo contribution policy", alternates: { canonical: "/legal/photo-policy/" } };
export default function PhotoPolicy() {
  return (
    <Prose title="Photo contribution policy" updated="2026-12-01">
      <p><em>Draft contributor agreement for professional legal review.</em></p>
      <h2>You keep ownership</h2>
      <p>You keep the copyright in photos you contribute. By uploading, you grant {BRAND.name} and its operators a worldwide, non-exclusive, royalty-free, revocable licence to store, resize, crop, display and distribute your photos on the website and in related products about the campgrounds they depict (for example, printed or offline campground guides), with credit to the name you provide or “Community member”. You can withdraw the licence for future use at any time by asking us to remove the photo.</p>
      <h2>What you confirm</h2>
      <ul>
        <li>You took the photo, or you have the photographer's permission to grant this licence.</li>
        <li>The photo shows the campground you selected, and the category you chose is accurate.</li>
        <li>The photo doesn't show identifiable people without their consent, and doesn't reveal unofficial or sensitive locations.</li>
      </ul>
      <h2>What we do</h2>
      <ul>
        <li>We strip location and camera metadata (EXIF/GPS) from every upload.</li>
        <li>A moderator reviews every photo before it's published.</li>
        <li>We never present a photo as showing something it doesn't.</li>
      </ul>
      <h2>Photos from other sources</h2>
      <p>Photographs from Wikimedia Commons and other openly licensed collections are shown only under licences that allow reuse, with author, licence and source link. We don't use photos found through image search engines unless the photographer has given permission.</p>
    </Prose>
  );
}
