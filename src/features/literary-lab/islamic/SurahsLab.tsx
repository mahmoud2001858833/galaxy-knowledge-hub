import React, { useId, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw, Search, X, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  SURAHS,
  buildSurahQuiz,
  filterAndSortSurahs,
  getSurahStats,
  type RevelationType,
  type Surah,
  type SurahLengthFilter,
  type SurahQuizQuestion,
  type SurahSort,
} from './surahs';

/** فهرس سور القرآن الكريم (114 سورة): بحث وتصفية وترتيب وإحصاءات واختبار سريع. */

type TabMode = 'index' | 'stats' | 'quiz';

const SurahsLab: React.FC = () => {
  const practice = useToolPractice();
  const [tab, setTab] = useState<TabMode>('index');
  const [query, setQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | RevelationType>('all');
  const [lengthFilter, setLengthFilter] = useState<SurahLengthFilter>('all');
  const [sortBy, setSortBy] = useState<SurahSort>('order-asc');
  const [selectedSurah, setSelectedSurah] = useState<Surah>(SURAHS[0]);

  // Quiz state (never calls Math.random during render)
  const [quiz, setQuiz] = useState<SurahQuizQuestion[]>(() => buildSurahQuiz(10));
  const [qIndex, setQIndex] = useState<number>(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);

  const searchId = useId();

  const stats = useMemo(() => getSurahStats(), []);
  const filtered = useMemo(
    () =>
      filterAndSortSurahs({
        query,
        type: typeFilter,
        length: lengthFilter,
        sort: sortBy,
      }),
    [query, typeFilter, lengthFilter, sortBy],
  );

  const topTenLongest = useMemo(
    () => [...SURAHS].sort((a, b) => b.ayahs - a.ayahs || a.n - b.n).slice(0, 10),
    [],
  );

  const filteredAyahSum = useMemo(
    () => filtered.reduce((acc, s) => acc + s.ayahs, 0),
    [filtered],
  );

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setLengthFilter('all');
    setSortBy('order-asc');
  };

  const restartQuiz = () => {
    setQuiz(buildSurahQuiz(10));
    setQIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  const handleAnswer = (optId: string) => {
    if (picked !== null || finished) return;
    setPicked(optId);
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
      setPicked(null);
    }
  };

  const currentQuestion = quiz[qIndex];

  // SVG chart dimensions for all 114 surahs
  const CHART_W = 620;
  const CHART_H = 220;
  const PAD_L = 34;
  const PAD_R = 14;
  const PAD_T = 18;
  const PAD_B = 28;
  const plotW = CHART_W - PAD_L - PAD_R;
  const plotH = CHART_H - PAD_T - PAD_B;
  const barStep = plotW / SURAHS.length;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وضع الاستعراض">
            <LabChoice
              label="اختر وضع فهرس السور"
              value={tab}
              onChange={setTab}
              options={[
                { id: 'index', label: 'فهرس السور (114)' },
                { id: 'stats', label: 'إحصاءات ومخطط' },
                { id: 'quiz', label: 'اختبار سريع' },
              ]}
            />
          </LabPanel>

          {tab === 'index' && (
            <>
              <LabPanel title="البحث والتصفية">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor={searchId} className="block text-xs font-bold text-foreground">
                      ابحث باسم السورة أو رقمها
                    </label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                      />
                      <input
                        id={searchId}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="مثال: البقرة، الانسان، 36..."
                        className="w-full rounded-xl border border-border bg-background py-2 pe-9 ps-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="مسح البحث"
                          className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      يتجاهل البحث الحركات التشكيلية واختلاف أشكال الهمزة والتاء المربوطة.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">مكان النزول</div>
                    <LabChoice
                      label="تصفية حسب النزول"
                      value={typeFilter}
                      onChange={setTypeFilter}
                      options={[
                        { id: 'all', label: 'الكل (114)' },
                        { id: 'مكية', label: `مكية (${stats.makkiCount})` },
                        { id: 'مدنية', label: `مدنية (${stats.madaniCount})` },
                      ]}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">عدد الآيات</div>
                    <LabChoice
                      label="تصفية حسب طول السورة"
                      value={lengthFilter}
                      onChange={setLengthFilter}
                      options={[
                        { id: 'all', label: 'الكل' },
                        { id: 'long', label: '100+ آية' },
                        { id: 'medium', label: '30–99 آية' },
                        { id: 'short', label: 'أقل من 30' },
                      ]}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">الترتيب</div>
                    <LabChoice
                      label="ترتيب السور"
                      value={sortBy}
                      onChange={setSortBy}
                      options={[
                        { id: 'order-asc', label: 'المصحف (1 ← 114)' },
                        { id: 'order-desc', label: 'المصحف (114 ← 1)' },
                        { id: 'length-desc', label: 'الأطول أولاً' },
                        { id: 'length-asc', label: 'الأقصر أولاً' },
                      ]}
                    />
                  </div>

                  {(query || typeFilter !== 'all' || lengthFilter !== 'all' || sortBy !== 'order-asc') && (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="w-full gap-2">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                      إعادة ضبط التصفية
                    </Button>
                  )}
                </div>
              </LabPanel>

              <LabPanel title="السورة المحدّدة">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-black text-foreground">سورة {selectedSurah.name}</span>
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-black text-primary">
                      #{selectedSurah.n}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-border bg-background p-2.5">
                      <div className="text-[11px] text-muted-foreground">عدد الآيات</div>
                      <div className="mt-0.5 font-mono text-base font-black text-foreground">
                        {selectedSurah.ayahs}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-2.5">
                      <div className="text-[11px] text-muted-foreground">النزول (مصحف المدينة)</div>
                      <div className="mt-0.5 text-base font-black text-foreground">{selectedSurah.type}</div>
                    </div>
                  </div>
                </div>
              </LabPanel>
            </>
          )}

          {tab === 'stats' && (
            <LabPanel title="أبرز الإحصاءات">
              <div className="space-y-3 text-xs">
                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="text-muted-foreground">أطول سورة</div>
                  <div className="mt-0.5 text-sm font-black text-foreground">
                    سورة {stats.longest.name} ({stats.longest.ayahs} آية)
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="text-muted-foreground">أقصر السور ({stats.shortest[0]?.ayahs} آيات)</div>
                  <div className="mt-0.5 text-sm font-black text-foreground">
                    {stats.shortest.map((s) => s.name).join('، ')}
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="text-muted-foreground">متوسط عدد الآيات في السورة</div>
                  <div className="mt-0.5 font-mono text-sm font-black text-primary" dir="ltr">
                    {fmt(stats.averageAyahs, 1)} آية
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="text-muted-foreground">توزيع الآيات حسب النزول</div>
                  <div className="mt-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">آيات السور المكية</span>
                      <span className="font-mono font-black text-primary" dir="ltr">
                        {stats.makkiAyahs} ({fmt((stats.makkiAyahs / stats.totalAyahs) * 100, 1)}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">آيات السور المدنية</span>
                      <span className="font-mono font-black text-success" dir="ltr">
                        {stats.madaniAyahs} ({fmt((stats.madaniAyahs / stats.totalAyahs) * 100, 1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </LabPanel>
          )}

          {tab === 'quiz' && (
            <LabPanel title="تقدّم الاختبار">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-muted-foreground">السؤال</span>
                  <span className="font-mono font-black text-foreground" dir="ltr">
                    {Math.min(qIndex + 1, quiz.length)} / {quiz.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-muted-foreground">النتيجة الحالية</span>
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
                  جولة جديدة
                </Button>
              </div>
            </LabPanel>
          )}
        </>
      }
      stage={
        <div className="space-y-4 p-4 sm:p-6">
          {tab === 'index' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-black text-foreground">
                  النتائج: {filtered.length} سورة
                  <span className="ms-2 font-normal text-muted-foreground">
                    (مجموع آياتها: {filteredAyahSum} آية)
                  </span>
                </span>
                <span className="text-muted-foreground">اضغط على أي سورة لمعاينتها</span>
              </div>

              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                  <BookOpen className="h-8 w-8 text-muted-foreground" aria-hidden />
                  <div className="text-sm font-black text-foreground">لم يُعثر على سورة مطابقة</div>
                  <p className="text-xs text-muted-foreground">جرّب تعديل كلمة البحث أو إزالة بعض الفلاتر.</p>
                  <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="mt-2">
                    عرض جميع السور (114)
                  </Button>
                </div>
              ) : (
                <div className="max-h-[540px] overflow-auto rounded-2xl border border-border bg-card">
                  <table className="w-full min-w-[420px] border-collapse text-right text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/95 text-muted-foreground backdrop-blur">
                      <tr className="border-b border-border">
                        <th className="w-14 px-3 py-2.5 text-center font-black">الرقم</th>
                        <th className="px-3 py-2.5 font-black">السورة</th>
                        <th className="w-24 px-3 py-2.5 text-center font-black">النزول</th>
                        <th className="w-24 px-3 py-2.5 text-center font-black">الآيات</th>
                        <th className="hidden px-3 py-2.5 font-black sm:table-cell">الطول النسبي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((s) => {
                        const isSelected = selectedSurah.n === s.n;
                        const isMakki = s.type === 'مكية';
                        const pct = (s.ayahs / stats.longest.ayahs) * 100;
                        return (
                          <tr
                            key={s.n}
                            onClick={() => setSelectedSurah(s)}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedSurah(s);
                              }
                            }}
                            className={
                              isSelected
                                ? 'cursor-pointer border-b border-border/60 bg-primary/10 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
                                : 'cursor-pointer border-b border-border/60 hover:bg-muted/40 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
                            }
                          >
                            <td className="px-3 py-2 text-center font-mono font-bold text-muted-foreground">
                              {s.n}
                            </td>
                            <td className="px-3 py-2 text-sm font-black text-foreground">{s.name}</td>
                            <td className="px-3 py-2 text-center">
                              <span
                                className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                                style={{
                                  backgroundColor: isMakki
                                    ? 'hsl(var(--chart-1) / 0.14)'
                                    : 'hsl(var(--chart-2) / 0.16)',
                                  color: isMakki ? 'hsl(var(--chart-1))' : 'hsl(var(--chart-2))',
                                }}
                              >
                                {s.type}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-center font-mono font-bold text-foreground">
                              {s.ayahs}
                            </td>
                            <td className="hidden px-3 py-2 sm:table-cell">
                              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.max(2, pct)}%`,
                                    backgroundColor: isMakki
                                      ? 'hsl(var(--chart-1))'
                                      : 'hsl(var(--chart-2))',
                                  }}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {tab === 'stats' && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-black text-foreground">
                    خريطة أطوال السور الـ 114 بترتيب المصحف
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: 'hsl(var(--chart-1))' }}
                        aria-hidden
                      />
                      مكية ({stats.makkiCount})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: 'hsl(var(--chart-2))' }}
                        aria-hidden
                      />
                      مدنية ({stats.madaniCount})
                    </span>
                  </div>
                </div>

                <div className="mt-3 rounded-2xl border border-border bg-card p-3">
                  <svg
                    viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                    className="block h-auto w-full"
                    role="img"
                    aria-label="مخطط أعمدة يبيّن عدد آيات كل سورة من السور الـ 114 بترتيب المصحف من الفاتحة حتى الناس، ملوّنة حسب المكي والمدني"
                  >
                    {[0, 100, 200, 286].map((tick) => {
                      const y = PAD_T + plotH - (tick / stats.longest.ayahs) * plotH;
                      return (
                        <g key={tick}>
                          <line
                            x1={PAD_L}
                            x2={CHART_W - PAD_R}
                            y1={y}
                            y2={y}
                            className="stroke-border"
                            strokeDasharray={tick === 0 ? undefined : '3 4'}
                          />
                          <text
                            x={PAD_L - 6}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-muted-foreground font-mono text-[10px]"
                          >
                            {tick}
                          </text>
                        </g>
                      );
                    })}

                    {SURAHS.map((s, idx) => {
                      const h = (s.ayahs / stats.longest.ayahs) * plotH;
                      const x = PAD_L + idx * barStep;
                      const y = PAD_T + plotH - h;
                      return (
                        <rect
                          key={s.n}
                          x={x + 0.6}
                          y={y}
                          width={Math.max(1.5, barStep - 1.2)}
                          height={Math.max(1.5, h)}
                          rx={1}
                          style={{
                            fill: s.type === 'مكية' ? 'hsl(var(--chart-1))' : 'hsl(var(--chart-2))',
                          }}
                        >
                          <title>{`${s.n}. سورة ${s.name} — ${s.ayahs} آية (${s.type})`}</title>
                        </rect>
                      );
                    })}

                    {[1, 20, 40, 60, 80, 100, 114].map((num) => {
                      const x = PAD_L + (num - 0.5) * barStep;
                      return (
                        <text
                          key={num}
                          x={x}
                          y={CHART_H - 8}
                          textAnchor="middle"
                          className="fill-muted-foreground font-mono text-[10px]"
                        >
                          {num}
                        </text>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Makki vs Madani proportion bars */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-4">
                  <div className="text-xs font-black text-foreground">نسبة السور (114 سورة)</div>
                  <div className="mt-2.5 flex h-4 overflow-hidden rounded-full bg-muted">
                    <div
                      style={{
                        width: `${(stats.makkiCount / stats.totalSurahs) * 100}%`,
                        backgroundColor: 'hsl(var(--chart-1))',
                      }}
                    />
                    <div
                      style={{
                        width: `${(stats.madaniCount / stats.totalSurahs) * 100}%`,
                        backgroundColor: 'hsl(var(--chart-2))',
                      }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    <span>مكية: {stats.makkiCount} ({fmt((stats.makkiCount / 114) * 100, 1)}%)</span>
                    <span>مدنية: {stats.madaniCount} ({fmt((stats.madaniCount / 114) * 100, 1)}%)</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4">
                  <div className="text-xs font-black text-foreground">نسبة الآيات (6236 آية)</div>
                  <div className="mt-2.5 flex h-4 overflow-hidden rounded-full bg-muted">
                    <div
                      style={{
                        width: `${(stats.makkiAyahs / stats.totalAyahs) * 100}%`,
                        backgroundColor: 'hsl(var(--chart-1))',
                      }}
                    />
                    <div
                      style={{
                        width: `${(stats.madaniAyahs / stats.totalAyahs) * 100}%`,
                        backgroundColor: 'hsl(var(--chart-2))',
                      }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    <span>مكية: {stats.makkiAyahs}</span>
                    <span>مدنية: {stats.madaniAyahs}</span>
                  </div>
                </div>
              </div>

              {/* Top 10 longest surahs */}
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-3 text-xs font-black text-foreground">أطول عشر سور في القرآن الكريم</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {topTenLongest.map((s, idx) => (
                    <div
                      key={s.n}
                      className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-foreground">
                        {idx + 1}. سورة {s.name}{' '}
                        <span className="text-[11px] font-normal text-muted-foreground">({s.type})</span>
                      </span>
                      <span className="font-mono font-black text-primary" dir="ltr">
                        {s.ayahs} آية
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'quiz' && (
            <div className="space-y-4">
              {finished ? (
                <div className="rounded-3xl border border-border bg-card p-6 text-center">
                  <div className="text-xs font-bold text-muted-foreground">نتيجة اختبار فهرس السور</div>
                  <div className="mt-2 font-mono text-4xl font-black text-primary" dir="ltr">
                    {score} / {quiz.length}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {score >= 9
                      ? 'ممتاز! معرفة متميزة بسور القرآن الكريم وترتيبها.'
                      : score >= 6
                        ? 'أداء جيد جداً؛ يمكنك خوض جولة جديدة لترسيخ المعلومات.'
                        : 'راجع فهرس السور وإحصاءاتها ثم أعد المحاولة.'}
                  </p>
                  <Button type="button" onClick={restartQuiz} className="mt-4 gap-2">
                    <RotateCcw className="h-4 w-4" aria-hidden />
                    اختبار جديد
                  </Button>
                </div>
              ) : currentQuestion ? (
                <div className="space-y-4">
                  <div className="rounded-3xl border border-border bg-card p-5">
                    <div className="text-xs font-bold text-muted-foreground">
                      سؤال {qIndex + 1} من {quiz.length}
                    </div>
                    <h4 className="mt-2 text-base font-black leading-relaxed text-foreground">
                      {currentQuestion.prompt}
                    </h4>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {currentQuestion.options.map((opt) => {
                        const isPicked = picked === opt.id;
                        const isCorrect = opt.id === currentQuestion.correctId;
                        const revealed = picked !== null;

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
                    {picked !== null && (
                      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-accent/40 p-4 sm:flex-row sm:items-center">
                        <div className="space-y-1 text-xs leading-relaxed">
                          <div
                            className={
                              picked === currentQuestion.correctId
                                ? 'font-black text-success'
                                : 'font-black text-destructive'
                            }
                          >
                            {picked === currentQuestion.correctId ? 'أحسنت! إجابة صحيحة.' : 'إجابة غير صحيحة.'}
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
              { label: 'عدد السور', value: String(stats.totalSurahs) },
              { label: 'مجموع الآيات (الكوفي)', value: String(stats.totalAyahs), tone: 'gold' },
              { label: 'السور المكية', value: String(stats.makkiCount), tone: 'success' },
              { label: 'السور المدنية', value: String(stats.madaniCount), tone: 'warning' },
            ]}
          />
          <LabLaw
            title="منهجية العدّ والتصنيف"
            formulas={[
              '114 سورة = 86 مكية + 28 مدنية',
              '6236 آية (العدّ الكوفي — مصحف المدينة النبوية)',
            ]}
            note="اعتُمد عدّ الآيات الكوفي وتصنيف المكي والمدني كما هو مطبوع في مصحف المدينة النبوية، مع التنبيه إلى وجود خلاف معروف بين أهل التفسير في مكية أو مدنية عدد محدود من السور كالرعد والرحمن والإنسان والزلزلة."
          />
        </>
      }
    />
  );
};

export default SurahsLab;
