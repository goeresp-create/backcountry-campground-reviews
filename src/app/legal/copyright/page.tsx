import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { CopyrightForm } from "@/components/CopyrightForm";
export const metadata: Metadata = { title: "Copyright removal requests", alternates: { canonical: "/legal/copyright/" } };
export default function Copyright() {
  return (
    <Prose title="Copyright removal requests" updated="2026-12-01">
      <p>If you believe content on this site infringes your copyright or privacy, tell us which page and item, and why. Under Canada's notice-and-notice regime and our own policy, we review requests promptly. We remove community content while a credible claim is investigated.</p>
      <p>Include the page URL, a description of the work, your relationship to it, and a way to reach you.</p>
      <CopyrightForm />
    </Prose>
  );
}
