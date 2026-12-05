-- platform-ai / gemini-proxy daily limit: count a user's calls today per fn (ai_usage_log).

CREATE INDEX IF NOT EXISTS ai_usage_log_user_fn_day_idx
  ON public.ai_usage_log (user_id, fn, created_at DESC)
  WHERE user_id IS NOT NULL;
