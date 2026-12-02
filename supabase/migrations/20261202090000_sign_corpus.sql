-- Jordanian Sign Language recording corpus (docs/SIGN_TRANSLATOR_PLAN.md, day 3).
-- Signers record words in the platform; only landmark points are stored (no video), in a
-- private bucket under <user_id>/. Samples train the recognizer only after an admin approves them.
-- Jordan PDPL 24/2023 treats biometric data as sensitive: explicit consent is stored per signer,
-- adults only, and deleting the signer row removes every sample row (files are removed by the app).

-- Words to record
CREATE TABLE IF NOT EXISTS public.sign_corpus_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gloss text NOT NULL UNIQUE,
  word_ar text NOT NULL,
  category text NOT NULL DEFAULT 'عام',
  language text NOT NULL DEFAULT 'jos',
  sort int NOT NULL DEFAULT 0,
  target_per_signer int NOT NULL DEFAULT 25,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sign_corpus_words ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sign_corpus_words_read ON public.sign_corpus_words;
CREATE POLICY sign_corpus_words_read ON public.sign_corpus_words FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS sign_corpus_words_admin ON public.sign_corpus_words;
CREATE POLICY sign_corpus_words_admin ON public.sign_corpus_words FOR ALL TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

-- One signer profile per account, with the consent they gave
CREATE TABLE IF NOT EXISTS public.sign_corpus_signers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  age_group text NOT NULL CHECK (age_group IN ('18-29', '30-44', '45-59', '60+')),
  hearing_status text NOT NULL CHECK (hearing_status IN ('deaf', 'hard_of_hearing', 'interpreter', 'learner')),
  dominant_hand text NOT NULL CHECK (dominant_hand IN ('right', 'left')),
  region text,
  allow_credit boolean NOT NULL DEFAULT false,
  consent_version int NOT NULL,
  consent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sign_corpus_signers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sign_corpus_signers_own ON public.sign_corpus_signers;
CREATE POLICY sign_corpus_signers_own ON public.sign_corpus_signers FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS sign_corpus_signers_admin_read ON public.sign_corpus_signers;
CREATE POLICY sign_corpus_signers_admin_read ON public.sign_corpus_signers FOR SELECT TO authenticated
  USING (public.is_platform_admin(auth.uid()));

-- Recorded takes (metadata; landmark file in storage)
CREATE TABLE IF NOT EXISTS public.sign_corpus_samples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  signer_id uuid NOT NULL REFERENCES public.sign_corpus_signers(id) ON DELETE CASCADE,
  word_id uuid NOT NULL REFERENCES public.sign_corpus_words(id) ON DELETE RESTRICT,
  gloss text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  spec_version int NOT NULL,
  frame_count int NOT NULL CHECK (frame_count BETWEEN 5 AND 600),
  duration_ms int NOT NULL CHECK (duration_ms BETWEEN 200 AND 20000),
  hands_ratio real NOT NULL CHECK (hands_ratio BETWEEN 0 AND 1),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sign_corpus_samples_user_idx ON public.sign_corpus_samples (user_id, word_id);
CREATE INDEX IF NOT EXISTS sign_corpus_samples_status_idx ON public.sign_corpus_samples (status, created_at);
ALTER TABLE public.sign_corpus_samples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sign_corpus_samples_own_read ON public.sign_corpus_samples;
CREATE POLICY sign_corpus_samples_own_read ON public.sign_corpus_samples FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin(auth.uid()));

-- Owners insert their own pending takes into their own folder, with their own signer profile.
DROP POLICY IF EXISTS sign_corpus_samples_own_insert ON public.sign_corpus_samples;
CREATE POLICY sign_corpus_samples_own_insert ON public.sign_corpus_samples FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL
    AND storage_path LIKE auth.uid()::text || '/%'
    AND EXISTS (SELECT 1 FROM public.sign_corpus_signers s WHERE s.id = signer_id AND s.user_id = auth.uid())
  );

DROP POLICY IF EXISTS sign_corpus_samples_own_delete ON public.sign_corpus_samples;
CREATE POLICY sign_corpus_samples_own_delete ON public.sign_corpus_samples FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin(auth.uid()));

-- Only admins review (change status); owners cannot approve their own takes.
DROP POLICY IF EXISTS sign_corpus_samples_admin_update ON public.sign_corpus_samples;
CREATE POLICY sign_corpus_samples_admin_update ON public.sign_corpus_samples FOR UPDATE TO authenticated
  USING (public.is_platform_admin(auth.uid())) WITH CHECK (public.is_platform_admin(auth.uid()));

-- Private bucket for the gzip landmark files (format: src/features/sign-language/recorder/sampleFormat.ts)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('sign-corpus', 'sign-corpus', false, 2097152, ARRAY['application/octet-stream'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "sign corpus: owner writes own folder" ON storage.objects;
CREATE POLICY "sign corpus: owner writes own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'sign-corpus' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "sign corpus: owner or admin reads" ON storage.objects;
CREATE POLICY "sign corpus: owner or admin reads" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'sign-corpus'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_platform_admin(auth.uid())));

DROP POLICY IF EXISTS "sign corpus: owner or admin deletes" ON storage.objects;
CREATE POLICY "sign corpus: owner or admin deletes" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'sign-corpus'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_platform_admin(auth.uid())));

-- Starter classroom vocabulary (to be finalised with Deaf partners; admins can edit)
INSERT INTO public.sign_corpus_words (gloss, word_ar, category, sort) VALUES
  ('hello', 'مرحبا', 'تحيات وتواصل', 10), ('thanks', 'شكراً', 'تحيات وتواصل', 11),
  ('sorry', 'آسف', 'تحيات وتواصل', 12), ('please', 'من فضلك', 'تحيات وتواصل', 13),
  ('yes', 'نعم', 'تحيات وتواصل', 14), ('no', 'لا', 'تحيات وتواصل', 15),
  ('good', 'جيد', 'تحيات وتواصل', 16), ('bad', 'سيئ', 'تحيات وتواصل', 17),
  ('understand', 'فهمت', 'تحيات وتواصل', 18), ('not_understand', 'لم أفهم', 'تحيات وتواصل', 19),
  ('repeat', 'أعِد', 'تحيات وتواصل', 20), ('help', 'مساعدة', 'تحيات وتواصل', 21),
  ('question', 'سؤال', 'تحيات وتواصل', 22), ('answer', 'جواب', 'تحيات وتواصل', 23),
  ('teacher', 'معلم', 'المدرسة', 30), ('student', 'طالب', 'المدرسة', 31),
  ('school', 'مدرسة', 'المدرسة', 32), ('class', 'صف', 'المدرسة', 33),
  ('book', 'كتاب', 'المدرسة', 34), ('notebook', 'دفتر', 'المدرسة', 35),
  ('pen', 'قلم', 'المدرسة', 36), ('read', 'يقرأ', 'المدرسة', 37),
  ('write', 'يكتب', 'المدرسة', 38), ('learn', 'يتعلم', 'المدرسة', 39),
  ('exam', 'امتحان', 'المدرسة', 40), ('homework', 'واجب', 'المدرسة', 41),
  ('lesson', 'درس', 'المدرسة', 42), ('board', 'لوح', 'المدرسة', 43),
  ('library', 'مكتبة', 'المدرسة', 44), ('break', 'استراحة', 'المدرسة', 45),
  ('math', 'رياضيات', 'المواد', 50), ('science', 'علوم', 'المواد', 51),
  ('arabic', 'لغة عربية', 'المواد', 52), ('english', 'لغة إنجليزية', 'المواد', 53),
  ('computer', 'حاسوب', 'المواد', 54), ('history', 'تاريخ', 'المواد', 55),
  ('what', 'ماذا؟', 'أسئلة', 60), ('why', 'لماذا؟', 'أسئلة', 61),
  ('how', 'كيف؟', 'أسئلة', 62), ('where', 'أين؟', 'أسئلة', 63),
  ('when', 'متى؟', 'أسئلة', 64), ('who', 'من؟', 'أسئلة', 65),
  ('how_many', 'كم؟', 'أسئلة', 66),
  ('want', 'أريد', 'أفعال', 70), ('know', 'أعرف', 'أفعال', 71),
  ('think', 'أفكر', 'أفعال', 72), ('see', 'يرى', 'أفعال', 73),
  ('go', 'يذهب', 'أفعال', 74), ('come', 'يأتي', 'أفعال', 75),
  ('sit', 'اجلس', 'أفعال', 76), ('stand', 'قِف', 'أفعال', 77),
  ('wait', 'انتظر', 'أفعال', 78), ('finish', 'انتهى', 'أفعال', 79),
  ('start', 'ابدأ', 'أفعال', 80),
  ('mother', 'أم', 'أشخاص وأماكن', 90), ('father', 'أب', 'أشخاص وأماكن', 91),
  ('friend', 'صديق', 'أشخاص وأماكن', 92), ('home', 'بيت', 'أشخاص وأماكن', 93),
  ('deaf', 'أصم', 'أشخاص وأماكن', 94), ('sign_language', 'لغة الإشارة', 'أشخاص وأماكن', 95),
  ('today', 'اليوم', 'الزمن', 100), ('tomorrow', 'غداً', 'الزمن', 101),
  ('yesterday', 'أمس', 'الزمن', 102), ('now', 'الآن', 'الزمن', 103),
  ('morning', 'صباح', 'الزمن', 104)
ON CONFLICT (gloss) DO NOTHING;
