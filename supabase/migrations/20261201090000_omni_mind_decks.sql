-- «بطاقات تعليمية»: flashcard decks the omni-mind builds from the book pages, and which cards the
-- admin marked as known. Admin-only, same RLS pattern as the other omni_mind_* tables.
CREATE TABLE IF NOT EXISTS public.omni_mind_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_id uuid REFERENCES public.omni_mind_sessions(id) ON DELETE SET NULL,
  title text NOT NULL,
  subject text NOT NULL DEFAULT 'other',
  topic text,
  data jsonb NOT NULL,
  known jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  studied_at timestamptz
);
CREATE INDEX IF NOT EXISTS omni_mind_decks_user_idx ON public.omni_mind_decks (user_id, created_at DESC);
ALTER TABLE public.omni_mind_decks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS omni_mind_decks_admin ON public.omni_mind_decks;
CREATE POLICY omni_mind_decks_admin ON public.omni_mind_decks FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));
