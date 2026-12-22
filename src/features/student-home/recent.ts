import { CORE_SECTIONS, type PlatformPage } from '@/config/platformSections';
import { SIMULATION_PAGES } from '@/components/admin-brain/simulationPages';

/**
 * «تابع من حيث توقفت»: the last learning pages this student opened, kept in this browser only and
 * per account (school computers are shared). Only pages listed here are remembered: lessons, labs,
 * exams and study tools; never sign-in, admin, messages or counselling pages.
 */
export interface RecentPage { path: string; title: string; at: number }

const MAX = 6;
/** A page counts as opened after this long, so passing through a page does not replace the real last one. */
export const DWELL_MS = 8000;
const key = (uid: string) => `afaq:recent:${uid}`;

const NEVER = new Set(['/join', '/growth', '/psychological-guide', '/subjects']);
/** Lists of tools: useful for their icon, but the tool itself is the page to come back to. */
const LISTS = new Set(['/science-tools', '/english-tools']);
const HUBS = new Set(['/scientific-simulations', '/scientific-simulations-hub', '/experiments-section', '/experiments', '/simulations']);
const SECTIONS = CORE_SECTIONS.filter((s) => ['learn', 'exams', 'labs', 'tools'].includes(s.id));
const PAGES = new Map<string, PlatformPage>(
  SECTIONS.flatMap((s) => s.pages)
    .filter((p) => !NEVER.has(p.path) && !SECTIONS.some((s) => s.path === p.path))
    .map((p) => [p.path, p]),
);
const LABS = new Map(
  SIMULATION_PAGES.filter((p) => !HUBS.has(p.path))
    .map((p) => [p.path.toLowerCase(), p.title.replace(/^تجربة:\s*/, '').replace(/\s*\([^()]*\)\s*$/, '').trim()]),
);
/** Pages with an id in the path; their name comes from the page's own title. */
const DETAIL = /^\/(subjects\/[^/]+\/[^/]+|(science|english|islamic)-tools\/[^/]+|btec\/(it|art)\/tools\/[^/]+|btec\/it\/units\/[^/]+|simulation\/.+)$/;

export const cleanPath = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

/** The registered page at this path or above it (for its icon). */
export function pageFor(path: string): PlatformPage | undefined {
  return PAGES.get(path) ?? PAGES.get(`/${path.split('/')[1]}`);
}
export const isLab = (path: string) => path.startsWith('/simulation/') || LABS.has(path.toLowerCase());

/** The name to remember a page by, or null when it is not a page to come back to. */
export function recentTitle(pathname: string, documentTitle: string): string | null {
  const path = cleanPath(pathname);
  if (LISTS.has(path)) return null;
  const known = PAGES.get(path)?.title ?? LABS.get(path.toLowerCase());
  if (known) return known;
  if (!DETAIL.test(path)) return null;
  const own = documentTitle.split('|')[0].replace(/:\s*أداة تفاعلية.*$/, '').trim();
  return own && own !== 'آفاق العلم' ? own : null;
}

export function readRecent(uid: string): RecentPage[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(key(uid)) ?? '[]');
    if (!Array.isArray(rows)) return [];
    return rows.filter((r): r is RecentPage =>
      !!r && typeof r.path === 'string' && /^\/(?!\/)/.test(r.path) && typeof r.title === 'string' && typeof r.at === 'number');
  } catch { return []; }
}

export function rememberPage(uid: string, page: RecentPage) {
  try {
    localStorage.setItem(key(uid), JSON.stringify([page, ...readRecent(uid).filter((r) => r.path !== page.path)].slice(0, MAX)));
  } catch { /* storage full or blocked: the home page just has nothing to continue */ }
}
