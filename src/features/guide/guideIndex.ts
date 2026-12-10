import { HOME_FUTURE_PROJECTS, HOME_SECTIONS, PLATFORM_TOOLS } from '@/config/platformSections';
import { fetchLabExperiments, SUBJECT_LABEL, gradeLabel } from '@/features/labs/api';

/**
 * The corner guide's map of the platform. Built only from config the site itself renders (HOME_SECTIONS, PLATFORM_TOOLS,
 * HOME_FUTURE_PROJECTS) plus published lab experiments from `lab_experiments`, so every link it offers is a real page.
 */
export interface GuideLink {
  title: string;
  path: string;
  description: string;
  group: string;
  /** extra words to match on (subject names, grades…) */
  keywords?: string;
}

const EXTRA: GuideLink[] = [
  { title: 'الصفحة الرئيسية', path: '/', description: 'كل أقسام المنصة السبعة والمشاريع المستقبلية', group: 'عام' },
  { title: 'من نحن', path: '/about', description: 'تعريف المنصة، الفيلمان، أهدافنا ومصادرنا والتواصل', group: 'عام', keywords: 'عن المنصة فيديو فيلم تواصل' },
  { title: 'ملفي الشخصي', path: '/profile', description: 'نقاطك وسلسلة أيامك وملف النمو والألغاز والتحديات', group: 'عام', keywords: 'حسابي بروفايل تقدمي علاماتي' },
  { title: 'المواد الدراسية', path: '/subjects', description: 'اختر مادتك وصفك وشوف وحدات كتابك وتجاربها وأدواتها', group: 'التعلّم', keywords: 'درس دروس منهاج كتاب مادة' },
  { title: 'المساعد الأردني', path: '/jordanian-assistant', description: 'اسأل عن أي درس وتحصل على شرح من كتاب وزارة التربية', group: 'التعلّم', keywords: 'شرح درس سؤال كتاب الوزارة' },
  { title: 'مسابقة الأفكار', path: '/idea-competition', description: 'سجّل فكرتك وشارك بالمسابقة', group: 'عام', keywords: 'مسابقة فكرة مشروع' },
];

const SECTION_KEYWORDS: Record<string, string> = {
  experiments: 'تجربة تجارب مختبر محاكاة ثلاثي الابعاد 3d',
  scientific: 'فيزياء كيمياء احياء رياضيات علوم',
  literary: 'عربي انجليزي اسلامية نحو صرف بلاغة كتابة تعبير',
  bridge: 'معلم ولي امر واجب واجبات رسائل منتدى',
  ai: 'ذكاء اصطناعي روبوت روبوتات قلق توتر نفسي',
  btec: 'بيتك برمجة كود فن رسم تصميم',
  organize: 'جدول تنظيم وقت مذاكرة دراسة مراجعة بومودورو نسيان',
};

export function staticGuideIndex(): GuideLink[] {
  const out: GuideLink[] = [...EXTRA];
  for (const s of HOME_SECTIONS) {
    out.push({ title: s.title, path: s.path, description: s.tagline, group: 'الأقسام', keywords: SECTION_KEYWORDS[s.id] });
    for (const g of s.groups) for (const p of g.pages) out.push({ title: p.title, path: p.path, description: p.description, group: s.title, keywords: SECTION_KEYWORDS[s.id] });
  }
  for (const p of PLATFORM_TOOLS) out.push({ title: p.title, path: p.path, description: p.description, group: 'أدوات المنصة' });
  for (const p of HOME_FUTURE_PROJECTS) out.push({ title: p.title, path: p.path, description: p.description, group: 'مشاريع مستقبلية' });
  // one entry per path (the first, most specific wording wins)
  const seen = new Set<string>();
  return out.filter((l) => (seen.has(l.path) ? false : (seen.add(l.path), true)));
}

let labsPromise: Promise<GuideLink[]> | null = null;
/** Published experiments that open a page on this site. Cached for the session; empty on failure. */
export function labGuideIndex(): Promise<GuideLink[]> {
  labsPromise ??= fetchLabExperiments()
    .then((rows) => rows
      .filter((e) => e.is_published && e.route && e.route.startsWith('/'))
      .map((e) => ({
        title: e.title,
        path: e.route as string,
        description: e.description || e.concept || '',
        group: `تجربة ${SUBJECT_LABEL[e.subject] ?? ''}`.trim(),
        keywords: [SUBJECT_LABEL[e.subject], ...e.grades.map(gradeLabel), ...(e.aliases ?? []), e.concept ?? ''].join(' '),
      })))
    .catch(() => []);
  return labsPromise;
}

/** Arabic-aware normalisation: no diacritics/tatweel, unified alef/ya/ta marbuta, lower-case latin. */
export const normalizeAr = (s: string) => s
  .toLowerCase()
  .replace(/[ً-ْٰـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');

const STOP = new Set(['في', 'من', 'على', 'عن', 'الى', 'الي', 'او', 'و', 'هل', 'شو', 'وين', 'كيف', 'بدي', 'اريد', 'افتح', 'انا', 'لي', 'ممكن', 'صفحه', 'قسم', 'اللي', 'هاي', 'هذا', 'هذه', 'يا', 'عندي', 'ابغى', 'اشي']);

const tokens = (s: string) => normalizeAr(s).split(/[^\p{L}\p{N}]+/u)
  .map((w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w))
  .filter((w) => w.length > 1 && !STOP.has(w));

/** Best matching pages for a free-text question. */
export function searchGuide(query: string, index: GuideLink[], limit = 3): GuideLink[] {
  const q = tokens(query);
  if (!q.length) return [];
  const scored = index.map((l) => {
    const title = normalizeAr(l.title);
    const rest = normalizeAr(`${l.description} ${l.keywords ?? ''} ${l.group}`);
    let score = 0;
    for (const w of q) {
      if (title.includes(w)) score += 3;
      else if (rest.includes(w)) score += 1;
    }
    return { l, score };
  });
  return scored.filter((x) => x.score >= 2).sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.l);
}

/** The page the student is on: exact path, else the longest matching prefix. */
export function currentPage(pathname: string, index: GuideLink[]): GuideLink | null {
  const clean = (p: string) => p.split(/[?#]/)[0];
  let best: GuideLink | null = null;
  for (const l of index) {
    const p = clean(l.path);
    if (p === pathname) return l;
    if (p !== '/' && pathname.startsWith(`${p}/`) && (!best || p.length > clean(best.path).length)) best = l;
  }
  return best;
}

/** Is this a path the guide may link to? (in the index, or under a page that is) */
export const isKnownPath = (path: string, index: GuideLink[]) =>
  index.some((l) => { const p = l.path.split(/[?#]/)[0]; return l.path === path || p === path.split(/[?#]/)[0]; });
