/**
 * After a deploy, a page that was already open (or a copy kept by the service worker) still points at the
 * previous build's files. Those no longer exist, so opening another page fails to load its code and the
 * screen goes blank. When that happens we reload once to pick up the new build; the guard stops a loop if
 * the reload does not help (then the real error is shown).
 */
const KEY = 'stale-build-reload-at';

export const isChunkLoadError = (e: unknown) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|MIME type|ChunkLoadError|Unable to preload CSS/i.test(
    String((e as { message?: string })?.message ?? e),
  );

/** Reloads the page at most once per minute. Returns true if a reload was started. */
export function reloadForNewBuild(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export function installStaleBuildRecovery() {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadForNewBuild()) event.preventDefault();
  });
}
