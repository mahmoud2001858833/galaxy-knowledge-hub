-- DRAFT — not applied. مُدام (mudam.althrow.com) tables in the main project, renamed mudam_*.
-- Same shape as smart-upcycling-platform/supabase/schema.sql (+ the role/school columns its code
-- writes), with RLS. No trigger on auth.users: the app upserts mudam_profiles itself on sign-in
-- (supabaseSync.syncUserProfileRecord), so the main platform's own sign-up flow is untouched.
-- Apply only with the owner's approval; test first with BEGIN; … ROLLBACK;

BEGIN;

CREATE TABLE IF NOT EXISTS public.mudam_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  avatar_url text,
  role text,
  school text,
  environmental_points integer DEFAULT 40,
  completed_projects integer DEFAULT 1,
  co2_saved_kg numeric(10, 2) DEFAULT 0.0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.mudam_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS mudam_profiles_own ON public.mudam_profiles;
CREATE POLICY mudam_profiles_own ON public.mudam_profiles FOR ALL TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE IF NOT EXISTS public.mudam_saved_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  difficulty text,
  estimated_time text,
  materials jsonb DEFAULT '[]'::jsonb,
  steps jsonb DEFAULT '[]'::jsonb,
  lca_metrics jsonb DEFAULT '{}'::jsonb,
  image_url text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mudam_saved_projects_user_idx ON public.mudam_saved_projects (user_id, created_at DESC);
ALTER TABLE public.mudam_saved_projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS mudam_saved_projects_own ON public.mudam_saved_projects;
CREATE POLICY mudam_saved_projects_own ON public.mudam_saved_projects FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.mudam_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cert_code text UNIQUE NOT NULL,
  project_name text NOT NULL,
  total_offset_kg numeric(10, 2) NOT NULL,
  waste_diverted_kg numeric(10, 2) NOT NULL,
  issued_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);
ALTER TABLE public.mudam_certificates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS mudam_certificates_own ON public.mudam_certificates;
CREATE POLICY mudam_certificates_own ON public.mudam_certificates FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- written and read only by the mudam-ai edge function (service role); no browser access at all
CREATE TABLE IF NOT EXISTS public.mudam_usage_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'ok',
  user_id uuid,
  user_email text,
  visitor_id text,
  ip_hash text,
  model text,
  cost_usd numeric(12, 6),
  tokens integer,
  duration_ms integer,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS mudam_usage_events_created_idx ON public.mudam_usage_events (created_at DESC);
CREATE INDEX IF NOT EXISTS mudam_usage_events_kind_idx ON public.mudam_usage_events (kind, created_at DESC);
CREATE INDEX IF NOT EXISTS mudam_usage_events_ip_idx ON public.mudam_usage_events (ip_hash, kind, created_at DESC);
CREATE INDEX IF NOT EXISTS mudam_usage_events_user_idx ON public.mudam_usage_events (user_id, kind, created_at DESC);

CREATE TABLE IF NOT EXISTS public.mudam_generated_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid,
  user_email text,
  visitor_id text,
  ip_hash text,
  materials text,
  level text,
  project_type text,
  name text,
  model text,
  cost_usd numeric(12, 6),
  project jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS mudam_generated_projects_created_idx ON public.mudam_generated_projects (created_at DESC);

ALTER TABLE public.mudam_usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mudam_generated_projects ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mudam_usage_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.mudam_generated_projects FROM anon, authenticated;

COMMIT;
