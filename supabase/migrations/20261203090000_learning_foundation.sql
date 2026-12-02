-- Learning foundation (plan: growth profile, exam tools, bridge v2, challenges).
-- 1) Security: scores can no longer be changed by any caller.
-- 2) schools: one canonical school list; bridge rows get school_id.
-- 3) learning_events: one activity log per student, written only by server functions.

-- ── 1. Security ──────────────────────────────────────────────────────────────

-- adjust_user_score was SECURITY DEFINER with no checks and executable by anon: anyone could set anyone's score.
CREATE OR REPLACE FUNCTION public.adjust_user_score(user_id uuid, points_adjustment integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_platform_admin(auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  UPDATE public.profiles SET score = GREATEST(0, score + points_adjustment) WHERE id = adjust_user_score.user_id;
END $$;
REVOKE ALL ON FUNCTION public.adjust_user_score(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjust_user_score(uuid, integer) TO authenticated;

-- Users may still edit their own profile, but not its counters (only server functions may).
CREATE OR REPLACE FUNCTION public.profiles_protect_counters()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.score := 0; NEW.solved_puzzles := 0; NEW.usage_time := 0;
    ELSE
      NEW.score := OLD.score; NEW.solved_puzzles := OLD.solved_puzzles; NEW.usage_time := OLD.usage_time;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS profiles_protect_counters ON public.profiles;
CREATE TRIGGER profiles_protect_counters BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_protect_counters();

-- ── 2. Schools ───────────────────────────────────────────────────────────────

-- Arabic name key: no harakat/tatweel, unified alef/yaa/taa marbuta, single spaces.
CREATE OR REPLACE FUNCTION public.norm_ar(t text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT btrim(regexp_replace(
    translate(regexp_replace(lower(coalesce(t, '')), '[ً-ٰٟـ]', '', 'g'), 'أإآٱىة', 'اااايه'),
    '\s+', ' ', 'g'))
$$;

CREATE TABLE IF NOT EXISTS public.schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 120),
  name_norm text GENERATED ALWAYS AS (public.norm_ar(name)) STORED UNIQUE,
  directorate text,
  -- false = typed by a user, not yet reviewed by an admin
  verified boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS schools_read ON public.schools;
CREATE POLICY schools_read ON public.schools FOR SELECT TO anon, authenticated USING (active);
DROP POLICY IF EXISTS schools_admin ON public.schools;
CREATE POLICY schools_admin ON public.schools FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

-- 78 schools from src/data/schoolsAndGrades.ts
INSERT INTO public.schools (name, verified) SELECT v.name, true FROM (VALUES
  ('روضة زوبيا التربوية'),
  ('روضة أكاديمية الخطى الواثقة الدولية'),
  ('أكاديمية الخطى الواثقة الدولية'),
  ('روضة أكاديمية أيان الأولى الدولية'),
  ('روضة المستفيد النموذجية'),
  ('روضة أكاديمية سماء المزار الحديثة'),
  ('أكاديمية سما المزار الحديثة'),
  ('روضة طيور المناهل'),
  ('مدرسة أكاديمية أيان الدولية'),
  ('روضة جمعية رحابا الخيرية'),
  ('مدرسة أكاديمية دار الحكمة التربوية'),
  ('روضة أكاديمية دار الحكمة التربوية'),
  ('روضة أبحار التربوية'),
  ('روضة صيته النموذجية'),
  ('روضة صيتة النموذجية'),
  ('عنبة الخاصة'),
  ('روضة باب الصيوان'),
  ('المستفيد النموذجية'),
  ('روضة الطفل الدؤوب'),
  ('طيور المناهل الأساسية'),
  ('روضة السوسنة'),
  ('مدرسة السوسنة'),
  ('روضة حمزة بن عبد المطلب'),
  ('روضة المزار التربوية'),
  ('المزار التربوية الأساسية'),
  ('أبي عبيدة الأساسية'),
  ('روضة أبي عبيدة التربوية الثانية'),
  ('دير يوسف التربوية'),
  ('مدرسة براعم الأمل'),
  ('روضة أبي عبيدة التربوية الأولى'),
  ('روضة دير يوسف التربوية'),
  ('روضة براعم الأمل'),
  ('أم عمارة الأساسية المختلطة'),
  ('لبابة بنت الحارث الأساسية المختلطة'),
  ('دير يوسف الأساسية المختلطة مسائي سوريين'),
  ('خالد بن الوليد س/للبنين'),
  ('خديجة بنت خويلد الأساسية المختلطة'),
  ('عنبة الأساسية للبنين'),
  ('مدرسة فاطمة الزهراء الأساسية المختلطة'),
  ('الرحمة الأساسية المختلطة'),
  ('جحفية الأساسية المؤنثة'),
  ('سراس الأساسية المختلطة'),
  ('خولة بنت الأزور /س مخ'),
  ('حوفا المزار الأساسية للبنين'),
  ('زوبيا الأساسية للبنين'),
  ('دير يوسف الأساسية المختلطة'),
  ('حوفا المزار الثانوية الشاملة للبنين'),
  ('دير يوسف الأساسية للبنين'),
  ('المزار الأساسية للبنين'),
  ('رحابا الأساسية المؤنثة'),
  ('الزعترة الأساسية للبنين'),
  ('عائشة الباعونية الأساسية المختلطة'),
  ('أروى بنت الحارث الأساسية للبنات'),
  ('صمد الأساسية المختلطة'),
  ('عنبة الأساسية للبنات'),
  ('دير يوسف الأساسية للبنات'),
  ('رحابا الأساسية للبنات'),
  ('حوفا المزار الثانوية الشاملة للبنات'),
  ('الزعترة الأساسية المختلطة'),
  ('حبكا الثانوية الشاملة المختلطة'),
  ('جحفية الثانوية للبنين'),
  ('دير يوسف الثانوية الشاملة للبنين'),
  ('اليرموك الأساسية للبنين'),
  ('حبكا الأساسية للبنين'),
  ('زوبيا الثانوية الشاملة للبنين'),
  ('صمد الأساسية للبنين'),
  ('عنبة الثانوية الشاملة للبنين'),
  ('صمد الأساسية للبنات'),
  ('المزار المختلطة للبنات'),
  ('المزار الأساسية للبنات'),
  ('جحفية الثانوية للبنات'),
  ('رحابا الثانوية الشاملة للبنات'),
  ('زوبيا الثانوية الشاملة المختلطة'),
  ('دير يوسف الثانوية الشاملة المختلطة'),
  ('عنبة الثانوية الشاملة للبنات'),
  ('المزار الثانوية الشاملة المختلطة'),
  ('رحابا الثانوية الشاملة للبنين'),
  ('المزار الثانوية الشاملة للبنين')
) AS v(name)
ON CONFLICT (name_norm) DO NOTHING;

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id);
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id);
ALTER TABLE public.parents ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id);

-- Keeps school_id in step with the free-text school_name the bridge forms still send.
CREATE OR REPLACE FUNCTION public.resolve_school_id()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid uuid;
BEGIN
  IF NEW.school_name IS NULL OR btrim(NEW.school_name) = '' THEN NEW.school_id := NULL; RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.school_name IS NOT DISTINCT FROM OLD.school_name AND NEW.school_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  SELECT id INTO sid FROM public.schools WHERE name_norm = public.norm_ar(NEW.school_name);
  IF sid IS NULL THEN
    INSERT INTO public.schools (name) VALUES (btrim(NEW.school_name))
    ON CONFLICT (name_norm) DO UPDATE SET name = public.schools.name
    RETURNING id INTO sid;
  END IF;
  NEW.school_id := sid;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS students_school_id ON public.students;
CREATE TRIGGER students_school_id BEFORE INSERT OR UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.resolve_school_id();
DROP TRIGGER IF EXISTS teachers_school_id ON public.teachers;
CREATE TRIGGER teachers_school_id BEFORE INSERT OR UPDATE ON public.teachers FOR EACH ROW EXECUTE FUNCTION public.resolve_school_id();
DROP TRIGGER IF EXISTS parents_school_id ON public.parents;
CREATE TRIGGER parents_school_id BEFORE INSERT OR UPDATE ON public.parents FOR EACH ROW EXECUTE FUNCTION public.resolve_school_id();
-- Backfill existing rows through the trigger.
UPDATE public.students SET school_name = school_name WHERE school_id IS NULL;
UPDATE public.teachers SET school_name = school_name WHERE school_id IS NULL;
UPDATE public.parents SET school_name = school_name WHERE school_id IS NULL;

-- ── 3. Learning events ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.learning_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('exam_answer', 'puzzle', 'sim_quiz', 'video', 'review', 'challenge', 'assignment')),
  subject text,
  grade text,
  unit text,
  item_ref text,
  correct boolean,
  score real,
  max_score real,
  duration_s int CHECK (duration_s IS NULL OR duration_s BETWEEN 0 AND 86400),
  source_id text,
  -- true = graded on the server (exams, puzzles, challenges); false = self-reported practice
  verified boolean NOT NULL DEFAULT false,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS learning_events_user_time ON public.learning_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS learning_events_user_subject ON public.learning_events (user_id, subject, created_at DESC);
ALTER TABLE public.learning_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS learning_events_own_read ON public.learning_events;
CREATE POLICY learning_events_own_read ON public.learning_events FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin(auth.uid()));
-- No insert/update policies: rows come only from SECURITY DEFINER functions and edge functions.

-- Practice the browser grades itself (simulation quizzes, videos, reviews). Never awards points.
CREATE OR REPLACE FUNCTION public.log_practice_events(events jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  e jsonb;
  n int := 0;
  recent int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '42501'; END IF;
  IF jsonb_typeof(events) <> 'array' OR jsonb_array_length(events) > 50 THEN
    RAISE EXCEPTION 'events must be an array of at most 50' USING ERRCODE = '22023';
  END IF;
  SELECT count(*) INTO recent FROM public.learning_events
    WHERE user_id = uid AND NOT verified AND created_at > now() - interval '10 minutes';
  IF recent + jsonb_array_length(events) > 300 THEN
    RAISE EXCEPTION 'too many events' USING ERRCODE = '54000';
  END IF;
  FOR e IN SELECT * FROM jsonb_array_elements(events) LOOP
    IF e->>'kind' NOT IN ('sim_quiz', 'video', 'review') THEN CONTINUE; END IF;
    INSERT INTO public.learning_events (user_id, kind, subject, unit, item_ref, correct, duration_s, source_id, verified, meta)
    VALUES (
      uid, e->>'kind',
      left(e->>'subject', 60), left(e->>'unit', 200), left(e->>'item_ref', 300),
      CASE WHEN jsonb_typeof(e->'correct') = 'boolean' THEN (e->>'correct')::boolean END,
      CASE WHEN jsonb_typeof(e->'duration_s') = 'number' THEN LEAST(GREATEST((e->>'duration_s')::numeric, 0), 14400)::int END,
      left(e->>'source_id', 300), false,
      CASE WHEN jsonb_typeof(e->'meta') = 'object' AND length((e->'meta')::text) <= 2000 THEN e->'meta' ELSE '{}'::jsonb END
    );
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.log_practice_events(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_practice_events(jsonb) TO authenticated;

-- Puzzles are graded here, once per puzzle per user; the speed bonus is capped at the puzzle's points.
CREATE OR REPLACE FUNCTION public.solve_puzzle(p_puzzle_id uuid, p_answer text, p_bonus integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  pz record;
  prev record;
  ok boolean;
  pts int := 0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '42501'; END IF;
  SELECT id, subject, points, correct_answer INTO pz FROM public.subject_puzzles WHERE id = p_puzzle_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'puzzle not found' USING ERRCODE = 'P0002'; END IF;

  SELECT is_correct INTO prev FROM public.user_solved_puzzles WHERE user_id = uid AND puzzle_id = p_puzzle_id;
  IF FOUND THEN
    RETURN jsonb_build_object('correct', prev.is_correct, 'points', 0, 'already', true);
  END IF;

  ok := btrim(coalesce(p_answer, '')) = btrim(pz.correct_answer);
  IF ok THEN pts := coalesce(pz.points, 0) + LEAST(GREATEST(coalesce(p_bonus, 0), 0), coalesce(pz.points, 0)); END IF;

  INSERT INTO public.user_solved_puzzles (user_id, puzzle_id, subject, is_correct) VALUES (uid, pz.id, pz.subject, ok);
  IF ok THEN
    UPDATE public.profiles SET score = GREATEST(0, coalesce(score, 0) + pts), solved_puzzles = coalesce(solved_puzzles, 0) + 1
      WHERE id = uid;
  END IF;
  INSERT INTO public.learning_events (user_id, kind, subject, item_ref, correct, score, max_score, source_id, verified)
  VALUES (uid, 'puzzle', pz.subject, pz.id::text, ok, pts, coalesce(pz.points, 0) * 2, pz.id::text, true);

  RETURN jsonb_build_object('correct', ok, 'points', pts, 'already', false);
END $$;
REVOKE ALL ON FUNCTION public.solve_puzzle(uuid, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.solve_puzzle(uuid, text, integer) TO authenticated;

-- Puzzle attempts are now written only by solve_puzzle (it is SECURITY DEFINER).
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_solved_puzzles' AND cmd = 'INSERT' LOOP
    EXECUTE format('DROP POLICY %I ON public.user_solved_puzzles', p.policyname);
  END LOOP;
END $$;
