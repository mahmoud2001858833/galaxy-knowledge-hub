-- DRAFT — not applied. مستقبل الطلاب (future.althrow.com) tables in the main project.
-- Same shape as students-future/supabase/migrations (final state), renamed future_*, with RLS.
-- Apply only with the owner's approval; test first with BEGIN; … ROLLBACK;
-- Admins of this platform are its two supervisors (future_user_roles), not the main platform's admins.

BEGIN;

CREATE TABLE IF NOT EXISTS public.future_user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'user')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.future_user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_user_roles_read_own ON public.future_user_roles;
CREATE POLICY future_user_roles_read_own ON public.future_user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.future_is_admin(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.future_user_roles WHERE user_id = _uid AND role = 'admin')
$$;
REVOKE EXECUTE ON FUNCTION public.future_is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.future_is_admin(uuid) TO authenticated, service_role;

-- only the two approved supervisors can ever hold the admin role (was lock_supervisors_accounts)
CREATE OR REPLACE FUNCTION public.future_lock_supervisors()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE v_email text;
BEGIN
  IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.role = 'admin' THEN
    SELECT lower(email) INTO v_email FROM auth.users WHERE id = NEW.user_id;
    IF coalesce(v_email, '') NOT IN ('mralrba0@gmail.com', 'jowmahmoud6@gmail.com') THEN
      RAISE EXCEPTION 'صلاحية الإشراف على مستقبل الطلاب للمشرفين المعتمدين فقط';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
DROP TRIGGER IF EXISTS future_lock_supervisors ON public.future_user_roles;
CREATE TRIGGER future_lock_supervisors BEFORE INSERT OR UPDATE ON public.future_user_roles
  FOR EACH ROW EXECUTE FUNCTION public.future_lock_supervisors();

CREATE TABLE IF NOT EXISTS public.future_data_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  field text NOT NULL,
  value text NOT NULL,
  source_url text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text NOT NULL DEFAULT 'admin',
  UNIQUE (entity_type, entity_id, field)
);
ALTER TABLE public.future_data_overrides ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_data_overrides_admin ON public.future_data_overrides;
CREATE POLICY future_data_overrides_admin ON public.future_data_overrides FOR ALL TO authenticated
  USING (public.future_is_admin(auth.uid())) WITH CHECK (public.future_is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.future_scan_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  trigger text NOT NULL DEFAULT 'cron',
  status text NOT NULL DEFAULT 'running',
  sources_checked integer NOT NULL DEFAULT 0,
  links_checked integer NOT NULL DEFAULT 0,
  broken_links integer NOT NULL DEFAULT 0,
  changes_found integer NOT NULL DEFAULT 0,
  reviewed_majors integer NOT NULL DEFAULT 0,
  status_changes integer NOT NULL DEFAULT 0,
  error text
);
ALTER TABLE public.future_scan_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_scan_runs_admin_read ON public.future_scan_runs;
CREATE POLICY future_scan_runs_admin_read ON public.future_scan_runs FOR SELECT TO authenticated
  USING (public.future_is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.future_pending_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_run_id uuid REFERENCES public.future_scan_runs(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  entity_label text NOT NULL,
  field text NOT NULL,
  field_label text NOT NULL,
  old_value text NOT NULL DEFAULT '',
  new_value text NOT NULL,
  source_url text,
  note text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid
);
ALTER TABLE public.future_pending_changes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_pending_changes_admin ON public.future_pending_changes;
CREATE POLICY future_pending_changes_admin ON public.future_pending_changes FOR ALL TO authenticated
  USING (public.future_is_admin(auth.uid())) WITH CHECK (public.future_is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.future_change_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  entity_label text NOT NULL,
  field text NOT NULL,
  field_label text NOT NULL,
  old_value text NOT NULL DEFAULT '',
  new_value text NOT NULL DEFAULT '',
  action text NOT NULL,
  actor text NOT NULL,
  source_url text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.future_change_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_change_log_admin_read ON public.future_change_log;
CREATE POLICY future_change_log_admin_read ON public.future_change_log FOR SELECT TO authenticated
  USING (public.future_is_admin(auth.uid()));
DROP POLICY IF EXISTS future_change_log_admin_append ON public.future_change_log;
CREATE POLICY future_change_log_admin_append ON public.future_change_log FOR INSERT TO authenticated
  WITH CHECK (public.future_is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.future_link_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  certification_id text NOT NULL UNIQUE,
  url text NOT NULL,
  ok boolean NOT NULL DEFAULT true,
  http_status integer,
  error text,
  checked_at timestamptz NOT NULL DEFAULT now(),
  last_ok_at timestamptz
);
ALTER TABLE public.future_link_checks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_link_checks_admin_read ON public.future_link_checks;
CREATE POLICY future_link_checks_admin_read ON public.future_link_checks FOR SELECT TO authenticated
  USING (public.future_is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.future_sources (
  key text PRIMARY KEY,
  name text NOT NULL,
  url text NOT NULL,
  last_reviewed_at timestamptz,
  last_status text,
  last_note text
);
ALTER TABLE public.future_sources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_sources_public_read ON public.future_sources;
CREATE POLICY future_sources_public_read ON public.future_sources FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.future_major_reviews (
  slug text PRIMARY KEY,
  last_reviewed_at timestamptz NOT NULL DEFAULT now(),
  last_scan_run_id uuid REFERENCES public.future_scan_runs(id) ON DELETE SET NULL,
  inferred_classification text,
  inferred_risk text,
  inferred_employment_rate text,
  evidence text,
  source_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.future_major_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_major_reviews_public_read ON public.future_major_reviews;
CREATE POLICY future_major_reviews_public_read ON public.future_major_reviews FOR SELECT TO anon, authenticated USING (true);

-- the weekly scan's secret tokens: service role only
CREATE TABLE IF NOT EXISTS public.future_scan_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.future_scan_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.future_scan_tokens FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.future_security_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type text NOT NULL,
  attempted_by text,
  target_account text,
  details text NOT NULL,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  is_resolved boolean NOT NULL DEFAULT false
);
ALTER TABLE public.future_security_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS future_security_alerts_admin ON public.future_security_alerts;
CREATE POLICY future_security_alerts_admin ON public.future_security_alerts FOR ALL TO authenticated
  USING (public.future_is_admin(auth.uid())) WITH CHECK (public.future_is_admin(auth.uid()));

INSERT INTO public.future_sources (key, name, url) VALUES
  ('csb', 'ديوان الخدمة المدنية والإدارة العامة', 'https://csb.gov.jo'),
  ('dos', 'دائرة الإحصاءات العامة', 'https://dosweb.dos.gov.jo'),
  ('mohe', 'وزارة التعليم العالي والبحث العلمي', 'https://mohe.gov.jo'),
  ('sajjil', 'منصة سجّل الوطنية للتشغيل', 'https://sajjil.gov.jo'),
  ('bayt', 'منصات تحليل سوق العمل الإقليمية', 'https://www.bayt.com')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.future_scan_tokens (token) VALUES (encode(extensions.gen_random_bytes(32), 'hex'));

-- the two supervisors, if they already have a ذروة العلم account
INSERT INTO public.future_user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE lower(email) IN ('mralrba0@gmail.com', 'jowmahmoud6@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;

COMMIT;
