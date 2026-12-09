import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import PuzzleCard from './PuzzleCard';
import { PUZZLE_SUBJECTS, subjectOf, type Puzzle, type PuzzleAttempt } from './puzzleData';

/**
 * The puzzle catalogue: subject chips that show how much of each subject you have solved,
 * difficulty and status as segmented controls, search and sort, then the cards.
 */

type Status = 'all' | 'new' | 'solved' | 'missed';
type Sort = 'newest' | 'points-desc' | 'points-asc';

const STATUSES: { value: Status; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'new', label: 'جديدة' },
  { value: 'solved', label: 'محلولة' },
  { value: 'missed', label: 'لم تُوفَّق' },
];

const DIFFICULTIES = ['all', 'سهل', 'متوسط', 'صعب'] as const;

const Segmented = <T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) => (
  <div role="radiogroup" aria-label={label} className="flex items-center gap-1 rounded-xl border border-border bg-muted/60 p-1">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        role="radio"
        aria-checked={value === o.value}
        onClick={() => onChange(o.value)}
        className={cn(
          'rounded-lg px-3 py-1.5 text-xs font-bold transition',
          value === o.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

interface AllPuzzlesGridProps {
  puzzles: Puzzle[];
  attempts: PuzzleAttempt[];
  loading: boolean;
  subject: string;
  onSubjectChange: (id: string) => void;
}

export const AllPuzzlesGrid: React.FC<AllPuzzlesGridProps> = ({ puzzles, attempts, loading, subject, onSubjectChange }) => {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('all');
  const [status, setStatus] = useState<Status>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');

  const attemptOf = useMemo(() => new Map(attempts.map((a) => [a.puzzle_id, a.is_correct])), [attempts]);

  const subjectProgress = useMemo(
    () =>
      PUZZLE_SUBJECTS.map((s) => {
        const all = puzzles.filter((p) => subjectOf(p).id === s.id);
        return { ...s, total: all.length, solved: all.filter((p) => attemptOf.get(p.id) === true).length };
      }).filter((s) => s.total > 0),
    [puzzles, attemptOf],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = puzzles.filter((p) => {
      if (subject !== 'all' && subjectOf(p).id !== subject) return false;
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
      const a = attemptOf.get(p.id);
      if (status === 'new' && a !== undefined) return false;
      if (status === 'solved' && a !== true) return false;
      if (status === 'missed' && a !== false) return false;
      if (q && !`${p.title} ${p.question} ${p.subject}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === 'points-desc') list.sort((a, b) => (b.points || 0) - (a.points || 0));
    if (sort === 'points-asc') list.sort((a, b) => (a.points || 0) - (b.points || 0));
    return list;
  }, [puzzles, subject, difficulty, status, query, sort, attemptOf]);

  const filtered = subject !== 'all' || difficulty !== 'all' || status !== 'all' || query !== '';
  const reset = () => {
    onSubjectChange('all');
    setDifficulty('all');
    setStatus('all');
    setQuery('');
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-36 shrink-0 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-60 rounded-[1.5rem]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* subjects with progress */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => onSubjectChange('all')}
          aria-pressed={subject === 'all'}
          className={cn(
            'flex shrink-0 flex-col justify-center gap-1 rounded-2xl border px-4 py-3 text-right transition',
            subject === 'all' ? 'border-transparent bg-gradient-to-br from-brand-from to-brand-to text-white shadow-md' : 'border-border bg-card hover:border-primary/40',
          )}
        >
          <span className="text-sm font-black">كل المواد</span>
          <span className={cn('text-xs', subject === 'all' ? 'text-white/80' : 'text-muted-foreground')}>{puzzles.length} لغزاً</span>
        </button>
        {subjectProgress.map((s) => {
          const on = subject === s.id;
          const pct = Math.round((s.solved / s.total) * 100);
          const color = `hsl(var(${s.color}))`;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSubjectChange(on ? 'all' : s.id)}
              aria-pressed={on}
              className={cn(
                'flex w-40 shrink-0 flex-col gap-2 rounded-2xl border bg-card px-4 py-3 text-right transition',
                on ? 'shadow-md' : 'border-border hover:border-primary/40',
              )}
              style={on ? { borderColor: color } : undefined}
            >
              <span className="flex items-center gap-2 text-sm font-black">
                <s.icon className="h-4 w-4" style={{ color }} aria-hidden />
                {s.label}
              </span>
              <span className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: color }} />
              </span>
              <span className="text-[11px] font-semibold text-muted-foreground">
                حللت {s.solved} من {s.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* filters */}
      <div className="flex flex-col gap-3 rounded-[1.5rem] border border-border bg-card p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في الألغاز…"
            aria-label="ابحث في الألغاز"
            className="h-10 rounded-xl border-border bg-background pl-9 pr-9 text-sm"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="امسح البحث" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="الصعوبة"
            value={difficulty}
            onChange={(v) => setDifficulty(v as (typeof DIFFICULTIES)[number])}
            options={DIFFICULTIES.map((d) => ({ value: d, label: d === 'all' ? 'كل المستويات' : d }))}
          />
          <Segmented label="الحالة" value={status} onChange={(v) => setStatus(v as Status)} options={STATUSES} />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label="الترتيب"
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
          >
            <option value="newest">الأحدث</option>
            <option value="points-desc">الأعلى نقاطاً</option>
            <option value="points-asc">الأقل نقاطاً</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
        <span>
          {shown.length} من {puzzles.length} لغزاً
        </span>
        {filtered && (
          <button type="button" onClick={reset} className="font-bold text-primary hover:underline">
            إلغاء التصفية
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.5rem] border border-dashed border-border bg-card p-12 text-center">
          <Brain className="h-10 w-10 text-muted-foreground/50" aria-hidden />
          <h4 className="font-black">ما في ألغاز بهالتصفية</h4>
          <p className="max-w-sm text-sm text-muted-foreground">غيّر المادة أو المستوى أو الحالة لتشوف ألغازاً أكثر.</p>
          <button type="button" onClick={reset} className="rounded-xl border border-border px-4 py-2 text-sm font-bold hover:bg-accent">
            اعرض كل الألغاز
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((p) => {
            const a = attemptOf.get(p.id);
            return (
              <PuzzleCard
                key={p.id}
                puzzle={p}
                isAttempted={a !== undefined}
                isCorrect={a === true}
                onClick={() => navigate(`/puzzle/${p.id}`)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AllPuzzlesGrid;
