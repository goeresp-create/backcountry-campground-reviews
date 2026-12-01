import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = { title: "Data sources & attribution", alternates: { canonical: "/about/sources/" } };

interface Src { id: string; name: string; url: string; coverage?: string; kind?: string; licence?: string; licenceUrl?: string; permissionStatus?: string; attribution?: string }

export default function Sources() {
  let sources: Src[] = [];
  try {
    const j = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/research/sources.json"), "utf8"));
    sources = Array.isArray(j) ? j : j.sources ?? [];
  } catch {}
  const used = sources.filter((s) => s.permissionStatus !== "prohibited");
  return (
    <Prose title="Data sources & attribution">
      <p>We combine openly licensed government data, OpenStreetMap, individually licensed photographs, facts from official park information (paraphrased and linked), and firsthand reports (linked, briefly paraphrased). We don't claim any government affiliation or endorsement.</p>
      <h2>Required attributions</h2>
      <ul>
        <li>Map data and some campground locations © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, available under the Open Database Licence (ODbL). Campground location data derived from OpenStreetMap is made available under the ODbL.</li>
        <li>Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a> (Parks Canada open data).</li>
        <li>Contains information licensed under the <a href="https://www2.gov.bc.ca/gov/content/data/policy-standards/open-data/open-government-licence-bc">Open Government Licence – British Columbia</a>, where indicated.</li>
        <li>Topographic basemap: © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA).</li>
        <li>Photographs: each photo is credited to its author with its licence and a link to the original.</li>
      </ul>
      <h2>Source registry</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs uppercase text-stone-500"><th className="py-1 pr-2">Source</th><th className="pr-2">Coverage</th><th className="pr-2">Licence</th><th>How we use it</th></tr></thead>
          <tbody>
            {used.map((s) => (
              <tr key={s.id} className="border-t border-stone-200 align-top">
                <td className="py-1 pr-2"><a href={s.url} target="_blank" rel="noopener">{s.name}</a></td>
                <td className="pr-2 text-stone-600">{s.coverage}</td>
                <td className="pr-2 text-stone-600">{s.licenceUrl ? <a href={s.licenceUrl}>{s.licence}</a> : s.licence}</td>
                <td className="text-stone-600">{s.permissionStatus === "open-licence" ? "Data integrated with attribution" : s.permissionStatus === "link-only" ? "Facts paraphrased & linked" : s.permissionStatus === "permission-needed" ? "Linked only; permission needed to reuse" : "Under review"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Prose>
  );
}
