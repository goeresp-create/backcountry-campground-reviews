import Link from "next/link";

export function StaticNotice({ what = "Community submissions" }: { what?: string }) {
  return (
    <div className="border border-dashed border-stone-400 bg-cream-100 p-4 text-sm text-stone-700">
      <p>
        <strong className="font-medium">{what} aren't switched on for this preview deployment yet.</strong> The directory is
        published as a fast static site while we set up secure hosting for uploads and moderation.
      </p>
      <p className="mt-1">
        Found an error? See <Link href="/contact/" className="underline">contact & corrections</Link>.
      </p>
    </div>
  );
}
