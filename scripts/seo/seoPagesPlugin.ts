/**
 * Build-time SEO pages for the single-page app.
 *
 * Every route used to be served the same index.html, so crawlers that don't run JavaScript (and every
 * link preview: WhatsApp, Facebook, X, Telegram) saw the home page's title and description on all URLs.
 * After the build this plugin writes `dist/<path>/index.html` for each public page in
 * `src/config/seoPages.ts` and each simulation in `SIMULATION_PAGES`: the same app shell, with that
 * page's title, description, canonical URL, Open Graph tags, breadcrumb structured data and a short
 * text fallback inside #root (React replaces it on load). Vercel serves these files before the SPA
 * rewrite. It also writes `dist/sitemap.xml` from the same list, so the sitemap can't drift.
 *
 * Paths are checked against App.tsx: a path that is missing, redirects (<Navigate>) or needs sign-in
 * (AuthGuard) fails the build instead of shipping a wrong sitemap entry.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { SEO_PAGES, btecUnitDescription, simulationDescription, type SeoPage } from '../../src/config/seoPages';
import { BTEC_UNITS } from '../../src/features/btec/units';
import { BTEC_TOOL_LIST, BTEC_TRACKS, btecToolPath } from '../../src/features/btec-lab/catalog';
import { SIMULATION_PAGES } from '../../src/components/admin-brain/simulationPages';

const SITE = 'https://www.afaqalilm.com';
const SITE_NAME = 'آفاق العلم';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

interface RouteInfo { pattern: RegExp; redirect: boolean; auth: boolean; raw: string }

/** Reads `path: '…'` entries from App.tsx with the few lines after each (its element). */
function readRoutes(appFile: string): RouteInfo[] {
  const lines = fs.readFileSync(appFile, 'utf8').split('\n');
  const out: RouteInfo[] = [];
  lines.forEach((line, i) => {
    const m = line.match(/path:\s*['"]([^'"]+)['"]/);
    if (!m) return;
    const block = lines.slice(i, i + 4).join('\n');
    const raw = m[1].replace(/^\//, '');
    const rx = raw
      .split('/')
      .map((seg) => (seg.startsWith(':') ? (seg.endsWith('?') ? '(?:/[^/]+)?' : '/[^/]+') : '/' + seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      .join('');
    out.push({
      pattern: new RegExp('^' + rx + '$'),
      redirect: /<Navigate\b/.test(block),
      auth: /<AuthGuard>/.test(block),
      raw,
    });
  });
  return out;
}

function checkPath(p: string, routes: RouteInfo[]): string | null {
  // Exact routes win over parameter routes (React Router ranks them the same way).
  const exact = routes.find((r) => r.raw === p.slice(1));
  const r = exact ?? routes.find((x) => x.pattern.test(p));
  if (!r) return 'no route in App.tsx';
  if (r.redirect) return 'redirects (<Navigate>)';
  if (r.auth) return 'needs sign-in (AuthGuard)';
  return null;
}

interface BuiltPage extends SeoPage { kind: 'page' | 'simulation' }

function buildList(): BuiltPage[] {
  const pages: BuiltPage[] = SEO_PAGES.map((p) => ({ ...p, kind: 'page' }));
  for (const u of BTEC_UNITS) {
    pages.push({
      kind: 'page', path: `/btec/it/units/${u.id}`, title: `${u.title} (BTEC المستوى ${u.level === 2 ? 'الثاني' : 'الثالث'}، الوحدة ${u.n})`,
      description: btecUnitDescription(u.title, u.en, u.level), parent: '/btec/information-technology', priority: 0.6,
    });
  }
  for (const t of BTEC_TOOL_LIST) {
    pages.push({ kind: 'page', path: btecToolPath(t), title: `${t.title} | ${BTEC_TRACKS[t.track].title}`, description: t.seo, parent: BTEC_TRACKS[t.track].tools, priority: 0.6 });
  }
  const seen = new Set(pages.map((p) => p.path));
  for (const s of SIMULATION_PAGES) {
    if (seen.has(s.path)) continue;
    // Drop machine-spelled English like « (L H C) » left over from the generated list.
    const name = s.title.replace(/^تجربة:\s*/, '').replace(/\s*\((?:[A-Z] )+[A-Z]\)\s*$/, '').trim();
    const ar = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
    seen.add(s.path);
    pages.push({
      kind: 'simulation',
      path: s.path,
      title: `${name}: محاكاة تفاعلية`,
      description: simulationDescription(ar),
      parent: '/labs',
      priority: 0.6,
    });
  }
  return pages;
}

function crumbs(page: BuiltPage, byPath: Map<string, BuiltPage>) {
  const chain: { name: string; path: string }[] = [];
  let cur: BuiltPage | undefined = page;
  const guard = new Set<string>();
  while (cur && !guard.has(cur.path)) {
    guard.add(cur.path);
    chain.unshift({ name: cur.title.replace(/:.*$/, ''), path: cur.path });
    cur = cur.parent ? byPath.get(cur.parent) : undefined;
  }
  chain.unshift({ name: SITE_NAME, path: '/' });
  return chain;
}

function renderPage(shell: string, page: BuiltPage, byPath: Map<string, BuiltPage>, all: BuiltPage[]): string {
  const url = SITE + page.path;
  const fullTitle = `${page.title} | ${SITE_NAME}`;
  const T = esc(fullTitle);
  const D = esc(page.description);
  const chain = crumbs(page, byPath);

  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${T}</title>`)
    .replace(/(<meta[^>]*name="description"[^>]*content=")[^"]*(")/, `$1${D}$2`)
    .replace(/(<link[^>]*rel="canonical"[^>]*href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<link rel="alternate" hreflang="[^"]+" href=")[^"]*(")/g, `$1${url}$2`)
    .replace(/(<meta[^>]*property="og:url"[^>]*content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta[^>]*property="og:title"[^>]*content=")[^"]*(")/, `$1${T}$2`)
    .replace(/(<meta[^>]*property="og:description"[^>]*content=")[^"]*(")/, `$1${D}$2`)
    .replace(/(<meta[^>]*property="og:image:alt"[^>]*content=")[^"]*(")/, `$1${esc(page.title)}$2`)
    .replace(/(<meta[^>]*name="twitter:title"[^>]*content=")[^"]*(")/, `$1${T}$2`)
    .replace(/(<meta[^>]*name="twitter:description"[^>]*content=")[^"]*(")/, `$1${D}$2`);

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': page.kind === 'simulation' ? ['WebPage', 'LearningResource'] : 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: fullTitle,
        description: page.description,
        inLanguage: 'ar',
        isPartOf: { '@id': `${SITE}/#website` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        ...(page.kind === 'simulation'
          ? { learningResourceType: 'Simulation', isAccessibleForFree: true, educationalUse: 'تجربة تفاعلية' }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: chain.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.path })),
      },
    ],
  };
  html = html.replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);

  // Text fallback inside #root: what a crawler without JavaScript reads. React replaces it on load.
  const children = all.filter((p) => p.parent === page.path && p.kind === 'page').slice(0, 12);
  const siblings = page.kind === 'simulation'
    ? all.filter((p) => p.kind === 'simulation' && p.path !== page.path).slice(0, 8)
    : [];
  const link = (p: { path: string; title: string }) => `<a href="${p.path}">${esc(p.title.replace(/:.*$/, ''))}</a>`;
  const nav = [...children, ...siblings].map(link).join(' · ');
  const bc = chain.map((c) => `<a href="${c.path}">${esc(c.name)}</a>`).join(' › ');
  const main = `<main dir="rtl" lang="ar" style="max-width:760px;margin:64px auto;padding:0 20px;font-family:Cairo,system-ui,sans-serif;color:#1c2b33;line-height:1.8">
        <nav aria-label="مسار الصفحة" style="font-size:14px;margin:0 0 12px">${bc}</nav>
        <h1 style="font-size:36px;margin:0 0 8px">${esc(page.title)}</h1>
        <p style="margin:0 0 16px">${D}</p>${nav ? `\n        <nav aria-label="صفحات ذات صلة">${nav}</nav>` : ''}
      </main>`;
  html = html.replace(/<main dir="rtl"[\s\S]*?<\/main>/, main);
  return html;
}

function sitemap(pages: BuiltPage[], today: string): string {
  const entry = (loc: string, priority: number, image?: string) =>
    `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority.toFixed(1)}</priority>${
      image ? `\n    <image:image><image:loc>${image}</image:loc></image:image>` : ''
    }\n  </url>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- Generated at build time by scripts/seo/seoPagesPlugin.ts from src/config/seoPages.ts and SIMULATION_PAGES. -->',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    entry(`${SITE}/`, 1, `${SITE}/brand/afaq/og-image.jpg`),
    ...pages.map((p) => entry(SITE + p.path, p.priority ?? 0.5)),
    entry(`${SITE}/khuta/`, 0.7),
    entry(`${SITE}/bayan/`, 0.7),
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * `/labs` must reach `dist/labs/index.html`: Vercel only does that through an explicit rewrite placed
 * before the SPA catch-all (the same way `/khuta` and `/bayan` are wired). This keeps one rewrite per
 * SEO page in vercel.json. Locally it updates the file; on Vercel (where it is too late to change the
 * routing) it fails the build if the file is out of date, so the mismatch can't reach production.
 */
const KEEP = new Set(['/khuta', '/khuta/', '/bayan', '/bayan/']);
function syncVercelRewrites(root: string, paths: string[]) {
  const file = path.join(root, 'vercel.json');
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rewrites: { source: string; destination: string }[] = cfg.rewrites ?? [];
  const isGenerated = (r: { source: string; destination: string }) =>
    !KEEP.has(r.source) && r.destination === `${r.source}/index.html`;
  const others = rewrites.filter((r) => !isGenerated(r));
  const catchAllAt = others.findIndex((r) => r.destination === '/index.html');
  const generated = paths.map((p) => ({ source: p, destination: `${p}/index.html` }));
  const next = catchAllAt === -1 ? [...others, ...generated] : [...others.slice(0, catchAllAt), ...generated, ...others.slice(catchAllAt)];
  if (JSON.stringify(next) === JSON.stringify(rewrites)) return;
  if (process.env.VERCEL) {
    throw new Error('[afaq-seo-pages] vercel.json rewrites are out of date: run `npm run build` locally and commit vercel.json.');
  }
  cfg.rewrites = next;
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
  console.log(`[afaq-seo-pages] vercel.json: ${generated.length} page rewrites updated (commit this file).`);
}

export function seoPagesPlugin(): Plugin {
  let outDir = 'dist';
  let root = process.cwd();
  return {
    name: 'afaq-seo-pages',
    apply: 'build',
    configResolved(c) {
      root = c.root;
      outDir = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const routes = readRoutes(path.join(root, 'src/App.tsx'));
      const all = buildList();
      const bad: string[] = [];
      const pages = all.filter((p) => {
        const why = checkPath(p.path, routes);
        if (!why) return true;
        // Curated pages must be right; simulations from the admin list are skipped quietly when they redirect.
        if (p.kind === 'page') bad.push(`${p.path}: ${why}`);
        return false;
      });
      if (bad.length) throw new Error(`[afaq-seo-pages] fix src/config/seoPages.ts:\n  ${bad.join('\n  ')}`);

      const shellFile = path.join(outDir, 'index.html');
      const shell = fs.readFileSync(shellFile, 'utf8');
      const byPath = new Map(pages.map((p) => [p.path, p]));
      for (const p of pages) {
        const dir = path.join(outDir, p.path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderPage(shell, p, byPath, pages));
      }
      const today = new Date().toISOString().slice(0, 10);
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap(pages, today));
      syncVercelRewrites(root, pages.map((p) => p.path));
      console.log(`[afaq-seo-pages] ${pages.length} pages + sitemap.xml (${all.length - pages.length} simulation redirects skipped)`);
    },
  };
}
