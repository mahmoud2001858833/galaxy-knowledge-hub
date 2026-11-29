import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];

function stripMarkdown(text: string): string {
  return text.replace(/^\*\*|\*\*$/g, '').replace(/^#+\s*/, '').trim();
}

function parseQuestionsText(raw: string, difficultyArabic: string) {
  // Try JSON parse first
  try {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    const arr = Array.isArray(parsed) ? parsed : parsed?.questions;
    if (Array.isArray(arr) && arr.length > 0) {
      return arr
        .map((item: any) => ({
          question: String(item.question || '').trim(),
          answer: String(item.answer || '').trim(),
          difficulty: String(item.difficulty || difficultyArabic).trim(),
          topic: item.topic ? String(item.topic).trim() : undefined,
        }))
        .filter((q: any) => q.question && q.answer);
    }
  } catch {
    // Fall back to text block parsing
  }

  const questionBlocks = raw.split(/\n?---+\n?/).filter((block) => block.trim());
  return questionBlocks
    .map((block) => {
      const lines = block.trim().split('\n');
      let question = '';
      let answer = '';
      let topic = '';
      let currentSection = '';

      for (const rawLine of lines) {
        const line = stripMarkdown(rawLine);
        if (/^(?:\d+[\.\)]\s*)?السؤال(?:\s*\d+)?\s*:/.test(line)) {
          currentSection = 'question';
          question = line.replace(/^(?:\d+[\.\)]\s*)?السؤال(?:\s*\d+)?\s*:\s*/, '');
        } else if (/^(?:الإجابة|الجواب|الحل)\s*:/.test(line)) {
          currentSection = 'answer';
          answer = line.replace(/^(?:الإجابة|الجواب|الحل)\s*:\s*/, '').trim();
        } else if (/^الموضوع\s*:/.test(line)) {
          currentSection = 'topic';
          topic = line.replace(/^الموضوع\s*:\s*/, '').trim();
        } else if (line) {
          if (currentSection === 'question') question += (question ? ' ' : '') + line;
          else if (currentSection === 'answer') answer += (answer ? '\n' : '') + line;
          else if (currentSection === 'topic') topic += (topic ? ' ' : '') + line;
        }
      }

      return {
        question: question.trim(),
        answer: answer.trim(),
        difficulty: difficultyArabic,
        topic: topic.trim() || undefined,
      };
    })
    .filter((q) => q.question && q.answer);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const description = String(body.description || '').trim();
    const topics = String(body.topics || '').trim();
    const questionCount = Math.min(Math.max(Number(body.questionCount) || 10, 1), 50);
    const difficulty = String(body.difficulty || 'medium');
    const subject = String(body.subject || 'science');

    const apiKey =
      Deno.env.get('GOOGLE_API_KEY') ||
      Deno.env.get('GEMINI_API_KEY') ||
      Deno.env.get('LOVABLE_API_KEY') ||
      Deno.env.get('GOOGLE_AI_API_KEY');

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GOOGLE_API_KEY is not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const difficultyArabic =
      ({
        easy: 'سهل',
        medium: 'متوسط',
        hard: 'صعب',
      } as Record<string, string>)[difficulty] || 'متوسط';

    const subjectArabic =
      ({
        chemistry: 'الكيمياء',
        physics: 'الفيزياء',
        biology: 'الأحياء',
        mathematics: 'الرياضيات',
        science: 'العلوم',
      } as Record<string, string>)[subject] || subject;

    const effectiveDescription =
      description ||
      `أسئلة تدريبية واختبارية متنوعة في مادة ${subjectArabic}${topics ? ` حول: ${topics}` : ''}`;

    const batchSize = 20;
    const batches = Math.ceil(questionCount / batchSize);
    let allQuestions: any[] = [];

    for (let batch = 0; batch < batches; batch++) {
      const currentBatchSize = Math.min(batchSize, questionCount - batch * batchSize);

      const prompt = `أنت خبير في إعداد الأسئلة التعليمية لمادة ${subjectArabic} وفق المنهاج الأردني.
قم بإنشاء ${currentBatchSize} سؤالاً تعليمياً عالي الجودة بالمواصفات التالية:
- وصف الأسئلة: ${effectiveDescription}
${topics ? `- المواضيع المطلوبة: ${topics}` : ''}
- مستوى الصعوبة: ${difficultyArabic}

يجب أن تكون الأسئلة:
1. واضحة ومحددة وعلمية دقيقة.
2. متنوعة وتغطي جوانب متعددة من الموضوع.
3. تحتوي على إجابات نموذجية مفصلة مع الخطوات والحسابات أو القوانين إن وجدت.

أرجع النتيجة بصيغة JSON Array فقط بالبنية التالية دون أي نص إضافي:
[
  {
    "question": "نص السؤال كاملاً",
    "answer": "الإجابة النموذجية المفصلة مع الخطوات",
    "difficulty": "${difficultyArabic}",
    "topic": "اسم الموضوع"
  }
]`;

      let response: Response | null = null;
      for (const model of MODELS) {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.75,
                maxOutputTokens: 8192,
                responseMimeType: 'application/json',
              },
            }),
          }
        );
        if (response.status !== 404) break;
      }

      if (!response || !response.ok) {
        const status = response?.status || 500;
        const errText = response ? await response.text() : 'No response';
        console.error('Gemini API error:', status, errText);
        if (allQuestions.length > 0) break;
        throw new Error(`AI API error: ${status}`);
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawText) {
        if (allQuestions.length > 0) break;
        throw new Error('Invalid response from Gemini API');
      }

      const batchQuestions = parseQuestionsText(rawText, difficultyArabic);
      allQuestions = allQuestions.concat(batchQuestions);
    }

    return new Response(
      JSON.stringify({ questions: allQuestions }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'حدث خطأ في معالجة الطلب' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
