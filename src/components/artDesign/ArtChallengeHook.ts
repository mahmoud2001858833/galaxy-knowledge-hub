import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStored } from '@/features/btec-lab/shared/useStored';
import { readImage } from '@/features/btec-lab/shared/imageFile';
import { toast } from 'sonner';
import {
  ART_CHALLENGE_PROMPTS,
  ArtChallengePrompt,
  ArtPromptGroup,
  ArtPromptLevel,
  computeRemainingSeconds,
  filterPrompts,
  pickNextPrompt,
} from './ArtChallengePrompts';

export interface ActiveChallengePrompt {
  id: string;
  title: string;
  group?: ArtPromptGroup;
  level?: ArtPromptLevel;
  constraint?: string;
  hint?: string;
  source: 'curated' | 'ai';
}

export type ChallengeWorkMode = 'draw' | 'upload';

interface PersistedChallengeDraft {
  active: boolean;
  prompt: ActiveChallengePrompt | null;
  durationMinutes: number | null;
  endAtMs: number | null;
  pausedRemainingSec: number | null;
  isPaused: boolean;
  workMode: ChallengeWorkMode;
  canvasDataUrl: string | null;
  uploadedImage: string | null;
  imageTooLargeToPersist: boolean;
}

const MAX_STORED_IMAGE_BYTES = 500 * 1024;

const EMPTY_DRAFT: PersistedChallengeDraft = {
  active: false,
  prompt: null,
  durationMinutes: 20,
  endAtMs: null,
  pausedRemainingSec: null,
  isPaused: false,
  workMode: 'draw',
  canvasDataUrl: null,
  uploadedImage: null,
  imageTooLargeToPersist: false,
};

function parseDraft(raw: unknown): PersistedChallengeDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.active !== 'boolean') return null;

  let prompt: ActiveChallengePrompt | null = null;
  if (obj.prompt && typeof obj.prompt === 'object') {
    const p = obj.prompt as Record<string, unknown>;
    if (typeof p.id === 'string' && typeof p.title === 'string') {
      prompt = {
        id: p.id,
        title: p.title,
        group: typeof p.group === 'string' ? (p.group as ArtPromptGroup) : undefined,
        level: typeof p.level === 'string' ? (p.level as ArtPromptLevel) : undefined,
        constraint: typeof p.constraint === 'string' ? p.constraint : undefined,
        hint: typeof p.hint === 'string' ? p.hint : undefined,
        source: p.source === 'ai' ? 'ai' : 'curated',
      };
    }
  }

  const durationMinutes =
    obj.durationMinutes === null ||
    (typeof obj.durationMinutes === 'number' && [10, 20, 30, 60].includes(obj.durationMinutes))
      ? (obj.durationMinutes as number | null)
      : 20;

  return {
    active: obj.active && prompt !== null,
    prompt,
    durationMinutes,
    endAtMs: typeof obj.endAtMs === 'number' && Number.isFinite(obj.endAtMs) ? obj.endAtMs : null,
    pausedRemainingSec:
      typeof obj.pausedRemainingSec === 'number' && Number.isFinite(obj.pausedRemainingSec)
        ? Math.max(0, Math.floor(obj.pausedRemainingSec))
        : null,
    isPaused: Boolean(obj.isPaused),
    workMode: obj.workMode === 'upload' ? 'upload' : 'draw',
    canvasDataUrl:
      typeof obj.canvasDataUrl === 'string' && obj.canvasDataUrl.length <= MAX_STORED_IMAGE_BYTES
        ? obj.canvasDataUrl
        : null,
    uploadedImage:
      typeof obj.uploadedImage === 'string' && obj.uploadedImage.length <= MAX_STORED_IMAGE_BYTES
        ? obj.uploadedImage
        : null,
    imageTooLargeToPersist: Boolean(obj.imageTooLargeToPersist),
  };
}

function toActivePrompt(p: ArtChallengePrompt): ActiveChallengePrompt {
  return {
    id: p.id,
    title: p.title,
    group: p.group,
    level: p.level,
    constraint: p.constraint,
    hint: p.hint,
    source: 'curated',
  };
}

export function useArtChallenge() {
  const [draft, setDraft] = useStored<PersistedChallengeDraft>(
    'art-challenge-draft',
    EMPTY_DRAFT,
    parseDraft,
  );

  // Filters for browsing/picking curated prompts
  const [selectedGroup, setSelectedGroup] = useState<ArtPromptGroup | 'all'>('all');
  const [selectedLevel, setSelectedLevel] = useState<ArtPromptLevel | 'all'>('all');
  const [previewPrompt, setPreviewPrompt] = useState<ActiveChallengePrompt>(() =>
    toActivePrompt(ART_CHALLENGE_PROMPTS[0]),
  );

  // Volatile image state (holds images even if > 500 KB for current visit)
  const [liveCanvasUrl, setLiveCanvasUrl] = useState<string | null>(() => draft.canvasDataUrl);
  const [liveUploadedImage, setLiveUploadedImage] = useState<string | null>(() => draft.uploadedImage);

  // Async & UI states
  const [isGettingAiPrompt, setIsGettingAiPrompt] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<string | null>(null);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [timeUpNotified, setTimeUpNotified] = useState(false);

  // Wall-clock synced remaining seconds
  const [remainingSec, setRemainingSec] = useState<number>(() => {
    if (!draft.active || draft.durationMinutes === null) return 0;
    if (draft.isPaused) return draft.pausedRemainingSec ?? draft.durationMinutes * 60;
    return computeRemainingSeconds(draft.endAtMs, Date.now());
  });

  const filteredPool = useMemo(
    () => filterPrompts(selectedGroup, selectedLevel),
    [selectedGroup, selectedLevel],
  );

  const syncRemaining = useCallback(() => {
    if (!draft.active || draft.durationMinutes === null) {
      setRemainingSec(0);
      return;
    }
    if (draft.isPaused) {
      setRemainingSec(draft.pausedRemainingSec ?? 0);
      return;
    }
    const next = computeRemainingSeconds(draft.endAtMs, Date.now());
    setRemainingSec(next);
    if (next === 0 && draft.endAtMs !== null && !timeUpNotified) {
      setTimeUpNotified(true);
      toast.info('انتهى وقت التحدي. يمكنك الآن اعتماد عملك وطلب التقييم الآلي.');
    }
  }, [draft.active, draft.durationMinutes, draft.endAtMs, draft.isPaused, draft.pausedRemainingSec, timeUpNotified]);

  useEffect(() => {
    syncRemaining();
    if (!draft.active || draft.durationMinutes === null || draft.isPaused) return;

    const timer = window.setInterval(syncRemaining, 500);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncRemaining();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [draft.active, draft.durationMinutes, draft.isPaused, syncRemaining]);

  const drawAnotherPreview = useCallback(
    (groupOverride?: ArtPromptGroup | 'all', levelOverride?: ArtPromptLevel | 'all') => {
      const g = groupOverride ?? selectedGroup;
      const l = levelOverride ?? selectedLevel;
      const pool = filterPrompts(g, l);
      const next = pickNextPrompt(pool, previewPrompt.id);
      setPreviewPrompt(toActivePrompt(next));
    },
    [selectedGroup, selectedLevel, previewPrompt.id],
  );

  const selectGroup = useCallback(
    (group: ArtPromptGroup | 'all') => {
      setSelectedGroup(group);
      const pool = filterPrompts(group, selectedLevel);
      if (pool.length > 0 && !pool.some((p) => p.id === previewPrompt.id)) {
        setPreviewPrompt(toActivePrompt(pool[0]));
      }
    },
    [selectedLevel, previewPrompt.id],
  );

  const selectLevel = useCallback(
    (level: ArtPromptLevel | 'all') => {
      setSelectedLevel(level);
      const pool = filterPrompts(selectedGroup, level);
      if (pool.length > 0 && !pool.some((p) => p.id === previewPrompt.id)) {
        setPreviewPrompt(toActivePrompt(pool[0]));
      }
    },
    [selectedGroup, previewPrompt.id],
  );

  const setDurationMinutes = useCallback(
    (minutes: number | null) => {
      setDraft((prev) => ({ ...prev, durationMinutes: minutes }));
    },
    [setDraft],
  );

  /** Preserves existing art-service challenge-prompt edge function call. */
  const fetchAiPrompt = useCallback(async () => {
    setIsGettingAiPrompt(true);
    try {
      const { data, error } = await supabase.functions.invoke('art-service', {
        body: { action: 'challenge-prompt' },
      });
      if (error || !data?.prompt) {
        throw new Error(error?.message || 'تعذّر جلب فكرة من المساعد الآلي');
      }
      const aiPrompt: ActiveChallengePrompt = {
        id: `ai-${Date.now()}`,
        title: String(data.prompt).trim(),
        source: 'ai',
      };
      if (draft.active) {
        setDraft((prev) => ({ ...prev, prompt: aiPrompt }));
      } else {
        setPreviewPrompt(aiPrompt);
      }
      toast.success('وصلت فكرة جديدة من المساعد الآلي.');
    } catch {
      toast.error('تعذّر الاتصال بالمساعد الآلي حاليا. يمكنك السحب من بنك الأفكار الجاهز.');
    } finally {
      setIsGettingAiPrompt(false);
    }
  }, [draft.active, setDraft]);

  const startChallenge = useCallback(
    (promptToUse?: ActiveChallengePrompt) => {
      const chosen = promptToUse ?? previewPrompt;
      const mins = draft.durationMinutes;
      const now = Date.now();
      const endAtMs = mins !== null ? now + mins * 60 * 1000 : null;

      setTimeUpNotified(false);
      setEvaluation(null);
      setEvaluationError(null);
      setUploadError(null);
      setLiveUploadedImage(null);
      setLiveCanvasUrl(null);
      setRemainingSec(mins !== null ? mins * 60 : 0);

      setDraft({
        active: true,
        prompt: chosen,
        durationMinutes: mins,
        endAtMs,
        pausedRemainingSec: null,
        isPaused: false,
        workMode: 'draw',
        canvasDataUrl: null,
        uploadedImage: null,
        imageTooLargeToPersist: false,
      });
    },
    [draft.durationMinutes, previewPrompt, setDraft],
  );

  const swapActivePrompt = useCallback(() => {
    const pool = filterPrompts(selectedGroup, selectedLevel);
    const next = pickNextPrompt(pool, draft.prompt?.id);
    setDraft((prev) => ({ ...prev, prompt: toActivePrompt(next) }));
  }, [draft.prompt?.id, selectedGroup, selectedLevel, setDraft]);

  const togglePause = useCallback(() => {
    setDraft((prev) => {
      if (!prev.active || prev.durationMinutes === null) return prev;
      if (prev.isPaused) {
        const rem = prev.pausedRemainingSec ?? 0;
        if (rem <= 0) return prev;
        return {
          ...prev,
          isPaused: false,
          endAtMs: Date.now() + rem * 1000,
          pausedRemainingSec: null,
        };
      }
      const rem = computeRemainingSeconds(prev.endAtMs, Date.now());
      return {
        ...prev,
        isPaused: true,
        endAtMs: null,
        pausedRemainingSec: rem,
      };
    });
  }, [setDraft]);

  const setWorkMode = useCallback(
    (mode: ChallengeWorkMode) => {
      setDraft((prev) => ({ ...prev, workMode: mode }));
    },
    [setDraft],
  );

  const handleCanvasSnapshot = useCallback(
    (dataUrl: string) => {
      setLiveCanvasUrl(dataUrl);
      const fits = dataUrl.length <= MAX_STORED_IMAGE_BYTES;
      setDraft((prev) => ({
        ...prev,
        canvasDataUrl: fits ? dataUrl : null,
        imageTooLargeToPersist: !fits,
      }));
    },
    [setDraft],
  );

  const commitCanvasArtwork = useCallback(
    (dataUrl: string) => {
      setLiveUploadedImage(dataUrl);
      setLiveCanvasUrl(dataUrl);
      setEvaluation(null);
      setEvaluationError(null);
      const fits = dataUrl.length <= MAX_STORED_IMAGE_BYTES;
      setDraft((prev) => ({
        ...prev,
        canvasDataUrl: fits ? dataUrl : null,
        uploadedImage: fits ? dataUrl : null,
        imageTooLargeToPersist: !fits,
      }));
      toast.success('تم اعتماد رسمتك وهي جاهزة الآن لطلب الرأي الآلي.');
    },
    [setDraft],
  );

  const handleFileUpload = useCallback(
    async (file: File) => {
      setIsUploadingFile(true);
      setUploadError(null);
      try {
        const canvas = await readImage(file, 1200);
        // Prefer JPEG when PNG would exceed 500 KB so draft persistence stays lightweight
        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > MAX_STORED_IMAGE_BYTES) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
        const fits = dataUrl.length <= MAX_STORED_IMAGE_BYTES;
        setLiveUploadedImage(dataUrl);
        setEvaluation(null);
        setEvaluationError(null);
        setDraft((prev) => ({
          ...prev,
          uploadedImage: fits ? dataUrl : null,
          imageTooLargeToPersist: !fits,
        }));
        toast.success('تم تجهيز صورة عملك بنجاح.');
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'تعذّر قراءة الصورة. جرّب ملفا آخر.';
        setUploadError(message);
        toast.error(message);
      } finally {
        setIsUploadingFile(false);
      }
    },
    [setDraft],
  );

  const clearSubmittedArtwork = useCallback(() => {
    setLiveUploadedImage(null);
    setEvaluation(null);
    setEvaluationError(null);
    setDraft((prev) => ({ ...prev, uploadedImage: null }));
  }, [setDraft]);

  /** Preserves existing art-service challenge-evaluate action & request/response shape. */
  const evaluateArt = useCallback(async () => {
    if (!liveUploadedImage || !draft.prompt) return;

    setIsEvaluating(true);
    setEvaluationError(null);
    try {
      const promptText = draft.prompt.constraint
        ? `${draft.prompt.title} (القيد: ${draft.prompt.constraint})`
        : draft.prompt.title;

      const { data, error } = await supabase.functions.invoke('art-service', {
        body: {
          action: 'challenge-evaluate',
          imageUrl: liveUploadedImage,
          prompt: promptText,
        },
      });

      if (error || !data?.evaluation) {
        let reason = '';
        try {
          const j = await (error as { context?: Response } | null)?.context?.json();
          reason = j?.error ?? '';
        } catch {
          /* ignore */
        }
        throw new Error(reason || data?.error || 'تعذّر إتمام التحليل الآلي في الوقت الحالي.');
      }

      setEvaluation(String(data.evaluation));
      toast.success('وصل الرأي الآلي حول عملك.');
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'تعذّر الاتصال بخدمة التقييم الآلي. يمكنك المحاولة مرة أخرى دون فقدان رسمتك.';
      setEvaluationError(message);
      toast.error('تعذّر الحصول على الرأي الآلي.');
    } finally {
      setIsEvaluating(false);
    }
  }, [draft.prompt, liveUploadedImage]);

  const resetChallenge = useCallback(() => {
    setLiveCanvasUrl(null);
    setLiveUploadedImage(null);
    setEvaluation(null);
    setEvaluationError(null);
    setUploadError(null);
    setTimeUpNotified(false);
    setRemainingSec(0);
    setDraft({
      ...EMPTY_DRAFT,
      durationMinutes: draft.durationMinutes,
    });
  }, [draft.durationMinutes, setDraft]);

  return {
    draft,
    selectedGroup,
    selectedLevel,
    filteredPool,
    previewPrompt,
    liveCanvasUrl,
    liveUploadedImage,
    remainingSec,
    isGettingAiPrompt,
    isUploadingFile,
    uploadError,
    isEvaluating,
    evaluation,
    evaluationError,
    selectGroup,
    selectLevel,
    setDurationMinutes,
    drawAnotherPreview,
    fetchAiPrompt,
    startChallenge,
    swapActivePrompt,
    togglePause,
    setWorkMode,
    handleCanvasSnapshot,
    commitCanvasArtwork,
    handleFileUpload,
    clearSubmittedArtwork,
    evaluateArt,
    resetChallenge,
  };
}
