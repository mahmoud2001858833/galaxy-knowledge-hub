-- حكاية وطن (AI Competition Upgrade):
-- 1) Vector + Trigram RAG store (`hikaya_knowledge_chunks`) for «جدة الأردن الذكية»
-- 2) Restoration/Reconstruction SHA-256 cache (`hikaya_ai_cache`)
-- 3) Stateless per-caller & global daily rate-limit counter (`hikaya_ai_usage`)
-- 4) Allow PNG in `hikaya` storage bucket for AI-restored exports

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

UPDATE storage.buckets
SET
  file_size_limit = 3145728,
  allowed_mime_types = ARRAY['image/jpeg', 'image/webp', 'image/png']
WHERE id = 'hikaya';

CREATE TABLE IF NOT EXISTS public.hikaya_knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_key text NOT NULL UNIQUE,
  source_type text NOT NULL CHECK (source_type IN ('hikaya_entry', 'landmark_seed', 'folklore_note')),
  entry_kind text,
  entry_id text,
  gov text NOT NULL DEFAULT 'jordan',
  title text NOT NULL,
  content text NOT NULL,
  attribution text NOT NULL DEFAULT 'الموسوعة التراثية لحكاية وطن',
  embedding extensions.vector(1536) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hikaya_kc_active_gov_idx
  ON public.hikaya_knowledge_chunks (is_active, gov);

CREATE INDEX IF NOT EXISTS hikaya_kc_embedding_hnsw_idx
  ON public.hikaya_knowledge_chunks
  USING hnsw (embedding extensions.vector_cosine_ops);

CREATE INDEX IF NOT EXISTS hikaya_kc_content_trgm_idx
  ON public.hikaya_knowledge_chunks
  USING gin ((title || ' ' || content) extensions.gin_trgm_ops);

ALTER TABLE public.hikaya_knowledge_chunks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hikaya_knowledge_chunks FROM anon, authenticated;
GRANT SELECT ON public.hikaya_knowledge_chunks TO authenticated;

DROP POLICY IF EXISTS hikaya_kc_admin_read ON public.hikaya_knowledge_chunks;
CREATE POLICY hikaya_kc_admin_read ON public.hikaya_knowledge_chunks
  FOR SELECT TO authenticated
  USING (public.is_platform_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.match_hikaya_knowledge(
  query_embedding extensions.vector(1536),
  query_text text DEFAULT '',
  filter_gov text DEFAULT NULL,
  match_count int DEFAULT 5,
  min_similarity float DEFAULT 0.35
)
RETURNS TABLE (
  source_key text,
  source_type text,
  entry_kind text,
  entry_id text,
  gov text,
  title text,
  content text,
  attribution text,
  score float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  WITH scored AS (
    SELECT
      k.source_key,
      k.source_type,
      k.entry_kind,
      k.entry_id,
      k.gov,
      k.title,
      k.content,
      k.attribution,
      (
        0.74 * (1.0 - (k.embedding <=> query_embedding)) +
        0.26 * COALESCE(extensions.similarity(k.title || ' ' || k.content, COALESCE(query_text, '')), 0.0)
      )::float AS score,
      (1.0 - (k.embedding <=> query_embedding))::float AS vec_sim
    FROM public.hikaya_knowledge_chunks k
    WHERE k.is_active = true
      AND (
        filter_gov IS NULL
        OR filter_gov = ''
        OR k.gov = filter_gov
        OR k.gov = 'jordan'
      )
  )
  SELECT
    source_key,
    source_type,
    entry_kind,
    entry_id,
    gov,
    title,
    content,
    attribution,
    score
  FROM scored
  WHERE vec_sim >= min_similarity OR score >= min_similarity
  ORDER BY
    CASE WHEN filter_gov IS NOT NULL AND filter_gov <> '' AND gov = filter_gov THEN 0 ELSE 1 END,
    score DESC
  LIMIT GREATEST(1, LEAST(match_count, 12));
$$;

REVOKE ALL ON FUNCTION public.match_hikaya_knowledge(extensions.vector, text, text, int, float) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.match_hikaya_knowledge(extensions.vector, text, text, int, float) TO service_role;

-- Cache for heritage photo restoration & landmark visual reconstruction
CREATE TABLE IF NOT EXISTS public.hikaya_ai_cache (
  cache_key text PRIMARY KEY,
  mode text NOT NULL CHECK (mode IN ('restore', 'reconstruct')),
  gov text,
  result_path text NOT NULL,
  historical_note jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.hikaya_ai_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hikaya_ai_cache FROM anon, authenticated;

-- Hourly per-caller + daily global rate-limit log for open unauthenticated AI endpoints
CREATE TABLE IF NOT EXISTS public.hikaya_ai_usage (
  id bigserial PRIMARY KEY,
  caller text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('restore', 'live_voice', 'guide_image', 'guide_plan', 'guide_identify')),
  amman_day date NOT NULL DEFAULT (timezone('Asia/Amman', now()))::date,
  is_judge boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hikaya_ai_usage_caller_idx
  ON public.hikaya_ai_usage (kind, caller, created_at DESC);
CREATE INDEX IF NOT EXISTS hikaya_ai_usage_day_idx
  ON public.hikaya_ai_usage (kind, amman_day);

ALTER TABLE public.hikaya_ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hikaya_ai_usage FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.hikaya_ai_quota_consume(
  p_caller text,
  p_kind text,
  p_caller_hourly_limit int,
  p_daily_limit int,
  p_is_judge boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_day date := (timezone('Asia/Amman', now()))::date;
  v_hourly int;
  v_daily int;
BEGIN
  IF NOT p_is_judge THEN
    SELECT count(*) INTO v_hourly
    FROM public.hikaya_ai_usage
    WHERE kind = p_kind
      AND caller = p_caller
      AND is_judge = false
      AND created_at >= now() - interval '1 hour';

    IF v_hourly >= p_caller_hourly_limit THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'hourly_limit',
        'hourly_used', v_hourly,
        'hourly_limit', p_caller_hourly_limit
      );
    END IF;

    SELECT count(*) INTO v_daily
    FROM public.hikaya_ai_usage
    WHERE kind = p_kind
      AND amman_day = v_day
      AND is_judge = false;

    IF v_daily >= p_daily_limit THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'daily_limit',
        'daily_used', v_daily,
        'daily_limit', p_daily_limit
      );
    END IF;
  END IF;

  INSERT INTO public.hikaya_ai_usage (caller, kind, amman_day, is_judge)
  VALUES (p_caller, p_kind, v_day, p_is_judge);

  RETURN jsonb_build_object('allowed', true, 'judge', p_is_judge);
END;
$$;

REVOKE ALL ON FUNCTION public.hikaya_ai_quota_consume(text, text, int, int, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hikaya_ai_quota_consume(text, text, int, int, boolean) TO service_role;
