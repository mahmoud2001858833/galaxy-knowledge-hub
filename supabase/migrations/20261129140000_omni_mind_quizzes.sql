-- «اختبرني على الدرس»: quizzes generated from the exact book pages an answer cited, and the admin's
-- attempt (answers + score). Admin-only, same RLS pattern as the other omni_mind_* tables.

CREATE TABLE IF NOT EXISTS public.omni_mind_quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_id uuid REFERENCES public.omni_mind_sessions(id) ON DELETE SET NULL,
  title text NOT NULL,
  subject text NOT NULL DEFAULT 'other',
  topic text,
  data jsonb NOT NULL,
  score numeric(5, 2),
  answers jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS omni_mind_quizzes_user_idx ON public.omni_mind_quizzes (user_id, created_at DESC);
ALTER TABLE public.omni_mind_quizzes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS omni_mind_quizzes_admin ON public.omni_mind_quizzes;
CREATE POLICY omni_mind_quizzes_admin ON public.omni_mind_quizzes FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));
