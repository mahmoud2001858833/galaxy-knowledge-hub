-- Labs by grade + curriculum experiment map (plan phase 4).
--
-- * lab_experiments: ONE registry of every simulation / lab page on the platform. It replaces the four
--   hand-written catalogs (ExperimentsSection, ScientificSimulations, ScientificSimulationsHub,
--   admin-brain/simulationPages); /labs reads it, admins add and edit rows from the admin panel.
--   Seeded by 20261208090100_lab_experiments_seed.sql.
-- * curriculum_experiments: the experiments printed in the Jordanian student books (grades 9–12 now,
--   lower grades when their books are uploaded), extracted page by page from reference_book_chunks by
--   the edge function curriculum-experiments-extract and reviewed by an admin.
-- * curriculum_extract_books: extraction progress per book (the admin panel resumes from next_page).
-- * curriculum_experiment_links: curriculum experiment ↔ registry entry. The AI only SUGGESTS a link;
--   an admin confirms it. A confirmed link adds the book's grade and unit to the registry entry.
-- * lab_curriculum_gaps: curriculum experiments with no confirmed simulation = what to build next.
--
-- Visitors (anon: no is_platform_admin execute grant, so their policies never call it) and signed-in
-- users read published registry rows, non-rejected curriculum experiments and confirmed links
-- (that is what /labs shows); only is_platform_admin can write anything.

-- ── registry ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.lab_experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  description text,
  concept text,
  subject text NOT NULL CHECK (subject IN ('physics', 'chemistry', 'biology', 'earth', 'math', 'engineering')),
  -- school grades (1–12) this experiment is for; empty = enrichment beyond the school curriculum
  grades smallint[] NOT NULL DEFAULT '{}' CHECK (grades <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[]),
  -- curriculum unit keys '<subject>-g<grade>-s<semester>-u<unit>', filled when a curriculum link is confirmed
  units text[] NOT NULL DEFAULT '{}',
  -- 3d = three.js page, 2d = canvas/SVG page, html = self-contained file in public/simulations,
  -- practical = a real hands-on experiment shown as a video / steps (route or video_url)
  kind text NOT NULL CHECK (kind IN ('3d', '2d', 'html', 'practical')),
  route text CHECK (route IS NULL OR route ~ '^/'),
  html_file text,
  video_url text,
  duration_min smallint CHECK (duration_min IS NULL OR duration_min BETWEEN 1 AND 240),
  difficulty text CHECK (difficulty IN ('easy', 'medium', 'advanced')),
  -- 1 light (fine on a weak phone) · 2 medium · 3 heavy (WebGL); /labs "light only" filter uses it
  perf_weight smallint NOT NULL DEFAULT 1 CHECK (perf_weight BETWEEN 1 AND 3),
  offline boolean NOT NULL DEFAULT false,
  -- where the comprehension quiz lives: 'builtin' (inside the page) or a quiz id
  quiz_ref text,
  thumbnail_url text,
  aliases text[] NOT NULL DEFAULT '{}',
  sources text[] NOT NULL DEFAULT '{}',
  is_published boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CHECK (route IS NOT NULL OR video_url IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS lab_experiments_subject_idx ON public.lab_experiments (subject);
CREATE INDEX IF NOT EXISTS lab_experiments_grades_idx ON public.lab_experiments USING gin (grades);

-- ── curriculum experiments (from the books) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS public.curriculum_experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid REFERENCES public.reference_books(id) ON DELETE SET NULL,
  subject text NOT NULL CHECK (subject IN ('physics', 'chemistry', 'biology', 'earth')),
  grade smallint NOT NULL CHECK (grade BETWEEN 1 AND 12),
  semester smallint CHECK (semester IN (1, 2)),
  unit_no smallint CHECK (unit_no IS NULL OR unit_no BETWEEN 1 AND 20),
  unit_title text,
  lesson_no smallint CHECK (lesson_no IS NULL OR lesson_no BETWEEN 1 AND 20),
  lesson_title text,
  -- opening = «تجربة استهلالية», experiment = «التجربة 2», investigate = «أستقصي», activity = other hands-on
  exp_kind text NOT NULL DEFAULT 'experiment' CHECK (exp_kind IN ('opening', 'experiment', 'investigate', 'activity')),
  exp_no smallint,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  aim text,
  tools text[] NOT NULL DEFAULT '{}',
  page smallint CHECK (page IS NULL OR page > 0),
  confidence real CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  status text NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted', 'reviewed', 'rejected')),
  -- set when the AI matcher has looked at it (even when it found no simulation), so it is not re-sent
  match_checked_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_id, page, title)
);
CREATE INDEX IF NOT EXISTS curriculum_experiments_grade_idx ON public.curriculum_experiments (grade, subject, semester, unit_no);

CREATE TABLE IF NOT EXISTS public.curriculum_extract_books (
  book_id uuid PRIMARY KEY REFERENCES public.reference_books(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'done', 'failed')),
  pages_total int,
  candidate_pages int,
  next_page int NOT NULL DEFAULT 0,
  found int NOT NULL DEFAULT 0,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.curriculum_experiment_links (
  curriculum_experiment_id uuid NOT NULL REFERENCES public.curriculum_experiments(id) ON DELETE CASCADE,
  lab_experiment_id uuid NOT NULL REFERENCES public.lab_experiments(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested', 'confirmed', 'rejected')),
  score real CHECK (score IS NULL OR score BETWEEN 0 AND 1),
  reason text,
  source text NOT NULL DEFAULT 'ai' CHECK (source IN ('ai', 'admin')),
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (curriculum_experiment_id, lab_experiment_id)
);
CREATE INDEX IF NOT EXISTS curriculum_experiment_links_lab_idx ON public.curriculum_experiment_links (lab_experiment_id);

-- ── updated_at ──────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.labs_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS lab_experiments_touch ON public.lab_experiments;
CREATE TRIGGER lab_experiments_touch BEFORE UPDATE ON public.lab_experiments
  FOR EACH ROW EXECUTE FUNCTION public.labs_touch_updated_at();
DROP TRIGGER IF EXISTS curriculum_experiments_touch ON public.curriculum_experiments;
CREATE TRIGGER curriculum_experiments_touch BEFORE UPDATE ON public.curriculum_experiments
  FOR EACH ROW EXECUTE FUNCTION public.labs_touch_updated_at();
DROP TRIGGER IF EXISTS curriculum_extract_books_touch ON public.curriculum_extract_books;
CREATE TRIGGER curriculum_extract_books_touch BEFORE UPDATE ON public.curriculum_extract_books
  FOR EACH ROW EXECUTE FUNCTION public.labs_touch_updated_at();

-- ── a confirmed link teaches the registry its grade and unit ────────────────
CREATE OR REPLACE FUNCTION public.labs_link_confirmed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cx public.curriculum_experiments%ROWTYPE;
  unit_key text;
BEGIN
  IF NEW.status <> 'confirmed' OR (TG_OP = 'UPDATE' AND OLD.status = 'confirmed') THEN
    RETURN NEW;
  END IF;
  SELECT * INTO cx FROM public.curriculum_experiments WHERE id = NEW.curriculum_experiment_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  unit_key := CASE WHEN cx.unit_no IS NULL THEN NULL
    ELSE format('%s-g%s-s%s-u%s', cx.subject, cx.grade, coalesce(cx.semester, 0), cx.unit_no) END;
  UPDATE public.lab_experiments e SET
    grades = (SELECT array_agg(DISTINCT g ORDER BY g) FROM unnest(e.grades || cx.grade) g),
    units = CASE WHEN unit_key IS NULL OR unit_key = ANY (e.units) THEN e.units ELSE e.units || unit_key END
  WHERE e.id = NEW.lab_experiment_id;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.labs_link_confirmed() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS curriculum_experiment_links_confirmed ON public.curriculum_experiment_links;
CREATE TRIGGER curriculum_experiment_links_confirmed AFTER INSERT OR UPDATE OF status ON public.curriculum_experiment_links
  FOR EACH ROW EXECUTE FUNCTION public.labs_link_confirmed();

-- ── row level security ──────────────────────────────────────────────────────
ALTER TABLE public.lab_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_extract_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_experiment_links ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.lab_experiments, public.curriculum_experiments, public.curriculum_extract_books,
  public.curriculum_experiment_links FROM anon, authenticated;
GRANT SELECT ON public.lab_experiments, public.curriculum_experiments, public.curriculum_experiment_links TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.lab_experiments, public.curriculum_experiments, public.curriculum_experiment_links TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.curriculum_extract_books TO authenticated;

DROP POLICY IF EXISTS lab_experiments_read_anon ON public.lab_experiments;
CREATE POLICY lab_experiments_read_anon ON public.lab_experiments FOR SELECT TO anon
  USING (is_published);
DROP POLICY IF EXISTS lab_experiments_read ON public.lab_experiments;
CREATE POLICY lab_experiments_read ON public.lab_experiments FOR SELECT TO authenticated
  USING (is_published OR public.is_platform_admin(auth.uid()));
DROP POLICY IF EXISTS lab_experiments_admin ON public.lab_experiments;
CREATE POLICY lab_experiments_admin ON public.lab_experiments FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

DROP POLICY IF EXISTS curriculum_experiments_read_anon ON public.curriculum_experiments;
CREATE POLICY curriculum_experiments_read_anon ON public.curriculum_experiments FOR SELECT TO anon
  USING (status <> 'rejected');
DROP POLICY IF EXISTS curriculum_experiments_read ON public.curriculum_experiments;
CREATE POLICY curriculum_experiments_read ON public.curriculum_experiments FOR SELECT TO authenticated
  USING (status <> 'rejected' OR public.is_platform_admin(auth.uid()));
DROP POLICY IF EXISTS curriculum_experiments_admin ON public.curriculum_experiments;
CREATE POLICY curriculum_experiments_admin ON public.curriculum_experiments FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

DROP POLICY IF EXISTS curriculum_extract_books_admin ON public.curriculum_extract_books;
CREATE POLICY curriculum_extract_books_admin ON public.curriculum_extract_books FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

DROP POLICY IF EXISTS curriculum_experiment_links_read_anon ON public.curriculum_experiment_links;
CREATE POLICY curriculum_experiment_links_read_anon ON public.curriculum_experiment_links FOR SELECT TO anon
  USING (status = 'confirmed');
DROP POLICY IF EXISTS curriculum_experiment_links_read ON public.curriculum_experiment_links;
CREATE POLICY curriculum_experiment_links_read ON public.curriculum_experiment_links FOR SELECT TO authenticated
  USING (status = 'confirmed' OR public.is_platform_admin(auth.uid()));
DROP POLICY IF EXISTS curriculum_experiment_links_admin ON public.curriculum_experiment_links;
CREATE POLICY curriculum_experiment_links_admin ON public.curriculum_experiment_links FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

-- ── gap report ──────────────────────────────────────────────────────────────
-- Curriculum experiments with no confirmed simulation. priority: Tawjihi (12) first, then 11, 10, 9…;
-- has_suggestion = the AI proposed a simulation an admin has not decided on yet.
CREATE OR REPLACE VIEW public.lab_curriculum_gaps WITH (security_invoker = true) AS
SELECT
  cx.id, cx.subject, cx.grade, cx.semester, cx.unit_no, cx.unit_title, cx.lesson_title,
  cx.exp_kind, cx.exp_no, cx.title, cx.tools, cx.page, cx.book_id, cx.status,
  EXISTS (SELECT 1 FROM public.curriculum_experiment_links l
          WHERE l.curriculum_experiment_id = cx.id AND l.status = 'suggested') AS has_suggestion,
  (13 - cx.grade) * 10 + CASE cx.exp_kind WHEN 'experiment' THEN 0 WHEN 'opening' THEN 1 ELSE 2 END AS priority
FROM public.curriculum_experiments cx
WHERE cx.status <> 'rejected'
  AND NOT EXISTS (SELECT 1 FROM public.curriculum_experiment_links l
                  WHERE l.curriculum_experiment_id = cx.id AND l.status = 'confirmed');
REVOKE ALL ON public.lab_curriculum_gaps FROM anon;
GRANT SELECT ON public.lab_curriculum_gaps TO authenticated;
