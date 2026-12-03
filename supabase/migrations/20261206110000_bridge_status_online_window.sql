-- The «الجسر متصل / غير متصل» badge used a 20s window, while web-terminal-exec already treats the
-- computer as online for 90s (BRIDGE_ONLINE_MS). On a flaky route to Supabase one poll cycle can take
-- 20-35s, so the badge flickered to «غير متصل» while commands still went through. Same 90s here.
CREATE OR REPLACE FUNCTION public.bridge_status()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.team_has_role('principal')
      OR EXISTS (SELECT 1 FROM public.usage_quotas q WHERE q.user_id = auth.uid() AND q.enabled AND NOT q.banned)
    THEN coalesce((
      SELECT jsonb_build_object(
        'online', coalesce(d.last_seen_at > now() - interval '90 seconds', false),
        'last_seen_at', d.last_seen_at,
        'name', d.name,
        'host', d.info ->> 'host',
        'workdir', CASE WHEN public.team_has_role('principal') THEN d.info ->> 'workdir' END,
        'claude', d.info ->> 'claude',
        'running', (SELECT count(*) FROM public.bridge_jobs j WHERE j.device_id = d.id AND j.status = 'running'))
      FROM public.bridge_devices d WHERE NOT d.revoked ORDER BY d.last_seen_at DESC NULLS LAST LIMIT 1),
      jsonb_build_object('online', false, 'paired', false))
    ELSE NULL END
$$;
