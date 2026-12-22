import { useCallback, useState } from 'react';

/**
 * State kept in this browser under `afaq-btec:<key>`. `parse` receives whatever was stored and returns a
 * valid value, or null to use `initial`, so an old or damaged entry can never break a tool.
 */
export function useStored<T>(key: string, initial: T | (() => T), parse: (raw: unknown) => T | null) {
  const full = `afaq-btec:${key}`;
  const [value, setValue] = useState<T>(() => {
    const start = () => (typeof initial === 'function' ? (initial as () => T)() : initial);
    try {
      const text = localStorage.getItem(full);
      return text === null ? start() : parse(JSON.parse(text)) ?? start();
    } catch { return start(); }
  });
  const set = useCallback((next: T | ((v: T) => T)) => {
    setValue((v) => {
      const n = typeof next === 'function' ? (next as (v: T) => T)(v) : next;
      try { localStorage.setItem(full, JSON.stringify(n)); } catch { /* full or blocked: keep it for this visit */ }
      return n;
    });
  }, [full]);
  return [value, set] as const;
}
