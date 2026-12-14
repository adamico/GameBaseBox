"use client";

import { useSyncExternalStore } from 'react';

// The flag is read once per page load; changing it needs a reload.
const subscribeToNothing = () => () => {};

/** localStorage key that turns the label on without a URL, e.g. in the Tauri window. */
export const DEBUG_LAYOUT_STORAGE_KEY = 'gbbox_debug_layout';

/**
 * Whether the layout debug flag is set: `?debug=layout` in the URL, or
 * `localStorage.gbbox_debug_layout = '1'`.
 */
function isLayoutDebugFlagSet() {
  try {
    if (new URLSearchParams(window.location.search).getAll('debug').includes('layout')) return true;
    return window.localStorage.getItem(DEBUG_LAYOUT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * The Detail page's layout diagnostics (window size and layout tier).
 * Internal only: it never renders in production, and in development only
 * when the layout debug flag is set.
 */
export function DetailDebugLabel({ label }: { label?: string | null }) {
  // The server snapshot is false, so server and first client render agree.
  const flagSet = useSyncExternalStore(subscribeToNothing, isLayoutDebugFlagSet, () => false);

  if (process.env.NODE_ENV !== 'development' || !flagSet || !label) return null;
  return (
    <div
      data-testid="detail-debug-label"
      className="pointer-events-none absolute right-4 top-24 z-20 rounded-full border border-theme-outline/20 bg-black/45 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-theme-text-muted backdrop-blur-md"
    >
      {label}
    </div>
  );
}
