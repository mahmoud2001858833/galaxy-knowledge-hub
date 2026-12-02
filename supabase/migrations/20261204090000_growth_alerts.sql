-- Phase 2: the growth profile and the early-warning system, both read from learning_events.
--   1. 'lab' events (finished simulations) join the practice kinds the browser may report.
--   2. can_view_student(): one rule for who may see a student's data (self, admins, the class teachers;
--      Phase 3 adds linked parents here, so every policy and RPC below picks that up).
--   3. Past puzzle attempts are copied into learning_events so the profile has history from day one.
--   4. growth_profile(): the aggregates the /growth page and the passport card draw from.
--   5. student_alerts + compute_student_alerts(): nightly rules (inactivity, falling accuracy, low exam).
--   6. class_alerts(): the open alerts of a teacher's students.

-- ── 1. Lab events ────────────────────────────────────────────────────────────
ALTER TABLE public.learning_events DROP CONSTRAINT IF EXISTS learning_events_kind_check;
ALTER TABLE public.learning_events ADD CONSTRAINT learning_events_kind_check
  CHECK (kind IN ('exam_answer', 'puzzle', 'sim_quiz', 'video', 'review', 'challenge', 'assignment', 'lab'));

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
    IF e->>'kind' NOT IN ('sim_quiz', 'video', 'review', 'lab') THEN CONTINUE; END IF;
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

-- ── 2. Who may see a student's data ──────────────────────────────────────────
-- Same class rule as the bridge: the teacher's school and a "<grade><section>" in grades_sections.
CREATE OR REPLACE FUNCTION public.can_view_student(p_viewer uuid, p_student uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_viewer IS NOT NULL AND (
    p_viewer = p_student
    OR public.is_platform_admin(p_viewer)
    OR EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.teachers t ON t.user_id = p_viewer
        AND (t.school_id = s.school_id OR t.school_name = s.school_name)
        AND t.grades_sections ? (s.grade || s.section)
      WHERE s.user_id = p_student
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_view_student(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_student(uuid, uuid) TO authenticated;

-- ── 3. Backfill past puzzle attempts (self-reported then, so unverified) ─────
INSERT INTO public.learning_events (user_id, kind, subject, item_ref, correct, source_id, verified, meta, created_at)
SELECT usp.user_id, 'puzzle', usp.subject, usp.puzzle_id::text, usp.is_correct, usp.puzzle_id::text, false,
       jsonb_build_object('backfill', true, 'difficulty', sp.difficulty), coalesce(usp.solved_at, now())
FROM public.user_solved_puzzles usp
JOIN auth.users u ON u.id = usp.user_id
LEFT JOIN public.subject_puzzles sp ON sp.id = usp.puzzle_id
WHERE NOT EXISTS (
  SELECT 1 FROM public.learning_events le
  WHERE le.user_id = usp.user_id AND le.kind = 'puzzle' AND le.item_ref = usp.puzzle_id::text
);

-- ── 4. Growth profile ────────────────────────────────────────────────────────
-- Raw aggregates only; trends, streaks and recommendations are computed in src/lib/learning/growth.ts
-- (deterministic and unit-tested). Days are bucketed in Jordan time.
CREATE OR REPLACE FUNCTION public.growth_profile(p_user uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  viewer uuid := auth.uid();
  uid uuid := coalesce(p_user, auth.uid());
  out jsonb;
BEGIN
  IF NOT public.can_view_student(viewer, uid) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'profile', (SELECT jsonb_build_object('score', coalesce(p.score, 0), 'solved_puzzles', coalesce(p.solved_puzzles, 0),
                  'name', coalesce(nullif(p.full_name, ''), p.username))
                FROM public.profiles p WHERE p.id = uid),
    'student', (SELECT jsonb_build_object('grade', s.grade, 'section', s.section, 'school', s.school_name)
                FROM public.students s WHERE s.user_id = uid LIMIT 1),
    'first_activity', (SELECT min(created_at) FROM public.learning_events WHERE user_id = uid),
    'daily', coalesce((
      SELECT jsonb_agg(jsonb_build_object('d', d, 'kind', kind, 'subject', subject, 'n', n, 'g', g, 'c', c, 'secs', secs) ORDER BY d)
      FROM (
        SELECT (created_at AT TIME ZONE 'Asia/Amman')::date AS d, kind, coalesce(subject, '') AS subject,
               count(*) AS n, count(correct) AS g, count(*) FILTER (WHERE correct) AS c, coalesce(sum(duration_s), 0) AS secs
        FROM public.learning_events
        WHERE user_id = uid AND created_at > now() - interval '120 days'
        GROUP BY 1, 2, 3
      ) x), '[]'::jsonb),
    'units', coalesce((
      SELECT jsonb_agg(jsonb_build_object('subject', subject, 'unit', unit, 'rg', rg, 'rc', rc, 'pg', pg, 'pc', pc, 'last', last_at))
      FROM (
        SELECT coalesce(subject, '') AS subject, unit,
               count(*) FILTER (WHERE created_at > now() - interval '30 days') AS rg,
               count(*) FILTER (WHERE created_at > now() - interval '30 days' AND correct) AS rc,
               count(*) FILTER (WHERE created_at <= now() - interval '30 days') AS pg,
               count(*) FILTER (WHERE created_at <= now() - interval '30 days' AND correct) AS pc,
               max(created_at) AS last_at
        FROM public.learning_events
        WHERE user_id = uid AND correct IS NOT NULL AND unit IS NOT NULL AND unit <> ''
          AND created_at > now() - interval '60 days'
        GROUP BY 1, 2
      ) x), '[]'::jsonb),
    'counts', (SELECT jsonb_build_object(
        'labs', count(DISTINCT item_ref) FILTER (WHERE kind = 'lab'),
        'reviews', count(*) FILTER (WHERE kind = 'review'),
        'videos', count(DISTINCT item_ref) FILTER (WHERE kind = 'video'),
        'exams', count(DISTINCT source_id) FILTER (WHERE kind = 'exam_answer'),
        'puzzles_correct', count(DISTINCT item_ref) FILTER (WHERE kind = 'puzzle' AND correct),
        'sim_quiz', count(*) FILTER (WHERE kind = 'sim_quiz'))
      FROM public.learning_events WHERE user_id = uid),
    'recent', coalesce((
      SELECT jsonb_agg(jsonb_build_object('kind', kind, 'subject', subject, 'unit', unit, 'correct', correct, 'at', created_at, 'ref', item_ref) ORDER BY created_at DESC)
      FROM (SELECT * FROM public.learning_events WHERE user_id = uid ORDER BY created_at DESC LIMIT 12) x), '[]'::jsonb),
    'exams', coalesce((
      SELECT jsonb_agg(jsonb_build_object('title', e.title, 'subject', e.subject, 'at', s.submitted_at,
               'score', coalesce(s.final_score, s.auto_score),
               'total', CASE WHEN s.final_score IS NOT NULL THEN (SELECT count(*) FROM jsonb_object_keys(coalesce(s.results, '{}'::jsonb))) ELSE s.auto_total END,
               'pending', s.manual_pending) ORDER BY s.submitted_at DESC)
      FROM (SELECT * FROM public.online_exam_submissions WHERE user_id = uid ORDER BY submitted_at DESC LIMIT 10) s
      JOIN public.online_exams e ON e.id = s.exam_id), '[]'::jsonb),
    'alerts', coalesce((
      SELECT jsonb_agg(jsonb_build_object('kind', kind, 'severity', severity, 'details', details, 'since', created_at) ORDER BY created_at DESC)
      FROM public.student_alerts WHERE user_id = uid AND resolved_at IS NULL), '[]'::jsonb)
  ) INTO out;
  RETURN out;
END $$;

-- ── 5. Early warning ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.student_alerts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('inactive', 'accuracy_drop', 'low_exam')),
  severity text NOT NULL CHECK (severity IN ('warning', 'high')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS student_alerts_one_open ON public.student_alerts (user_id, kind) WHERE resolved_at IS NULL;
ALTER TABLE public.student_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS student_alerts_read ON public.student_alerts;
CREATE POLICY student_alerts_read ON public.student_alerts FOR SELECT TO authenticated
  USING (public.can_view_student(auth.uid(), user_id));
-- No write policies: only compute_student_alerts() writes.

-- (growth_profile reads this table; plpgsql resolves it at call time.)
REVOKE ALL ON FUNCTION public.growth_profile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.growth_profile(uuid) TO authenticated;

-- Rules (no mood or psychological guesses, only activity and results):
--   inactive       active in the last 90 days but nothing for 7+ days (high from 14 days)
--   accuracy_drop  last 14 days at least 20 points below the 14 days before, 10+ graded answers in each
--   low_exam       an online exam in the last 7 days under 50% (high under 30%)
-- An alert stays open (one per student and rule) until its rule stops matching, then it is resolved.
CREATE OR REPLACE FUNCTION public.compute_student_alerts()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS _alerts (user_id uuid, kind text, severity text, details jsonb) ON COMMIT DROP;
  TRUNCATE _alerts;

  INSERT INTO _alerts
  SELECT user_id, 'inactive',
         CASE WHEN last_at < now() - interval '14 days' THEN 'high' ELSE 'warning' END,
         jsonb_build_object('last_activity', last_at, 'days', floor(extract(epoch FROM now() - last_at) / 86400)::int)
  FROM (SELECT user_id, max(created_at) AS last_at FROM public.learning_events
        WHERE created_at > now() - interval '90 days' GROUP BY user_id) x
  WHERE last_at < now() - interval '7 days';

  INSERT INTO _alerts
  SELECT user_id, 'accuracy_drop',
         CASE WHEN before_pct - recent_pct >= 30 THEN 'high' ELSE 'warning' END,
         jsonb_build_object('recent', round(recent_pct), 'before', round(before_pct), 'recent_n', g1, 'before_n', g0)
  FROM (
    SELECT user_id, g1, g0, 100.0 * c1 / g1 AS recent_pct, 100.0 * c0 / g0 AS before_pct
    FROM (
      SELECT user_id,
             count(*) FILTER (WHERE created_at > now() - interval '14 days') AS g1,
             count(*) FILTER (WHERE created_at > now() - interval '14 days' AND correct) AS c1,
             count(*) FILTER (WHERE created_at <= now() - interval '14 days') AS g0,
             count(*) FILTER (WHERE created_at <= now() - interval '14 days' AND correct) AS c0
      FROM public.learning_events
      WHERE correct IS NOT NULL AND created_at > now() - interval '28 days'
      GROUP BY user_id
    ) a WHERE g1 >= 10 AND g0 >= 10
  ) b WHERE before_pct - recent_pct >= 20;

  INSERT INTO _alerts
  SELECT DISTINCT ON (user_id) user_id, 'low_exam',
         CASE WHEN pct < 30 THEN 'high' ELSE 'warning' END,
         jsonb_build_object('exam', title, 'exam_id', exam_id, 'pct', round(pct), 'submitted_at', submitted_at)
  FROM (
    SELECT s.user_id, s.exam_id, e.title, s.submitted_at,
           100.0 * coalesce(s.final_score, s.auto_score) / nullif(
             CASE WHEN s.final_score IS NOT NULL THEN (SELECT count(*) FROM jsonb_object_keys(coalesce(s.results, '{}'::jsonb))) ELSE s.auto_total END, 0) AS pct
    FROM public.online_exam_submissions s JOIN public.online_exams e ON e.id = s.exam_id
    WHERE s.user_id IS NOT NULL AND s.submitted_at > now() - interval '7 days'
  ) x WHERE pct < 50
  ORDER BY user_id, pct;

  INSERT INTO public.student_alerts AS sa (user_id, kind, severity, details)
  SELECT user_id, kind, severity, details FROM _alerts
  ON CONFLICT (user_id, kind) WHERE resolved_at IS NULL
  DO UPDATE SET severity = excluded.severity, details = excluded.details, updated_at = now();

  UPDATE public.student_alerts sa SET resolved_at = now(), updated_at = now()
  WHERE sa.resolved_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM _alerts a WHERE a.user_id = sa.user_id AND a.kind = sa.kind);

  SELECT count(*) INTO n FROM _alerts;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.compute_student_alerts() FROM PUBLIC, anon, authenticated;

-- 02:00 Amman time (23:00 UTC) every night.
DO $$
BEGIN
  PERFORM cron.unschedule('student-alerts-nightly') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'student-alerts-nightly');
  PERFORM cron.schedule('student-alerts-nightly', '0 23 * * *', 'SELECT public.compute_student_alerts()');
END $$;

-- ── 6. A teacher's view ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.class_alerts()
RETURNS TABLE (user_id uuid, student_name text, grade text, section text, kind text, severity text, details jsonb, since timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.user_id, s.student_name, s.grade, s.section, a.kind, a.severity, a.details, a.created_at
  FROM public.student_alerts a
  JOIN public.students s ON s.user_id = a.user_id
  JOIN public.teachers t ON t.user_id = auth.uid()
    AND (t.school_id = s.school_id OR t.school_name = s.school_name)
    AND t.grades_sections ? (s.grade || s.section)
  WHERE a.resolved_at IS NULL
  ORDER BY (a.severity = 'high') DESC, a.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.class_alerts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.class_alerts() TO authenticated;

SELECT public.compute_student_alerts();
