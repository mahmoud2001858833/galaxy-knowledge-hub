/**
 * The student activity log (table learning_events, migration 20261203090000_learning_foundation.sql).
 *
 * Graded activity (exams, puzzles, challenges) is written by the server only. The browser may report
 * practice it grades itself (simulation quizzes, videos, spaced reviews) through log_practice_events;
 * those rows are marked unverified and never award points.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { AlertRow, GrowthData } from './growth';

// The new functions are not in the generated Database types yet.
const db = supabase as unknown as SupabaseClient;

export type PracticeKind = 'sim_quiz' | 'video' | 'review' | 'lab';

export interface PracticeEvent {
  kind: PracticeKind;
  subject?: string | null;
  unit?: string | null;
  item_ref?: string | null;
  correct?: boolean | null;
  duration_s?: number | null;
  source_id?: string | null;
  meta?: Record<string, unknown>;
}

/** One subject name across the platform: other spellings and English keys map to the Arabic title. */
const SUBJECTS: Record<string, string> = {
  physics: 'الفيزياء', 'فيزياء': 'الفيزياء',
  chemistry: 'الكيمياء', 'كيمياء': 'الكيمياء',
  biology: 'الأحياء', 'أحياء': 'الأحياء', 'احياء': 'الأحياء', 'الاحياء': 'الأحياء',
  math: 'الرياضيات', mathematics: 'الرياضيات', 'رياضيات': 'الرياضيات',
  arabic: 'اللغة العربية', 'عربي': 'اللغة العربية', 'العربية': 'اللغة العربية',
  english: 'اللغة الإنجليزية', 'إنجليزي': 'اللغة الإنجليزية', 'الإنجليزية': 'اللغة الإنجليزية',
  islamic: 'التربية الإسلامية', 'إسلامية': 'التربية الإسلامية', 'الإسلامية': 'التربية الإسلامية',
  history: 'التاريخ', 'تاريخ': 'التاريخ',
  geography: 'الجغرافيا', 'جغرافيا': 'الجغرافيا',
  science: 'العلوم', 'علوم': 'العلوم',
};

export function normalizeSubject(subject: string | null | undefined): string | null {
  const s = subject?.trim();
  if (!s) return null;
  return SUBJECTS[s.toLowerCase()] ?? SUBJECTS[s] ?? s;
}

/**
 * Records practice for the signed-in student. Fire-and-forget: guests and failures are ignored,
 * because a lost practice row must never interrupt the student.
 */
export async function logPractice(events: PracticeEvent[]): Promise<void> {
  if (!events.length) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    const rows = events.slice(0, 50).map((e) => ({ ...e, subject: normalizeSubject(e.subject) }));
    const { error } = await db.rpc('log_practice_events', { events: rows });
    if (error) console.warn('[learning] log_practice_events:', error.message);
  } catch (e) {
    console.warn('[learning] log_practice_events failed', e);
  }
}

export interface PuzzleResult { correct: boolean; points: number; already: boolean }

/** Grades a puzzle on the server, records it and adds the points (once per puzzle). */
export async function solvePuzzle(puzzleId: string, answer: string, bonus: number): Promise<PuzzleResult> {
  const { data, error } = await db.rpc('solve_puzzle', { p_puzzle_id: puzzleId, p_answer: answer, p_bonus: bonus });
  if (error) throw new Error(error.message);
  return data as PuzzleResult;
}

// ───── ملف النمو والإنذار المبكر (migration 20261204090000_growth_alerts.sql) ─────

/** The growth profile of the signed-in student, or of `userId` for their teacher or an admin. */
export async function fetchGrowth(userId?: string): Promise<GrowthData> {
  const { data, error } = await db.rpc('growth_profile', userId ? { p_user: userId } : {});
  if (error) throw new Error(error.message);
  return data as GrowthData;
}

export interface ClassAlert extends AlertRow { user_id: string; student_name: string; grade: string; section: string }

/** Open alerts of the signed-in teacher's students. */
export async function fetchClassAlerts(): Promise<ClassAlert[]> {
  const { data, error } = await db.rpc('class_alerts');
  if (error) throw new Error(error.message);
  return (data ?? []) as ClassAlert[];
}
