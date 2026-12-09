import { useCallback, useEffect, useState } from 'react';
import { Atom, Dna, FlaskConical, Lightbulb, Sigma, Telescope, Target, type LucideIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

/** Shared data and look for the puzzles page (/subject-puzzles), its grid and its cards. */

export interface Puzzle {
  id: string;
  title: string;
  question: string;
  difficulty: string;
  points: number;
  subject: string;
  image: string | null;
  hint?: string;
  explanation?: string;
}

export interface PuzzleAttempt {
  puzzle_id: string;
  is_correct: boolean;
}

export interface PuzzleSubject {
  /** Matched against puzzle.subject with includes() */
  id: string;
  label: string;
  icon: LucideIcon;
  /** CSS variable of the subject colour (design tokens only) */
  color: string;
}

export const PUZZLE_SUBJECTS: PuzzleSubject[] = [
  { id: 'الفيزياء', label: 'الفيزياء', icon: Atom, color: '--brand-to' },
  { id: 'الكيمياء', label: 'الكيمياء', icon: FlaskConical, color: '--brand-from' },
  { id: 'الأحياء', label: 'الأحياء', icon: Dna, color: '--chart-5' },
  { id: 'الرياضيات', label: 'الرياضيات', icon: Sigma, color: '--gold' },
  { id: 'الفلك والفضاء', label: 'الفلك والفضاء', icon: Telescope, color: '--chart-4' },
  { id: 'ذكاء ومنطق', label: 'ذكاء ومنطق', icon: Lightbulb, color: '--primary' },
];

const FALLBACK_SUBJECT: PuzzleSubject = { id: 'all', label: 'عام', icon: Target, color: '--primary' };

export const subjectOf = (puzzle: Pick<Puzzle, 'subject'>): PuzzleSubject => {
  const s = puzzle.subject || '';
  return (
    PUZZLE_SUBJECTS.find((x) => s.includes(x.id)) ??
    PUZZLE_SUBJECTS.find((x) => s.includes(x.id.replace(/^ال/, ''))) ??
    FALLBACK_SUBJECT
  );
};

export const DIFFICULTY_LEVEL: Record<string, number> = { سهل: 1, متوسط: 2, صعب: 3 };

export const GUEST_SOLVED_KEY = 'galaxy_guest_solved_puzzles';
export const GUEST_SCORE_KEY = 'galaxy_guest_score';
/** Puzzles the admin studio saved on this device (see AdminPuzzlesManagementHub). */
const LOCAL_OVERRIDE_KEY = 'galaxy_active_puzzles_override_v2';

export interface PuzzleStats {
  score: number;
  solved: number;
  attempted: number;
  accuracy: number;
}

/** Puzzles, this user's attempts and score. Signed-out visitors fall back to this device's records. */
export function usePuzzleData() {
  const [userId, setUserId] = useState<string | undefined>();
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [attempts, setAttempts] = useState<PuzzleAttempt[]>([]);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      setUserId(user?.id);

      const { data: rows } = await supabase.from('subject_puzzles').select('*').order('created_at', { ascending: false });
      const list: Puzzle[] = (rows as Puzzle[] | null) ?? [];
      try {
        const local: Puzzle[] = JSON.parse(localStorage.getItem(LOCAL_OVERRIDE_KEY) || '[]');
        local.forEach((p) => {
          if (p?.id && !list.some((x) => x.id === p.id)) list.unshift(p);
        });
      } catch {
        /* ignore a broken local cache */
      }
      setPuzzles(list);

      if (user) {
        const [{ data: solved }, { data: profile }] = await Promise.all([
          supabase.from('user_solved_puzzles').select('puzzle_id, is_correct').eq('user_id', user.id),
          supabase.from('profiles').select('score').eq('id', user.id).maybeSingle(),
        ]);
        setAttempts((solved as PuzzleAttempt[] | null) ?? []);
        setScore(profile?.score ?? 0);
      } else {
        try {
          const guest = JSON.parse(localStorage.getItem(GUEST_SOLVED_KEY) || '{}') as Record<string, { is_correct: boolean }>;
          setAttempts(Object.entries(guest).map(([puzzle_id, v]) => ({ puzzle_id, is_correct: !!v?.is_correct })));
          setScore(parseInt(localStorage.getItem(GUEST_SCORE_KEY) || '0', 10) || 0);
        } catch {
          setAttempts([]);
        }
      }
    } catch (e) {
      console.error('Error loading puzzles:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const solved = attempts.filter((a) => a.is_correct).length;
  const stats: PuzzleStats = {
    score,
    solved,
    attempted: attempts.length,
    accuracy: attempts.length ? Math.round((solved / attempts.length) * 100) : 0,
  };

  return { userId, puzzles, attempts, stats, loading, reload: load };
}

/**
 * The puzzle to suggest next: an unattempted one from the subject the student has covered least,
 * an easy one first while their accuracy is under 60%.
 */
export function pickNextPuzzle(puzzles: Puzzle[], attempts: PuzzleAttempt[], accuracy: number): Puzzle | undefined {
  const tried = new Set(attempts.map((a) => a.puzzle_id));
  const fresh = puzzles.filter((p) => !tried.has(p.id));
  if (!fresh.length) return undefined;

  const coverage = (subjectId: string) => {
    const all = puzzles.filter((p) => subjectOf(p).id === subjectId);
    const done = all.filter((p) => tried.has(p.id)).length;
    return all.length ? done / all.length : 1;
  };
  const bySubject = [...fresh].sort((a, b) => coverage(subjectOf(a).id) - coverage(subjectOf(b).id));
  const weakest = subjectOf(bySubject[0]).id;
  const pool = bySubject.filter((p) => subjectOf(p).id === weakest);
  if (accuracy > 0 && accuracy < 60) return pool.find((p) => DIFFICULTY_LEVEL[p.difficulty] === 1) ?? pool[0];
  return pool[0];
}
