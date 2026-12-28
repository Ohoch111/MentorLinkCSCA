interface PageSkeletonProps {
  maxWidth?: "max-w-3xl" | "max-w-4xl" | "max-w-5xl";
  cards?: number;
  withTable?: boolean;
}

export function PageSkeleton({
  maxWidth = "max-w-3xl",
  cards = 3,
  withTable = false,
}: PageSkeletonProps) {
  return (
    <main className={`mx-auto ${maxWidth} animate-pulse space-y-6 px-4 py-8`} aria-busy="true">
      <div className="space-y-2 border-b border-slate-200 pb-4">
        <div className="h-7 w-48 rounded-lg bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded bg-slate-100" />
      </div>

      <div className="space-y-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="h-20 rounded-xl border border-slate-200 bg-slate-50" />
        ))}
      </div>

      {withTable && (
        <div className="h-64 rounded-xl border border-slate-200 bg-slate-50" />
      )}
    </main>
  );
}
