-- جسر التواصل (rebuild): students get a real profile row and read access to their own class,
-- assignments get a due date / online link / kind, notes get a kind and an optional link to the
-- student's account, and chat posting is limited to members of the class.

-- 1) students ---------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  grade text NOT NULL,
  section text NOT NULL,
  school_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own profile" ON public.students;
CREATE POLICY "Students manage own profile" ON public.students
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- a teacher sees the roster of the classes they teach (to address notes to a student)
DROP POLICY IF EXISTS "Teachers view students in their classes" ON public.students;
CREATE POLICY "Teachers view students in their classes" ON public.students
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.teachers t
    WHERE t.user_id = auth.uid()
      AND t.school_name = students.school_name
      AND t.grades_sections ? (students.grade || students.section)
  ));

DROP POLICY IF EXISTS "Admins view all students" ON public.students;
CREATE POLICY "Admins view all students" ON public.students
  FOR SELECT TO authenticated USING (public.is_platform_admin(auth.uid()));

CREATE INDEX IF NOT EXISTS students_class_idx ON public.students (school_name, grade, section);

-- 2) assignments: due date, online link, kind -------------------------------------------------
ALTER TABLE public.class_assignments ADD COLUMN IF NOT EXISTS due_date date;
ALTER TABLE public.class_assignments ADD COLUMN IF NOT EXISTS link_url text;
ALTER TABLE public.class_assignments ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'homework';
CREATE INDEX IF NOT EXISTS class_assignments_class_idx ON public.class_assignments (school_name, grade, section);

DROP POLICY IF EXISTS "Students view assignments for their class" ON public.class_assignments;
CREATE POLICY "Students view assignments for their class" ON public.class_assignments
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.user_id = auth.uid()
      AND s.grade = class_assignments.grade
      AND s.section = class_assignments.section
      AND s.school_name = class_assignments.school_name
  ));

-- 3) notes: kind + optional student account ---------------------------------------------------
ALTER TABLE public.class_notes ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'general';
ALTER TABLE public.class_notes ADD COLUMN IF NOT EXISTS student_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

DROP POLICY IF EXISTS "Students view their own notes" ON public.class_notes;
CREATE POLICY "Students view their own notes" ON public.class_notes
  FOR SELECT TO authenticated USING (student_user_id = auth.uid());

DROP POLICY IF EXISTS "Teachers delete their notes" ON public.class_notes;
CREATE POLICY "Teachers delete their notes" ON public.class_notes
  FOR DELETE TO authenticated USING (EXISTS (
    SELECT 1 FROM public.teachers t WHERE t.id = class_notes.teacher_id AND t.user_id = auth.uid()
  ));

-- 4) chat: students read their class; only class members may post --------------------------
DROP POLICY IF EXISTS "Students can view chat for their class" ON public.class_chat_messages;
CREATE POLICY "Students can view chat for their class" ON public.class_chat_messages
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.user_id = auth.uid()
      AND s.grade = class_chat_messages.grade
      AND s.section = class_chat_messages.section
      AND s.school_name = class_chat_messages.school_name
  ));

DROP POLICY IF EXISTS "Users can insert chat messages" ON public.class_chat_messages;
DROP POLICY IF EXISTS "Class members can post chat messages" ON public.class_chat_messages;
CREATE POLICY "Class members can post chat messages" ON public.class_chat_messages
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND (
      (user_type = 'teacher' AND EXISTS (
        SELECT 1 FROM public.teachers t
        WHERE t.user_id = auth.uid()
          AND t.school_name = class_chat_messages.school_name
          AND t.grades_sections ? (class_chat_messages.grade || class_chat_messages.section)))
      OR (user_type = 'parent' AND EXISTS (
        SELECT 1 FROM public.parents p
        WHERE p.user_id = auth.uid()
          AND p.grade = class_chat_messages.grade
          AND p.section = class_chat_messages.section
          AND p.school_name = class_chat_messages.school_name))
      OR (user_type = 'student' AND EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.user_id = auth.uid()
          AND s.grade = class_chat_messages.grade
          AND s.section = class_chat_messages.section
          AND s.school_name = class_chat_messages.school_name))
    )
  );

DROP POLICY IF EXISTS "Authors delete own chat messages" ON public.class_chat_messages;
CREATE POLICY "Authors delete own chat messages" ON public.class_chat_messages
  FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.is_platform_admin(auth.uid()));

CREATE INDEX IF NOT EXISTS class_chat_messages_class_idx ON public.class_chat_messages (school_name, grade, section, created_at);
