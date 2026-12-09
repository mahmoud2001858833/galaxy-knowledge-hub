import React from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DIFFICULTY_LEVEL, subjectOf, type Puzzle } from './puzzleData';

interface PuzzleCardProps {
  puzzle: Puzzle;
  isAttempted: boolean;
  isCorrect?: boolean;
  onClick: () => void;
}

/** Difficulty as 1–3 filled diamonds plus its word. */
export const DifficultyMark: React.FC<{ difficulty: string; className?: string }> = ({ difficulty, className }) => {
  const level = DIFFICULTY_LEVEL[difficulty] ?? 2;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground', className)}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn('h-2 w-2 rotate-45 rounded-[1px]', n <= level ? 'bg-foreground/70' : 'bg-border')} />
        ))}
      </span>
      {difficulty || 'متوسط'}
    </span>
  );
};

export const PuzzleCard: React.FC<PuzzleCardProps> = ({ puzzle, isAttempted, isCorrect, onClick }) => {
  const subject = subjectOf(puzzle);
  const color = `hsl(var(${subject.color}))`;
  const Icon = subject.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] border bg-card text-right shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isAttempted ? (isCorrect ? 'border-success/40' : 'border-border opacity-90') : 'border-border hover:border-primary/40',
      )}
    >
      {/* subject colour strip */}
      <span aria-hidden className="h-1.5 w-full" style={{ background: color }} />

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: `hsl(var(${subject.color}) / 0.12)`, color }}>
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {puzzle.subject}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-black text-accent-foreground">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden />+{puzzle.points}
          </span>
        </div>

        {puzzle.image && (
          <div className="relative h-28 w-full overflow-hidden rounded-xl bg-muted">
            <img
              src={puzzle.image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={(e) => {
                e.currentTarget.parentElement?.remove();
              }}
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <h3 className="line-clamp-1 text-base font-black text-card-foreground transition-colors group-hover:text-primary">{puzzle.title}</h3>
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{puzzle.question}</p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
          <DifficultyMark difficulty={puzzle.difficulty} />
          {isAttempted ? (
            isCorrect ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                محلول
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                شوف الحل والشرح
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
              ابدأ
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden />
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

export default PuzzleCard;
