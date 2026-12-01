import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl text-forest-900">Off trail</h1>
      <p className="mt-3 text-stone-600">We couldn't find that page.</p>
      <Link href="/campgrounds/" className="mt-6 inline-block underline">Browse all campgrounds</Link>
    </div>
  );
}
