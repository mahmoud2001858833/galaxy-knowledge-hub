import { GOVERNORATES } from "./hikaya-sites.ts";
import {
  callerId,
  consumeQuota,
  fail,
  getGeminiKey,
  getImageGeminiKey,
  json,
  type Row,
  service,
  sha256Hex,
  str,
  SUPABASE_URL,
} from "./hikaya-shared.ts";

export type RestoreMode = "restore" | "reconstruct";
export type RestoreIntensity = "conservative" | "vivid";

export interface Hotspot {
  x: number;
  y: number;
  labelAr: string;
  detailAr: string;
}

export interface HistoricalCard {
  detectedElement: string;
  historicalEra: string;
  architecturalMaterials: string;
  restoredDetails: string[];
  changesSummaryAr: string;
  changesSummaryEn: string;
  didYouKnowAr: string;
  suggestedQuestionAr: string;
  hotspots: Hotspot[];
}

function parseBase64Image(raw: unknown): { bytes: Uint8Array; b64: string; mime: "image/jpeg" | "image/webp" | "image/png" } | null {
  if (typeof raw !== "string" || !raw) return null;
  const clean = raw.replace(/^data:[^;]+;base64,/, "").trim();
  if (!clean || clean.length > 2_000_000) return null;
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  if (bytes.length < 64) return null;
  const ascii = (a: number, b: number) => String.fromCharCode(...bytes.slice(a, b));
  let mime: "image/jpeg" | "image/webp" | "image/png" | null = null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) mime = "image/jpeg";
  else if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) mime = "image/png";
  else if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") mime = "image/webp";
  if (!mime) return null;
  return { bytes, b64: clean, mime };
}

async function precheckAndAnalyze(
  b64: string,
  mime: string,
  mode: RestoreMode,
  govAr: string,
  siteHint: string,
): Promise<{
  safe: boolean;
  relevant: boolean;
  reasonAr: string;
  card: HistoricalCard;
}> {
  const key = getGeminiKey();
  const systemPrompt = `أنت مدقق تراثي وأمني في منصة «حكاية وطن» المدرسية الأردنية.
افحص الصورة المرفوعة وحدد بدقة بصيغة JSON فقط (بصيغة التقرير المتحفي المنجز دون استعمال كلمة "سيتم"):
- safe (boolean): هل الصورة آمنة تماماً ومناسبة لطلبة المدارس ولا تحتوي أي عنف أو محتوى غير لائق؟
- relevant (boolean): إذا كان الوضع restore، هل هي صورة عائلية قديمة أو قطعة تراثية أو مبنى/مكان/وثيقة؟ وإذا كان الوضع reconstruct، هل هي صورة معلم أثري أو بناية تاريخية أو موقع تراثي/أطلال؟ (ارفض صور الشاشات الرقمية/الميمز/صفحات الكود/الأشياء الحديثة غير ذات الصلة).
- reasonAr (string): سبب مهذب بالعربية إذا كانت safe=false أو relevant=false، أو فارغ إذا مقبولة.
- detectedElement (string): اسم وموضوع المعلم أو القطعة بالعربية.
- historicalEra (string): الحقبة أو الفترة التاريخية بالعربية.
- architecturalMaterials (string): المواد والألوان التاريخية المميّزة (مثلاً: الحجر الكلسي الجرشي، الحجر الرملي النبطي الوردي، البازلت الأسود، النحاس المطروق، التطريز الفلاحي).
- restoredDetails (string[]): مصفوفة من 3 نقاط قصيرة ومحددة توضّح أبرز التفاصيل التي تُرمم أو يُعاد إعمارها بصرياً.
- changesSummaryAr (string): وصف بصيغة الحاضر أو الماضي المنجز لما أُعيد إعماره أو ترميمه في الصورة الناتجة بدقة علمية (جملتان).
- changesSummaryEn (string): 1-2 sentence English historical caption describing what was restored or reconstructed.
- didYouKnowAr (string): معلومة تاريخية أو سياحية شيّقة وموثّقة من جملة واحدة عن هذا النوع من التراث الأردني.
- suggestedQuestionAr (string): سؤال مباشر بالعربية يمكن للطالب طرحه الآن على «جدة الأردن الذكية» حول هذا المعلم أو القطعة.
- hotspots (array): مصفوفة من 3 نقاط تفاعلية داخل الصورة توضّح أبرز الأجزاء الأثرية أو العناصر التراثية: لكل عنصر { x: number (12..88 كنسبة مئوية من اليسار), y: number (12..88 كنسبة مئوية من الأعلى), labelAr: string (اسم الجزء في 3 كلمات), detailAr: string (شرح تاريخي/ترميمي من جملة) }.`;

  const userText = `الوضع المطلوب: ${mode === "restore" ? "ترميم وتلوين صورة قديمة أو قطعة تراثية" : "إعادة إعمار بصري لمعلم أثري متهدم"}.
المحافظة (إن وجدت): ${govAr || "غير محددة"}.
تلميح المستخدم: ${siteHint || "لا يوجد"}.`;

  const models = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  for (const m of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [
              {
                role: "user",
                parts: [
                  { text: userText },
                  { inlineData: { mimeType: mime, data: b64 } },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
              maxOutputTokens: 900,
            },
          }),
        },
      );
      if (!res.ok) continue;
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const parsed = JSON.parse(raw) as Row;
      const elName = str(parsed.detectedElement, 160) || (mode === "restore" ? "صورة تراثية أردنية" : "معلم أثري أردني");
      const details = Array.isArray(parsed.restoredDetails)
        ? parsed.restoredDetails.map((d: unknown) => str(d, 110)).filter(Boolean).slice(0, 3)
        : [];
      const rawSpots = Array.isArray(parsed.hotspots) ? parsed.hotspots : [];
      const hotspots: Hotspot[] = rawSpots
        .map((s: Row, idx: number) => ({
          x: Math.max(12, Math.min(88, Math.round(Number(s?.x ?? (25 + idx * 25))))),
          y: Math.max(14, Math.min(86, Math.round(Number(s?.y ?? (35 + (idx % 2) * 20))))),
          labelAr: str(s?.labelAr, 45),
          detailAr: str(s?.detailAr, 160),
        }))
        .filter((s: Hotspot) => s.labelAr && s.detailAr)
        .slice(0, 3);
      return {
        safe: parsed.safe !== false,
        relevant: parsed.relevant !== false,
        reasonAr: str(parsed.reasonAr, 220),
        card: {
          detectedElement: elName,
          historicalEra: str(parsed.historicalEra, 90) || "حقبة تاريخية أردنية",
          architecturalMaterials: str(parsed.architecturalMaterials, 120) || "خامات وحجارة تقليدية أردنية",
          restoredDetails: details.length
            ? details
            : (mode === "restore"
              ? ["معالجة البهتان والخدوش السطحية", "استعادة الألوان الطبيعية التاريخية", "إبراز التفاصيل والنقوش الأصلية"]
              : ["استكمال الأجزاء المعمارية المتهدمة", "إحياء الزخارف والواجهات التاريخية", "الحفاظ على المنظور الأصلي للموقع"]),
          changesSummaryAr: str(parsed.changesSummaryAr, 340) || "تم إصلاح التفاصيل التالفة وتحسين الوضوح مع الحفاظ على الهوية الأصلية.",
          changesSummaryEn: str(parsed.changesSummaryEn, 340) || "Restored surface details and historical clarity while preserving original authenticity.",
          didYouKnowAr: str(parsed.didYouKnowAr, 240) || "يحفظ التراث الأردني ذاكرة الحضارات المتعاقبة عبر الحجر والحكاية والفنون اليدوية.",
          suggestedQuestionAr: str(parsed.suggestedQuestionAr, 160) || `احكيلي يا جدة عن ${elName}`,
          hotspots,
        },
      };
    } catch (e) {
      console.warn(`precheck ${m}:`, (e as Error).message);
    }
  }

  return {
    safe: true,
    relevant: true,
    reasonAr: "",
    card: {
      detectedElement: siteHint || (mode === "restore" ? "صورة تراثية" : "معلم أثري"),
      historicalEra: "التراث الأردني",
      architecturalMaterials: "خامات وألوان تراثية أردنية",
      restoredDetails: mode === "restore"
        ? ["ترميم الخدوش والبهتان", "تلوين طبيعي متوازن", "الحفاظ على الملامح الأصلية"]
        : ["استكمال العناصر المعمارية المفقودة", "ترميم الواجهات الحجرية", "إبقاء زاوية التصوير مطابقة"],
      changesSummaryAr: mode === "restore"
        ? "تم ترميم الخدوش والبهتان واستعادة الألوان الطبيعية التاريخية مع الحفاظ على الملامح الأصلية."
        : "تم إنشاء تصور بصري تاريخي لإعادة إعمار الأجزاء المنهارة بنفس المنظور المعماري الأصلي.",
      changesSummaryEn: mode === "restore"
        ? "Restored photo clarity and natural historical colors while preserving original features."
        : "Visual historical reconstruction of collapsed architectural sections from the same camera perspective.",
      didYouKnowAr: "يحفظ التراث الأردني ذاكرة الحضارات المتعاقبة عبر الحجر والحكاية والفنون اليدوية.",
      suggestedQuestionAr: siteHint ? `احكيلي عن ${siteHint}` : "احكيلي قصة عن التراث الأردني",
      hotspots: [],
    },
  };
}

function buildImagePrompt(
  mode: RestoreMode,
  intensity: RestoreIntensity,
  govAr: string,
  siteHint: string,
  card: HistoricalCard,
): string {
  if (mode === "restore") {
    const colorRule = intensity === "vivid"
      ? "Apply rich, crisp natural Levantine heritage colors (vibrant wool embroidery, warm copper, natural sunlit skin and stone hues) while repairing all fading and damage."
      : "Apply understated, museum-conservative natural Levantine tones strictly faithful to photographic archival toning; prioritize pure scratch/blur repair over heavy recoloring.";
    return `Restore and naturally colorize this historical photograph or heritage artifact (${card.detectedElement}${govAr ? `, from ${govAr}, Jordan` : ""}${siteHint ? `, context: ${siteHint}` : ""}).
STRICT FIDELITY RULES:
- Preserve 100% of original facial identities, expressions, posture, inscriptions, embroidery patterns, pottery shapes, and camera composition edge-to-edge.
- Repair scratches, tears, dust, grain, moisture stains, blur, and fading cleanly.
- ${colorRule}
- Do NOT invent modern objects, extra people, or artificial background elements.
- CRITICAL FRAMING: Output MUST match the exact input image aspect ratio and edge-to-edge pixel alignment with ZERO added borders, margins, frames, captions, or watermarks.`;
  }

  const sceneRule = intensity === "vivid"
    ? "Bring the historical monument vividly to life in its golden prime: complete its grand architectural facade, stone paving, carved reliefs, warm sunlight patina, and add a few subtle, period-authentic figures in modest classical/Nabataean/Islamic attire to give scale without obscuring the monument."
    : "Keep the scene strictly architectural without adding extra people or clutter; focus cleanly on completing eroded walls, capitals, columns, arches, roofs, and masonry in matching weathered-to-intact stone.";
  return `Create an educational historical architectural reconstruction based strictly on this photograph of a ruined or weathered heritage site (${card.detectedElement}${govAr ? `, in ${govAr}, Jordan` : ""}${siteHint ? `, landmark: ${siteHint}` : ""}, era: ${card.historicalEra}, materials: ${card.architecturalMaterials}).
STRICT FIDELITY RULES:
- Keep the exact camera angle, horizon, clouds/sky, surrounding hills, and surviving stone foundations in the exact same pixel positions.
- Reconstruct missing, collapsed, or eroded architectural parts (columns, capitals, arches, roofs, carved stone facades, reliefs, paving, lime plaster) in authentic period-accurate materials (${card.architecturalMaterials}).
- ${sceneRule}
- Natural daylight matching the original lighting direction. Avoid futuristic artifacts, modern fences/signs, or fantasy elements.
- CRITICAL FRAMING: Output MUST stay edge-to-edge full bleed with exact same composition and pixel alignment as the input image so a Before/After slider aligns cleanly. Do NOT add ANY text labels, Arabic/English captions, borders, frames, or watermarks.`;
}

async function generateEditedImage(
  prompt: string,
  b64: string,
  mime: string,
): Promise<{ outB64: string; outMime: "image/png" | "image/jpeg" | "image/webp" } | null> {
  const key = getImageGeminiKey();

  // 1) Try Nano Banana 3 (Paid tier) and Nano Banana 2.1 via v1beta Interactions API
  for (const model of ["gemini-nano-banana-3", "gemini-nano-banana-2.1"]) {
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "x-goog-api-key": key,
          "Content-Type": "application/json",
          "Api-Revision": "2026-05-20",
        },
        body: JSON.stringify({
          model,
          store: false,
          input: [
            { type: "text", text: prompt },
            { type: "image", mime_type: mime, data: b64 },
          ],
        }),
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        console.warn(`interactions ${model} HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
        continue;
      }
      const data = await res.json();
      const outImg = data?.output_image?.data
        ? data.output_image
        : (data?.outputs ?? []).find((o: Row) => o?.type === "image" && o?.data);
      if (outImg?.data) {
        const m = String(outImg.mime_type || "image/png");
        const outMime = m.includes("jpeg") ? "image/jpeg" : m.includes("webp") ? "image/webp" : "image/png";
        return { outB64: String(outImg.data), outMime };
      }
    } catch (e) {
      console.warn(`interactions ${model}:`, (e as Error).message);
    }
  }

  // 2) Reliable fallback via generateContent (gemini-3.1-flash-image-preview / gemini-3-pro-image)
  for (const model of ["gemini-3.1-flash-image-preview", "gemini-3-pro-image", "gemini-nano-banana-2.1"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType: mime, data: b64 } },
                ],
              },
            ],
            generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
          }),
        },
      );
      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        console.warn(`generateContent ${model} HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
        continue;
      }
      const j = await res.json();
      for (const c of j?.candidates ?? []) {
        for (const p of c?.content?.parts ?? []) {
          if (p?.inlineData?.data) {
            const m = String(p.inlineData.mimeType || "image/png");
            const outMime = m.includes("jpeg") ? "image/jpeg" : m.includes("webp") ? "image/webp" : "image/png";
            return { outB64: String(p.inlineData.data), outMime };
          }
        }
      }
    } catch (e) {
      console.warn(`generateContent ${model}:`, (e as Error).message);
    }
  }

  return null;
}

export async function handleHeritageVisionEdit(req: Request, b: Row): Promise<Response> {
  const mode: RestoreMode = b.mode === "reconstruct" ? "reconstruct" : "restore";
  const intensity: RestoreIntensity = b.intensity === "vivid" ? "vivid" : "conservative";
  const parsed = parseBase64Image(b.image);
  if (!parsed) {
    return fail("أرسل صورة صالحة بصيغة JPEG أو PNG أو WebP وبحجم مناسب.", 400, "invalid_image");
  }

  const gov = typeof b.gov === "string" && GOVERNORATES[b.gov] ? b.gov : "";
  const govAr = gov ? GOVERNORATES[gov] : "";
  const siteHint = str(b.siteHint, 120);

  const imgHash = await sha256Hex(parsed.bytes);
  const hintKey = siteHint.toLowerCase().replace(/\s+/g, "_").slice(0, 40);
  const cacheKey = `v3:${mode}:${intensity}:${gov || "any"}:${hintKey}:${imgHash}`;

  // 1) Cache lookup before consuming quota
  const { data: cached } = await service
    .from("hikaya_ai_cache")
    .select("result_path,historical_note")
    .eq("cache_key", cacheKey)
    .maybeSingle();

  if (cached?.result_path) {
    return json({
      ok: true,
      mode,
      cached: true,
      restoredPath: cached.result_path,
      restoredUrl: `${SUPABASE_URL}/storage/v1/object/public/hikaya/${cached.result_path}`,
      card: cached.historical_note,
      disclaimer: "تصوّر بصري مولّد بالذكاء الاصطناعي للأغراض التعليمية — لا يغني عن التوثيق الأثري الأصلي.",
    });
  }

  // 2) Rate limit per caller & global daily cap
  const caller = await callerId(req);
  const quota = await consumeQuota(caller, "restore", 4, 100, b.judgePasscode);
  if (!quota.allowed) {
    return fail(
      quota.reason === "daily_limit"
        ? "وصلت خدمة الترميم للحد اليومي المسموح لحماية الرصيد. يمكنك إدخال رمز التحكيم أو المحاولة غداً."
        : "استهلكت 4 محاولات ترميم في هذه الساعة. انتظر قليلاً أو أدخل رمز التحكيم.",
      429,
      "rate_limit",
    );
  }

  // 3) Safety & historical relevance gate
  const precheck = await precheckAndAnalyze(parsed.b64, parsed.mime, mode, govAr, siteHint);
  if (!precheck.safe || !precheck.relevant) {
    return fail(
      precheck.reasonAr ||
        (mode === "restore"
          ? "يرجى رفع صورة عائلية قديمة أو قطعة تراثية أو معلم تاريخي للترميم."
          : "يرجى رفع صورة لمعلم أثري أو مبنى تاريخي لإعادة إعماره بصرياً."),
      400,
      "irrelevant_image",
    );
  }

  // 4) Run image restoration / visual reconstruction
  const prompt = buildImagePrompt(mode, intensity, govAr, siteHint, precheck.card);
  const edited = await generateEditedImage(prompt, parsed.b64, parsed.mime);
  if (!edited) {
    return fail("تعذّر إتمام المعالجة البصرية حالياً. حاول بصورة أوضح بعد قليل.", 503);
  }

  const outBytes = Uint8Array.from(atob(edited.outB64), (c) => c.charCodeAt(0));
  const ext = edited.outMime === "image/jpeg" ? "jpg" : edited.outMime === "image/webp" ? "webp" : "png";
  const path = `ai-restored/${crypto.randomUUID()}.${ext}`;

  const { error: upErr } = await service.storage
    .from("hikaya")
    .upload(path, outBytes, { contentType: edited.outMime, cacheControl: "31536000" });

  if (upErr) {
    console.error("ai-restored upload:", upErr.message);
    return fail("تعذّر حفظ الصورة المعالجة في التخزين.", 500);
  }

  await service.from("hikaya_ai_cache").upsert({
    cache_key: cacheKey,
    mode,
    gov: gov || null,
    result_path: path,
    historical_note: precheck.card,
  });

  return json({
    ok: true,
    mode,
    cached: false,
    judge: quota.judge,
    restoredPath: path,
    restoredUrl: `${SUPABASE_URL}/storage/v1/object/public/hikaya/${path}`,
    card: precheck.card,
    disclaimer: "تصوّر بصري مولّد بالذكاء الاصطناعي للأغراض التعليمية — لا يغني عن التوثيق الأثري الأصلي.",
  });
}
