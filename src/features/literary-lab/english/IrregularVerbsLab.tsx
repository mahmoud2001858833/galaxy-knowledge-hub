import React, { useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eye, RotateCcw, Search, Trash2, Volume2, X, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { canSpeak, speak } from './speak';
import { VERBS, type VerbEntry } from './verbs';

/** الأفعال الشاذة: جدول قابل للبحث مع النطق، وتدريب تفاعلي يعيد الأفعال التي أخطأت فيها مع حفظ التقدّم محلياً. */

const STORAGE_KEY = 'afaq-irregular-verbs';

type Mode = 'table' | 'drill';
type PatternFilter = 'all' | 'AAA' | 'ABB' | 'ABA' | 'ABC' | 'review';
type DrillScope = 'all' | 'unmastered' | 'mistakes' | 'AAA' | 'ABB' | 'ABA' | 'ABC';

interface VerbProgress {
  correct: number;
  wrong: number;
  streak: number;
}

type ProgressMap = Record<string, VerbProgress>;

const IRREGULAR_VERBS: VerbEntry[] = VERBS.filter((v) => v.irregular);
const VERB_BY_BASE: Record<string, VerbEntry> = Object.fromEntries(IRREGULAR_VERBS.map((v) => [v.base, v]));

function verbPattern(v: VerbEntry): 'AAA' | 'ABB' | 'ABA' | 'ABC' {
  if (v.base === v.past && v.past === v.pp) return 'AAA';
  if (v.past === v.pp) return 'ABB';
  if (v.base === v.pp) return 'ABA';
  return 'ABC';
}

function isMastered(p?: VerbProgress): boolean {
  return !!p && p.streak >= 2;
}

function loadProgress(): ProgressMap {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: ProgressMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!VERB_BY_BASE[key] || !val || typeof val !== 'object' || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      const correct = typeof rec.correct === 'number' && Number.isFinite(rec.correct) && rec.correct >= 0 ? Math.floor(rec.correct) : 0;
      const wrong = typeof rec.wrong === 'number' && Number.isFinite(rec.wrong) && rec.wrong >= 0 ? Math.floor(rec.wrong) : 0;
      const streak = typeof rec.streak === 'number' && Number.isFinite(rec.streak) && rec.streak >= 0 ? Math.floor(rec.streak) : 0;
      clean[key] = { correct, wrong, streak };
    }
    return clean;
  } catch {
    return {};
  }
}

function saveProgress(map: ProgressMap) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

function matchesForm(input: string, expected: string, verbBase: string, field: 'past' | 'pp'): boolean {
  const norm = normalizeAnswer(input);
  if (!norm) return false;
  if (norm === expected.toLowerCase()) return true;
  if (verbBase === 'be' && field === 'past') {
    return ['was/were', 'was / were', 'was, were', 'was were', 'was or were', 'was', 'were'].includes(norm);
  }
  if (verbBase === 'get' && field === 'pp' && norm === 'gotten') {
    return true;
  }
  return false;
}

function buildQueue(scope: DrillScope, progress: ProgressMap): string[] {
  let pool = IRREGULAR_VERBS;
  if (scope === 'unmastered') {
    pool = IRREGULAR_VERBS.filter((v) => !isMastered(progress[v.base]));
  } else if (scope === 'mistakes') {
    pool = IRREGULAR_VERBS.filter((v) => (progress[v.base]?.wrong ?? 0) > 0 && !isMastered(progress[v.base]));
  } else if (scope === 'AAA' || scope === 'ABB' || scope === 'ABA' || scope === 'ABC') {
    pool = IRREGULAR_VERBS.filter((v) => verbPattern(v) === scope);
  }
  if (pool.length === 0) pool = IRREGULAR_VERBS;
  // Prioritize verbs with prior mistakes at the start of the shuffled session
  const withErrors = shuffleList(pool.filter((v) => (progress[v.base]?.wrong ?? 0) > 0 && !isMastered(progress[v.base])));
  const others = shuffleList(pool.filter((v) => !withErrors.includes(v)));
  return [...withErrors, ...others].slice(0, 15).map((v) => v.base);
}

const MODE_OPTIONS: { id: Mode; label: string }[] = [
  { id: 'table', label: 'جدول التصاريف' },
  { id: 'drill', label: 'تدريب تفاعلي' },
];

const PATTERN_OPTIONS: { id: PatternFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'AAA', label: 'متشابهة (AAA)' },
  { id: 'ABB', label: 'V2 = V3 (ABB)' },
  { id: 'ABA', label: 'V1 = V3 (ABA)' },
  { id: 'ABC', label: 'مختلفة (ABC)' },
  { id: 'review', label: 'تحتاج مراجعة' },
];

const SCOPE_OPTIONS: { id: DrillScope; label: string }[] = [
  { id: 'unmastered', label: 'غير المتقنة' },
  { id: 'mistakes', label: 'أخطائي السابقة' },
  { id: 'all', label: 'كل الأفعال الشاذة' },
  { id: 'ABB', label: 'نمط ABB' },
  { id: 'ABC', label: 'نمط ABC' },
  { id: 'AAA', label: 'نمط AAA' },
  { id: 'ABA', label: 'نمط ABA' },
];

const IrregularVerbsLab: React.FC = () => {
  const practice = useToolPractice();
  const [mode, setMode] = useState<Mode>('table');
  const [search, setSearch] = useState('');
  const [pattern, setPattern] = useState<PatternFilter>('all');
  const [speechRate, setSpeechRate] = useState<'normal' | 'slow'>('normal');
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [confirmReset, setConfirmReset] = useState(false);

  // Drill state
  const [drillScope, setDrillScope] = useState<DrillScope>('unmastered');
  const [queue, setQueue] = useState<string[]>(() => buildQueue('unmastered', loadProgress()));
  const [pastInput, setPastInput] = useState('');
  const [ppInput, setPpInput] = useState('');
  const [feedback, setFeedback] = useState<null | {
    correct: boolean;
    pastOk: boolean;
    ppOk: boolean;
    requeued: boolean;
    verb: VerbEntry;
  }>(null);
  const [sessionDone, setSessionDone] = useState(0);
  const [sessionMistakes, setSessionMistakes] = useState(0);

  const searchId = useId();
  const pastInputId = useId();
  const ppInputId = useId();
  const pastInputRef = useRef<HTMLInputElement>(null);

  const audioAvailable = useMemo(() => canSpeak(), []);
  const rateNum = speechRate === 'slow' ? 0.65 : 0.9;

  const speakVerb = (v: VerbEntry) => {
    const cleanPast = v.past.replace('/', ', ');
    speak(`${v.base}. ${cleanPast}. ${v.pp}`, rateNum);
  };

  const stats = useMemo(() => {
    let mastered = 0;
    let needsReview = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    for (const v of IRREGULAR_VERBS) {
      const p = progress[v.base];
      if (!p) continue;
      totalCorrect += p.correct;
      totalWrong += p.wrong;
      if (isMastered(p)) mastered += 1;
      else if (p.wrong > 0) needsReview += 1;
    }
    const attempts = totalCorrect + totalWrong;
    const accuracy = attempts > 0 ? (totalCorrect / attempts) * 100 : 0;
    return { total: IRREGULAR_VERBS.length, mastered, needsReview, accuracy, attempts };
  }, [progress]);

  const filteredVerbs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return IRREGULAR_VERBS.filter((v) => {
      if (pattern === 'review') {
        const p = progress[v.base];
        if (isMastered(p)) return false;
      } else if (pattern !== 'all' && verbPattern(v) !== pattern) {
        return false;
      }
      if (!q) return true;
      return (
        v.base.includes(q) ||
        v.past.includes(q) ||
        v.pp.includes(q) ||
        v.ar.includes(q)
      );
    });
  }, [search, pattern, progress]);

  const currentDrillVerb = queue.length > 0 ? VERB_BY_BASE[queue[0]] : undefined;

  const startNewDrill = (scope: DrillScope, prog: ProgressMap = progress) => {
    setDrillScope(scope);
    setQueue(buildQueue(scope, prog));
    setPastInput('');
    setPpInput('');
    setFeedback(null);
    setSessionDone(0);
    setSessionMistakes(0);
  };

  const recordOutcome = (verb: VerbEntry, correct: boolean, pastOk: boolean, ppOk: boolean) => {
    practice.attempt(verb.base, correct);
    const prev = progress[verb.base] ?? { correct: 0, wrong: 0, streak: 0 };
    const nextEntry: VerbProgress = correct
      ? { correct: prev.correct + 1, wrong: prev.wrong, streak: prev.streak + 1 }
      : { correct: prev.correct, wrong: prev.wrong + 1, streak: 0 };
    const nextMap: ProgressMap = { ...progress, [verb.base]: nextEntry };
    setProgress(nextMap);
    saveProgress(nextMap);

    if (correct) {
      setSessionDone((n) => n + 1);
      setFeedback({ correct: true, pastOk: true, ppOk: true, requeued: false, verb });
    } else {
      setSessionMistakes((n) => n + 1);
      setFeedback({ correct: false, pastOk, ppOk, requeued: true, verb });
    }
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDrillVerb) return;
    if (feedback) {
      handleNext();
      return;
    }
    const pastOk = matchesForm(pastInput, currentDrillVerb.past, currentDrillVerb.base, 'past');
    const ppOk = matchesForm(ppInput, currentDrillVerb.pp, currentDrillVerb.base, 'pp');
    recordOutcome(currentDrillVerb, pastOk && ppOk, pastOk, ppOk);
  };

  const handleReveal = () => {
    if (!currentDrillVerb || feedback) return;
    recordOutcome(currentDrillVerb, false, false, false);
  };

  const handleNext = () => {
    if (!feedback) return;
    const [head, ...rest] = queue;
    if (feedback.correct) {
      setQueue(rest);
    } else {
      // Re-insert the missed verb 2–3 cards ahead so wrong answers come back!
      const insertAt = Math.min(2, rest.length);
      const nextQueue = [...rest.slice(0, insertAt), head, ...rest.slice(insertAt)];
      setQueue(nextQueue);
    }
    setPastInput('');
    setPpInput('');
    setFeedback(null);
    setTimeout(() => pastInputRef.current?.focus(), 0);
  };

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const empty: ProgressMap = {};
    setProgress(empty);
    saveProgress(empty);
    setConfirmReset(false);
    startNewDrill(drillScope, empty);
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وضع المختبر">
            <div className="space-y-3">
              <LabChoice
                label="اختر وضع الأفعال الشاذة"
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  if (m === 'drill' && queue.length === 0) {
                    startNewDrill(drillScope);
                  }
                }}
                options={MODE_OPTIONS}
              />
              {audioAvailable ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">سرعة النطق</div>
                  <LabChoice
                    label="سرعة النطق الصوتي"
                    value={speechRate}
                    onChange={setSpeechRate}
                    options={[
                      { id: 'normal', label: 'طبيعي' },
                      { id: 'slow', label: 'بطيء للتعلّم' },
                    ]}
                  />
                </div>
              ) : (
                <p className="rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  النطق الصوتي غير متاح في هذا المتصفح، لكن يمكنك استخدام الجدول والتدريب بالكامل.
                </p>
              )}
            </div>
          </LabPanel>

          {mode === 'table' ? (
            <LabPanel title="البحث والتصفية">
              <div className="space-y-3">
                <div>
                  <label htmlFor={searchId} className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    ابحث بالإنجليزية أو العربية
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id={searchId}
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="مثال: write أو يكتب..."
                      className="w-full rounded-xl border border-border bg-background py-2 pe-9 ps-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label="مسح البحث"
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">تصفية حسب النمط</div>
                  <LabChoice label="تصفية حسب نمط التصريف" value={pattern} onChange={setPattern} options={PATTERN_OPTIONS} />
                </div>
              </div>
            </LabPanel>
          ) : (
            <LabPanel title="إعدادات التدريب">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">مجموعة التدريب</div>
                  <LabChoice
                    label="اختر مجموعة الأفعال للتدريب"
                    value={drillScope}
                    onChange={(s) => startNewDrill(s)}
                    options={SCOPE_OPTIONS}
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  أي فعل تخطئ في تصريفه يعود إليك تلقائياً بعد فعلين حتى تتقنه، ويُحفظ تقدّمك على هذا الجهاز.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => startNewDrill(drillScope)} className="gap-1.5">
                  <RotateCcw className="h-4 w-4" />
                  جولة جديدة
                </Button>
              </div>
            </LabPanel>
          )}

          <LabPanel title="إدارة التقدّم المحفوظ">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                أُتقن {stats.mastered} من {stats.total} فعلاً (إجابتان صحيحتان متتاليتان = متقن)
              </span>
              <div className="flex items-center gap-1.5">
                {confirmReset && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    إلغاء
                  </Button>
                )}
                <Button
                  type="button"
                  variant={confirmReset ? 'destructive' : 'outline'}
                  size="sm"
                  onClick={handleResetProgress}
                  className="gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {confirmReset ? 'تأكيد التصفير' : 'تصفير التقدّم'}
                </Button>
              </div>
            </div>
          </LabPanel>
        </>
      }
      stage={
        mode === 'table' ? (
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-black text-foreground">
                جدول الأفعال الشاذة ({filteredVerbs.length} من {IRREGULAR_VERBS.length})
              </div>
              <Button type="button" size="sm" onClick={() => { setMode('drill'); startNewDrill(drillScope); }}>
                ابدأ التدريب الآن
              </Button>
            </div>

            <div className="max-h-[540px] overflow-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[420px] border-collapse text-right text-xs">
                <thead className="sticky top-0 z-10 bg-muted/95 text-muted-foreground backdrop-blur">
                  <tr className="border-b border-border">
                    <th className="px-3 py-2.5 text-left font-black" dir="ltr" lang="en">Base (V1)</th>
                    <th className="px-3 py-2.5 text-left font-black" dir="ltr" lang="en">Past (V2)</th>
                    <th className="px-3 py-2.5 text-left font-black" dir="ltr" lang="en">P.P. (V3)</th>
                    <th className="px-3 py-2.5 font-black">المعنى</th>
                    <th className="px-2 py-2.5 text-center font-black">الحالة</th>
                    {audioAvailable && <th className="px-2 py-2.5 text-center font-black">نطق</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredVerbs.length === 0 ? (
                    <tr>
                      <td colSpan={audioAvailable ? 6 : 5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        لا توجد أفعال مطابقة لبحثك. جرّب كلمة أخرى أو أزل التصفية.
                      </td>
                    </tr>
                  ) : (
                    filteredVerbs.map((v) => {
                      const p = progress[v.base];
                      const mastered = isMastered(p);
                      const hasMistake = !mastered && (p?.wrong ?? 0) > 0;
                      return (
                        <tr key={v.base} className="border-b border-border/60 hover:bg-muted/40">
                          <td className="px-3 py-2.5 text-left font-mono text-sm font-black text-primary" dir="ltr" lang="en">
                            {v.base}
                          </td>
                          <td className="px-3 py-2.5 text-left font-mono text-sm font-bold text-foreground" dir="ltr" lang="en">
                            {v.past}
                          </td>
                          <td className="px-3 py-2.5 text-left font-mono text-sm font-bold text-foreground" dir="ltr" lang="en">
                            {v.pp}
                          </td>
                          <td className="px-3 py-2.5 text-xs font-bold text-muted-foreground">{v.ar}</td>
                          <td className="px-2 py-2.5 text-center">
                            {mastered ? (
                              <span className="inline-flex rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-black text-success">
                                متقن
                              </span>
                            ) : hasMistake ? (
                              <span className="inline-flex rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-black text-destructive">
                                للمراجعة
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                {verbPattern(v)}
                              </span>
                            )}
                          </td>
                          {audioAvailable && (
                            <td className="px-2 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => speakVerb(v)}
                                aria-label={`استمع إلى تصاريف الفعل ${v.base}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-5 p-4 sm:p-6">
            {currentDrillVerb ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
                  <span>المتبقي في هذه الجولة: {queue.length}</span>
                  <span>أُنجز: {sessionDone} · أخطاء ستُعاد: {sessionMistakes}</span>
                </div>

                {/* Prompt Card */}
                <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-sm">
                  <div className="text-xs font-bold text-muted-foreground">اكتب الماضي (V2) والتصريف الثالث (V3) للفعل:</div>
                  <div className="mt-2 flex items-center justify-center gap-3">
                    <span dir="ltr" lang="en" className="font-mono text-3xl font-black text-primary sm:text-4xl">
                      {currentDrillVerb.base}
                    </span>
                    {audioAvailable && (
                      <button
                        type="button"
                        onClick={() => speak(currentDrillVerb.base, rateNum)}
                        aria-label={`استمع إلى ${currentDrillVerb.base}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-foreground">{currentDrillVerb.ar}</div>
                  <div className="mt-2 inline-flex rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                    النمط: {verbPattern(currentDrillVerb)}
                  </div>
                </div>

                {/* Answer form */}
                <form onSubmit={handleCheck} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={pastInputId} className="mb-1.5 block text-xs font-black text-foreground">
                        الماضي البسيط (Past — V2)
                      </label>
                      <input
                        ref={pastInputRef}
                        id={pastInputId}
                        type="text"
                        dir="ltr"
                        lang="en"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        disabled={feedback !== null}
                        value={pastInput}
                        onChange={(e) => setPastInput(e.target.value)}
                        placeholder={currentDrillVerb.base === 'be' ? 'was/were' : 'اكتب V2 هنا...'}
                        className={cn(
                          'w-full rounded-xl border bg-background px-3.5 py-2.5 font-mono text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring',
                          feedback === null && 'border-border',
                          feedback !== null && feedback.pastOk && 'border-success bg-success/10',
                          feedback !== null && !feedback.pastOk && 'border-destructive bg-destructive/10',
                        )}
                      />
                    </div>
                    <div>
                      <label htmlFor={ppInputId} className="mb-1.5 block text-xs font-black text-foreground">
                        التصريف الثالث (Past Participle — V3)
                      </label>
                      <input
                        id={ppInputId}
                        type="text"
                        dir="ltr"
                        lang="en"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        disabled={feedback !== null}
                        value={ppInput}
                        onChange={(e) => setPpInput(e.target.value)}
                        placeholder="اكتب V3 هنا..."
                        className={cn(
                          'w-full rounded-xl border bg-background px-3.5 py-2.5 font-mono text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring',
                          feedback === null && 'border-border',
                          feedback !== null && feedback.ppOk && 'border-success bg-success/10',
                          feedback !== null && !feedback.ppOk && 'border-destructive bg-destructive/10',
                        )}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {feedback === null ? (
                      <>
                        <Button type="submit" disabled={!pastInput.trim() && !ppInput.trim()}>
                          تحقّق من الإجابة
                        </Button>
                        <Button type="button" variant="outline" onClick={handleReveal} className="gap-1.5">
                          <Eye className="h-4 w-4" />
                          أظهر الإجابة
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button type="button" onClick={handleNext}>
                          الفعل التالي
                        </Button>
                        {audioAvailable && (
                          <Button type="button" variant="outline" onClick={() => speakVerb(feedback.verb)} className="gap-1.5">
                            <Volume2 className="h-4 w-4" />
                            اسمع التصاريف الثلاثة
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </form>

                {/* Live feedback region */}
                <div aria-live="polite" className="min-h-[4rem]">
                  {feedback && (
                    <div
                      className={cn(
                        'rounded-2xl border p-4 text-sm',
                        feedback.correct ? 'border-success/40 bg-success/10' : 'border-destructive/40 bg-destructive/10',
                      )}
                    >
                      <div className="flex items-center gap-2 font-black">
                        {feedback.correct ? (
                          <>
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                            <span className="text-success">أحسنت! تصريف صحيح تماماً.</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-5 w-5 shrink-0 text-destructive" />
                            <span className="text-destructive">تحتاج مراجعة — سيُعاد هذا الفعل في التدريب قريباً.</span>
                          </>
                        )}
                      </div>
                      <div dir="ltr" lang="en" className="mt-2 font-mono text-base font-black text-foreground">
                        {feedback.verb.base} → {feedback.verb.past} → {feedback.verb.pp}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-3xl border border-success/40 bg-success/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
                <h4 className="mt-2 text-lg font-black text-foreground">أتممت الجولة بنجاح!</h4>
                <p className="mt-1 text-sm text-muted-foreground">
                  أجبت إجابة صحيحة عن {sessionDone} فعلاً في هذه الجولة، بما فيها الأفعال التي أُعيدت للمراجعة.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button type="button" onClick={() => startNewDrill(drillScope)}>
                    ابدأ جولة جديدة
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setMode('table')}>
                    العودة إلى الجدول
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الأفعال الشاذة', value: String(stats.total), tone: 'primary' },
              { label: 'متقَنة', value: String(stats.mastered), tone: 'success' },
              { label: 'تحتاج مراجعة', value: String(stats.needsReview), tone: 'warning' },
              { label: 'دقّة التدريب', value: stats.attempts > 0 ? `${fmt(stats.accuracy, 0)}%` : '—', tone: 'gold' },
            ]}
          />
          <LabLaw
            title="كيف تحفظ الأفعال الشاذة بسهولة؟ (الأنماط الأربعة)"
            formulas={[
              'AAA: cut – cut – cut',
              'ABB: buy – bought – bought',
              'ABA: come – came – come',
              'ABC: write – wrote – written',
            ]}
            note="تجميع الأفعال الشاذة حسب تشابه تصاريفها يختصر وقت الحفظ ويساعدك على تذكّرها في الامتحان."
          />
        </>
      }
    />
  );
};

export default IrregularVerbsLab;
