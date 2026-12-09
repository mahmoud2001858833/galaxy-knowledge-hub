/**
 * One login across afaqalilm.com (آفاق العلم) and its platforms (future / mudam / khuta / bayan
 * .afaqalilm.com). The names still say "althrow": that was the old domain (now gone), and the
 * exported names are kept so the copies in the platform repos stay drop-in replacements.
 *
 * This file is copied as-is into each platform's repo (keep it dependency-free); the copy in the
 * main repo (src/integrations/supabase/althrowAuth.ts) is the reference version.
 *
 * - althrowCookieStorage(): auth storage for supabase-js. On *.afaqalilm.com the session lives in a
 *   cookie on .afaqalilm.com (split into chunks, a session is larger than one cookie), so signing in
 *   on any of the sites signs you in on all of them, and signing out signs you out of all of them.
 *   Anywhere else (localhost, Vercel previews) it is plain localStorage.
 * - signInViaAlthrow(): sends the visitor to www.afaqalilm.com/sso, which signs them in (if needed) and
 *   returns them with a one-time token; consumeSsoToken() turns that token into a session. That
 *   round trip is what makes previews and localhost work, where the cookie cannot be shared.
 */

type Storage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export const ALTHROW_MAIN_SITE = 'https://www.afaqalilm.com';
const BASE_DOMAIN = 'afaqalilm.com';
const COOKIE_DOMAIN = `.${BASE_DOMAIN}`;
const CHUNK = 3000; // encoded chars per cookie: stays under the 4 KB per-cookie limit with attributes
const MAX_CHUNKS = 8;
const MAX_AGE = 400 * 24 * 60 * 60; // browsers cap cookies at 400 days

export function isAlthrowHost(host = typeof location !== 'undefined' ? location.hostname : ''): boolean {
  return host === BASE_DOMAIN || host.endsWith(COOKIE_DOMAIN);
}

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  for (const part of document.cookie.split('; ')) {
    if (part.startsWith(prefix)) return part.slice(prefix.length);
  }
  return null;
}

function writeCookie(name: string, value: string, maxAge: number) {
  document.cookie = `${name}=${value}; Domain=${COOKIE_DOMAIN}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`;
}

function cookieGet(key: string): string | null {
  const whole = readCookie(key);
  if (whole !== null) return decodeURIComponent(whole);
  let out = '';
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const c = readCookie(`${key}.${i}`);
    if (c === null) break;
    out += c;
  }
  return out ? decodeURIComponent(out) : null;
}

function cookieRemove(key: string) {
  writeCookie(key, '', 0);
  for (let i = 0; i < MAX_CHUNKS; i++) {
    if (readCookie(`${key}.${i}`) !== null) writeCookie(`${key}.${i}`, '', 0);
  }
}

function cookieSet(key: string, value: string) {
  const encoded = encodeURIComponent(value);
  cookieRemove(key);
  if (encoded.length <= CHUNK) {
    writeCookie(key, encoded, MAX_AGE);
    return;
  }
  const n = Math.ceil(encoded.length / CHUNK);
  if (n > MAX_CHUNKS) throw new Error('auth session too large for cookies');
  for (let i = 0; i < n; i++) writeCookie(`${key}.${i}`, encoded.slice(i * CHUNK, (i + 1) * CHUNK), MAX_AGE);
}

/** supabase-js `auth.storage` for every afaqalilm.com site. Safe to call during SSR (returns undefined). */
export function althrowCookieStorage(): Storage | undefined {
  if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  if (!isAlthrowHost()) return window.localStorage;
  return {
    getItem(key) {
      const v = cookieGet(key);
      if (v !== null) return v;
      // a session saved by the old localStorage-only client moves into the shared cookie once
      const old = window.localStorage.getItem(key);
      if (old !== null) {
        try {
          cookieSet(key, old);
          window.localStorage.removeItem(key);
        } catch { /* keep using it from localStorage */ }
      }
      return old;
    },
    setItem(key, value) {
      try {
        cookieSet(key, value);
        window.localStorage.removeItem(key);
      } catch {
        window.localStorage.setItem(key, value);
      }
    },
    removeItem(key) {
      cookieRemove(key);
      window.localStorage.removeItem(key);
    },
  };
}

/** Go sign in on www.afaqalilm.com and come back here (or to `returnTo`) already signed in. */
export function signInViaAlthrow(returnTo?: string) {
  const to = returnTo ?? (window.location.href.split('#')[0] || window.location.href);
  window.location.assign(`${ALTHROW_MAIN_SITE}/sso?to=${encodeURIComponent(to)}`);
}

type AuthClient = {
  auth: {
    verifyOtp: (p: { token_hash: string; type: 'magiclink' }) => Promise<{ error: { message: string } | null }>;
  };
};

/** Call once at startup: if the URL carries #sso_token=… from www.afaqalilm.com/sso, sign in with it.
 * Returns true when a session was created. The token is removed from the address bar either way. */
export async function consumeSsoToken(supabase: AuthClient): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const m = /(?:^#|&)sso_token=([^&]+)/.exec(window.location.hash);
  if (!m?.[1]) return false;
  const tokenHash = decodeURIComponent(m[1]);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
  if (error) console.warn('althrow sso:', error.message);
  return !error;
}
