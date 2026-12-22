import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Quote,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { canSpeak, speak } from './speak';
import {
  CHANGE_KIND_META,
  REPORTED_ITEMS,
  REPORTED_QUIZ,
  SPEECH_CATEGORIES,
  TENSE_BACKSHIFT_TABLE,
  TIME_PLACE_TABLE,
  countChangesByKind,
  filterReportedItems,
  getCategoryMeta,
  type ChangeKind,
  type ReportedQuizItem,
  type SpeechCategory,
} from './reportedSpeech';

type Mode = 'explore' | 'tables' | 'quiz';
type CategoryFilter = SpeechCategory | 'all';

function shuffleQuiz(items: readonly ReportedQuizItem[]): ReportedQuizItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ReportedSpeechLab: React.FC = () => {
  const practice = useToolPractice();
  const [mode, setMode] = useState<Mode>('explore');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(REPORTED_ITEMS[0].id);
  const [revealReported, setRevealReported] = useState<boolean>(true);

  // Quiz state
  const [quizItems, setQuizItems] = useState<ReportedQuizItem[]>(() => [...REPORTED_QUIZ]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const speechAvailable = useMemo(() => canSpeak(), []);
  const filteredItems = useMemo(() => filterReportedItems(categoryFilter), [categoryFilter]);

  const currentItem = useMemo(
    () => filteredItems.find((item) => item.id === selectedId) ?? filteredItems[0] ?? REPORTED_ITEMS[0],
    [filteredItems, selectedId],
  );
  const currentIdx = Math.max(0, filteredItems.findIndex((i) => i.id === currentItem.id));
  const categoryMeta = useMemo(() => getCategoryMeta(currentItem.category), [currentItem.category]);
  const changeCounts = useMemo(() => countChangesByKind(currentItem.changes), [currentItem.changes]);

  const quizStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of quizItems) {
      const p = answers[q.id];
      if (typeof p === 'number') {
        answered += 1;
        if (p === q.correctIndex) correct += 1;
      }
    }
    return { answered, correct, total: quizItems.length };
  }, [answers, quizItems]);

  const currentQ = quizItems[quizIndex] ?? quizItems[0];
  const currentPick = answers[currentQ.id];

  const handleCategoryChange = (next: CategoryFilter) => {
    setCategoryFilter(next);
    const list = filterReportedItems(next);
    if (list.length > 0 && !list.some((item) => item.id === selectedId)) {
      setSelectedId(list[0].id);
    }
  };

  const stepItem = (delta: number) => {
    if (filteredItems.length === 0) return;
    const nextIdx = (currentIdx + delta + filteredItems.length) % filteredItems.length;
    setSelectedId(filteredItems[nextIdx].id);
  };

  const handleAnswer = (optIdx: number) => {
    if (typeof answers[currentQ.id] === 'number') return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
    practice.attempt(currentQ.id, optIdx === currentQ.correctIndex);
  };

  const handleResetQuiz = (shouldShuffle: boolean) => {
    setAnswers({});
    setQuizIndex(0);
    setQuizItems(shouldShuffle ? shuffleQuiz(REPORTED_QUIZ) : [...REPORTED_QUIZ]);
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وضع المختبر">
            <LabChoice
              label="اختر وضع مختبر الكلام المنقول"
              value={mode}
              onChange={setMode}
              options={[
                { id: 'explore', label: 'تحويل الجمل' },
                { id: 'tables', label: 'جداول التحويل' },
                { id: 'quiz', label: 'اختبار (12 سؤالاً)' },
              ]}
            />
          </LabPanel>

          {mode === 'explore' && (
            <>
              <LabPanel title="نوع الجملة">
                <LabChoice
                  label="تصفية الجمل حسب النوع"
                  value={categoryFilter}
                  onChange={handleCategoryChange}
                  options={[
                    { id: 'all', label: `الكل (${REPORTED_ITEMS.length})` },
                    ...SPEECH_CATEGORIES.map((c) => ({
                      id: c.id,
                      label: `${c.shortAr} (${filterReportedItems(c.id).length})`,
                    })),
                  ]}
                />
              </LabPanel>

              <LabPanel title={`الجمل المختارة (${currentIdx + 1} / ${filteredItems.length})`}>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => stepItem(-1)} className="gap-1">
                      <ChevronRight className="h-4 w-4" aria-hidden />
                      السابقة
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setRevealReported((v) => !v)}
                      className="gap-1.5"
                    >
                      {revealReported ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
                      {revealReported ? 'أخفِ الحل' : 'أظهر الحل'}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => stepItem(1)} className="gap-1">
                      التالية
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>

                  <div
                    className="max-h-72 space-y-1.5 overflow-y-auto pe-1"
                    role="listbox"
                    aria-label="قائمة الجمل المباشرة"
                  >
                    {filteredItems.map((item, idx) => {
                      const active = item.id === currentItem.id;
                      const cat = getCategoryMeta(item.category);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => setSelectedId(item.id)}
                          className={cn(
                            'w-full rounded-2xl border px-3 py-2 text-start transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            active
                              ? 'border-primary bg-primary/10 text-foreground'
                              : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-black text-primary">#{idx + 1} · {cat.shortAr}</span>
                            <span className="text-[10px] font-bold text-muted-foreground">
                              {item.changes.length} تغييرات
                            </span>
                          </div>
                          <p dir="ltr" lang="en" className="mt-1 truncate font-mono text-xs font-semibold text-foreground">
                            {item.direct}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </LabPanel>
            </>
          )}

          {mode === 'tables' && (
            <LabPanel title="دليل التحويل السريع">
              <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  <span>يحدث تراجع الزمن (Backshift) عندما يكون فعل القول في الماضي مثل (said / told / asked).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                  <span>لا يتغير الزمن إذا كان فعل القول في المضارع (says / tells) أو عند نقل حقيقة علمية ثابتة.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden />
                  <span>في جميع الأسئلة المنقولة يعود الترتيب إلى جملة خبرية (الفاعل ثم الفعل) وتُحذف علامة الاستفهام.</span>
                </li>
              </ul>
            </LabPanel>
          )}

          {mode === 'quiz' && (
            <LabPanel title="تقدّم الاختبار">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>تمت الإجابة: {quizStats.answered} / {quizStats.total}</span>
                  <span className="text-success">الصحيح: {quizStats.correct}</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="أرقام أسئلة الاختبار">
                  {quizItems.map((q, idx) => {
                    const pick = answers[q.id];
                    const done = typeof pick === 'number';
                    const ok = done && pick === q.correctIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setQuizIndex(idx)}
                        aria-label={`السؤال ${idx + 1}`}
                        aria-current={idx === quizIndex ? 'step' : undefined}
                        className={cn(
                          'h-8 rounded-xl border text-xs font-black transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          idx === quizIndex && 'ring-2 ring-primary ring-offset-1 ring-offset-card',
                          !done && 'border-border bg-background text-muted-foreground hover:text-foreground',
                          done && ok && 'border-success/50 bg-success/15 text-success',
                          done && !ok && 'border-destructive/50 bg-destructive/15 text-destructive',
                        )}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => handleResetQuiz(false)} className="gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                    إعادة الاختبار
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => handleResetQuiz(true)} className="gap-1.5">
                    <Shuffle className="h-3.5 w-3.5" aria-hidden />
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
          {mode === 'explore' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Quote className="h-4 w-4 text-primary" aria-hidden />
                  <h2 className="text-sm font-black text-foreground">{categoryMeta.labelAr}</h2>
                </div>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                  جملة {currentIdx + 1} من {filteredItems.length}
                </span>
              </div>

              {/* SVG transformation pipeline diagram */}
              <svg
                viewBox="0 0 680 120"
                className="block h-auto w-full rounded-2xl border border-border bg-card"
                role="img"
                aria-label={`مخطط تحويل الكلام المباشر إلى منقول: ${currentItem.changes.length} تغييرات تشمل ${currentItem.changes.map((c) => CHANGE_KIND_META[c.kind].labelAr).join('، ')}`}
              >
                {/* Right-to-left visual flow: Direct (right) -> Filter (center) -> Reported (left) */}
                <rect x={460} y={24} width={196} height={72} rx={16} className="fill-accent/60 stroke-border" strokeWidth={1.5} />
                <text x={558} y={54} textAnchor="middle" className="fill-foreground text-[13px] font-black">
                  الكلام المباشر
                </text>
                <text x={558} y={76} textAnchor="middle" direction="ltr" className="fill-muted-foreground font-mono text-[11px] font-bold">
                  Direct Speech &quot;...&quot;
                </text>

                <line x1={454} y1={60} x2={418} y2={60} className="stroke-primary" strokeWidth={2.5} />
                <polygon points="418,54 406,60 418,66" className="fill-primary" />

                <rect x={274} y={18} width={128} height={84} rx={16} className="fill-primary/10 stroke-primary" strokeWidth={2} />
                <text x={338} y={44} textAnchor="middle" className="fill-primary text-[12px] font-black">
                  قواعد التحويل
                </text>
                <text x={338} y={66} textAnchor="middle" className="fill-foreground text-[16px] font-black">
                  {currentItem.changes.length} {currentItem.changes.length === 1 ? 'تغيير' : 'تغييرات'}
                </text>
                <g transform="translate(292, 78)">
                  {(['tense', 'pronoun', 'time-place', 'structure'] as ChangeKind[]).map((k, i) => (
                    <circle
                      key={k}
                      cx={i * 30 + 6}
                      cy={6}
                      r={6}
                      style={{
                        fill: `hsl(var(${CHANGE_KIND_META[k].tokenVar}))`,
                        opacity: changeCounts[k] > 0 ? 1 : 0.2,
                      }}
                    />
                  ))}
                </g>

                <line x1={268} y1={60} x2={232} y2={60} className="stroke-success" strokeWidth={2.5} />
                <polygon points="232,54 220,60 232,66" className="fill-success" />

                <rect x={24} y={24} width={192} height={72} rx={16} className="fill-success/10 stroke-success" strokeWidth={1.5} />
                <text x={120} y={54} textAnchor="middle" className="fill-success text-[13px] font-black">
                  الكلام المنقول
                </text>
                <text x={120} y={76} textAnchor="middle" direction="ltr" className="fill-muted-foreground font-mono text-[11px] font-bold">
                  Reported Speech
                </text>
              </svg>

              {/* Direct & Reported Cards */}
              <div className="grid gap-3">
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-muted-foreground">1. الكلام المباشر (Direct Speech)</span>
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() => speak(currentItem.direct, 0.95)}
                        aria-label="استمع للجملة المباشرة"
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-bold text-primary hover:bg-accent"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden />
                        استمع
                      </button>
                    )}
                  </div>
                  <p dir="ltr" lang="en" className="mt-2 text-base font-black leading-relaxed text-foreground sm:text-lg">
                    {currentItem.direct}
                  </p>
                </div>

                <div className="rounded-2xl border border-success/40 bg-success/10 p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-success">2. الكلام المنقول (Reported Speech)</span>
                    <div className="flex items-center gap-2">
                      {revealReported && speechAvailable && (
                        <button
                          type="button"
                          onClick={() => speak(currentItem.reported, 0.95)}
                          aria-label="استمع للجملة المنقولة"
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-primary hover:bg-accent"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden />
                          استمع
                        </button>
                      )}
                      {!revealReported && (
                        <Button type="button" size="sm" onClick={() => setRevealReported(true)} className="h-7 px-3 text-xs">
                          أظهر الإجابة
                        </Button>
                      )}
                    </div>
                  </div>
                  {revealReported ? (
                    <>
                      <p dir="ltr" lang="en" className="mt-2 text-base font-black leading-relaxed text-foreground sm:text-lg">
                        {currentItem.reported}
                      </p>
                      <p className="mt-1.5 text-xs font-bold text-muted-foreground">{currentItem.ar}</p>
                    </>
                  ) : (
                    <p className="mt-2 text-xs font-bold text-muted-foreground">
                      حاول تحويل الجملة ذهنياً (الزمن، الضمير، وظرف الزمان)، ثم اضغط «أظهر الإجابة» للتحقّق.
                    </p>
                  )}
                </div>
              </div>

              {/* List of Changes */}
              {revealReported && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black text-foreground">تفصيل التغييرات التي حدثت</h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {currentItem.changes.map((ch, idx) => {
                      const meta = CHANGE_KIND_META[ch.kind];
                      return (
                        <div
                          key={`${currentItem.id}-ch-${idx}`}
                          className="rounded-2xl border border-border bg-card p-3.5 shadow-sm"
                          style={{ borderInlineStartWidth: 4, borderInlineStartColor: `hsl(var(${meta.tokenVar}))` }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="rounded-full px-2 py-0.5 text-[11px] font-black"
                              style={{
                                backgroundColor: `hsl(var(${meta.tokenVar}) / 0.14)`,
                                color: `hsl(var(${meta.tokenVar}))`,
                              }}
                            >
                              {meta.labelAr}
                            </span>
                            <code dir="ltr" lang="en" className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs font-bold text-foreground">
                              {ch.from} → {ch.to}
                            </code>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{ch.ar}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {mode === 'tables' && (
            <div className="space-y-6">
              {/* Tense Backshift Table */}
              <div className="space-y-2.5">
                <h2 className="text-sm font-black text-foreground">1. جدول تراجع الأزمنة (Tense Backshift)</h2>
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full min-w-[460px] border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-start">
                        <th className="px-3 py-2.5 text-start font-black text-foreground">الزمن المباشر</th>
                        <th className="px-3 py-2.5 text-start font-black text-foreground">مثال مباشر</th>
                        <th className="px-3 py-2.5 text-start font-black text-primary">الزمن المنقول</th>
                        <th className="px-3 py-2.5 text-start font-black text-primary">مثال منقول</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TENSE_BACKSHIFT_TABLE.map((row) => (
                        <tr key={row.directTense} className="border-b border-border/60 last:border-b-0">
                          <td className="px-3 py-2">
                            <div className="font-bold text-foreground">{row.directTenseAr}</div>
                            <div dir="ltr" className="font-mono text-[11px] text-muted-foreground">{row.directTense}</div>
                          </td>
                          <td className="px-3 py-2">
                            <code dir="ltr" lang="en" className="rounded bg-muted px-1.5 py-0.5 font-mono font-bold text-foreground">
                              {row.directEx}
                            </code>
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-bold text-primary">{row.reportedTenseAr}</div>
                            <div dir="ltr" className="font-mono text-[11px] text-muted-foreground">{row.reportedTense}</div>
                          </td>
                          <td className="px-3 py-2">
                            <code dir="ltr" lang="en" className="rounded bg-primary/10 px-1.5 py-0.5 font-mono font-bold text-primary">
                              {row.reportedEx}
                            </code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Time and Place Expressions Table */}
              <div className="space-y-2.5">
                <h2 className="text-sm font-black text-foreground">2. جدول ظروف الزمان والمكان وأسماء الإشارة</h2>
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full min-w-[400px] border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/60">
                        <th className="px-3 py-2.5 text-start font-black text-foreground">في الكلام المباشر</th>
                        <th className="px-3 py-2.5 text-start font-black text-primary">في الكلام المنقول</th>
                        <th className="px-3 py-2.5 text-start font-black text-muted-foreground">المعنى بالعربية</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TIME_PLACE_TABLE.map((row) => (
                        <tr key={row.direct} className="border-b border-border/60 last:border-b-0">
                          <td className="px-3 py-2">
                            <code dir="ltr" lang="en" className="rounded bg-muted px-1.5 py-0.5 font-mono font-bold text-foreground">
                              {row.direct}
                            </code>
                          </td>
                          <td className="px-3 py-2">
                            <code dir="ltr" lang="en" className="rounded bg-accent px-1.5 py-0.5 font-mono font-bold text-accent-foreground">
                              {row.reported}
                            </code>
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">{row.ar}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {mode === 'quiz' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">
                  السؤال {quizIndex + 1} من {quizItems.length}
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  {getCategoryMeta(currentQ.category).labelAr}
                </span>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <p className="text-xs font-bold text-muted-foreground">{currentQ.ar}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-3">
                  <p dir="ltr" lang="en" className="text-sm font-black text-foreground sm:text-base">
                    {currentQ.direct}
                  </p>
                  {speechAvailable && (
                    <button
                      type="button"
                      onClick={() => speak(currentQ.direct, 0.95)}
                      aria-label="استمع للجملة المباشرة"
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-[11px] font-bold text-primary hover:bg-accent"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden />
                      استمع
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-2" dir="ltr" lang="en">
                  {currentQ.options.map((opt, idx) => {
                    const answered = typeof currentPick === 'number';
                    const isPicked = currentPick === idx;
                    const isRight = idx === currentQ.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => handleAnswer(idx)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          !answered && 'border-border bg-background text-foreground hover:border-primary hover:bg-accent/40',
                          answered && isRight && 'border-success bg-success/15 text-success',
                          answered && isPicked && !isRight && 'border-destructive bg-destructive/15 text-destructive',
                          answered && !isPicked && !isRight && 'border-border bg-muted/40 text-muted-foreground opacity-70',
                        )}
                      >
                        <span>{opt}</span>
                        {answered && isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />}
                        {answered && isPicked && !isRight && <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div aria-live="polite" className="min-h-[4.5rem]">
                {typeof currentPick === 'number' && (
                  <div
                    className={cn(
                      'rounded-2xl border p-4',
                      currentPick === currentQ.correctIndex
                        ? 'border-success/40 bg-success/10'
                        : 'border-destructive/40 bg-destructive/10',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-sm font-black',
                          currentPick === currentQ.correctIndex ? 'text-success' : 'text-destructive',
                        )}
                      >
                        {currentPick === currentQ.correctIndex ? 'إجابة صحيحة! أحسنت.' : 'ليست الإجابة الصحيحة — راجع التفسير:'}
                      </span>
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() => speak(currentQ.options[currentQ.correctIndex], 0.95)}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-primary hover:bg-accent"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden />
                          استمع للحل الصحيح
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-foreground">{currentQ.explanationAr}</p>
                  </div>
                )}
              </div>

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
                {quizStats.answered === quizStats.total && (
                  <span className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-xs font-black text-primary">
                    النتيجة النهائية: {quizStats.correct} من {quizStats.total}
                  </span>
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
              { label: 'إجمالي الجمل', value: String(REPORTED_ITEMS.length) },
              { label: 'تغييرات الجملة الحالية', value: String(currentItem.changes.length), tone: 'gold' },
              { label: 'قواعد الأزمنة', value: String(TENSE_BACKSHIFT_TABLE.length), tone: 'success' },
              {
                label: 'نتيجة الاختبار',
                value: `${quizStats.correct}/${quizStats.total}`,
                tone: quizStats.answered === 0 ? 'primary' : quizStats.correct >= 9 ? 'success' : 'warning',
              },
            ]}
          />
          <LabLaw
            title={`قاعدة التحويل — ${categoryMeta.labelAr}`}
            formulas={categoryMeta.formulas}
            note={categoryMeta.ruleAr}
          />
        </>
      }
    />
  );
};

export default ReportedSpeechLab;
