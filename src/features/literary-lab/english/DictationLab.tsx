import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { canSpeak, speak } from './speak';
import {
  DICTATION_LEVELS,
  diffDictation,
  getSentencesForLevel,
  shuffleSentences,
  type DictationLevel,
  type DictationSentence,
  type DiffResult,
} from './dictation';

type SpeedMode = 'normal' | 'slow';

interface AttemptRecord {
  accuracy: number;
  isPerfect: boolean;
}

const WAVE_BARS = [14, 26, 38, 22, 44, 30, 18, 40, 48, 28, 36, 20, 42, 32, 24, 38, 16, 28, 34, 18];

const AudioWaveSvg: React.FC<{ active: boolean; speed: SpeedMode; wordCount: number }> = ({
  active,
  speed,
  wordCount,
}) => {
  const W = 440;
  const H = 64;
  const barW = 10;
  const gap = 10;
  const totalW = WAVE_BARS.length * barW + (WAVE_BARS.length - 1) * gap;
  const startX = (W - totalW) / 2;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-14 w-full"
      role="img"
      aria-label={`موجة صوتية لجملة إملاء مكوّنة من ${wordCount} كلمات بسرعة ${speed === 'slow' ? 'بطيئة' : 'عادية'}`}
    >
      {WAVE_BARS.map((h, idx) => {
        const x = startX + idx * (barW + gap);
        const y = (H - h) / 2;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={barW}
            height={h}
            rx={5}
            style={{
              fill: active
                ? idx % 3 === 0
                  ? 'hsl(var(--gold))'
                  : 'hsl(var(--primary))'
                : 'hsl(var(--muted-foreground))',
            }}
            opacity={active ? 0.9 : 0.3}
          />
        );
      })}
    </svg>
  );
};

const DictationLab: React.FC = () => {
  const practice = useToolPractice();
  const inputId = useId();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const audioSupported = useMemo(() => canSpeak(), []);

  const [level, setLevel] = useState<DictationLevel>('beginner');
  const [sentences, setSentences] = useState<DictationSentence[]>(() => getSentencesForLevel('beginner'));
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState<SpeedMode>('normal');
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<DiffResult | null>(null);
  const [showArabicHint, setShowArabicHint] = useState(false);
  const [listenCount, setListenCount] = useState(0);
  const [revealFallback, setRevealFallback] = useState(false);

  // Cumulative score state
  const [attempts, setAttempts] = useState<Record<string, AttemptRecord>>({});
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const current: DictationSentence = sentences[index] ?? sentences[0];
  const expectedWordsCount = useMemo(() => current.text.trim().split(/\s+/).length, [current.text]);

  const resetSentenceUi = useCallback(() => {
    setAnswer('');
    setResult(null);
    setListenCount(0);
    setRevealFallback(false);
  }, []);

  const handleChangeLevel = (nextLevel: DictationLevel) => {
    setLevel(nextLevel);
    setSentences(getSentencesForLevel(nextLevel));
    setIndex(0);
    resetSentenceUi();
  };

  const handleShuffle = () => {
    setSentences((prev) => shuffleSentences(prev));
    setIndex(0);
    resetSentenceUi();
  };

  const handleResetSession = () => {
    setAttempts({});
    setStreak(0);
    setIndex(0);
    resetSentenceUi();
  };

  const handlePlay = useCallback(
    (overrideSpeed?: SpeedMode) => {
      if (!audioSupported) return;
      const chosen = overrideSpeed ?? speed;
      const rate = chosen === 'slow' ? 0.65 : 1;
      speak(current.text, rate);
      setListenCount((c) => c + 1);
      inputRef.current?.focus();
    },
    [audioSupported, current.text, speed],
  );

  const handleCheck = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!answer.trim()) return;
    const diff = diffDictation(current.text, answer);
    setResult(diff);
    practice.attempt(current.id, diff.isPerfect);

    setAttempts((prev) => {
      const existing = prev[current.id];
      const nextAccuracy = existing ? Math.max(existing.accuracy, diff.accuracy) : diff.accuracy;
      return {
        ...prev,
        [current.id]: {
          accuracy: nextAccuracy,
          isPerfect: Boolean(existing?.isPerfect || diff.isPerfect),
        },
      };
    });

    if (diff.isPerfect) {
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  const handleNavigate = (nextIndex: number) => {
    const safeIdx = (nextIndex + sentences.length) % sentences.length;
    setIndex(safeIdx);
    resetSentenceUi();
  };

  const levelAttempts = useMemo(() => {
    const list = sentences.map((s) => attempts[s.id]).filter((a): a is AttemptRecord => Boolean(a));
    const answered = list.length;
    const perfect = list.filter((a) => a.isPerfect).length;
    const avg = answered > 0 ? list.reduce((sum, a) => sum + a.accuracy, 0) / answered : 0;
    return { answered, perfect, avg };
  }, [attempts, sentences]);

  const activeLevelMeta = DICTATION_LEVELS.find((l) => l.id === level) ?? DICTATION_LEVELS[0];

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="مستوى الصعوبة">
            <div className="space-y-3">
              <LabChoice
                label="اختر مستوى الإملاء"
                value={level}
                onChange={handleChangeLevel}
                options={DICTATION_LEVELS.map((l) => ({ id: l.id, label: l.label }))}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">{activeLevelMeta.grades}:</span>{' '}
                {activeLevelMeta.descriptionAr} ({sentences.length} جملة).
              </p>
            </div>
          </LabPanel>

          <LabPanel title="سرعة النطق والمساعدة">
            <div className="space-y-3">
              {audioSupported ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">السرعة الافتراضية</div>
                  <LabChoice
                    label="اختر سرعة النطق"
                    value={speed}
                    onChange={setSpeed}
                    options={[
                      { id: 'normal', label: 'عادي (×1)' },
                      { id: 'slow', label: 'بطيء (×0.65)' },
                    ]}
                  />
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
                  <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                  <span>
                    النطق الصوتي غير مدعوم في هذا المتصفح. يمكنك استخدام خيار «إظهار النص مؤقتاً» ثم إخفائه للتدرب على الكتابة والتصحيح.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={showArabicHint ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowArabicHint((v) => !v)}
                  className="gap-1.5"
                >
                  {showArabicHint ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
                  {showArabicHint ? 'إخفاء الترجمة' : 'تلميح بالترجمة'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={handleShuffle} className="gap-1.5">
                  <Shuffle className="h-3.5 w-3.5" aria-hidden />
                  خلط الجمل
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={handleResetSession} className="gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  تصفير النتيجة
                </Button>
              </div>
            </div>
          </LabPanel>

          <LabPanel title={`جمل المستوى (${levelAttempts.answered} / ${sentences.length})`}>
            <div className="grid grid-cols-6 gap-1.5" role="list" aria-label="قائمة جمل المستوى">
              {sentences.map((s, idx) => {
                const rec = attempts[s.id];
                const isCurrent = idx === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleNavigate(idx)}
                    aria-label={`الجملة رقم ${idx + 1}${rec ? `، النتيجة ${rec.accuracy}%` : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`rounded-xl border py-1.5 font-mono text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isCurrent
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : rec?.isPerfect
                          ? 'border-success/40 bg-success/15 text-success'
                          : rec
                            ? 'border-warning/40 bg-warning/15 text-warning'
                            : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {/* Top metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-black text-primary">
                <Headphones className="h-3.5 w-3.5" aria-hidden />
                الجملة {index + 1} من {sentences.length}
              </span>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                {current.focusAr}
              </span>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              {expectedWordsCount} كلمة · استمعت {listenCount} {listenCount === 1 ? 'مرة' : 'مرات'}
            </span>
          </div>

          {/* Audio Player Card */}
          <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <AudioWaveSvg active={listenCount > 0} speed={speed} wordCount={expectedWordsCount} />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {audioSupported ? (
                <>
                  <Button type="button" onClick={() => handlePlay('normal')} className="min-w-[165px] gap-2">
                    <Volume2 className="h-4 w-4" aria-hidden />
                    استمع بالسرعة العادية
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handlePlay('slow')}
                    className="min-w-[155px] gap-2"
                  >
                    <Volume2 className="h-4 w-4 text-primary" aria-hidden />
                    استمع ببطء (×0.65)
                  </Button>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-center">
                  <Button type="button" disabled className="gap-2">
                    <VolumeX className="h-4 w-4" aria-hidden />
                    الصوت غير متاح في هذا المتصفح
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      practice.skip(current.id);
                      setRevealFallback((v) => !v);
                    }}
                  >
                    {revealFallback ? 'إخفاء النص للكتابة' : 'إظهار النص مؤقتاً (بديل بدون صوت)'}
                  </Button>
                  {revealFallback && (
                    <p
                      className="mt-1 rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground"
                      dir="ltr"
                      lang="en"
                    >
                      {current.text}
                    </p>
                  )}
                </div>
              )}
            </div>

            {showArabicHint && (
              <div className="mt-4 rounded-2xl border border-gold/40 bg-accent/50 px-3.5 py-2.5 text-center text-xs font-bold text-accent-foreground">
                المعنى بالعربية: {current.ar}
              </div>
            )}
          </div>

          {/* Typing Form */}
          <form onSubmit={handleCheck} className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor={inputId} className="block text-sm font-bold text-foreground">
                اكتب الجملة التي سمعتها بالإنجليزية
              </label>
              <textarea
                id={inputId}
                ref={inputRef}
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  if (result) setResult(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleCheck();
                  }
                }}
                rows={3}
                dir="ltr"
                lang="en"
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                placeholder="Type the English sentence you hear..."
                className="w-full resize-none rounded-2xl border border-input bg-card px-4 py-3 text-left font-mono text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={!answer.trim()} className="gap-2">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  تحقّق من الإملاء
                </Button>
                {result && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setAnswer('');
                      setResult(null);
                      inputRef.current?.focus();
                    }}
                  >
                    حاول مرة أخرى
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleNavigate(index - 1)}
                  className="gap-1"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                  السابقة
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleNavigate(index + 1)}
                  className="gap-1"
                >
                  التالية
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          </form>

          {/* Word-by-word Diff Feedback */}
          <div aria-live="polite">
            {result && (
              <div className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-black text-foreground">
                    {result.isPerfect
                      ? 'ممتاز! إجابة إملائية متقنة بالكامل.'
                      : result.accuracy >= 80
                        ? 'أحسنت! نتيجة قوية، راجع الكلمات المميّزة أدناه.'
                        : 'محاولة جيدة! استمع للجملة ببطء ولاحظ الكلمات التي تحتاج لتصحيح.'}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-xs font-black ${
                      result.isPerfect
                        ? 'bg-success/15 text-success'
                        : result.accuracy >= 70
                          ? 'bg-warning/15 text-warning'
                          : 'bg-destructive/15 text-destructive'
                    }`}
                    dir="ltr"
                  >
                    {result.accuracy}% ({result.matched}/{result.totalExpected})
                  </span>
                </div>

                {/* Diff Tokens */}
                <div className="rounded-2xl border border-border bg-background p-3.5">
                  <div className="mb-2 text-[11px] font-bold text-muted-foreground">التصحيح كلمة بكلمة:</div>
                  <div className="flex flex-wrap gap-1.5" dir="ltr" lang="en">
                    {result.tokens.map((tok, tIdx) => {
                      if (tok.status === 'correct') {
                        return (
                          <span
                            key={tIdx}
                            className="rounded-xl border border-success/40 bg-success/10 px-2.5 py-1 font-mono text-sm font-bold text-success"
                          >
                            {tok.expected}
                          </span>
                        );
                      }
                      if (tok.status === 'wrong') {
                        return (
                          <span
                            key={tIdx}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 font-mono text-sm"
                          >
                            <span className="text-destructive line-through">{tok.actual}</span>
                            <span className="text-muted-foreground" aria-hidden>→</span>
                            <span className="font-bold text-foreground">{tok.expected}</span>
                          </span>
                        );
                      }
                      if (tok.status === 'missing') {
                        return (
                          <span
                            key={tIdx}
                            className="rounded-xl border border-dashed border-warning bg-warning/10 px-2.5 py-1 font-mono text-sm font-bold text-warning"
                            title="كلمة ناقصة"
                          >
                            + {tok.expected}
                          </span>
                        );
                      }
                      return (
                        <span
                          key={tIdx}
                          className="rounded-xl border border-border bg-muted px-2.5 py-1 font-mono text-sm text-destructive line-through"
                          title="كلمة زائدة"
                        >
                          {tok.actual}
                        </span>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className="mt-3 flex flex-wrap gap-3 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden /> صحيحة
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-destructive" aria-hidden /> خطأ إملائي / كلمة زائدة
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-warning" aria-hidden /> كلمة ناقصة (+)
                    </span>
                  </div>
                </div>

                {/* Reference Sentence & Arabic */}
                <div className="rounded-2xl border border-border bg-accent/35 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-muted-foreground">الجملة الصحيحة:</span>
                    {audioSupported && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePlay('slow')}
                        className="h-7 gap-1 px-2 text-xs text-primary"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden />
                        أعد الاستماع
                      </Button>
                    )}
                  </div>
                  <p className="mt-1 text-left text-sm font-black text-foreground sm:text-base" dir="ltr" lang="en">
                    {current.text}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">{current.ar}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الجمل المُجابة', value: `${levelAttempts.answered}/${sentences.length}` },
              { label: 'متوسط الدقة', value: `${fmt(levelAttempts.avg, 0)}%`, tone: 'gold' },
              { label: 'إجابات متقنة', value: String(levelAttempts.perfect), tone: 'success' },
              { label: 'سلسلة الإتقان', value: String(streak), unit: bestStreak > 0 ? `/ ${bestStreak}` : undefined, tone: 'warning' },
            ]}
          />
          <LabLaw
            title="آلية تصحيح الإملاء"
            formulas={['Case-insensitive (A = a)', 'Punctuation ignored (. , ! ? \' ")', 'Word-by-word LCS diff']}
            note="يتجاهل المصحّح حالة الأحرف (الكبيرة والصغيرة) وعلامات الترقيم ويركّز على صحة تهجئة الكلمات وترتيبها. استمع أولاً بالسرعة العادية، ثم أعد الاستماع بالسرعة البطيئة للكلمات التي فاتتك."
          />
        </>
      }
    />
  );
};

export default DictationLab;
