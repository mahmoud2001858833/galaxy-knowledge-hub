/**
 * Platform-wide performance tier ("وضع الجهاز الخفيف").
 *
 * - `full`: the platform as designed.
 * - `light`: weak device, data saver, or the user prefers reduced motion. Decorative animation
 *   stops (StarField draws once, framer-motion runs reduced), no autoplay video, 3D labs at low quality.
 *
 * The automatic guess can be overridden by the user; the choice is kept in localStorage under
 * `perf-tier` ('light' | 'full'; absent = auto). Use `setPerfTierOverride` from anywhere
 * (e.g. a toggle in the accessibility panel) and `usePerfTier()` inside React.
 */

export type PerfTier = 'full' | 'light';
export type PerfTierOverride = PerfTier | 'auto';

export const PERF_TIER_STORAGE_KEY = 'perf-tier';

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  } catch {
    return false;
  }
}

/** The automatic guess, ignoring any manual override. */
export function detectPerfTier(): PerfTier {
  if (typeof navigator === 'undefined') return 'full';
  const nav = navigator as NavigatorWithHints;
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8; // only Chromium reports it; unknown counts as capable
  const conn = nav.connection;

  if (prefersReducedMotion()) return 'light';
  if (conn?.saveData) return 'light';
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return 'light';
  if (mem <= 2 || cores <= 2) return 'light';
  if (mem <= 4 && cores <= 4) return 'light';
  return 'full';
}

export function readPerfTierOverride(): PerfTierOverride {
  if (typeof window === 'undefined') return 'auto';
  try {
    const v = window.localStorage.getItem(PERF_TIER_STORAGE_KEY);
    return v === 'light' || v === 'full' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

/** The tier in effect right now (override first, then the automatic guess). */
export function getPerfTier(): PerfTier {
  const o = readPerfTierOverride();
  return o === 'auto' ? detectPerfTier() : o;
}

// --- tiny external store so the setter works from anywhere, inside or outside React ---
const listeners = new Set<() => void>();
let snapshot: PerfTier | null = null;
let overrideSnapshot: PerfTierOverride = 'auto';

function recompute() {
  overrideSnapshot = readPerfTierOverride();
  const next = overrideSnapshot === 'auto' ? detectPerfTier() : overrideSnapshot;
  const changed = next !== snapshot;
  snapshot = next;
  if (typeof document !== 'undefined') document.documentElement.dataset.perfTier = next;
  if (changed) listeners.forEach((l) => l());
}

export function getPerfTierSnapshot(): PerfTier {
  if (snapshot === null) recompute();
  return snapshot as PerfTier;
}

/** The stored manual choice ('auto' when none). */
export function getPerfTierOverrideSnapshot(): PerfTierOverride {
  if (snapshot === null) recompute();
  return overrideSnapshot;
}

let watching = false;
export function subscribePerfTier(listener: () => void): () => void {
  listeners.add(listener);
  if (!watching && typeof window !== 'undefined') {
    watching = true;
    try {
      window.matchMedia?.(REDUCED_MOTION_QUERY).addEventListener?.('change', recompute);
    } catch {
      /* old Safari: no change listener, tier stays as first computed */
    }
    window.addEventListener('storage', (e) => {
      if (e.key === PERF_TIER_STORAGE_KEY) recompute();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Manual override: 'light' / 'full' force a tier, 'auto' returns to the automatic guess. */
export function setPerfTierOverride(value: PerfTierOverride): void {
  try {
    if (value === 'auto') window.localStorage.removeItem(PERF_TIER_STORAGE_KEY);
    else window.localStorage.setItem(PERF_TIER_STORAGE_KEY, value);
  } catch {
    /* storage blocked: nothing persisted */
  }
  const before = overrideSnapshot;
  recompute();
  // the tier may stay the same while the stored choice changes (e.g. auto → full on a fast device)
  if (before !== overrideSnapshot) listeners.forEach((l) => l());
}
