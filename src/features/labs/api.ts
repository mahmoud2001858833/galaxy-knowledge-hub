import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/**
 * Labs registry + curriculum experiment map (supabase/migrations/20261208090000_lab_experiments.sql).
 * Everyone reads published registry rows, non-rejected curriculum experiments and confirmed links;
 * every write is admin-only in the database (RLS + is_platform_admin).
 */
const db = supabase as unknown as SupabaseClient;

export type LabSubject = 'physics' | 'chemistry' | 'biology' | 'earth' | 'math' | 'engineering';
export type LabKind = '3d' | '2d' | 'html' | 'practical';
export type ExpKind = 'opening' | 'experiment' | 'investigate' | 'activity';

export interface LabExperiment {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  concept: string | null;
  subject: LabSubject;
  grades: number[];
  units: string[];
  kind: LabKind;
  route: string | null;
  html_file: string | null;
  video_url: string | null;
  duration_min: number | null;
  difficulty: 'easy' | 'medium' | 'advanced' | null;
  perf_weight: number;
  offline: boolean;
  quiz_ref: string | null;
  thumbnail_url: string | null;
  aliases: string[];
  is_published: boolean;
  sort_order: number;
}

export interface CurriculumExperiment {
  id: string;
  book_id: string | null;
  subject: Exclude<LabSubject, 'math' | 'engineering'>;
  grade: number;
  semester: number | null;
  unit_no: number | null;
  unit_title: string | null;
  lesson_no: number | null;
  lesson_title: string | null;
  exp_kind: ExpKind;
  exp_no: number | null;
  title: string;
  aim: string | null;
  tools: string[];
  page: number | null;
  confidence: number | null;
  status: 'extracted' | 'reviewed' | 'rejected';
}

export interface ExperimentLink {
  curriculum_experiment_id: string;
  lab_experiment_id: string;
  status: 'suggested' | 'confirmed' | 'rejected';
  score: number | null;
  reason: string | null;
  source: 'ai' | 'admin';
}

export const SUBJECT_LABEL: Record<LabSubject, string> = {
  physics: 'الفيزياء',
  chemistry: 'الكيمياء',
  biology: 'الأحياء',
  earth: 'علوم الأرض والفضاء',
  math: 'الرياضيات',
  engineering: 'الهندسة والتقنية',
};
export const SUBJECT_ORDER: LabSubject[] = ['physics', 'chemistry', 'biology', 'earth', 'math', 'engineering'];

export const GRADE_LABEL: Record<number, string> = {
  7: 'الصف السابع', 8: 'الصف الثامن', 9: 'الصف التاسع', 10: 'الصف العاشر', 11: 'الصف الحادي عشر', 12: 'الصف الثاني عشر',
};
export const gradeLabel = (g: number) => GRADE_LABEL[g] ?? `الصف ${g}`;

/** «تجربة واحدة، تجربتان، 3 تجارب، 11 تجربة» */
export const countExperiments = (n: number) =>
  n === 1 ? 'تجربة واحدة' : n === 2 ? 'تجربتان' : n >= 3 && n <= 10 ? `${n} تجارب` : `${n} تجربة`;

export const KIND_LABEL: Record<LabKind, string> = { '3d': 'ثلاثية الأبعاد', '2d': 'تفاعلية خفيفة', html: 'مختبر تفاعلي', practical: 'تجربة عملية مصوّرة' };

export const expLabel = (e: Pick<CurriculumExperiment, 'exp_kind' | 'exp_no'>) =>
  e.exp_kind === 'opening' ? 'تجربة استهلالية'
    : e.exp_kind === 'investigate' ? 'أستقصي'
    : e.exp_kind === 'activity' ? 'نشاط عملي'
    : e.exp_no ? `التجربة ${e.exp_no}` : 'تجربة';

async function all<T>(q: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}

const BUILT_IN_LAB_EXPERIMENTS: LabExperiment[] = [
  {
    id: 'local-plate-tectonics-3d',
    slug: 'plate-tectonics-3d',
    title: 'نظرية الصفائح التكتونية وكوكب الأرض 3D',
    description:
      'قرّب نحو كوكب الأرض ثلاثي الأبعاد لتتفكك القشرة تلقائياً إلى 10 صفائح صخرية متحركة حول أقطاب أويلر، واستنتج سرعة توسع المحيطات ونوع الحدود الزلزالية.',
    concept: 'نظرية الصفائح التكتونية، توسع قاع المحيط، المغناطيسية القديمة، وصدع البحر الميت التحويلي',
    subject: 'earth',
    grades: [7, 8, 9, 10, 11, 12],
    units: ['الصفائح التكتونية وحركة القارات', 'بنية الأرض وديناميكيتها'],
    kind: '3d',
    route: '/simulation/plate-tectonics',
    html_file: null,
    video_url: null,
    duration_min: 15,
    difficulty: 'medium',
    perf_weight: 2,
    offline: true,
    quiz_ref: null,
    thumbnail_url: null,
    aliases: [
      'الصفائح التكتونية',
      'حركة الصفائح',
      'انجراف القارات',
      'بانجيا',
      'صدع البحر الميت',
      'توسع المحيطات',
      'plate tectonics',
    ],
    is_published: true,
    sort_order: 1,
  },
];

export const fetchLabExperiments = async (): Promise<LabExperiment[]> => {
  const rows = await all<LabExperiment>(
    db.from('lab_experiments').select('*').order('sort_order').order('title')
  );
  const existingSlugs = new Set(rows.map((r) => r.slug));
  const existingRoutes = new Set(rows.map((r) => r.route).filter(Boolean));
  const extras = BUILT_IN_LAB_EXPERIMENTS.filter(
    (b) => !existingSlugs.has(b.slug) && (!b.route || !existingRoutes.has(b.route))
  );
  return [...extras, ...rows];
};

export const fetchCurriculumExperiments = (opts: { includeRejected?: boolean } = {}) => {
  let q = db.from('curriculum_experiments').select('*').order('grade').order('subject').order('semester').order('unit_no').order('page');
  if (!opts.includeRejected) q = q.neq('status', 'rejected');
  return all<CurriculumExperiment>(q.limit(5000));
};

export const fetchLinks = (opts: { confirmedOnly?: boolean } = {}) => {
  let q = db.from('curriculum_experiment_links').select('*');
  if (opts.confirmedOnly) q = q.eq('status', 'confirmed');
  return all<ExperimentLink>(q.limit(10000));
};

// ── admin ───────────────────────────────────────────────────────────────────
async function check<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

export const saveLabExperiment = (row: Partial<LabExperiment> & { slug: string }) =>
  row.id
    ? check(db.from('lab_experiments').update(row).eq('id', row.id).select().single())
    : check(db.from('lab_experiments').insert(row).select().single());

export const updateCurriculumExperiment = (id: string, patch: Partial<CurriculumExperiment>) =>
  check(db.from('curriculum_experiments').update(patch).eq('id', id));

export const decideLink = (curriculumId: string, labId: string, status: ExperimentLink['status'], source: ExperimentLink['source'] = 'ai') =>
  check(
    db.from('curriculum_experiment_links').upsert(
      { curriculum_experiment_id: curriculumId, lab_experiment_id: labId, status, source, decided_at: new Date().toISOString() },
      { onConflict: 'curriculum_experiment_id,lab_experiment_id' },
    ),
  );

export interface ExtractBook {
  id: string;
  title: string;
  grade: number | null;
  semester: number | null;
  subject: CurriculumExperiment['subject'];
  total_pages: number | null;
  experiments: number;
  progress: { status: string; next_page: number; candidate_pages: number | null; found: number; error: string | null } | null;
}
export interface ExtractResult {
  book: { id: string; title: string; grade: number; semester: number | null; subject: string };
  pages_total: number;
  candidate_pages: number[];
  read_pages: number[];
  next_page: number | null;
  done: boolean;
  dry_run: boolean;
  experiments: (Omit<CurriculumExperiment, 'id' | 'status'>)[];
}

// The extraction actions live in the reference-books edge function (the project is at its function limit).
async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('reference-books', { body });
  if (error) {
    // the function's own Arabic message is in the response body
    const ctx = (error as { context?: Response }).context;
    const msg = ctx && typeof ctx.json === 'function' ? await ctx.json().then((j: { error?: string }) => j?.error).catch(() => null) : null;
    throw new Error(msg || error.message);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export const extractApi = {
  books: () => invoke<{ books: ExtractBook[] }>({ action: 'curriculum-books' }).then((r) => r.books),
  extract: (bookId: string, opts: { dryRun?: boolean; fromPage?: number; pages?: number[] } = {}) =>
    invoke<ExtractResult>({ action: 'curriculum-extract', book_id: bookId, dry_run: opts.dryRun, from_page: opts.fromPage, pages: opts.pages }),
  suggestLinks: () => invoke<{ checked: number; suggested: number; remaining: number }>({ action: 'curriculum-suggest-links' }),
};

// ── units index (curriculum_units, migration 20261209110000) ─────────────────
export type UnitSubject =
  | 'physics' | 'chemistry' | 'biology' | 'earth' | 'math' | 'arabic' | 'english' | 'islamic'
  | 'history' | 'geography' | 'computer' | 'finance';

export const UNIT_SUBJECT_LABEL: Record<UnitSubject, string> = {
  physics: 'الفيزياء', chemistry: 'الكيمياء', biology: 'الأحياء', earth: 'علوم الأرض', math: 'الرياضيات',
  arabic: 'اللغة العربية', english: 'اللغة الإنجليزية', islamic: 'التربية الإسلامية', history: 'التاريخ',
  geography: 'الجغرافيا', computer: 'الحاسوب', finance: 'الثقافة المالية',
};

export interface UnitLesson { no: number | null; title: string; page: number | null }
export interface CurriculumUnit {
  book_id: string | null;
  subject: UnitSubject;
  grade: number;
  semester: number | null;
  unit_no: number | null;
  unit_title: string;
  lessons: UnitLesson[];
  page_start: number | null;
  page_end: number | null;
}
export interface UnitsBook {
  id: string; title: string; subject: UnitSubject | null; subject_ar: string | null;
  grade: number | null; semester: number | null; units: number;
}
export interface UnitsResult {
  book: { id: string; title: string; subject: UnitSubject; grade: number; semester: number | null };
  last_page: number | null;
  dry_run: boolean;
  units: CurriculumUnit[];
}

export const unitsApi = {
  books: () => invoke<{ books: UnitsBook[] }>({ action: 'curriculum-units-books' }).then((r) => r.books),
  extract: (bookId: string, opts: { dryRun?: boolean } = {}) =>
    invoke<UnitsResult>({ action: 'curriculum-units', book_id: bookId, dry_run: opts.dryRun }),
};
