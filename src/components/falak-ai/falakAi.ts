import { supabase } from '@/integrations/supabase/client';
import type { TableData } from './SmartTableGenerator';
import type { ExamSuite } from './SmartExamAssessmentStudio';

/** توليد حقيقي من دالة falak-knowledge-ai (بدل القوالب الثابتة). بيرمي خطأ برسالة مفهومة إذا فشل. */
async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('falak-knowledge-ai', { body });
  if (error) {
    // supabase-js بيحط رد الخطأ بـ context؛ منقرا رسالتنا العربية منه إذا موجودة
    let msg = 'ما قدرنا نوصل للمساعد، جرّب مرة ثانية.';
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* keep default */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export async function generateTable(prompt: string): Promise<TableData> {
  const r = await call<{ table?: TableData }>({ mode: 'table', message: prompt });
  if (!r.table?.columns?.length || !r.table.rows?.length) throw new Error('الرد ما فيه جدول، جرّب صياغة أوضح.');
  return r.table;
}

export async function generateExam(topic: string, opts: { grade?: string; subject?: string; count?: number } = {}): Promise<ExamSuite> {
  const r = await call<{ exam?: ExamSuite }>({ mode: 'exam', message: topic, ...opts });
  if (!r.exam?.questions?.length) throw new Error('ما طلعت أسئلة، جرّب موضوعاً أوضح.');
  return r.exam;
}

/** خلط الأسئلة والبدائل بكل محاولة (ملاحظة المدقق 5و: «إعادة التقييم» كانت ترجع نفس الترتيب). */
export function shuffleSuite(suite: ExamSuite): ExamSuite {
  const shuffle = <T,>(a: T[]) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  };
  return {
    ...suite,
    questions: shuffle(suite.questions).map((q) => {
      const order = shuffle(q.options.map((_, i) => i));
      return { ...q, options: order.map((i) => q.options[i]), correctIndex: order.indexOf(q.correctIndex) };
    }),
  };
}
