/**
 * Data access for the Unified Arabic Sign Language recording corpus
 * (tables sign_corpus_*, private bucket "sign-corpus"; see migration 20261202090000_sign_corpus.sql).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { FEATURE_SPEC_VERSION } from '../landmarks/features';
import { decodeSample, encodeSample, gunzip, gzip, type Sample } from './sampleFormat';

// The corpus tables are newer than the generated Database types.
const db = supabase as unknown as SupabaseClient;
const BUCKET = 'sign-corpus';

/** 0 = recorded by the platform team, no volunteer consent form (migration 20261202150000). */
export const CONSENT_VERSION = 0;

export interface CorpusWord {
  id: string;
  gloss: string;
  word_ar: string;
  category: string;
  sort: number;
  target_per_signer: number;
  /** Page in the unified Arabic sign dictionary, for looking the sign up. */
  dict_page: number | null;
  synonyms: string[];
}

export type AgeGroup = '18-29' | '30-44' | '45-59' | '60+';
export type HearingStatus = 'deaf' | 'hard_of_hearing' | 'interpreter' | 'learner';

export interface Signer {
  id: string;
  user_id: string;
  display_name: string | null;
  age_group: AgeGroup | null;
  hearing_status: HearingStatus | null;
  dominant_hand: 'right' | 'left';
  region: string | null;
  allow_credit: boolean;
  consent_version: number;
  consent_at: string;
}

export type SampleStatus = 'pending' | 'approved' | 'rejected';
export interface SampleRow {
  id: string;
  user_id: string;
  signer_id: string;
  word_id: string;
  gloss: string;
  storage_path: string;
  frame_count: number;
  duration_ms: number;
  hands_ratio: number;
  status: SampleStatus;
  review_note: string | null;
  created_at: string;
}

function fail(error: { message: string } | null, what: string): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user?.id;
  if (!uid) throw new Error('سجّل الدخول أولاً');
  return uid;
}

export async function listWords(): Promise<CorpusWord[]> {
  const { data, error } = await db.from('sign_corpus_words')
    .select('id, gloss, word_ar, category, sort, target_per_signer, dict_page, synonyms')
    .eq('active', true).order('sort');
  fail(error, 'تحميل قائمة الكلمات');
  return (data ?? []) as CorpusWord[];
}

export async function getMySigner(): Promise<Signer | null> {
  const uid = await currentUserId();
  const { data, error } = await db.from('sign_corpus_signers').select('*').eq('user_id', uid).maybeSingle();
  fail(error, 'تحميل ملف المسجِّل');
  return (data as Signer | null) ?? null;
}

/** The current user's signer profile, created on first use (recording is admin-only, no form). */
export async function ensureSigner(): Promise<Signer> {
  const existing = await getMySigner();
  if (existing) return existing;
  const uid = await currentUserId();
  const { data, error } = await db.from('sign_corpus_signers')
    .insert({ user_id: uid, dominant_hand: 'right', consent_version: CONSENT_VERSION })
    .select('*').single();
  fail(error, 'إنشاء ملف المسجِّل');
  return data as Signer;
}

/** My takes, newest first. */
export async function mySamples(): Promise<SampleRow[]> {
  const uid = await currentUserId();
  const { data, error } = await db.from('sign_corpus_samples').select('*')
    .eq('user_id', uid).order('created_at', { ascending: false }).limit(5000);
  fail(error, 'تحميل تسجيلاتي');
  return (data ?? []) as SampleRow[];
}

export interface Take {
  timestamps: Float32Array;
  frames: Float32Array[];
  aspect: number;
  handsRatio: number;
}

export async function uploadTake(signer: Signer, word: CorpusWord, take: Take): Promise<SampleRow> {
  const id = crypto.randomUUID();
  const path = `${signer.user_id}/${word.gloss}/${id}.sgn.gz`;
  const sample: Sample = {
    specVersion: FEATURE_SPEC_VERSION, frameDim: take.frames[0]?.length ?? 0,
    aspect: take.aspect, timestamps: take.timestamps, frames: take.frames,
  };
  const body = await gzip(encodeSample(sample));
  const up = await db.storage.from(BUCKET).upload(path, new Blob([new Uint8Array(body).buffer], { type: 'application/octet-stream' }), {
    contentType: 'application/octet-stream', upsert: false,
  });
  fail(up.error, 'رفع التسجيل');
  const duration = Math.round(take.timestamps[take.timestamps.length - 1] ?? 0);
  const { data, error } = await db.from('sign_corpus_samples').insert({
    id, user_id: signer.user_id, signer_id: signer.id, word_id: word.id, gloss: word.gloss,
    storage_path: path, spec_version: FEATURE_SPEC_VERSION, frame_count: take.frames.length,
    duration_ms: duration, hands_ratio: Math.round(take.handsRatio * 1000) / 1000,
  }).select('*').single();
  if (error) {
    await db.storage.from(BUCKET).remove([path]);
    fail(error, 'حفظ التسجيل');
  }
  return data as SampleRow;
}

export async function loadSample(path: string): Promise<Sample> {
  const { data, error } = await db.storage.from(BUCKET).download(path);
  fail(error, 'تحميل التسجيل');
  return decodeSample(await gunzip(new Uint8Array(await data!.arrayBuffer())));
}

export async function deleteSample(row: Pick<SampleRow, 'id' | 'storage_path'>): Promise<void> {
  const rm = await db.storage.from(BUCKET).remove([row.storage_path]);
  fail(rm.error, 'حذف ملف التسجيل');
  const { error } = await db.from('sign_corpus_samples').delete().eq('id', row.id);
  fail(error, 'حذف التسجيل');
}

/** Removes every file, then the signer row (which cascades to the sample rows). */
export async function deleteAllMyData(): Promise<number> {
  const rows = await mySamples();
  for (let i = 0; i < rows.length; i += 100) {
    const rm = await db.storage.from(BUCKET).remove(rows.slice(i, i + 100).map((r) => r.storage_path));
    fail(rm.error, 'حذف الملفات');
  }
  const uid = await currentUserId();
  const { error } = await db.from('sign_corpus_signers').delete().eq('user_id', uid);
  fail(error, 'حذف ملف المسجِّل');
  return rows.length;
}

// ── Admin review ──

export async function samplesForReview(status: SampleStatus, limit = 50): Promise<SampleRow[]> {
  const { data, error } = await db.from('sign_corpus_samples').select('*')
    .eq('status', status).order('created_at', { ascending: status === 'pending' }).limit(limit);
  fail(error, 'تحميل التسجيلات للمراجعة');
  return (data ?? []) as SampleRow[];
}

export async function reviewSample(id: string, status: Exclude<SampleStatus, 'pending'>, note?: string): Promise<void> {
  const uid = await currentUserId();
  const { error } = await db.from('sign_corpus_samples')
    .update({ status, review_note: note ?? null, reviewed_by: uid, reviewed_at: new Date().toISOString() })
    .eq('id', id);
  fail(error, 'حفظ المراجعة');
}

export interface CorpusStats { signers: number; pending: number; approved: number; rejected: number }

export async function corpusStats(): Promise<CorpusStats> {
  const count = async (table: string, status?: SampleStatus) => {
    let q = db.from(table).select('id', { count: 'exact', head: true });
    if (status) q = q.eq('status', status);
    const { count: c, error } = await q;
    fail(error, 'الإحصاءات');
    return c ?? 0;
  };
  const [signers, pending, approved, rejected] = await Promise.all([
    count('sign_corpus_signers'), count('sign_corpus_samples', 'pending'),
    count('sign_corpus_samples', 'approved'), count('sign_corpus_samples', 'rejected'),
  ]);
  return { signers, pending, approved, rejected };
}
