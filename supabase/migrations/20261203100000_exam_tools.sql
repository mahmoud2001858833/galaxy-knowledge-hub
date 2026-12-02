-- Teacher exam tools (plan phase 1): a 6-digit join code per open exam, per-question results per
-- submission (for item analysis and the growth profile), manual grading, and the student's account.

-- ── Join code ────────────────────────────────────────────────────────────────
ALTER TABLE public.online_exams ADD COLUMN IF NOT EXISTS join_code text CHECK (join_code ~ '^[0-9]{6}$');
CREATE UNIQUE INDEX IF NOT EXISTS online_exams_join_code_open
  ON public.online_exams (join_code) WHERE is_active AND join_code IS NOT NULL;

-- A code no other open exam uses.
CREATE OR REPLACE FUNCTION public.new_exam_join_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text;
BEGIN
  LOOP
    c := lpad((floor(random() * 1000000))::int::text, 6, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.online_exams WHERE join_code = c AND is_active);
  END LOOP;
  RETURN c;
END $$;
REVOKE ALL ON FUNCTION public.new_exam_join_code() FROM PUBLIC, anon, authenticated;

-- New exams get a code; a reopened exam whose code was taken meanwhile gets a fresh one.
CREATE OR REPLACE FUNCTION public.online_exams_join_code()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_active AND (NEW.join_code IS NULL OR EXISTS (
      SELECT 1 FROM public.online_exams WHERE join_code = NEW.join_code AND is_active AND id <> NEW.id)) THEN
    NEW.join_code := public.new_exam_join_code();
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS online_exams_join_code ON public.online_exams;
CREATE TRIGGER online_exams_join_code BEFORE INSERT OR UPDATE OF is_active, join_code ON public.online_exams
  FOR EACH ROW EXECUTE FUNCTION public.online_exams_join_code();
UPDATE public.online_exams SET join_code = public.new_exam_join_code() WHERE is_active AND join_code IS NULL;

-- Students type the code on /join; this returns the exam link token (open exams only).
CREATE OR REPLACE FUNCTION public.resolve_exam_code(p_code text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT token FROM public.online_exams
  WHERE join_code = btrim(p_code) AND is_active AND btrim(p_code) ~ '^[0-9]{6}$'
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.resolve_exam_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_exam_code(text) TO anon, authenticated;

-- ── Submissions ──────────────────────────────────────────────────────────────
ALTER TABLE public.online_exam_submissions
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- {question id: "correct" | "wrong" | "manual" | "blank"}, filled by the online-exam function
  ADD COLUMN IF NOT EXISTS results jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- {question id: 0..1} given by the teacher for short-answer and essay questions
  ADD COLUMN IF NOT EXISTS manual_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- auto_score + manual scores, once nothing is left to grade
  ADD COLUMN IF NOT EXISTS final_score real,
  ADD COLUMN IF NOT EXISTS graded_at timestamptz;
CREATE INDEX IF NOT EXISTS online_exam_submissions_user ON public.online_exam_submissions (exam_id, user_id);
UPDATE public.online_exam_submissions SET final_score = auto_score WHERE final_score IS NULL AND manual_pending = 0;
