-- Sign corpus recording is now done by the platform team only, without the volunteer consent form
-- (src/pages/SignCorpusRecorder.tsx). The signer profile is created automatically, so the details the
-- form used to ask for become optional, and only platform admins may add takes or upload files.

ALTER TABLE public.sign_corpus_signers ALTER COLUMN age_group DROP NOT NULL;
ALTER TABLE public.sign_corpus_signers ALTER COLUMN hearing_status DROP NOT NULL;

DROP POLICY IF EXISTS sign_corpus_samples_own_insert ON public.sign_corpus_samples;
CREATE POLICY sign_corpus_samples_own_insert ON public.sign_corpus_samples FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin(auth.uid())
    AND user_id = auth.uid()
    AND status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL
    AND storage_path LIKE auth.uid()::text || '/%'
    AND EXISTS (SELECT 1 FROM public.sign_corpus_signers s WHERE s.id = signer_id AND s.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "sign corpus: owner writes own folder" ON storage.objects;
CREATE POLICY "sign corpus: owner writes own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'sign-corpus' AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_platform_admin(auth.uid()));
