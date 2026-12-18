import { supabase } from '@/integrations/supabase/client';
import { generateExam } from '@/lib/examCreator/api';
import { saveHistory } from '@/lib/examCreator/history';
import { defaultHeader, loadProfile } from '@/lib/examCreator/teacherProfile';
import type { FilePayload } from '@/lib/examCreator/fileUtils';
import type { GeneratedExam, QType } from '@/lib/examCreator/types';
import { getBookText } from '@/lib/referenceBooks/api';
import { callOmniMind } from './api';

// Exam papers from the chat run on the Exam Creator's own engine (generate-exam-from-file: ministry
// style, every question checked against the source) — fed only the uploaded reference books' pages
// on the topic, in the same «[صفحة N]» text form the Exam Creator builds for a reference book.

export type PaperKind = 'exam' | 'worksheet';

export interface PaperRequest {
  kind: PaperKind;
  topic: string;
  total?: number;
  difficulty?: string;
  grade?: string;
  subject?: string;
  examName?: string;
  request?: string;
  sources: { bookId: string; pageNumber: number | null }[];
}

export interface PaperBook { id: string; title: string; pageStart?: number; pageEnd?: number }

export interface PaperResult { exam: GeneratedExam; historyId: string | null; books: PaperBook[]; warnings: string[] }

function countsFor(kind: PaperKind, total: number): Record<QType, number> {
  const mix: Record<QType, number> = kind === 'exam'
    ? { multiple_choice: 0.5, true_false: 0.2, fill_blank: 0.15, short_answer: 0.15, essay: 0 }
    : { multiple_choice: 0.15, true_false: 0.15, fill_blank: 0.3, short_answer: 0.3, essay: 0.1 };
  const counts = Object.fromEntries(Object.entries(mix).map(([t, f]) => [t, Math.floor(total * f)])) as Record<QType, number>;
  let left = total - Object.values(counts).reduce((s, n) => s + n, 0);
  for (const t of Object.keys(mix) as QType[]) { if (left <= 0) break; if (mix[t] > 0) { counts[t]++; left--; } }
  return counts;
}

/** Per book, a tight page window around the cited pages (±1), so questions stay on this lesson. */
function windows(sources: PaperRequest['sources']) {
  const byBook = new Map<string, number[]>();
  for (const s of sources) byBook.set(s.bookId, [...(byBook.get(s.bookId) ?? []), ...(s.pageNumber ? [s.pageNumber] : [])]);
  return [...byBook.entries()].slice(0, 3).map(([bookId, pages]) => {
    if (!pages.length) return { bookId };
    pages.sort((a, b) => a - b);
    const mid = pages[Math.floor(pages.length / 2)];
    const start = Math.max(1, Math.max(pages[0] - 1, mid - 12));
    const end = Math.min(pages[pages.length - 1] + 1, mid + 12);
    return { bookId, start, end };
  });
}

export async function buildExamPaper(r: PaperRequest): Promise<PaperResult> {
  // the conversation's last cited pages may be about another lesson: keep them only if the topic's own
  // book search lands in the same books
  const found = await callOmniMind({ action: 'topic_sources', topic: r.topic, subject: r.subject, grade: r.grade });
  const topicSources: PaperRequest['sources'] = found.sources ?? [];
  // only the subject's own books: a chemistry exam once took pages from a physics book cited earlier in the chat
  const own: string[] | null = Array.isArray(found.bookIds) ? found.bookIds : null;
  let sources = own ? r.sources.filter((s) => own.includes(s.bookId)) : r.sources;
  if (!sources.length || (topicSources.length && !sources.some((s) => topicSources.some((t) => t.bookId === s.bookId)))) sources = topicSources;
  if (!sources.length) throw new Error('ما لقيت صفحات بالكتب المرفوعة عن هذا الموضوع — ارفع الكتاب أولاً أو حدّد الدرس أوضح.');

  const payloads: FilePayload[] = [];
  const books: PaperBook[] = [];
  for (const w of windows(sources)) {
    const t = await getBookText(w.bookId, w.start, w.end);
    const text = t.pages.map((p) => (p.page ? `[صفحة ${p.page}]\n${p.text}` : p.text)).join('\n\n');
    if (text.trim().length < 80) continue;
    payloads.push({ name: t.title, text });
    books.push({ id: w.bookId, title: t.title, pageStart: w.start, pageEnd: w.end });
  }
  if (!payloads.length) throw new Error('صفحات هذا الدرس فارغة بالكتب المرفوعة (ربما الكتاب ممسوح ولم يُستخرج نصه).');

  const total = Math.min(40, Math.max(5, Math.round(r.total || (r.kind === 'exam' ? 15 : 10))));
  const request = [
    r.kind === 'worksheet' ? 'هذه «ورقة عمل» تدريبية للصف: أسئلة تطبيق وفهم متدرّجة، لا امتحان رسمي.' : '',
    `الموضوع: ${r.topic}`,
    r.request ?? '',
  ].filter(Boolean).join('\n');
  const res = await generateExam({
    payloads, units: [], counts: countsFor(r.kind, total), difficulty: r.difficulty || 'mixed', language: 'auto',
    distribution: 'by_unit', grade: r.grade ?? '', subject: r.subject ?? '', request,
    includeFigures: false, includeTables: true, verify: true,
  });
  if (!res.exam.questions.length) throw new Error('ما طلعت أسئلة صالحة من هذه الصفحات.');

  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id ?? null;
  const p = loadProfile(uid);
  const today = new Date();
  const exam: GeneratedExam = {
    title: res.exam.title || `${r.kind === 'worksheet' ? 'ورقة عمل' : 'امتحان'}: ${r.topic}`,
    questions: res.exam.questions.map((q, i) => ({ ...q, id: i + 1 })),
    meta: {
      schoolName: p?.schoolName ?? '', teacherName: p?.teacherName ?? '',
      subject: r.subject || p?.subject || '', grade: r.grade || p?.grade || '',
      durationMinutes: r.kind === 'worksheet' ? 0 : p?.durationMinutes || 45,
      header: {
        ...defaultHeader(), ...(p?.header ?? {}),
        examName: r.examName || (r.kind === 'worksheet' ? 'ورقة عمل' : ''),
        examDate: `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`,
        totalMarks: 0,
      },
    },
  };
  const historyId = await saveHistory(exam, books.map((b) => ({ kind: 'reference', id: b.id, title: b.title })), request, { from: 'omni-mind', kind: r.kind, total });
  return { exam, historyId, books, warnings: res.warnings ?? [] };
}
