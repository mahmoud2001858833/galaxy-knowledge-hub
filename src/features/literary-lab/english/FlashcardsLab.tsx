import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { canSpeak, speak } from './speak';
import {
  FLASHCARDS,
  LEITNER_INTERVALS,
  POS_AR,
  TOPICS,
  formatDueArabic,
  getBoxCounts,
  getCardsForTopic,
  getDueCards,
  loadLeitnerState,
  reviewCard,
  saveLeitnerState,
  shuffleCards,
  todayIso,
  type Flashcard,
  type LeitnerBox,
  type LeitnerState,
} from './flashcards';

type StudyMode = 'due' | 'browse' | 'list';
type SpeechSpeed = 'normal' | 'slow';

const BOX_NUMS: readonly LeitnerBox[] = [1, 2, 3, 4, 5];

const BOX_COLORS: Record<LeitnerBox, string> = {
  1: 'hsl(var(--destructive))',
  2: 'hsl(var(--warning))',
  3: 'hsl(var(--gold))',
  4: 'hsl(var(--chart-1))',
  5: 'hsl(var(--success))',
};

const BOX_LABELS: Record<LeitnerBox, string> = {
  1: 'صندوق 1',
  2: 'صندوق 2',
  3: 'صندوق 3',
  4: 'صندوق 4',
  5: 'صندوق 5',
};

const LeitnerBoxesSvg: React.FC<{ counts: Record<LeitnerBox, number>; total: number; activeBox?: LeitnerBox }> = ({
  counts,
  total,
  activeBox,
}) => {
  const maxVal = Math.max(1, ...BOX_NUMS.map((b) => counts[b]));
  const W = 520;
  const H = 112;
  const barW = 78;
  const gap = 18;
  const startX = (W - (5 * barW + 4 * gap)) / 2;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`توزيع البطاقات على صناديق لايتنر الخمسة: ${BOX_NUMS.map((b) => `صندوق ${b} فيه ${counts[b]} بطاقة`).join('، ')}`}
    >
      {BOX_NUMS.map((box, idx) => {
        // RTL visual flow: Box 1 on the right, Box 5 on the left
        const visualIdx = 4 - idx;
        const x = startX + visualIdx * (barW + gap);
        const hMax = 56;
        const barH = Math.max(6, Math.round((counts[box] / maxVal) * hMax));
        const y = 74 - barH;
        const isCurrent = activeBox === box;
        const pct = total > 0 ? Math.round((counts[box] / total) * 100) : 0;

        return (
          <g key={box}>
            <rect
              x={x}
              y={16}
              width={barW}
              height={hMax + 2}
              rx={10}
              className={isCurrent ? 'fill-accent/60 stroke-primary' : 'fill-muted/50 stroke-border'}
              strokeWidth={isCurrent ? 2 : 1}
            />
            <rect
              x={x + 6}
              y={y}
              width={barW - 12}
              height={barH}
              rx={6}
              style={{ fill: BOX_COLORS[box] }}
              opacity={counts[box] > 0 ? 0.9 : 0.2}
            />
            <text
              x={x + barW / 2}
              y={12}
              textAnchor="middle"
              className="fill-foreground text-[11px] font-black"
            >
              {counts[box]} ({pct}%)
            </text>
            <text
              x={x + barW / 2}
              y={91}
              textAnchor="middle"
              className="fill-foreground text-[11px] font-bold"
            >
              {BOX_LABELS[box]}
            </text>
            <text
              x={x + barW / 2}
              y={105}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              كل {LEITNER_INTERVALS[box]} {LEITNER_INTERVALS[box] === 1 ? 'يوم' : LEITNER_INTERVALS[box] === 2 ? 'يومين' : LEITNER_INTERVALS[box] <= 10 ? 'أيام' : 'يوماً'}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const FlashcardsLab: React.FC = () => {
  const practice = useToolPractice();
  const searchId = useId();
  const [today] = useState(() => todayIso());
  const [leitner, setLeitner] = useState<LeitnerState>(() => loadLeitnerState());
  const [topicId, setTopicId] = useState<string>(TOPICS[0].id);
  const [mode, setMode] = useState<StudyMode>('due');
  const [speed, setSpeed] = useState<SpeechSpeed>('normal');
  const [flipped, setFlipped] = useState(false);
  const [deckIds, setDeckIds] = useState<string[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<string>('');
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionKnown, setSessionKnown] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const audioSupported = useMemo(() => canSpeak(), []);
  const rate = speed === 'slow' ? 0.65 : 1;

  const topicCards = useMemo(() => getCardsForTopic(topicId), [topicId]);
  const dueCardsInTopic = useMemo(() => getDueCards(topicCards, leitner, today), [topicCards, leitner, today]);
  const boxCounts = useMemo(() => getBoxCounts(topicCards, leitner), [topicCards, leitner]);

  const cardById = useMemo(() => {
    const map = new Map<string, Flashcard>();
    for (const c of FLASHCARDS) map.set(c.id, c);
    return map;
  }, []);

  const buildDeck = useCallback(
    (targetTopic: string, targetMode: StudyMode, currentLeitner: LeitnerState, doShuffle = false) => {
      const cards = getCardsForTopic(targetTopic);
      const base = targetMode === 'due' ? getDueCards(cards, currentLeitner, today) : cards;
      const list = doShuffle ? shuffleCards(base) : base;
      setDeckIds(list.map((c) => c.id));
      setCardIndex(0);
      setFlipped(false);
      setFeedback('');
    },
    [today],
  );

  // Initialize deck on first mount
  useEffect(() => {
    buildDeck(TOPICS[0].id, 'due', leitner, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeDeck = useMemo(
    () => deckIds.map((id) => cardById.get(id)).filter((c): c is Flashcard => Boolean(c)),
    [deckIds, cardById],
  );

  const currentCard: Flashcard | null = activeDeck[cardIndex] ?? null;
  const currentProgress = currentCard ? leitner[currentCard.id] : undefined;
  const currentBox: LeitnerBox = currentProgress?.box ?? 1;

  const handleSelectTopic = (nextTopic: string) => {
    setTopicId(nextTopic);
    setConfirmReset(false);
    buildDeck(nextTopic, mode, leitner, false);
  };

  const handleSelectMode = (nextMode: StudyMode) => {
    setMode(nextMode);
    if (nextMode !== 'list') {
      buildDeck(topicId, nextMode, leitner, false);
    }
  };

  const handleShuffle = () => {
    buildDeck(topicId, mode, leitner, true);
    setFeedback('تم خلط البطاقات بترتيب عشوائي جديد.');
  };

  const handlePronounce = useCallback(
    (text: string) => {
      if (!audioSupported) return;
      speak(text, rate);
    },
    [audioSupported, rate],
  );

  const handleAnswer = useCallback(
    (remembered: boolean) => {
      if (!currentCard) return;
      practice.selfRated(currentCard.id, remembered);
      const updatedProgress = reviewCard(leitner[currentCard.id], remembered, today);
      const nextState: LeitnerState = { ...leitner, [currentCard.id]: updatedProgress };
      setLeitner(nextState);
      saveLeitnerState(nextState);
      setSessionReviewed((n) => n + 1);
      if (remembered) setSessionKnown((n) => n + 1);

      if (remembered) {
        setFeedback(
          `أحسنت! انتقلت «${currentCard.word}» إلى الصندوق ${updatedProgress.box} (المراجعة القادمة: ${formatDueArabic(updatedProgress, today)}).`,
        );
      } else {
        setFeedback(`عادت «${currentCard.word}» إلى الصندوق 1 وستظهر مجدداً لتثبيتها.`);
      }

      if (mode === 'due') {
        setDeckIds((prev) => {
          const rest = prev.filter((_, idx) => idx !== cardIndex);
          // Re-queue forgotten card at the end of the session so the learner gets another chance
          return remembered ? rest : [...rest, currentCard.id];
        });
        setCardIndex((prev) => {
          const remainingCount = remembered ? activeDeck.length - 1 : activeDeck.length;
          return prev >= remainingCount ? 0 : prev;
        });
      } else {
        setCardIndex((prev) => (activeDeck.length > 0 ? (prev + 1) % activeDeck.length : 0));
      }
      setFlipped(false);
    },
    [activeDeck.length, cardIndex, currentCard, leitner, mode, practice, today],
  );

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const nextState: LeitnerState = { ...leitner };
    for (const c of topicCards) {
      delete nextState[c.id];
    }
    setLeitner(nextState);
    saveLeitnerState(nextState);
    setConfirmReset(false);
    setSessionReviewed(0);
    setSessionKnown(0);
    buildDeck(topicId, mode, nextState, false);
    setFeedback('تم تصفير تقدم البطاقات في القسم المختار.');
  };

  // Keyboard support for studying cards
  useEffect(() => {
    if (mode === 'list' || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === '1' && flipped) {
        e.preventDefault();
        handleAnswer(false);
      } else if (e.key === '2' && flipped) {
        e.preventDefault();
        handleAnswer(true);
      } else if ((e.key === 's' || e.key === 'S') && audioSupported) {
        e.preventDefault();
        handlePronounce(flipped ? currentCard.example : currentCard.word);
      } else if (mode === 'browse' && e.key === 'ArrowLeft' && activeDeck.length > 1) {
        e.preventDefault();
        setFlipped(false);
        setCardIndex((i) => (i + 1) % activeDeck.length);
      } else if (mode === 'browse' && e.key === 'ArrowRight' && activeDeck.length > 1) {
        e.preventDefault();
        setFlipped(false);
        setCardIndex((i) => (i - 1 + activeDeck.length) % activeDeck.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDeck.length, audioSupported, currentCard, flipped, handleAnswer, handlePronounce, mode]);

  const filteredListCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return topicCards;
    return topicCards.filter(
      (c) =>
        c.word.toLowerCase().includes(q) ||
        c.ar.includes(q) ||
        c.example.toLowerCase().includes(q),
    );
  }, [searchQuery, topicCards]);

  const masteredCount = boxCounts[4] + boxCounts[5];
  const masteryPct = topicCards.length > 0 ? (masteredCount / topicCards.length) * 100 : 0;

  const activeTopicMeta = TOPICS.find((t) => t.id === topicId);

  const topicDueCounts = useMemo(() => {
    const map: Record<string, number> = { all: getDueCards(FLASHCARDS, leitner, today).length };
    for (const t of TOPICS) {
      map[t.id] = getDueCards(getCardsForTopic(t.id), leitner, today).length;
    }
    return map;
  }, [leitner, today]);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وضع المراجعة">
            <div className="space-y-3">
              <LabChoice
                label="اختر وضع دراسة المفردات"
                value={mode}
                onChange={handleSelectMode}
                options={[
                  { id: 'due', label: `المستحقة (${dueCardsInTopic.length})` },
                  { id: 'browse', label: 'كل البطاقات' },
                  { id: 'list', label: 'قائمة الكلمات' },
                ]}
              />
              {audioSupported ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">سرعة النطق</div>
                  <LabChoice
                    label="اختر سرعة النطق الإنجليزي"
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
                  <span>النطق الصوتي غير متاح في هذا المتصفح حالياً، ويمكنك استخدام البطاقات والمراجعة المتباعدة بشكل كامل.</span>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="المواضيع (10 مواضيع · 120 كلمة)">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1" role="radiogroup" aria-label="اختر موضوع المفردات">
              <button
                type="button"
                role="radio"
                aria-checked={topicId === 'all'}
                onClick={() => handleSelectTopic('all')}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-right text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  topicId === 'all'
                    ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-background text-foreground hover:border-primary/40'
                }`}
              >
                <span>جميع المواضيع (120)</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                    topicId === 'all' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-accent text-accent-foreground'
                  }`}
                >
                  {topicDueCounts.all}
                </span>
              </button>

              {TOPICS.map((t) => {
                const selected = topicId === t.id;
                const due = topicDueCounts[t.id] ?? 0;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectTopic(t.id)}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-right text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected
                        ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-background text-foreground hover:border-primary/40'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{t.titleAr}</span>
                      <span
                        className={`block truncate text-[10px] ${
                          selected ? 'text-primary-foreground/80' : 'text-muted-foreground'
                        }`}
                        dir="ltr"
                        lang="en"
                      >
                        {t.titleEn}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                        selected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : due === 0
                            ? 'bg-success/15 text-success'
                            : 'bg-accent text-accent-foreground'
                      }`}
                    >
                      {due === 0 ? 'مكتمل' : due}
                    </span>
                  </button>
                );
              })}
            </div>
          </LabPanel>

          <LabPanel title="أدوات الجلسة">
            <div className="flex flex-wrap gap-2">
              {mode !== 'list' && (
                <Button type="button" variant="outline" size="sm" onClick={handleShuffle} className="gap-1.5">
                  <Shuffle className="h-3.5 w-3.5" aria-hidden />
                  خلط البطاقات
                </Button>
              )}
              <Button
                type="button"
                variant={confirmReset ? 'destructive' : 'outline'}
                size="sm"
                onClick={handleResetProgress}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                {confirmReset ? 'تأكيد التصفير' : 'تصفير التقدم'}
              </Button>
              {confirmReset && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </Button>
              )}
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
              اختصارات لوحة المفاتيح: المسافة لقلب البطاقة، <span className="font-mono" dir="ltr">1</span> لم أتذكر،{' '}
              <span className="font-mono" dir="ltr">2</span> تذكرت،{' '}
              <span className="font-mono" dir="ltr">S</span> للنطق.
            </p>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {/* Header & Leitner distribution */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-foreground">
                {activeTopicMeta ? activeTopicMeta.titleAr : 'جميع المواضيع'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {activeTopicMeta ? activeTopicMeta.descriptionAr : 'مراجعة شاملة لمئة وعشرين مفردة إنجليزية في عشرة مواضيع'}
              </p>
            </div>
            {mode !== 'list' && activeDeck.length > 0 && (
              <span className="rounded-full border border-border bg-card px-3 py-1 font-mono text-xs font-bold text-foreground">
                {cardIndex + 1} / {activeDeck.length}
              </span>
            )}
          </div>

          {/* Leitner Boxes SVG overview */}
          <div className="rounded-2xl border border-border bg-card p-3">
            <LeitnerBoxesSvg
              counts={boxCounts}
              total={topicCards.length}
              activeBox={mode !== 'list' && currentCard ? currentBox : undefined}
            />
          </div>

          {mode === 'list' ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor={searchId} className="text-xs font-bold text-foreground">
                  ابحث في كلمات الموضوع (بالعربية أو الإنجليزية)
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    id={searchId}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="اكتب كلمة إنجليزية أو معناها العربي..."
                    className="pr-9"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {filteredListCards.map((card) => {
                  const prog = leitner[card.id];
                  const box = prog?.box ?? 1;
                  return (
                    <div
                      key={card.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-base font-black text-foreground" dir="ltr" lang="en">
                              {card.word}
                            </span>
                            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                              {POS_AR[card.pos]}
                            </span>
                          </div>
                          <div className="mt-0.5 text-sm font-bold text-primary">{card.ar}</div>
                        </div>
                        {audioSupported && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 shrink-0 rounded-full"
                            onClick={() => handlePronounce(card.word)}
                            aria-label={`نطق كلمة ${card.word}`}
                          >
                            <Volume2 className="h-4 w-4" aria-hidden />
                          </Button>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground" dir="ltr" lang="en">
                        {card.example}
                      </p>
                      <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 font-bold">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: BOX_COLORS[box] }}
                            aria-hidden
                          />
                          {BOX_LABELS[box]}
                        </span>
                        <span>{formatDueArabic(prog, today)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              {filteredListCards.length === 0 && (
                <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                  لا توجد كلمات تطابق عبارة البحث.
                </p>
              )}
            </div>
          ) : currentCard ? (
            <div className="space-y-4">
              {/* Flip Card */}
              <div className="rounded-3xl border-2 border-border bg-card p-5 shadow-sm transition-colors motion-reduce:transition-none sm:p-7">
                {/* Card top strip */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-bold text-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: BOX_COLORS[currentBox] }}
                        aria-hidden
                      />
                      {BOX_LABELS[currentBox]}
                    </span>
                    <span className="rounded-full bg-accent px-2.5 py-1 font-bold text-accent-foreground">
                      {POS_AR[currentCard.pos]} · <span dir="ltr" lang="en">{currentCard.pos}</span>
                    </span>
                    <span className="text-muted-foreground">{formatDueArabic(currentProgress, today)}</span>
                  </div>

                  {audioSupported && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePronounce(currentCard.word)}
                      className="gap-1.5 rounded-full"
                      aria-label={`استمع لنطق كلمة ${currentCard.word}`}
                    >
                      <Volume2 className="h-4 w-4 text-primary" aria-hidden />
                      نطق الكلمة
                    </Button>
                  )}
                </div>

                {/* Clickable Flip Area */}
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  aria-pressed={flipped}
                  className="w-full rounded-2xl border border-dashed border-border bg-background/70 px-4 py-8 text-center transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none sm:px-8 sm:py-10"
                >
                  <div className="text-3xl font-black tracking-tight text-foreground sm:text-4xl" dir="ltr" lang="en">
                    {currentCard.word}
                  </div>

                  {!flipped ? (
                    <p className="mt-4 text-xs font-bold text-muted-foreground">
                      اضغط هنا (أو على زر المسافة) لقلب البطاقة ورؤية المعنى والمثال
                    </p>
                  ) : (
                    <div className="mt-5 space-y-4 border-t border-border pt-5">
                      <div className="text-2xl font-black text-primary">{currentCard.ar}</div>
                      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-3.5 text-right">
                        <div className="text-[11px] font-bold text-muted-foreground">مثال في جملة:</div>
                        <p className="mt-1 text-left text-sm font-bold leading-relaxed text-foreground sm:text-base" dir="ltr" lang="en">
                          {currentCard.example}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{currentCard.exampleAr}</p>
                      </div>
                    </div>
                  )}
                </button>

                {/* Example audio button when flipped */}
                {flipped && audioSupported && (
                  <div className="mt-3 flex justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePronounce(currentCard.example)}
                      className="gap-1.5 text-xs text-primary"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden />
                      استمع للمثال كاملاً
                    </Button>
                  </div>
                )}

                {/* Rating or Flip controls */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {!flipped ? (
                    <Button type="button" onClick={() => setFlipped(true)} className="min-w-[180px]">
                      اقلب البطاقة
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleAnswer(false)}
                        className="min-w-[155px] gap-2 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <XCircle className="h-4 w-4" aria-hidden />
                        لم أتذكرها (صندوق 1)
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleAnswer(true)}
                        className="min-w-[155px] gap-2 bg-success text-primary-foreground hover:bg-success/90"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                        تذكرتها (صندوق {Math.min(5, currentBox + 1)})
                      </Button>
                    </>
                  )}
                </div>

                {/* Prev / Next in browse mode */}
                {mode === 'browse' && activeDeck.length > 1 && (
                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((i) => (i - 1 + activeDeck.length) % activeDeck.length);
                      }}
                      className="gap-1"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                      السابقة
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((i) => (i + 1) % activeDeck.length);
                      }}
                      className="gap-1"
                    >
                      التالية
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                )}
              </div>

              {/* Live feedback strip */}
              <div
                aria-live="polite"
                className="min-h-[2.25rem] rounded-2xl border border-border bg-accent/35 px-4 py-2 text-xs font-bold text-foreground"
              >
                {feedback || 'اقلب البطاقة وقيّم تذكّرك للمفردة لينقلها نظام لايتنر إلى الصندوق المناسب.'}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-success/40 bg-success/10 p-6 text-center sm:p-8" aria-live="polite">
              <Sparkles className="mx-auto h-9 w-9 text-success" aria-hidden />
              <h3 className="mt-3 text-lg font-black text-foreground">أنهيت جميع البطاقات المستحقة اليوم!</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                عمل رائع! ستعود البطاقات للمراجعة تلقائياً في مواعيدها المجدولة حسب صندوق كل كلمة.
              </p>
              {sessionReviewed > 0 && (
                <p className="mt-2 text-xs font-bold text-success">
                  راجعت {sessionReviewed} بطاقة في هذه الجلسة، وتذكّرت {sessionKnown} منها بنجاح.
                </p>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={() => handleSelectMode('browse')}>
                  استعراض كل بطاقات الموضوع
                </Button>
                <Button type="button" variant="outline" onClick={() => handleSelectTopic('all')}>
                  مراجعة باقي المواضيع ({topicDueCounts.all} مستحقة)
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
              { label: 'بطاقات القسم', value: String(topicCards.length) },
              { label: 'المستحقة اليوم', value: String(dueCardsInTopic.length), tone: dueCardsInTopic.length > 0 ? 'warning' : 'success' },
              { label: 'المتقنة (صندوق 4–5)', value: String(masteredCount), tone: 'gold' },
              { label: 'نسبة الإتقان', value: `${fmt(masteryPct, 0)}%`, tone: 'success' },
            ]}
          />
          <LabLaw
            title="نظام لايتنر للتكرار المتباعد (Leitner Spaced Repetition)"
            formulas={['Box 1 → 1d', 'Box 2 → 2d', 'Box 3 → 4d', 'Box 4 → 8d', 'Box 5 → 16d']}
            note="الكلمة التي تتذكرها ترتقي إلى الصندوق الأعلى فتتباعد مراجعتها تلقائياً، أما الكلمة التي تنساها فتعود إلى الصندوق الأول لتتدرب عليها أكثر. يُحفظ تقدّمك محلياً على جهازك فقط."
          />
        </>
      }
    />
  );
};

export default FlashcardsLab;
