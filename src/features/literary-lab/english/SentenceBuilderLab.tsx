import React, { useMemo, useState } from 'react';
import {
  Blocks,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Trash2,
  Undo2,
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
  BUILDER_LEVELS,
  SENTENCE_ITEMS,
  checkSentenceOrder,
  formatSentence,
  getLevelMeta,
  getNextHintToken,
  getSentencesByLevel,
  normalizeToken,
  scrambleIndices,
  type BuilderLevel,
  type SentenceItem,
} from './sentenceBuilder';

const STORAGE_KEY = 'afaq-sentence-builder';
const VALID_IDS = new Set(SENTENCE_ITEMS.map((s) => s.id));

function loadSolvedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && VALID_IDS.has(id));
  } catch {
    return [];
  }
}

function saveSolvedIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

type CheckState =
  | { status: 'idle' }
  | { status: 'correct'; matchedOrderIndex: number }
  | { status: 'wrong'; matchingPrefixLength: number }
  | { status: 'revealed' };

function initSentenceState(item: SentenceItem) {
  return {
    bankOrder: scrambleIndices(item.tokens, item.validOrders),
    placedIndices: [] as number[],
    check: { status: 'idle' } as CheckState,
    hintMessage: null as string | null,
  };
}

const SentenceBuilderLab: React.FC = () => {
  const practice = useToolPractice();
  const [level, setLevel] = useState<BuilderLevel>('beginner');
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => loadSolvedIds());
  const [attempts, setAttempts] = useState(0);

  const levelSentences = useMemo(() => getSentencesByLevel(level), [level]);
  const currentItem = levelSentences[sentenceIndex] ?? levelSentences[0];
  const levelMeta = useMemo(() => getLevelMeta(level), [level]);
  const speechAvailable = useMemo(() => canSpeak(), []);

  const [puzzle, setPuzzle] = useState(() => initSentenceState(getSentencesByLevel('beginner')[0]));

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const levelSolvedCount = useMemo(
    () => levelSentences.filter((s) => solvedSet.has(s.id)).length,
    [levelSentences, solvedSet],
  );

  const placedSet = useMemo(() => new Set(puzzle.placedIndices), [puzzle.placedIndices]);
  const placedTokens = useMemo(
    () => puzzle.placedIndices.map((idx) => currentItem.tokens[idx]),
    [puzzle.placedIndices, currentItem.tokens],
  );

  const loadItem = (item: SentenceItem) => {
    setPuzzle(initSentenceState(item));
  };

  const handleLevelChange = (nextLevel: BuilderLevel) => {
    const list = getSentencesByLevel(nextLevel);
    setLevel(nextLevel);
    setSentenceIndex(0);
    if (list[0]) loadItem(list[0]);
  };

  const handleSelectSentence = (idx: number) => {
    const target = levelSentences[idx];
    if (!target) return;
    setSentenceIndex(idx);
    loadItem(target);
  };

  const handleTapBankWord = (tokenIndex: number) => {
    if (placedSet.has(tokenIndex)) return;
    setPuzzle((prev) => ({
      ...prev,
      placedIndices: [...prev.placedIndices, tokenIndex],
      check: prev.check.status === 'wrong' ? { status: 'idle' } : prev.check,
      hintMessage: null,
    }));
  };

  const handleRemovePlaced = (positionInPlaced: number) => {
    if (puzzle.check.status === 'correct') return;
    setPuzzle((prev) => ({
      ...prev,
      placedIndices: prev.placedIndices.filter((_, i) => i !== positionInPlaced),
      check: { status: 'idle' },
      hintMessage: null,
    }));
  };

  const handleUndo = () => {
    if (puzzle.placedIndices.length === 0) return;
    setPuzzle((prev) => ({
      ...prev,
      placedIndices: prev.placedIndices.slice(0, -1),
      check: { status: 'idle' },
      hintMessage: null,
    }));
  };

  const handleClear = () => {
    setPuzzle((prev) => ({
      ...prev,
      placedIndices: [],
      check: { status: 'idle' },
      hintMessage: null,
    }));
  };

  const handleRescramble = () => {
    setPuzzle(initSentenceState(currentItem));
  };

  const handleHint = () => {
    const nextWord = getNextHintToken(placedTokens, currentItem);
    if (!nextWord) return;
    practice.skip(currentItem.id);
    // Check if the current prefix has a mistake before giving the next token
    const check = checkSentenceOrder(placedTokens, currentItem);
    if (check.matchingPrefixLength < placedTokens.length) {
      setPuzzle((prev) => ({
        ...prev,
        hintMessage: `هناك كلمة في غير موضعها بدءاً من الموضع رقم ${check.matchingPrefixLength + 1}. اضغط عليها لإزالتها ثم أكمل.`,
      }));
      return;
    }

    // Find an unused token index matching nextWord
    const targetIdx = puzzle.bankOrder.find(
      (idx) => !placedSet.has(idx) && normalizeToken(currentItem.tokens[idx]) === normalizeToken(nextWord),
    );
    if (targetIdx !== undefined) {
      setPuzzle((prev) => ({
        ...prev,
        placedIndices: [...prev.placedIndices, targetIdx],
        check: { status: 'idle' },
        hintMessage: `تلميح: أضفنا الكلمة التالية (${currentItem.tokens[targetIdx]}).`,
      }));
    }
  };

  const handleCheck = () => {
    if (placedTokens.length !== currentItem.tokens.length) return;
    setAttempts((a) => a + 1);
    const res = checkSentenceOrder(placedTokens, currentItem);
    practice.attempt(currentItem.id, res.correct);
    if (res.correct) {
      setPuzzle((prev) => ({
        ...prev,
        check: { status: 'correct', matchedOrderIndex: res.matchedOrderIndex },
        hintMessage: null,
      }));
      if (!solvedSet.has(currentItem.id)) {
        const nextSolved = [...solvedIds, currentItem.id];
        setSolvedIds(nextSolved);
        saveSolvedIds(nextSolved);
      }
    } else {
      setPuzzle((prev) => ({
        ...prev,
        check: { status: 'wrong', matchingPrefixLength: res.matchingPrefixLength },
        hintMessage: null,
      }));
    }
  };

  const handleReveal = () => {
    practice.skip(currentItem.id);
    // Map canonical order back to distinct token indices
    const used = new Set<number>();
    const canonicalIndices: number[] = [];
    for (const word of currentItem.validOrders[0]) {
      const idx = currentItem.tokens.findIndex(
        (t, i) => !used.has(i) && normalizeToken(t) === normalizeToken(word),
      );
      if (idx !== -1) {
        used.add(idx);
        canonicalIndices.push(idx);
      }
    }
    setPuzzle((prev) => ({
      ...prev,
      placedIndices: canonicalIndices,
      check: { status: 'revealed' },
      hintMessage: null,
    }));
  };

  const handleResetProgress = () => {
    const remaining = solvedIds.filter((id) => !levelSentences.some((s) => s.id === id));
    setSolvedIds(remaining);
    saveSolvedIds(remaining);
  };

  const isComplete = placedTokens.length === currentItem.tokens.length;
  const showRule = puzzle.check.status === 'correct' || puzzle.check.status === 'revealed';
  const assembledText = formatSentence(placedTokens, currentItem.punctuation);

  // SVG slot bar metrics
  const slotCount = currentItem.tokens.length;
  const svgW = 640;
  const gap = 8;
  const padX = 16;
  const slotW = (svgW - padX * 2 - gap * (slotCount - 1)) / Math.max(1, slotCount);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اختر المستوى">
            <div className="space-y-2.5">
              <LabChoice
                label="مستوى صعوبة الجمل"
                value={level}
                onChange={handleLevelChange}
                options={BUILDER_LEVELS.map((l) => ({ id: l.id, label: l.labelAr }))}
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>مناسب لـ: {levelMeta.gradesAr}</span>
                <span className="font-bold text-primary">
                  {levelSolvedCount} / {levelSentences.length} مكتملة
                </span>
              </div>
            </div>
          </LabPanel>

          <LabPanel title={`الجمل في ${levelMeta.labelAr} (${sentenceIndex + 1}/${levelSentences.length})`}>
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="اختيار رقم الجملة">
                {levelSentences.map((item, idx) => {
                  const isSolved = solvedSet.has(item.id);
                  const isActive = idx === sentenceIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSentence(idx)}
                      aria-label={`الجملة ${idx + 1}${isSolved ? ' (محلولة)' : ''}`}
                      aria-current={isActive ? 'step' : undefined}
                      className={cn(
                        'flex h-9 items-center justify-center gap-1 rounded-xl border text-xs font-black transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isActive && 'ring-2 ring-primary ring-offset-1 ring-offset-card',
                        isSolved
                          ? 'border-success/50 bg-success/15 text-success'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <span>{idx + 1}</span>
                      {isSolved && <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={sentenceIndex === 0}
                  onClick={() => handleSelectSentence(sentenceIndex - 1)}
                  className="gap-1"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                  السابقة
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={sentenceIndex >= levelSentences.length - 1}
                  onClick={() => handleSelectSentence(sentenceIndex + 1)}
                  className="gap-1"
                >
                  التالية
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </Button>
              </div>

              {levelSolvedCount > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleResetProgress}
                  className="w-full gap-1.5 text-xs text-muted-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  مسح تقدّم هذا المستوى
                </Button>
              )}
            </div>
          </LabPanel>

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
          {/* Header + Arabic Prompt */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Blocks className="h-4 w-4 text-primary" aria-hidden />
                <h2 className="text-sm font-black text-foreground">
                  رتّب الكلمات لتكوين الجملة الصحيحة ({sentenceIndex + 1} / {levelSentences.length})
                </h2>
              </div>
              {currentItem.validOrders.length > 1 && (
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                  تقبل {currentItem.validOrders.length} ترتيبات صحيحة
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="text-[11px] font-bold text-muted-foreground">المعنى المطلوب بالعربية:</div>
              <p className="mt-1 text-sm font-black text-foreground sm:text-base">{currentItem.arMeaning}</p>
            </div>
          </div>

          {/* SVG Slot Progress Diagram */}
          <svg
            viewBox={`0 0 ${svgW} 52`}
            className="block h-auto w-full rounded-2xl border border-border bg-card"
            role="img"
            aria-label={`شريط مواضع الكلمات: تم وضع ${placedTokens.length} من أصل ${slotCount} كلمات`}
          >
            {Array.from({ length: slotCount }, (_, i) => {
              const filled = i < placedTokens.length;
              const x = padX + i * (slotW + gap);
              let fillColor = 'hsl(var(--muted))';
              if (puzzle.check.status === 'correct') fillColor = 'hsl(var(--success))';
              else if (puzzle.check.status === 'wrong') {
                fillColor = i < puzzle.check.matchingPrefixLength ? 'hsl(var(--success))' : 'hsl(var(--destructive))';
              } else if (filled) {
                fillColor = 'hsl(var(--primary))';
              }
              return (
                <g key={`slot-${i}`}>
                  <rect x={x} y={12} width={slotW} height={14} rx={7} style={{ fill: fillColor }} />
                  <text x={x + slotW / 2} y={42} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px] font-bold">
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Answer Strip (Tap placed words to return them) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>جملتك (اضغط على أي كلمة لإعادتها):</span>
              <span className="font-mono" dir="ltr">
                {placedTokens.length}/{currentItem.tokens.length}
              </span>
            </div>

            <div
              dir="ltr"
              lang="en"
              className={cn(
                'flex min-h-[4.5rem] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3.5 transition motion-reduce:transition-none',
                puzzle.check.status === 'correct' && 'border-success bg-success/10',
                puzzle.check.status === 'wrong' && 'border-destructive bg-destructive/10',
                puzzle.check.status === 'revealed' && 'border-gold bg-accent/40',
                puzzle.check.status === 'idle' && 'border-border bg-card',
              )}
            >
              {puzzle.placedIndices.length === 0 ? (
                <span dir="rtl" className="w-full text-center text-xs font-semibold text-muted-foreground">
                  اضغط على الكلمات في الأسفل بالترتيب الصحيح لبناء الجملة هنا...
                </span>
              ) : (
                <>
                  {puzzle.placedIndices.map((tokenIdx, pos) => {
                    const raw = currentItem.tokens[tokenIdx];
                    const display = pos === 0 ? raw.charAt(0).toUpperCase() + raw.slice(1) : raw;
                    return (
                      <button
                        key={`placed-${tokenIdx}-${pos}`}
                        type="button"
                        onClick={() => handleRemovePlaced(pos)}
                        disabled={puzzle.check.status === 'correct'}
                        aria-label={`أزل كلمة ${display} من الجملة`}
                        className={cn(
                          'min-h-[2.25rem] rounded-xl border px-3 py-1.5 text-sm font-bold shadow-sm transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          puzzle.check.status === 'correct'
                            ? 'border-success/50 bg-card text-success'
                            : 'border-primary/40 bg-primary/10 text-foreground hover:border-destructive hover:bg-destructive/10',
                        )}
                      >
                        {display}
                      </button>
                    );
                  })}
                  <span className="px-1 font-mono text-lg font-black text-muted-foreground" aria-hidden>
                    {currentItem.punctuation}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Scrambled Word Bank */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-muted-foreground">الكلمات المبعثرة (اضغط لوضعها في الجملة):</div>
            <div dir="ltr" lang="en" className="flex flex-wrap gap-2 rounded-2xl border border-border bg-muted/40 p-3.5">
              {puzzle.bankOrder.map((tokenIdx) => {
                const used = placedSet.has(tokenIdx);
                const word = currentItem.tokens[tokenIdx];
                return (
                  <button
                    key={`bank-${tokenIdx}`}
                    type="button"
                    disabled={used}
                    onClick={() => handleTapBankWord(tokenIdx)}
                    aria-label={`أضف كلمة ${word}`}
                    className={cn(
                      'min-h-[2.5rem] rounded-xl border px-3.5 py-2 text-sm font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      used
                        ? 'border-dashed border-border bg-background/40 text-muted-foreground/30'
                        : 'border-border bg-card text-foreground shadow-sm hover:border-primary hover:bg-accent/50 active:scale-95',
                    )}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={handleCheck}
              disabled={!isComplete || puzzle.check.status === 'correct'}
              className="gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              تحقّق من الترتيب
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleUndo}
              disabled={puzzle.placedIndices.length === 0 || puzzle.check.status === 'correct'}
              className="gap-1.5"
            >
              <Undo2 className="h-4 w-4" aria-hidden />
              تراجع
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleClear}
              disabled={puzzle.placedIndices.length === 0 || puzzle.check.status === 'correct'}
              className="gap-1.5"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              مسح
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleHint}
              disabled={isComplete || puzzle.check.status === 'correct'}
              className="gap-1.5"
            >
              <Lightbulb className="h-4 w-4" aria-hidden />
              تلميح
            </Button>
            <Button type="button" variant="outline" onClick={handleRescramble} className="gap-1.5">
              <Shuffle className="h-4 w-4" aria-hidden />
              إعادة خلط
            </Button>
            {puzzle.check.status !== 'correct' && (
              <Button type="button" variant="ghost" onClick={handleReveal} className="gap-1.5 text-muted-foreground">
                <Eye className="h-4 w-4" aria-hidden />
                أظهر الحل
              </Button>
            )}
          </div>

          {/* Feedback & Arabic Rule Explanation */}
          <div aria-live="polite" className="space-y-3">
            {puzzle.hintMessage && (
              <div className="rounded-2xl border border-gold/50 bg-accent/50 px-4 py-3 text-xs font-bold text-accent-foreground">
                {puzzle.hintMessage}
              </div>
            )}

            {puzzle.check.status === 'wrong' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-4">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
                <div className="space-y-1">
                  <div className="text-sm font-black text-destructive">الترتيب غير صحيح بعد — حاول مجدداً!</div>
                  <p className="text-xs leading-relaxed text-foreground">
                    {puzzle.check.matchingPrefixLength > 0
                      ? `أول ${puzzle.check.matchingPrefixLength} ${puzzle.check.matchingPrefixLength === 1 ? 'كلمة صحيحة' : 'كلمات صحيحة'} في موضعها (المظلّلة بالأخضر في الشريط). راجع الكلمات التي تليها أو استخدم «تلميح».`
                      : 'ابدأ بالتفكير في الفاعل أو أداة السؤال أولاً، ثم الفعل، ثم بقية الجملة.'}
                  </p>
                </div>
              </div>
            )}

            {showRule && (
              <div
                className={cn(
                  'space-y-3 rounded-2xl border p-4',
                  puzzle.check.status === 'correct'
                    ? 'border-success/40 bg-success/10'
                    : 'border-border bg-card',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={cn('h-5 w-5 shrink-0', puzzle.check.status === 'correct' ? 'text-success' : 'text-primary')}
                      aria-hidden
                    />
                    <span className={cn('text-sm font-black', puzzle.check.status === 'correct' ? 'text-success' : 'text-foreground')}>
                      {puzzle.check.status === 'correct' ? 'أحسنت! ترتيب الجملة صحيح تماماً.' : 'الحل الصحيح:'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() => speak(assembledText, 0.92)}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-primary hover:bg-accent"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden />
                        استمع للجملة
                      </button>
                    )}
                    {sentenceIndex < levelSentences.length - 1 && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSelectSentence(sentenceIndex + 1)}
                        className="h-7 gap-1 px-3 text-xs"
                      >
                        الجملة التالية
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    )}
                  </div>
                </div>

                <p dir="ltr" lang="en" className="rounded-xl bg-card px-3.5 py-2.5 font-mono text-sm font-black text-foreground shadow-sm">
                  {assembledText}
                </p>

                {currentItem.validOrders.length > 1 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-black text-muted-foreground">جميع الترتيبات المقبولة لهذه الجملة:</div>
                    <ul className="space-y-1" dir="ltr" lang="en">
                      {currentItem.validOrders.map((order, oi) => (
                        <li key={`vo-${oi}`} className="text-xs font-semibold text-foreground/90">
                          • {formatSentence(order, currentItem.punctuation)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="border-t border-border/70 pt-2.5">
                  <div className="text-xs font-black text-primary">قاعدة الترتيب: {currentItem.ruleTitleAr}</div>
                  <p className="mt-1 text-xs leading-relaxed text-foreground">{currentItem.ruleExplanationAr}</p>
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
              { label: 'المستوى', value: level === 'beginner' ? '1' : level === 'intermediate' ? '2' : '3' },
              { label: 'مكتمل بالمستوى', value: `${levelSolvedCount}/${levelSentences.length}`, tone: 'success' },
              { label: 'إجمالي المكتمل', value: `${solvedIds.length}/${SENTENCE_ITEMS.length}`, tone: 'gold' },
              { label: 'عدد المحاولات', value: String(attempts), tone: 'primary' },
            ]}
          />
          <LabLaw
            title={showRule ? `قاعدة هذه الجملة — ${currentItem.ruleTitleAr}` : `قواعد ترتيب الجملة — ${levelMeta.labelAr}`}
            formulas={showRule ? [currentItem.formula] : levelMeta.defaultFormulas}
            note={showRule ? currentItem.ruleExplanationAr : levelMeta.defaultNoteAr}
          />
        </>
      }
    />
  );
};

export default SentenceBuilderLab;
