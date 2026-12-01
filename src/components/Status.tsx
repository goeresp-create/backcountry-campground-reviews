import type { FactStatus } from "@/lib/types";
import { STATUS_HELP, STATUS_LABEL } from "@/lib/format";

const STYLE: Record<FactStatus, string> = {
  confirmed: "bg-forest-100 text-forest-800 border-forest-600/30",
  reported: "bg-alpine-100 text-alpine-600 border-alpine-600/30",
  not_available: "bg-cream-200 text-stone-700 border-stone-400/50",
  unknown: "bg-transparent text-stone-500 border-stone-300 border-dashed",
  conflicting: "bg-rust-100 text-rust-600 border-rust-600/30",
};

export function StatusPill({ status, className = "" }: { status: FactStatus; className?: string }) {
  return (
    <span
      title={STATUS_HELP[status]}
      className={`inline-flex items-center whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${STYLE[status]} ${className}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function StatusLegend() {
  return (
    <dl className="grid gap-2 text-xs text-stone-600 sm:grid-cols-2">
      {(Object.keys(STATUS_LABEL) as FactStatus[]).map((s) => (
        <div key={s} className="flex items-start gap-2">
          <dt><StatusPill status={s} /></dt>
          <dd>{STATUS_HELP[s]}</dd>
        </div>
      ))}
    </dl>
  );
}
