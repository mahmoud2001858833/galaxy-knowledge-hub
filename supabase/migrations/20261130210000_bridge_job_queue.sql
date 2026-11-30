-- The bridge runs one job at a time, and agent jobs take 5–20 minutes. A job sent meanwhile used to be
-- dropped after 2 minutes in the queue ("لم يستلمه الجسر"), so two members could never work in turn.
-- Queued jobs now wait up to 60 minutes (the bridge accepts signed jobs up to 70 minutes old and refuses
-- any job id it has already seen).
CREATE OR REPLACE FUNCTION public.bridge_poll(p_device_id uuid, p_auth_key text, p_info jsonb DEFAULT NULL, p_reset boolean DEFAULT false)
RETURNS TABLE (id uuid, kind text, input text, resume_session text, is_principal boolean, issued_at bigint, signature text, user_email text, project text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  j public.bridge_jobs;
BEGIN
  IF NOT public.bridge_device_check(p_device_id, p_auth_key) THEN
    RAISE EXCEPTION 'device not authorized' USING ERRCODE = '28000';
  END IF;
  IF p_info IS NOT NULL THEN
    UPDATE public.bridge_devices SET info = p_info WHERE bridge_devices.id = p_device_id;
  END IF;
  IF p_reset THEN
    UPDATE public.bridge_jobs SET status = 'error', error = 'أُعيد تشغيل الجسر أثناء التنفيذ', finished_at = now()
    WHERE bridge_jobs.device_id = p_device_id AND bridge_jobs.status = 'running';
  END IF;
  -- jobs still waiting after 60 minutes are dropped
  UPDATE public.bridge_jobs SET status = 'error', error = 'لم يستلمه الجسر', finished_at = now()
  WHERE bridge_jobs.device_id = p_device_id AND bridge_jobs.status = 'queued' AND bridge_jobs.created_at < now() - interval '60 minutes';

  SELECT * INTO j FROM public.bridge_jobs bj
  WHERE bj.device_id = p_device_id AND bj.status = 'queued'
  ORDER BY bj.created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF j.id IS NULL THEN
    RETURN;
  END IF;
  UPDATE public.bridge_jobs SET status = 'running', started_at = now() WHERE bridge_jobs.id = j.id;
  RETURN QUERY SELECT j.id, j.kind, j.input, j.resume_session, j.is_principal, j.issued_at, j.signature,
    (SELECT s.email FROM public.user_terminal_sessions s WHERE s.id = j.session_id), j.project;
END $$;
REVOKE EXECUTE ON FUNCTION public.bridge_poll(uuid, text, jsonb, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bridge_poll(uuid, text, jsonb, boolean) TO anon, authenticated;
