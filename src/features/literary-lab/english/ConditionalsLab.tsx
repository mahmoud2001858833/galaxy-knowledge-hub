import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, GitBranch, RotateCcw, Shuffle, Volume2, VolumeX, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { canSpeak, speak } from './speak';
import {
  COMPARISON_SCENARIOS,
  CONDITIONAL_ORDER,
  CONDITIONAL_QUIZ,
  CONDITIONALS,
  formatConditionalSentence,
  getConditionalById,
  scoreConditionalQuiz,
  type ConditionalQuizItem,
  type ConditionalType,
} from './conditionals';

type Mode = 'learn' | 'compare' | 'quiz';
type ClauseOrder = 'if-first' | 'main-first';

const TYPE_COLOR: Record<ConditionalType, string> = {
  zero: 'hsl(var(--chart-2))',
  first: 'hsl(var(--chart-1))',
  second: 'hsl(var(--chart-4))',
  third: 'hsl(var(--chart-5))',
};

function shuffleQuiz(items: readonly ConditionalQuizItem[]): ConditionalQuizItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ConditionalsLab: React.FC = () => {
  const practice = useToolPractice();
  const [mode, setMode] = useState<Mode>('learn');
  const [selectedType, setSelectedType] = useState<ConditionalType>('zero');
  const [clauseOrder, setClauseOrder] = useState<ClauseOrder>('if-first');
  const [scenarioId, setScenarioId] = useState<string>(COMPARISON_SCENARIOS[0].id);

  // Quiz state (no Math.random in render)
  const [quizItems, setQuizItems] = useState<ConditionalQuizItem[]>(() => [...CONDITIONAL_QUIZ]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const speechAvailable = useMemo(() => canSpeak(), []);
  const info = useMemo(() => getConditionalById(selectedType), [selectedType]);
  const scenario = useMemo(
    () => COMPARISON_SCENARIOS.find((s) => s.id === scenarioId) ?? COMPARISON_SCENARIOS[0],
    [scenarioId],
  );
  const quizScore = useMemo(() => scoreConditionalQuiz(answers, quizItems), [answers, quizItems]);
  const currentQuestion = quizItems[quizIndex] ?? quizItems[0];
  const currentPick = answers[currentQuestion.id];

  const ifFirst = clauseOrder === 'if-first';

  const handleSelectAnswer = (optionIdx: number) => {
    if (typeof answers[currentQuestion.id] === 'number') return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    practice.attempt(currentQuestion.id, optionIdx === currentQuestion.correctIndex);
  };

  const handleRestartQuiz = (shouldShuffle: boolean) => {
    setAnswers({});
    setQuizIndex(0);
    setQuizItems(shouldShuffle ? shuffleQuiz(CONDITIONAL_QUIZ) : [...CONDITIONAL_QUIZ]);
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وضع التعلّم">
            <LabChoice
              label="اختر وضع التعلّم"
              value={mode}
              onChange={setMode}
              options={[
                { id: 'learn', label: 'الشرح والأمثلة' },
                { id: 'compare', label: 'مقارنة الحالات' },
                { id: 'quiz', label: 'اختبار (10 أسئلة)' },
              ]}
            />
          </LabPanel>

          {mode === 'learn' && (
            <>
              <LabPanel title="اختر نوع الجملة الشرطية">
                <div className="space-y-3">
                  <LabChoice
                    label="نوع الجملة الشرطية"
                    value={selectedType}
                    onChange={setSelectedType}
                    options={CONDITIONALS.map((c) => ({ id: c.id, label: c.shortLabel }))}
                  />
                  <div className="rounded-2xl border border-border bg-background/70 p-3">
                    <div className="text-xs font-black text-foreground">{info.titleAr}</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{info.meaningAr}</p>
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="ترتيب الجملة والفاصلة">
                <div className="space-y-2.5">
                  <LabChoice
                    label="ترتيب جملتي الشرط"
                    value={clauseOrder}
                    onChange={setClauseOrder}
                    options={[
                      { id: 'if-first', label: 'If أولاً (مع فاصلة ,)' },
                      { id: 'main-first', label: 'جواب الشرط أولاً (بلا فاصلة)' },
                    ]}
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {ifFirst
                      ? 'عندما نبدأ بجملة الشرط (If-clause)، نضع فاصلة (,) قبل جواب الشرط.'
                      : 'عندما نبدأ بجواب الشرط (Main clause)، نحذف الفاصلة قبل (if).'}
                  </p>
                </div>
              </LabPanel>

              <LabPanel title="متى نستخدمها؟">
                <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                  {info.usagePoints.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </LabPanel>
            </>
          )}

          {mode === 'compare' && (
            <LabPanel title="اختر فكرة للمقارنة">
              <div className="space-y-3">
                <LabChoice
                  label="الفكرة المراد مقارنتها عبر الحالات الأربع"
                  value={scenarioId}
                  onChange={setScenarioId}
                  options={COMPARISON_SCENARIOS.map((s) => ({ id: s.id, label: s.titleAr }))}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">{scenario.subtitleAr}</p>
              </div>
            </LabPanel>
          )}

          {mode === 'quiz' && (
            <LabPanel title="التقدّم في الاختبار">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>تمت الإجابة: {quizScore.answered} / {quizScore.total}</span>
                  <span className="text-success">الصحيح: {quizScore.correct}</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="الانتقال بين أسئلة الاختبار">
                  {quizItems.map((q, idx) => {
                    const pick = answers[q.id];
                    const isAnswered = typeof pick === 'number';
                    const isRight = isAnswered && pick === q.correctIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setQuizIndex(idx)}
                        aria-label={`السؤال ${idx + 1}`}
                        aria-current={idx === quizIndex ? 'step' : undefined}
                        className={cn(
                          'h-9 rounded-xl border text-xs font-black transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          idx === quizIndex && 'ring-2 ring-primary ring-offset-1 ring-offset-card',
                          !isAnswered && 'border-border bg-background text-muted-foreground hover:text-foreground',
                          isAnswered && isRight && 'border-success/50 bg-success/15 text-success',
                          isAnswered && !isRight && 'border-destructive/50 bg-destructive/15 text-destructive',
                        )}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => handleRestartQuiz(false)} className="gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5" />
                    إعادة الاختبار
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => handleRestartQuiz(true)} className="gap-1.5">
                    <Shuffle className="h-3.5 w-3.5" />
                    خلط الأسئلة
                  </Button>
                </div>
              </div>
            </LabPanel>
          )}

          {!speechAvailable && (
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              <VolumeX className="h-4 w-4 shrink-0" aria-hidden />
              <span>النطق الصوتي غير متاح في هذا المتصفح.</span>
            </div>
          )}
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {mode === 'learn' && (
            <>
              {/* SVG Architecture + Probability Scale */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-primary" aria-hidden />
                    <h2 className="text-sm font-black text-foreground">{info.titleAr}</h2>
                  </div>
                  <span
                    className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground"
                    dir="ltr"
                    lang="en"
                  >
                    {info.titleEn}
                  </span>
                </div>

                <svg
                  viewBox="0 0 680 190"
                  className="block h-auto w-full rounded-2xl border border-border bg-card"
                  role="img"
                  aria-label={`مخطط بنية ${info.titleAr}: ${ifFirst ? `${info.structureIf}، ثم ${info.structureMain}` : `${info.structureMain}، ثم ${info.structureIf}`}، نسبة الاحتمال ${info.probabilityPct}%`}
                >
                  {/* Clause blocks */}
                  <g>
                    <rect
                      x={24}
                      y={22}
                      width={284}
                      height={74}
                      rx={16}
                      style={{
                        fill: ifFirst ? TYPE_COLOR[selectedType] : 'hsl(var(--primary))',
                        fillOpacity: 0.12,
                        stroke: ifFirst ? TYPE_COLOR[selectedType] : 'hsl(var(--primary))',
                      }}
                      strokeWidth={2}
                    />
                    <text x={166} y={46} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
                      {ifFirst ? 'جملة الشرط (If-Clause)' : 'جواب الشرط (Main Clause)'}
                    </text>
                    <text
                      x={166}
                      y={74}
                      textAnchor="middle"
                      direction="ltr"
                      className="fill-foreground font-mono text-[15px] font-black"
                    >
                      {ifFirst ? info.structureIf : info.structureMain}
                    </text>

                    {/* Connector / Comma badge */}
                    <circle
                      cx={340}
                      cy={59}
                      r={20}
                      className="fill-accent stroke-border"
                      strokeWidth={1.5}
                    />
                    <text x={340} y={64} textAnchor="middle" className="fill-accent-foreground font-mono text-[18px] font-black">
                      {ifFirst ? ',' : '+'}
                    </text>

                    <rect
                      x={372}
                      y={22}
                      width={284}
                      height={74}
                      rx={16}
                      style={{
                        fill: ifFirst ? 'hsl(var(--primary))' : TYPE_COLOR[selectedType],
                        fillOpacity: 0.12,
                        stroke: ifFirst ? 'hsl(var(--primary))' : TYPE_COLOR[selectedType],
                      }}
                      strokeWidth={2}
                    />
                    <text x={514} y={46} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
                      {ifFirst ? 'جواب الشرط (Main Clause)' : 'جملة الشرط (If-Clause)'}
                    </text>
                    <text
                      x={514}
                      y={74}
                      textAnchor="middle"
                      direction="ltr"
                      className="fill-foreground font-mono text-[15px] font-black"
                    >
                      {ifFirst ? info.structureMain : info.structureIf}
                    </text>
                  </g>

                  {/* Certainty & Timeline bar across Types 0 -> 3 */}
                  <g transform="translate(24, 122)">
                    <text x={632} y={10} textAnchor="end" className="fill-muted-foreground text-[11px] font-bold">
                      مقياس الاحتمال والواقعية عبر الحالات الأربع
                    </text>
                    <rect x={0} y={20} width={632} height={12} rx={6} className="fill-muted" />
                    {CONDITIONAL_ORDER.map((cid, idx) => {
                      const item = getConditionalById(cid);
                      const segW = 632 / 4;
                      const x = idx * segW;
                      const active = cid === selectedType;
                      return (
                        <g key={cid}>
                          <rect
                            x={x + 2}
                            y={20}
                            width={segW - 4}
                            height={12}
                            rx={6}
                            style={{
                              fill: TYPE_COLOR[cid],
                              fillOpacity: active ? 1 : 0.28,
                            }}
                          />
                          <text
                            x={x + segW / 2}
                            y={50}
                            textAnchor="middle"
                            className={active ? 'fill-foreground text-[12px] font-black' : 'fill-muted-foreground text-[11px] font-bold'}
                          >
                            {item.shortLabel} ({item.probabilityPct}%)
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>

              {/* Examples Grid (6 per type) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-foreground">
                    أمثلة تطبيقية ({info.examples.length} أمثلة)
                  </h3>
                  <span className="text-[11px] text-muted-foreground">
                    اضغط على أيقونة الصوت للاستماع للنطق
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {info.examples.map((ex, i) => {
                    const fullSentence = formatConditionalSentence(ex, ifFirst);
                    return (
                      <article
                        key={ex.id}
                        className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-sm"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-black text-accent-foreground">
                              {i + 1}
                            </span>
                            {speechAvailable && (
                              <button
                                type="button"
                                onClick={() => speak(fullSentence, 0.95)}
                                aria-label={`استمع للجملة رقم ${i + 1}`}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-1 text-[11px] font-bold text-primary transition hover:bg-accent motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Volume2 className="h-3.5 w-3.5" aria-hidden />
                                استمع
                              </button>
                            )}
                          </div>

                          <p dir="ltr" lang="en" className="text-sm font-bold leading-relaxed text-foreground">
                            {ifFirst ? (
                              <>
                                <span
                                  className="rounded px-1 py-0.5"
                                  style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}
                                >
                                  {ex.ifClause}
                                </span>
                                <span className="mx-0.5 font-black text-primary">,</span>{' '}
                                <span>{ex.mainClause}</span>
                              </>
                            ) : (
                              <span>{ex.reversed}</span>
                            )}
                          </p>
                          <p className="text-xs font-semibold text-foreground/90">{ex.ar}</p>
                        </div>
                        <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">{ex.note}</p>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Common mistake callout */}
              <div className="rounded-2xl border border-warning/40 bg-warning/10 p-4">
                <div className="text-xs font-black text-foreground">انتبه للخطأ الشائع في {info.shortLabel}</div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2" dir="ltr" lang="en">
                  <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-card px-3 py-2 text-xs">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                    <span className="font-mono font-bold text-destructive line-through">{info.commonMistake.wrong}</span>
                  </div>
                  <div className="flex items-start gap-2 rounded-xl border border-success/30 bg-card px-3 py-2 text-xs">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                    <span className="font-mono font-bold text-success">{info.commonMistake.right}</span>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{info.commonMistake.whyAr}</p>
              </div>
            </>
          )}

          {mode === 'compare' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-black text-foreground">مقارنة الفكرة نفسها: {scenario.titleAr}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  لاحظ كيف يغيّر الزمن المستخدم في الجملة معنى الاحتمال والوقت مع بقاء الفكرة الأساسية نفسها.
                </p>
              </div>

              <div className="space-y-3">
                {CONDITIONALS.map((c) => {
                  const v = scenario.variants[c.id];
                  const full = `${v.ifClause}, ${v.mainClause}`;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                      style={{ borderInlineStartWidth: 4, borderInlineStartColor: TYPE_COLOR[c.id] }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-foreground">{c.titleAr}</span>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                            {c.probabilityLabelAr}
                          </span>
                        </div>
                        {speechAvailable && (
                          <button
                            type="button"
                            onClick={() => speak(full, 0.95)}
                            aria-label={`استمع لجملة ${c.shortLabel}`}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-primary transition hover:bg-accent motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden />
                            استمع
                          </button>
                        )}
                      </div>

                      <p dir="ltr" lang="en" className="mt-2 text-sm font-bold leading-relaxed text-foreground">
                        <span className="rounded bg-accent px-1.5 py-0.5 text-accent-foreground">{v.ifClause}</span>,{' '}
                        <span>{v.mainClause}</span>
                      </p>
                      <p className="mt-1.5 text-xs font-bold text-foreground/90">{v.ar}</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                        <span>{v.nuanceAr}</span>
                        <code dir="ltr" className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
                          {c.structureIf} → {c.structureMain}
                        </code>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'quiz' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">
                  السؤال {quizIndex + 1} من {quizItems.length}
                </span>
                <span className="text-xs font-bold text-muted-foreground">{currentQuestion.arHint}</span>
              </div>

              {/* Question Card */}
              <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <p dir="ltr" lang="en" className="text-base font-black leading-relaxed text-foreground sm:text-lg">
                  {currentQuestion.promptBefore}{' '}
                  <span className="inline-block min-w-[5rem] rounded-lg border-b-2 border-primary bg-primary/10 px-2 py-0.5 text-center font-mono text-primary">
                    {typeof currentPick === 'number' ? currentQuestion.options[currentPick] : '______'}
                  </span>{' '}
                  {currentQuestion.promptAfter}
                </p>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2" dir="ltr" lang="en">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = currentPick === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    const answered = typeof currentPick === 'number';
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectAnswer(idx)}
                        className={cn(
                          'flex items-center justify-between rounded-2xl border px-4 py-3 text-left font-mono text-sm font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          !answered && 'border-border bg-background text-foreground hover:border-primary hover:bg-accent/50',
                          answered && isCorrect && 'border-success bg-success/15 text-success',
                          answered && isPicked && !isCorrect && 'border-destructive bg-destructive/15 text-destructive',
                          answered && !isPicked && !isCorrect && 'border-border bg-muted/40 text-muted-foreground opacity-70',
                        )}
                      >
                        <span>{opt}</span>
                        {answered && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />}
                        {answered && isPicked && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback region */}
              <div aria-live="polite" className="min-h-[4.5rem]">
                {typeof currentPick === 'number' && (
                  <div
                    className={cn(
                      'rounded-2xl border p-4',
                      currentPick === currentQuestion.correctIndex
                        ? 'border-success/40 bg-success/10'
                        : 'border-destructive/40 bg-destructive/10',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-sm font-black',
                          currentPick === currentQuestion.correctIndex ? 'text-success' : 'text-destructive',
                        )}
                      >
                        {currentPick === currentQuestion.correctIndex
                          ? 'إجابة صحيحة! أحسنت.'
                          : `إجابة غير صحيحة — الصواب: ${currentQuestion.options[currentQuestion.correctIndex]}`}
                      </span>
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() =>
                            speak(
                              `${currentQuestion.promptBefore} ${currentQuestion.options[currentQuestion.correctIndex]} ${currentQuestion.promptAfter}`,
                              0.95,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-primary hover:bg-accent"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden />
                          استمع للجملة الصحيحة
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-foreground">{currentQuestion.explanationAr}</p>
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={quizIndex === 0}
                  onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                  className="gap-1.5"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                  السابق
                </Button>

                {quizScore.answered === quizScore.total && (
                  <div className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-xs font-black text-primary">
                    النتيجة النهائية: {quizScore.correct} من {quizScore.total}
                  </div>
                )}

                <Button
                  type="button"
                  disabled={quizIndex >= quizItems.length - 1}
                  onClick={() => setQuizIndex((i) => Math.min(quizItems.length - 1, i + 1))}
                  className="gap-1.5"
                >
                  التالي
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الحالة المختارة', value: `Type ${info.number}` },
              { label: 'الاحتمال', value: `${info.probabilityPct}%`, tone: 'gold' },
              { label: 'الأمثلة المتاحة', value: String(info.examples.length), tone: 'success' },
              {
                label: 'نتيجة الاختبار',
                value: `${quizScore.correct}/${quizScore.total}`,
                tone: quizScore.answered === 0 ? 'primary' : quizScore.correct >= 7 ? 'success' : 'warning',
              },
            ]}
          />
          <LabLaw
            title={`القاعدة النحوية — ${info.titleAr}`}
            formulas={info.formulas}
            note="الزمن في جملة (If) يحدّد نوع الحالة الشرطية. إذا بدأت الجملة بـ (If) نضع فاصلة بين الشطرين، وإذا بدأت بجواب الشرط لا نضع فاصلة."
          />
        </>
      }
    />
  );
};

export default ConditionalsLab;
