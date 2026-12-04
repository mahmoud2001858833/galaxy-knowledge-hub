-- Admin control of challenges (/admin → «التحديات والمسابقات»).
--
-- * challenge_settings: one row the automatic jobs and the teacher duel read: pause everything, turn the
--   weekly challenges / monthly league / teacher duels on or off, and their size, time and top N.
-- * kind 'special': a challenge the admin creates for every student (random puzzles or written questions).
-- * challenge_entries.disqualified: the admin can disqualify an entry (it leaves every board, the season
--   and the badges) or reset it (deleted, so the student can play again).
-- * admin_challenge_* functions: every one checks is_platform_admin; nothing here is open to others.
--   Admin views show real names (the boards students see keep first name + family initial).

-- ── settings ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.challenge_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  paused boolean NOT NULL DEFAULT false,
  weekly_enabled boolean NOT NULL DEFAULT true,
  weekly_questions int NOT NULL DEFAULT 10 CHECK (weekly_questions BETWEEN 3 AND 30),
  weekly_minutes int NOT NULL DEFAULT 5 CHECK (weekly_minutes BETWEEN 1 AND 60),
  league_enabled boolean NOT NULL DEFAULT true,
  league_questions int NOT NULL DEFAULT 15 CHECK (league_questions BETWEEN 3 AND 40),
  league_minutes int NOT NULL DEFAULT 12 CHECK (league_minutes BETWEEN 1 AND 60),
  league_top_n int NOT NULL DEFAULT 5 CHECK (league_top_n BETWEEN 1 AND 50),
  duels_enabled boolean NOT NULL DEFAULT true,
  duel_daily_limit int NOT NULL DEFAULT 10 CHECK (duel_daily_limit BETWEEN 1 AND 100),
  updated_at timestamptz,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
INSERT INTO public.challenge_settings (id) VALUES (true) ON CONFLICT DO NOTHING;
ALTER TABLE public.challenge_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.challenge_settings FROM anon, authenticated;

-- ── schema changes ───────────────────────────────────────────────────────────
DO $$
DECLARE cn text;
BEGIN
  SELECT conname INTO cn FROM pg_constraint
  WHERE conrelid = 'public.challenges'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%kind = ANY%'
    AND pg_get_constraintdef(oid) NOT LIKE '%class_duel%school_id%';
  IF cn IS NOT NULL THEN EXECUTE format('ALTER TABLE public.challenges DROP CONSTRAINT %I', cn); END IF;
END $$;
ALTER TABLE public.challenges ADD CONSTRAINT challenges_kind_check
  CHECK (kind IN ('weekly', 'school_league', 'class_duel', 'special'));

ALTER TABLE public.challenge_entries ADD COLUMN IF NOT EXISTS disqualified boolean NOT NULL DEFAULT false;

-- ── helpers ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.challenge_admin_guard()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_platform_admin(auth.uid()) THEN
    RAISE EXCEPTION 'admins only' USING ERRCODE = '42501';
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.challenge_admin_guard() FROM PUBLIC, anon, authenticated;

-- The admin sees the real name (registered student name, profile name, then username).
CREATE OR REPLACE FUNCTION public.challenge_admin_name(p_user uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(
    (SELECT nullif(btrim(student_name), '') FROM public.students WHERE user_id = p_user LIMIT 1),
    (SELECT nullif(btrim(full_name), '') FROM public.profiles WHERE id = p_user),
    (SELECT nullif(btrim(username), '') FROM public.profiles WHERE id = p_user),
    'بلا اسم');
$$;
REVOKE ALL ON FUNCTION public.challenge_admin_name(uuid) FROM PUBLIC, anon, authenticated;

-- Recomputes correct / total / score of every submitted entry from the stored answers (after the admin
-- edits a question, its right answer, or the time limit). Late entries stay at zero.
CREATE OR REPLACE FUNCTION public.challenge_regrade(p_challenge uuid)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.challenges;
  n_total int;
  n int;
BEGIN
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge;
  IF c.id IS NULL THEN RETURN 0; END IF;
  SELECT count(*) INTO n_total FROM public.challenge_questions WHERE challenge_id = c.id;
  UPDATE public.challenges SET question_count = n_total WHERE id = c.id;
  WITH g AS (
    SELECT e.id, e.late, e.time_used_s,
           (SELECT count(*) FROM public.challenge_questions q
            WHERE q.challenge_id = c.id AND e.answers IS NOT NULL AND e.answers[q.idx + 1] = q.correct_index)::int AS ok
    FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL
  )
  UPDATE public.challenge_entries e
  SET total = n_total,
      correct = CASE WHEN g.late THEN 0 ELSE g.ok END,
      score = CASE WHEN g.late THEN 0 ELSE
                g.ok * 100 + floor(g.ok * 50 * greatest(0, 1 - coalesce(g.time_used_s, c.time_limit_s)::numeric / c.time_limit_s))::int END
  FROM g WHERE e.id = g.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.challenge_regrade(uuid) FROM PUBLIC, anon, authenticated;

-- ── student-facing functions that change ─────────────────────────────────────
-- special challenges are open to every signed-in student, like weekly ones
CREATE OR REPLACE FUNCTION public.challenge_can_play(p_challenge uuid, p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.challenges c
    WHERE c.id = p_challenge AND (
      c.kind IN ('weekly', 'school_league', 'special')
      OR EXISTS (SELECT 1 FROM public.students s
                 WHERE s.user_id = p_user AND s.school_id = c.school_id AND s.grade = c.grade
                   AND (c.sections IS NULL OR cardinality(c.sections) = 0 OR s.section = ANY (c.sections)))));
$$;
REVOKE ALL ON FUNCTION public.challenge_can_play(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- paused: no new attempts (an attempt already started can still be finished and submitted)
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
    IF coalesce((SELECT paused FROM public.challenge_settings), false) THEN RETURN jsonb_build_object('ok', false, 'reason', 'paused'); END IF;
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

-- boards: disqualified entries left out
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
      FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL AND NOT e.disqualified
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

CREATE OR REPLACE FUNCTION public.challenge_season()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS (
    SELECT e.user_id, sum(e.score)::int AS pts, count(*)::int AS played,
           rank() OVER (ORDER BY sum(e.score) DESC, count(*) DESC) AS rnk
    FROM public.challenge_entries e
    WHERE e.submitted_at IS NOT NULL AND NOT e.disqualified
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

-- teacher duels: switch and daily limit from the settings
CREATE OR REPLACE FUNCTION public.challenge_create_class(p_title text, p_subject text, p_grade text, p_sections text[],
                                                         p_minutes int, p_days int, p_questions jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  t public.teachers;
  cfg public.challenge_settings;
  sid uuid;
  cid uuid;
  q jsonb;
  i int := 0;
  opts text[];
  ci int;
  today_count int;
  students_ids uuid[];
BEGIN
  SELECT * INTO cfg FROM public.challenge_settings;
  IF coalesce(cfg.paused, false) OR NOT coalesce(cfg.duels_enabled, true) THEN
    RAISE EXCEPTION 'class duels are switched off by the platform admin';
  END IF;
  SELECT * INTO t FROM public.teachers WHERE user_id = uid LIMIT 1;
  IF t.id IS NULL THEN RAISE EXCEPTION 'teachers only'; END IF;
  sid := coalesce(t.school_id, (SELECT id FROM public.schools WHERE name_norm = public.norm_ar(t.school_name) LIMIT 1));
  IF sid IS NULL THEN RAISE EXCEPTION 'no school: pick your school in the bridge profile first'; END IF;
  IF coalesce(btrim(p_grade), '') = '' THEN RAISE EXCEPTION 'grade required'; END IF;
  IF jsonb_typeof(p_questions) <> 'array' OR jsonb_array_length(p_questions) NOT BETWEEN 3 AND 30 THEN
    RAISE EXCEPTION 'between 3 and 30 questions';
  END IF;
  SELECT count(*) INTO today_count FROM public.challenges WHERE created_by = uid AND created_at > now() - interval '1 day';
  IF today_count >= coalesce(cfg.duel_daily_limit, 10) THEN RAISE EXCEPTION 'at most % challenges a day', coalesce(cfg.duel_daily_limit, 10); END IF;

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

-- ── automatic challenges read the settings ───────────────────────────────────
-- p_force: the admin's «أنشئ الآن» runs it even when the automatic job is switched off.
DROP FUNCTION IF EXISTS public.ensure_weekly_challenges();
CREATE OR REPLACE FUNCTION public.ensure_weekly_challenges(p_force boolean DEFAULT false)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cfg public.challenge_settings;
  d date := (now() AT TIME ZONE 'Asia/Amman')::date;
  wk_start timestamptz;
  subj text;
  cid uuid;
  made int := 0;
BEGIN
  SELECT * INTO cfg FROM public.challenge_settings;
  IF NOT p_force AND (coalesce(cfg.paused, false) OR NOT coalesce(cfg.weekly_enabled, true)) THEN RETURN 0; END IF;
  d := d - ((extract(dow FROM d)::int + 1) % 7);  -- back to Saturday
  wk_start := d::timestamp AT TIME ZONE 'Asia/Amman';
  FOR subj IN
    SELECT p.subject FROM public.subject_puzzles p
    WHERE p.subject IS NOT NULL AND array_position(p.options, p.correct_answer) IS NOT NULL
    GROUP BY p.subject HAVING count(*) >= coalesce(cfg.weekly_questions, 10)
  LOOP
    INSERT INTO public.challenges (kind, title, subject, starts_at, ends_at, time_limit_s, season)
    VALUES ('weekly', 'تحدّي الأسبوع: ' || subj, subj, wk_start, wk_start + interval '7 days', coalesce(cfg.weekly_minutes, 5) * 60,
            to_char(d, 'YYYY-MM'))
    ON CONFLICT DO NOTHING
    RETURNING id INTO cid;
    CONTINUE WHEN cid IS NULL;
    INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, subject)
    SELECT cid, (row_number() OVER ()) - 1, x.question, x.options, array_position(x.options, x.correct_answer) - 1, subj
    FROM (SELECT p.question, p.options, p.correct_answer FROM public.subject_puzzles p
          WHERE p.subject = subj AND array_position(p.options, p.correct_answer) IS NOT NULL
            AND array_length(p.options, 1) BETWEEN 2 AND 6
          ORDER BY random() LIMIT coalesce(cfg.weekly_questions, 10)) x;
    UPDATE public.challenges SET question_count = (SELECT count(*) FROM public.challenge_questions WHERE challenge_id = cid) WHERE id = cid;
    made := made + 1;
  END LOOP;
  RETURN made;
END $$;
REVOKE ALL ON FUNCTION public.ensure_weekly_challenges(boolean) FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS public.ensure_monthly_league();
CREATE OR REPLACE FUNCTION public.ensure_monthly_league(p_force boolean DEFAULT false)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cfg public.challenge_settings;
  m date := date_trunc('month', now() AT TIME ZONE 'Asia/Amman')::date;
  st timestamptz := m::timestamp AT TIME ZONE 'Asia/Amman';
  cid uuid;
BEGIN
  SELECT * INTO cfg FROM public.challenge_settings;
  IF NOT p_force AND (coalesce(cfg.paused, false) OR NOT coalesce(cfg.league_enabled, true)) THEN RETURN 0; END IF;
  INSERT INTO public.challenges (kind, title, starts_at, ends_at, time_limit_s, season, top_n)
  VALUES ('school_league', 'دوري المدارس — ' || to_char(m, 'MM/YYYY'), st, (m + interval '1 month')::timestamp AT TIME ZONE 'Asia/Amman',
          coalesce(cfg.league_minutes, 12) * 60, to_char(m, 'YYYY-MM'), coalesce(cfg.league_top_n, 5))
  ON CONFLICT DO NOTHING
  RETURNING id INTO cid;
  IF cid IS NULL THEN RETURN 0; END IF;
  INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, subject)
  SELECT cid, (row_number() OVER ()) - 1, x.question, x.options, array_position(x.options, x.correct_answer) - 1, x.subject
  FROM (SELECT p.question, p.options, p.correct_answer, p.subject FROM public.subject_puzzles p
        WHERE array_position(p.options, p.correct_answer) IS NOT NULL AND array_length(p.options, 1) BETWEEN 2 AND 6
        ORDER BY random() LIMIT coalesce(cfg.league_questions, 15)) x;
  UPDATE public.challenges SET question_count = (SELECT count(*) FROM public.challenge_questions WHERE challenge_id = cid) WHERE id = cid;
  RETURN 1;
END $$;
REVOKE ALL ON FUNCTION public.ensure_monthly_league(boolean) FROM PUBLIC, anon, authenticated;

-- disqualified entries win nothing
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
      FROM public.challenge_entries WHERE challenge_id = c.id AND submitted_at IS NOT NULL AND score > 0 AND NOT disqualified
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

-- ── admin: overview ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_challenge_overview()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, cron AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Asia/Amman')::date;
BEGIN
  PERFORM public.challenge_admin_guard();
  RETURN jsonb_build_object(
    'settings', (SELECT to_jsonb(s) - 'id' FROM public.challenge_settings s),
    'open', (SELECT count(*) FROM public.challenges WHERE starts_at <= now() AND ends_at > now()),
    'upcoming', (SELECT count(*) FROM public.challenges WHERE starts_at > now()),
    'ended_30d', (SELECT count(*) FROM public.challenges WHERE ends_at <= now() AND ends_at > now() - interval '30 days'),
    'awaiting_finalize', (SELECT count(*) FROM public.challenges WHERE ends_at <= now() AND finalized_at IS NULL),
    'by_kind', (SELECT coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) FROM (SELECT kind, count(*) n FROM public.challenges GROUP BY kind) k),
    'entries_total', (SELECT count(*) FROM public.challenge_entries WHERE submitted_at IS NOT NULL),
    'entries_today', (SELECT count(*) FROM public.challenge_entries WHERE submitted_at IS NOT NULL AND (submitted_at AT TIME ZONE 'Asia/Amman')::date = today),
    'entries_week', (SELECT count(*) FROM public.challenge_entries WHERE submitted_at > now() - interval '7 days'),
    'in_progress', (SELECT count(*) FROM public.challenge_entries WHERE submitted_at IS NULL),
    'players_total', (SELECT count(DISTINCT user_id) FROM public.challenge_entries WHERE submitted_at IS NOT NULL),
    'players_month', (SELECT count(DISTINCT user_id) FROM public.challenge_entries WHERE submitted_at IS NOT NULL
                        AND to_char(submitted_at AT TIME ZONE 'Asia/Amman', 'YYYY-MM') = to_char(now() AT TIME ZONE 'Asia/Amman', 'YYYY-MM')),
    'accuracy', (SELECT round(100.0 * sum(correct) / nullif(sum(total), 0)) FROM public.challenge_entries WHERE submitted_at IS NOT NULL AND NOT late),
    'late', (SELECT count(*) FROM public.challenge_entries WHERE late),
    'disqualified', (SELECT count(*) FROM public.challenge_entries WHERE disqualified),
    'badges', (SELECT coalesce(jsonb_object_agg(badge, n), '{}'::jsonb) FROM (SELECT badge, count(*) n FROM public.student_badges GROUP BY badge) b),
    'students_total', (SELECT count(*) FROM public.students),
    'students_complete', (SELECT count(*) FROM public.students WHERE school_id IS NOT NULL AND nullif(btrim(grade), '') IS NOT NULL AND nullif(btrim(section), '') IS NOT NULL),
    'puzzles', (SELECT coalesce(jsonb_agg(jsonb_build_object('subject', subject, 'usable', n) ORDER BY n DESC), '[]'::jsonb)
                FROM (SELECT coalesce(subject, 'بلا مادة') subject, count(*) n FROM public.subject_puzzles
                      WHERE array_position(options, correct_answer) IS NOT NULL AND array_length(options, 1) BETWEEN 2 AND 6 GROUP BY 1) p),
    'daily', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d, 'n', (
                SELECT count(*) FROM public.challenge_entries e WHERE e.submitted_at IS NOT NULL AND (e.submitted_at AT TIME ZONE 'Asia/Amman')::date = d)) ORDER BY d), '[]'::jsonb)
              FROM generate_series(today - 13, today, interval '1 day') g(dd), LATERAL (SELECT dd::date AS d) x),
    'jobs', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', j.jobname, 'schedule', j.schedule, 'active', j.active,
                                                         'last_run', r.start_time, 'last_status', r.status, 'last_message', left(r.return_message, 200)) ORDER BY j.jobname), '[]'::jsonb)
             FROM cron.job j
             LEFT JOIN LATERAL (SELECT d.start_time, d.status, d.return_message FROM cron.job_run_details d WHERE d.jobid = j.jobid ORDER BY d.start_time DESC LIMIT 1) r ON true
             WHERE j.jobname LIKE 'challenges-%'));
END $$;

-- ── admin: challenges ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_challenge_list(p_kind text DEFAULT NULL, p_status text DEFAULT NULL, p_q text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  RETURN (
    SELECT coalesce(jsonb_agg(x ORDER BY x.sort_open DESC, x.ends_at DESC), '[]'::jsonb) FROM (
      SELECT c.id, c.kind, c.title, c.subject, c.grade, sc.name AS school_name, c.sections, c.starts_at, c.ends_at,
             c.time_limit_s, c.question_count, c.entries_count, c.top_n, c.finalized_at, c.created_at,
             CASE WHEN c.created_by IS NULL THEN NULL ELSE public.challenge_admin_name(c.created_by) END AS created_by_name,
             CASE WHEN now() < c.starts_at THEN 'upcoming' WHEN now() < c.ends_at THEN 'open' ELSE 'ended' END AS status,
             (now() < c.ends_at) AS sort_open,
             (SELECT round(avg(e.score)) FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL AND NOT e.disqualified) AS avg_score,
             (SELECT round(100.0 * sum(e.correct) / nullif(sum(e.total), 0)) FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL AND NOT e.late AND NOT e.disqualified) AS accuracy,
             (SELECT count(*) FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.disqualified) AS disqualified
      FROM public.challenges c LEFT JOIN public.schools sc ON sc.id = c.school_id
      WHERE (p_kind IS NULL OR c.kind = p_kind)
        AND (p_status IS NULL
             OR (p_status = 'upcoming' AND now() < c.starts_at)
             OR (p_status = 'open' AND now() >= c.starts_at AND now() < c.ends_at)
             OR (p_status = 'ended' AND now() >= c.ends_at))
        AND (coalesce(btrim(p_q), '') = '' OR c.title ILIKE '%' || btrim(p_q) || '%' OR c.subject ILIKE '%' || btrim(p_q) || '%' OR sc.name ILIKE '%' || btrim(p_q) || '%')
      ORDER BY (now() < c.ends_at) DESC, c.ends_at DESC
      LIMIT 300) x);
END $$;

CREATE OR REPLACE FUNCTION public.admin_challenge_detail(p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.challenges;
BEGIN
  PERFORM public.challenge_admin_guard();
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge;
  IF c.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'challenge', to_jsonb(c) || jsonb_build_object(
        'school_name', (SELECT name FROM public.schools WHERE id = c.school_id),
        'created_by_name', CASE WHEN c.created_by IS NULL THEN NULL ELSE public.challenge_admin_name(c.created_by) END,
        'status', CASE WHEN now() < c.starts_at THEN 'upcoming' WHEN now() < c.ends_at THEN 'open' ELSE 'ended' END),
    'questions', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'idx', q.idx, 'question', q.question, 'options', to_jsonb(q.options), 'correct_index', q.correct_index,
        'explanation', q.explanation, 'subject', q.subject,
        'answered', (SELECT count(*) FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL AND NOT e.late AND NOT e.disqualified AND e.answers[q.idx + 1] >= 0),
        'right', (SELECT count(*) FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL AND NOT e.late AND NOT e.disqualified AND e.answers[q.idx + 1] = q.correct_index),
        'picks', (SELECT jsonb_agg((SELECT count(*) FROM public.challenge_entries e WHERE e.challenge_id = c.id AND e.submitted_at IS NOT NULL AND NOT e.late AND NOT e.disqualified AND e.answers[q.idx + 1] = o - 1) ORDER BY o)
                  FROM generate_subscripts(q.options, 1) o)
      ) ORDER BY q.idx), '[]'::jsonb) FROM public.challenge_questions q WHERE q.challenge_id = c.id),
    'entries', (SELECT coalesce(jsonb_agg(x ORDER BY x.submitted DESC, x.rank NULLS LAST, x.started_at DESC), '[]'::jsonb) FROM (
        SELECT e.id, e.user_id, public.challenge_admin_name(e.user_id) AS name, public.challenge_public_name(e.user_id) AS public_name,
               e.school_name, e.grade, e.section, e.started_at, e.submitted_at, e.correct, e.total, e.score, e.time_used_s,
               e.late, e.disqualified, (e.submitted_at IS NOT NULL) AS submitted,
               CASE WHEN e.submitted_at IS NOT NULL AND NOT e.disqualified THEN
                 rank() OVER (PARTITION BY (e.submitted_at IS NOT NULL AND NOT e.disqualified) ORDER BY e.score DESC, e.time_used_s ASC) END AS rank
        FROM public.challenge_entries e WHERE e.challenge_id = c.id
        LIMIT 2000) x),
    'badges', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'badge', b.badge, 'name', public.challenge_admin_name(b.user_id), 'at', b.awarded_at) ORDER BY b.awarded_at), '[]'::jsonb)
               FROM public.student_badges b WHERE b.challenge_id = c.id));
END $$;

-- p: {title?, subject?, starts_at?, ends_at?, minutes?, top_n?}. Moving the end into the future reopens it.
CREATE OR REPLACE FUNCTION public.admin_challenge_update(p_challenge uuid, p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.challenges;
  new_start timestamptz;
  new_end timestamptz;
  new_limit int;
BEGIN
  PERFORM public.challenge_admin_guard();
  SELECT * INTO c FROM public.challenges WHERE id = p_challenge FOR UPDATE;
  IF c.id IS NULL THEN RAISE EXCEPTION 'challenge not found'; END IF;
  new_start := coalesce((p ->> 'starts_at')::timestamptz, c.starts_at);
  new_end := coalesce((p ->> 'ends_at')::timestamptz, c.ends_at);
  IF new_end <= new_start THEN RAISE EXCEPTION 'the end must be after the start'; END IF;
  new_limit := coalesce((p ->> 'minutes')::int * 60, c.time_limit_s);
  IF new_limit NOT BETWEEN 60 AND 3600 THEN RAISE EXCEPTION 'time limit: 1 to 60 minutes'; END IF;
  UPDATE public.challenges SET
    title = coalesce(nullif(left(btrim(p ->> 'title'), 120), ''), title),
    subject = CASE WHEN p ? 'subject' THEN nullif(btrim(p ->> 'subject'), '') ELSE subject END,
    starts_at = new_start,
    ends_at = new_end,
    time_limit_s = new_limit,
    top_n = coalesce((p ->> 'top_n')::int, top_n),
    finalized_at = CASE WHEN new_end > now() THEN NULL ELSE finalized_at END
  WHERE id = c.id;
  IF new_limit <> c.time_limit_s THEN PERFORM public.challenge_regrade(c.id); END IF;
  RETURN jsonb_build_object('ok', true);
END $$;

CREATE OR REPLACE FUNCTION public.admin_challenge_delete(p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  DELETE FROM public.student_badges WHERE challenge_id = p_challenge;
  DELETE FROM public.challenges WHERE id = p_challenge;
  RETURN jsonb_build_object('ok', FOUND);
END $$;

-- 'weekly' | 'league' | 'finalize'
CREATE OR REPLACE FUNCTION public.admin_challenge_run(p_what text)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  RETURN CASE p_what
    WHEN 'weekly' THEN public.ensure_weekly_challenges(true)
    WHEN 'league' THEN public.ensure_monthly_league(true)
    WHEN 'finalize' THEN public.finalize_challenges()
    ELSE NULL END;
END $$;

-- A challenge for every student. p: {title, subject?, starts_at?, ends_at, minutes, top_n?, count?, questions?, notify?}
-- questions given → used as written; otherwise `count` random puzzles (of `subject`, or mixed).
CREATE OR REPLACE FUNCTION public.admin_challenge_create(p jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cid uuid;
  subj text := nullif(btrim(p ->> 'subject'), '');
  st timestamptz := coalesce((p ->> 'starts_at')::timestamptz, now());
  en timestamptz := (p ->> 'ends_at')::timestamptz;
  q jsonb;
  i int := 0;
  opts text[];
  ci int;
  ids uuid[];
BEGIN
  PERFORM public.challenge_admin_guard();
  IF char_length(btrim(coalesce(p ->> 'title', ''))) NOT BETWEEN 3 AND 120 THEN RAISE EXCEPTION 'title: 3 to 120 characters'; END IF;
  IF en IS NULL OR en <= st THEN RAISE EXCEPTION 'the end must be after the start'; END IF;
  INSERT INTO public.challenges (kind, title, subject, source, starts_at, ends_at, time_limit_s, top_n, season, created_by)
  VALUES ('special', btrim(p ->> 'title'), subj, CASE WHEN jsonb_typeof(p -> 'questions') = 'array' THEN 'bank' ELSE 'puzzles' END,
          st, en, greatest(1, least(coalesce((p ->> 'minutes')::int, 10), 60)) * 60,
          greatest(1, least(coalesce((p ->> 'top_n')::int, 5), 50)),
          to_char(st AT TIME ZONE 'Asia/Amman', 'YYYY-MM'), auth.uid())
  RETURNING id INTO cid;

  IF jsonb_typeof(p -> 'questions') = 'array' THEN
    IF jsonb_array_length(p -> 'questions') NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION '1 to 40 questions'; END IF;
    FOR q IN SELECT value FROM jsonb_array_elements(p -> 'questions') LOOP
      SELECT array_agg(left(btrim(x), 500)) INTO opts FROM jsonb_array_elements_text(q -> 'options') x WHERE btrim(x) <> '';
      ci := (q ->> 'correct_index')::int;
      IF char_length(coalesce(btrim(q ->> 'question'), '')) NOT BETWEEN 3 AND 1500 OR coalesce(array_length(opts, 1), 0) NOT BETWEEN 2 AND 6
         OR ci IS NULL OR ci < 0 OR ci >= array_length(opts, 1) THEN
        RAISE EXCEPTION 'question % is not a valid multiple-choice question', i + 1;
      END IF;
      INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, explanation, subject)
      VALUES (cid, i, btrim(q ->> 'question'), opts, ci, nullif(left(btrim(q ->> 'explanation'), 1500), ''), subj);
      i := i + 1;
    END LOOP;
  ELSE
    INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, subject)
    SELECT cid, (row_number() OVER ()) - 1, x.question, x.options, array_position(x.options, x.correct_answer) - 1, x.subject
    FROM (SELECT pz.question, pz.options, pz.correct_answer, pz.subject FROM public.subject_puzzles pz
          WHERE (subj IS NULL OR pz.subject = subj) AND array_position(pz.options, pz.correct_answer) IS NOT NULL
            AND array_length(pz.options, 1) BETWEEN 2 AND 6
          ORDER BY random() LIMIT greatest(3, least(coalesce((p ->> 'count')::int, 10), 40))) x;
    GET DIAGNOSTICS i = ROW_COUNT;
    IF i < 3 THEN RAISE EXCEPTION 'not enough puzzles for this subject (found %)', i; END IF;
  END IF;
  UPDATE public.challenges SET question_count = i WHERE id = cid;

  IF coalesce((p ->> 'notify')::boolean, false) THEN
    SELECT array_agg(DISTINCT u) INTO ids FROM (
      SELECT user_id u FROM public.students WHERE user_id IS NOT NULL
      UNION SELECT user_id FROM public.challenge_entries) s;
    IF ids IS NOT NULL THEN
      PERFORM public.notify_users(ids, 'challenge', 'تحدٍّ جديد: ' || left(btrim(p ->> 'title'), 80), i || ' أسئلة · من إدارة المنصة', '/challenges/' || cid);
    END IF;
  END IF;
  RETURN cid;
END $$;

-- ── admin: questions ─────────────────────────────────────────────────────────
-- Saves question p_idx (adds it when p_idx = the current count), then regrades every entry.
CREATE OR REPLACE FUNCTION public.admin_challenge_question_save(p_challenge uuid, p_idx int, p_question text, p_options text[],
                                                                p_correct int, p_explanation text DEFAULT NULL)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n int;
  opts text[];
BEGIN
  PERFORM public.challenge_admin_guard();
  SELECT array_agg(left(btrim(x), 500) ORDER BY o) INTO opts FROM unnest(p_options) WITH ORDINALITY u(x, o) WHERE btrim(x) <> '';
  IF char_length(coalesce(btrim(p_question), '')) NOT BETWEEN 3 AND 1500 OR coalesce(array_length(opts, 1), 0) NOT BETWEEN 2 AND 6
     OR p_correct IS NULL OR p_correct < 0 OR p_correct >= array_length(opts, 1) THEN
    RAISE EXCEPTION 'a question needs text, 2 to 6 options and the right one';
  END IF;
  SELECT count(*) INTO n FROM public.challenge_questions WHERE challenge_id = p_challenge;
  IF p_idx < 0 OR p_idx > n THEN RAISE EXCEPTION 'bad question number'; END IF;
  INSERT INTO public.challenge_questions (challenge_id, idx, question, options, correct_index, explanation, subject)
  VALUES (p_challenge, p_idx, btrim(p_question), opts, p_correct, nullif(left(btrim(p_explanation), 1500), ''),
          (SELECT subject FROM public.challenges WHERE id = p_challenge))
  ON CONFLICT (challenge_id, idx) DO UPDATE
    SET question = excluded.question, options = excluded.options, correct_index = excluded.correct_index, explanation = excluded.explanation;
  RETURN public.challenge_regrade(p_challenge);
END $$;

-- Removes question p_idx, shifts the later ones (and every stored answer) down, then regrades.
CREATE OR REPLACE FUNCTION public.admin_challenge_question_delete(p_challenge uuid, p_idx int)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  IF (SELECT count(*) FROM public.challenge_questions WHERE challenge_id = p_challenge) <= 1 THEN
    RAISE EXCEPTION 'a challenge needs at least one question';
  END IF;
  DELETE FROM public.challenge_questions WHERE challenge_id = p_challenge AND idx = p_idx;
  IF NOT FOUND THEN RAISE EXCEPTION 'question not found'; END IF;
  UPDATE public.challenge_questions SET idx = -idx - 1 WHERE challenge_id = p_challenge AND idx > p_idx;
  UPDATE public.challenge_questions SET idx = -idx - 2 WHERE challenge_id = p_challenge AND idx < 0;
  UPDATE public.challenge_entries SET answers = answers[1:p_idx] || answers[p_idx + 2:]
  WHERE challenge_id = p_challenge AND answers IS NOT NULL;
  RETURN public.challenge_regrade(p_challenge);
END $$;

-- ── admin: entries ───────────────────────────────────────────────────────────
-- 'disqualify' | 'restore' | 'reset' (delete the attempt: the student may play again)
CREATE OR REPLACE FUNCTION public.admin_challenge_entry(p_entry uuid, p_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  e public.challenge_entries;
BEGIN
  PERFORM public.challenge_admin_guard();
  SELECT * INTO e FROM public.challenge_entries WHERE id = p_entry FOR UPDATE;
  IF e.id IS NULL THEN RAISE EXCEPTION 'entry not found'; END IF;
  IF p_action = 'disqualify' THEN
    UPDATE public.challenge_entries SET disqualified = true WHERE id = e.id;
    DELETE FROM public.student_badges WHERE user_id = e.user_id AND challenge_id = e.challenge_id;
  ELSIF p_action = 'restore' THEN
    UPDATE public.challenge_entries SET disqualified = false WHERE id = e.id;
  ELSIF p_action = 'reset' THEN
    DELETE FROM public.student_badges WHERE user_id = e.user_id AND challenge_id = e.challenge_id;
    DELETE FROM public.challenge_entries WHERE id = e.id;
    IF e.submitted_at IS NOT NULL THEN
      UPDATE public.challenges SET entries_count = greatest(0, entries_count - 1) WHERE id = e.challenge_id;
    END IF;
  ELSE
    RAISE EXCEPTION 'unknown action %', p_action;
  END IF;
  RETURN jsonb_build_object('ok', true);
END $$;

-- ── admin: badges ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_challenge_badges(p_badge text DEFAULT NULL, p_q text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  RETURN (SELECT coalesce(jsonb_agg(x ORDER BY x.at DESC), '[]'::jsonb) FROM (
    SELECT b.id, b.badge, b.user_id, public.challenge_admin_name(b.user_id) AS name, b.awarded_at AS at,
           b.challenge_id, c.title AS challenge
    FROM public.student_badges b LEFT JOIN public.challenges c ON c.id = b.challenge_id
    WHERE (p_badge IS NULL OR b.badge = p_badge)
      AND (coalesce(btrim(p_q), '') = '' OR public.challenge_admin_name(b.user_id) ILIKE '%' || btrim(p_q) || '%' OR c.title ILIKE '%' || btrim(p_q) || '%')
    ORDER BY b.awarded_at DESC LIMIT 500) x);
END $$;

CREATE OR REPLACE FUNCTION public.admin_challenge_badge_revoke(p_badge_id bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  DELETE FROM public.student_badges WHERE id = p_badge_id;
  RETURN jsonb_build_object('ok', FOUND);
END $$;

CREATE OR REPLACE FUNCTION public.admin_challenge_badge_award(p_user uuid, p_badge text, p_challenge uuid DEFAULT NULL, p_notify boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  label text;
BEGIN
  PERFORM public.challenge_admin_guard();
  label := CASE p_badge WHEN 'first_challenge' THEN 'البداية' WHEN 'perfect' THEN 'العلامة الكاملة' WHEN 'five_challenges' THEN 'المثابر'
                        WHEN 'podium' THEN 'منصة التتويج' WHEN 'champion' THEN 'البطل' END;
  IF label IS NULL THEN RAISE EXCEPTION 'unknown badge'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user) THEN RAISE EXCEPTION 'user not found'; END IF;
  INSERT INTO public.student_badges (user_id, badge, challenge_id) VALUES (p_user, p_badge, p_challenge) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'already'); END IF;
  IF p_notify THEN PERFORM public.notify_users(ARRAY[p_user], 'challenge', 'حصلت على شارة «' || label || '» 🏅', 'من إدارة المنصة', '/challenges'); END IF;
  RETURN jsonb_build_object('ok', true);
END $$;

CREATE OR REPLACE FUNCTION public.admin_challenge_find_users(p_q text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.challenge_admin_guard();
  IF char_length(btrim(coalesce(p_q, ''))) < 2 THEN RETURN '[]'::jsonb; END IF;
  RETURN (SELECT coalesce(jsonb_agg(x), '[]'::jsonb) FROM (
    SELECT p.id, public.challenge_admin_name(p.id) AS name, p.username,
           (SELECT count(*) FROM public.challenge_entries e WHERE e.user_id = p.id AND e.submitted_at IS NOT NULL) AS played
    FROM public.profiles p
    WHERE p.full_name ILIKE '%' || btrim(p_q) || '%' OR p.username ILIKE '%' || btrim(p_q) || '%'
       OR EXISTS (SELECT 1 FROM public.students s WHERE s.user_id = p.id AND s.student_name ILIKE '%' || btrim(p_q) || '%')
    ORDER BY played DESC LIMIT 20) x);
END $$;

-- ── admin: season ────────────────────────────────────────────────────────────
-- p_season 'YYYY-MM' (Amman); students with real names, and schools by the average of their best 5 totals.
CREATE OR REPLACE FUNCTION public.admin_challenge_season(p_season text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ss text := coalesce(nullif(btrim(p_season), ''), to_char(now() AT TIME ZONE 'Asia/Amman', 'YYYY-MM'));
BEGIN
  PERFORM public.challenge_admin_guard();
  RETURN (
    WITH s AS (
      SELECT e.user_id, sum(e.score)::int AS pts, count(*)::int AS played,
             round(100.0 * sum(e.correct) / nullif(sum(e.total), 0))::int AS accuracy,
             (array_agg(e.school_name ORDER BY e.submitted_at DESC) FILTER (WHERE e.school_name IS NOT NULL))[1] AS school,
             rank() OVER (ORDER BY sum(e.score) DESC, count(*) DESC) AS rnk
      FROM public.challenge_entries e
      WHERE e.submitted_at IS NOT NULL AND NOT e.disqualified
        AND to_char(e.submitted_at AT TIME ZONE 'Asia/Amman', 'YYYY-MM') = ss
      GROUP BY e.user_id
    ), sch AS (
      SELECT school, pts, row_number() OVER (PARTITION BY school ORDER BY pts DESC) AS pos FROM s WHERE school IS NOT NULL
    )
    SELECT jsonb_build_object(
      'season', ss,
      'seasons', (SELECT coalesce(jsonb_agg(m ORDER BY m DESC), '[]'::jsonb) FROM (
                    SELECT DISTINCT to_char(submitted_at AT TIME ZONE 'Asia/Amman', 'YYYY-MM') m FROM public.challenge_entries WHERE submitted_at IS NOT NULL
                    UNION SELECT to_char(now() AT TIME ZONE 'Asia/Amman', 'YYYY-MM')) z),
      'students', (SELECT coalesce(jsonb_agg(jsonb_build_object('rank', rnk, 'user_id', user_id, 'name', public.challenge_admin_name(user_id),
                     'public_name', public.challenge_public_name(user_id), 'school', school, 'score', pts, 'played', played, 'accuracy', accuracy) ORDER BY rnk), '[]'::jsonb)
                   FROM s WHERE rnk <= 200),
      'schools', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', school, 'score', sc, 'players', n) ORDER BY sc DESC), '[]'::jsonb) FROM (
                    SELECT school, round(avg(pts) FILTER (WHERE pos <= 5))::int AS sc, count(*)::int AS n FROM sch GROUP BY school) g)));
END $$;

-- ── admin: settings ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_challenge_settings_set(p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r public.challenge_settings;
BEGIN
  PERFORM public.challenge_admin_guard();
  UPDATE public.challenge_settings SET
    paused = coalesce((p ->> 'paused')::boolean, paused),
    weekly_enabled = coalesce((p ->> 'weekly_enabled')::boolean, weekly_enabled),
    weekly_questions = coalesce((p ->> 'weekly_questions')::int, weekly_questions),
    weekly_minutes = coalesce((p ->> 'weekly_minutes')::int, weekly_minutes),
    league_enabled = coalesce((p ->> 'league_enabled')::boolean, league_enabled),
    league_questions = coalesce((p ->> 'league_questions')::int, league_questions),
    league_minutes = coalesce((p ->> 'league_minutes')::int, league_minutes),
    league_top_n = coalesce((p ->> 'league_top_n')::int, league_top_n),
    duels_enabled = coalesce((p ->> 'duels_enabled')::boolean, duels_enabled),
    duel_daily_limit = coalesce((p ->> 'duel_daily_limit')::int, duel_daily_limit),
    updated_at = now(), updated_by = auth.uid()
  WHERE id
  RETURNING * INTO r;
  RETURN to_jsonb(r) - 'id';
END $$;

-- ── grants: admin functions are for signed-in users (each checks is_platform_admin) ──
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'admin_challenge_overview()', 'admin_challenge_list(text, text, text)', 'admin_challenge_detail(uuid)',
    'admin_challenge_update(uuid, jsonb)', 'admin_challenge_delete(uuid)', 'admin_challenge_run(text)',
    'admin_challenge_create(jsonb)', 'admin_challenge_question_save(uuid, int, text, text[], int, text)',
    'admin_challenge_question_delete(uuid, int)', 'admin_challenge_entry(uuid, text)',
    'admin_challenge_badges(text, text)', 'admin_challenge_badge_revoke(bigint)',
    'admin_challenge_badge_award(uuid, text, uuid, boolean)', 'admin_challenge_find_users(text)',
    'admin_challenge_season(text)', 'admin_challenge_settings_set(jsonb)']
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $$;
