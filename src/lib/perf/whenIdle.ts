import { useEffect, useState } from 'react';

/** Runs `cb` once the browser is idle (or after `timeout` ms at the latest). Returns a cancel function. */
export function whenIdle(cb: () => void, timeout = 2500): () => void {
  if (typeof window === 'undefined') return () => {};
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(cb, { timeout });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(cb, Math.min(timeout, 1200));
  return () => window.clearTimeout(id);
}

/** false on first render, true once the page has loaded and the browser is idle. */
export function useIdleReady(timeout = 2500): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancel = () => {};
    const start = () => {
      cancel = whenIdle(() => setReady(true), timeout);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      cancel();
    };
  }, [timeout]);
  return ready;
}
