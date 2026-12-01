export function Prose({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl text-forest-900 sm:text-4xl">{title}</h1>
      {updated ? <p className="mt-2 text-xs text-stone-500">Draft · last updated {updated}</p> : null}
      <div className="mt-6 space-y-4 leading-relaxed text-stone-800 [&_a]:text-alpine-600 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:text-forest-900 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </div>
  );
}
