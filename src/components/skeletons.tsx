// Loading shapes in the Figma style (Analytics · Loading, 74:2802): a white bordered card with soft muted
// blocks inside. All blocks use `.skeleton`, so they shimmer in step. Each shape matches the real
// component's outer size, which is what keeps the swap to real content free of jumps.

export function Block({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} />;
}

const COLS = ["w-[28%]", "w-[20%]", "w-[16%]", "w-[24%]", "w-[14%]"];

export function TableSkeleton({ rows = 6, label }: { rows?: number; label: string }) {
  return (
    <div className="rounded-[10px] border border-border bg-card" aria-label={label}>
      <div className="flex items-center gap-6 border-b border-border px-4 py-3.5">
        {COLS.map((w, i) => (
          <Block key={i} className={`h-2.5 rounded ${w}`} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-6 border-b border-border px-4 py-4 last:border-b-0">
          {COLS.map((w, j) => (
            <Block key={j} className={`h-3 rounded ${w}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6, cover = "h-28" }: { count?: number; cover?: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
          <Block className={`${cover} w-full`} />
          <div className="flex flex-col gap-3 p-4">
            <Block className="h-4 w-2/3 rounded" />
            <Block className="h-2.5 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Generic page placeholder for routes with no shape of their own: a title, a line, and a few cards. It shows
// the moment a link is clicked, while the route's code and data load.
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6" aria-busy aria-label="Loading">
      <div className="flex flex-col gap-2">
        <Block className="h-6 w-1/4 rounded" />
        <Block className="h-3 w-1/3 rounded" />
      </div>
      <CardGridSkeleton count={3} cover="h-20" />
      <TableSkeleton rows={4} label="Loading" />
    </div>
  );
}
