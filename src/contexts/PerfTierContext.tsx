import React, { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  getPerfTierOverrideSnapshot,
  getPerfTierSnapshot,
  setPerfTierOverride,
  subscribePerfTier,
  type PerfTier,
  type PerfTierOverride,
} from '@/lib/perf/perfTier';

export type { PerfTier, PerfTierOverride };
export { setPerfTierOverride };

export interface PerfTierValue {
  tier: PerfTier;
  isLight: boolean;
  /** 'auto' when no manual choice is stored. */
  override: PerfTierOverride;
  setOverride: (value: PerfTierOverride) => void;
}

const serverTier = (): PerfTier => 'full';
const serverOverride = (): PerfTierOverride => 'auto';

function usePerfTierStore(): PerfTierValue {
  const tier = useSyncExternalStore(subscribePerfTier, getPerfTierSnapshot, serverTier);
  const override = useSyncExternalStore(subscribePerfTier, getPerfTierOverrideSnapshot, serverOverride);
  return useMemo(
    () => ({ tier, isLight: tier === 'light', override, setOverride: setPerfTierOverride }),
    [tier, override],
  );
}

const PerfTierContext = createContext<PerfTierValue | null>(null);

/**
 * Provides the platform performance tier and drives framer-motion: in the light tier every
 * motion component runs with reduced motion (opacity only, no transforms/layout animation).
 */
export const PerfTierProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = usePerfTierStore();
  return (
    <PerfTierContext.Provider value={value}>
      <MotionConfig reducedMotion={value.isLight ? 'always' : 'never'}>{children}</MotionConfig>
    </PerfTierContext.Provider>
  );
};

/** Current tier and the manual setter. Works outside the provider too (shared store). */
export function usePerfTier(): PerfTierValue {
  const ctx = useContext(PerfTierContext);
  const store = usePerfTierStore();
  return ctx ?? store;
}
