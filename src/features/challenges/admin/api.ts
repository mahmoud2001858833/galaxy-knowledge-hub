import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { BadgeId, ChallengeKind } from '../api';

/** Admin-only challenge functions (supabase/migrations/20261207090000_challenges_admin.sql); each one
 * checks is_platform_admin in the database, so these calls fail for anyone else. */
const db = supabase as unknown as SupabaseClient;

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export type Status = 'upcoming' | 'open' | 'ended';

export interface Settings {
  paused: boolean;
  weekly_enabled: boolean; weekly_questions: number; weekly_minutes: number;
  league_enabled: boolean; league_questions: number; league_minutes: number; league_top_n: number;
  duels_enabled: boolean; duel_daily_limit: number;
  updated_at: string | null;
}

export interface Job { name: string; schedule: string; active: boolean; last_run: string | null; last_status: string | null; last_message: string | null }

export interface Overview {
  settings: Settings;
  open: number; upcoming: number; ended_30d: number; awaiting_finalize: number;
  by_kind: Partial<Record<ChallengeKind, number>>;
  entries_total: number; entries_today: number; entries_week: number; in_progress: number;
  players_total: number; players_month: number; accuracy: number | null; late: number; disqualified: number;
  badges: Partial<Record<BadgeId, number>>;
  students_total: number; students_complete: number;
  puzzles: { subject: string; usable: number }[];
  daily: { day: string; n: number }[];
  jobs: Job[];
}

export interface AdminChallenge {
  id: string; kind: ChallengeKind; title: string; subject: string | null; grade: string | null; school_name: string | null;
  sections: string[] | null; starts_at: string; ends_at: string; time_limit_s: number; question_count: number;
  entries_count: number; top_n: number; finalized_at: string | null; created_at: string; created_by_name: string | null;
  status: Status; avg_score: number | null; accuracy: number | null; disqualified: number;
}

export interface AdminQuestion {
  idx: number; question: string; options: string[]; correct_index: number; explanation: string | null; subject: string | null;
  answered: number; right: number; picks: number[];
}

export interface AdminEntry {
  id: string; user_id: string; name: string; public_name: string; school_name: string | null; grade: string | null; section: string | null;
  started_at: string; submitted_at: string | null; correct: number; total: number; score: number; time_used_s: number | null;
  late: boolean; disqualified: boolean; submitted: boolean; rank: number | null;
}

export interface Detail {
  challenge: AdminChallenge & { source: string };
  questions: AdminQuestion[];
  entries: AdminEntry[];
  badges: { id: number; badge: BadgeId; name: string; at: string }[];
}

export interface AdminBadge { id: number; badge: BadgeId; user_id: string; name: string; at: string; challenge_id: string | null; challenge: string | null }

export interface AdminSeason {
  season: string; seasons: string[];
  students: { rank: number; user_id: string; name: string; public_name: string; school: string | null; score: number; played: number; accuracy: number | null }[];
  schools: { name: string; score: number; players: number }[];
}

export interface NewSpecial {
  title: string; subject: string | null; starts_at: string | null; ends_at: string; minutes: number; top_n: number;
  count?: number; notify: boolean;
  questions?: { question: string; options: string[]; correct_index: number; explanation?: string }[];
}

export const getOverview = () => rpc<Overview>('admin_challenge_overview');
export const listAll = (kind: ChallengeKind | null, status: Status | null, q: string) =>
  rpc<AdminChallenge[]>('admin_challenge_list', { p_kind: kind, p_status: status, p_q: q || null }).then((r) => r ?? []);
export const getDetail = (id: string) => rpc<Detail | null>('admin_challenge_detail', { p_challenge: id });
export const updateChallenge = (id: string, p: Partial<{ title: string; subject: string | null; starts_at: string; ends_at: string; minutes: number; top_n: number }>) =>
  rpc<{ ok: boolean }>('admin_challenge_update', { p_challenge: id, p });
export const deleteChallenge = (id: string) => rpc<{ ok: boolean }>('admin_challenge_delete', { p_challenge: id });
export const runJob = (what: 'weekly' | 'league' | 'finalize') => rpc<number>('admin_challenge_run', { p_what: what });
export const createSpecial = (p: NewSpecial) => rpc<string>('admin_challenge_create', { p });
export const saveQuestion = (id: string, idx: number, q: { question: string; options: string[]; correct_index: number; explanation: string | null }) =>
  rpc<number>('admin_challenge_question_save', {
    p_challenge: id, p_idx: idx, p_question: q.question, p_options: q.options, p_correct: q.correct_index, p_explanation: q.explanation,
  });
export const deleteQuestion = (id: string, idx: number) => rpc<number>('admin_challenge_question_delete', { p_challenge: id, p_idx: idx });
export const entryAction = (entry: string, action: 'disqualify' | 'restore' | 'reset') =>
  rpc<{ ok: boolean }>('admin_challenge_entry', { p_entry: entry, p_action: action });
export const listBadges = (badge: BadgeId | null, q: string) =>
  rpc<AdminBadge[]>('admin_challenge_badges', { p_badge: badge, p_q: q || null }).then((r) => r ?? []);
export const revokeBadge = (id: number) => rpc<{ ok: boolean }>('admin_challenge_badge_revoke', { p_badge_id: id });
export const awardBadge = (user: string, badge: BadgeId, notify: boolean) =>
  rpc<{ ok: boolean; reason?: string }>('admin_challenge_badge_award', { p_user: user, p_badge: badge, p_challenge: null, p_notify: notify });
export const findUsers = (q: string) =>
  rpc<{ id: string; name: string; username: string | null; played: number }[]>('admin_challenge_find_users', { p_q: q }).then((r) => r ?? []);
export const getSeason = (season: string | null) => rpc<AdminSeason>('admin_challenge_season', { p_season: season });
export const saveSettings = (p: Partial<Settings>) => rpc<Settings>('admin_challenge_settings_set', { p });

// ── formatting ───────────────────────────────────────────────────────────────
const AMMAN = 'Asia/Amman';
export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('ar-JO', { timeZone: AMMAN, dateStyle: 'medium', timeStyle: 'short' }) : '—';
export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('ar-JO', { timeZone: AMMAN, day: 'numeric', month: 'numeric' });
/** ISO → value for <input type="datetime-local"> in the viewer's own time. */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v: string) => new Date(v).toISOString();

export const STATUS_LABEL: Record<Status, { label: string; cls: string }> = {
  upcoming: { label: 'لم يبدأ', cls: 'bg-muted text-muted-foreground' },
  open: { label: 'مفتوح', cls: 'bg-success/15 text-success' },
  ended: { label: 'انتهى', cls: 'bg-primary/10 text-primary' },
};

export const JOB_LABEL: Record<string, string> = {
  'challenges-weekly': 'إنشاء تحديات الأسبوع (ليلة كل سبت 00:05)',
  'challenges-league': 'إنشاء دوري المدارس (أول كل شهر 00:10)',
  'challenges-finalize': 'إنهاء التحديات وتوزيع الشارات (كل ساعة)',
};
