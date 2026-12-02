import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Camera, CheckCircle2, Circle, Hand, Loader2, Pause, Play, RotateCcw, Save, Search, SkipForward,
  Sparkles, Undo2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { getCameraStream, getCameraSupport, mapCameraError } from '../camera';
import { handsPresent } from '../landmarks/features';
import { HolisticTracker } from '../landmarks/holistic';
import { drawFrame, drawRestLine } from './drawSkeleton';
import { SkeletonPlayer } from './skeleton';
import { SignSegmenter, restLine, type SegmentEvent } from './signSegmenter';
import { deleteSample, uploadTake, type CorpusWord, type SampleRow, type Signer, type Take } from './corpusApi';

const COUNTDOWN_S = 3;
const TAKE_MS = 3000;
const MIN_FRAMES = 15;
const MIN_HANDS = 0.5;
const TAKE_CHOICES = [1, 3, 5] as const;
const PREFS_KEY = 'sign-recorder-prefs';

/** Manual mode: countdown, fixed-length take, review, save. */
type Phase = 'off' | 'loading' | 'idle' | 'countdown' | 'recording' | 'review' | 'saving';
/** «معلّم الذكاء الاصطناعي»: the segmenter finds each sign, saves it and moves on by itself. */
type Mode = 'teacher' | 'manual';
type Teach = 'paused' | 'waiting-rest' | 'armed' | 'signing' | 'saving';

interface Note { kind: 'ok' | 'retry' | 'info'; text: string }
interface UndoEntry { row: SampleRow; wordId: string; visit: number }

interface Props {
  signer: Signer;
  words: CorpusWord[];
  counts: Record<string, number>;
  onSaved: (row: SampleRow) => void;
  onDeleted: (id: string) => void;
}

function takeIssues(t: Take): string[] {
  const out: string[] = [];
  if (t.frames.length < MIN_FRAMES) out.push(`عدد الإطارات قليل (${t.frames.length}). الجهاز بطيء أو الإضاءة ضعيفة.`);
  if (t.handsRatio < MIN_HANDS) out.push(`اليد ظهرت في ${Math.round(t.handsRatio * 100)}% من الوقت فقط. ابقَ داخل الإطار.`);
  return out;
}

function handsRatio(frames: Float32Array[]): number {
  const n = frames.filter((f) => { const h = handsPresent(f); return h.left || h.right; }).length;
  return frames.length ? n / frames.length : 0;
}

function loadPrefs(): { mode: Mode; takes: number } {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}');
    return {
      mode: p.mode === 'manual' ? 'manual' : 'teacher',
      takes: (TAKE_CHOICES as readonly number[]).includes(p.takes) ? p.takes : 1,
    };
  } catch {
    return { mode: 'teacher', takes: 1 };
  }
}

/** Ignores harakat, tatweel and alef/yaa/taa-marbuta variants so search finds «إشارة» from «اشاره». */
function fold(s: string): string {
  return s.replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}

const TEACH_TEXT: Record<Teach, string> = {
  paused: 'متوقّف مؤقتاً',
  'waiting-rest': 'أنزل يديك تحت الخط المتقطّع',
  armed: 'جاهز — اعمل الإشارة ثم أنزل يديك',
  signing: 'ألتقط الإشارة…',
  saving: 'أحفظ…',
};

export const Recorder: React.FC<Props> = ({ signer, words, counts, onSaved, onDeleted }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<HolisticTracker | null>(null);
  const rafRef = useRef(0);
  const phaseRef = useRef<Phase>('off');
  const bufRef = useRef<{ frames: Float32Array[]; ts: number[]; start: number }>({ frames: [], ts: [], start: 0 });
  const segRef = useRef(new SignSegmenter());
  const modeRef = useRef<Mode>('teacher');
  const teachRef = useRef<Teach>('waiting-rest');
  const onSegRef = useRef<(ev: SegmentEvent) => void>(() => {});

  const [prefs] = useState(loadPrefs);
  const [phase, setPhaseState] = useState<Phase>('off');
  const [mode, setModeState] = useState<Mode>(prefs.mode);
  const [teach, setTeachState] = useState<Teach>('waiting-rest');
  const [takesPerWord, setTakesPerWord] = useState(prefs.takes);
  const [visit, setVisit] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [undo, setUndo] = useState<UndoEntry[]>([]);
  const [undoBusy, setUndoBusy] = useState(false);
  const [lastSaved, setLastSaved] = useState<Take | null>(null);
  const [count, setCount] = useState(COUNTDOWN_S);
  const [elapsed, setElapsed] = useState(0);
  const [handsLive, setHandsLive] = useState(false);
  const [take, setTake] = useState<Take | null>(null);
  const [wordId, setWordId] = useState<string>(() => words.find((w) => !counts[w.id])?.id ?? words[0]?.id ?? '');
  const [auto, setAuto] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => { modeRef.current = mode; }, [mode]);
  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };
  const setTeach = (t: Teach) => { teachRef.current = t; setTeachState(t); };
  const word = useMemo(() => words.find((w) => w.id === wordId) ?? words[0], [words, wordId]);
  const done = word ? counts[word.id] ?? 0 : 0;
  const wordsDone = useMemo(() => words.filter((w) => (counts[w.id] ?? 0) > 0).length, [words, counts]);

  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ mode, takes: takesPerWord })); } catch { /* private mode */ }
  }, [mode, takesPerWord]);

  /** Next word below `goal` takes (capped by its own target), else any word below its target. */
  const findNext = useCallback((fromId: string | undefined, c: Record<string, number>, goal: number) => {
    const at = words.findIndex((w) => w.id === fromId);
    for (const cap of [goal, Infinity]) {
      for (let k = 1; k <= words.length; k++) {
        const w = words[(at + k) % words.length];
        if ((c[w.id] ?? 0) < Math.min(cap, w.target_per_signer)) return w;
      }
    }
    return null;
  }, [words]);

  /** Switch word and make the teacher wait for the hands to come down again. */
  const goToWord = useCallback((id: string, visitCount = 0) => {
    setWordId(id);
    setVisit(visitCount);
    segRef.current.reset();
    if (teachRef.current !== 'paused') setTeach('waiting-rest');
  }, []);

  const videoAspect = () => {
    const v = videoRef.current;
    return v && v.videoHeight ? v.videoWidth / v.videoHeight : 4 / 3;
  };

  // ── Manual mode ──
  const finishTake = useCallback(() => {
    const { frames, ts, start } = bufRef.current;
    setTake({
      frames, aspect: videoAspect(), handsRatio: handsRatio(frames),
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
        if (modeRef.current === 'teacher') {
          const t = teachRef.current;
          if (ctx) drawRestLine(ctx, restLine(tf.frame), t === 'armed' || t === 'signing');
          if (t !== 'paused' && t !== 'saving') {
            const ev = segRef.current.push(tf.frame, tf.timestamp);
            if (ev) onSegRef.current(ev);
          }
        } else if (phaseRef.current === 'recording') {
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
      segRef.current.reset();
      setTeach('waiting-rest');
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
    if (modeRef.current !== 'manual') return;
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
    const goal = mode === 'teacher' ? takesPerWord : Infinity;
    const w = findNext(word?.id, counts, goal);
    if (w) goToWord(w.id);
  }, [mode, takesPerWord, findNext, word, counts, goToWord]);

  const save = useCallback(async () => {
    if (!take || !word || phaseRef.current !== 'review' || takeIssues(take).length) return;
    setPhase('saving');
    try {
      const row = await uploadTake(signer, word, take);
      onSaved(row);
      setUndo((u) => [...u.slice(-19), { row, wordId: word.id, visit: 0 }]);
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

  // ── Teacher mode ──
  const acceptTake = useCallback(async (ev: Extract<SegmentEvent, { type: 'take' }>) => {
    const w = word;
    if (!w) return;
    const t: Take = {
      frames: ev.frames, aspect: videoAspect(), handsRatio: handsRatio(ev.frames),
      timestamps: Float32Array.from(ev.timestamps),
    };
    const issues = takeIssues(t);
    if (ev.tooLong) issues.unshift('الإشارة أطول من 6 ثوانٍ. أنزل يديك فور انتهاء الإشارة.');
    if (issues.length) { setNote({ kind: 'retry', text: issues[0] }); setTeach('armed'); return; }

    setTeach('saving');
    try {
      const row = await uploadTake(signer, w, t);
      onSaved(row);
      setUndo((u) => [...u.slice(-19), { row, wordId: w.id, visit }]);
      setLastSaved(t);
      const how = ev.hands.left && ev.hands.right ? 'بيدين' : 'بيد واحدة';
      if (visit + 1 >= takesPerWord) {
        const next = findNext(w.id, { ...counts, [w.id]: (counts[w.id] ?? 0) + 1 }, takesPerWord);
        if (next) {
          setNote({ kind: 'ok', text: `حُفظت «${w.word_ar}» (${how}). التالية: «${next.word_ar}»` });
          goToWord(next.id);
        } else {
          setNote({ kind: 'ok', text: 'أنهيت كل الكلمات. شكراً لك!' });
          segRef.current.reset();
          setTeach('paused');
        }
      } else {
        setVisit(visit + 1);
        setNote({ kind: 'ok', text: `حُفظت (${visit + 1} من ${takesPerWord}، ${how}). أعِد الإشارة نفسها.` });
        segRef.current.reset();
        setTeach('waiting-rest');
      }
    } catch (e) {
      setNote({ kind: 'retry', text: e instanceof Error ? e.message : 'تعذّر الحفظ. أعِد الإشارة.' });
      segRef.current.reset();
      setTeach('waiting-rest');
    }
  }, [word, signer, onSaved, visit, takesPerWord, findNext, counts, goToWord]);

  const onSeg = useCallback((ev: SegmentEvent) => {
    if (ev.type === 'armed') setTeach('armed');
    else if (ev.type === 'start') { setTeach('signing'); setNote(null); }
    else if (ev.type === 'discard') {
      setTeach('armed');
      setNote({ kind: 'retry', text: 'الحركة قصيرة جداً. اعمل الإشارة كاملة ثم أنزل يديك.' });
    } else void acceptTake(ev);
  }, [acceptTake]);
  useEffect(() => { onSegRef.current = onSeg; }, [onSeg]);

  const togglePause = useCallback(() => {
    if (teachRef.current === 'saving') return;
    if (teachRef.current === 'paused') { segRef.current.reset(); setTeach('waiting-rest'); setNote(null); }
    else setTeach('paused');
  }, []);

  const undoLast = useCallback(async () => {
    const last = undo[undo.length - 1];
    if (!last || undoBusy || teachRef.current === 'saving' || phaseRef.current === 'saving') return;
    setUndoBusy(true);
    try {
      await deleteSample(last.row);
      onDeleted(last.row.id);
      setUndo((u) => u.slice(0, -1));
      setLastSaved(null);
      const w = words.find((x) => x.id === last.wordId);
      goToWord(last.wordId, last.visit);
      setNote({ kind: 'info', text: `حُذفت آخر محاولة${w ? ` لـ«${w.word_ar}»` : ''}. أعِدها.` });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر الحذف');
    } finally {
      setUndoBusy(false);
    }
  }, [undo, undoBusy, onDeleted, words, goToWord]);

  const switchMode = (m: Mode) => {
    if (m === mode || (phase !== 'idle' && phase !== 'off')) return;
    setModeState(m);
    setNote(null);
    segRef.current.reset();
    setTeach('waiting-rest');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, [role="combobox"]')) return;
      if (e.key === 'Backspace') { e.preventDefault(); void undoLast(); return; }
      if (mode === 'teacher') {
        if (phase === 'off' || phase === 'loading') return;
        if (e.code === 'Space' || e.key === 'Escape') { e.preventDefault(); togglePause(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); nextWord(); }
        return;
      }
      if (e.code === 'Space') { e.preventDefault(); begin(); }
      else if (e.key === 'Enter') { e.preventDefault(); void save(); }
      else if (e.key === 'r' || e.key === 'ق') redo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, phase, begin, save, redo, undoLast, togglePause, nextWord]);

  const issues = take ? takeIssues(take) : [];
  const byCategory = useMemo(() => {
    const q = fold(query.trim());
    const m = new Map<string, CorpusWord[]>();
    words.forEach((w) => {
      if (q && !fold([w.word_ar, ...(w.synonyms ?? [])].join(' ')).includes(q)) return;
      m.set(w.category, [...(m.get(w.category) ?? []), w]);
    });
    return [...m.entries()];
  }, [words, query]);

  const live = phase !== 'off' && phase !== 'loading';
  const goal = mode === 'teacher' ? Math.min(takesPerWord, word?.target_per_signer ?? 1) : word?.target_per_signer ?? 0;

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <ToggleGroup type="single" value={mode} onValueChange={(v) => v && switchMode(v as Mode)}
            className="rounded-xl border border-border bg-card p-1" aria-label="طريقة التسجيل">
            <ToggleGroupItem value="teacher" className="gap-1.5 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
              <Sparkles className="h-4 w-4" /> معلّم الذكاء الاصطناعي
            </ToggleGroupItem>
            <ToggleGroupItem value="manual" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
              يدوي
            </ToggleGroupItem>
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">أنجزت {wordsDone} من {words.length} كلمة</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center gap-4 justify-between">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">الكلمة الحالية{word?.category ? ` · ${word.category}` : ''}</p>
            <p className="text-3xl font-black">{word?.word_ar ?? '—'}</p>
            {!!word?.synonyms?.length && (
              <p className="text-sm text-muted-foreground mt-0.5">بنفس الإشارة: {word.synonyms.join('، ')}</p>
            )}
            {word?.dict_page != null && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5" aria-hidden /> القاموس الإشاري العربي الموحّد، ص {word.dict_page}
              </p>
            )}
          </div>
          <div className="min-w-[180px] flex-1 max-w-xs">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>تسجيلاتك لهذه الكلمة</span><span>{done} / {word?.target_per_signer ?? 0}</span>
            </div>
            <Progress value={word ? Math.min(100, (done / word.target_per_signer) * 100) : 0} />
            {mode === 'teacher' && <p className="text-xs text-muted-foreground mt-1">هذه الجولة: {visit} / {goal}</p>}
          </div>
          <Button variant="outline" size="sm" onClick={nextWord}><SkipForward className="h-4 w-4 ml-1" /> تخطَّ</Button>
        </div>

        <div className="relative aspect-video rounded-2xl overflow-hidden border border-border bg-muted">
          <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover -scale-x-100" />
          <canvas ref={overlayRef} className="absolute inset-0 h-full w-full object-cover pointer-events-none" />

          {phase === 'off' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-card">
              <Camera className="h-12 w-12 text-muted-foreground" aria-hidden />
              <p className="text-sm text-muted-foreground max-w-sm">
                اجلس أمام الكاميرا بحيث يظهر رأسك وكتفاك ويداك، في إضاءة جيدة وخلفية بسيطة.
                {mode === 'teacher' && ' اترك يديك للأسفل بين الإشارات.'}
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

          {mode === 'teacher' && live && (
            <div role="status" aria-live="polite"
              className={cn('absolute top-3 inset-x-0 mx-auto w-fit max-w-[90%] flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold shadow',
                teach === 'signing' ? 'bg-destructive text-destructive-foreground'
                  : teach === 'armed' ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-foreground')}>
              {teach === 'signing' ? <Circle className="h-3 w-3 fill-current animate-pulse" />
                : teach === 'saving' ? <Loader2 className="h-4 w-4 animate-spin" />
                  : teach === 'paused' ? <Pause className="h-4 w-4" /> : <Hand className="h-4 w-4" />}
              {TEACH_TEXT[teach]}
            </div>
          )}

          {mode === 'manual' && phase === 'countdown' && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/40">
              <span className="text-8xl font-black text-primary drop-shadow">{count}</span>
            </div>
          )}
          {mode === 'manual' && phase === 'recording' && (
            <div className="absolute top-3 right-3 flex items-center gap-2 rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">
              <Circle className="h-3 w-3 fill-current animate-pulse" /> تسجيل {(Math.max(0, TAKE_MS - elapsed) / 1000).toFixed(1)}ث
            </div>
          )}
          {live && (
            <div className={cn('absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
              handsLive ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground')}>
              <Hand className="h-3.5 w-3.5" /> {handsLive ? 'اليد ظاهرة' : 'لا تظهر يد'}
            </div>
          )}
          {mode === 'manual' && phase === 'recording' && (
            <Progress value={(elapsed / TAKE_MS) * 100} className="absolute bottom-0 inset-x-0 h-1.5 rounded-none" />
          )}
        </div>

        {note && (
          <p role="status" className={cn('rounded-xl border px-4 py-2 text-sm flex items-center gap-2',
            note.kind === 'ok' ? 'border-primary/40 bg-primary/10'
              : note.kind === 'retry' ? 'border-destructive/40 bg-destructive/10 text-destructive' : 'border-border bg-card')}>
            {note.kind === 'ok' && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
            {note.text}
          </p>
        )}

        {mode === 'teacher' && (
          <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={togglePause} disabled={!live || teach === 'saving'} variant={teach === 'paused' ? 'default' : 'outline'}>
                {teach === 'paused' ? <><Play className="h-4 w-4 ml-1" /> تابِع</> : <><Pause className="h-4 w-4 ml-1" /> إيقاف مؤقت</>}
              </Button>
              <Button variant="outline" onClick={() => void undoLast()} disabled={!undo.length || undoBusy}>
                {undoBusy ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Undo2 className="h-4 w-4 ml-1" />} تراجع عن آخر حفظ
              </Button>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">محاولات لكل كلمة</span>
                <ToggleGroup type="single" value={String(takesPerWord)} onValueChange={(v) => v && setTakesPerWord(Number(v))}
                  className="rounded-lg border border-border p-0.5" aria-label="محاولات لكل كلمة">
                  {TAKE_CHOICES.map((n) => (
                    <ToggleGroupItem key={n} value={String(n)} size="sm"
                      className="h-7 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">{n}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              ابدأ ويداك للأسفل. عندما يظهر «جاهز» اعمل إشارة الكلمة ثم أنزل يديك: يلتقط المعلّم الإشارة وحده،
              يتأكد من جودتها، يحفظها، وينقلك للكلمة التالية. إن لم تعرف إشارة كلمة اضغط «تخطَّ».
            </p>
            <p className="text-xs text-muted-foreground">مسافة أو Esc: إيقاف/متابعة · ←: تخطَّ · Backspace: تراجع</p>
            {lastSaved && (
              <div className="grid sm:grid-cols-[200px_minmax(0,1fr)] gap-3 items-center border-t border-border pt-3">
                <SkeletonPlayer frames={lastSaved.frames} timestamps={lastSaved.timestamps} aspect={lastSaved.aspect}
                  className="w-full rounded-xl bg-muted" />
                <p className="text-xs text-muted-foreground">
                  آخر محاولة محفوظة: {lastSaved.frames.length} إطار، {(lastSaved.timestamps[lastSaved.timestamps.length - 1] / 1000).toFixed(1)} ث.
                  إن كانت خطأً اضغط «تراجع».
                </p>
              </div>
            )}
          </div>
        )}

        {mode === 'manual' && (phase === 'idle' || phase === 'countdown' || phase === 'recording') && (
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" onClick={begin} disabled={phase !== 'idle'}>
              <Circle className="h-4 w-4 ml-2 fill-current" /> سجّل ({TAKE_MS / 1000} ثوانٍ)
            </Button>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Switch checked={auto} onCheckedChange={setAuto} /> ابدأ المحاولة التالية تلقائياً بعد الحفظ
            </label>
            <Button variant="ghost" size="sm" onClick={() => void undoLast()} disabled={!undo.length || undoBusy}>
              <Undo2 className="h-4 w-4 ml-1" /> تراجع
            </Button>
            <span className="text-xs text-muted-foreground">مسافة: سجّل · Enter: احفظ · R: أعِد · Backspace: تراجع</span>
          </div>
        )}

        {mode === 'manual' && (phase === 'review' || phase === 'saving') && take && (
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

      <aside className="rounded-2xl border border-border bg-card p-4 max-h-[75vh] overflow-y-auto space-y-4" aria-label="قائمة الكلمات">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن كلمة…" className="pr-9"
            aria-label="ابحث عن كلمة" />
        </div>
        {!byCategory.length && <p className="text-sm text-muted-foreground">لا توجد كلمة مطابقة.</p>}
        {byCategory.map(([cat, list]) => (
          <div key={cat}>
            <p className="text-xs font-semibold text-muted-foreground mb-2">{cat}</p>
            <div className="flex flex-wrap gap-1.5">
              {list.map((w) => {
                const n = counts[w.id] ?? 0, full = n >= w.target_per_signer;
                return (
                  <button key={w.id} type="button" onClick={() => goToWord(w.id)}
                    className={cn('rounded-full border px-3 py-1 text-sm transition-colors',
                      w.id === word?.id ? 'bg-primary text-primary-foreground border-primary'
                        : full ? 'border-border bg-muted text-muted-foreground'
                          : 'border-border hover:bg-accent')}>
                    {w.word_ar} {n > 0 && <span className="text-xs opacity-70">{n}</span>}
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
