-- حكاية وطن (hikayat-watan): what students add to the shared parts of the site: olives on the tree, the
-- فزعة register, family memories and museum pieces. Nothing is public until a platform admin approves it
-- in /admin → حكاية وطن. All access goes through the hikayat-watan Edge Function (service role);
-- platform admins may read the table.

CREATE TABLE IF NOT EXISTS public.hikaya_entries (
  kind text NOT NULL CHECK (kind IN ('stitches', 'fazaa', 'memories', 'museum')),
  -- made by the site; for an olive it is a hash of the name, so a name has one olive
  id text NOT NULL CHECK (id ~ '^[a-z0-9]{4,40}$'),
  doc jsonb NOT NULL CHECK (jsonb_typeof(doc) = 'object' AND length(doc::text) <= 4000),
  -- passport stamps of the student who owns this olive (class challenge points)
  stamps smallint NOT NULL DEFAULT 0 CHECK (stamps BETWEEN 0 AND 12),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  caller text NOT NULL, -- salted hash, for rate limiting only
  decided_at timestamptz,
  decided_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, id)
);
CREATE INDEX IF NOT EXISTS hikaya_entries_status_idx ON public.hikaya_entries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS hikaya_entries_caller_idx ON public.hikaya_entries (caller, created_at DESC);

ALTER TABLE public.hikaya_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hikaya_entries FROM anon, authenticated;
GRANT SELECT ON public.hikaya_entries TO authenticated;
DROP POLICY IF EXISTS hikaya_entries_admin_read ON public.hikaya_entries;
CREATE POLICY hikaya_entries_admin_read ON public.hikaya_entries FOR SELECT TO authenticated
  USING (public.is_platform_admin(auth.uid()));

-- Museum photos. Files have random names that are only shown once the piece is approved, only the
-- function uploads, and a rejected piece's photo is deleted.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('hikaya', 'hikaya', true, 1048576, ARRAY['image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
