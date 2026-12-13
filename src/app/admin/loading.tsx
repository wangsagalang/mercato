export default function AdminLoading() {
  return (
    <div>
      <div className="h-2.5 w-24 animate-pulse bg-line" />
      <div className="mt-3 h-8 w-64 animate-pulse bg-line/80" />
      <div className="mt-2 h-2.5 w-96 max-w-full animate-pulse bg-line/70" />
      <div className="mt-6 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-surface px-4 py-4">
            <div className="h-2 w-16 animate-pulse bg-line" />
            <div className="mt-3 h-6 w-14 animate-pulse bg-line/80" />
          </div>
        ))}
      </div>
      <div className="mt-6 h-[260px] animate-pulse border border-line bg-surface" />
      <p className="mt-3 text-[11.5px] text-muted">Memuat panel admin…</p>
    </div>
  );
}
