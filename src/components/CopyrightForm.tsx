"use client";
import { useState } from "react";
import { IS_STATIC, api } from "@/lib/env";
import { StaticNotice } from "./StaticNotice";

export function CopyrightForm() {
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");
  if (IS_STATIC) return <StaticNotice what="Online removal requests" />;
  if (state === "sent") return <p className="border border-forest-600/30 bg-forest-100 p-4 text-sm">Received. We'll review it and reply to the email you gave.</p>;
  return (
    <form className="space-y-3 border border-stone-300 bg-white p-4 text-sm" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const r = await fetch(api("/reports"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetType: "copyright", targetId: String(f.get("url")).slice(0, 200), reason: String(f.get("reason")), details: String(f.get("details")), email: String(f.get("email")) }) });
      setState(r.ok ? "sent" : "error");
    }}>
      <label className="block">Page URL<input required name="url" className="mt-1 block w-full border border-stone-300 px-2 py-1" /></label>
      <label className="block">Type<select name="reason" className="mt-1 block border border-stone-300 px-2 py-1"><option value="copyright">Copyright</option><option value="privacy">Privacy</option></select></label>
      <label className="block">Details<textarea required name="details" rows={4} className="mt-1 block w-full border border-stone-300 px-2 py-1" /></label>
      <label className="block">Your email<input required type="email" name="email" className="mt-1 block w-full border border-stone-300 px-2 py-1" /></label>
      {state === "error" ? <p className="text-rust-600">Couldn't send. Please try again.</p> : null}
      <button className="rounded-sm bg-forest-800 px-4 py-2 text-white">Send request</button>
    </form>
  );
}
