-- curriculum_units: the units (and their lessons) of every student book, read by AI from the book's table of
-- contents (reference-books action curriculum-units). The subject pages use it to show grade → subject → unit;
-- they fall back to the units in curriculum_experiments for a book with no rows here.
--
-- subject keys follow reference_books.subject:
--   الفيزياء physics · الكيمياء chemistry · الأحياء biology · علوم الأرض earth · الرياضيات math · اللغة العربية arabic
--   اللغة الإنجليزية english · التربية الإسلامية islamic · التاريخ history · الجغرافيا geography · الحاسوب computer
--   الثقافة المالية finance
-- lessons: [{ "no": int|null, "title": text, "page": int|null }], titles as printed (the English book in English).
-- unit_no is the book's own number (books that number units across both semesters keep that numbering).
-- Re-reading a book replaces its 'extracted' rows; rows an admin marked reviewed or rejected stay.
--
-- Read: everyone sees rows that are not rejected (anon policies never call is_platform_admin, which anon
-- cannot execute). Write: platform admins only, as for curriculum_experiments.

CREATE TABLE IF NOT EXISTS public.curriculum_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid REFERENCES public.reference_books(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (subject IN ('physics','chemistry','biology','earth','math','arabic','english',
    'islamic','history','geography','computer','finance')),
  grade int NOT NULL CHECK (grade BETWEEN 7 AND 12),
  semester int CHECK (semester IN (1, 2)),
  unit_no int,
  unit_title text NOT NULL,
  lessons jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(lessons) = 'array'),
  page_start int,
  page_end int,
  status text NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted','reviewed','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT curriculum_units_book_unit_key UNIQUE NULLS NOT DISTINCT (book_id, semester, unit_no, unit_title)
);

CREATE INDEX IF NOT EXISTS curriculum_units_grade_idx ON public.curriculum_units (grade, subject, semester, unit_no);

ALTER TABLE public.curriculum_units ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.curriculum_units FROM anon, authenticated;
GRANT SELECT ON public.curriculum_units TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.curriculum_units TO authenticated;

DROP POLICY IF EXISTS curriculum_units_read_anon ON public.curriculum_units;
CREATE POLICY curriculum_units_read_anon ON public.curriculum_units FOR SELECT TO anon
  USING (status <> 'rejected');
DROP POLICY IF EXISTS curriculum_units_read ON public.curriculum_units;
CREATE POLICY curriculum_units_read ON public.curriculum_units FOR SELECT TO authenticated
  USING (status <> 'rejected' OR public.is_platform_admin(auth.uid()));
DROP POLICY IF EXISTS curriculum_units_admin ON public.curriculum_units;
CREATE POLICY curriculum_units_admin ON public.curriculum_units FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));
