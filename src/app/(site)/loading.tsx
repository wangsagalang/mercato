export default function SiteLoading() {
  return (
    <div className="container-page py-10">
      <div className="h-3 w-28 animate-pulse bg-line" />
      <div className="mt-4 h-10 w-2/3 animate-pulse bg-line/80" />
      <div className="mt-3 h-3 w-1/2 animate-pulse bg-line/70" />
      <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-surface px-4 py-6">
            <div className="h-2 w-20 animate-pulse bg-line" />
            <div className="mt-4 h-7 w-16 animate-pulse bg-line/80" />
          </div>
        ))}
      </div>
      <div className="mt-6 h-[320px] animate-pulse border border-line bg-surface" />
      <p className="mt-4 text-[11px] text-muted">Memuat data pasar…</p>
    </div>
  );
}
