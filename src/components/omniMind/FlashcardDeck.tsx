import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, ChevronLeft, ChevronRight, ClipboardCheck, FileText, Grid3x3, Layers, Lightbulb, Loader2, Printer, RotateCcw, Shuffle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { cleanScientificText as clean } from '@/lib/text/cleanScientificText';
import { deckApi, type Deck, type Flashcard } from './api';

type SourceRef = { bookId: string; bookTitle: string; pageNumber: number | null };

const KIND_AR: Record<string, string> = {
  term: 'مصطلح', concept: 'مفهوم', formula: 'معادلة', law: 'قانون', example: 'مثال', date: 'تاريخ', person: 'شخصية', other: 'بطاقة',
};

const cardsAr = (n: number) => (n === 1 ? 'بطاقة واحدة' : n === 2 ? 'بطاقتان' : n <= 10 ? `${n} بطاقات` : `${n} بطاقة`);

const shuffled = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A printable sheet (the browser's «Save as PDF» makes the PDF): every card as a front | back row. */
function printDeck(deck: Deck) {
  const w = window.open('', '_blank');
  if (!w) return false;
  const rows = deck.cards.map((c, i) => `
    <div class="card">
      <div class="side front"><span class="n">${i + 1}</span><span class="kind">${esc(KIND_AR[c.kind] ?? 'بطاقة')}</span><p>${esc(clean(c.front))}</p></div>
      <div class="side back"><p>${esc(clean(c.back))}</p>${c.example ? `<p class="ex">${esc(clean(c.example))}</p>` : ''}${c.page ? `<span class="pg">${esc(c.bookTitle ?? '')} — ص${c.page}</span>` : ''}</div>
    </div>`).join('');
  // a document of its own (printed / saved as PDF), so its colours are literal like the other exports
  w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(deck.title)}</title>
<style>
  *{box-sizing:border-box} body{font-family:'Segoe UI',Tahoma,'Geeza Pro',sans-serif;margin:24px;color:#0f172a}
  h1{font-size:20px;margin:0 0 4px} .sub{color:#64748b;font-size:12px;margin-bottom:18px}
  .card{display:grid;grid-template-columns:1fr 1fr;border:1.5px dashed #94a3b8;border-radius:14px;margin-bottom:12px;break-inside:avoid;overflow:hidden}
  .side{padding:16px 18px;min-height:110px;position:relative} .front{background:#f0fdfa;border-left:1.5px dashed #94a3b8}
  .front p{font-size:17px;font-weight:700;margin:18px 0 0} .back p{font-size:14px;line-height:1.7;margin:0}
  .ex{margin-top:8px!important;padding:6px 10px;background:#f1f5f9;border-radius:8px;font-size:13px!important}
  .n{position:absolute;top:10px;left:12px;color:#94a3b8;font-size:11px} .kind{font-size:11px;color:#0d9488;font-weight:700}
  .pg{display:block;margin-top:8px;font-size:11px;color:#64748b}
  @media print{body{margin:10mm} .card{margin-bottom:8px}}
</style></head><body><h1>${esc(deck.title)}</h1><div class="sub">${cardsAr(deck.cards.length)} · قصّ على الخط المتقطّع واطوِ البطاقة من النصف</div>${rows}
<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`);
  w.document.close();
  return true;
}

/** «بطاقات تعليمية»: a 3D flip card per term, «عرفتها / راجعها لاحقاً» piles, a review round of the
 * missed ones, a grid of all cards, and a printable sheet. Progress (which cards are known) is saved. */
export function FlashcardDeck({
  deck: given, deckId, onOpenSource, onQuiz,
}: {
  deck?: Deck;
  deckId?: string;
  onOpenSource?: (s: SourceRef) => void;
  onQuiz?: (deck: Deck) => void;
}) {
  const [deck, setDeck] = useState<Deck | null>(given ?? null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hint, setHint] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [later, setLater] = useState<Set<number>>(new Set());
  const [grid, setGrid] = useState(false);
  const [done, setDone] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<number>();

  useEffect(() => {
    if (given || !deckId) return;
    deckApi.get(deckId).then(setDeck).catch((e) => setLoadError(String(e?.message ?? e)));
  }, [given, deckId]);

  useEffect(() => {
    if (!deck || order.length) return;
    setOrder(deck.cards.map((_, i) => i));
    setKnown(new Set(deck.known ?? []));
  }, [deck, order.length]);

  const persist = useCallback((next: Set<number>) => {
    if (!deck?.id) return;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => void deckApi.progress({ id: deck.id, known: [...next] }).catch(() => {}), 800);
  }, [deck?.id]);
  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const ci = order[pos];
  const card: Flashcard | null = deck && ci !== undefined ? deck.cards[ci] : null;
  const total = deck?.cards.length ?? 0;
  const pct = total ? Math.round((known.size / total) * 100) : 0;

  const go = useCallback((d: number) => {
    setFlipped(false);
    setHint(false);
    setPos((p) => Math.min(Math.max(p + d, 0), Math.max(order.length - 1, 0)));
  }, [order.length]);

  const mark = useCallback((knewIt: boolean) => {
    if (ci === undefined) return;
    const k = new Set(known), l = new Set(later);
    if (knewIt) { k.add(ci); l.delete(ci); } else { l.add(ci); k.delete(ci); }
    setKnown(k);
    setLater(l);
    persist(k);
    if (pos + 1 >= order.length) { setDone(true); return; }
    go(1);
  }, [ci, known, later, persist, pos, order.length, go]);

  const restart = (indices: number[]) => {
    setOrder(indices);
    setPos(0);
    setFlipped(false);
    setHint(false);
    setDone(false);
    setGrid(false);
    setLater(new Set());
    boxRef.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (grid || done) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
    // RTL: the next card is to the left
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); }
    else if (flipped && e.key === '1') mark(true);
    else if (flipped && e.key === '2') mark(false);
  };

  const sourceChip = (c: Flashcard) =>
    c.bookId && c.page ? (
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onOpenSource?.({ bookId: c.bookId!, bookTitle: c.bookTitle ?? 'الكتاب', pageNumber: c.page }); }}
        className="inline-flex items-center gap-1 rounded-full bg-background/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-background/30"
      >
        <FileText className="h-3 w-3" /> {c.bookTitle ?? 'الكتاب'} — ص{c.page}
      </button>
    ) : null;

  const laterList = useMemo(() => [...later], [later]);
  const unknownList = useMemo(() => (deck ? deck.cards.map((_, i) => i).filter((i) => !known.has(i)) : []), [deck, known]);

  if (loadError) return <div className="rounded-3xl border border-border bg-card p-5 text-sm text-destructive">تعذّر فتح البطاقات: {loadError}</div>;
  if (!deck || !card) {
    return (
      <div className="grid place-items-center rounded-3xl border border-border bg-card p-10">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const header = (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-primary"><Layers className="h-3.5 w-3.5" /> بطاقات تعليمية · {cardsAr(total)}</p>
        <h3 className="truncate text-base font-black text-foreground">{clean(deck.title)}</h3>
      </div>
      <div className="flex items-center gap-1.5">
        <IconBtn label={grid ? 'وضع الدراسة' : 'كل البطاقات'} onClick={() => setGrid((g) => !g)} active={grid}><Grid3x3 className="h-4 w-4" /></IconBtn>
        <IconBtn label="خلط البطاقات" onClick={() => restart(shuffled(order.length ? order : deck.cards.map((_, i) => i)))}><Shuffle className="h-4 w-4" /></IconBtn>
        <IconBtn label="طباعة / PDF" onClick={() => printDeck(deck)}><Printer className="h-4 w-4" /></IconBtn>
      </div>
    </div>
  );

  const progress = (
    <div className="mb-4">
      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>بطاقة {pos + 1} من {order.length}</span>
        <span>عرفت {known.size} من {total} · {pct}%</span>
      </div>
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        {order.map((i, n) => (
          <span
            key={`${i}-${n}`}
            className={cn('h-full flex-1 transition-colors', known.has(i) ? 'bg-primary' : later.has(i) ? 'bg-destructive/60' : n === pos ? 'bg-foreground/40' : 'bg-muted')}
          />
        ))}
      </div>
    </div>
  );

  if (grid) {
    return (
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm" dir="rtl">
        {header}
        <div className="grid gap-3 sm:grid-cols-2">
          {deck.cards.map((c, i) => (
            <div key={i} className={cn('rounded-2xl border bg-background p-4', known.has(i) ? 'border-primary/40' : 'border-border')}>
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{KIND_AR[c.kind] ?? 'بطاقة'}</span>
                {known.has(i) && <Check className="h-4 w-4 text-primary" />}
              </div>
              <p className="mb-2 font-bold leading-relaxed text-foreground">{clean(c.front)}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{clean(c.back)}</p>
              {c.example && <p className="mt-2 rounded-xl bg-muted/60 px-3 py-1.5 text-xs text-foreground">{clean(c.example)}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (done) {
    const missed = laterList.length;
    return (
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm" dir="rtl">
        {header}
        <div className="mb-4 flex items-center gap-4 rounded-2xl bg-muted/50 p-4">
          <div
            className="grid h-20 w-20 shrink-0 place-items-center rounded-full text-xl font-black text-foreground"
            style={{ background: `conic-gradient(hsl(var(--primary)) ${pct * 3.6}deg, hsl(var(--muted)) 0deg)` }}
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-card">{pct}%</span>
          </div>
          <div>
            <p className="font-bold text-foreground">{pct >= 90 ? 'ممتاز، حافظ المجموعة كلها تقريباً' : pct >= 60 ? 'منيح! ضايل شوية بطاقات' : 'بدها كمان جولة مراجعة'}</p>
            <p className="text-xs text-muted-foreground">عرفت {known.size} من {total}{missed ? ` · ${missed} للمراجعة` : ''}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {missed > 0 && (
            <button type="button" onClick={() => restart(shuffled(laterList))} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-xs font-semibold text-primary-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> راجع اللي ما عرفتها ({missed})
            </button>
          )}
          {!missed && unknownList.length > 0 && (
            <button type="button" onClick={() => restart(unknownList)} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-xs font-semibold text-primary-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> البطاقات اللي لسا ما عرفتها ({unknownList.length})
            </button>
          )}
          <button type="button" onClick={() => restart(deck.cards.map((_, i) => i))} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/50">
            <Layers className="h-3.5 w-3.5" /> ابدأ المجموعة من جديد
          </button>
          {onQuiz && (
            <button type="button" onClick={() => onQuiz(deck)} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/50">
              <ClipboardCheck className="h-3.5 w-3.5" /> اختبرني على هالدرس
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={boxRef} tabIndex={0} onKeyDown={onKey} className="rounded-3xl border border-border bg-card p-5 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30" dir="rtl">
      {header}
      {progress}

      {/* the card: front (term) and back (answer) faces of one 3D-flipping box */}
      <div className="[perspective:1400px]">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label={flipped ? 'اعرض الوجه الأمامي' : 'اقلب البطاقة لترى الإجابة'}
          className="relative block h-64 w-full text-right transition-transform duration-500 [transform-style:preserve-3d] sm:h-72"
          style={{ transform: flipped ? 'rotateY(180deg)' : 'none' }}
        >
          <div className="absolute inset-0 flex flex-col rounded-3xl border border-border bg-background p-5 shadow-md [backface-visibility:hidden]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">{KIND_AR[card.kind] ?? 'بطاقة'}</span>
              <span className="text-[11px] text-muted-foreground">{pos + 1}/{order.length}</span>
            </div>
            <div className="grid flex-1 place-items-center px-2">
              <p className="text-center text-xl font-black leading-relaxed text-foreground sm:text-2xl">{clean(card.front)}</p>
            </div>
            <div className="flex min-h-[1.75rem] items-center justify-center">
              {hint && card.hint ? (
                <p className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">💡 {clean(card.hint)}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">اضغط على البطاقة أو مسافة لتقلبها</p>
              )}
            </div>
          </div>

          <div className="absolute inset-0 flex flex-col overflow-y-auto rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-5 text-primary-foreground shadow-md [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <p className="mb-2 text-xs font-semibold opacity-80">{clean(card.front)}</p>
            <div className="grid flex-1 place-items-center">
              <div className="w-full space-y-3">
                <p className="text-center text-base font-bold leading-loose sm:text-lg">{clean(card.back)}</p>
                {card.example && <p className="rounded-2xl bg-background/15 px-3 py-2 text-center text-sm leading-relaxed">{clean(card.example)}</p>}
              </div>
            </div>
            <div className="flex justify-center pt-2">{sourceChip(card)}</div>
          </div>
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <IconBtn label="السابقة" onClick={() => go(-1)} disabled={pos === 0}><ChevronRight className="h-4 w-4" /></IconBtn>
        {flipped ? (
          <div className="flex flex-1 justify-center gap-2">
            <button type="button" onClick={() => mark(false)} className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs font-bold text-destructive hover:bg-destructive/15">
              <RotateCcw className="h-3.5 w-3.5" /> راجعها لاحقاً
            </button>
            <button type="button" onClick={() => mark(true)} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-5 py-2 text-xs font-bold text-primary-foreground shadow">
              <Check className="h-3.5 w-3.5" /> عرفتها
            </button>
          </div>
        ) : (
          <div className="flex flex-1 justify-center gap-2">
            {card.hint && !hint && (
              <button type="button" onClick={() => setHint(true)} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/50">
                <Lightbulb className="h-3.5 w-3.5 text-primary" /> تلميح
              </button>
            )}
            <button type="button" onClick={() => setFlipped(true)} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-5 py-2 text-xs font-bold text-primary-foreground shadow">
              اقلب البطاقة
            </button>
          </div>
        )}
        <IconBtn label="التالية" onClick={() => (pos + 1 >= order.length ? setDone(true) : go(1))}><ChevronLeft className="h-4 w-4" /></IconBtn>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, children, disabled, active }: { label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full border text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40',
        active ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border bg-background',
      )}
    >
      {children}
    </button>
  );
}

export default FlashcardDeck;
