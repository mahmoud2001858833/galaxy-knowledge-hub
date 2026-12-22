import React, { useId, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, Volume2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { canSpeak, speak } from './speak';
import {
  SUBJECTS,
  TENSES,
  buildTenseQuiz,
  conjugate,
  type SentenceForm,
  type Subject,
  type TenseId,
  type TenseMeta,
  type TenseQuizQuestion,
} from './tenses';
import { VERBS } from './verbs';

/** مختبر الأزمنة الاثني عشر: تصريف فوري مع تلوين الفعل المساعد والرئيسي، وخط زمني مرسوم، وجدول شامل، واختبار من 5 أسئلة. */

type LabMode = 'explore' | 'quiz';

const FEATURED_VERBS = ['write', 'go', 'play', 'read', 'speak', 'study', 'eat', 'build', 'work', 'be', 'do', 'have'];

const FORM_OPTIONS: { id: SentenceForm; label: string }[] = [
  { id: 'affirmative', label: 'إثبات (+)' },
  { id: 'negative', label: 'نفي (−)' },
  { id: 'question', label: 'سؤال (؟)' },
];

const MODE_OPTIONS: { id: LabMode; label: string }[] = [
  { id: 'explore', label: 'استكشاف الأزمنة' },
  { id: 'quiz', label: 'اختبار سريع (5 أسئلة)' },
];

const GROUP_LABELS = {
  present: 'المضارع (Present)',
  past: 'الماضي (Past)',
  future: 'المستقبل (Future)',
} as const;

/** SVG timeline visualising each of the 12 English tenses on a Past → Now → Future axis. */
const TenseTimelineSvg: React.FC<{ meta: TenseMeta }> = ({ meta }) => {
  const W = 640;
  const H = 175;
  const Y = 96;
  const xPast = 155;
  const xNow = 320;
  const xFuture = 485;

  const wavePath = (x1: number, x2: number, yBase: number, amp = 8, cycles = 5) => {
    const segs = cycles * 2;
    const dx = (x2 - x1) / segs;
    let d = `M ${x1} ${yBase}`;
    for (let i = 0; i < segs; i++) {
      const cx = x1 + dx * (i + 0.5);
      const cy = yBase + (i % 2 === 0 ? -amp : amp);
      const ex = x1 + dx * (i + 1);
      d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${ex.toFixed(1)} ${yBase}`;
    }
    return d;
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`الخط الزمني لزمن ${meta.ar} (${meta.en}): ${meta.timelineSummaryAr}`}
    >
      {/* Background zone tints */}
      <rect x={28} y={32} width={xNow - 28} height={106} rx={12} style={{ fill: 'hsl(var(--muted) / 0.45)' }} />
      <rect x={xNow} y={32} width={W - 28 - xNow} height={106} rx={12} style={{ fill: 'hsl(var(--accent) / 0.25)' }} />

      {/* Main horizontal time axis (LTR: Past → Now → Future) */}
      <line x1={40} y1={Y} x2={W - 44} y2={Y} className="stroke-border" strokeWidth={2.5} />
      <polygon points={`${W - 34},${Y} ${W - 48},${Y - 6} ${W - 48},${Y + 6}`} className="fill-muted-foreground" />

      {/* Now vertical marker */}
      <line x1={xNow} y1={38} x2={xNow} y2={134} strokeWidth={2} strokeDasharray="4 4" style={{ stroke: 'hsl(var(--gold))' }} />
      <circle cx={xNow} cy={Y} r={5} style={{ fill: 'hsl(var(--gold))' }} />

      {/* Axis labels */}
      <text x={xPast} y={156} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
        الماضي (Past)
      </text>
      <text x={xNow} y={24} textAnchor="middle" className="text-[12px] font-black" style={{ fill: 'hsl(var(--gold))' }}>
        الآن (Now)
      </text>
      <text x={xFuture} y={156} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
        المستقبل (Future)
      </text>

      {/* Tense-specific visual markers */}
      {meta.id === 'present-simple' && (
        <g>
          {[130, 205, 280, 360, 435, 510].map((cx) => (
            <circle key={cx} cx={cx} cy={Y} r={7.5} className="fill-primary stroke-card" strokeWidth={2.5} />
          ))}
          <text x={xNow} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            عادة متكرّرة أو حقيقة ثابتة
          </text>
        </g>
      )}

      {meta.id === 'present-continuous' && (
        <g>
          <rect x={xNow - 62} y={Y - 16} width={124} height={32} rx={16} style={{ fill: 'hsl(var(--primary) / 0.16)' }} />
          <path d={wavePath(xNow - 52, xNow + 52, Y, 9, 4)} fill="none" className="stroke-primary" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={xNow} cy={Y} r={6} className="fill-primary stroke-card" strokeWidth={2} />
          <text x={xNow} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            مستمر الآن لحظة الكلام
          </text>
        </g>
      )}

      {meta.id === 'present-perfect' && (
        <g>
          <rect x={xPast + 15} y={Y - 14} width={xNow - xPast - 15} height={28} rx={14} style={{ fill: 'hsl(var(--chart-2) / 0.18)' }} />
          <line x1={xPast + 22} y1={Y} x2={xNow - 10} y2={Y} strokeWidth={4} style={{ stroke: 'hsl(var(--chart-2))' }} strokeLinecap="round" />
          <circle cx={xPast + 22} cy={Y} r={7} style={{ fill: 'hsl(var(--chart-2))' }} className="stroke-card" strokeWidth={2} />
          <polygon points={`${xNow - 2},${Y} ${xNow - 15},${Y - 7} ${xNow - 15},${Y + 7}`} style={{ fill: 'hsl(var(--chart-2))' }} />
          <text x={(xPast + xNow) / 2 + 8} y={62} textAnchor="middle" className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-2))' }}>
            بدأ في الماضي وأثره متصل بالحاضر
          </text>
        </g>
      )}

      {meta.id === 'present-perfect-continuous' && (
        <g>
          <rect x={xPast} y={Y - 16} width={xNow - xPast} height={32} rx={16} style={{ fill: 'hsl(var(--primary) / 0.16)' }} />
          <path d={wavePath(xPast + 10, xNow - 6, Y, 9, 6)} fill="none" className="stroke-primary" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={xPast + 10} cy={Y} r={6} className="fill-primary stroke-card" strokeWidth={2} />
          <circle cx={xNow} cy={Y} r={6} className="fill-primary stroke-card" strokeWidth={2} />
          <text x={(xPast + xNow) / 2} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            استمرّ من الماضي حتى الآن
          </text>
        </g>
      )}

      {meta.id === 'past-simple' && (
        <g>
          <circle cx={xPast + 10} cy={Y} r={11} className="fill-primary stroke-card" strokeWidth={3} />
          <text x={xPast + 10} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            حدث مكتمل في الماضي
          </text>
        </g>
      )}

      {meta.id === 'past-continuous' && (
        <g>
          <rect x={95} y={Y - 16} width={150} height={32} rx={16} style={{ fill: 'hsl(var(--primary) / 0.16)' }} />
          <path d={wavePath(106, 234, Y, 9, 5)} fill="none" className="stroke-primary" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={195} cy={Y} r={5.5} style={{ fill: 'hsl(var(--chart-5))' }} className="stroke-card" strokeWidth={2} />
          <text x={170} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            كان مستمراً في الماضي
          </text>
        </g>
      )}

      {meta.id === 'past-perfect' && (
        <g>
          <line x1={110} y1={Y} x2={235} y2={Y} strokeWidth={3} strokeDasharray="5 4" style={{ stroke: 'hsl(var(--chart-2))' }} />
          <circle cx={110} cy={Y} r={10} className="fill-primary stroke-card" strokeWidth={3} />
          <circle cx={235} cy={Y} r={7} className="fill-muted-foreground stroke-card" strokeWidth={2} />
          <text x={110} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            الحدث الأقدم (1)
          </text>
          <text x={235} y={62} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
            حدث لاحق (2)
          </text>
        </g>
      )}

      {meta.id === 'past-perfect-continuous' && (
        <g>
          <rect x={85} y={Y - 16} width={160} height={32} rx={16} style={{ fill: 'hsl(var(--primary) / 0.16)' }} />
          <path d={wavePath(94, 236, Y, 9, 5)} fill="none" className="stroke-primary" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={245} cy={Y} r={7.5} style={{ fill: 'hsl(var(--chart-5))' }} className="stroke-card" strokeWidth={2} />
          <text x={165} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            استمرّ قبل نقطة أخرى في الماضي
          </text>
        </g>
      )}

      {meta.id === 'future-simple' && (
        <g>
          <circle cx={xFuture} cy={Y} r={11} className="fill-primary stroke-card" strokeWidth={3} />
          <text x={xFuture} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            حدث سيقع في المستقبل
          </text>
        </g>
      )}

      {meta.id === 'future-continuous' && (
        <g>
          <rect x={410} y={Y - 16} width={150} height={32} rx={16} style={{ fill: 'hsl(var(--primary) / 0.16)' }} />
          <path d={wavePath(420, 550, Y, 9, 5)} fill="none" className="stroke-primary" strokeWidth={3.5} strokeLinecap="round" />
          <text x={485} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            سيكون مستمراً في وقت مستقبلي
          </text>
        </g>
      )}

      {meta.id === 'future-perfect' && (
        <g>
          <rect x={365} y={Y - 14} width={155} height={28} rx={14} style={{ fill: 'hsl(var(--chart-2) / 0.18)' }} />
          <line x1={375} y1={Y} x2={514} y2={Y} strokeWidth={4} style={{ stroke: 'hsl(var(--chart-2))' }} strokeLinecap="round" />
          <line x1={524} y1={52} x2={524} y2={132} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-5))' }} />
          <circle cx={524} cy={Y} r={6} style={{ fill: 'hsl(var(--chart-5))' }} />
          <text x={446} y={62} textAnchor="middle" className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-2))' }}>
            سيكون قد اكتمل قبل الموعد
          </text>
        </g>
      )}

      {meta.id === 'future-perfect-continuous' && (
        <g>
          <rect x={360} y={Y - 16} width={164} height={32} rx={16} style={{ fill: 'hsl(var(--primary) / 0.16)' }} />
          <path d={wavePath(370, 514, Y, 9, 5)} fill="none" className="stroke-primary" strokeWidth={3.5} strokeLinecap="round" />
          <line x1={524} y1={52} x2={524} y2={132} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-5))' }} />
          <circle cx={524} cy={Y} r={6} style={{ fill: 'hsl(var(--chart-5))' }} />
          <text x={442} y={62} textAnchor="middle" className="fill-primary text-[12px] font-bold">
            سيكون مستمراً حتى موعد مستقبلي
          </text>
        </g>
      )}
    </svg>
  );
};

const TensesLab: React.FC = () => {
  const practice = useToolPractice();
  const [mode, setMode] = useState<LabMode>('explore');
  const [verbBase, setVerbBase] = useState<string>('write');
  const [subject, setSubject] = useState<Subject>('he');
  const [tense, setTense] = useState<TenseId>('present-simple');
  const [form, setForm] = useState<SentenceForm>('affirmative');

  const [quiz, setQuiz] = useState<TenseQuizQuestion[]>(() => buildTenseQuiz(5));
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const verbSelectId = useId();
  const audioAvailable = useMemo(() => canSpeak(), []);

  const currentVerb = useMemo(() => VERBS.find((v) => v.base === verbBase) ?? VERBS[0], [verbBase]);
  const currentMeta = useMemo(() => TENSES.find((t) => t.id === tense) ?? TENSES[0], [tense]);
  const conjugated = useMemo(
    () => conjugate(currentVerb, subject, tense, form),
    [currentVerb, subject, tense, form],
  );

  const allTwelve = useMemo(
    () =>
      TENSES.map((meta) => ({
        meta,
        res: conjugate(currentVerb, subject, meta.id, form),
      })),
    [currentVerb, subject, form],
  );

  const groupedTenses = useMemo(() => {
    const groups: { key: 'present' | 'past' | 'future'; items: TenseMeta[] }[] = [
      { key: 'present', items: TENSES.filter((t) => t.timeGroup === 'present') },
      { key: 'past', items: TENSES.filter((t) => t.timeGroup === 'past') },
      { key: 'future', items: TENSES.filter((t) => t.timeGroup === 'future') },
    ];
    return groups;
  }, []);

  // Quiz state helpers
  const activeQ = quiz[qIdx];
  const chosenOption = activeQ ? answers[activeQ.id] : undefined;
  const answeredCount = Object.keys(answers).length;
  const score = quiz.reduce((acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
  const quizFinished = answeredCount === quiz.length && quiz.length > 0;

  const restartQuiz = () => {
    setQuiz(buildTenseQuiz(5));
    setQIdx(0);
    setAnswers({});
  };

  if (mode === 'quiz') {
    return (
      <div className="space-y-4">
        <LabPanel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LabChoice label="وضع المختبر" value={mode} onChange={setMode} options={MODE_OPTIONS} />
            <Button type="button" variant="outline" size="sm" onClick={restartQuiz} className="gap-1.5">
              <RotateCcw className="h-4 w-4" />
              أسئلة جديدة
            </Button>
          </div>
        </LabPanel>

        <LabPanel title={`اختبار الأزمنة — السؤال ${qIdx + 1} من ${quiz.length}`}>
          {activeQ && (
            <div className="space-y-4">
              {/* Progress pills */}
              <div className="flex flex-wrap gap-1.5" aria-label="تقدّم الأسئلة">
                {quiz.map((q, idx) => {
                  const ans = answers[q.id];
                  const isAnswered = ans !== undefined;
                  const isRight = ans === q.correctIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setQIdx(idx)}
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full border text-xs font-black transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        idx === qIdx && 'ring-2 ring-primary ring-offset-2 ring-offset-card',
                        !isAnswered && 'border-border bg-muted text-muted-foreground',
                        isAnswered && isRight && 'border-success bg-success/15 text-success',
                        isAnswered && !isRight && 'border-destructive bg-destructive/15 text-destructive',
                      )}
                      aria-label={`السؤال ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <p className="text-sm font-bold text-foreground">{activeQ.promptAr}</p>
              <div
                dir="ltr"
                lang="en"
                className="rounded-2xl border border-border bg-background px-4 py-4 text-center font-mono text-lg font-black text-foreground sm:text-xl"
              >
                {activeQ.sentenceEn}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="خيارات الإجابة">
                {activeQ.options.map((opt, idx) => {
                  const locked = chosenOption !== undefined;
                  const isPicked = chosenOption === idx;
                  const isCorrect = idx === activeQ.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={locked}
                      dir="ltr"
                      lang="en"
                      onClick={() => {
                        setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }));
                        practice.attempt(activeQ.id, isCorrect);
                      }}
                      className={cn(
                        'rounded-2xl border px-4 py-3 text-left font-mono text-sm font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        !locked && 'border-border bg-card text-foreground hover:border-primary hover:bg-accent/40',
                        locked && isCorrect && 'border-success bg-success/15 text-success',
                        locked && isPicked && !isCorrect && 'border-destructive bg-destructive/15 text-destructive',
                        locked && !isPicked && !isCorrect && 'border-border bg-muted/40 text-muted-foreground opacity-70',
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div aria-live="polite" className="min-h-[3rem]">
                {chosenOption !== undefined && (
                  <div
                    className={cn(
                      'rounded-2xl border p-3.5 text-sm leading-relaxed',
                      chosenOption === activeQ.correctIndex
                        ? 'border-success/40 bg-success/10 text-foreground'
                        : 'border-destructive/40 bg-destructive/10 text-foreground',
                    )}
                  >
                    <div className="flex items-center gap-2 font-black">
                      {chosenOption === activeQ.correctIndex ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                          <span className="text-success">إجابة صحيحة!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                          <span className="text-destructive">
                            الإجابة الصحيحة:{' '}
                            <span dir="ltr" lang="en" className="font-mono">
                              {activeQ.options[activeQ.correctIndex]}
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{activeQ.explanationAr}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={qIdx === 0}
                  onClick={() => setQIdx((i) => Math.max(0, i - 1))}
                >
                  السابق
                </Button>
                {qIdx < quiz.length - 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={chosenOption === undefined}
                    onClick={() => setQIdx((i) => Math.min(quiz.length - 1, i + 1))}
                  >
                    السؤال التالي
                  </Button>
                ) : (
                  <Button type="button" size="sm" onClick={restartQuiz} className="gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    اختبار جديد
                  </Button>
                )}
              </div>
            </div>
          )}
        </LabPanel>

        {quizFinished && (
          <LabReadouts
            items={[
              { label: 'نتيجتك', value: `${score} / ${quiz.length}`, tone: score >= 4 ? 'success' : 'warning' },
              { label: 'النسبة المئوية', value: `${Math.round((score / quiz.length) * 100)}%`, tone: 'primary' },
              { label: 'الإجابات الصحيحة', value: String(score), tone: 'success' },
              { label: 'تحتاج مراجعة', value: String(quiz.length - score), tone: 'destructive' },
            ]}
          />
        )}
      </div>
    );
  }

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="الوضع">
            <LabChoice label="وضع المختبر" value={mode} onChange={setMode} options={MODE_OPTIONS} />
          </LabPanel>

          <LabPanel title="اختيار الفعل (Verb)">
            <div className="space-y-3">
              <div>
                <label htmlFor={verbSelectId} className="mb-1.5 block text-xs font-bold text-muted-foreground">
                  اختر من {VERBS.length} فعلاً (شاذة ومنتظمة)
                </label>
                <select
                  id={verbSelectId}
                  value={verbBase}
                  onChange={(e) => setVerbBase(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {VERBS.map((v) => (
                    <option key={v.base} value={v.base}>
                      {v.base} — {v.ar} {v.irregular ? '(شاذ)' : '(منتظم)'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FEATURED_VERBS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    dir="ltr"
                    lang="en"
                    onClick={() => setVerbBase(b)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 font-mono text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      verbBase === b
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          </LabPanel>

          <LabPanel title="الفاعل والصيغة">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">الفاعل (Subject)</div>
                <LabChoice
                  label="اختر الفاعل"
                  value={subject}
                  onChange={setSubject}
                  options={SUBJECTS.map((s) => ({ id: s.id, label: `${s.label} (${s.ar.split(' ')[0]})` }))}
                />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">صيغة الجملة</div>
                <LabChoice label="اختر صيغة الجملة" value={form} onChange={setForm} options={FORM_OPTIONS} />
              </div>
            </div>
          </LabPanel>

          <LabPanel title="الأزمنة الاثنا عشر">
            <div className="space-y-3">
              {groupedTenses.map((group) => (
                <div key={group.key} className="space-y-1.5">
                  <div className="text-xs font-black text-muted-foreground">{GROUP_LABELS[group.key]}</div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={tense === item.id}
                        onClick={() => setTense(item.id)}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          tense === item.id
                            ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                            : 'border-border bg-background text-foreground hover:border-primary/50',
                        )}
                      >
                        <span>{item.ar}</span>
                        <span
                          dir="ltr"
                          lang="en"
                          className={cn(
                            'font-mono text-[11px]',
                            tense === item.id ? 'text-primary-foreground/85' : 'text-muted-foreground',
                          )}
                        >
                          {item.en}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {/* Header with tense name and audio */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-base font-black text-foreground">{currentMeta.ar}</div>
              <div dir="ltr" lang="en" className="font-mono text-xs font-bold text-muted-foreground">
                {currentMeta.en}
              </div>
            </div>
            {audioAvailable ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => speak(conjugated.sentence, 0.95)}
                className="gap-1.5"
              >
                <Volume2 className="h-4 w-4" />
                استمع للجملة
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">النطق الصوتي غير متاح في هذا المتصفح</span>
            )}
          </div>

          {/* Highlighted sentence card */}
          <div className="rounded-3xl border border-border bg-card p-5 text-center shadow-sm">
            <div
              dir="ltr"
              lang="en"
              className="flex flex-wrap items-center justify-center gap-1.5 font-mono text-xl font-black sm:text-2xl"
            >
              {conjugated.parts.map((part, idx) => {
                if (part.role === 'punctuation') {
                  return (
                    <span key={`${idx}-${part.text}`} className="-ms-1 text-foreground">
                      {part.text}
                    </span>
                  );
                }
                const styleMap: Record<typeof part.role, string> = {
                  subject: 'rounded-xl bg-muted px-2.5 py-1 text-foreground',
                  auxiliary: 'rounded-xl border border-gold/50 bg-accent px-2.5 py-1 text-accent-foreground',
                  negation: 'rounded-xl border border-destructive/40 bg-destructive/15 px-2.5 py-1 text-destructive',
                  main: 'rounded-xl border border-primary/40 bg-primary/15 px-2.5 py-1 text-primary',
                };
                return (
                  <span key={`${idx}-${part.text}`} className={styleMap[part.role]}>
                    {part.text}
                  </span>
                );
              })}
            </div>

            {/* Colour legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/50" aria-hidden />
                الفاعل (Subject)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold" aria-hidden />
                الفعل المساعد (Auxiliary)
              </span>
              {form === 'negative' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-destructive" aria-hidden />
                  أداة النفي (not)
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
                الفعل الرئيسي (Main Verb)
              </span>
            </div>
          </div>

          {/* SVG Timeline */}
          <div className="rounded-2xl border border-border bg-card p-3">
            <TenseTimelineSvg meta={currentMeta} />
          </div>

          {/* Usage rule & Signal words */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="text-xs font-black text-foreground">متى نستخدم هذا الزمن؟</div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{currentMeta.usageAr}</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="text-xs font-black text-foreground">الدلائل الزمنية (Signal Words)</div>
              <div className="mt-2 flex flex-wrap gap-1.5" dir="ltr" lang="en">
                {currentMeta.signals.map((sig) => (
                  <span
                    key={sig}
                    className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-xs font-bold text-foreground"
                  >
                    {sig}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* All 12 tenses table for the chosen verb */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-black text-foreground">
                جدول الأزمنة الاثني عشر للفعل{' '}
                <code dir="ltr" lang="en" className="rounded bg-accent px-1.5 py-0.5 font-mono text-accent-foreground">
                  {currentVerb.base}
                </code>{' '}
                ({currentVerb.ar})
              </h4>
              <span className="text-[11px] text-muted-foreground">اضغط على أي زمن لعرضه على الخط الزمني</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-right text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pe-2 font-black">الزمن</th>
                    <th className="py-2 px-2 font-black">الجملة</th>
                    {audioAvailable && <th className="py-2 ps-2 text-center font-black">نطق</th>}
                  </tr>
                </thead>
                <tbody>
                  {allTwelve.map(({ meta, res }) => {
                    const active = meta.id === tense;
                    return (
                      <tr
                        key={meta.id}
                        className={cn(
                          'border-b border-border/60 transition motion-reduce:transition-none',
                          active ? 'bg-primary/10' : 'hover:bg-muted/50',
                        )}
                      >
                        <td className="py-2 pe-2">
                          <button
                            type="button"
                            onClick={() => setTense(meta.id)}
                            className="text-right focus-visible:outline-none focus-visible:underline"
                          >
                            <div className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>{meta.ar}</div>
                            <div dir="ltr" lang="en" className="font-mono text-[10px] text-muted-foreground">
                              {meta.en}
                            </div>
                          </button>
                        </td>
                        <td dir="ltr" lang="en" className="py-2 px-2 text-left font-mono text-xs font-bold text-foreground">
                          {res.sentence}
                        </td>
                        {audioAvailable && (
                          <td className="py-2 ps-2 text-center">
                            <button
                              type="button"
                              onClick={() => speak(res.sentence, 0.95)}
                              aria-label={`استمع إلى ${res.sentence}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'التصريف الأول (V1)', value: currentVerb.base, tone: 'primary' },
              { label: 'الماضي (V2)', value: currentVerb.past, tone: 'gold' },
              { label: 'التصريف الثالث (V3)', value: currentVerb.pp, tone: 'success' },
              { label: 'صيغة V-ing', value: currentVerb.ing, tone: 'warning' },
            ]}
          />
          <LabLaw
            title={`قاعدة ${currentMeta.ar} (${currentMeta.en})`}
            formulas={[
              `+: ${currentMeta.formulas.affirmative}`,
              `−: ${currentMeta.formulas.negative}`,
              `?: ${currentMeta.formulas.question}`,
            ]}
            note="تذكّر: في النفي والسؤال بالمضارع البسيط (do/does) والماضي البسيط (did) يعود الفعل الرئيسي دائماً إلى صورته المجرّدة (V1)."
          />
        </>
      }
    />
  );
};

export default TensesLab;
