"use client";
import Link from "next/link";
import { toggleCompare, toggleSaved, useCompare, useSaved } from "@/lib/local";
import { Icon } from "./Icon";

const base = "inline-flex items-center gap-1.5 rounded-sm px-4 py-2 text-sm";
const variants = {
  dark: "border border-cream-100/50 text-cream-50 hover:bg-white/10",
  light: "border border-stone-300 bg-white text-stone-800 hover:border-forest-600",
};

export function SaveButton({ slug, name, variant = "light" }: { slug: string; name: string; variant?: keyof typeof variants }) {
  const saved = useSaved().some((s) => s.slug === slug);
  return (
    <button type="button" onClick={() => toggleSaved(slug, name)} aria-pressed={saved} className={`${base} ${variants[variant]}`}>
      <Icon name={saved ? "bookmarkFilled" : "bookmark"} className="h-4 w-4" />
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function CompareButton({ slug, variant = "light" }: { slug: string; variant?: keyof typeof variants }) {
  const list = useCompare();
  const on = list.includes(slug);
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={() => toggleCompare(slug)} aria-pressed={on} className={`${base} ${variants[variant]}`}>
        <Icon name={on ? "check" : "compare"} className="h-4 w-4" />
        {on ? "In comparison" : "Compare"}
      </button>
      {on && list.length > 1 ? (
        <Link href={`/compare/?c=${list.join(",")}`} className={variant === "dark" ? "text-sm text-cream-50 underline" : "text-sm text-alpine-600 underline"}>
          Compare {list.length} →
        </Link>
      ) : null}
    </span>
  );
}
