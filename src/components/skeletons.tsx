interface TableSkeletonProps {
  rows?: number;
}

export function TabelSkeleton({ rows = 6 }: TableSkeletonProps) {
  // keep placeholders predictable
  const rowCount = Number.isFinite(rows) ? Math.min(20, Math.max(1, Math.floor(rows))) : 6;

  return (
    <>
      <span role="status" className="sr-only">
        Loading tickets...
      </span>

      <div
        aria-busy="true"
        aria-hidden="true"
        className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60"
      >
        <div className="grid grid-cols-12 gap-4 border-b border-slate-800 bg-slate-900 px-4 py-3 text-xs font-medium uppercase">
          <div className="cols-span-2">ID</div>
          <div className="cols-span-4">Title</div>
          <div className="cols-span-2">Priority</div>
          <div className="cols-span-2">Status</div>
          <div className="cols-span-1">Assignee</div>
          <div className="col-span-1 text-rigth">Updated</div>
        </div>

        <div className="divide-y divide-slate-800/70">
          {Array.from({ length: rowCount }, (_, idx) => (
            <div
              key={idx}
              className="grid animate-pulse motion-reduce:animate-none grid-cols-12 items-center gap-4 px-4 py-4"
            >
              <div className="col-span-2 h-4 w-20 rounded bg-slate-800" />

              <div className="col-span-4 space-y-2">
                <div className="h-4 w-5/6 rounded bg-slate-800" />
                <div className="h-3 w-1/3 rounded bg-slate-800/70" />
              </div>

              <div className="col-span-2 h-6 w-16 rounded-full bg-slate-800" />
              <div className="col-span-2 h-8 w-28 rounded-lg bg-slate-800" />
              <div className="col-span-1 h-4 w-20 rounded bg-slate-800" />
              <div className="col-span-1 ml-auto h-4 w-12 rounded bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
