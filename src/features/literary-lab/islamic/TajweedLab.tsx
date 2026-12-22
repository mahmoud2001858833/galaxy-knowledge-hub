import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  ARABIC_LETTERS,
  MADD_TYPES,
  MEEM_RULES,
  NOON_RULES,
  QALQALAH_INFO,
  QALQALAH_LETTERS,
  buildTajweedQuiz,
  isQalqalah,
  meemRule,
  noonRule,
  type MaddCategory,
  type TajweedQuizQuestion,
} from './tajweed';

/** أحكام التجويد: النون الساكنة والتنوين، الميم الساكنة، القلقلة، المدود، واختبار الحروف. */

type ViewMode = 'letters' | 'madd' | 'quiz';
type SakinahKind = 'noon' | 'meem';
type MaddFilter = 'all' | MaddCategory;

const RULE_COLOR_TOKEN: Record<string, string> = {
  'izhar-halqi': '--chart-1',
  'idgham-ghunnah': '--chart-2',
  'idgham-no-ghunnah': '--chart-3',
  iqlab: '--chart-4',
  ikhfa: '--chart-5',
  'ikhfa-shafawi': '--chart-4',
  'idgham-shafawi': '--chart-2',
  'izhar-shafawi': '--chart-1',
};

function ruleToken(ruleId: string): string {
  return RULE_COLOR_TOKEN[ruleId] ?? '--primary';
}

const TajweedLab: React.FC = () => {
  const practice = useToolPractice();
  const [mode, setMode] = useState<ViewMode>('letters');
  const [sakinah, setSakinah] = useState<SakinahKind>('noon');
  const [selectedLetter, setSelectedLetter] = useState<string>('ع');
  const [ruleFilter, setRuleFilter] = useState<string>('all');
  const [maddFilter, setMaddFilter] = useState<MaddFilter>('all');

  // Quiz state (shuffled only in initialiser / handler, never during render)
  const [quiz, setQuiz] = useState<TajweedQuizQuestion[]>(() => buildTajweedQuiz(10));
  const [qIndex, setQIndex] = useState<number>(0);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [score, setScore] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);

  const activeRules = sakinah === 'noon' ? NOON_RULES : MEEM_RULES;
  const activeNoon = useMemo(() => noonRule(selectedLetter), [selectedLetter]);
  const activeMeem = useMemo(() => meemRule(selectedLetter), [selectedLetter]);
  const activeRule = sakinah === 'noon' ? activeNoon : activeMeem;
  const letterIsQalqalah = useMemo(() => isQalqalah(selectedLetter), [selectedLetter]);

  const filteredMadd = useMemo(
    () => (maddFilter === 'all' ? MADD_TYPES : MADD_TYPES.filter((m) => m.category === maddFilter)),
    [maddFilter],
  );

  const handleSakinahChange = (next: SakinahKind) => {
    setSakinah(next);
    setRuleFilter('all');
  };

  const restartQuiz = () => {
    setQuiz(buildTajweedQuiz(10));
    setQIndex(0);
    setPickedOption(null);
    setScore(0);
    setFinished(false);
  };

  const handleAnswer = (optId: string) => {
    if (pickedOption !== null || finished) return;
    setPickedOption(optId);
    practice.attempt(quiz[qIndex].id, optId === quiz[qIndex].correctId);
    if (optId === quiz[qIndex].correctId) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (qIndex + 1 >= quiz.length) {
      setFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setPickedOption(null);
    }
  };

  const currentQuestion = quiz[qIndex];

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="القسم التفاعلي">
            <LabChoice
              label="اختر قسم التجويد"
              value={mode}
              onChange={setMode}
              options={[
                { id: 'letters', label: 'أحكام الحروف والقلقلة' },
                { id: 'madd', label: 'جدول المدود' },
                { id: 'quiz', label: 'اختبار الحروف' },
              ]}
            />
          </LabPanel>

          {mode === 'letters' && (
            <>
              <LabPanel title="الحكم المعروض على الشبكة">
                <div className="space-y-3">
                  <LabChoice
                    label="اختر النون الساكنة أو الميم الساكنة"
                    value={sakinah}
                    onChange={handleSakinahChange}
                    options={[
                      { id: 'noon', label: 'النون الساكنة والتنوين' },
                      { id: 'meem', label: 'الميم الساكنة' },
                    ]}
                  />

                  <div className="space-y-1.5 pt-1">
                    <div className="text-xs font-bold text-muted-foreground">تصفية وتمييز حسب الحكم</div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRuleFilter('all')}
                        aria-pressed={ruleFilter === 'all'}
                        className={
                          ruleFilter === 'all'
                            ? 'rounded-full border border-transparent bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground'
                            : 'rounded-full border border-border bg-background px-2.5 py-1 text-xs font-bold text-muted-foreground hover:text-foreground'
                        }
                      >
                        الكل (28)
                      </button>
                      {activeRules.map((r) => {
                        const tok = ruleToken(r.id);
                        const active = ruleFilter === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setRuleFilter(active ? 'all' : r.id)}
                            aria-pressed={active}
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            style={{
                              borderColor: active ? `hsl(var(${tok}))` : 'hsl(var(--border))',
                              backgroundColor: active ? `hsl(var(${tok}) / 0.18)` : 'hsl(var(--background))',
                              color: active ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                            }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: `hsl(var(${tok}))` }}
                              aria-hidden
                            />
                            {r.name} ({r.letters.length})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="حروف القلقلة (قطب جد)">
                <p className="text-xs leading-relaxed text-muted-foreground">{QALQALAH_INFO.definition}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {QALQALAH_LETTERS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setSelectedLetter(l)}
                      aria-pressed={selectedLetter === l}
                      className={
                        selectedLetter === l
                          ? 'flex h-10 w-10 items-center justify-center rounded-xl border-2 border-gold bg-accent font-black text-accent-foreground shadow-sm'
                          : 'flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background font-black text-foreground hover:border-gold'
                      }
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                  {QALQALAH_INFO.levels.map((lv) => (
                    <li key={lv.name} className="leading-relaxed">
                      <strong className="font-bold text-foreground">{lv.name}: </strong>
                      {lv.detail}
                    </li>
                  ))}
                </ul>
              </LabPanel>
            </>
          )}

          {mode === 'madd' && (
            <LabPanel title="تصنيف المدود">
              <div className="space-y-3">
                <LabChoice
                  label="تصفية أنواع المدود"
                  value={maddFilter}
                  onChange={setMaddFilter}
                  options={[
                    { id: 'all', label: 'الكل (10)' },
                    { id: 'original', label: 'أصلي وملحقاته' },
                    { id: 'hamza', label: 'بسبب الهمز' },
                    { id: 'sukoon', label: 'بسبب السكون' },
                  ]}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  حروف المد ثلاثة: الألف الساكنة المفتوح ما قبلها، والواو الساكنة المضموم ما قبلها، والياء الساكنة المكسور ما قبلها. المقادير المذكورة وفق رواية حفص عن عاصم من طريق الشاطبية.
                </p>
              </div>
            </LabPanel>
          )}

          {mode === 'quiz' && (
            <LabPanel title="تقدّم الاختبار">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-muted-foreground">السؤال</span>
                  <span className="font-mono font-black text-foreground" dir="ltr">
                    {Math.min(qIndex + 1, quiz.length)} / {quiz.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-muted-foreground">الإجابات الصحيحة</span>
                  <span className="font-mono font-black text-success" dir="ltr">
                    {score}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
                    style={{ width: `${((finished ? quiz.length : qIndex) / quiz.length) * 100}%` }}
                  />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={restartQuiz} className="w-full gap-2">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  جولة أسئلة جديدة
                </Button>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  يختبر هذا القسم معرفتك بالحروف وأحكام النون والميم والقلقلة ومقادير المدود دون الاقتصار على حفظ الأمثلة.
                </p>
              </div>
            </LabPanel>
          )}
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {mode === 'letters' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-black text-foreground">
                  اختر حرفاً لمعرفة حكم {sakinah === 'noon' ? 'النون الساكنة والتنوين' : 'الميم الساكنة'} عنده
                </h4>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-gold" aria-hidden />
                  النقطة الذهبية = حرف قلقلة
                </span>
              </div>

              {/* 28 Arabic letters grid */}
              <div
                className="grid grid-cols-4 gap-2 sm:grid-cols-7"
                role="group"
                aria-label="شبكة الحروف الهجائية ملوّنة حسب حكم التجويد"
              >
                {ARABIC_LETTERS.map((letter) => {
                  const rule = sakinah === 'noon' ? noonRule(letter) : meemRule(letter);
                  const tok = rule ? ruleToken(rule.id) : '--primary';
                  const dimmed = ruleFilter !== 'all' && rule?.id !== ruleFilter;
                  const selected = selectedLetter === letter;
                  const qalqalah = isQalqalah(letter);

                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setSelectedLetter(letter)}
                      aria-pressed={selected}
                      aria-label={`حرف ${letter}، الحكم: ${rule?.name ?? ''}${qalqalah ? '، من حروف القلقلة' : ''}`}
                      className="relative flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-2.5 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{
                        borderColor: selected ? `hsl(var(${tok}))` : `hsl(var(${tok}) / 0.45)`,
                        backgroundColor: selected ? `hsl(var(${tok}) / 0.22)` : `hsl(var(${tok}) / 0.08)`,
                        opacity: dimmed ? 0.3 : 1,
                      }}
                    >
                      {qalqalah && (
                        <span
                          className="absolute start-1.5 top-1.5 h-2 w-2 rounded-full bg-gold"
                          title="من حروف القلقلة"
                          aria-hidden
                        />
                      )}
                      <span className="text-xl font-black text-foreground">{letter}</span>
                      <span className="mt-0.5 max-w-full truncate text-[10px] font-bold text-muted-foreground">
                        {rule?.name.replace('الإدغام الشفوي (إدغام مثلين صغير)', 'إدغام شفوي')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected letter detailed card */}
              {activeRule && activeNoon && activeMeem && (
                <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl text-3xl font-black text-foreground shadow-sm"
                        style={{
                          backgroundColor: `hsl(var(${ruleToken(activeRule.id)}) / 0.18)`,
                          border: `2px solid hsl(var(${ruleToken(activeRule.id)}))`,
                        }}
                      >
                        {selectedLetter}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-muted-foreground">
                          {sakinah === 'noon' ? `نْ / تنوين + (${selectedLetter})` : `مْ + (${selectedLetter})`}
                        </div>
                        <div className="text-lg font-black text-foreground">{activeRule.name}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {letterIsQalqalah && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
                          <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden />
                          من حروف القلقلة (قطب جد)
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-foreground">{activeRule.how}</p>

                  {activeRule.mnemonic && (
                    <div className="mt-3 rounded-2xl bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground">
                      <strong className="font-bold text-foreground">ضابط الحروف: </strong>
                      {activeRule.mnemonic}
                    </div>
                  )}

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-border bg-background p-3">
                      <div className="text-[11px] font-bold text-muted-foreground">مع النون الساكنة والتنوين</div>
                      <div className="mt-0.5 text-sm font-black text-primary">{activeNoon.name}</div>
                    </div>
                    <div className="rounded-2xl border border-border bg-background p-3">
                      <div className="text-[11px] font-bold text-muted-foreground">مع الميم الساكنة</div>
                      <div className="mt-0.5 text-sm font-black text-success">{activeMeem.name}</div>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="mb-1.5 text-[11px] font-bold text-muted-foreground">
                      جميع حروف «{activeRule.name}» ({activeRule.letters.length}):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeRule.letters.map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setSelectedLetter(l)}
                          className={
                            l === selectedLetter
                              ? 'rounded-lg bg-primary px-2.5 py-1 text-xs font-black text-primary-foreground'
                              : 'rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground hover:border-primary'
                          }
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {mode === 'madd' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-black text-foreground">جدول أنواع المدود ومقاديرها</h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  مقياس طول المد بالحركات (من 2 إلى 6 حركات) وفق رواية حفص عن عاصم من طريق الشاطبية.
                </p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full min-w-[540px] border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/60 text-muted-foreground">
                      <th className="px-3 py-2.5 font-black">نوع المد</th>
                      <th className="px-3 py-2.5 font-black">الحكم</th>
                      <th className="px-3 py-2.5 font-black">المقدار</th>
                      <th className="px-3 py-2.5 font-black">المقياس (6 حركات)</th>
                      <th className="px-3 py-2.5 font-black">السبب والضابط</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMadd.map((m) => {
                      const barToken =
                        m.category === 'original'
                          ? '--chart-2'
                          : m.category === 'hamza'
                            ? '--chart-1'
                            : '--chart-3';
                      return (
                        <tr key={m.id} className="border-b border-border/60 last:border-b-0">
                          <td className="px-3 py-2.5 font-black text-foreground">{m.name}</td>
                          <td className="px-3 py-2.5">
                            <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-bold text-foreground">
                              {m.ruling}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-bold text-primary">{m.lengthText}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1" aria-label={`من ${m.minCounts} إلى ${m.maxCounts} حركات`}>
                              {[1, 2, 3, 4, 5, 6].map((step) => {
                                const solid = step <= m.minCounts;
                                const optional = step > m.minCounts && step <= m.maxCounts;
                                return (
                                  <span
                                    key={step}
                                    className="h-2.5 w-3.5 rounded-sm"
                                    style={{
                                      backgroundColor: solid
                                        ? `hsl(var(${barToken}))`
                                        : optional
                                          ? `hsl(var(${barToken}) / 0.35)`
                                          : 'hsl(var(--muted))',
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 leading-relaxed text-muted-foreground">{m.cause}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {mode === 'quiz' && (
            <div className="space-y-5">
              {finished ? (
                <div className="rounded-3xl border border-border bg-card p-6 text-center">
                  <div className="text-xs font-bold text-muted-foreground">نتيجة اختبار التجويد</div>
                  <div className="mt-2 font-mono text-4xl font-black text-primary" dir="ltr">
                    {score} / {quiz.length}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {score >= 9
                      ? 'أداء ممتاز! إتقان رائع لأحكام الحروف والمدود.'
                      : score >= 6
                        ? 'أداء جيد، راجع الحروف التي أخطأت فيها وجرّب جولة جديدة.'
                        : 'بداية طيبة؛ راجع شبكة الحروف الملونة وجدول المدود ثم أعد الاختبار.'}
                  </p>
                  <Button type="button" onClick={restartQuiz} className="mt-4 gap-2">
                    <RotateCcw className="h-4 w-4" aria-hidden />
                    ابدأ جولة جديدة
                  </Button>
                </div>
              ) : currentQuestion ? (
                <div className="space-y-4">
                  <div className="rounded-3xl border border-border bg-card p-5">
                    <div className="text-xs font-bold text-muted-foreground">
                      سؤال {qIndex + 1} من {quiz.length}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4">
                      {currentQuestion.letter && (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-primary/40 bg-primary/10 text-3xl font-black text-primary">
                          {currentQuestion.letter}
                        </div>
                      )}
                      <h4 className="text-base font-black leading-relaxed text-foreground">
                        {currentQuestion.prompt}
                      </h4>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {currentQuestion.options.map((opt) => {
                        const isPicked = pickedOption === opt.id;
                        const isCorrect = opt.id === currentQuestion.correctId;
                        const revealed = pickedOption !== null;

                        let styleClass =
                          'border-border bg-background text-foreground hover:border-primary';
                        if (revealed && isCorrect) {
                          styleClass = 'border-success bg-success/10 text-foreground';
                        } else if (revealed && isPicked && !isCorrect) {
                          styleClass = 'border-destructive bg-destructive/10 text-foreground';
                        }

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={revealed}
                            onClick={() => handleAnswer(opt.id)}
                            className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-right text-sm font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${styleClass}`}
                          >
                            <span>{opt.label}</span>
                            {revealed && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />
                            )}
                            {revealed && isPicked && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div aria-live="polite">
                    {pickedOption !== null && (
                      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-accent/40 p-4 sm:flex-row sm:items-center">
                        <div className="space-y-1 text-xs leading-relaxed">
                          <div
                            className={
                              pickedOption === currentQuestion.correctId
                                ? 'font-black text-success'
                                : 'font-black text-destructive'
                            }
                          >
                            {pickedOption === currentQuestion.correctId ? 'إجابة صحيحة!' : 'إجابة غير صحيحة'}
                          </div>
                          <p className="text-foreground">{currentQuestion.explanation}</p>
                        </div>
                        <Button type="button" onClick={nextQuestion} className="shrink-0">
                          {qIndex + 1 >= quiz.length ? 'عرض النتيجة' : 'السؤال التالي'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الحروف الهجائية', value: '28' },
              { label: 'أحكام النون الساكنة', value: '5', tone: 'gold' },
              { label: 'أحكام الميم الساكنة', value: '3', tone: 'success' },
              { label: 'حروف القلقلة', value: '5', tone: 'warning' },
            ]}
          />
          <LabLaw
            title="خلاصة أحكام النون والميم الساكنتين والقلقلة"
            formulas={[
              'النون الساكنة: إظهار (ء ه ع ح غ خ) · إدغام بغنة (ينمو) · بغير غنة (ل ر) · إقلاب (ب) · إخفاء (15 حرفاً)',
              'الميم الساكنة: إخفاء شفوي (ب) · إدغام شفوي (م) · إظهار شفوي (26 حرفاً)',
              'القلقلة: ق ط ب ج د (قطب جد)',
            ]}
            note="الألف المدّية ساكنة مفتوح ما قبلها دائماً، فلا تقع بعد نون ساكنة أو ميم ساكنة؛ ولذلك تتوزع الأحكام على 28 حرفاً بالهمزة."
          />
        </>
      }
    />
  );
};

export default TajweedLab;
