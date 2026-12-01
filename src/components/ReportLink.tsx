"use client";
import { useState } from "react";
import { api } from "@/lib/env";

export function ReportLink({ targetType, targetId }: { targetType: "review" | "photo" | "campground"; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");
  const [reason, setReason] = useState("inaccurate");
  const [details, setDetails] = useState("");
  if (state === "sent") return <span className="text-xs text-stone-500">Reported — thank you.</span>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-xs text-stone-500 underline">Report</button>;
  return (
    <form
      className="mt-2 flex flex-wrap items-center gap-2 text-xs"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await fetch(api("/reports"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetType, targetId, reason, details }) });
        setState(r.ok ? "sent" : "error");
      }}
    >
      <select value={reason} onChange={(e) => setReason(e.target.value)} className="border border-stone-300 bg-white px-1 py-0.5" aria-label="Reason">
        <option value="inaccurate">Inaccurate</option>
        <option value="inappropriate">Inappropriate</option>
        <option value="copyright">Copyright</option>
        <option value="privacy">Privacy</option>
        <option value="spam">Spam</option>
        <option value="other">Other</option>
      </select>
      <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Details (optional)" className="border border-stone-300 px-1 py-0.5" aria-label="Details" />
      <button className="rounded-sm bg-stone-700 px-2 py-0.5 text-white">Send</button>
      {state === "error" ? <span className="text-rust-600">Couldn't send.</span> : null}
    </form>
  );
}
