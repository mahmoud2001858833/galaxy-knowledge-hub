import { supabase } from '@/integrations/supabase/client';
import { geminiRequest } from './geminiTransport';
import {
  CurriculumTextbookEntry,
  TAWJIHI_BIOLOGY_2025_CORPUS,
  TAWJIHI_CHEMISTRY_2025_CORPUS,
  TAWJIHI_MATH_2025_CORPUS,
  TAWJIHI_PHYSICS_2025_CORPUS,
} from './jordanianCurriculumCorpus';

export type ScienceSubject = 'chemistry' | 'physics' | 'biology' | 'mathematics';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface ScienceGeneratedQuestion {
  question: string;
  answer: string;
  difficulty: string;
  topic?: string;
}

export interface GenerateQuestionsParams {
  subject: ScienceSubject;
  functionName?: string;
  description: string;
  topics?: string;
  questionCount: number;
  difficulty: DifficultyLevel;
}

export interface GenerateQuestionsResult {
  questions: ScienceGeneratedQuestion[];
  source: 'edge-function' | 'gemini-proxy' | 'curriculum-fallback';
}

const SUBJECT_NAMES: Record<ScienceSubject, { ar: string; en: string }> = {
  chemistry: { ar: 'الكيمياء', en: 'Chemistry' },
  physics: { ar: 'الفيزياء', en: 'Physics' },
  biology: { ar: 'الأحياء', en: 'Biology' },
  mathematics: { ar: 'الرياضيات', en: 'Mathematics' },
};

const DIFFICULTY_AR: Record<DifficultyLevel, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
};

function stripMarkdown(text: string): string {
  return text.replace(/^\*\*|\*\*$/g, '').replace(/^#+\s*/, '').trim();
}

function parseAIQuestionsResponse(raw: string, difficultyLabel: string): ScienceGeneratedQuestion[] {
  if (!raw || !raw.trim()) return [];

  // 1. Try JSON parsing
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    const arr = Array.isArray(parsed) ? parsed : parsed?.questions;
    if (Array.isArray(arr)) {
      const normalized = arr
        .map((item: any) => ({
          question: String(item.question || item.questionText || '').trim(),
          answer: String(item.answer || item.correctAnswer || '').trim(),
          difficulty: String(item.difficulty || difficultyLabel).trim(),
          topic: item.topic ? String(item.topic).trim() : undefined,
        }))
        .filter((q) => q.question && q.answer);
      if (normalized.length > 0) return normalized;
    }
  } catch {
    // Fall back to text parsing
  }

  // 2. Fallback: --- delimited blocks
  const blocks = raw.split(/\n?---+\n?/).filter((b) => b.trim());
  return blocks
    .map((block) => {
      const lines = block.trim().split('\n');
      let question = '';
      let answer = '';
      let topic = '';
      let section = '';

      for (const rawLine of lines) {
        const line = stripMarkdown(rawLine);
        if (/^(?:\d+[\.\)]\s*)?السؤال(?:\s*\d+)?\s*:/.test(line)) {
          section = 'question';
          question = line.replace(/^(?:\d+[\.\)]\s*)?السؤال(?:\s*\d+)?\s*:\s*/, '');
        } else if (/^(?:الإجابة|الجواب|الحل)\s*:/.test(line)) {
          section = 'answer';
          answer = line.replace(/^(?:الإجابة|الجواب|الحل)\s*:\s*/, '').trim();
        } else if (/^الموضوع\s*:/.test(line)) {
          section = 'topic';
          topic = line.replace(/^الموضوع\s*:\s*/, '').trim();
        } else if (line) {
          if (section === 'question') question += (question ? ' ' : '') + line;
          else if (section === 'answer') answer += (answer ? '\n' : '') + line;
          else if (section === 'topic') topic += (topic ? ' ' : '') + line;
        }
      }

      return {
        question: question.trim(),
        answer: answer.trim(),
        difficulty: difficultyLabel,
        topic: topic.trim() || undefined,
      };
    })
    .filter((q) => q.question && q.answer);
}

async function generateViaGeminiProxy(
  params: GenerateQuestionsParams,
  effectiveDescription: string
): Promise<ScienceGeneratedQuestion[]> {
  const subjectAr = SUBJECT_NAMES[params.subject].ar;
  const diffAr = DIFFICULTY_AR[params.difficulty];
  const count = Math.min(Math.max(params.questionCount, 1), 50);

  const batchSize = 20;
  const batches = Math.ceil(count / batchSize);
  const allQuestions: ScienceGeneratedQuestion[] = [];

  for (let batch = 0; batch < batches; batch++) {
    const currentCount = Math.min(batchSize, count - batch * batchSize);
    const prompt = `أنت خبير في إعداد الأسئلة التعليمية لمادة ${subjectAr} وفق المنهاج الأردني.
قم بإنشاء ${currentCount} سؤالاً بالمواصفات التالية:
- وصف الأسئلة: ${effectiveDescription}
${params.topics ? `- المواضيع المطلوبة: ${params.topics}` : ''}
- مستوى الصعوبة: ${diffAr}

يجب أن تكون الأسئلة واضحة ومحددة ومناسبة للمنهاج الأردني وتحتوي على إجابات نموذجية مفصلة مع الخطوات والحسابات إن وجدت.
أرجع النتيجة بصيغة JSON Array فقط بالبنية التالية دون أي نص إضافي:
[
  {
    "question": "نص السؤال كاملاً",
    "answer": "الإجابة النموذجية المفصلة مع الخطوات",
    "difficulty": "${diffAr}",
    "topic": "الموضوع"
  }
]`;

    const { url, headers } = await geminiRequest('gemini-3.1-flash-lite', { stream: false });
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.75,
          maxOutputTokens: 8192,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      if (allQuestions.length > 0) break;
      throw new Error(`Gemini proxy error: ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = parseAIQuestionsResponse(text, diffAr);
    allQuestions.push(...parsed);
  }

  return allQuestions;
}

function synthesizeFromCorpus(params: GenerateQuestionsParams): ScienceGeneratedQuestion[] {
  const corpusMap: Record<ScienceSubject, CurriculumTextbookEntry[]> = {
    chemistry: TAWJIHI_CHEMISTRY_2025_CORPUS,
    physics: TAWJIHI_PHYSICS_2025_CORPUS,
    biology: TAWJIHI_BIOLOGY_2025_CORPUS,
    mathematics: TAWJIHI_MATH_2025_CORPUS,
  };

  const entries = corpusMap[params.subject] || [];
  const diffAr = DIFFICULTY_AR[params.difficulty];
  const pool: ScienceGeneratedQuestion[] = [];

  for (const entry of entries) {
    const topicLabel = `${entry.unitName} - ${entry.lessonName}`;

    for (const sq of entry.sampleQuestions || []) {
      pool.push({
        question: sq.questionText,
        answer: `${sq.correctAnswer}${sq.rationale ? `\n\nالتوضيح: ${sq.rationale}` : ''}`,
        difficulty: diffAr,
        topic: topicLabel,
      });
    }

    for (const def of entry.definitions || []) {
      pool.push({
        question: `عرّف المفهوم العلمي التالي في ${entry.subject}: "${def.term}"، مع توضيح أهميته العلمية.`,
        answer: `${def.definition}${def.rawExcerpt ? `\n\nتفصيل إضافي: ${def.rawExcerpt}` : ''}`,
        difficulty: diffAr,
        topic: topicLabel,
      });
    }

    for (const law of entry.laws || []) {
      pool.push({
        question: `اذكر نص "${law.lawName}"${law.formula ? ` واكتب الصيغة الرياضية له` : ''}، ووضح دلالته العلمية.`,
        answer: `${law.rule}${law.formula ? `\nالصيغة الرياضية: ${law.formula}` : ''}`,
        difficulty: diffAr,
        topic: topicLabel,
      });
    }

    for (const cause of entry.causes || []) {
      pool.push({
        question: `فسّر علمياً الظاهرة التالية: ${cause.phenomenon}`,
        answer: cause.cause,
        difficulty: diffAr,
        topic: topicLabel,
      });
    }
  }

  if (pool.length === 0) return [];

  const targetCount = Math.min(Math.max(params.questionCount, 1), 50);
  const result: ScienceGeneratedQuestion[] = [];
  for (let i = 0; i < targetCount; i++) {
    result.push(pool[i % pool.length]);
  }
  return result;
}

export async function generateScienceQuestions(
  params: GenerateQuestionsParams
): Promise<GenerateQuestionsResult> {
  const subjectAr = SUBJECT_NAMES[params.subject].ar;
  const diffAr = DIFFICULTY_AR[params.difficulty];
  const effectiveDescription =
    params.description.trim() ||
    `أسئلة تدريبية واختبارية متنوعة في مادة ${subjectAr}${params.topics?.trim() ? ` حول: ${params.topics.trim()}` : ''}`;

  // Tier 1: Supabase Edge Function (uses GOOGLE_API_KEY in server secrets)
  if (params.functionName) {
    try {
      const { data, error } = await supabase.functions.invoke(params.functionName, {
        body: {
          subject: params.subject,
          description: effectiveDescription,
          topics: params.topics || '',
          questionCount: params.questionCount,
          difficulty: params.difficulty,
        },
      });

      if (!error && Array.isArray(data?.questions) && data.questions.length > 0) {
        const normalized = data.questions.map((q: any) => ({
          question: String(q.question || '').trim(),
          answer: String(q.answer || '').trim(),
          difficulty: String(q.difficulty || diffAr).trim(),
          topic: q.topic ? String(q.topic).trim() : undefined,
        }));
        return { questions: normalized, source: 'edge-function' };
      }
    } catch (err) {
      console.warn('[QuestionBank] Edge function failed, trying gemini-proxy:', err);
    }
  }

  // Tier 2: Direct Gemini Proxy (also uses GOOGLE_API_KEY in server secrets)
  try {
    const proxyQuestions = await generateViaGeminiProxy(params, effectiveDescription);
    if (proxyQuestions.length > 0) {
      return { questions: proxyQuestions, source: 'gemini-proxy' };
    }
  } catch (err) {
    console.warn('[QuestionBank] Gemini proxy failed, using curriculum fallback:', err);
  }

  // Tier 3: Curriculum corpus fallback (offline / rate-limit guarantee)
  const fallbackQuestions = synthesizeFromCorpus(params);
  return { questions: fallbackQuestions, source: 'curriculum-fallback' };
}
