/** Placeholder bars shown while a page loads. Announced once to screen readers. */
export function Skeleton({ rows, label }: { rows: number; label: string }) {
  return (
    <div aria-busy="true" className="space-y-6">
      <p className="sr-only" role="status">
        {label}
      </p>
      <div
        aria-hidden="true"
        className="h-8 w-48 animate-pulse rounded-lg bg-line/70"
      />
      <div
        aria-hidden="true"
        className="h-20 animate-pulse rounded-xl bg-line/50"
      />
      <div aria-hidden="true" className="space-y-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-line/40" />
        ))}
      </div>
    </div>
  );
}
