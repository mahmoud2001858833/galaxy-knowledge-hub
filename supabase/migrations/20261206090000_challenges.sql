-- Phase 4: challenges between students, sections and schools.
--
-- Kinds:
--   weekly         one per subject each week (Saturday → Friday, Amman time), 10 timed questions from subject_puzzles
--   school_league  one per month, 15 mixed questions; schools ranked by the average of their best N students
--   class_duel     a teacher's challenge for one grade at their school, sections ranked the same way
--
-- Grading happens here only: questions (with the right answers) live in challenge_questions, which no
-- client can read; challenge_start returns them without answers, challenge_submit grades. One attempt per
-- student per challenge. Right answers are shown only after the challenge ends (challenge_review), so
-- they cannot be passed around while it is open. Names on every board: first name + family initial.

-- ── tables ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('weekly', 'school_league', 'class_duel')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  subject text,
  grade text,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,
  sections text[],
  source text NOT NULL DEFAULT 'puzzles' CHECK (source IN ('puzzles', 'bank')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  time_limit_s int NOT NULL CHECK (time_limit_s BETWEEN 60 AND 3600),
  question_count int NOT NULL DEFAULT 0,
  top_n int NOT NULL DEFAULT 5 CHECK (top_n BETWEEN 1 AND 50),
  season text NOT NULL DEFAULT to_char(now() AT TIME ZONE 'Asia/Amman', 'YYYY-MM'),
  entries_count int NOT NULL DEFAULT 0,
  last_entry_at timestamptz,
  finalized_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (kind <> 'class_duel' OR (school_id IS NOT NULL AND grade IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS challenges_open ON public.challenges (ends_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS challenges_weekly_one ON public.challenges (subject, starts_at) WHERE kind = 'weekly';
CREATE UNIQUE INDEX IF NOT EXISTS challenges_league_one ON public.challenges (starts_at) WHERE kind = 'school_league';

CREATE TABLE IF NOT EXISTS public.challenge_questions (
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  idx int NOT NULL,
  question text NOT NULL,
  options text[] NOT NULL CHECK (array_length(options, 1) BETWEEN 2 AND 6),
  correct_index int NOT NULL,
  explanation text,
  subject text,
  PRIMARY KEY (challenge_id, idx),
  CHECK (correct_index >= 0 AND correct_index < array_length(options, 1))
);

CREATE TABLE IF NOT EXISTS public.challenge_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  answers int[],
  correct int NOT NULL DEFAULT 0,
  total int NOT NULL DEFAULT 0,
  time_used_s int,
  score int NOT NULL DEFAULT 0,
  late boolean NOT NULL DEFAULT false,
  -- where the student stood when they played (boards stay stable if they move later)
  school_id uuid,
  school_name text,
  grade text,
  section text,
  UNIQUE (challenge_id, user_id)
);
CREATE INDEX IF NOT EXISTS challenge_entries_board ON public.challenge_entries (challenge_id, score DESC, time_used_s) WHERE submitted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS challenge_entries_user ON public.challenge_entries (user_id, submitted_at DESC);

CREATE TABLE IF NOT EXISTS public.student_badges (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge text NOT NULL CHECK (badge IN ('first_challenge', 'perfect', 'five_challenges', 'podium', 'champion')),
  challenge_id uuid REFERENCES public.challenges(id) ON DELETE SET NULL,
  awarded_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS student_badges_once ON public.student_badges (user_id, badge, coalesce(challenge_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ── helpers ──────────────────────────────────────────────────────────────────
-- «محمد أحمد الخطيب» → «محمد خ.». Only a real name is shown: the student's registered name, else the
-- profile's full name. Usernames are never shown: almost all of them are the email's local part (set at
-- sign-up, sometimes with a suffix), so anyone without a real name shows as «مشارك».
CREATE OR REPLACE FUNCTION public.challenge_public_name(p_user uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  nm text;
  parts text[];
  fam text;
BEGIN
  nm := coalesce(
    (SELECT nullif(btrim(student_name), '') FROM public.students WHERE user_id = p_user LIMIT 1),
    (SELECT nullif(btrim(full_name), '') FROM public.profiles WHERE id = p_user));
  IF nm IS NULL OR position('@' IN nm) > 0 THEN RETURN 'مشارك'; END IF;
  parts := regexp_split_to_array(regexp_replace(nm, '\s+', ' ', 'g'), ' ');
  IF array_length(parts, 1) = 1 THEN RETURN parts[1]; END IF;
  -- family initial without the article: «الخطيب» → «خ»
  fam := parts[array_length(parts, 1)];
  IF fam LIKE 'ال%' AND char_length(fam) > 3 THEN fam := substr(fam, 3); END IF;
  -- «عبد الله» / «أبو …» stay with the first name
  IF parts[1] IN ('عبد', 'أبو', 'ابو') AND array_length(parts, 1) >= 3 THEN
    RETURN parts[1] || ' ' || parts[2] || ' ' || left(fam, 1) || '.';
  END IF;
  RETURN parts[1] || ' ' || left(fam, 1) || '.';
END $$;
REVOKE ALL ON FUNCTION public.challenge_public_name(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.challenge_can_play(p_challenge uuid, p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.challenges c
    WHERE c.id = p_challenge AND (
      c.kind IN ('weekly', 'school_league')
      OR EXISTS (SELECT 1 FROM public.students s
                 WHERE s.user_id = p_user AND s.school_id = c.school_id AND s.grade = c.grade
                   AND (c.sections IS NULL OR cardinality(c.sections) = 0 OR s.section = ANY (c.sections)))));
$$;
REVOKE ALL ON FUNCTION public.challenge_can_play(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.challenge_can_view(p_challenge uuid, p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.challenge_can_play(p_challenge, p_user)
    OR public.is_platform_admin(p_user)
    OR EXISTS (SELECT 1 FROM public.challenges c WHERE c.id = p_challenge AND (
         c.created_by = p_user
         OR EXISTS (SELECT 1 FROM public.teachers t WHERE t.user_id = p_user AND t.school_id = c.school_id)));
$$;
GRANT EXECUTE ON FUNCTION public.challenge_can_view(uuid, uuid) TO authenticated;

-- ── row security ─────────────────────────────────────────────────────────────
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS challenges_read ON public.challenges;
CREATE POLICY challenges_read ON public.challenges FOR SELECT TO authenticated
  USING (public.challenge_can_view(id, auth.uid()));
-- challenge_questions: no policies at all (answers never leave the database except via challenge_review).
DROP POLICY IF EXISTS challenge_entries_own ON public.challenge_entries;
CREATE POLICY challenge_entries_own ON public.challenge_entries FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin(auth.uid()));
DROP POLICY IF EXISTS student_badges_own ON public.student_badges;
CREATE POLICY student_badges_own ON public.student_badges FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin(auth.uid()));
REVOKE INSERT, UPDATE, DELETE ON public.challenges, public.challenge_questions, public.challenge_entries, public.student_badges FROM anon, authenticated;
REVOKE ALL ON public.challenge_questions FROM anon, authenticated;

-- ── listing ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.challenge_list()
RETURNS TABLE (id uuid, kind text, title text, subject text, grade text, school_name text, sections text[],
               starts_at timestamptz, ends_at timestamptz, time_limit_s int, question_count int, entries_count int,
               mine boolean, can_play boolean, my_status text, my_score int, my_correct int, my_total int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind, c.title, c.subject, c.grade, sc.name, c.sections, c.starts_at, c.ends_at, c.time_limit_s,
         c.question_count, c.entries_count, c.created_by = auth.uid(),
         public.challenge_can_play(c.id, auth.uid()),
         CASE WHEN e.submitted_at IS NOT NULL THEN 'done' WHEN e.id IS NOT NULL THEN 'started' ELSE 'new' END,
         e.score, e.correct, e.total
  FROM public.challenges c
  LEFT JOIN public.schools sc ON sc.id = c.school_id
  LEFT JOIN public.challenge_entries e ON e.challenge_id = c.id AND e.user_id = auth.uid()
  WHERE auth.uid() IS NOT NULL
    AND c.ends_at > now() - interval '45 days'
    AND c.starts_at <= now() + interval '1 day'
    AND public.challenge_can_view(c.id, auth.uid())
  ORDER BY (c.ends_at > now()) DESC, c.ends_at DESC
  LIMIT 60;
$$;
GRANT EXECUTE ON FUNCTION public.challenge_list() TO authenticated;

-- ── playing ──────────────────────────────────────────────────────────────────
-- Starts (or resumes) the attempt; the timer starts at the first call and never restarts.
CREATE OR REPLACE FUNCTION public.challenge_start(p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  c public.challenges;
  e public.challenge_entries;
  st public.students;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '28000'; END IF;
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge;
  IF c.id IS NULL OR NOT public.challenge_can_play(c.id, uid) THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed'); END IF;
  SELECT * INTO e FROM public.challenge_entries WHERE challenge_id = c.id AND user_id = uid;
  IF e.submitted_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'done'); END IF;
  IF e.id IS NULL THEN
    IF now() < c.starts_at THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_started'); END IF;
    IF now() >= c.ends_at THEN RETURN jsonb_build_object('ok', false, 'reason', 'ended'); END IF;
    SELECT * INTO st FROM public.students WHERE user_id = uid LIMIT 1;
    INSERT INTO public.challenge_entries (challenge_id, user_id, school_id, school_name, grade, section)
    VALUES (c.id, uid, st.school_id,
            coalesce((SELECT name FROM public.schools WHERE id = st.school_id), nullif(trim(st.school_name), '')),
            st.grade, st.section)
    ON CONFLICT (challenge_id, user_id) DO NOTHING;
    SELECT * INTO e FROM public.challenge_entries WHERE challenge_id = c.id AND user_id = uid;
  END IF;
  RETURN jsonb_build_object(
    'ok', true,
    'title', c.title, 'subject', c.subject, 'kind', c.kind,
    'time_limit_s', c.time_limit_s,
    'started_at', e.started_at,
    'seconds_left', greatest(0, c.time_limit_s - extract(epoch FROM now() - e.started_at)::int),
    'questions', (SELECT coalesce(jsonb_agg(jsonb_build_object('idx', q.idx, 'question', q.question, 'options', to_jsonb(q.options), 'subject', q.subject) ORDER BY q.idx), '[]'::jsonb)
                  FROM public.challenge_questions q WHERE q.challenge_id = c.id));
END $$;
GRANT EXECUTE ON FUNCTION public.challenge_start(uuid) TO authenticated;

-- Grades the attempt. p_answers[i] = chosen option index for question idx i-1 (-1 / null = no answer).
-- Score: 100 per right answer + a speed bonus of up to 50 per right answer.
CREATE OR REPLACE FUNCTION public.challenge_submit(p_challenge uuid, p_answers int[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  c public.challenges;
  e public.challenge_entries;
  used int;
  is_late boolean;
  n_total int;
  n_correct int := 0;
  pts int;
  results jsonb;
  done_count int;
  rnk int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '28000'; END IF;
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge;
  SELECT * INTO e FROM public.challenge_entries WHERE challenge_id = p_challenge AND user_id = uid FOR UPDATE;
  IF c.id IS NULL OR e.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_started'); END IF;
  IF e.submitted_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'done'); END IF;

  used := extract(epoch FROM now() - e.started_at)::int;
  -- the page submits on its own when time runs out; two minutes of slack for slow networks, after
  -- that the answers no longer count (they could have been looked up)
  is_late := used > c.time_limit_s + 120;
  used := least(used, c.time_limit_s);

  SELECT count(*) INTO n_total FROM public.challenge_questions WHERE challenge_id = c.id;
  SELECT coalesce(jsonb_agg(ok ORDER BY idx), '[]'::jsonb), count(*) FILTER (WHERE ok)
    INTO results, n_correct
  FROM (
    SELECT q.idx, (NOT is_late AND p_answers IS NOT NULL AND p_answers[q.idx + 1] IS NOT NULL
                   AND p_answers[q.idx + 1] = q.correct_index) AS ok
    FROM public.challenge_questions q WHERE q.challenge_id = c.id
  ) g;

  pts := n_correct * 100 + floor(n_correct * 50 * greatest(0, 1 - used::numeric / c.time_limit_s))::int;

  UPDATE public.challenge_entries
  SET submitted_at = now(), answers = CASE WHEN is_late THEN NULL ELSE p_answers[1:n_total] END,
      correct = n_correct, total = n_total, time_used_s = used, score = pts, late = is_late
  WHERE id = e.id;
  UPDATE public.challenges SET entries_count = entries_count + 1, last_entry_at = now() WHERE id = c.id;

  -- growth profile (one verified event per question) and a few platform points
  INSERT INTO public.learning_events (user_id, kind, subject, grade, item_ref, correct, score, max_score, duration_s, source_id, verified, meta)
  SELECT uid, 'challenge', coalesce(q.subject, c.subject), e.grade, 'challenge:' || c.id || ':' || q.idx,
         (results -> q.idx)::text = 'true', CASE WHEN (results -> q.idx)::text = 'true' THEN 1 ELSE 0 END, 1,
         CASE WHEN q.idx = 0 THEN used END, c.id::text, true, jsonb_build_object('kind', c.kind)
  FROM public.challenge_questions q WHERE q.challenge_id = c.id;
  IF n_correct > 0 THEN
    UPDATE public.profiles SET score = coalesce(score, 0) + n_correct * 5 WHERE id = uid;
  END IF;

  -- badges that do not wait for the end
  SELECT count(*) INTO done_count FROM public.challenge_entries WHERE user_id = uid AND submitted_at IS NOT NULL;
  IF done_count = 1 THEN
    INSERT INTO public.student_badges (user_id, badge) VALUES (uid, 'first_challenge') ON CONFLICT DO NOTHING;
  END IF;
  IF done_count = 5 THEN
    INSERT INTO public.student_badges (user_id, badge) VALUES (uid, 'five_challenges') ON CONFLICT DO NOTHING;
  END IF;
  IF n_total > 0 AND n_correct = n_total THEN
    INSERT INTO public.student_badges (user_id, badge, challenge_id) VALUES (uid, 'perfect', c.id) ON CONFLICT DO NOTHING;
  END IF;

  SELECT 1 + count(*) INTO rnk FROM public.challenge_entries x
  WHERE x.challenge_id = c.id AND x.submitted_at IS NOT NULL AND x.id <> e.id
    AND (x.score > pts OR (x.score = pts AND x.time_used_s < used));

  RETURN jsonb_build_object('ok', true, 'late', is_late, 'correct', n_correct, 'total', n_total, 'score', pts,
                            'time_used_s', used, 'rank', rnk, 'results', results,
                            'answers_after', c.ends_at);
END $$;
GRANT EXECUTE ON FUNCTION public.challenge_submit(uuid, int[]) TO authenticated;

-- The questions with their right answers: for players once the challenge is over, for its teacher any time.
CREATE OR REPLACE FUNCTION public.challenge_review(p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  c public.challenges;
  mine int[];
BEGIN
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge;
  IF c.id IS NULL OR NOT public.challenge_can_view(c.id, uid) THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed'); END IF;
  IF now() < c.ends_at AND c.created_by IS DISTINCT FROM uid AND NOT public.is_platform_admin(uid) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'open', 'ends_at', c.ends_at);
  END IF;
  SELECT answers INTO mine FROM public.challenge_entries WHERE challenge_id = c.id AND user_id = uid;
  RETURN jsonb_build_object('ok', true, 'questions', (
    SELECT coalesce(jsonb_agg(jsonb_build_object('idx', q.idx, 'question', q.question, 'options', to_jsonb(q.options),
                                                 'correct_index', q.correct_index, 'explanation', q.explanation,
                                                 'mine', mine[q.idx + 1]) ORDER BY q.idx), '[]'::jsonb)
    FROM public.challenge_questions q WHERE q.challenge_id = c.id));
END $$;
GRANT EXECUTE ON FUNCTION public.challenge_review(uuid) TO authenticated;

-- ── boards ───────────────────────────────────────────────────────────────────
-- Students (top 50 + me) and groups: sections for a class duel, schools otherwise. A group's score is the
-- average of its best top_n students, so a big school does not win just by being big.
CREATE OR REPLACE FUNCTION public.challenge_leaderboard(p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  c public.challenges;
BEGIN
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge;
  IF c.id IS NULL OR NOT public.challenge_can_view(c.id, uid) THEN RETURN jsonb_build_object('ok', false); END IF;
  RETURN (
    WITH ranked AS (
      SELECT e.*, rank() OVER (ORDER BY e.score DESC, e.time_used_s ASC) AS rnk
      FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL
    ),
    grp AS (
      SELECT CASE WHEN c.kind = 'class_duel' THEN coalesce(r.section, '؟') ELSE r.school_name END AS g,
             r.score, row_number() OVER (PARTITION BY CASE WHEN c.kind = 'class_duel' THEN coalesce(r.section, '؟') ELSE r.school_name END
                                         ORDER BY r.score DESC, r.time_used_s) AS pos
      FROM ranked r
      WHERE c.kind = 'class_duel' OR r.school_name IS NOT NULL
    ),
    groups AS (
      SELECT g, round(avg(score) FILTER (WHERE pos <= c.top_n))::int AS avg_top, count(*)::int AS players,
             max(score)::int AS best
      FROM grp GROUP BY g
    )
    SELECT jsonb_build_object(
      'ok', true,
      'kind', c.kind, 'title', c.title, 'subject', c.subject, 'top_n', c.top_n,
      'ends_at', c.ends_at, 'entries', c.entries_count, 'group_label', CASE WHEN c.kind = 'class_duel' THEN 'section' ELSE 'school' END,
      'students', (SELECT coalesce(jsonb_agg(jsonb_build_object(
                      'rank', r.rnk, 'name', public.challenge_public_name(r.user_id), 'me', r.user_id = uid,
                      'school', CASE WHEN c.kind = 'class_duel' THEN NULL ELSE r.school_name END,
                      'section', CASE WHEN c.kind = 'class_duel' THEN r.section END,
                      'score', r.score, 'correct', r.correct, 'total', r.total, 'time', r.time_used_s) ORDER BY r.rnk, r.time_used_s), '[]'::jsonb)
                   FROM ranked r WHERE r.rnk <= 50 OR r.user_id = uid),
      'groups', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', g, 'score', avg_top, 'players', players, 'best', best)
                                           ORDER BY avg_top DESC, players DESC), '[]'::jsonb) FROM groups)));
END $$;
GRANT EXECUTE ON FUNCTION public.challenge_leaderboard(uuid) TO authenticated;

-- This month's season: challenge points earned this month (Amman time) per student, top 20 + me, and my badges.
CREATE OR REPLACE FUNCTION public.challenge_season()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS (
    SELECT e.user_id, sum(e.score)::int AS pts, count(*)::int AS played,
           rank() OVER (ORDER BY sum(e.score) DESC, count(*) DESC) AS rnk
    FROM public.challenge_entries e
    WHERE e.submitted_at IS NOT NULL
      AND to_char(e.submitted_at AT TIME ZONE 'Asia/Amman', 'YYYY-MM') = to_char(now() AT TIME ZONE 'Asia/Amman', 'YYYY-MM')
    GROUP BY e.user_id
  )
  SELECT jsonb_build_object(
    'season', to_char(now() AT TIME ZONE 'Asia/Amman', 'YYYY-MM'),
    'ends_at', (date_trunc('month', now() AT TIME ZONE 'Asia/Amman') + interval '1 month') AT TIME ZONE 'Asia/Amman',
    'students', (SELECT coalesce(jsonb_agg(jsonb_build_object('rank', rnk, 'name', public.challenge_public_name(user_id),
                                                              'me', user_id = auth.uid(), 'score', pts, 'played', played) ORDER BY rnk), '[]'::jsonb)
                 FROM s WHERE rnk <= 20 OR user_id = auth.uid()),
    'badges', (SELECT coalesce(jsonb_agg(jsonb_build_object('badge', b.badge, 'at', b.awarded_at, 'challenge', c.title) ORDER BY b.awarded_at DESC), '[]'::jsonb)
               FROM public.student_badges b LEFT JOIN public.challenges c ON c.id = b.challenge_id WHERE b.user_id = auth.uid()))
  WHERE auth.uid() IS NOT NULL;
$$;
GRANT EXECUTE ON FUNCTION public.challenge_season() TO authenticated;

-- ── teachers ─────────────────────────────────────────────────────────────────
-- A class duel for one grade at the teacher's school, from questions the teacher picked (their bank).
-- p_questions: [{question, options: [..], correct_index, explanation?}]
CREATE OR REPLACE FUNCTION public.challenge_create_class(p_title text, p_subject text, p_grade text, p_sections text[],
                                                         p_minutes int, p_days int, p_questions jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  t public.teachers;
  sid uuid;
  cid uuid;
  q jsonb;
  i int := 0;
  opts text[];
  ci int;
  today_count int;
  students_ids uuid[];
BEGIN
  SELECT * INTO t FROM public.teachers WHERE user_id = uid LIMIT 1;
  IF t.id IS NULL THEN RAISE EXCEPTION 'teachers only'; END IF;
  sid := coalesce(t.school_id, (SELECT id FROM public.schools WHERE name_norm = public.norm_ar(t.school_name) LIMIT 1));
  IF sid IS NULL THEN RAISE EXCEPTION 'no school: pick your school in the bridge profile first'; END IF;
  IF coalesce(btrim(p_grade), '') = '' THEN RAISE EXCEPTION 'grade required'; END IF;
  IF jsonb_typeof(p_questions) <> 'array' OR jsonb_array_length(p_questions) NOT BETWEEN 3 AND 30 THEN
    RAISE EXCEPTION 'between 3 and 30 questions';
  END IF;
  SELECT count(*) INTO today_count FROM public.challenges WHERE created_by = uid AND created_at > now() - interval '1 day';
  IF today_count >= 10 THEN RAISE EXCEPTION 'at most 10 challenges a day'; END IF;

  INSERT INTO public.challenges (kind, title, subject, grade, school_id, sections, source, starts_at, ends_at, time_limit_s, created_by)
  VALUES ('class_duel', left(btrim(p_title), 120), nullif(btrim(p_subject), ''), btrim(p_grade), sid,
          nullif(array_remove(p_sections, ''), '{}'), 'bank', now(),
          now() + make_interval(days => greatest(1, least(coalesce(p_days, 3), 14))),
          greatest(2, least(coalesce(p_minutes, 10), 60)) * 60, uid)
  RETURNING id INTO cid;

  FOR q IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
    SELECT array_agg(left(btrim(x), 500)) INTO opts FROM jsonb_array_elements_text(q -> 'options') x;
    ci := (q ->> 'correct_index')::int;
    IF char_length(coalesce(q ->> 'question', '')) NOT BETWEEN 3 AND 1500 OR coalesce(array_length(opts, 1), 0) NOT BETWEEN 2 AND 6
       OR ci IS NULL OR ci < 0 OR ci >= array_length(opts, 1) THEN
      RAISE EXCEPTION 'question % is not a valid multiple-choice question', i + 1;
    END IF;
    INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, explanation, subject)
    VALUES (cid, i, q ->> 'question', opts, ci, left(q ->> 'explanation', 1500), nullif(btrim(p_subject), ''));
    i := i + 1;
  END LOOP;
  UPDATE public.challenges SET question_count = i WHERE id = cid;

  SELECT array_agg(s.user_id) INTO students_ids FROM public.students s
  WHERE s.school_id = sid AND s.grade = btrim(p_grade)
    AND (p_sections IS NULL OR cardinality(array_remove(p_sections, '')) = 0 OR s.section = ANY (p_sections));
  IF students_ids IS NOT NULL THEN PERFORM public.notify_users(students_ids, 'challenge', 'تحدٍّ جديد بين الشعب: ' || left(btrim(p_title), 80),
                              'من معلمك أ. ' || coalesce(t.teacher_name, '') || ' · ' || i || ' أسئلة', '/challenges/' || cid); END IF;
  RETURN cid;
END $$;
GRANT EXECUTE ON FUNCTION public.challenge_create_class(text, text, text, text[], int, int, jsonb) TO authenticated;

-- ── automatic challenges ─────────────────────────────────────────────────────
-- Weekly: Saturday 00:00 → next Saturday 00:00 (Amman), one per subject with at least 10 puzzles.
CREATE OR REPLACE FUNCTION public.ensure_weekly_challenges()
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d date := (now() AT TIME ZONE 'Asia/Amman')::date;
  wk_start timestamptz;
  subj text;
  cid uuid;
  made int := 0;
BEGIN
  d := d - ((extract(dow FROM d)::int + 1) % 7);  -- back to Saturday
  wk_start := d::timestamp AT TIME ZONE 'Asia/Amman';
  FOR subj IN
    SELECT p.subject FROM public.subject_puzzles p
    WHERE p.subject IS NOT NULL AND array_position(p.options, p.correct_answer) IS NOT NULL
    GROUP BY p.subject HAVING count(*) >= 10
  LOOP
    INSERT INTO public.challenges (kind, title, subject, starts_at, ends_at, time_limit_s, season)
    VALUES ('weekly', 'تحدّي الأسبوع: ' || subj, subj, wk_start, wk_start + interval '7 days', 300,
            to_char(d, 'YYYY-MM'))
    ON CONFLICT DO NOTHING
    RETURNING id INTO cid;
    CONTINUE WHEN cid IS NULL;
    INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, subject)
    SELECT cid, (row_number() OVER ()) - 1, x.question, x.options, array_position(x.options, x.correct_answer) - 1, subj
    FROM (SELECT p.question, p.options, p.correct_answer FROM public.subject_puzzles p
          WHERE p.subject = subj AND array_position(p.options, p.correct_answer) IS NOT NULL
            AND array_length(p.options, 1) BETWEEN 2 AND 6
          ORDER BY random() LIMIT 10) x;
    UPDATE public.challenges SET question_count = (SELECT count(*) FROM public.challenge_questions WHERE challenge_id = cid) WHERE id = cid;
    made := made + 1;
  END LOOP;
  RETURN made;
END $$;
REVOKE ALL ON FUNCTION public.ensure_weekly_challenges() FROM PUBLIC, anon, authenticated;

-- Monthly league: 15 mixed questions, 12 minutes, schools ranked by their best 5.
CREATE OR REPLACE FUNCTION public.ensure_monthly_league()
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  m date := date_trunc('month', now() AT TIME ZONE 'Asia/Amman')::date;
  st timestamptz := m::timestamp AT TIME ZONE 'Asia/Amman';
  cid uuid;
BEGIN
  INSERT INTO public.challenges (kind, title, starts_at, ends_at, time_limit_s, season, top_n)
  VALUES ('school_league', 'دوري المدارس — ' || to_char(m, 'MM/YYYY'), st, (m + interval '1 month')::timestamp AT TIME ZONE 'Asia/Amman', 720,
          to_char(m, 'YYYY-MM'), 5)
  ON CONFLICT DO NOTHING
  RETURNING id INTO cid;
  IF cid IS NULL THEN RETURN 0; END IF;
  INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, subject)
  SELECT cid, (row_number() OVER ()) - 1, x.question, x.options, array_position(x.options, x.correct_answer) - 1, x.subject
  FROM (SELECT p.question, p.options, p.correct_answer, p.subject FROM public.subject_puzzles p
        WHERE array_position(p.options, p.correct_answer) IS NOT NULL AND array_length(p.options, 1) BETWEEN 2 AND 6
        ORDER BY random() LIMIT 15) x;
  UPDATE public.challenges SET question_count = (SELECT count(*) FROM public.challenge_questions WHERE challenge_id = cid) WHERE id = cid;
  RETURN 1;
END $$;
REVOKE ALL ON FUNCTION public.ensure_monthly_league() FROM PUBLIC, anon, authenticated;

-- Ended challenges: champion + podium badges and a note to the winners.
CREATE OR REPLACE FUNCTION public.finalize_challenges()
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.challenges;
  n int := 0;
  winners uuid[];
BEGIN
  FOR c IN SELECT * FROM public.challenges WHERE ends_at <= now() AND finalized_at IS NULL FOR UPDATE SKIP LOCKED LOOP
    WITH r AS (
      SELECT user_id, rank() OVER (ORDER BY score DESC, time_used_s ASC) AS rnk
      FROM public.challenge_entries WHERE challenge_id = c.id AND submitted_at IS NOT NULL AND score > 0
    ), ins AS (
      INSERT INTO public.student_badges (user_id, badge, challenge_id)
      SELECT user_id, CASE WHEN rnk = 1 THEN 'champion' ELSE 'podium' END, c.id FROM r
      WHERE rnk <= 3 AND (SELECT count(*) FROM r) >= 2
      ON CONFLICT DO NOTHING
      RETURNING user_id
    )
    SELECT array_agg(user_id) INTO winners FROM ins;
    IF winners IS NOT NULL THEN PERFORM public.notify_users(winners, 'challenge', 'أنت على منصة التتويج 🏆', 'انتهى «' || c.title || '» وكنت من الثلاثة الأوائل.', '/challenges/' || c.id); END IF;
    UPDATE public.challenges SET finalized_at = now() WHERE id = c.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.finalize_challenges() FROM PUBLIC, anon, authenticated;

-- Saturday 00:05 Amman (Friday 21:05 UTC), the 1st of the month 00:10 Amman, and hourly finalizing.
DO $$
BEGIN
  PERFORM cron.unschedule(j) FROM unnest(ARRAY['challenges-weekly', 'challenges-league', 'challenges-finalize']) j
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = j);
  PERFORM cron.schedule('challenges-weekly', '5 21 * * 5', 'SELECT public.ensure_weekly_challenges()');
  PERFORM cron.schedule('challenges-league', '10 21 * * *', $c$SELECT public.ensure_monthly_league() WHERE (now() AT TIME ZONE 'Asia/Amman')::date = date_trunc('month', now() AT TIME ZONE 'Asia/Amman')::date$c$);
  PERFORM cron.schedule('challenges-finalize', '17 * * * *', 'SELECT public.finalize_challenges()');
END $$;

-- this week's and this month's challenges now
SELECT public.ensure_weekly_challenges();
SELECT public.ensure_monthly_league();

-- live boards: the page listens for the challenge row's entries_count changing
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'challenges') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.challenges;
  END IF;
END $$;

-- Supabase grants new functions to anon by default; challenges are for signed-in users only.
REVOKE EXECUTE ON FUNCTION public.challenge_list(), public.challenge_start(uuid), public.challenge_submit(uuid, int[]),
  public.challenge_review(uuid), public.challenge_leaderboard(uuid), public.challenge_season(),
  public.challenge_create_class(text, text, text, text[], int, int, jsonb), public.challenge_can_view(uuid, uuid)
  FROM PUBLIC, anon;
