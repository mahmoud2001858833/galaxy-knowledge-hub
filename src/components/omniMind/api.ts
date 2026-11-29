import { supabase } from '@/integrations/supabase/client';
import type { MindElixirData } from 'mind-elixir';
import type { AiMindNode } from './mindmap/convert';

export const OMNI_MIND_URL = `${import.meta.env.VITE_SUPABASE_URL || 'https://esifpjjehdnpkhyilctv.supabase.co'}/functions/v1/omni-mind`;

export async function omniAuth() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('not signed in');
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return { Authorization: `Bearer ${token}`, ...(anon ? { apikey: anon } : {}) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function callOmniMind(body: Record<string, unknown>): Promise<any> {
  const r = await fetch(OMNI_MIND_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(130_000),
    headers: { ...(await omniAuth()), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error || `omni-mind ${r.status}`);
  return j;
}

export type QuizQuestion =
  | { type: 'mcq'; question: string; options: string[]; answer: number; explanation: string; page: number | null; bookId: string | null; bookTitle: string | null }
  | { type: 'tf'; question: string; answer: boolean; explanation: string; page: number | null; bookId: string | null; bookTitle: string | null }
  | { type: 'short'; question: string; model_answer: string; explanation: string; page: number | null; bookId: string | null; bookTitle: string | null };

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuizQuestion[];
  sources?: { bookId: string; pageNumber: number | null }[];
  score?: number | null;
}

export const quizApi = {
  create: async (p: {
    topic: string; sources?: { bookId: string; pageNumber: number | null }[]; count?: number;
    difficulty?: 'easy' | 'medium' | 'hard'; session_id?: string | null; record?: boolean;
  }): Promise<Quiz> => {
    const r = await callOmniMind({ action: 'quiz', ...p });
    if (r.error) throw new Error(r.error);
    return r.quiz;
  },
  get: async (id: string): Promise<Quiz> => {
    const r = await callOmniMind({ action: 'quiz_get', id });
    if (r.error) throw new Error(r.error);
    return r.quiz;
  },
  grade: async (p: { question: string; model_answer: string; student_answer: string }): Promise<{ score: 0 | 0.5 | 1; feedback: string }> =>
    callOmniMind({ action: 'quiz_grade', ...p }),
  result: async (p: { id: string; score: number; answers: unknown }) => callOmniMind({ action: 'quiz_result', ...p }),
};

export interface MapRow { id: string; title: string; theme_id: string; updated_at: string; data?: MindElixirData }

export const mapsApi = {
  list: async (): Promise<MapRow[]> => (await callOmniMind({ action: 'maps_list' })).maps ?? [],
  get: async (id: string): Promise<MapRow> => {
    const r = await callOmniMind({ action: 'map_get', id });
    if (r.error) throw new Error(r.error);
    return r.map;
  },
  save: async (m: { id?: string; title: string; theme_id: string; data: MindElixirData; session_id?: string | null }): Promise<string> => {
    const r = await callOmniMind({ action: 'map_save', ...m });
    if (r.error) throw new Error(r.error);
    return r.id;
  },
  remove: async (id: string) => callOmniMind({ action: 'map_delete', id }),
  expand: async (path: string[]): Promise<AiMindNode[]> => (await callOmniMind({ action: 'expand_node', path })).children ?? [],
};
