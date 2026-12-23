// Keeps the phone's screen on while guiding: when it turns off, the browser stops the camera.

type Sentinel = { release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void };

/**
 * Hold the screen on until the returned function is called. The browser drops the lock whenever the
 * page is hidden, so it is taken again when the page comes back. `onUnavailable` runs once if the
 * phone refuses (old browser, battery saver).
 */
export function keepScreenOn(onUnavailable: () => void): () => void {
  let lock: Sentinel | null = null;
  let stopped = false;
  let told = false;
  let asking = false;
  const fail = () => { if (!told && !stopped) { told = true; onUnavailable(); } };
  const take = async () => {
    if (stopped || lock || asking || document.hidden) return;
    const api = (navigator as { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock;
    if (!api) { fail(); return; }
    asking = true;
    try {
      const got = await api.request('screen');
      if (stopped) { void got.release().catch(() => {}); return; }
      lock = got;
      got.addEventListener('release', () => { lock = null; });
    } catch {
      if (!document.hidden) fail();
    } finally {
      asking = false;
    }
  };
  const onVisible = () => { void take(); };
  document.addEventListener('visibilitychange', onVisible);
  void take();
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', onVisible);
    void lock?.release().catch(() => {});
    lock = null;
  };
}
