-- DRAFT — not applied. platform-ai / gemini-proxy count a user's calls today on every request:
--   ai_usage_log WHERE fn = … AND user_id = … AND created_at >= today
-- The table only has an index on created_at, so add one that matches the daily-limit query.
-- Safe and additive. Apply with the owner's approval.
CREATE INDEX IF NOT EXISTS ai_usage_log_user_fn_day_idx
  ON public.ai_usage_log (user_id, fn, created_at DESC)
  WHERE user_id IS NOT NULL;
