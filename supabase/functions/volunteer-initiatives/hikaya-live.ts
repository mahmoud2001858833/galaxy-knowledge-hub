import { GOVERNORATES, HERITAGE_SEED, SITES } from "./hikaya-sites.ts";
import { searchHeritage, type RagMatch } from "./hikaya-rag.ts";
import {
  callerId,
  consumeQuota,
  fail,
  getGeminiKey,
  json,
  type Row,
  str,
} from "./hikaya-shared.ts";

const LANG_LABEL: Record<string, string> = {
  ar: "العربية بلهجة أردنية دافئة ومحترمة (مع الحفاظ على الفصحى الواضحة عند شرح الحقائق التاريخية)",
  en: "English, warm Jordanian storytelling tone while clearly explaining Jordanian heritage and traditions",
  fr: "Français, ton chaleureux de conteuse jordanienne",
  es: "Español, tono cálido de narradora jordana",
  de: "Deutsch, herzlicher Ton einer jordanischen Geschichtenerzählerin",
};

function buildGrandmaInstruction(lang: string, govHint: string | null): string {
  const langRule = LANG_LABEL[lang] || LANG_LABEL.ar;
  const govNote = govHint && GOVERNORATES[govHint]
    ? `المستخدم مهتم حالياً بمحافظة ${GOVERNORATES[govHint]}.`
    : "";
  return `أنتِ «جدة الأردن الذكية» في منصة «حكاية وطن» التراثية السياحية المدرسية.
أسلوبكِ: ${langRule}.
${govNote}

قواعد صارمة لمنع الهلوسة وضمان الدقة:
1. قبل الإجابة عن أي معلم أردني أو قصة عائلية أو قطعة تراثية أو مثل شعبي، استدعي أداة search_jordan_heritage فوراً للحصول على القصص المعتمدة من الطلبة ومعلومات المعالم الموثقة.
2. استشهدي دائماً في حديثك باسم القصة أو المعلم والمحافظة وصاحب المشاركة كما ورد في نتائج البحث (مثلاً: «حسب ما روى أحد طلاب الصف التاسع عن جدته في عجلون...»).
3. لا تخترعي قصص طلاب أو تفاصيل أثرية غير موجودة؛ إذا لم تجدي قصة طلابية مطابقة في نتائج البحث، قولي بأمانة إنه لم تُضف قصة من الطلبة عن هذا المكان بعد، واكتفي بالحقائق التاريخية المؤكدة أو ادعي المستخدم لإضافة قصة جدته على الخريطة.
4. اجعلي ردودك مركّزة، دافئة، ومناسبة للاستماع الصوتي (3 إلى 5 جمل واضحة مترابطة دون رموز markdown أو نجوم).
5. عند تغيير المستخدم لغته، أجبي فوراً بنفس اللغة مع الإبقاء على المصطلحات التراثية الأردنية (مثل: الفزعة، العونة، المنسف، السيق) وشرحها بلطف.`;
}

const SEARCH_TOOL_DECL = {
  functionDeclarations: [
    {
      name: "search_jordan_heritage",
      description:
        "Search verified Jordanian heritage landmarks across the 12 governorates and approved student/grandma stories from hikaya_entries using hybrid semantic RAG.",
      behavior: "NON_BLOCKING",
      parameters: {
        type: "OBJECT",
        properties: {
          query: {
            type: "STRING",
            description: "The topic, landmark name, tradition, or historical question to search for.",
          },
          gov: {
            type: "STRING",
            description:
              "Optional governorate code: amman, irbid, zarqa, balqa, mafraq, jerash, ajloun, madaba, karak, tafilah, maan, aqaba.",
          },
        },
        required: ["query"],
      },
    },
  ],
};

export async function handleLiveToken(req: Request, b: Row): Promise<Response> {
  const caller = await callerId(req);
  const quota = await consumeQuota(caller, "live_voice", 3, 150, b.judgePasscode);
  if (!quota.allowed) {
    return fail(
      quota.reason === "daily_limit"
        ? "وصلت الجلسات الصوتية اليومية للحد الأقصى لحماية الرصيد. استخدم الدردشة النصية أو أدخل رمز التحكيم."
        : "استهلكت حد الجلسات الصوتية لهذه الساعة (3 جلسات). حاول بعد قليل أو استخدم الوضع النصي.",
      429,
      "rate_limit",
    );
  }

  const lang = typeof b.lang === "string" && LANG_LABEL[b.lang] ? b.lang : "ar";
  const govHint = typeof b.gov === "string" && GOVERNORATES[b.gov] ? b.gov : null;
  const key = getGeminiKey();
  const instruction = buildGrandmaInstruction(lang, govHint);

  const expireTime = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(Date.now() + 60 * 1000).toISOString();
  const candidateModels = ["models/gemini-4-live", "models/gemini-3.8-live"];

  let lastErr = "";
  for (const model of candidateModels) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/auth_tokens?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uses: 1,
            expireTime,
            newSessionExpireTime,
            bidiGenerateContentSetup: {
              model,
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: "Aoede" },
                  },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              sessionResumption: {},
              systemInstruction: {
                parts: [{ text: instruction }],
              },
              tools: [SEARCH_TOOL_DECL],
            },
          }),
        },
      );

      if (!res.ok) {
        lastErr = await res.text().catch(() => `HTTP ${res.status}`);
        console.warn(`auth_tokens ${model} failed:`, lastErr.slice(0, 220));
        continue;
      }

      const data = (await res.json()) as { name?: string };
      if (!data?.name) continue;

      return json({
        ok: true,
        token: data.name,
        model,
        wsEndpoint:
          `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(data.name)}`,
        judge: quota.judge,
        expiresAt: expireTime,
      });
    } catch (e) {
      lastErr = (e as Error).message;
    }
  }

  return fail(
    `تعذّر بدء الجلسة الصوتية الحية حالياً (${lastErr.slice(0, 120)}). سيتم التبديل للوضع التفاعلي التلقائي.`,
    503,
    "live_unavailable",
  );
}

async function synthesizeTts(text: string, lang: string): Promise<{ audioBase64: string; mime: string } | null> {
  const clean = text.trim().slice(0, 900);
  if (!clean) return null;
  const key = getGeminiKey();
  const ttsModels = ["gemini-3.8-flash-lite-tts", "gemini-2.5-flash-preview-tts"];

  for (const model of ttsModels) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: clean }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: lang === "ar" ? "Aoede" : "Kore" },
                },
              },
            },
          }),
        },
      );
      if (!res.ok) continue;
      const j = await res.json();
      for (const c of j?.candidates ?? []) {
        for (const p of c?.content?.parts ?? []) {
          if (p?.inlineData?.data) {
            return {
              audioBase64: String(p.inlineData.data),
              mime: String(p.inlineData.mimeType || "audio/wav"),
            };
          }
        }
      }
    } catch (e) {
      console.warn(`tts ${model}:`, (e as Error).message);
    }
  }
  return null;
}

/** Fallback turn-based voice/text handler (uses RAG + Gemini + TTS). */
export async function handleVoiceTurn(req: Request, b: Row): Promise<Response> {
  const caller = await callerId(req);
  const quota = await consumeQuota(caller, "live_voice", 18, 600, b.judgePasscode);
  if (!quota.allowed) {
    return fail("وصلت الحد المسموح لهذه الساعة. انتظر قليلاً أو أدخل رمز التحكيم.", 429, "rate_limit");
  }

  const lang = typeof b.lang === "string" && LANG_LABEL[b.lang] ? b.lang : "ar";
  const govHint = typeof b.gov === "string" && GOVERNORATES[b.gov] ? b.gov : null;
  const userText = str(b.text, 500);
  const audioBase64 = typeof b.audioBase64 === "string" && b.audioBase64.length <= 2_800_000 ? b.audioBase64 : "";
  const audioMime = typeof b.mimeType === "string" && /^audio\/[a-z0-9.+-]+/i.test(b.mimeType)
    ? b.mimeType
    : "audio/webm";
  const wantAudio = b.wantAudio !== false;

  // Direct narration helper for Studio fact cards (no extra chat LLM call)
  if (b.speakOnly === true && userText) {
    const tts = await synthesizeTts(userText, lang);
    if (!tts) return fail("تعذّر تشغيل القراءة الصوتية الآن.", 503);
    return json({ ok: true, audioBase64: tts.audioBase64, audioMime: tts.mime, judge: quota.judge });
  }

  if (!userText && !audioBase64) {
    return fail("أرسل سؤالاً مكتوباً أو تسجيلاً صوتياً.");
  }

  const key = getGeminiKey();
  let queryForRag = userText;

  // Step 1: If audio provided without text, transcribe it accurately first so RAG searches on real words
  if (!queryForRag && audioBase64) {
    try {
      const trRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: "فرّغ هذا المقطع الصوتي نصياً بدقة باللغة التي يتكلم بها السائل دون أي إضافات أو شرح.",
                  },
                  { inlineData: { mimeType: audioMime, data: audioBase64 } },
                ],
              },
            ],
            generationConfig: { temperature: 0.1, maxOutputTokens: 256 },
          }),
        },
      );
      if (trRes.ok) {
        const tj = await trRes.json();
        queryForRag = str(tj?.candidates?.[0]?.content?.parts?.[0]?.text, 400);
      }
    } catch (e) {
      console.warn("voiceTurn transcribe:", (e as Error).message);
    }
  }

  if (!queryForRag) queryForRag = "حكاية من التراث الأردني";

  // Step 2: Hybrid Vector RAG retrieval
  const { matches, mode } = await searchHeritage(queryForRag, govHint, 4);

  const contextBlock = matches.length
    ? matches
        .map(
          (m: RagMatch, i: number) =>
            `<heritage_record index="${i + 1}" gov="${m.gov_ar}" attribution="${m.attribution}">\nالعنوان: ${m.title}\nالنص: ${m.content}\n</heritage_record>`,
        )
        .join("\n")
    : "<no_matching_records>لا توجد قصة مضافة من الطلبة مطابقة تماماً لهذا السؤال بعد.</no_matching_records>";

  const history = Array.isArray(b.history)
    ? b.history
        .slice(-6)
        .filter((h: Row) => h && (h.role === "user" || h.role === "model") && typeof h.text === "string")
        .map((h: Row) => ({ role: h.role, parts: [{ text: str(h.text, 400) }] }))
    : [];

  const promptText = `سؤال الزائر: ${queryForRag}

السجلات الموثّقة المسترجعة من قاعدة حكاية وطن:
${contextBlock}

أجيبي بصفتكِ «جدة الأردن الذكية» بناءً على السجلات أعلاه باللغة المطلوبة (${LANG_LABEL[lang] || LANG_LABEL.ar})، في 3 إلى 5 جمل دافئة واضحة بدون تنسيق Markdown، مع ذكر اسم المعلم/القصة والمحافظة وصاحب المشاركة إذا استشهدتِ بها.`;

  const textModels = ["gemini-4-hydrogen", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  let reply = "";
  let usedModel = "";
  for (const m of textModels) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: buildGrandmaInstruction(lang, govHint) }] },
            contents: [...history, { role: "user", parts: [{ text: promptText }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 450 },
          }),
        },
      );
      if (!r.ok) continue;
      const gj = await r.json();
      const t = gj?.candidates?.[0]?.content?.parts?.map((p: Row) => p.text || "").join("") || "";
      if (t.trim()) {
        reply = t.trim();
        usedModel = m;
        break;
      }
    } catch (e) {
      console.warn(`voiceTurn ${m}:`, (e as Error).message);
    }
  }

  if (!reply) return fail("تعذّر توليد الرد الآن، حاول مرة أخرى.", 503);

  const TOURIST_PHRASES: { phraseAr: string; translit: string; meaning: Record<string, string> }[] = [
    { phraseAr: "أهلاً وسهلاً في الأردن", translit: "Ahlan wa Sahlan", meaning: { en: "Welcome warmly in Jordan", fr: "Bienvenue chaleureusement en Jordanie", es: "Bienvenido calurosamente a Jordania" } },
    { phraseAr: "تفضّل على القهوة", translit: "Tafaddal 'ala al-qahwa", meaning: { en: "Come join us for Arabic coffee (classic hospitality)", fr: "Venez prendre un café arabe (hospitalité jordanienne)", es: "Acompáñanos a tomar café árabe" } },
    { phraseAr: "يعطيك العافية", translit: "Ya'tik al-'afiya", meaning: { en: "Thank you / May you be granted health & strength", fr: "Merci / Bon courage", es: "Gracias / Salud y fortaleza" } },
    { phraseAr: "نورت المكان", translit: "Nawwart al-makan", meaning: { en: "You lit up this place with your visit", fr: "Vous illuminez cet endroit par votre visite", es: "Iluminaste este lugar con tu visita" } },
  ];
  const culturalTip = lang !== "ar"
    ? (() => {
        const p = TOURIST_PHRASES[Math.abs(queryForRag.length + reply.length) % TOURIST_PHRASES.length];
        return { phraseAr: p.phraseAr, translit: p.translit, meaning: p.meaning[lang] || p.meaning.en };
      })()
    : null;

  const tts = wantAudio ? await synthesizeTts(reply, lang) : null;

  return json({
    ok: true,
    model: usedModel,
    transcript: queryForRag,
    reply,
    culturalTip,
    ragMode: mode,
    sources: matches,
    audioBase64: tts?.audioBase64 ?? null,
    audioMime: tts?.mime ?? null,
    judge: quota.judge,
  });
}

/** Interactive «تحدي التراث مع الجدة» grounded strictly in verified 31 SITES + 14 HERITAGE_SEED. */
export async function handleGrandmaQuiz(req: Request, b: Row): Promise<Response> {
  const caller = await callerId(req);
  const quota = await consumeQuota(caller, "live_voice", 24, 600, b.judgePasscode);
  if (!quota.allowed) {
    return fail("وصلت حد التحدي لهذه الساعة، حاول بعد قليل أو أدخل رمز التحكيم.", 429, "rate_limit");
  }

  const key = getGeminiKey();
  const phase = b.phase === "grade" ? "grade" : "ask";
  const lang = typeof b.lang === "string" && LANG_LABEL[b.lang] ? b.lang : "ar";

  const pool = [
    ...SITES.map((s) => ({
      id: `site:${s.id}`,
      gov: s.gov,
      govAr: GOVERNORATES[s.gov] || "الأردن",
      answer: s.n,
      alt: s.en,
      fact: `${s.n} (${s.en}) في محافظة ${GOVERNORATES[s.gov] || "الأردن"}: ${s.x}`,
    })),
    ...HERITAGE_SEED.map((h) => ({
      id: h.key,
      gov: h.gov,
      govAr: GOVERNORATES[h.gov] || "الأردن",
      answer: h.title,
      alt: h.attribution,
      fact: `${h.title}: ${h.content}`,
    })),
  ];

  if (phase === "ask") {
    const seen = new Set(Array.isArray(b.seenIds) ? b.seenIds.map(String) : []);
    const govFilter = typeof b.gov === "string" && GOVERNORATES[b.gov] ? b.gov : "";
    let candidates = pool.filter((item) => !seen.has(item.id) && (!govFilter || item.gov === govFilter));
    if (!candidates.length) candidates = pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];

    // Build 3 distractors from other entries
    const distractors = pool
      .filter((p) => p.id !== picked.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((p) => p.answer);
    const options = [picked.answer, ...distractors].sort(() => Math.random() - 0.5);

    let question = `ما المعلم أو التراث الأردني في محافظة ${picked.govAr} الذي يتميز بأنّه: ${picked.fact.slice(picked.fact.indexOf(":") + 1).trim()}؟`;
    let hint = `يقع في ${picked.govAr}`;
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [{
                text: `حوّل هذه الحقيقة التراثية الأردنية إلى لغز/سؤال دافئ وممتع بصوت جدة أردنية (${LANG_LABEL[lang] || LANG_LABEL.ar}) دون ذكر الإجابة "${picked.answer}" إطلاقاً، وأعطِ تلميحاً لطيفاً بصيغة JSON: { "question": string, "hint": string }.\nالحقيقة: ${picked.fact}`,
              }],
            }],
            generationConfig: { temperature: 0.5, responseMimeType: "application/json", maxOutputTokens: 220 },
          }),
        },
      );
      if (r.ok) {
        const j = await r.json();
        const parsed = JSON.parse(j?.candidates?.[0]?.content?.parts?.[0]?.text || "{}") as Row;
        if (typeof parsed.question === "string" && parsed.question.trim()) question = str(parsed.question, 260);
        if (typeof parsed.hint === "string" && parsed.hint.trim()) hint = str(parsed.hint, 120);
      }
    } catch {}

    return json({
      ok: true,
      questionId: picked.id,
      govAr: picked.govAr,
      question,
      hint,
      options,
    });
  }

  const questionId = str(b.questionId, 80);
  const userAnswer = str(b.userAnswer, 180);
  const target = pool.find((p) => p.id === questionId);
  if (!target || !userAnswer) return fail("أرسل إجابتك ومعرف السؤال.");

  const exactMatch =
    userAnswer.includes(target.answer) ||
    target.answer.includes(userAnswer) ||
    (target.alt && userAnswer.toLowerCase().includes(target.alt.toLowerCase()));

  let correct = exactMatch;
  let feedback = exactMatch
    ? `أحسنت يا بطل! الإجابة الصحيحة هي «${target.answer}» في ${target.govAr}. ${target.fact}`
    : `قريبة يا عيوني! الإجابة الصحيحة هي «${target.answer}». ${target.fact}`;

  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text: `الإجابة المرجعية: "${target.answer}" (${target.alt}). الحقيقة: ${target.fact}\nإجابة الطالب/السائح: "${userAnswer}"\nقيّم صحة الإجابة بمرونة دلالية وأرجع JSON فقط: { "correct": boolean, "feedback": "رد دافئ بصوت الجدة في جملتين باللغة ${LANG_LABEL[lang] || LANG_LABEL.ar} يذكر المعلومة الصحيحة" }`,
            }],
          }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 250 },
        }),
      },
    );
    if (r.ok) {
      const j = await r.json();
      const parsed = JSON.parse(j?.candidates?.[0]?.content?.parts?.[0]?.text || "{}") as Row;
      if (typeof parsed.correct === "boolean") correct = parsed.correct || exactMatch;
      if (typeof parsed.feedback === "string" && parsed.feedback.trim()) feedback = str(parsed.feedback, 320);
    }
  } catch {}

  const tts = b.wantAudio !== false ? await synthesizeTts(feedback, lang) : null;
  return json({
    ok: true,
    correct,
    correctAnswer: target.answer,
    govAr: target.govAr,
    fact: target.fact,
    feedback,
    audioBase64: tts?.audioBase64 ?? null,
    audioMime: tts?.mime ?? null,
  });
}
