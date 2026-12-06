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

// ---- New release while a page stays open (phones keep tabs alive for days) ----
// Every few minutes, and whenever the tab comes back, we compare the app file named in the live index.html
// with the one this page runs. If a newer build is out, the next move to another page is a full load
// instead of an in-app switch, so the member gets the new version without losing anything they typed.
const ENTRY_RE = /\/assets\/index-[\w-]+\.js/;
let newBuildReady = false;

const runningEntry = () =>
  [...document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]')].map((s) => s.src.match(ENTRY_RE)?.[0]).find(Boolean) ?? null;

async function checkForNewBuild() {
  const mine = runningEntry();
  if (!mine || newBuildReady || document.visibilityState !== 'visible') return;
  try {
    const html = await (await fetch('/', { cache: 'no-store', headers: { Accept: 'text/html' } })).text();
    const live = html.match(ENTRY_RE)?.[0];
    if (live && live !== mine) newBuildReady = true;
  } catch {
    /* offline: try again later */
  }
}

export function watchForNewBuild() {
  if (import.meta.env.DEV) return;
  window.setInterval(() => void checkForNewBuild(), 5 * 60_000);
  document.addEventListener('visibilitychange', () => void checkForNewBuild());
  window.addEventListener('focus', () => void checkForNewBuild());
}

/** Call after an in-app page change: if a newer build is out, load this page fresh. */
export function reloadIfNewBuild() {
  if (newBuildReady) window.location.reload();
}
