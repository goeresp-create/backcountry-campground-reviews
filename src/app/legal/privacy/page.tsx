import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { BRAND } from "@/lib/brand";
export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/legal/privacy/" } };
export default function Privacy() {
  return (
    <Prose title="Privacy policy" updated="2026-12-01">
      <p><em>This is a draft that needs professional legal review (PIPEDA, and BC PIPA / Alberta PIPA where applicable) before broader launch.</em></p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Browsing:</strong> no account needed. We don't use advertising trackers or third-party analytics. Saved campgrounds and trip plans stay in your browser's local storage and are never sent to us.</li>
        <li><strong>Contributions:</strong> photos, the campground, the visit month, facility confirmations and any text you send. Your name is optional and shown only as photo or review credit. Your email is optional, only used to contact you about your submission, and never displayed.</li>
        <li><strong>Photo metadata:</strong> uploaded photos are re-encoded on our server and all embedded metadata, including GPS location and camera details, is removed before storage.</li>
        <li><strong>Abuse prevention:</strong> we store a one-way keyed hash of your IP address to enforce rate limits and stop duplicate helpful-votes. We don't store raw IP addresses in our database.</li>
        <li><strong>Maps:</strong> map tiles are loaded from third-party tile servers (OpenStreetMap, OpenTopoMap), which receive your IP address as part of normal web requests.</li>
        <li><strong>Location:</strong> “Near me” on the map uses your browser's location only if you allow it, only to centre the map, and it is never sent to us.</li>
      </ul>
      <h2>Your choices</h2>
      <p>You can ask us to remove your contributions or email address at any time through the <a href="/contact/">contact page</a>.</p>
      <h2>Retention</h2>
      <p>Rejected submissions and their photos are deleted. Approved contributions are kept until you ask us to remove them.</p>
      <p>{BRAND.name} is a provisional project name.</p>
    </Prose>
  );
}
