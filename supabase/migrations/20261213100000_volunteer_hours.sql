-- خطى التطوع: volunteers send their hours for approval. Nothing counts (total, badge, certificate) until a
-- platform admin approves it in /admin → خطى التطوع. All writes go through the volunteer-initiatives Edge
-- Function (service role); platform admins may read the table. Phones never leave the function.

CREATE TABLE IF NOT EXISTS public.volunteer_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- printed on the certificate, so a school can ask the admin about it
  code text NOT NULL UNIQUE DEFAULT ('KH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  -- set only when this phone really joined that initiative
  initiative_id uuid REFERENCES public.volunteer_initiatives(id) ON DELETE SET NULL,
  activity text NOT NULL CHECK (length(btrim(activity)) BETWEEN 3 AND 160),
  worked_on date NOT NULL,
  hours numeric(4,1) NOT NULL CHECK (hours BETWEEN 0.5 AND 12),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (phone ~ '^07[789][0-9]{7}$'),
  note text CHECK (note IS NULL OR length(note) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decision_note text CHECK (decision_note IS NULL OR length(decision_note) <= 500),
  decided_at timestamptz,
  decided_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS volunteer_hours_status_idx ON public.volunteer_hours (status, created_at DESC);
CREATE INDEX IF NOT EXISTS volunteer_hours_phone_idx ON public.volunteer_hours (phone, status);

ALTER TABLE public.volunteer_hours ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.volunteer_hours FROM anon, authenticated;
GRANT SELECT ON public.volunteer_hours TO authenticated;
DROP POLICY IF EXISTS volunteer_hours_admin_read ON public.volunteer_hours;
CREATE POLICY volunteer_hours_admin_read ON public.volunteer_hours FOR SELECT TO authenticated
  USING (public.is_platform_admin(auth.uid()));
