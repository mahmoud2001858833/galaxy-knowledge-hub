// «دليل الحكاية» — the generative tourism guide of hikayat-watan (no login).
//
//   POST {action:"guide_plan", days, interests[], pace, group, month, start?{lat,lon}, startName?, request?, previous?, change?}
//        → a day-by-day trip. The AI picks and orders sites from SITES and writes the story; the code checks
//          every id and computes the driving times, so nothing on the plan is a made-up place.
//   POST {action:"guide_image", prompt?, site?, style}   → {image: data URL}, an AI illustration (no text in it)
//   POST {action:"guide_identify", image: data URL}      → which heritage site / object the photo shows
//   POST {action:"guide_chat", messages[], loc?{lat,lon}, plan?} → the chat guide: a reply plus UI actions
//        (show sites on the map, route to one, ask for the location, or build a full trip with guidePlan)
//   POST {action:"guide_scene", place, stop, hour, lang, messages[]} → the guide inside a 3D visit: a reply, plus the stop to
//        go to, the hour to set or the way to look around; the facts of each stop come from hikaya-scenes.ts
// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callGateway, geminiProvider, logAiUsage, type Provider } from "../_shared/ai-gateway.ts";
import { driveMinutes, ROAD, SITE_BY_ID, SITES } from "./hikaya-sites.ts";
import { SCENES } from "./hikaya-scenes.ts";

const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
type Row = Record<string, any>;
const str = (v: unknown, max: number) => (typeof v === "string" ? v : "").trim().slice(0, max);

// a public page pays with our keys: per visitor per hour on this instance, and a daily cap for everyone
const HOURLY: Record<string, number> = { plan: 12, image: 6, identify: 20, chat: 60 };
const DAILY: Record<string, number> = { plan: 600, image: 200, identify: 600, chat: 3000 };
const hits = new Map<string, number[]>();
async function allowed(caller: string, kind: string): Promise<string | null> {
  const now = Date.now(), key = `${kind}:${caller}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= HOURLY[kind]) return "استخدمت الدليل كثيراً في هذه الساعة، جرّب بعد قليل.";
  const since = new Date(now - 86_400_000).toISOString();
  const { count } = await service.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("fn", `hikaya-guide-${kind}`).gte("created_at", since);
  if ((count ?? 0) >= DAILY[kind]) return "وصل الدليل إلى حدّه اليومي، جرّب غداً.";
  recent.push(now);
  hits.set(key, recent);
  return null;
}

function providers(): Provider[] {
  const g = geminiProvider({ modelEnvVar: "HIKAYA_GUIDE_MODEL", defaultModel: "gemini-flash-latest" });
  return g ? [g, { ...g, name: "gemini-lite", model: "gemini-3.1-flash-lite" }] : [];
}

/** The model's JSON, even when it wraps it in ``` or adds a sentence. */
function parseJson(text: string): Row | null {
  const t = text.replace(/```(?:json)?/g, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

const INTERESTS: Record<string, string> = {
  history: "التاريخ والآثار", nature: "الطبيعة والمحميات", religious: "المواقع الدينية", adventure: "المغامرة والمشي",
  family: "مناسب للعائلة والأطفال", sea: "البحر", food: "الأكل الشعبي", photo: "التصوير",
  wellness: "الاستشفاء والسياحة العلاجية (البحر الميت والينابيع الحارة)",
};
const PACES: Record<string, string> = { relaxed: "هادئ (2–3 مواقع باليوم)", normal: "متوسط (3–4 مواقع)", packed: "مكثّف (4–5 مواقع)" };
const GROUPS: Record<string, string> = { solo: "شخص واحد", friends: "أصدقاء", family: "عائلة مع أطفال", school: "رحلة مدرسية" };
const MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];

export async function guidePlan(caller: string, b: Row) {
  const days = Math.min(7, Math.max(1, Math.round(Number(b.days) || 2)));
  const interests = (Array.isArray(b.interests) ? b.interests : []).map(String).filter((i) => INTERESTS[i]).slice(0, 6);
  const pace = PACES[String(b.pace)] ? String(b.pace) : "normal";
  const group = GROUPS[String(b.group)] ? String(b.group) : "family";
  const month = Math.min(12, Math.max(1, Math.round(Number(b.month) || new Date().getMonth() + 1)));
  const lat = Number(b.start?.lat), lon = Number(b.start?.lon);
  const start = Number.isFinite(lat) && Number.isFinite(lon) && lat > 28.9 && lat < 33.5 && lon > 34.8 && lon < 39.4
    ? { lat, lon, name: str(b.startName, 40) || "موقعك الحالي" }
    : { lat: 31.954, lon: 35.934, name: str(b.startName, 40) || "عمّان" };
  const request = str(b.request, 300);
  const change = str(b.change, 300);
  const previous = b.previous && typeof b.previous === "object" ? JSON.stringify({ title: b.previous.title, days: b.previous.days?.map((d: Row) => ({ title: d.title, stops: d.stops?.map((s: Row) => s.id) })) }).slice(0, 3000) : "";

  const why = await allowed(caller, "plan");
  if (why) return { ok: false, error: why };

  const catalog = SITES.map((s) => {
    const d = driveMinutes(start, s);
    return `${s.id} | ${s.n} | ${s.gov} | ${s.tags.join(",")} | زيارة ${s.min}د | من نقطة البداية ~${d.min}د${s.season ? ` | ${s.season}` : ""}`;
  }).join("\n");

  const system = `أنت مصمم رحلات أردني محترف وراوٍ بارع لحكايات الأماكن. تصمم رحلة سياحية واقعية في الأردن.
قواعد صارمة:
- استخدم فقط المواقع من «القائمة» بمعرّفاتها (id) كما هي. لا تضف أي موقع غير موجود.
- رتّب المواقع جغرافياً لتقليل القيادة: لا تقفز بين الشمال والجنوب في يوم واحد. وقت القيادة باليوم لا يزيد عن 4 ساعات.
- راعِ الشهر: في الصيف تجنّب الصحراء والمشي الطويل وقت الظهيرة، ومسار الموجب المائي فقط بين نيسان وتشرين الأول.
- مكان المبيت منطقي (عمّان، مادبا، البحر الميت، وادي موسى، وادي رم، العقبة، عجلون، الكرك...).
- إذا كان الاهتمام «الاستشفاء»: ابنِ الرحلة حول مواقع النوع wellness، بوتيرة هادئة ووقت راحة طويل في المياه الحارة أو على شاطئ البحر الميت، ولا تعد بأي نتيجة علاجية، وفي "notes" ذكّر باستشارة الطبيب قبل المياه الحارة لمن عنده ضغط أو قلب أو حمل.
- لا تذكر أسعاراً ولا أوقات دوام ولا أرقام هواتف ولا أسماء فنادق أو مطاعم تجارية. يمكنك ذكر أكلات شعبية أردنية (منسف، مقلوبة، زرب، كنافة...).
- اللغة: عربية فصيحة سلسة دافئة، بجمل قصيرة. "story" لكل محطة سطران من حكاية المكان الحقيقية وما يميّزه، بلا مبالغة ولا معلومات مخترعة.
- "image_prompt" وصف إنجليزي غني لمشهد غلاف الرحلة (أماكنها الحقيقية، ضوء، مزاج)، بدون أي نص مكتوب في الصورة.
أعد كائن JSON واحداً فقط بهذا الشكل:
{"title":"عنوان جذاب","summary":"سطران عن روح الرحلة","image_prompt":"...","days":[{"title":"عنوان اليوم","theme":"كلمتان","night":"مكان المبيت","stops":[{"id":"petra","time":"08:30","minutes":240,"story":"...","tip":"نصيحة عملية قصيرة"}],"food":"أكلة شعبية مقترحة لليوم","tip":"نصيحة اليوم"}],"pack":["ما يحمله المسافر"],"notes":["ملاحظات مهمة"]}`;

  const user = `نقطة البداية: ${start.name}
عدد الأيام: ${days}
الاهتمامات: ${interests.length ? interests.map((i) => INTERESTS[i]).join("، ") : "منوّعة"}
الوتيرة: ${PACES[pace]}
المسافرون: ${GROUPS[group]}
الشهر: ${MONTHS[month - 1]}
${request ? `طلب خاص: ${request}\n` : ""}${previous ? `الرحلة السابقة: ${previous}\nالتعديل المطلوب عليها: ${change || "حسّنها"}\n` : ""}
القائمة (id | الاسم | المحافظة | النوع | مدة الزيارة | القيادة من البداية):
${catalog}`;

  // every stop must be a real site; driving times come from the coordinates, not from the model.
  // A day continues from where the last one ended (the night is near the last stop).
  const build = (raw: Row) => {
    const used = new Set<string>();
    let prev: { lat: number; lon: number } = start;
    return raw.days.slice(0, days).map((d: Row) => {
      let drive = 0;
      const stops = (Array.isArray(d.stops) ? d.stops : []).map((s: Row) => {
        const site = SITE_BY_ID.get(String(s.id));
        if (!site || used.has(site.id)) return null;
        used.add(site.id);
        const leg = driveMinutes(prev, site);
        const shown = leg.km >= 3 ? leg : null;
        drive += leg.min;
        prev = site;
        return {
          id: site.id, name: site.n, lat: site.lat, lon: site.lon, time: str(s.time, 5), minutes: Math.min(600, Math.max(20, Number(s.minutes) || site.min)),
          story: str(s.story, 400), tip: str(s.tip, 200), drive: shown, season: site.season ?? null,
        };
      }).filter(Boolean) as Row[];
      return { title: str(d.title, 80), theme: str(d.theme, 30), night: str(d.night, 40), food: str(d.food, 120), tip: str(d.tip, 220), stops, drive, back: null as null | Row };
    }).filter((d: Row) => d.stops.length).map((d: Row, i: number, all: Row[]) => {
      // the trip ends where it started: the drive home belongs to the last day
      const norm = (t: string) => t.replace(/[أإآ]/g, "ا").replace(/ّ/g, "");
      if (i === all.length - 1 && d.night && norm(d.night).includes(norm(start.name))) {
        const last = d.stops[d.stops.length - 1];
        const leg = driveMinutes(last, start);
        if (leg.km >= 10) { d.back = { to: start.name, ...leg }; d.drive += leg.min; }
      }
      return d;
    });
  };
  const MAX_DAY = 270; // the prompt asks for 4 h; the estimate gets a little slack
  const fmt = (m: number) => `${Math.floor(m / 60)}س ${m % 60}د`;
  const messages: Row[] = [{ role: "system", content: system }, { role: "user", content: user }];
  let raw: Row | null = null, outDays: Row[] = [], worst = Infinity;
  for (let attempt = 0; attempt < 2; attempt++) {
    const msg = await callGateway({ service, providers: providers(), fnName: "hikaya-guide-plan", userId: null, maxTokens: 6000, temperature: attempt ? 0.5 : 0.7, messages });
    const got = parseJson(msg.content ?? "");
    if (!got || !Array.isArray(got.days)) { if (raw) break; continue; }
    const built = build(got);
    const max = Math.max(0, ...built.map((d: Row) => d.drive));
    if (!built.length) continue;
    if (max < worst) { raw = got; outDays = built; worst = max; }
    const long: { d: Row; i: number }[] = built.map((d: Row, i: number) => ({ d, i })).filter((x: { d: Row }) => x.d.drive > MAX_DAY);
    if (!long.length) break;
    // the model ignored the driving rule: show it the real numbers and ask again once
    messages.push({ role: "assistant", content: msg.content ?? "" }, {
      role: "user",
      content: `هذه الرحلة فيها قيادة طويلة جداً:\n${long.map(({ d, i }) => `اليوم ${i + 1}: نحو ${fmt(d.drive)} (${d.stops.map((s: Row) => s.name).join(" ← ")}${d.back ? ` ← العودة إلى ${d.back.to}` : ""})`).join("\n")}\nأعد تصميم الرحلة كاملة بحيث لا يتجاوز أي يوم 4 ساعات قيادة: وزّع المسافة الطويلة على يومين، أو اجعل المبيت في منتصف الطريق، أو احذف موقعاً بعيداً. حافظ على طلب المسافر وعدد الأيام. أعد JSON فقط بنفس الشكل.`,
    });
  }
  if (!raw) return { ok: false, error: "تعذّر تصميم الرحلة هذه المرة، جرّب مرة أخرى." };
  const longNote = outDays.map((d: Row, i: number) => d.drive > MAX_DAY ? `اليوم ${i + 1} فيه قيادة طويلة (نحو ${fmt(d.drive)})، فخذ استراحات على الطريق.` : null).filter(Boolean) as string[];
  if (!outDays.length) return { ok: false, error: "تعذّر بناء رحلة من المواقع المتاحة، غيّر الاهتمامات وجرّب." };

  return {
    ok: true,
    plan: {
      title: str(raw.title, 90), summary: str(raw.summary, 400), image_prompt: str(raw.image_prompt, 900),
      start, days: outDays, pack: (Array.isArray(raw.pack) ? raw.pack : []).map((x: unknown) => str(x, 60)).filter(Boolean).slice(0, 8),
      notes: [...longNote, ...(Array.isArray(raw.notes) ? raw.notes : []).map((x: unknown) => str(x, 200)).filter(Boolean)].slice(0, 5),
      meta: { days, interests, pace, group, month },
    },
  };
}

const STYLES: Record<string, string> = {
  poster: "a premium vintage travel poster, bold flat shapes, warm sand, terracotta and deep olive palette, elegant composition, 1950s travel-art style",
  watercolor: "a delicate watercolor painting on textured paper, soft washes, warm desert light",
  mosaic: "an ancient Byzantine floor mosaic made of small stone tesserae, like the Madaba mosaics, earthy colors",
  photo: "a cinematic travel photograph, golden hour, ultra detailed, natural colors, wide angle",
  embroidery: "traditional Jordanian cross-stitch embroidery (tatreez) on linen, red thread motifs, handcrafted look",
};

export async function guideImage(caller: string, b: Row) {
  const style = STYLES[String(b.style)] ? String(b.style) : "poster";
  const site = SITE_BY_ID.get(String(b.site ?? ""));
  const scene = site ? `${site.en}, Jordan — ${site.x}` : str(b.prompt, 900);
  if (!scene) return { ok: false, error: "لا يوجد وصف للصورة." };
  const key = Deno.env.get("GOOGLE_API_KEY");
  if (!key) return { ok: false, error: "توليد الصور غير مضبوط." };
  const why = await allowed(caller, "image");
  if (why) return { ok: false, error: why };

  const prompt = `Create ${STYLES[style]}. Scene: ${scene}. Depict the real Jordanian landmark faithfully (correct architecture and landscape). Respectful, family-friendly. Absolutely no text, letters, words, logos or watermarks in the image. Vertical 4:5 composition.`;
  const models = [Deno.env.get("HIKAYA_IMAGE_MODEL"), "gemini-2.5-flash-image", "gemini-3-pro-image-preview"].filter(Boolean) as string[];
  let last = "";
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(90_000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "4:5" } } }),
      });
      if (!r.ok) { last = `${model} ${r.status}: ${(await r.text()).slice(0, 160)}`; continue; }
      const j = await r.json();
      const part = (j?.candidates?.[0]?.content?.parts ?? []).find((p: Row) => p.inlineData?.data);
      if (!part) { last = `${model}: no image`; continue; }
      logAiUsage(service, "hikaya-guide-image", null, { kind: "image", provider: "gemini", model, cost_usd: 0.04 });
      return { ok: true, image: `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`, style };
    } catch (e) {
      last = `${model}: ${String(e).slice(0, 120)}`;
    }
  }
  console.error("guide_image", last);
  return { ok: false, error: "تعذّر توليد الصورة الآن، جرّب بعد قليل." };
}

export async function guideIdentify(caller: string, b: Row) {
  const image = typeof b.image === "string" ? b.image : "";
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 2_500_000) return { ok: false, error: "أرسل صورة JPG أو PNG أصغر من 2 ميغابايت." };
  const why = await allowed(caller, "identify");
  if (why) return { ok: false, error: why };
  const list = SITES.map((s) => `${s.id}: ${s.n} (${s.en})`).join("\n");
  const msg = await callGateway({
    service, providers: providers(), fnName: "hikaya-guide-identify", userId: null, maxTokens: 1500, temperature: 0.3,
    messages: [
      { role: "system", content: `أنت خبير آثار وتراث أردني. حدّد ما في الصورة: معلماً أثرياً أردنياً، أو قطعة تراثية (دلة، مهباش، ثوب مطرز، فخار...)، أو منظراً طبيعياً أردنياً.
إن كان المعلم واحداً من القائمة فاكتب معرّفه في "id"، وإلا "id": null. لا تخمّن إن لم تكن متأكداً: "confidence" منخفضة.
أعد JSON فقط: {"id":null,"name":"الاسم","kind":"معلم|قطعة تراثية|طبيعة|غير ذلك","confidence":0.0,"story":"3 أسطر من حكايته الحقيقية","look_for":["تفصيلة تلاحظها في الصورة"],"fact":"معلومة طريفة صحيحة"}
القائمة:\n${list}` },
      { role: "user", content: [{ type: "text", text: "ما هذا؟" }, { type: "image_url", image_url: { url: image } }] },
    ],
  });
  const raw = parseJson(msg.content ?? "");
  if (!raw) return { ok: false, error: "تعذّرت قراءة الصورة، جرّب صورة أوضح." };
  const site = SITE_BY_ID.get(String(raw.id ?? ""));
  return {
    ok: true,
    result: {
      id: site?.id ?? null, name: str(raw.name, 80) || site?.n || "", kind: str(raw.kind, 20),
      confidence: Math.min(1, Math.max(0, Number(raw.confidence) || 0)), story: str(raw.story, 600),
      look_for: (Array.isArray(raw.look_for) ? raw.look_for : []).map((x: unknown) => str(x, 120)).filter(Boolean).slice(0, 4),
      fact: str(raw.fact, 240), site: site ? { lat: site.lat, lon: site.lon, n: site.n } : null,
    },
  };
}

// ---------------------------------------------------------------------------------------------
// The chat guide. One model call returns {reply, actions}; the code checks every site id, computes
// distances itself, and runs guidePlan when the visitor asks for a trip, so the map and the plan
// never show a place or a number the model made up.
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const inJordan = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && lat > 28.9 && lat < 33.5 && lon > 34.8 && lon < 39.4;

export async function guideChat(caller: string, b: Row) {
  const history = (Array.isArray(b.messages) ? b.messages : [])
    .filter((m: Row) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
    .slice(-12)
    .map((m: Row) => ({ role: m.role, content: str(m.content, m.role === "user" ? 600 : 1200) }))
    .filter((m: Row) => m.content);
  if (!history.length || history[history.length - 1].role !== "user") return { ok: false, error: "اكتب سؤالك للدليل." };
  const why = await allowed(caller, "chat");
  if (why) return { ok: false, error: why };

  const lat = Number(b.loc?.lat), lon = Number(b.loc?.lon);
  const loc = inJordan(lat, lon) ? { lat, lon } : null;
  const near = loc ? [...SITES].map((s) => ({ s, d: driveMinutes(loc, s) })).sort((a, c) => a.d.km - c.d.km) : [];
  const catalog = SITES.map((s) => {
    const d = loc ? driveMinutes(loc, s) : null;
    const r = ROAD[s.id];
    const from = r ? `${r[0] >= 5 ? ` | من عمّان ${r[0]}كم (~${r[1]}د)` : " | داخل عمّان"}${r[2] >= 5 ? ` | من العقبة ${r[2]}كم (~${r[3]}د)` : ""}` : "";
    return `${s.id} | ${s.n} | ${s.gov} | ${s.tags.join(",")} | زيارة ${s.min}د${s.u ? " | تراث عالمي" : ""}${from}${d ? ` | يبعد ~${d.km}كم (~${d.min}د)` : ""}${s.season ? ` | ${s.season}` : ""} | ${s.x}`;
  }).join("\n");
  const planCtx = b.plan && typeof b.plan === "object"
    ? JSON.stringify({ title: b.plan.title, days: b.plan.days?.map((d: Row) => ({ title: d.title, stops: d.stops?.map((s: Row) => s.id) })) }).slice(0, 2000)
    : "";
  const month = new Date().getMonth() + 1;

  const system = `أنت «دليل الحكاية»: مرشد سياحي أردني خبير، دافئ وذكي. اكتب بعربية فصيحة بسيطة قريبة من الناس، حتى لو كتب الزائر بالعامية، وبالإنجليزية إذا كتب بها.
تعرف مواقع الأردن وحكاياتها، وتساعد الزائر على أن يختار وجهته ويعرف كيف يصل إليها ويرتب رحلته.
${loc ? `موقع الزائر معروف. أقرب المواقع له: ${near.slice(0, 5).map((x) => `${x.s.n} (~${x.d.km}كم)`).join("، ")}.` : "موقع الزائر غير معروف. إذا سأل عن الأقرب له أو عن الطريق من عنده، اطلب موقعه بإجراء locate."}
الشهر الحالي: ${MONTHS[month - 1]}.
${planCtx ? `عند الزائر رحلة حالية: ${planCtx}` : ""}

قواعد صارمة:
- اعتمد فقط على «القائمة» للمواقع ومعلوماتها. لا تخترع مواقع أو أرقاماً. المسافات من القائمة فقط، وقل «تقريباً».
- إذا سأل الزائر عن موقع محدد أو عن بعده فاذكر المسافة والوقت بالسيارة: من موقعه إن كان معروفاً، وإلا من عمّان. وإن ذكر أنه في مدينة أخرى ليست لها مسافة في القائمة فلا تقدّر المسافة، واطلب موقعه بإجراء locate.
- لا تذكر أسعاراً ولا أوقات دوام ولا أرقام هواتف ولا أسماء فنادق أو مطاعم تجارية. إذا سُئلت عنها قل إنها تتغير وانصح بالموقع الرسمي (visitjordan.com).
- الرد قصير ومرتب: من سطر إلى 6 أسطر، ويمكن نقاط قصيرة تبدأ بـ «• ». لا تستعمل Markdown غير ذلك.
- إذا كان السؤال خارج السياحة والتراث في الأردن، فأعد الحديث بلطف إلى السياحة.
- السياحة العلاجية: مواقع الاستشفاء هي التي نوعها wellness في القائمة (البحر الميت، حمامات ماعين، حمامات عفرا، الحمّة الأردنية). يمكنك الحديث عن الاسترخاء والمياه الحارة والطين والملح، لكن لا تشخّص ولا تعد بعلاج ولا تعطِ جرعات أو مدد علاج. إذا ذكر الزائر مرضاً أو حملاً أو ضغطاً أو قلباً أو أطفالاً صغاراً، فانصحه بلطف أن يستشير طبيبه قبل المياه الحارة. وإذا سأل عن العلاج في المستشفيات، فقل إن الأردن من أبرز وجهات العلاج في المنطقة، وانصحه بالمصادر الرسمية (visitjordan.com) دون أسماء مستشفيات أو أسعار.
- اختم غالباً باقتراح خطوة تالية واحدة.

الإجراءات (actions) التي يمكنك طلبها من الواجهة:
- {"type":"show","ids":["petra","rum"]}: اعرض هذه المواقع على الخريطة (استعمله كلما ذكرت مواقع محددة).
- {"type":"route","id":"jerash"}: ارسم الطريق من موقع الزائر إلى هذا الموقع (فقط إذا كان موقع الزائر معروفاً، وإلا فاستعمل locate).
- {"type":"locate"}: اطلب موقع الزائر.
- {"type":"plan","days":2,"interests":["history","nature"],"pace":"relaxed|normal|packed","group":"solo|friends|family|school","month":${month},"request":"ملخص طلب الزائر"}: صمم رحلة كاملة يوماً بيوم. استعمله حين يطلب الزائر رحلة أو جدولاً أو برنامجاً. interests من: history, nature, religious, adventure, family, sea, food, photo, wellness. إذا لم يحدد عدد الأيام فاختر 2. وإذا كانت لديه رحلة حالية وطلب تعديلها، فأضف "change":"التعديل المطلوب".
- {"type":"suggest","items":["سؤال قصير","سؤال قصير"]}: سؤالان أو ثلاثة أسئلة متابعة قصيرة بالفصحى يضغطها الزائر.

أعد JSON واحداً فقط: {"reply":"نص الرد","actions":[...]}

القائمة (id | الاسم | المحافظة | النوع | مدة الزيارة | ... | نبذة):
${catalog}`;

  const msg = await callGateway({
    service, providers: providers(), fnName: "hikaya-guide-chat", userId: null, maxTokens: 1800, temperature: 0.6,
    messages: [{ role: "system", content: system }, ...history],
  });
  const raw = parseJson(msg.content ?? "") ?? { reply: str(msg.content, 1500), actions: [] };
  let reply = str(raw.reply, 1500);

  const actions: Row[] = [];
  let plan: Row | null = null;
  for (const a of (Array.isArray(raw.actions) ? raw.actions : []).slice(0, 5)) {
    const type = String(a?.type ?? "");
    if (type === "show") {
      const ids = (Array.isArray(a.ids) ? a.ids : []).map(String).filter((id: string) => SITE_BY_ID.has(id)).slice(0, 12);
      if (ids.length) actions.push({ type, ids });
    } else if (type === "route") {
      const id = String(a.id ?? "");
      if (SITE_BY_ID.has(id)) actions.push(loc ? { type, id } : { type: "locate", then: { type, id } });
    } else if (type === "locate") {
      if (!loc) actions.push({ type });
    } else if (type === "suggest") {
      const items = (Array.isArray(a.items) ? a.items : []).map((x: unknown) => str(x, 60)).filter(Boolean).slice(0, 3);
      if (items.length) actions.push({ type, items });
    } else if (type === "plan" && !plan) {
      const res = await guidePlan(caller, {
        days: a.days, interests: a.interests, pace: a.pace, group: a.group, month: a.month || month,
        request: str(a.request, 300), start: loc ?? undefined, startName: loc ? "موقعك الحالي" : undefined,
        previous: a.change && b.plan ? b.plan : undefined, change: str(a.change, 300),
      });
      if (res.ok) { plan = res.plan as Row; actions.push({ type: "plan" }); }
      else reply = `${reply}\n\n${res.error}`.trim();
    }
  }
  if (!reply) reply = plan ? "جهّزت لك الرحلة، وهي في الأسفل." : "تمام.";
  return { ok: true, reply, actions, plan };
}

// ---------------------------------------------------------------------------------------------
// The guide inside a 3D visit. It answers from the facts of the scene, and may move the visitor; the code checks
// the stop, the hour and the view, so the page never receives a place that the scene does not have.
export async function guideScene(caller: string, b: Row) {
  const scene = Object.hasOwn(SCENES, String(b.place)) ? SCENES[String(b.place)] : null;
  if (!scene) return { ok: false, error: "هذا المشهد غير معروف." };
  const history = (Array.isArray(b.messages) ? b.messages : [])
    .filter((m: Row) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
    .slice(-8)
    .map((m: Row) => ({ role: m.role, content: str(m.content, m.role === "user" ? 300 : 1000) }))
    .filter((m: Row) => m.content);
  if (!history.length || history[history.length - 1].role !== "user") return { ok: false, error: "اكتب سؤالك للدليل." };
  const why = await allowed(caller, "chat");
  if (why) return { ok: false, error: why };
  const here = scene.stops.find((s) => s.id === b.stop) ?? scene.stops[0], en = b.lang === "en";
  const hour = Math.min(22, Math.max(5, Number(b.hour) || 12));
  const system = `أنت «دليل الحكاية»، مرشد يرافق زائراً داخل مشهد ثلاثي الأبعاد لموقع «${scene.n}» في الأردن. الزائر يقف الآن عند «${here.n}» والساعة في المشهد ${hour.toFixed(0)}.
محطات المشهد وما هو مؤكد عنها:
${scene.stops.map((s) => `- ${s.id} | ${s.n}: ${s.t}`).join("\n")}

قواعد صارمة:
- أجب ${en ? "بالإنجليزية" : "بعربية فصيحة بسيطة"}، من جملة إلى ثلاث جمل، دون Markdown.
- المعلومات التاريخية والأرقام من المحطات أعلاه أولاً. إن لم يكن الجواب فيها وكنت متأكداً منه فقله باختصار، وإلا فقل إنك لست متأكداً. لا تخترع أرقاماً ولا تواريخ ولا أسماء.
- لا تذكر أسعاراً ولا أوقات دوام، وانصح بالموقع الرسمي visitjordan.com.
- المشهد تصوّر تعليمي؛ إن سُئلت عن دقته فقل ذلك.
- إن كان السؤال خارج الموقع والتراث والسياحة في الأردن فأعد الحديث بلطف إلى المكان.
- إذا طلب الزائر الانتقال أو كان جوابك عن محطة أخرى يحسن أن يراها، فضع معرّفها في "go". وإذا طلب وقتاً (شروق، غروب، ليل) فضع الساعة من 5 إلى 22 في "hour". وإذا طلب التجول فاجعل "view": "walk"، أو النظر من فوق فاجعلها "air". غير ذلك null.
أعد JSON واحداً فقط: {"reply":"","go":null,"hour":null,"view":null}`;
  const msg = await callGateway({
    service, providers: providers(), fnName: "hikaya-guide-chat", userId: null, maxTokens: 900, temperature: 0.4,
    messages: [{ role: "system", content: system }, ...history],
  });
  const raw = parseJson(msg.content ?? ""), reply = str(raw?.reply, 900);
  if (!raw || !reply) return { ok: false, error: "تعذّر الجواب الآن، جرّب مرة أخرى." };
  const h = typeof raw.hour === "number" && raw.hour >= 5 && raw.hour <= 22 ? raw.hour : null;
  return { ok: true, reply, go: scene.stops.some((s) => s.id === raw.go) ? raw.go : null, hour: h, view: raw.view === "walk" || raw.view === "air" ? raw.view : null };
}
