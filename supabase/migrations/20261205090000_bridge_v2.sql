-- Phase 3: the new communication bridge.
--   1. parent_links: a parent is linked to a child only through a one-time code the child generates
--      (6 digits, 48 hours). This replaces matching the parent's typed child name / class.
--   2. can_view_student() now includes linked parents, so growth_profile, student_alerts and the
--      policies below pick them up. Parent access to notes, assignments and class chat moves to links.
--   3. Private teacher ↔ parent conversations about one child, with unread / read.
--   4. user_notifications: one inbox for every user, filled only by triggers (navbar bell).
--   5. assignment_status: the student marks a homework done, the teacher confirms.
--   6. A missed-homework rule in the nightly alerts.
--   7. weekly_reports: a Friday summary per linked child (shown in the parent space; emailed by the
--      weekly-report-email function once it is deployed).

-- ── helpers ──────────────────────────────────────────────────────────────────
-- A student's display name: their bridge registration, else their platform profile.
CREATE OR REPLACE FUNCTION public.student_display_name(p_student uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(
    (SELECT nullif(trim(student_name), '') FROM public.students WHERE user_id = p_student LIMIT 1),
    (SELECT coalesce(nullif(trim(full_name), ''), nullif(trim(username), '')) FROM public.profiles WHERE id = p_student),
    'الطالب');
$$;
REVOKE ALL ON FUNCTION public.student_display_name(uuid) FROM PUBLIC, anon, authenticated;

-- Does a teacher (by auth user) teach this student's class?
CREATE OR REPLACE FUNCTION public.teaches_student(p_teacher uuid, p_student uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.students s
    JOIN public.teachers t ON t.user_id = p_teacher
      AND (t.school_id = s.school_id OR t.school_name = s.school_name)
      AND t.grades_sections ? (s.grade || s.section)
    WHERE s.user_id = p_student);
$$;
REVOKE ALL ON FUNCTION public.teaches_student(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Is this student in the class an assignment was posted to?
CREATE OR REPLACE FUNCTION public.in_assignment_class(p_student uuid, p_assignment uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.class_assignments a
    JOIN public.teachers t ON t.id = a.teacher_id
    JOIN public.students s ON s.user_id = p_student AND s.grade = a.grade AND s.section = a.section
      AND (s.school_id = t.school_id OR s.school_name = a.school_name)
    WHERE a.id = p_assignment);
$$;
REVOKE ALL ON FUNCTION public.in_assignment_class(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.in_assignment_class(uuid, uuid) TO authenticated;

-- ── 1. Parent links ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.parent_links (
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (parent_user_id, student_user_id),
  CHECK (parent_user_id <> student_user_id)
);
CREATE INDEX IF NOT EXISTS parent_links_student ON public.parent_links (student_user_id);
ALTER TABLE public.parent_links ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS parent_links_read ON public.parent_links;
CREATE POLICY parent_links_read ON public.parent_links FOR SELECT TO authenticated
  USING (auth.uid() IN (parent_user_id, student_user_id) OR public.is_platform_admin(auth.uid()));
-- Either side may undo a link. New links only come from redeem_parent_link_code().
DROP POLICY IF EXISTS parent_links_unlink ON public.parent_links;
CREATE POLICY parent_links_unlink ON public.parent_links FOR DELETE TO authenticated
  USING (auth.uid() IN (parent_user_id, student_user_id));

CREATE TABLE IF NOT EXISTS public.parent_link_codes (
  student_user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^[0-9]{6}$'),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.parent_link_codes ENABLE ROW LEVEL SECURITY; -- no policies: RPCs only

CREATE TABLE IF NOT EXISTS public.parent_link_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS parent_link_attempts_user ON public.parent_link_attempts (user_id, at);
ALTER TABLE public.parent_link_attempts ENABLE ROW LEVEL SECURITY; -- no policies

ALTER TABLE public.parents ADD COLUMN IF NOT EXISTS weekly_email boolean NOT NULL DEFAULT true;

-- The student's code for linking a parent. Re-calling replaces the previous code.
CREATE OR REPLACE FUNCTION public.create_parent_link_code()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  uid uuid := auth.uid();
  c text;
  exp timestamptz := now() + interval '48 hours';
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '42501'; END IF;
  IF (SELECT count(*) FROM public.parent_links WHERE student_user_id = uid) >= 4 THEN
    RAISE EXCEPTION 'too many linked parents' USING ERRCODE = '22023';
  END IF;
  DELETE FROM public.parent_link_codes WHERE expires_at < now();
  LOOP
    c := lpad(((('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.parent_link_codes WHERE code = c AND student_user_id <> uid);
  END LOOP;
  INSERT INTO public.parent_link_codes (student_user_id, code, expires_at) VALUES (uid, c, exp)
  ON CONFLICT (student_user_id) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at, created_at = now();
  RETURN jsonb_build_object('code', c, 'expires_at', exp);
END $$;
REVOKE ALL ON FUNCTION public.create_parent_link_code() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_parent_link_code() TO authenticated;

-- Wrong codes never raise (a raise would roll back the attempt counter): they return ok=false.
CREATE OR REPLACE FUNCTION public.redeem_parent_link_code(p_code text, p_parent_name text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  digits text := regexp_replace(coalesce(p_code, ''), '[^0-9٠-٩]', '', 'g');
  kid uuid;
  kid_name text;
  s record;
  pname text := nullif(trim(left(coalesce(p_parent_name, ''), 80)), '');
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '42501'; END IF;
  -- Arabic-Indic digits typed on Arabic keyboards
  digits := translate(digits, '٠١٢٣٤٥٦٧٨٩', '0123456789');
  IF (SELECT count(*) FROM public.parent_link_attempts WHERE user_id = uid AND at > now() - interval '1 hour') >= 10 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'rate_limited');
  END IF;

  SELECT student_user_id INTO kid FROM public.parent_link_codes WHERE code = digits AND expires_at > now();
  IF kid IS NULL THEN
    INSERT INTO public.parent_link_attempts (user_id) VALUES (uid);
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid');
  END IF;
  IF kid = uid THEN RETURN jsonb_build_object('ok', false, 'reason', 'self'); END IF;
  IF (SELECT count(*) FROM public.parent_links WHERE parent_user_id = uid) >= 8 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'too_many');
  END IF;

  INSERT INTO public.parent_links (parent_user_id, student_user_id) VALUES (uid, kid) ON CONFLICT DO NOTHING;
  DELETE FROM public.parent_link_codes WHERE student_user_id = kid;
  kid_name := public.student_display_name(kid);

  -- The parent profile (the old columns keep the first child's class for older screens).
  SELECT * INTO s FROM public.students WHERE user_id = kid LIMIT 1;
  IF EXISTS (SELECT 1 FROM public.parents WHERE user_id = uid) THEN
    IF pname IS NOT NULL THEN UPDATE public.parents SET parent_name = pname, updated_at = now() WHERE user_id = uid; END IF;
  ELSE
    INSERT INTO public.parents (user_id, parent_name, student_name, grade, section, school_name)
    VALUES (uid, coalesce(pname, (SELECT coalesce(nullif(full_name, ''), username) FROM public.profiles WHERE id = uid), 'ولي أمر'),
            kid_name, coalesce(s.grade, ''), coalesce(s.section, ''), coalesce(s.school_name, ''));
  END IF;

  PERFORM public.notify_users(ARRAY[kid], 'parent_link', 'رُبط ولي أمر بحسابك',
    (SELECT parent_name FROM public.parents WHERE user_id = uid) || ' يتابع الآن واجباتك وملاحظاتك وملف نموّك.', '/student-dashboard');
  RETURN jsonb_build_object('ok', true, 'student_user_id', kid, 'name', kid_name);
END $$;
REVOKE ALL ON FUNCTION public.redeem_parent_link_code(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_parent_link_code(text, text) TO authenticated;

-- A parent's children, with their class when they registered one.
CREATE OR REPLACE FUNCTION public.my_children()
RETURNS TABLE (student_user_id uuid, name text, grade text, section text, school_name text, linked_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pl.student_user_id, public.student_display_name(pl.student_user_id), s.grade, s.section, s.school_name, pl.created_at
  FROM public.parent_links pl LEFT JOIN public.students s ON s.user_id = pl.student_user_id
  WHERE pl.parent_user_id = auth.uid()
  ORDER BY pl.created_at;
$$;
REVOKE ALL ON FUNCTION public.my_children() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_children() TO authenticated;

-- A student's linked parents, and the code waiting to be used.
CREATE OR REPLACE FUNCTION public.my_parents()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'parents', coalesce((SELECT jsonb_agg(jsonb_build_object('parent_user_id', pl.parent_user_id,
                 'name', coalesce(p.parent_name, 'ولي أمر'), 'linked_at', pl.created_at) ORDER BY pl.created_at)
               FROM public.parent_links pl LEFT JOIN public.parents p ON p.user_id = pl.parent_user_id
               WHERE pl.student_user_id = auth.uid()), '[]'::jsonb),
    'code', (SELECT jsonb_build_object('code', code, 'expires_at', expires_at) FROM public.parent_link_codes
             WHERE student_user_id = auth.uid() AND expires_at > now()));
$$;
REVOKE ALL ON FUNCTION public.my_parents() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_parents() TO authenticated;

-- ── 2. Who may see a student: add linked parents ─────────────────────────────
CREATE OR REPLACE FUNCTION public.can_view_student(p_viewer uuid, p_student uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_viewer IS NOT NULL AND (
    p_viewer = p_student
    OR public.is_platform_admin(p_viewer)
    OR EXISTS (SELECT 1 FROM public.parent_links pl WHERE pl.parent_user_id = p_viewer AND pl.student_user_id = p_student)
    OR public.teaches_student(p_viewer, p_student)
  );
$$;
REVOKE ALL ON FUNCTION public.can_view_student(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_student(uuid, uuid) TO authenticated;

-- Notes: by the linked child's account, not by a typed name.
DROP POLICY IF EXISTS "Parents can view notes for their student" ON public.class_notes;
DROP POLICY IF EXISTS "Linked parents view their child's notes" ON public.class_notes;
CREATE POLICY "Linked parents view their child's notes" ON public.class_notes FOR SELECT TO authenticated
  USING (student_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.parent_links pl WHERE pl.parent_user_id = auth.uid() AND pl.student_user_id = class_notes.student_user_id));

-- Assignments and class chat: the class of a linked child.
CREATE OR REPLACE FUNCTION public.parent_of_class(p_parent uuid, p_school text, p_grade text, p_section text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.parent_links pl JOIN public.students s ON s.user_id = pl.student_user_id
    WHERE pl.parent_user_id = p_parent AND s.school_name = p_school AND s.grade = p_grade AND s.section = p_section);
$$;
REVOKE ALL ON FUNCTION public.parent_of_class(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parent_of_class(uuid, text, text, text) TO authenticated;

DROP POLICY IF EXISTS "Parents can view assignments for their class" ON public.class_assignments;
DROP POLICY IF EXISTS "Linked parents view their child's class assignments" ON public.class_assignments;
CREATE POLICY "Linked parents view their child's class assignments" ON public.class_assignments FOR SELECT TO authenticated
  USING (public.parent_of_class(auth.uid(), school_name, grade, section));

DROP POLICY IF EXISTS "Parents can view chat for their class" ON public.class_chat_messages;
DROP POLICY IF EXISTS "Linked parents view their child's class chat" ON public.class_chat_messages;
CREATE POLICY "Linked parents view their child's class chat" ON public.class_chat_messages FOR SELECT TO authenticated
  USING (public.parent_of_class(auth.uid(), school_name, grade, section));

DROP POLICY IF EXISTS "Class members can post chat messages" ON public.class_chat_messages;
CREATE POLICY "Class members can post chat messages" ON public.class_chat_messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND (
    (user_type = 'teacher' AND EXISTS (SELECT 1 FROM public.teachers t WHERE t.user_id = auth.uid()
       AND t.school_name = class_chat_messages.school_name AND t.grades_sections ? (class_chat_messages.grade || class_chat_messages.section)))
    OR (user_type = 'parent' AND public.parent_of_class(auth.uid(), school_name, grade, section))
    OR (user_type = 'student' AND EXISTS (SELECT 1 FROM public.students s WHERE s.user_id = auth.uid()
       AND s.grade = class_chat_messages.grade AND s.section = class_chat_messages.section AND s.school_name = class_chat_messages.school_name))));

-- The teachers of a child's class (for parents: names on assignments, "message the teacher").
CREATE OR REPLACE FUNCTION public.child_teachers(p_student uuid)
RETURNS TABLE (teacher_id uuid, teacher_user_id uuid, teacher_name text, subject text, homeroom boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT t.id, t.user_id, t.teacher_name, t.subject_taught, t.homeroom_class = (s.grade || s.section)
  FROM public.students s
  JOIN public.teachers t ON (t.school_id = s.school_id OR t.school_name = s.school_name) AND t.grades_sections ? (s.grade || s.section)
  WHERE s.user_id = p_student AND public.can_view_student(auth.uid(), p_student)
  ORDER BY (t.homeroom_class = (s.grade || s.section)) DESC, t.teacher_name;
$$;
REVOKE ALL ON FUNCTION public.child_teachers(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.child_teachers(uuid) TO authenticated;

-- The linked parents of a teacher's students (to start a conversation from the teacher side).
CREATE OR REPLACE FUNCTION public.class_parents()
RETURNS TABLE (parent_user_id uuid, parent_name text, student_user_id uuid, student_name text, grade text, section text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pl.parent_user_id, coalesce(p.parent_name, 'ولي أمر'), s.user_id, s.student_name, s.grade, s.section
  FROM public.teachers t
  JOIN public.students s ON (t.school_id = s.school_id OR t.school_name = s.school_name) AND t.grades_sections ? (s.grade || s.section)
  JOIN public.parent_links pl ON pl.student_user_id = s.user_id
  LEFT JOIN public.parents p ON p.user_id = pl.parent_user_id
  WHERE t.user_id = auth.uid()
  ORDER BY s.grade, s.section, s.student_name;
$$;
REVOKE ALL ON FUNCTION public.class_parents() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.class_parents() TO authenticated;

-- ── 4. Notifications (before the triggers that fill them) ────────────────────
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX IF NOT EXISTS user_notifications_inbox ON public.user_notifications (user_id, created_at DESC);
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_notifications_read ON public.user_notifications;
CREATE POLICY user_notifications_read ON public.user_notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS user_notifications_delete ON public.user_notifications;
CREATE POLICY user_notifications_delete ON public.user_notifications FOR DELETE TO authenticated USING (user_id = auth.uid());
-- No insert/update policies: triggers write, mark_notifications_read() marks.

CREATE OR REPLACE FUNCTION public.notify_users(p_users uuid[], p_kind text, p_title text, p_body text, p_link text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.user_notifications (user_id, kind, title, body, link)
  SELECT DISTINCT u, p_kind, left(p_title, 200), left(p_body, 400), p_link
  FROM unnest(p_users) u WHERE u IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.notify_users(uuid[], text, text, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mark_notifications_read(p_ids bigint[] DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  UPDATE public.user_notifications SET read_at = now()
  WHERE user_id = auth.uid() AND read_at IS NULL AND (p_ids IS NULL OR id = ANY (p_ids));
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.mark_notifications_read(bigint[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_notifications_read(bigint[]) TO authenticated;

-- New assignment → the class's students and their linked parents.
CREATE OR REPLACE FUNCTION public.trg_assignment_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  kids uuid[];
  label text := CASE NEW.kind WHEN 'exam' THEN 'امتحان' WHEN 'worksheet' THEN 'ورقة عمل' WHEN 'project' THEN 'مشروع'
                              WHEN 'announcement' THEN 'إعلان' ELSE 'واجب' END;
  who text;
  v_body text;
BEGIN
  SELECT array_agg(s.user_id) INTO kids FROM public.students s JOIN public.teachers t ON t.id = NEW.teacher_id
  WHERE s.grade = NEW.grade AND s.section = NEW.section AND (s.school_id = t.school_id OR s.school_name = NEW.school_name);
  IF kids IS NULL THEN RETURN NEW; END IF;
  SELECT 'أ. ' || teacher_name || coalesce(' · ' || nullif(subject_taught, ''), '') INTO who FROM public.teachers WHERE id = NEW.teacher_id;
  v_body := coalesce(who, '') || CASE WHEN NEW.due_date IS NOT NULL THEN ' · التسليم ' || to_char(NEW.due_date, 'YYYY-MM-DD') ELSE '' END;
  PERFORM public.notify_users(kids, 'assignment', label || ' جديد: ' || NEW.assignment_name, v_body, '/student/assignments');
  PERFORM public.notify_users(ARRAY(SELECT parent_user_id FROM public.parent_links WHERE student_user_id = ANY (kids)),
    'assignment', label || ' جديد: ' || NEW.assignment_name, v_body, '/parent/assignments');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS class_assignments_notify ON public.class_assignments;
CREATE TRIGGER class_assignments_notify AFTER INSERT ON public.class_assignments
  FOR EACH ROW EXECUTE FUNCTION public.trg_assignment_notify();

-- New note about a student → the student and their linked parents.
CREATE OR REPLACE FUNCTION public.trg_note_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE title text := CASE NEW.kind WHEN 'positive' THEN 'إشادة من أ. ' WHEN 'concern' THEN 'تنبيه من أ. ' ELSE 'ملاحظة من أ. ' END || NEW.teacher_name;
BEGIN
  IF NEW.student_user_id IS NULL THEN RETURN NEW; END IF;
  PERFORM public.notify_users(ARRAY[NEW.student_user_id], 'note', title, NEW.description, '/student/notes');
  PERFORM public.notify_users(ARRAY(SELECT parent_user_id FROM public.parent_links WHERE student_user_id = NEW.student_user_id),
    'note', title || ' عن ' || NEW.student_name, NEW.description, '/parent/notes?child=' || NEW.student_user_id);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS class_notes_notify ON public.class_notes;
CREATE TRIGGER class_notes_notify AFTER INSERT ON public.class_notes
  FOR EACH ROW EXECUTE FUNCTION public.trg_note_notify();

-- A new open alert → the linked parents (teachers already see them on their panel).
CREATE OR REPLACE FUNCTION public.trg_alert_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_body text;
BEGIN
  v_body := CASE NEW.kind
    WHEN 'inactive' THEN 'لا نشاط على المنصة منذ ' || (NEW.details->>'days') || ' يوماً.'
    WHEN 'accuracy_drop' THEN 'تراجعت الدقة من ' || (NEW.details->>'before') || '% إلى ' || (NEW.details->>'recent') || '% في الأسبوعين الأخيرين.'
    WHEN 'low_exam' THEN 'علامة ' || (NEW.details->>'pct') || '% في امتحان «' || (NEW.details->>'exam') || '».'
    WHEN 'missed_assignments' THEN (NEW.details->>'missed') || ' واجبات لم تُسلَّم في الأسبوعين الأخيرين.'
    ELSE '' END;
  PERFORM public.notify_users(ARRAY(SELECT parent_user_id FROM public.parent_links WHERE student_user_id = NEW.user_id),
    'alert', 'تنبيه متابعة: ' || public.student_display_name(NEW.user_id), v_body, '/growth?student=' || NEW.user_id);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS student_alerts_notify ON public.student_alerts;
CREATE TRIGGER student_alerts_notify AFTER INSERT ON public.student_alerts
  FOR EACH ROW EXECUTE FUNCTION public.trg_alert_notify();

-- ── 3. Private teacher ↔ parent conversations ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bridge_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz,
  UNIQUE (teacher_user_id, parent_user_id, student_user_id)
);
CREATE INDEX IF NOT EXISTS bridge_conversations_parent ON public.bridge_conversations (parent_user_id);
ALTER TABLE public.bridge_conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS bridge_conversations_read ON public.bridge_conversations;
CREATE POLICY bridge_conversations_read ON public.bridge_conversations FOR SELECT TO authenticated
  USING (auth.uid() IN (teacher_user_id, parent_user_id));

CREATE TABLE IF NOT EXISTS public.bridge_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id uuid NOT NULL REFERENCES public.bridge_conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 4000),
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  CHECK (length(trim(body)) > 0 OR image_url IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS bridge_messages_conv ON public.bridge_messages (conversation_id, created_at);
ALTER TABLE public.bridge_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.in_conversation(p_conv uuid, p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.bridge_conversations c WHERE c.id = p_conv AND p_user IN (c.teacher_user_id, c.parent_user_id));
$$;
REVOKE ALL ON FUNCTION public.in_conversation(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.in_conversation(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS bridge_messages_read ON public.bridge_messages;
CREATE POLICY bridge_messages_read ON public.bridge_messages FOR SELECT TO authenticated
  USING (public.in_conversation(conversation_id, auth.uid()));
DROP POLICY IF EXISTS bridge_messages_send ON public.bridge_messages;
CREATE POLICY bridge_messages_send ON public.bridge_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND read_at IS NULL AND public.in_conversation(conversation_id, auth.uid()));
DROP POLICY IF EXISTS bridge_messages_delete ON public.bridge_messages;
CREATE POLICY bridge_messages_delete ON public.bridge_messages FOR DELETE TO authenticated
  USING (sender_id = auth.uid() AND read_at IS NULL);

-- Opens (or finds) the conversation about one child. A parent passes the teacher; a teacher passes the parent.
CREATE OR REPLACE FUNCTION public.open_conversation(p_student uuid, p_other uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  t uuid; p uuid; cid uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM public.parent_links WHERE parent_user_id = uid AND student_user_id = p_student)
     AND public.teaches_student(p_other, p_student) THEN
    p := uid; t := p_other;
  ELSIF public.teaches_student(uid, p_student)
     AND EXISTS (SELECT 1 FROM public.parent_links WHERE parent_user_id = p_other AND student_user_id = p_student) THEN
    t := uid; p := p_other;
  ELSE
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.bridge_conversations (teacher_user_id, parent_user_id, student_user_id) VALUES (t, p, p_student)
  ON CONFLICT (teacher_user_id, parent_user_id, student_user_id) DO UPDATE SET teacher_user_id = excluded.teacher_user_id
  RETURNING id INTO cid;
  RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.open_conversation(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_conversation(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.my_conversations()
RETURNS TABLE (id uuid, my_role text, other_user_id uuid, other_name text, other_subject text, student_user_id uuid, student_name text,
               last_message_at timestamptz, last_body text, last_sender uuid, unread integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id,
         CASE WHEN c.teacher_user_id = auth.uid() THEN 'teacher' ELSE 'parent' END,
         CASE WHEN c.teacher_user_id = auth.uid() THEN c.parent_user_id ELSE c.teacher_user_id END,
         CASE WHEN c.teacher_user_id = auth.uid() THEN coalesce(p.parent_name, 'ولي أمر') ELSE 'أ. ' || coalesce(t.teacher_name, 'المعلم') END,
         CASE WHEN c.teacher_user_id = auth.uid() THEN NULL ELSE t.subject_taught END,
         c.student_user_id, public.student_display_name(c.student_user_id),
         c.last_message_at, lm.body, lm.sender_id,
         (SELECT count(*)::int FROM public.bridge_messages m WHERE m.conversation_id = c.id AND m.sender_id <> auth.uid() AND m.read_at IS NULL)
  FROM public.bridge_conversations c
  LEFT JOIN public.teachers t ON t.user_id = c.teacher_user_id
  LEFT JOIN public.parents p ON p.user_id = c.parent_user_id
  LEFT JOIN LATERAL (SELECT CASE WHEN m.body <> '' THEN m.body ELSE '📷 صورة' END AS body, m.sender_id
                     FROM public.bridge_messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) lm ON true
  WHERE auth.uid() IN (c.teacher_user_id, c.parent_user_id)
  ORDER BY coalesce(c.last_message_at, c.created_at) DESC;
$$;
REVOKE ALL ON FUNCTION public.my_conversations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_conversations() TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_conversation_read(p_conv uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF NOT public.in_conversation(p_conv, auth.uid()) THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  UPDATE public.bridge_messages SET read_at = now() WHERE conversation_id = p_conv AND sender_id <> auth.uid() AND read_at IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.user_notifications SET read_at = now()
  WHERE user_id = auth.uid() AND kind = 'message' AND read_at IS NULL AND link LIKE '%c=' || p_conv::text;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.mark_conversation_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(uuid) TO authenticated;

-- New message → bump the conversation, and one (updated) notification per conversation for the other side.
CREATE OR REPLACE FUNCTION public.trg_message_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c record;
  v_rcpt uuid; v_link text; v_title text;
  preview text := CASE WHEN NEW.body <> '' THEN left(NEW.body, 160) ELSE '📷 صورة' END;
BEGIN
  SELECT * INTO c FROM public.bridge_conversations WHERE id = NEW.conversation_id;
  UPDATE public.bridge_conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  IF NEW.sender_id = c.teacher_user_id THEN
    v_rcpt := c.parent_user_id; v_link := '/parent/messages?c=' || c.id;
    SELECT 'رسالة من أ. ' || teacher_name INTO v_title FROM public.teachers WHERE user_id = c.teacher_user_id;
  ELSE
    v_rcpt := c.teacher_user_id; v_link := '/teacher/messages?c=' || c.id;
    SELECT 'رسالة من ' || parent_name INTO v_title FROM public.parents WHERE user_id = c.parent_user_id;
    v_title := coalesce(v_title, 'رسالة من ولي أمر') || ' (' || public.student_display_name(c.student_user_id) || ')';
  END IF;
  v_title := coalesce(v_title, 'رسالة جديدة');
  UPDATE public.user_notifications SET body = preview, title = v_title, created_at = now()
  WHERE user_id = v_rcpt AND kind = 'message' AND link = v_link AND read_at IS NULL;
  IF NOT FOUND THEN PERFORM public.notify_users(ARRAY[v_rcpt], 'message', v_title, preview, v_link); END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS bridge_messages_notify ON public.bridge_messages;
CREATE TRIGGER bridge_messages_notify AFTER INSERT ON public.bridge_messages
  FOR EACH ROW EXECUTE FUNCTION public.trg_message_notify();

-- ── 5. Homework completion ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.assignment_status (
  assignment_id uuid NOT NULL REFERENCES public.class_assignments(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  done_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  confirmed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  PRIMARY KEY (assignment_id, student_user_id)
);
CREATE INDEX IF NOT EXISTS assignment_status_student ON public.assignment_status (student_user_id);
ALTER TABLE public.assignment_status ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assignment_status_read ON public.assignment_status;
CREATE POLICY assignment_status_read ON public.assignment_status FOR SELECT TO authenticated
  USING (public.can_view_student(auth.uid(), student_user_id));
DROP POLICY IF EXISTS assignment_status_mark ON public.assignment_status;
CREATE POLICY assignment_status_mark ON public.assignment_status FOR INSERT TO authenticated
  WITH CHECK (student_user_id = auth.uid() AND confirmed_at IS NULL AND confirmed_by IS NULL
              AND public.in_assignment_class(auth.uid(), assignment_id));
-- The student can take back an unconfirmed "done".
DROP POLICY IF EXISTS assignment_status_unmark ON public.assignment_status;
CREATE POLICY assignment_status_unmark ON public.assignment_status FOR DELETE TO authenticated
  USING (student_user_id = auth.uid() AND confirmed_at IS NULL);

CREATE OR REPLACE FUNCTION public.owns_assignment(p_user uuid, p_assignment uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.class_assignments a JOIN public.teachers t ON t.id = a.teacher_id
                 WHERE a.id = p_assignment AND t.user_id = p_user);
$$;
REVOKE ALL ON FUNCTION public.owns_assignment(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Per assignment: students in the class, how many marked it done, how many the teacher confirmed.
CREATE OR REPLACE FUNCTION public.assignment_counts(p_ids uuid[])
RETURNS TABLE (assignment_id uuid, class_size integer, done integer, confirmed integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id,
         (SELECT count(*)::int FROM public.students s WHERE s.grade = a.grade AND s.section = a.section
            AND (s.school_id = t.school_id OR s.school_name = a.school_name)),
         (SELECT count(*)::int FROM public.assignment_status x WHERE x.assignment_id = a.id),
         (SELECT count(*)::int FROM public.assignment_status x WHERE x.assignment_id = a.id AND x.confirmed_at IS NOT NULL)
  FROM public.class_assignments a JOIN public.teachers t ON t.id = a.teacher_id
  WHERE a.id = ANY (p_ids) AND (t.user_id = auth.uid() OR public.is_platform_admin(auth.uid()));
$$;
REVOKE ALL ON FUNCTION public.assignment_counts(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assignment_counts(uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.assignment_roster(p_assignment uuid)
RETURNS TABLE (student_user_id uuid, student_name text, done_at timestamptz, confirmed_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.user_id, s.student_name, x.done_at, x.confirmed_at
  FROM public.class_assignments a JOIN public.teachers t ON t.id = a.teacher_id
  JOIN public.students s ON s.grade = a.grade AND s.section = a.section AND (s.school_id = t.school_id OR s.school_name = a.school_name)
  LEFT JOIN public.assignment_status x ON x.assignment_id = a.id AND x.student_user_id = s.user_id
  WHERE a.id = p_assignment AND (t.user_id = auth.uid() OR public.is_platform_admin(auth.uid()))
  ORDER BY (x.done_at IS NULL), s.student_name;
$$;
REVOKE ALL ON FUNCTION public.assignment_roster(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assignment_roster(uuid) TO authenticated;

-- The teacher confirms (or clears) a student's homework; confirming also records it as done.
CREATE OR REPLACE FUNCTION public.confirm_assignment(p_assignment uuid, p_student uuid, p_confirmed boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.owns_assignment(auth.uid(), p_assignment) OR NOT public.in_assignment_class(p_student, p_assignment) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  IF p_confirmed THEN
    INSERT INTO public.assignment_status (assignment_id, student_user_id, confirmed_at, confirmed_by)
    VALUES (p_assignment, p_student, now(), auth.uid())
    ON CONFLICT (assignment_id, student_user_id) DO UPDATE SET confirmed_at = now(), confirmed_by = auth.uid();
  ELSE
    DELETE FROM public.assignment_status WHERE assignment_id = p_assignment AND student_user_id = p_student;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.confirm_assignment(uuid, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_assignment(uuid, uuid, boolean) TO authenticated;

-- ── 6. Alerts: add missed homework ───────────────────────────────────────────
ALTER TABLE public.student_alerts DROP CONSTRAINT IF EXISTS student_alerts_kind_check;
ALTER TABLE public.student_alerts ADD CONSTRAINT student_alerts_kind_check
  CHECK (kind IN ('inactive', 'accuracy_drop', 'low_exam', 'missed_assignments'));

-- Rules (no mood or psychological guesses, only activity and results):
--   inactive            active in the last 90 days but nothing for 7+ days (high from 14 days)
--   accuracy_drop       last 14 days at least 20 points below the 14 days before, 10+ graded answers in each
--   low_exam            an online exam in the last 7 days under 50% (high under 30%)
--   missed_assignments  2+ homework / worksheets / projects due in the last 14 days and not marked done
--                       (high from 4). Only assignments someone in the class marked done count, so a
--                       class that does not use the "done" button never raises it.
CREATE OR REPLACE FUNCTION public.compute_student_alerts()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n int;
  today date := (now() AT TIME ZONE 'Asia/Amman')::date;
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

  INSERT INTO _alerts
  SELECT user_id, 'missed_assignments', CASE WHEN missed >= 4 THEN 'high' ELSE 'warning' END,
         jsonb_build_object('missed', missed, 'titles', titles)
  FROM (
    SELECT s.user_id, count(*)::int AS missed, (array_agg(a.assignment_name ORDER BY a.due_date DESC))[1:3] AS titles
    FROM public.class_assignments a
    JOIN public.teachers t ON t.id = a.teacher_id
    JOIN public.students s ON s.grade = a.grade AND s.section = a.section AND (s.school_id = t.school_id OR s.school_name = a.school_name)
    WHERE a.kind IN ('homework', 'worksheet', 'project')
      AND a.due_date BETWEEN today - 14 AND today - 1
      AND EXISTS (SELECT 1 FROM public.assignment_status x WHERE x.assignment_id = a.id)
      AND NOT EXISTS (SELECT 1 FROM public.assignment_status x WHERE x.assignment_id = a.id AND x.student_user_id = s.user_id)
    GROUP BY s.user_id
  ) m WHERE missed >= 2;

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

-- ── 7. Weekly reports ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.weekly_reports (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  week_end date NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  emailed_at timestamptz,
  UNIQUE (parent_user_id, student_user_id, week_start)
);
CREATE INDEX IF NOT EXISTS weekly_reports_unsent ON public.weekly_reports (created_at) WHERE emailed_at IS NULL;
ALTER TABLE public.weekly_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS weekly_reports_read ON public.weekly_reports;
CREATE POLICY weekly_reports_read ON public.weekly_reports FOR SELECT TO authenticated
  USING (parent_user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.parent_links pl
         WHERE pl.parent_user_id = auth.uid() AND pl.student_user_id = weekly_reports.student_user_id));

-- One child's week, deterministic from the records (dates in Amman time).
CREATE OR REPLACE FUNCTION public.weekly_report_data(p_student uuid, p_from date, p_to date)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH ev AS (
    SELECT *, (created_at AT TIME ZONE 'Asia/Amman')::date AS d FROM public.learning_events
    WHERE user_id = p_student AND created_at >= (p_from - 7)::timestamp AT TIME ZONE 'Asia/Amman'
      AND created_at < (p_to + 1)::timestamp AT TIME ZONE 'Asia/Amman'
  ), wk AS (SELECT * FROM ev WHERE d >= p_from), prev AS (SELECT * FROM ev WHERE d < p_from),
  st AS (SELECT * FROM public.students WHERE user_id = p_student LIMIT 1)
  SELECT jsonb_build_object(
    'name', public.student_display_name(p_student),
    'from', p_from, 'to', p_to,
    'activities', (SELECT count(*) FROM wk),
    'active_days', (SELECT count(DISTINCT d) FROM wk),
    'minutes', (SELECT coalesce(round(sum(duration_s) / 60.0), 0) FROM wk),
    'graded', (SELECT count(*) FROM wk WHERE correct IS NOT NULL),
    'acc', (SELECT round(100.0 * count(*) FILTER (WHERE correct) / nullif(count(*), 0)) FROM wk WHERE correct IS NOT NULL),
    'prev_acc', (SELECT round(100.0 * count(*) FILTER (WHERE correct) / nullif(count(*), 0)) FROM prev WHERE correct IS NOT NULL),
    'prev_activities', (SELECT count(*) FROM prev),
    'subjects', coalesce((SELECT jsonb_agg(x ORDER BY x.n DESC) FROM (
        SELECT coalesce(nullif(subject, ''), 'عام') AS subject, count(*) AS n, count(*) FILTER (WHERE correct IS NOT NULL) AS g,
               round(100.0 * count(*) FILTER (WHERE correct) / nullif(count(*) FILTER (WHERE correct IS NOT NULL), 0)) AS acc
        FROM wk GROUP BY 1 ORDER BY 2 DESC LIMIT 5) x), '[]'::jsonb),
    'exams', coalesce((SELECT jsonb_agg(jsonb_build_object('title', e.title, 'pct', round(100.0 * coalesce(s.final_score, s.auto_score) / nullif(
               CASE WHEN s.final_score IS NOT NULL THEN (SELECT count(*) FROM jsonb_object_keys(coalesce(s.results, '{}'::jsonb))) ELSE s.auto_total END, 0)))
             ORDER BY s.submitted_at)
        FROM public.online_exam_submissions s JOIN public.online_exams e ON e.id = s.exam_id
        WHERE s.user_id = p_student AND (s.submitted_at AT TIME ZONE 'Asia/Amman')::date BETWEEN p_from AND p_to), '[]'::jsonb),
    'assignments', (SELECT jsonb_build_object('due', count(*), 'done', count(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM public.assignment_status x WHERE x.assignment_id = a.id AND x.student_user_id = p_student)))
        FROM public.class_assignments a JOIN public.teachers t ON t.id = a.teacher_id, st
        WHERE a.kind IN ('homework', 'worksheet', 'project') AND a.due_date BETWEEN p_from AND p_to
          AND a.grade = st.grade AND a.section = st.section AND (st.school_id = t.school_id OR st.school_name = a.school_name)),
    'notes', coalesce((SELECT jsonb_agg(jsonb_build_object('kind', kind, 'teacher', teacher_name, 'text', left(description, 240)) ORDER BY created_at DESC)
        FROM public.class_notes WHERE student_user_id = p_student AND (created_at AT TIME ZONE 'Asia/Amman')::date BETWEEN p_from AND p_to), '[]'::jsonb),
    'alerts', coalesce((SELECT jsonb_agg(jsonb_build_object('kind', kind, 'severity', severity, 'details', details))
        FROM public.student_alerts WHERE user_id = p_student AND resolved_at IS NULL), '[]'::jsonb)
  );
$$;
REVOKE ALL ON FUNCTION public.weekly_report_data(uuid, date, date) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.build_weekly_reports()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Asia/Amman')::date;
  r record;
  n int := 0;
BEGIN
  FOR r IN SELECT parent_user_id, student_user_id FROM public.parent_links LOOP
    INSERT INTO public.weekly_reports (parent_user_id, student_user_id, week_start, week_end, data)
    VALUES (r.parent_user_id, r.student_user_id, today - 6, today, public.weekly_report_data(r.student_user_id, today - 6, today))
    ON CONFLICT (parent_user_id, student_user_id, week_start) DO UPDATE SET data = excluded.data, created_at = now();
    PERFORM public.notify_users(ARRAY[r.parent_user_id], 'weekly_report',
      'تقرير ' || public.student_display_name(r.student_user_id) || ' الأسبوعي جاهز', NULL,
      '/parent/reports?child=' || r.student_user_id);
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.build_weekly_reports() FROM PUBLIC, anon, authenticated;

-- Friday 14:00 Amman time (11:00 UTC).
DO $$
BEGIN
  PERFORM cron.unschedule('weekly-parent-reports') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'weekly-parent-reports');
  PERFORM cron.schedule('weekly-parent-reports', '0 11 * * 5', 'SELECT public.build_weekly_reports()');
END $$;

-- ── Realtime for the new inbox and private messages (RLS applies) ────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'user_notifications') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_notifications;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'bridge_messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bridge_messages;
  END IF;
END $$;
