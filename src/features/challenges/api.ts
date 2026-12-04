import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { ExamQuestion } from '@/lib/examCreator/types';

/** Challenges are graded in the database (supabase/migrations/20261206090000_challenges.sql); the page
 * never sees the right answers while a challenge is open. */
const db = supabase as unknown as SupabaseClient;

export type ChallengeKind = 'weekly' | 'school_league' | 'class_duel' | 'special';

export interface ChallengeRow {
  id: string; kind: ChallengeKind; title: string; subject: string | null; grade: string | null; school_name: string | null;
  sections: string[] | null; starts_at: string; ends_at: string; time_limit_s: number; question_count: number;
  entries_count: number; mine: boolean; can_play: boolean; my_status: 'new' | 'started' | 'done';
  my_score: number | null; my_correct: number | null; my_total: number | null;
}

export interface PlayQuestion { idx: number; question: string; options: string[]; subject: string | null }
export type StartResult =
  | { ok: true; title: string; subject: string | null; kind: ChallengeKind; time_limit_s: number; started_at: string; seconds_left: number; questions: PlayQuestion[] }
  | { ok: false; reason: 'not_allowed' | 'done' | 'not_started' | 'ended' | 'paused' };

export interface SubmitResult {
  ok: boolean; reason?: string; late: boolean; correct: number; total: number; score: number;
  time_used_s: number; rank: number; results: boolean[]; answers_after: string;
}

export interface BoardStudent { rank: number; name: string; me: boolean; school: string | null; section: string | null; score: number; correct: number; total: number; time: number }
export interface BoardGroup { name: string; score: number; players: number; best: number }
export interface Board {
  ok: boolean; kind: ChallengeKind; title: string; subject: string | null; top_n: number; ends_at: string; entries: number;
  group_label: 'section' | 'school'; students: BoardStudent[]; groups: BoardGroup[];
}

export interface ReviewQuestion { idx: number; question: string; options: string[]; correct_index: number; explanation: string | null; mine: number | null }
export type Review = { ok: true; questions: ReviewQuestion[] } | { ok: false; reason: 'open' | 'not_allowed'; ends_at?: string };

export type BadgeId = 'first_challenge' | 'perfect' | 'five_challenges' | 'podium' | 'champion';
export interface Season {
  season: string; ends_at: string;
  students: { rank: number; name: string; me: boolean; score: number; played: number }[];
  badges: { badge: BadgeId; at: string; challenge: string | null }[];
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const listChallenges = () => rpc<ChallengeRow[]>('challenge_list').then((r) => r ?? []);
export const startChallenge = (id: string) => rpc<StartResult>('challenge_start', { p_challenge: id });
export const submitChallenge = (id: string, answers: (number | null)[]) =>
  rpc<SubmitResult>('challenge_submit', { p_challenge: id, p_answers: answers.map((a) => (a === null ? -1 : a)) });
export const getBoard = (id: string) => rpc<Board>('challenge_leaderboard', { p_challenge: id });
export const getReview = (id: string) => rpc<Review>('challenge_review', { p_challenge: id });
export const getSeason = () => rpc<Season | null>('challenge_season');

export interface NewChallenge {
  title: string; subject: string; grade: string; sections: string[]; minutes: number; days: number;
  questions: { question: string; options: string[]; correct_index: number; explanation?: string }[];
}
export const createClassChallenge = (c: NewChallenge) =>
  rpc<string>('challenge_create_class', {
    p_title: c.title, p_subject: c.subject, p_grade: c.grade, p_sections: c.sections, p_minutes: c.minutes, p_days: c.days,
    p_questions: c.questions,
  });

/** Calls fn whenever someone submits to this challenge (the row's entries_count changes). */
export function onChallengeActivity(id: string, fn: () => void) {
  const ch = supabase.channel(`challenge-${id}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'challenges', filter: `id=eq.${id}` }, fn)
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}

// ── question bank → challenge questions ──────────────────────────────────────
// Same normalization the online-exam grader uses, so a bank answer matches its option here too.
export const normText = (s: string) =>
  String(s ?? '')
    .normalize('NFKC')
    .replace(/[ً-ْـ]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\s.,;:!?؟،؛"'«»()[\]{}\-_]+/g, ' ')
    .trim()
    .toLowerCase();

const LETTERS = ['ا', 'ب', 'ج', 'د', 'ه', 'و'];
const LATIN = ['a', 'b', 'c', 'd', 'e', 'f'];

function toBool(s: string): boolean | null {
  const a = normText(s);
  if (/^(صح|صحيح|true|t|نعم)$/.test(a)) return true;
  if (/^(خطا|خاطي|خاطئ|false|f|لا)$/.test(a)) return false;
  return null;
}

/** Multiple-choice and true/false bank questions that can be graded automatically; the rest are skipped. */
export function bankToChallenge(questions: ExamQuestion[]): NewChallenge['questions'] {
  const out: NewChallenge['questions'] = [];
  for (const q of questions) {
    if (q.figure) continue; // figures are not carried into challenges
    if (q.type === 'true_false') {
      const b = toBool(q.answer);
      if (b === null) continue;
      out.push({ question: q.question, options: ['صح', 'خطأ'], correct_index: b ? 0 : 1, explanation: q.explanation });
      continue;
    }
    if (q.type !== 'multiple_choice' || !q.options || q.options.length < 2 || q.options.length > 6) continue;
    const opts = q.options.map((o) => String(o).trim());
    let idx = opts.findIndex((o) => normText(o) === normText(q.answer));
    if (idx < 0) {
      // answers stored as a letter: «ب» / «b» / «(ج)»
      const a = normText(q.answer).replace(/[.)\s]/g, '');
      idx = LETTERS.indexOf(a) >= 0 ? LETTERS.indexOf(a) : LATIN.indexOf(a);
    }
    if (idx < 0 || idx >= opts.length) continue;
    out.push({ question: q.question, options: opts, correct_index: idx, explanation: q.explanation });
  }
  return out.slice(0, 30);
}
