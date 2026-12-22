import React, { useId, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Milestone,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  SEERAH_BY_YEAR,
  SEERAH_EVENTS,
  checkEventOrder,
  moveEvent,
  pickOrderingRound,
  searchSeerahEvents,
  swapEvents,
  type OrderCheckResult,
  type RoundSize,
  type SeerahEvent,
  type SeerahYear,
} from './seerah';

type LabMode = 'timeline' | 'game';
type RoundSizeStr = '4' | '5' | '6';

const TimelineSvg: React.FC<{
  selectedYear: SeerahYear;
  onSelectYear: (y: SeerahYear) => void;
}> = ({ selectedYear, onSelectYear }) => {
  const W = 760;
  const H = 148;
  const padX = 46;
  const spanX = W - padX * 2;
  const lineY = 74;

  // RTL progression: year 1 on the right, year 11 on the left
  const xForYear = (year: number) => W - padX - ((year - 1) / 10) * spanX;
  const selectedX = xForYear(selectedYear);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`خط زمني لأحداث السيرة النبوية من السنة الأولى إلى السنة الحادية عشرة للهجرة، السنة المختارة حالياً هي ${selectedYear} هـ`}
    >
      {/* Base timeline track */}
      <line
        x1={padX}
        y1={lineY}
        x2={W - padX}
        y2={lineY}
        className="stroke-border"
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* Highlighted segment from year 1 to selectedYear */}
      <line
        x1={W - padX}
        y1={lineY}
        x2={selectedX}
        y2={lineY}
        className="stroke-primary"
        strokeWidth={4}
        strokeLinecap="round"
      />

      {/* Direction hints */}
      <text x={W - padX} y={24} textAnchor="end" className="fill-muted-foreground text-[11px] font-bold">
        الهجرة (1 هـ)
      </text>
      <text x={padX} y={24} textAnchor="start" className="fill-muted-foreground text-[11px] font-bold">
        ختام السيرة (11 هـ)
      </text>

      {SEERAH_BY_YEAR.map((group) => {
        const cx = xForYear(group.year);
        const isSelected = group.year === selectedYear;
        const isPassed = group.year < selectedYear;

        return (
          <g
            key={group.year}
            onClick={() => onSelectYear(group.year)}
            className="cursor-pointer"
          >
            {/* Event count dots above node */}
            {group.events.map((ev, idx) => {
              const offset = (idx - (group.events.length - 1) / 2) * 9;
              return (
                <circle
                  key={ev.id}
                  cx={cx + offset}
                  cy={44}
                  r={isSelected ? 3.5 : 2.6}
                  style={{ fill: isSelected ? 'hsl(var(--gold))' : 'hsl(var(--primary))' }}
                  opacity={isSelected ? 1 : 0.55}
                />
              );
            })}

            {/* Outer halo for selected year */}
            {isSelected && (
              <circle
                cx={cx}
                cy={lineY}
                r={17}
                className="fill-primary/15 stroke-primary"
                strokeWidth={1.5}
              />
            )}

            {/* Year milestone node */}
            <circle
              cx={cx}
              cy={lineY}
              r={isSelected ? 11 : 8}
              className={
                isSelected
                  ? 'fill-primary stroke-card'
                  : isPassed
                    ? 'fill-primary/80 stroke-card'
                    : 'fill-card stroke-border'
              }
              strokeWidth={2.5}
            />

            {/* Year number label */}
            <text
              x={cx}
              y={108}
              textAnchor="middle"
              className={
                isSelected
                  ? 'fill-primary text-[13px] font-black'
                  : 'fill-foreground text-[11px] font-bold'
              }
            >
              {group.year} هـ
            </text>

            {/* Event count caption */}
            <text
              x={cx}
              y={128}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {group.events.length} {group.events.length === 1 ? 'حدث' : group.events.length === 2 ? 'حدثان' : 'أحداث'}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const SeerahLab: React.FC = () => {
  const practice = useToolPractice();
  const searchId = useId();
  const [mode, setMode] = useState<LabMode>('timeline');

  // Timeline state
  const [selectedYear, setSelectedYear] = useState<SeerahYear>(1);
  const [selectedEventId, setSelectedEventId] = useState<string>(SEERAH_EVENTS[0]?.id ?? 'h1-1');
  const [searchQuery, setSearchQuery] = useState('');

  // Ordering game state
  const [roundSizeStr, setRoundSizeStr] = useState<RoundSizeStr>('4');
  const [roundEvents, setRoundEvents] = useState<SeerahEvent[]>(() => pickOrderingRound(4));
  const [pickedForSwap, setPickedForSwap] = useState<number | null>(null);
  const [checkResult, setCheckResult] = useState<OrderCheckResult | null>(null);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [perfectRounds, setPerfectRounds] = useState(0);
  const [bestAccuracy, setBestAccuracy] = useState(0);

  const roundSize = Number(roundSizeStr) as RoundSize;

  const yearGroup = useMemo(
    () => SEERAH_BY_YEAR.find((g) => g.year === selectedYear) ?? SEERAH_BY_YEAR[0],
    [selectedYear],
  );

  const searchResults = useMemo(() => searchSeerahEvents(searchQuery), [searchQuery]);
  const isSearching = searchQuery.trim().length > 0;

  const activeEvent: SeerahEvent = useMemo(() => {
    const found = SEERAH_EVENTS.find((e) => e.id === selectedEventId);
    return found ?? yearGroup.events[0] ?? SEERAH_EVENTS[0];
  }, [selectedEventId, yearGroup]);

  const activeFlatIndex = useMemo(
    () => Math.max(0, SEERAH_EVENTS.findIndex((e) => e.id === activeEvent.id)),
    [activeEvent.id],
  );

  const handleSelectYear = (year: SeerahYear) => {
    setSelectedYear(year);
    setSearchQuery('');
    const group = SEERAH_BY_YEAR.find((g) => g.year === year);
    if (group && group.events[0]) {
      setSelectedEventId(group.events[0].id);
    }
  };

  const handleSelectEvent = (ev: SeerahEvent) => {
    setSelectedYear(ev.year);
    setSelectedEventId(ev.id);
  };

  const handleStepEvent = (delta: number) => {
    const nextIdx = (activeFlatIndex + delta + SEERAH_EVENTS.length) % SEERAH_EVENTS.length;
    const nextEv = SEERAH_EVENTS[nextIdx];
    if (nextEv) handleSelectEvent(nextEv);
  };

  // Game handlers
  const startNewRound = (size: RoundSize) => {
    setRoundEvents(pickOrderingRound(size));
    setPickedForSwap(null);
    setCheckResult(null);
  };

  const handleRoundSizeChange = (nextStr: RoundSizeStr) => {
    setRoundSizeStr(nextStr);
    startNewRound(Number(nextStr) as RoundSize);
  };

  const handleMoveCard = (fromIdx: number, toIdx: number) => {
    if (checkResult) return;
    setRoundEvents((prev) => moveEvent(prev, fromIdx, toIdx));
    setPickedForSwap(null);
  };

  const handleTapCard = (idx: number) => {
    if (checkResult) return;
    if (pickedForSwap === null) {
      setPickedForSwap(idx);
    } else if (pickedForSwap === idx) {
      setPickedForSwap(null);
    } else {
      setRoundEvents((prev) => swapEvents(prev, pickedForSwap, idx));
      setPickedForSwap(null);
    }
  };

  const handleCheckOrder = () => {
    const res = checkEventOrder(roundEvents);
    setCheckResult(res);
    practice.attempt(`order-${roundEvents.map((e) => e.id).sort().join('_')}`, res.isPerfect);
    setPickedForSwap(null);
    setRoundsPlayed((n) => n + 1);
    if (res.isPerfect) setPerfectRounds((n) => n + 1);
    setBestAccuracy((b) => Math.max(b, res.accuracy));
  };

  const handleShowCorrectOrder = () => {
    if (!checkResult) return;
    setRoundEvents(checkResult.expectedOrder);
    setCheckResult(checkEventOrder(checkResult.expectedOrder));
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وضع الاستكشاف">
            <LabChoice
              label="اختر بين الخط الزمني ولعبة ترتيب الأحداث"
              value={mode}
              onChange={setMode}
              options={[
                { id: 'timeline', label: 'الخط الزمني (1–11 هـ)' },
                { id: 'game', label: 'لعبة ترتيب الأحداث' },
              ]}
            />
          </LabPanel>

          {mode === 'timeline' ? (
            <>
              <LabPanel title="السنوات الهجرية (1–11 هـ)">
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-3" role="radiogroup" aria-label="اختر السنة الهجرية">
                    {SEERAH_BY_YEAR.map((g) => {
                      const active = !isSearching && g.year === selectedYear;
                      return (
                        <button
                          key={g.year}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleSelectYear(g.year)}
                          className={`rounded-2xl border px-2 py-2 text-center text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            active
                              ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                              : 'border-border bg-background text-foreground hover:border-primary/40'
                          }`}
                        >
                          <div>{g.hijriLabel}</div>
                          <div
                            className={`mt-0.5 text-[10px] font-normal ${
                              active ? 'text-primary-foreground/80' : 'text-muted-foreground'
                            }`}
                          >
                            {g.events.length} {g.events.length === 2 ? 'حدثان' : 'أحداث'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor={searchId} className="text-xs font-bold text-foreground">
                      ابحث في أحداث السيرة
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                      <Input
                        id={searchId}
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="مثل: بدر، الحديبية، مؤتة، مكة..."
                        className="pr-9"
                      />
                    </div>
                  </div>
                </div>
              </LabPanel>

              <LabPanel title={isSearching ? `نتائج البحث (${searchResults.length})` : `أحداث السنة ${yearGroup.hijriLabel}`}>
                <div className="space-y-1.5">
                  {(isSearching ? searchResults : yearGroup.events).map((ev) => {
                    const isCurrent = ev.id === activeEvent.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => handleSelectEvent(ev)}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-right text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isCurrent
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-background text-foreground hover:border-primary/40'
                        }`}
                      >
                        <span className="min-w-0 truncate">{ev.title}</span>
                        <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                          {ev.hijriYear}
                        </span>
                      </button>
                    );
                  })}
                  {isSearching && searchResults.length === 0 && (
                    <p className="py-3 text-center text-xs text-muted-foreground">
                      لم يُعثر على حدث يطابق عبارة البحث.
                    </p>
                  )}
                </div>
              </LabPanel>
            </>
          ) : (
            <LabPanel title="إعدادات لعبة الترتيب">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">عدد الأحداث في الجولة</div>
                  <LabChoice
                    label="اختر عدد الأحداث لترتيبها"
                    value={roundSizeStr}
                    onChange={handleRoundSizeChange}
                    options={[
                      { id: '4', label: '4 أحداث (سهل)' },
                      { id: '5', label: '5 أحداث (متوسط)' },
                      { id: '6', label: '6 أحداث (متقدم)' },
                    ]}
                  />
                </div>

                <Button type="button" variant="outline" onClick={() => startNewRound(roundSize)} className="w-full gap-2">
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  جولة جديدة بأحداث مختلفة
                </Button>

                <div className="rounded-2xl border border-border bg-background p-3 text-xs leading-relaxed text-muted-foreground">
                  <p className="font-bold text-foreground">طريقة اللعب:</p>
                  <p className="mt-1">
                    كل حدث في الجولة يقع في سنة هجرية مختلفة (بين 1 و11 هـ). رتّب الأحداث من الأقدم في الأعلى إلى الأحدث في الأسفل عبر أزرار الأسهم أو بالضغط على حدثين لتبديل موقعهما.
                  </p>
                </div>
              </div>
            </LabPanel>
          )}
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {mode === 'timeline' ? (
            <>
              {/* Interactive SVG Timeline */}
              <div className="rounded-2xl border border-border bg-card p-3 shadow-sm">
                <TimelineSvg selectedYear={activeEvent.year} onSelectYear={handleSelectYear} />
              </div>

              {/* Event tabs within active year */}
              {yearGroup.events.length > 1 && (
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={`أحداث السنة ${yearGroup.hijriLabel}`}>
                  {yearGroup.events.map((ev) => {
                    const selected = ev.id === activeEvent.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => handleSelectEvent(ev)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          selected
                            ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {ev.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Event Detail Card */}
              <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-black text-primary">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                        السنة {activeEvent.hijriYear}
                      </span>
                      <span className="rounded-full border border-border bg-background px-2.5 py-1 font-mono text-xs font-bold text-muted-foreground" dir="ltr">
                        {activeEvent.gregorianYear}
                      </span>
                    </div>
                    <h2 className="pt-1 text-xl font-black text-foreground sm:text-2xl">{activeEvent.title}</h2>
                  </div>

                  <span className="rounded-full bg-accent px-3 py-1 font-mono text-xs font-bold text-accent-foreground">
                    {activeFlatIndex + 1} / {SEERAH_EVENTS.length}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-loose text-foreground sm:text-base">
                  {activeEvent.description}
                </p>

                <div className="mt-4 rounded-2xl border border-gold/40 bg-accent/45 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-black text-accent-foreground">
                    <Milestone className="h-4 w-4 text-gold" aria-hidden />
                    الأهمية التاريخية
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground">{activeEvent.significance}</p>
                </div>

                {activeEvent.details.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-border bg-background p-4">
                    <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                      <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                      تفاصيل ومحطات بارزة
                    </div>
                    <ul className="mt-2 space-y-1.5 pr-4 text-sm leading-relaxed text-muted-foreground list-disc">
                      {activeEvent.details.map((detail, dIdx) => (
                        <li key={dIdx}>{detail}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Chronological Prev / Next across all 29 events */}
                <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleStepEvent(-1)}
                    className="gap-1.5"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden />
                    الحدث السابق
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleStepEvent(1)}
                    className="gap-1.5"
                  >
                    الحدث التالي
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </article>
            </>
          ) : (
            /* Ordering Game Stage */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black text-foreground">رتّب الأحداث زمنياً من الأقدم إلى الأحدث</h2>
                  <p className="text-xs text-muted-foreground">
                    الأعلى هو الحدث الأقدم (الأقرب للهجرة) والأسفل هو الأحدث.
                  </p>
                </div>
                {pickedForSwap !== null && !checkResult && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden />
                    اختر حدثاً آخر للتبديل مع الرقم {pickedForSwap + 1}
                  </span>
                )}
              </div>

              <ol className="space-y-2.5" aria-label="قائمة الأحداث المطلوب ترتيبها زمنياً">
                {roundEvents.map((ev, idx) => {
                  const status = checkResult?.itemStatuses[idx];
                  const isPicked = pickedForSwap === idx;

                  return (
                    <li
                      key={ev.id}
                      className={`rounded-2xl border p-3.5 shadow-sm transition motion-reduce:transition-none sm:p-4 ${
                        status === 'correct'
                          ? 'border-success/50 bg-success/10'
                          : status === 'wrong'
                            ? 'border-destructive/50 bg-destructive/10'
                            : isPicked
                              ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                              : 'border-border bg-card'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={Boolean(checkResult)}
                          onClick={() => handleTapCard(idx)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-black ${
                              status === 'correct'
                                ? 'bg-success text-primary-foreground'
                                : status === 'wrong'
                                  ? 'bg-destructive text-destructive-foreground'
                                  : isPicked
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-accent text-accent-foreground'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-black text-foreground sm:text-base">{ev.title}</div>
                            {checkResult ? (
                              <div className="mt-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="rounded-full bg-card px-2 py-0.5 font-black text-primary">
                                    السنة {ev.hijriYear}
                                  </span>
                                  <span className="font-mono text-muted-foreground" dir="ltr">
                                    {ev.gregorianYear}
                                  </span>
                                </div>
                                <p className="text-xs leading-relaxed text-muted-foreground">{ev.description}</p>
                              </div>
                            ) : (
                              <div className="mt-0.5 text-xs text-muted-foreground">السنة: ؟ هـ</div>
                            )}
                          </div>
                        </button>

                        {/* Up / Down reorder controls */}
                        {!checkResult ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-xl"
                              disabled={idx === 0}
                              onClick={() => handleMoveCard(idx, idx - 1)}
                              aria-label={`تحريك «${ev.title}» للأعلى`}
                            >
                              <ArrowUp className="h-4 w-4" aria-hidden />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-xl"
                              disabled={idx === roundEvents.length - 1}
                              onClick={() => handleMoveCard(idx, idx + 1)}
                              aria-label={`تحريك «${ev.title}» للأسفل`}
                            >
                              <ArrowDown className="h-4 w-4" aria-hidden />
                            </Button>
                          </div>
                        ) : (
                          <div className="shrink-0">
                            {status === 'correct' ? (
                              <CheckCircle2 className="h-5 w-5 text-success" aria-label="في الموضع الصحيح" />
                            ) : (
                              <XCircle className="h-5 w-5 text-destructive" aria-label="في موضع غير صحيح" />
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Actions & Live Result */}
              <div className="flex flex-wrap items-center gap-2.5">
                {!checkResult ? (
                  <Button type="button" onClick={handleCheckOrder} className="gap-2">
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    تحقّق من الترتيب
                  </Button>
                ) : (
                  <>
                    <Button type="button" onClick={() => startNewRound(roundSize)} className="gap-2">
                      <RotateCcw className="h-4 w-4" aria-hidden />
                      جولة جديدة
                    </Button>
                    {!checkResult.isPerfect && (
                      <Button type="button" variant="outline" onClick={handleShowCorrectOrder}>
                        اعرض الترتيب الصحيح
                      </Button>
                    )}
                  </>
                )}
              </div>

              <div aria-live="polite">
                {checkResult && (
                  <div
                    className={`flex items-start gap-3 rounded-2xl border p-4 ${
                      checkResult.isPerfect
                        ? 'border-success/40 bg-success/10'
                        : 'border-warning/40 bg-warning/10'
                    }`}
                  >
                    <Sparkles
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        checkResult.isPerfect ? 'text-success' : 'text-warning'
                      }`}
                      aria-hidden
                    />
                    <div className="text-sm">
                      <p className="font-black text-foreground">
                        {checkResult.isPerfect
                          ? 'أحسنت! رتّبت جميع أحداث السيرة النبوية ترتيباً زمنياً صحيحاً.'
                          : `وضعت ${checkResult.correctPositions} من ${checkResult.total} أحداث في موضعها الصحيح (${checkResult.accuracy}%).`}
                      </p>
                      {!checkResult.isPerfect && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          راجع السنوات الهجرية الظاهرة على البطاقات أو اضغط «اعرض الترتيب الصحيح» لمشاهدتها مرتّبة.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      }
      footer={
        <>
          {mode === 'timeline' ? (
            <LabReadouts
              items={[
                { label: 'الفترة الزمنية', value: '1–11', unit: 'هـ' },
                { label: 'إجمالي المحطات', value: String(SEERAH_EVENTS.length), tone: 'gold' },
                { label: 'أحداث السنة المختارة', value: String(yearGroup.events.length), tone: 'success' },
                { label: 'ترتيب الحدث', value: `${activeFlatIndex + 1}/${SEERAH_EVENTS.length}`, tone: 'warning' },
              ]}
            />
          ) : (
            <LabReadouts
              items={[
                { label: 'أحداث الجولة', value: String(roundSize) },
                { label: 'الجولات المكتملة', value: String(roundsPlayed), tone: 'gold' },
                { label: 'الجولات المتقنة', value: String(perfectRounds), tone: 'success' },
                { label: 'أفضل نتيجة', value: `${fmt(bestAccuracy, 0)}%`, tone: 'warning' },
              ]}
            />
          )}
          <LabLaw
            title="محاور العهد المدني في السيرة النبوية"
            formulas={['1 AH (622 CE)', '2 AH', '5–6 AH', '8 AH', '10–11 AH (632 CE)']}
            note="تستند تواريخ الأحداث إلى أشهر الأقوال في كتب السيرة والتاريخ الإسلامي، وتُذكر ملاحظات الخلاف التاريخي حيثما وُجدت ضمن تفاصيل الحدث."
          />
        </>
      }
    />
  );
};

export default SeerahLab;
