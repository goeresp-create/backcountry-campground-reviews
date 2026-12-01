import { contributionSchema, saveContribution, MAX_PHOTOS } from "@/server/community";
import { clientHash, json, rateLimit, sameOrigin } from "@/server/security";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const ip = await clientHash();
  if (!rateLimit(`contrib:${ip}`, 10, 3600)) return json({ error: "Too many submissions — please try again in an hour." }, 429);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Invalid form data" }, 400);
  }
  if (String(form.get("website") || "")) return json({ ok: true }); // honeypot
  let facilities: unknown;
  try {
    facilities = form.get("facilities") ? JSON.parse(String(form.get("facilities"))) : undefined;
  } catch {
    return json({ error: "Invalid facilities" }, 400);
  }
  const parsed = contributionSchema.safeParse({
    campground: String(form.get("campground") || ""),
    kind: String(form.get("kind") || "photos"),
    visitMonth: String(form.get("visitMonth") || ""),
    facilities,
    message: form.get("message") ? String(form.get("message")) : undefined,
    name: form.get("name") ? String(form.get("name")) : undefined,
    email: String(form.get("email") || ""),
    consent: form.get("consent") === "true",
  });
  if (!parsed.success) return json({ error: "Please check the form", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 400);
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_PHOTOS) return json({ error: `Up to ${MAX_PHOTOS} photos at a time` }, 400);
  if (files.length && !parsed.data.consent) return json({ error: "Please confirm the photo licence agreement" }, 400);
  if (!files.length && !parsed.data.facilities && !parsed.data.message) return json({ error: "Add a photo, confirm a facility or write a note" }, 400);
  const cats = form.getAll("categories").map(String);
  const caps = form.getAll("captions").map(String);
  try {
    const r = await saveContribution(parsed.data, files.map((file, i) => ({ file, category: cats[i] || "general", caption: caps[i] || "" })), ip);
    return json({ ok: true, ...r }, 201);
  } catch (e) {
    return json({ error: (e as Error).message || "Upload failed" }, 400);
  }
}
