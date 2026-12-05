import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { formatReferenceContext, searchReferenceBooks } from "../_shared/reference-knowledge.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { callGatewayMeta, geminiProvider } from "../_shared/ai-gateway.ts"

const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } })

/** يقرأ JSON من رد النموذج حتى لو لفّه بـ ```json أو كتب قبله كلام. */
function parseJsonLoose(text: string): any {
  const t = String(text ?? "").replace(/```(?:json)?/gi, "").trim()
  try { return JSON.parse(t) } catch { /* try the outermost object */ }
  const a = t.indexOf("{"), b = t.lastIndexOf("}")
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1))
  throw new Error("الرد مش JSON")
}
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n)

/** مساعدو «فلك المعرفة» (مولّد الجداول واستوديو الامتحانات) كانوا يرجعوا قوالب ثابتة مهما سأل الطالب
 * (ملاحظة المدقق 5ب). هون توليد حقيقي بمخرجات JSON بنتحقق منها قبل ما نرجعها. */
async function structured(mode: "table" | "exam", message: string, opts: { grade?: string; subject?: string; count?: number }, userId: string | null) {
  const g = geminiProvider()
  if (!g) throw new Error("مفتاح الذكاء الاصطناعي مش مضبوط")
  const ctx = formatReferenceContext(await searchReferenceBooks(message))
  const count = Math.min(Math.max(Number(opts.count) || 8, 3), 15)
  const sys = mode === "table"
    ? `أنت مولّد جداول تعليمية لطلاب المنهاج الأردني. أرجع JSON فقط بهذا الشكل بدون أي نص آخر:
{"title":"...","description":"جملة واحدة","category":"schedule|comparison|grades|revision|custom","columns":["..."],"rows":[["..."]]}
القواعد: 3 إلى 6 أعمدة، 4 إلى 14 صفاً، كل صف بنفس عدد الأعمدة، خلايا قصيرة دقيقة علمياً ومناسبة تماماً لطلب الطالب (مثلاً جدول دراسي بأيام وساعات حقيقية إذا طلب جدولاً دراسياً، أو مقارنة بخصائص حقيقية إذا طلب مقارنة). بالعربية الفصحى المبسطة.`
    : `أنت معدّ امتحانات للمنهاج الأردني${opts.grade ? ` للصف ${opts.grade}` : ""}${opts.subject ? ` في مادة ${opts.subject}` : ""}. أرجع JSON فقط بدون أي نص آخر:
{"title":"...","subject":"...","grade":"...","questions":[{"question":"...","options":["أ","ب","ج","د"],"correctIndex":0,"explanation":"...","bloomLevel":"تذكر|فهم|تطبيق|تحليل|تقويم"}]}
القواعد: ${count} أسئلة اختيار من متعدد بأربعة بدائل، إجابة صحيحة واحدة مؤكدة علمياً، مموّهات معقولة، شرح قصير للإجابة، ونوّع مستويات بلوم ومواقع الإجابة الصحيحة. التزم بمحتوى المنهاج.`
  const { msg } = await callGatewayMeta({
    service, providers: [g], fnName: `falak-knowledge-ai:${mode}`, userId,
    messages: [{ role: "system", content: sys }, { role: "user", content: `طلب الطالب: ${message}${ctx}` }],
    maxTokens: mode === "table" ? 2500 : 4000, temperature: 0.5,
  })
  const j = parseJsonLoose(msg.content ?? "")
  if (mode === "table") {
    const columns: string[] = (Array.isArray(j.columns) ? j.columns : []).map((c: unknown) => clip(c, 60)).filter(Boolean).slice(0, 8)
    const rows: string[][] = (Array.isArray(j.rows) ? j.rows : []).filter(Array.isArray).slice(0, 30)
      .map((r: unknown[]) => columns.map((_, i) => clip(r[i], 200)))
    if (columns.length < 2 || rows.length < 1) throw new Error("الجدول ناقص")
    const cats = ["schedule", "comparison", "grades", "revision", "custom"]
    return { table: { title: clip(j.title, 120) || message.slice(0, 80), description: clip(j.description, 240), category: cats.includes(j.category) ? j.category : "custom", columns, rows } }
  }
  const blooms = ["تذكر", "فهم", "تطبيق", "تحليل", "تقويم"]
  const questions = (Array.isArray(j.questions) ? j.questions : [])
    .map((q: any, i: number) => ({
      id: `ai-${i + 1}`,
      question: clip(q?.question, 500),
      options: (Array.isArray(q?.options) ? q.options : []).map((o: unknown) => clip(o, 200)).filter(Boolean).slice(0, 4),
      correctIndex: Number(q?.correctIndex),
      explanation: clip(q?.explanation, 600),
      bloomLevel: blooms.includes(q?.bloomLevel) ? q.bloomLevel : "فهم",
    }))
    .filter((q: any) => q.question && q.options.length >= 2 && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < q.options.length)
  if (questions.length < 3) throw new Error("الأسئلة الناتجة قليلة")
  return { exam: { id: `ai-${Date.now()}`, title: clip(j.title, 140) || `امتحان: ${message.slice(0, 60)}`, subject: clip(j.subject, 40) || opts.subject || "عام", grade: clip(j.grade, 40) || opts.grade || "", durationMinutes: Math.max(5, Math.round(questions.length * 1.5)), questions } }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const LOVABLE_API_KEY = (Deno.env.get('GOOGLE_API_KEY') || Deno.env.get('LOVABLE_API_KEY'))!;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, image, userName, hasImage, mode, grade, subject, count } = await req.json()

    if (mode === 'table' || mode === 'exam') {
      if (!String(message ?? '').trim()) {
        return new Response(JSON.stringify({ error: 'اكتب طلبك أولاً' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }
      let userId: string | null = null
      const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
      if (auth) userId = (await service.auth.getUser(auth)).data.user?.id ?? null
      try {
        const out = await structured(mode, String(message).slice(0, 1500), { grade, subject, count }, userId)
        return new Response(JSON.stringify(out), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      } catch (e: any) {
        console.error(`falak ${mode} failed`, e?.message)
        return new Response(JSON.stringify({ error: mode === 'table' ? 'ما قدرنا نولّد الجدول هلأ، جرّب بعد شوي أو غيّر صياغة الطلب.' : 'ما قدرنا نولّد الامتحان هلأ، جرّب بعد شوي.', details: String(e?.message ?? e).slice(0, 200) }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }
    }
    
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'LOVABLE_API_KEY غير مكون' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Personalized greeting with user name
    const personalizedGreeting = userName ? `مرحباً ${userName}! ` : "أهلاً بك! ";
    
    let analysisPrompt = '';
    
    if (hasImage && image) {
      // Image analysis prompt
      analysisPrompt = `${personalizedGreeting}أنا مساعدك الذكي المتخصص في المنهاج الأردني. سأحلل الصورة وأقدم لك إجابة شاملة ومفصلة.

السؤال/الطلب: ${message || "تحليل الصورة المرفقة"}

قدم إجابة كاملة وشاملة وواضحة تتضمن:

📋 تحليل شامل:
- وصف دقيق ومفصل لكل عنصر في الصورة
- تحديد الموضوع الرئيسي والمفاهيم المتعلقة
- ربط المحتوى بالمنهاج الأردني والصف المناسب

📚 شرح تفصيلي كامل:
- شرح المفاهيم الموجودة بتفاصيل علمية دقيقة
- القوانين والمبادئ المتعلقة مع شرح مفصل لكل منها
- أمثلة توضيحية وتطبيقات عملية واقعية
- تفسير واضح لكل خطوة بالتفصيل

💡 نصائح وإرشادات عملية:
- نصائح محددة للاستفادة من هذه المعلومات
- كيفية تطبيق المفاهيم في الامتحانات
- تلميحات للحفظ والفهم الأفضل

اكتب إجابة واحدة متكاملة ومفصلة (على الأقل 200 كلمة) تتضمن جميع النقاط أعلاه بأسلوب واضح ومتسلسل وسلس.`;
    } else {
      // Regular question prompt
      analysisPrompt = `${personalizedGreeting}أنا مساعدك الذكي المتخصص في المنهاج الأردني. سأجيب على سؤالك بشكل شامل ومفصل.

السؤال: ${message}

قدم إجابة كاملة وشاملة تتضمن:

🎯 تحليل السؤال:
- تحديد المطلوب من السؤال بدقة
- ربط السؤال بالمنهاج الأردني والوحدة المناسبة
- شرح أهمية هذا الموضوع وتطبيقاته

📖 شرح تفصيلي كامل:
- شرح علمي دقيق للموضوع
- القوانين والمبادئ مع شرح كل منها
- أمثلة عملية وتطبيقات واقعية
- تفسير كل نقطة بالتفصيل مع الأسباب والمبررات

💡 نصائح وإرشادات:
- نصائح محددة للفهم والحفظ
- كيفية استخدام المعلومات في الامتحانات
- طرق للممارسة والتدريب الفعال

اكتب إجابة واحدة متكاملة ومفصلة (على الأقل 200 كلمة) تتضمن جميع النقاط أعلاه بأسلوب واضح ومتسلسل وسلس.`;
    }

    analysisPrompt += formatReferenceContext(await searchReferenceBooks(String(message ?? '')));

    console.log('🤖 Calling Lovable AI Gateway...');

    // Prepare messages for Lovable AI
    const messages: any[] = [
      { role: 'system', content: 'أنت مساعد تعليمي ذكي متخصص في المنهاج الأردني.' }
    ];

    if (hasImage && image) {
      const base64Image = image.split(',')[1] || image;
      messages.push({
        role: 'user',
        content: [
          { type: 'text', text: analysisPrompt },
          { 
            type: 'image_url',
            image_url: { url: `data:image/jpeg;base64,${base64Image}` }
          }
        ]
      });
    } else {
      messages.push({ role: 'user', content: analysisPrompt });
    }

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gemini-3.1-flash-lite',
        messages,
        temperature: 0.9,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'تم تجاوز الحد المسموح، يرجى المحاولة لاحقاً' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'يرجى إضافة رصيد للحساب' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const fullResponse = data.choices?.[0]?.message?.content || "عذراً، لم أتمكن من معالجة طلبك";

    console.log('✅ Response generated successfully');

    // Generate embedded video suggestions for the platform
    const videoSuggestions = [
      {
        title: `شرح شامل: ${message?.substring(0, 40) || 'المفهوم الأساسي'}`,
        url: `/educational-videos?topic=${encodeURIComponent(message || 'منهاج اردني')}`,
        type: 'platform'
      },
      {
        title: `تطبيقات عملية: ${message?.substring(0, 35) || 'الموضوع'}`,
        url: `/educational-videos?category=practical&topic=${encodeURIComponent(message || 'تطبيقات')}`,
        type: 'platform'
      },
      {
        title: `حلول تفاعلية: ${message?.substring(0, 30) || 'المسائل'}`,
        url: `/educational-videos?category=solutions&topic=${encodeURIComponent(message || 'حلول')}`,
        type: 'platform'
      }
    ];

    // Generate related questions
    const relatedQuestions = [
      `كيف يمكن تطبيق مفهوم ${message?.split(' ')[0] || 'هذا'} في الحياة العملية؟`,
      `ما هي التمارين العملية على ${message?.split(' ')[0] || 'هذا الموضوع'}؟`,
      `اشرح لي الأخطاء الشائعة في ${message?.split(' ')[0] || 'هذا المفهوم'}`,
      `أعطني مثال تفصيلي على ${message?.substring(0, 20) || 'الموضوع'}...`
    ];

    return new Response(
      JSON.stringify({
        answer: fullResponse,
        videoSuggestions,
        relatedQuestions
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error: any) {
    console.error('❌ Error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'حدث خطأ في معالجة الطلب',
        details: error?.message || 'Unknown error'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
})
