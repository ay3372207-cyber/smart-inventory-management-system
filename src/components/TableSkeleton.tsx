export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="w-full overflow-hidden border border-slate-200 rounded-xl bg-white">
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid gap-4 px-5 py-3.5 items-center" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, colIdx) => (
              <div
                key={colIdx}
                className="h-4 bg-slate-100 rounded animate-pulse"
                style={{ width: colIdx === 0 ? '80%' : colIdx === columns - 1 ? '55%' : '70%' }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
