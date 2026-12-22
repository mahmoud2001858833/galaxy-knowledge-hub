import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { useStored } from '../shared/useStored';
import {
  ALGORITHMS,
  generateDataset,
  searchSteps,
  sortSteps,
  type AlgorithmKind,
  type DatasetPreset,
  type SearchKind,
  type SortKind,
} from './algorithms';
import { AlgorithmsPathfinder } from './AlgorithmsPathfinder';
import { AlgorithmsQuiz } from './AlgorithmsQuiz';
import { AlgorithmsGrowthChart, AlgorithmsRace } from './AlgorithmsRaceGrowth';

type MainTab = 'visualize' | 'race' | 'growth' | 'path' | 'quiz';

interface StoredAlgoState {
  algo: AlgorithmKind;
  preset: DatasetPreset;
  size: number;
  data: number[];
  target: number;
}

const VALID_ALGOS = new Set<string>(Object.keys(ALGORITHMS));
const VALID_PRESETS = new Set<string>(['random', 'nearly', 'reversed', 'equal']);

function parseStoredAlgo(raw: unknown): StoredAlgoState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.algo !== 'string' || !VALID_ALGOS.has(o.algo)) return null;
  if (typeof o.preset !== 'string' || !VALID_PRESETS.has(o.preset)) return null;
  if (!Array.isArray(o.data) || o.data.length < 2 || o.data.length > 40) return null;
  const nums = o.data.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  if (nums.length !== o.data.length) return null;
  return {
    algo: o.algo as AlgorithmKind,
    preset: o.preset as DatasetPreset,
    size: typeof o.size === 'number' ? Math.max(5, Math.min(24, Math.round(o.size))) : nums.length,
    data: nums,
    target: typeof o.target === 'number' && Number.isFinite(o.target) ? o.target : nums[0],
  };
}

function defaultState(): StoredAlgoState {
  const data = generateDataset('random', 12, 42);
  return { algo: 'bubble', preset: 'random', size: 12, data, target: data[Math.floor(data.length / 2)] };
}

const SORT_OPTIONS: { id: SortKind; label: string }[] = [
  { id: 'bubble', label: 'الفرز الفقاعي' },
  { id: 'selection', label: 'فرز الاختيار' },
  { id: 'insertion', label: 'فرز الإدراج' },
  { id: 'merge', label: 'فرز الدمج' },
  { id: 'quick', label: 'الفرز السريع' },
  { id: 'shell', label: 'فرز شيل' },
];

const SEARCH_OPTIONS: { id: SearchKind; label: string }[] = [
  { id: 'linear', label: 'البحث الخطي' },
  { id: 'binary', label: 'البحث الثنائي' },
];

const AlgorithmsLab: React.FC = () => {
  const { attempt, skip } = useToolPractice();

  const [stored, setStored] = useStored<StoredAlgoState>('algorithms', defaultState, parseStoredAlgo);
  const [tab, setTab] = useState<MainTab>('visualize');
  const [customInput, setCustomInput] = useState(() => stored.data.join(', '));
  const [customErr, setCustomErr] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Playback
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(420);
  const timerRef = useRef<number | null>(null);

  // Predict-next-step mode
  const [predictMode, setPredictMode] = useState(false);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [predictFeedback, setPredictFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [predictScore, setPredictScore] = useState({ right: 0, total: 0 });
  const seedCounter = useRef(100);

  const meta = ALGORITHMS[stored.algo];

  const steps = useMemo(() => {
    if (meta.category === 'search') {
      return searchSteps(stored.algo as SearchKind, stored.data, stored.target);
    }
    return sortSteps(stored.algo as SortKind, stored.data);
  }, [meta.category, stored.algo, stored.data, stored.target]);

  const safeIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];
  const nextStep = safeIdx + 1 < steps.length ? steps[safeIdx + 1] : null;

  // Determine if next step is a 2-element compare/swap question for Predict Mode
  const nextPair: { kind: 'compare' | 'swap'; pair: [number, number] } | null = useMemo(() => {
    if (!predictMode || meta.category !== 'sort' || !nextStep) return null;
    if (nextStep.swap && nextStep.swap.length === 2) {
      return { kind: 'swap', pair: [nextStep.swap[0], nextStep.swap[1]] };
    }
    if (nextStep.compare && nextStep.compare.length === 2) {
      return { kind: 'compare', pair: [nextStep.compare[0], nextStep.compare[1]] };
    }
    return null;
  }, [predictMode, meta.category, nextStep]);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
    setPickedIndices([]);
    setPredictFeedback(null);
  }, [stored.algo, stored.data, stored.target]);

  useEffect(() => {
    if (!playing) return;
    if (predictMode && nextPair) {
      setPlaying(false);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? Math.max(speedMs, 700) : speedMs;

    timerRef.current = window.setTimeout(() => {
      setStepIdx((i) => {
        if (i + 1 >= steps.length - 1) {
          setPlaying(false);
          return Math.max(0, steps.length - 1);
        }
        return i + 1;
      });
    }, delay);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [playing, stepIdx, steps.length, speedMs, predictMode, nextPair]);

  const regenerate = (nextPreset: DatasetPreset, nextSize: number) => {
    seedCounter.current += 17;
    const data = generateDataset(nextPreset, nextSize, seedCounter.current);
    setCustomInput(data.join(', '));
    setCustomErr(null);
    setStored((s) => ({
      ...s,
      preset: nextPreset,
      size: nextSize,
      data,
      target: data[Math.floor(data.length / 2)],
    }));
  };

  const applyCustomData = () => {
    const parts = customInput
      .split(/[\s,،]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length < 3 || parts.length > 24) {
      setCustomErr('أدخل ما بين 3 و 24 عددا مفصولة بفواصل.');
      return;
    }
    const nums = parts.map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      setCustomErr('تأكد من أن جميع القيم أعداد صالحة.');
      return;
    }
    setCustomErr(null);
    setStored((s) => ({ ...s, data: nums, size: nums.length, target: nums[0] }));
  };

  const togglePickBar = (index: number) => {
    if (!nextPair) return;
    setPredictFeedback(null);
    setPickedIndices((prev) => {
      if (prev.includes(index)) return prev.filter((x) => x !== index);
      if (prev.length >= 2) return [prev[1], index];
      return [...prev, index];
    });
  };

  const submitPrediction = () => {
    if (!nextPair || pickedIndices.length !== 2) return;
    const expected = [...nextPair.pair].sort((a, b) => a - b);
    const chosen = [...pickedIndices].sort((a, b) => a - b);
    const ok = expected[0] === chosen[0] && expected[1] === chosen[1];
    const itemId = `algo-predict-${stored.algo}-${safeIdx}`;
    attempt(itemId, ok);
    setPredictScore((sc) => ({ right: sc.right + (ok ? 1 : 0), total: sc.total + 1 }));
    setPredictFeedback({
      ok,
      msg: ok
        ? `توقع صحيح! الخطوة التالية ${nextPair.kind === 'swap' ? 'تبدّل' : 'تقارن'} الفهرسين [${expected[0]}، ${expected[1]}].`
        : `توقع غير مطابق. الإجابة الصحيحة هي الفهرسان [${expected[0]}، ${expected[1]}].`,
    });
    setPickedIndices([]);
    setStepIdx((i) => Math.min(steps.length - 1, i + 1));
  };

  const revealPrediction = () => {
    if (!nextPair) return;
    skip(`algo-predict-${stored.algo}-${safeIdx}`);
    setPredictFeedback({
      ok: false,
      msg: `الخطوة التالية ${nextPair.kind === 'swap' ? 'تبديل' : 'مقارنة'} بين الفهرسين [${nextPair.pair[0]}، ${nextPair.pair[1]}].`,
    });
    setPickedIndices([]);
    setStepIdx((i) => Math.min(steps.length - 1, i + 1));
  };

  const handleResetAll = () => {
    const def = defaultState();
    setStored(def);
    setCustomInput(def.data.join(', '));
    setCustomErr(null);
    setPredictMode(false);
    setPredictScore({ right: 0, total: 0 });
    setPredictFeedback(null);
    setConfirmReset(false);
  };

  const maxAbs = Math.max(1, ...(step?.array.map((v) => Math.abs(v)) ?? [1]));

  return (
    <div className="space-y-5">
      {/* Main mode selector + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3.5 shadow-sm">
        <LabChoice
          label="أقسام الخوارزميات المرئية"
          value={tab}
          onChange={(v) => setTab(v as MainTab)}
          options={[
            { id: 'visualize', label: 'الفرز والبحث' },
            { id: 'race', label: 'سباق الخوارزميات' },
            { id: 'growth', label: 'مخطط النمو' },
            { id: 'path', label: 'إيجاد المسار' },
            { id: 'quiz', label: 'اختبار سريع (8)' },
          ]}
        />

        {!confirmReset ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setConfirmReset(true)}
            className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ابدأ من جديد
          </Button>
        ) : (
          <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
            <span className="font-bold text-destructive">إعادة البيانات للإعداد الافتراضي؟</span>
            <Button type="button" size="sm" variant="destructive" className="h-6 px-2 text-[11px]" onClick={handleResetAll}>
              نعم
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={() => setConfirmReset(false)}>
              إلغاء
            </Button>
          </div>
        )}
      </div>

      {tab === 'visualize' && (
        <LabLayout
          controls={
            <>
              <LabPanel title="اختر الخوارزمية">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">خوارزميات الفرز (Sorting)</div>
                    <LabChoice
                      label="خوارزمية الفرز"
                      value={stored.algo}
                      onChange={(v) => setStored((s) => ({ ...s, algo: v as AlgorithmKind }))}
                      options={SORT_OPTIONS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">خوارزميات البحث (Searching)</div>
                    <LabChoice
                      label="خوارزمية البحث"
                      value={stored.algo}
                      onChange={(v) => setStored((s) => ({ ...s, algo: v as AlgorithmKind }))}
                      options={SEARCH_OPTIONS}
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{meta.summary}</p>
                </div>
              </LabPanel>

              <LabPanel title="البيانات والمدخلات">
                <div className="space-y-3">
                  <LabChoice
                    label="نوع البيانات الجاهزة"
                    value={stored.preset}
                    onChange={(v) => regenerate(v as DatasetPreset, stored.size)}
                    options={[
                      { id: 'random', label: 'عشوائي' },
                      { id: 'nearly', label: 'شبه مرتّب' },
                      { id: 'reversed', label: 'معكوس' },
                      { id: 'equal', label: 'قيم متكررة' },
                    ]}
                  />

                  <LabSlider
                    label="عدد العناصر"
                    value={stored.size}
                    min={5}
                    max={24}
                    step={1}
                    onChange={(v) => regenerate(stored.preset, v)}
                  />

                  {meta.category === 'search' && (
                    <label className="block space-y-1 text-xs">
                      <span className="font-bold text-muted-foreground">القيمة المطلوب البحث عنها (Target)</span>
                      <input
                        type="number"
                        value={stored.target}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) setStored((s) => ({ ...s, target: v }));
                        }}
                        className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        dir="ltr"
                      />
                    </label>
                  )}

                  <div className="space-y-1">
                    <label htmlFor="algo-custom-input" className="block text-xs font-bold text-muted-foreground">
                      أو أدخل أرقاما مخصصة (مفصولة بفاصلة)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="algo-custom-input"
                        type="text"
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        className="min-w-0 flex-1 rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        dir="ltr"
                      />
                      <Button type="button" size="sm" variant="outline" onClick={applyCustomData}>
                        تطبيق
                      </Button>
                    </div>
                    {customErr && <p className="text-[11px] font-bold text-destructive">{customErr}</p>}
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="التحكم والتوقع">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (safeIdx >= steps.length - 1) setStepIdx(0);
                        setPlaying((p) => !p);
                      }}
                      className="gap-1.5"
                    >
                      {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {playing ? 'إيقاف' : 'تشغيل'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safeIdx <= 0}
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx((i) => Math.max(0, i - 1));
                      }}
                      aria-label="خطوة للخلف"
                      className="gap-1"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      رجوع
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safeIdx >= steps.length - 1 || Boolean(predictMode && nextPair)}
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx((i) => Math.min(steps.length - 1, i + 1));
                      }}
                      aria-label="خطوة للأمام"
                      className="gap-1"
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                      خطوة
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx(0);
                        setPickedIndices([]);
                        setPredictFeedback(null);
                      }}
                      aria-label="من البداية"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <LabSlider
                    label="الفاصل بين الخطوات"
                    value={speedMs}
                    min={60}
                    max={1200}
                    step={30}
                    unit="مللي ثانية"
                    onChange={setSpeedMs}
                  />

                  {meta.category === 'sort' && (
                    <div className="space-y-2 rounded-2xl border border-border bg-background p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-foreground">
                          <Sparkles className="h-3.5 w-3.5 text-gold" />
                          وضع «توقّع الخطوة التالية»
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={predictMode ? 'default' : 'outline'}
                          className="h-7 text-xs"
                          onClick={() => {
                            setPlaying(false);
                            setPredictMode((m) => !m);
                            setPickedIndices([]);
                            setPredictFeedback(null);
                          }}
                        >
                          {predictMode ? 'مُفعّل' : 'تفعيل'}
                        </Button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        عند التفعيل يتوقف العرض قبل كل مقارنة أو تبديل ويسألك أي عنصرين ستختارهما الخوارزمية تاليا.
                      </p>
                      {predictScore.total > 0 && (
                        <div className="text-xs font-bold text-primary">
                          دقة توقعاتك: {predictScore.right} من {predictScore.total}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </LabPanel>
            </>
          }
          stage={
            <div className="space-y-4 p-4 sm:p-5">
              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-foreground">
                    {meta.arName}{' '}
                    <span className="font-mono text-xs font-bold text-muted-foreground" dir="ltr">
                      ({meta.enName})
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'hsl(var(--gold))' }} /> مقارنة (ق)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'hsl(var(--destructive))' }} /> تبديل/كتابة (ت)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'hsl(var(--chart-4))' }} /> محور/منتصف (م)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'hsl(var(--success))' }} /> مرتّب/موجود (✓)
                  </span>
                </div>
              </div>

              {/* Predict prompt banner */}
              {predictMode && nextPair && (
                <div className="space-y-2 rounded-2xl border border-gold bg-accent/50 p-3" aria-live="polite">
                  <div className="text-xs font-black text-accent-foreground">
                    توقّع: أي فهرسين ستقوم الخوارزمية بـ{nextPair.kind === 'swap' ? 'تبديلهما' : 'مقارنتهما'} في الخطوة التالية؟ اختر عمودين من الرسم أو من الأزرار أدناه:
                  </div>
                  <div className="flex flex-wrap gap-1" dir="ltr">
                    {step.array.map((v, i) => {
                      const picked = pickedIndices.includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={picked}
                          onClick={() => togglePickBar(i)}
                          className={cn(
                            'rounded-lg border px-2 py-1 font-mono text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            picked
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-card text-foreground hover:border-primary',
                          )}
                        >
                          [{i}]: {v}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" size="sm" disabled={pickedIndices.length !== 2} onClick={submitPrediction}>
                      تحقّق من التوقع ({pickedIndices.length}/2)
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={revealPrediction} className="gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      أظهر الخطوة
                    </Button>
                  </div>
                </div>
              )}

              {predictFeedback && (
                <div
                  aria-live="polite"
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold',
                    predictFeedback.ok
                      ? 'border-success/40 bg-success/10 text-success'
                      : 'border-warning/40 bg-warning/10 text-warning',
                  )}
                >
                  {predictFeedback.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
                  {predictFeedback.msg}
                </div>
              )}

              {/* SVG Bars Stage */}
              {step && (
                <div className="rounded-2xl border border-border bg-card p-3" dir="ltr">
                  <svg
                    viewBox="0 0 640 250"
                    className="block h-auto w-full"
                    role="img"
                    aria-label={`رسم أعمدة لخوارزمية ${meta.arName} في الخطوة ${safeIdx + 1} من ${steps.length}: ${step.note}`}
                  >
                    {/* Active range highlight */}
                    {step.range && (
                      <rect
                        x={20 + (step.range[0] / step.array.length) * 600 - 2}
                        y={16}
                        width={((step.range[1] - step.range[0] + 1) / step.array.length) * 600 + 4}
                        height={194}
                        rx={8}
                        style={{ fill: 'hsl(var(--primary) / 0.07)', stroke: 'hsl(var(--primary) / 0.28)' }}
                        strokeDasharray="4 4"
                      />
                    )}

                    {step.array.map((val, i) => {
                      const slotW = 600 / step.array.length;
                      const barW = Math.max(8, slotW - 6);
                      const x = 20 + i * slotW + (slotW - barW) / 2;
                      const h = Math.max(16, (Math.abs(val) / maxAbs) * 165);
                      const y = 202 - h;

                      const isSwap = step.swap?.includes(i);
                      const isCmp = step.compare?.includes(i);
                      const isPivot = step.pivot === i;
                      const isSorted = step.sorted?.includes(i);
                      const isPicked = pickedIndices.includes(i);

                      let fill = 'hsl(var(--primary))';
                      let badge = '';
                      if (isSorted) {
                        fill = 'hsl(var(--success))';
                        badge = '✓';
                      }
                      if (isPivot) {
                        fill = 'hsl(var(--chart-4))';
                        badge = 'م';
                      }
                      if (isCmp) {
                        fill = 'hsl(var(--gold))';
                        badge = 'ق';
                      }
                      if (isSwap) {
                        fill = 'hsl(var(--destructive))';
                        badge = 'ت';
                      }

                      return (
                        <g
                          key={i}
                          onClick={() => nextPair && togglePickBar(i)}
                          style={{ cursor: nextPair ? 'pointer' : 'default' }}
                        >
                          <rect
                            x={x}
                            y={y}
                            width={barW}
                            height={h}
                            rx={5}
                            style={{
                              fill,
                              stroke: isPicked ? 'hsl(var(--foreground))' : 'none',
                            }}
                            strokeWidth={isPicked ? 2.5 : 0}
                          />
                          {badge && (
                            <text
                              x={x + barW / 2}
                              y={y - 6}
                              textAnchor="middle"
                              fontSize={11}
                              fontWeight={800}
                              style={{ fill: 'hsl(var(--foreground))' }}
                            >
                              {badge}
                            </text>
                          )}
                          {step.array.length <= 20 && (
                            <text
                              x={x + barW / 2}
                              y={220}
                              textAnchor="middle"
                              fontSize={11}
                              fontWeight={700}
                              style={{ fill: 'hsl(var(--foreground))' }}
                            >
                              {val}
                            </text>
                          )}
                          <text
                            x={x + barW / 2}
                            y={238}
                            textAnchor="middle"
                            fontSize={10}
                            style={{ fill: 'hsl(var(--muted-foreground))' }}
                          >
                            {i}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}

              {/* Step Note */}
              {step && (
                <div aria-live="polite" className="rounded-2xl border border-border bg-card px-3.5 py-2.5 text-xs font-bold text-foreground">
                  <span className="text-primary">الخطوة {safeIdx + 1} من {steps.length}:</span> {step.note}
                </div>
              )}

              {/* Synchronized Python Code */}
              <div className="rounded-2xl border border-border bg-card p-3">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-black text-foreground">شيفرة بايثون المتزامنة مع الخطوة</span>
                  <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                    Line {step?.line ?? 1}
                  </span>
                </div>
                <pre dir="ltr" className="overflow-x-auto text-left font-mono text-xs leading-relaxed">
                  {meta.code.map((line, idx) => {
                    const lineNo = idx + 1;
                    const active = step?.line === lineNo;
                    return (
                      <div
                        key={lineNo}
                        className={cn(
                          'flex gap-3 rounded-md px-2 py-0.5',
                          active ? 'bg-accent font-black text-accent-foreground' : 'text-foreground/85',
                        )}
                      >
                        <span className="w-5 select-none text-right text-muted-foreground">{lineNo}</span>
                        <span>{line}</span>
                      </div>
                    );
                  })}
                </pre>
              </div>
            </div>
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'المقارنات', value: String(step?.comparisons ?? 0) },
                  { label: 'الكتابات / التبديلات', value: String(step?.writes ?? 0), tone: 'gold' },
                  { label: 'الذاكرة الإضافية', value: meta.memory, tone: 'success' },
                  {
                    label: 'الاستقرار (Stable)',
                    value: meta.stable === null ? '—' : meta.stable ? 'مستقرة' : 'غير مستقرة',
                    tone: 'warning',
                  },
                ]}
              />
              <LabLaw
                title={`التعقيد الزمني لـ ${meta.arName} (${meta.enName})`}
                formulas={[`Best: ${meta.best}`, `Average: ${meta.average}`, `Worst: ${meta.worst}`, `Space: ${meta.memory}`]}
                note="جرّب تبديل توزيع البيانات بين «عشوائي» و«شبه مرتّب» و«معكوس» لترى الفرق العملي بين أفضل حالة وأسوأ حالة."
              />
            </>
          }
        />
      )}

      {tab === 'race' && (
        <AlgorithmsRace
          data={stored.data}
          preset={stored.preset}
          onChangePreset={(p) => regenerate(p, stored.size)}
        />
      )}

      {tab === 'growth' && <AlgorithmsGrowthChart />}

      {tab === 'path' && <AlgorithmsPathfinder />}

      {tab === 'quiz' && <AlgorithmsQuiz onAttempt={attempt} onSkip={skip} />}
    </div>
  );
};

export default AlgorithmsLab;
