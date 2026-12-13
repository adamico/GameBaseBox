"use client";

/**
 * The Detail page's layout diagnostics (window size and layout tier).
 * Internal only: it renders in development builds and never in production.
 */
export function DetailDebugLabel({ label }: { label?: string | null }) {
  if (process.env.NODE_ENV !== 'development' || !label) return null;
  return (
    <div
      data-testid="detail-debug-label"
      className="pointer-events-none absolute right-4 top-24 z-20 rounded-full border border-theme-outline/20 bg-black/45 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-theme-text-muted backdrop-blur-md"
    >
      {label}
    </div>
  );
}
