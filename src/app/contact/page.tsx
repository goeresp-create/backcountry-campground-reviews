import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
export const metadata: Metadata = { title: "Contact & corrections", alternates: { canonical: "/contact/" } };
export default function Contact() {
  return (
    <Prose title="Contact & corrections">
      <p>The fastest way to fix something is the <strong>“Suggest a correction”</strong> link on any campground page. Please include a source (an official page, or your own visit date) so we can verify it.</p>
      <ul>
        <li><Link href="/contribute/?type=correction">Report a correction</Link></li>
        <li><Link href="/contribute/?type=new-campground">Suggest a missing designated campground</Link></li>
        <li><Link href="/legal/copyright/">Copyright or privacy removal request</Link></li>
      </ul>
      <p>Park agencies: we'd welcome a conversation about data sharing, attribution or corrections.</p>
    </Prose>
  );
}
