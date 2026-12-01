export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
export const api = (p: string) => `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/api${p}${p.endsWith("/") ? "" : "/"}`;
export function visitorId(): string {
  if (typeof window === "undefined") return "";
  let v = localStorage.getItem("tentpad:visitor");
  if (!v) {
    v = crypto.randomUUID();
    localStorage.setItem("tentpad:visitor", v);
  }
  return v;
}
