import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Circle, Loader2, RotateCcw, Save, SkipForward, Hand } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { getCameraStream, getCameraSupport, mapCameraError } from '../camera';
import { handsPresent } from '../landmarks/features';
import { HolisticTracker } from '../landmarks/holistic';
import { drawFrame } from './drawSkeleton';
import { SkeletonPlayer } from './skeleton';
import { uploadTake, type CorpusWord, type SampleRow, type Signer, type Take } from './corpusApi';

const COUNTDOWN_S = 3;
const TAKE_MS = 3000;
const MIN_FRAMES = 15;
const MIN_HANDS = 0.5;

type Phase = 'off' | 'loading' | 'idle' | 'countdown' | 'recording' | 'review' | 'saving';

interface Props {
  signer: Signer;
  words: CorpusWord[];
  counts: Record<string, number>;
  onSaved: (row: SampleRow) => void;
}

function takeIssues(t: Take): string[] {
  const out: string[] = [];
  if (t.frames.length < MIN_FRAMES) out.push(`عدد الإطارات قليل (${t.frames.length}). الجهاز بطيء أو الإضاءة ضعيفة.`);
  if (t.handsRatio < MIN_HANDS) out.push(`اليد ظهرت في ${Math.round(t.handsRatio * 100)}% من الوقت فقط. ابقَ داخل الإطار.`);
  return out;
}

export const Recorder: React.FC<Props> = ({ signer, words, counts, onSaved }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<HolisticTracker | null>(null);
  const rafRef = useRef(0);
  const phaseRef = useRef<Phase>('off');
  const bufRef = useRef<{ frames: Float32Array[]; ts: number[]; start: number }>({ frames: [], ts: [], start: 0 });

  const [phase, setPhaseState] = useState<Phase>('off');
  const [count, setCount] = useState(COUNTDOWN_S);
  const [elapsed, setElapsed] = useState(0);
  const [handsLive, setHandsLive] = useState(false);
  const [take, setTake] = useState<Take | null>(null);
  const [wordId, setWordId] = useState<string>(() => words[0]?.id ?? '');
  const [auto, setAuto] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);

  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };
  const word = useMemo(() => words.find((w) => w.id === wordId) ?? words[0], [words, wordId]);
  const done = word ? counts[word.id] ?? 0 : 0;

  const finishTake = useCallback(() => {
    const { frames, ts, start } = bufRef.current;
    const video = videoRef.current;
    const aspect = video && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3;
    const withHands = frames.filter((f) => { const h = handsPresent(f); return h.left || h.right; }).length;
    setTake({
      frames, aspect, handsRatio: frames.length ? withHands / frames.length : 0,
      timestamps: Float32Array.from(ts, (t) => t - (ts[0] ?? start)),
    });
    setPhase('review');
  }, []);

  const loop = useCallback(() => {
    const video = videoRef.current, canvas = overlayRef.current, tracker = trackerRef.current;
    if (video && canvas && tracker?.ready && video.readyState >= 2) {
      if (canvas.width !== video.videoWidth) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
      const tf = tracker.process(video);
      if (tf) {
        const ctx = canvas.getContext('2d');
        if (ctx) drawFrame(ctx, tf.frame, { aspect: video.videoWidth / video.videoHeight, mirror: true });
        const h = handsPresent(tf.frame);
        setHandsLive(h.left || h.right);
        if (phaseRef.current === 'recording') {
          const b = bufRef.current;
          b.frames.push(tf.frame); b.ts.push(tf.timestamp);
          const ms = performance.now() - b.start;
          setElapsed(ms);
          if (ms >= TAKE_MS) finishTake();
        }
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [finishTake]);

  const startCamera = async () => {
    setCamError(null);
    setPhase('loading');
    try {
      const stream = await getCameraStream();
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      const tracker = new HolisticTracker();
      await tracker.init();
      trackerRef.current = tracker;
      setPhase('idle');
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      const support = await getCameraSupport().catch(() => null);
      setCamError(e instanceof Error && e.name === 'VisionLoadError' ? e.message : mapCameraError(e, support));
      setPhase('off');
    }
  };

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    trackerRef.current?.close();
  }, []);

  const begin = useCallback(() => {
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'review') return;
    setTake(null);
    setPhase('countdown');
    let n = COUNTDOWN_S;
    setCount(n);
    const id = window.setInterval(() => {
      n -= 1;
      if (n > 0) { setCount(n); return; }
      window.clearInterval(id);
      bufRef.current = { frames: [], ts: [], start: performance.now() };
      setElapsed(0);
      setPhase('recording');
    }, 1000);
  }, []);

  const nextWord = useCallback(() => {
    if (!words.length) return;
    const at = words.findIndex((w) => w.id === word?.id);
    for (let k = 1; k <= words.length; k++) {
      const w = words[(at + k) % words.length];
      if ((counts[w.id] ?? 0) < w.target_per_signer) { setWordId(w.id); return; }
    }
  }, [words, word, counts]);

  const save = useCallback(async () => {
    if (!take || !word || phaseRef.current !== 'review' || takeIssues(take).length) return;
    setPhase('saving');
    try {
      const row = await uploadTake(signer, word, take);
      onSaved(row);
      setTake(null);
      setPhase('idle');
      if ((counts[word.id] ?? 0) + 1 >= word.target_per_signer) {
        toast.success(`اكتملت «${word.word_ar}». ننتقل للكلمة التالية.`);
        nextWord();
      } else if (auto) {
        window.setTimeout(begin, 600);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر الحفظ');
      setPhase('review');
    }
  }, [take, word, signer, onSaved, counts, auto, begin, nextWord]);

  const redo = useCallback(() => { setTake(null); setPhase('idle'); begin(); }, [begin]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, [role="combobox"]')) return;
      if (e.code === 'Space') { e.preventDefault(); begin(); }
      else if (e.key === 'Enter') { e.preventDefault(); void save(); }
      else if (e.key === 'r' || e.key === 'ق') redo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [begin, save, redo]);

  const issues = take ? takeIssues(take) : [];
  const byCategory = useMemo(() => {
    const m = new Map<string, CorpusWord[]>();
    words.forEach((w) => m.set(w.category, [...(m.get(w.category) ?? []), w]));
    return [...m.entries()];
  }, [words]);

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center gap-4 justify-between">
          <div>
            <p className="text-xs text-muted-foreground">الكلمة الحالية</p>
            <p className="text-3xl font-black">{word?.word_ar ?? '—'}</p>
          </div>
          <div className="min-w-[180px] flex-1 max-w-xs">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>تسجيلاتك لهذه الكلمة</span><span>{done} / {word?.target_per_signer ?? 0}</span>
            </div>
            <Progress value={word ? Math.min(100, (done / word.target_per_signer) * 100) : 0} />
          </div>
          <Button variant="outline" size="sm" onClick={nextWord}><SkipForward className="h-4 w-4 ml-1" /> الكلمة التالية</Button>
        </div>

        <div className="relative aspect-video rounded-2xl overflow-hidden border border-border bg-muted">
          <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover -scale-x-100" />
          <canvas ref={overlayRef} className="absolute inset-0 h-full w-full object-cover pointer-events-none" />

          {phase === 'off' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-card">
              <Camera className="h-12 w-12 text-muted-foreground" aria-hidden />
              <p className="text-sm text-muted-foreground max-w-sm">
                اجلس أمام الكاميرا بحيث يظهر رأسك وكتفاك ويداك، في إضاءة جيدة وخلفية بسيطة.
              </p>
              {camError && <p className="text-sm text-destructive">{camError}</p>}
              <Button onClick={startCamera}><Camera className="h-4 w-4 ml-2" /> تشغيل الكاميرا</Button>
            </div>
          )}
          {phase === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-card/80 text-sm">
              <Loader2 className="h-5 w-5 animate-spin" /> تحميل الكاميرا ونموذج التعرّف…
            </div>
          )}
          {phase === 'countdown' && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/40">
              <span className="text-8xl font-black text-primary drop-shadow">{count}</span>
            </div>
          )}
          {phase === 'recording' && (
            <div className="absolute top-3 right-3 flex items-center gap-2 rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">
              <Circle className="h-3 w-3 fill-current animate-pulse" /> تسجيل {(Math.max(0, TAKE_MS - elapsed) / 1000).toFixed(1)}ث
            </div>
          )}
          {phase !== 'off' && phase !== 'loading' && (
            <div className={cn('absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
              handsLive ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground')}>
              <Hand className="h-3.5 w-3.5" /> {handsLive ? 'اليد ظاهرة' : 'لا تظهر يد'}
            </div>
          )}
          {phase === 'recording' && (
            <Progress value={(elapsed / TAKE_MS) * 100} className="absolute bottom-0 inset-x-0 h-1.5 rounded-none" />
          )}
        </div>

        {(phase === 'idle' || phase === 'countdown' || phase === 'recording') && (
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" onClick={begin} disabled={phase !== 'idle'}>
              <Circle className="h-4 w-4 ml-2 fill-current" /> سجّل ({TAKE_MS / 1000} ثوانٍ)
            </Button>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={auto} onCheckedChange={setAuto} /> ابدأ المحاولة التالية تلقائياً بعد الحفظ
            </label>
            <span className="text-xs text-muted-foreground">مسافة: سجّل · Enter: احفظ · R: أعِد</span>
          </div>
        )}

        {(phase === 'review' || phase === 'saving') && take && (
          <div className="rounded-2xl border border-border bg-card p-4 grid sm:grid-cols-[minmax(0,1fr)_220px] gap-4 items-start">
            <SkeletonPlayer frames={take.frames} timestamps={take.timestamps} aspect={take.aspect}
              className="w-full rounded-xl bg-muted" />
            <div className="space-y-3 text-sm">
              <p className="font-bold">راجع المحاولة</p>
              <p className="text-muted-foreground">
                {take.frames.length} إطار · اليد ظاهرة {Math.round(take.handsRatio * 100)}% من الوقت
              </p>
              {issues.map((m) => <p key={m} className="text-destructive">{m}</p>)}
              <div className="flex flex-wrap gap-2">
                <Button onClick={save} disabled={phase === 'saving' || issues.length > 0}>
                  {phase === 'saving' ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Save className="h-4 w-4 ml-1" />} احفظ
                </Button>
                <Button variant="outline" onClick={redo} disabled={phase === 'saving'}>
                  <RotateCcw className="h-4 w-4 ml-1" /> أعِد
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <aside className="rounded-2xl border border-border bg-card p-4 max-h-[70vh] overflow-y-auto space-y-4" aria-label="قائمة الكلمات">
        {byCategory.map(([cat, list]) => (
          <div key={cat}>
            <p className="text-xs font-semibold text-muted-foreground mb-2">{cat}</p>
            <div className="flex flex-wrap gap-1.5">
              {list.map((w) => {
                const n = counts[w.id] ?? 0, full = n >= w.target_per_signer;
                return (
                  <button key={w.id} type="button" onClick={() => setWordId(w.id)}
                    className={cn('rounded-full border px-3 py-1 text-sm transition-colors',
                      w.id === word?.id ? 'bg-primary text-primary-foreground border-primary'
                        : full ? 'border-border bg-muted text-muted-foreground'
                          : 'border-border hover:bg-accent')}>
                    {w.word_ar} <span className="text-xs opacity-70">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>
    </div>
  );
};
