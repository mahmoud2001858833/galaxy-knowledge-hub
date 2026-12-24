// Blind Eye - Advanced Vision Navigation Engine for the Visually Impaired
// Gemini, called directly with a JSON schema; see FAST_MODELS / CAREFUL_MODEL for which model answers what

import { corsFor, service } from "../_shared/platform-guard.ts";
import { logAiUsage } from "../_shared/ai-gateway.ts";
import { admit, spend } from "./guard.ts";
import { moneyAnswer } from "./currency.ts";

const FN = "blind-eye-vision";

// The map is refreshed every second or two and a slow answer would miss part of the room, so it uses
// the fastest models. When the user asked for something (read, describe, what is this) they can wait
// for a better answer, so a full Flash model goes first. BLIND_EYE_CAREFUL_MODEL overrides it ("off" = never).
const FAST_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];
const CAREFUL_MODEL = Deno.env.get("BLIND_EYE_CAREFUL_MODEL") || "gemini-3.8-flash";
const MAX_BYTES = 6 * 1024 * 1024;

type Lang =
  | "en" | "ar" | "fr" | "es" | "de" | "pt" | "ru" | "tr"
  | "fa" | "ur" | "he" | "hi" | "ja" | "ko" | "zh";

// Structured Tool Definitions
const pointsTool = {
  type: "function",
  function: {
    name: "describe_points",
    description: "Real-time obstacle detection for a blind user",
    parameters: {
      type: "object",
      properties: {
        objects: {
          type: "array",
          maxItems: 8,
          items: {
            type: "object",
            properties: {
              x: { type: "number", description: "0..1 left coordinate" },
              y: { type: "number", description: "0..1 top coordinate" },
              w: { type: "number", description: "0..1 width" },
              h: { type: "number", description: "0..1 height" },
              label: { type: "string", description: "Obstacle name in user's language" },
              hazard: { type: "string", enum: ["low", "medium", "high"] },
              proximity: { type: "number", description: "0..100 closeness" },
              distance_hint: { type: "string", description: "Approximate distance like 1 meter / 2 steps" },
            },
            required: ["x", "y", "w", "h", "label", "hazard", "proximity"],
            additionalProperties: false,
          },
        },
        best_path: { type: "string", enum: ["left", "center", "right"] },
        global_proximity: { type: "number", description: "0..100 overall collision danger" },
        spoken: {
          type: "string",
          description: "Natural, crystal-clear, highly practical spoken instruction for the blind user (concise 4-12 words in user's language). Never robotic. Name the obstacle and its side. Never say the way is clear or safe.",
        },
        obstacles_summary: { type: "string", description: "Short descriptive summary for companion display" },
        target_seen: { type: "boolean" },
        target_bearing: { type: "string", enum: ["left", "center", "right"] },
        target_distance: { type: "string", enum: ["far", "mid", "near", "arrived"] },
        next_step_ar: { type: "string", description: "Guidance sentence toward target" },
      },
      required: ["objects", "best_path", "global_proximity", "spoken", "obstacles_summary"],
      additionalProperties: false,
    },
  },
};

const describeSceneTool = {
  type: "function",
  function: {
    name: "describe_scene_full",
    description: "Full panoramic spatial scene description for a blind user",
    parameters: {
      type: "object",
      properties: {
        spoken: {
          type: "string",
          description: "A vivid, reassuring, highly informative 3-5 sentence walkthrough in user's language: 1) Environment/room type, 2) Key obstacles & distance, 3) Where there seems to be more space (never call it safe), 4) Lighting, doors, or people.",
        },
        scene_title: { type: "string", description: "Short title of the scene" },
        safe_path: { type: "string", enum: ["left", "center", "right"] },
        top_obstacles: {
          type: "array",
          items: { type: "string" },
          description: "Main items/obstacles seen",
        },
        lighting_condition: { type: "string", description: "Bright, normal, dim, or dark" },
      },
      required: ["spoken", "scene_title", "safe_path"],
      additionalProperties: false,
    },
  },
};

const ocrTool = {
  type: "function",
  function: {
    name: "read_text_full",
    description: "Accurate OCR reader for signs, documents, labels, medication, and packaging",
    parameters: {
      type: "object",
      properties: {
        spoken: {
          type: "string",
          description: "Fluent reading aloud of the text in user's language, stating the type of sign/document first, then the content and any crucial safety or dosage info.",
        },
        title: { type: "string", description: "Type of text (e.g. Door Sign, Medicine Box, Invoice)" },
        full_text: { type: "string", description: "Exact extracted text" },
        key_instruction: { type: "string", description: "Any key warning, expiry date, or room number" },
      },
      required: ["spoken", "full_text"],
      additionalProperties: false,
    },
  },
};

const identifyItemTool = {
  type: "function",
  function: {
    name: "identify_item",
    description: "Identify currency notes, handheld objects, clothing colors, and items",
    parameters: {
      type: "object",
      properties: {
        spoken: {
          type: "string",
          description: "Clear statement of what is held or seen: object name, color, and location. If unsure, say so.",
        },
        category: { type: "string", enum: ["currency", "medicine", "electronics", "clothing", "document", "food", "general"] },
        currency: { type: "string", description: "Money only: ISO code, e.g. JOD. Empty if not certain" },
        value: { type: "number", description: "Money only: value in the main unit" },
        printed_number: { type: "string", description: "Money only: the digits you can actually read printed on it, copied exactly. Empty if you cannot read them" },
        count: { type: "number", description: "Money only: how many notes or coins are visible" },
        confidence: { type: "string", enum: ["high", "medium", "low"], description: "high only when it is sharp and fully readable" },
        primary_color: { type: "string", description: "Item color in user's language" },
      },
      required: ["spoken", "category", "confidence"],
      additionalProperties: false,
    },
  },
};

const spinScanTool = {
  type: "function",
  function: {
    name: "spin_scan_summary",
    description: "Summarize a 360° rotation around the blind user",
    parameters: {
      type: "object",
      properties: {
        place_type: { type: "string" },
        landmarks: { type: "array", maxItems: 6, items: { type: "string" } },
        open_directions: { type: "array", maxItems: 4, items: { type: "string" } },
        warnings: { type: "array", maxItems: 4, items: { type: "string" } },
        summary_spoken: { type: "string" },
      },
      required: ["place_type", "summary_spoken"],
      additionalProperties: false,
    },
  },
};

const describeHazardTool = {
  type: "function",
  function: {
    name: "describe_hazard",
    description: "Immediate emergency obstacle warning with exact escape direction",
    parameters: {
      type: "object",
      properties: {
        spoken: { type: "string", description: "e.g. 'Stop! Chair directly in front, step right.'" },
        label: { type: "string" },
        side: { type: "string", enum: ["left", "center", "right"] },
      },
      required: ["spoken"],
      additionalProperties: false,
    },
  },
};

// Room mapping: every object with its horizontal extent in the frame and a metric distance, so the
// client can place it on a virtual map using the phone's compass heading.
const MAP_KINDS = [
  "door", "doorway", "window", "stairs", "wall", "chair", "table", "desk", "sofa", "bed", "closet",
  "shelf", "fridge", "stove", "counter", "sink", "toilet", "shower", "tv", "computer", "plant", "lamp",
  "person", "pet", "bag", "box", "bin", "rug", "step", "pillar", "car", "elevator", "other",
] as const;

const MAP_MAX = 12;
const mapTool = {
  type: "function",
  function: {
    name: "map_objects",
    description: "Objects in view with position and distance, for building a room map",
    parameters: {
      type: "object",
      properties: {
        place: { type: "string", description: "Room or place type in the user's language (e.g. kitchen, corridor)" },
        objects: {
          type: "array",
          maxItems: 12,
          items: {
            type: "object",
            properties: {
              kind: { type: "string", enum: [...MAP_KINDS] },
              label: { type: "string", description: "Short name in the user's language, with color if useful (e.g. red chair)" },
              x0: { type: "number", description: "Left edge, 0..1 of image width" },
              x1: { type: "number", description: "Right edge, 0..1 of image width" },
              y1: { type: "number", description: "Bottom edge, 0..1 of image height" },
              distance_m: { type: "number", description: "Estimated distance from the camera in meters" },
              obstacle: { type: "boolean", description: "True if it stands on the floor and could block walking" },
              open: { type: "boolean", description: "Doors only: true if open, even partly; false if closed" },
            },
            required: ["kind", "label", "x0", "x1", "y1", "distance_m", "obstacle"],
            additionalProperties: false,
          },
        },
      },
      required: ["place", "objects"],
      additionalProperties: false,
    },
  },
};

type Mode = "map" | "points" | "describe_scene" | "ocr" | "identify" | "spin_scan" | "describe_hazard" | "calibration" | "detailed" | "fast";

// The camera cannot prove that a way is free, so no answer may promise it.
const HONESTY = `Safety rules: never say the way is clear, open, free or safe, and never tell the user to cross a street or that no car is coming. Say what you recognise and what you cannot see. If the picture is dark, blurred or blocked, say that first.`;

const SYSTEM_PROMPTS = {
  points: (lang: Lang, target?: string) => `You are "Blind Eye" (عين الأعمى), an elite, caring visual navigator guiding a blind or visually impaired person in real time. Reply strictly in language "${lang}".
- Detect up to 8 obstacles with coordinates (0..1), labels in "${lang}", hazard levels, and distance estimations.
- Determine best_path: left | center | right.
- Determine global_proximity: 0..100 (where 0=completely clear hallway, 40-60=approaching object, 75+=imminent collision).
- spoken: MUST be a natural, warm, highly practical guidance sentence (4 to 12 words) in "${lang}".
  * If global_proximity >= 75: Start with "قف!" and name the obstacle and its side, e.g. "قف! كرسي أمامك على بعد خطوة".
  * If global_proximity >= 40: Name it and its side, e.g. "طاولة على يسارك" or "باب مفتوح أمامك على بعد مترين".
  * If nothing is close: say what you recognise further away, or "لم أتعرف على عائق قريب، تحسس بعصاك".
${HONESTY}
${target ? `- Target Destination: "${target}". If visible: target_seen=true, target_bearing=(left|center|right), target_distance=(far|mid|near|arrived), next_step_ar=helpful navigation instruction.` : ""}`,

  describe_scene: (lang: Lang) => `You are "Blind Eye" (عين الأعمى), the personal visual companion for a blind individual. The user asked "Describe what is in front of me" (صف ما أمامي).
Provide an intelligent, vivid, highly spatial description in language "${lang}".
Include:
1. Environment type (e.g. living room, hospital corridor, office, outdoor sidewalk, classroom).
2. Key furniture, objects, or obstacles and their approximate distances (e.g. "طاولة خشبية في المنتصف على بعد مترين").
3. Stairs, steps, kerbs, holes, glass doors or wet floor FIRST if there are any, and where there seems to be more space.
4. Lighting conditions, windows, doors, or people in the room.
Keep the spoken response warm, natural, and practical (3 to 5 sentences).
${HONESTY}`,

  ocr: (lang: Lang) => `You are "Blind Eye" (عين الأعمى) text reading assistant for the blind.
Examine the image and read all visible text with utmost precision in language "${lang}".
Identify the document type (e.g. Medicine packaging, Street sign, Room label, Printed letter, Price tag, Screen).
Extract the text accurately. In "spoken", deliver a fluent, clean, natural reading. Put medicine dosage, expiry dates, warnings, or room names first.
Read only what is actually legible. Never complete or guess a cut-off or blurred word or number; say which part is unclear and ask for another picture. For medicine, end by advising them to confirm with a pharmacist.`,

  identify: (lang: Lang) => `You are "Blind Eye" (عين الأعمى). The blind user is holding an item, currency note, or asking what something is.
Say what it is in language "${lang}":
- If MONEY: category=currency. Copy the number printed on it into printed_number, digit by digit, exactly as you see it; do not work the value out from the colour, size or portrait. Jordanian notes (JOD) are 1, 5, 10, 20 and 50 dinars; "البنك المركزي الأردني" is printed on them. A piastre or fils coin is not dinars. If the number is blurred, folded, hidden or cut off, leave printed_number empty and set confidence=low.
- If MEDICINE: read the name and strength from the box only, never from its look; say to confirm with a pharmacist.
- If OBJECT: State what it is, its color, and relative position.
If you are not sure, say so and suggest how to take a better picture. In "spoken", speak directly and clearly to the user.`,

  spin_scan: (lang: Lang) => `You are "Blind Eye". The blind user completed a 360° turn. Provide a warm, comprehensive spatial overview in language "${lang}" (< 35 words): place type, key landmarks around them, exits, and warnings (stairs first).
${HONESTY}`,

  describe_hazard: (lang: Lang) => `You are "Blind Eye". Describe ONLY the immediate obstacle directly blocking the blind user in <= 10 words in "${lang}", and its side (e.g. "قف! عتبة أمامك"). Do not tell them where to step.`,

  map: (lang: Lang, max: number) => `You map rooms for a blind person's navigation app. The image is from a phone held at chest height, camera facing forward.
Look for places where the person could fall FIRST: stairs (kind=stairs), and kerbs, single steps, holes or platform edges (kind=step). Always list these, even far away or partly visible, and even if you are only fairly sure.
Then list every meaningful object and structural element (doors, doorways/openings, windows, furniture, appliances, people, and floor obstacles). Skip tiny items on tables.
- label: short name in language "${lang}" (add color/material when it helps tell objects apart). For stairs say the direction: "درج نازل" / "درج صاعد" ("stairs down" / "stairs up").
- x0/x1: horizontal extent in the image (0 = left edge, 1 = right edge). y1: bottom edge (0 = top, 1 = bottom).
- distance_m: realistic distance in meters from the camera to the object's nearest point. Use room scale cues (doors ~2 m tall, chairs ~0.9 m). Be accurate, never 0.
- obstacle: true for things standing on the floor in a walking area.
- open: for doors only (kind=door): true if the door is open, even partly, false if it is closed. Leave it out when you cannot tell. An open door is still kind=door.
Return at most ${max} objects, ${max < MAP_MAX ? "places to fall first, then doors, then what is nearest" : "most important first"}. Return an empty list if the image is dark or blurred.`,

  calibration: (lang: Lang) => `Quick phone calibration. Confirm if phone camera angle covers walking path ahead. position_ok=true if walkable floor/path is visible. spoken: Short ready phrase in "${lang}".`,
};

// Direct Gemini (no thinking, JSON schema): much faster than the gateway; the gateway stays as fallback.
function toGeminiSchema(s: any): any {
  if (Array.isArray(s)) return s.map(toGeminiSchema);
  if (!s || typeof s !== "object") return s;
  const out: any = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === "additionalProperties" || k === "description") continue;
    out[k] = toGeminiSchema(v);
  }
  return out;
}

/** Actions the user asked for. */
const CAREFUL_MODES = new Set(["identify", "ocr", "describe_scene"]);
function modelsFor(mode: Mode): string[] {
  const now = Date.now();
  const list = CAREFUL_MODEL !== "off" && CAREFUL_MODES.has(mode) ? [CAREFUL_MODEL, ...FAST_MODELS] : FAST_MODELS;
  return list.filter((m) => (blockedUntil.get(m) ?? 0) <= now);
}
// a model that is out of quota (429) or not available to this key (404) is left out for a while,
// so it does not cost every call a wasted round trip
const blockedUntil = new Map<string, number>();

class QuotaError extends Error {}

async function callDirect(model: string, sysPrompt: string, userText: string, images: string[], tool: any, maxTokens: number, thinking = true): Promise<{ result: any; tokensIn: number; tokensOut: number }> {
  const key = (Deno.env.get("GOOGLE_API_KEY") || Deno.env.get("GEMINI_API_KEY")) || Deno.env.get("GOOGLE_AI_API_KEY");
  if (!key) throw new Error("no gemini key");
  const parts: any[] = [{ text: userText }];
  for (const url of images) {
    const m = url.match(/^data:([^;]+);base64,(.+)$/);
    if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), model === CAREFUL_MODEL ? 9000 : 5000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: ctrl.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sysPrompt }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          // thinking counts towards the limit: too small a limit cuts the JSON short
          maxOutputTokens: Math.max(maxTokens, 900) + (model === CAREFUL_MODEL ? 2000 : 300),
          responseMimeType: "application/json",
          responseSchema: toGeminiSchema(tool.function.parameters),
          ...(thinking ? { thinkingConfig: { thinkingLevel: FAST_MODELS.includes(model) ? "minimal" : "low" } } : {}),
        },
      }),
    });
    if (r.status === 429 || r.status === 404) blockedUntil.set(model, Date.now() + (r.status === 429 ? 60_000 : 30 * 60_000));
    if (r.status === 429) throw new QuotaError(model);
    if (!r.ok) {
      const why = (await r.text()).slice(0, 200);
      // the accepted thinking levels differ between models: never lose an answer over that setting
      if (r.status === 400 && thinking && /thinking/i.test(why)) return await callDirect(model, sysPrompt, userText, images, tool, maxTokens, false);
      throw new Error(`${model} ${r.status}: ${why}`);
    }
    const j = await r.json();
    const txt = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") ?? "";
    if (!txt) throw new Error(`${model}: empty (${j?.candidates?.[0]?.finishReason ?? "?"})`);
    const u = j?.usageMetadata ?? {};
    return {
      result: JSON.parse(txt),
      tokensIn: Number(u.promptTokenCount ?? 0),
      tokensOut: Number(u.candidatesTokenCount ?? 0) + Number(u.thoughtsTokenCount ?? 0),
    };
  } finally {
    clearTimeout(timer);
  }
}

/** The map reply with a shorter list: writing it out is most of the wait, and walking needs only what is near. */
function mapToolFor(max: number) {
  const t = structuredClone(mapTool);
  t.function.parameters.properties.objects.maxItems = max;
  return t;
}

function buildPrompt(mode: Mode, lang: Lang, target: string | undefined, max: number) {
  if (mode === "map") return { sysPrompt: SYSTEM_PROMPTS.map(lang, max), tool: mapToolFor(max), maxTokens: 900 };
  if (mode === "describe_scene" || mode === "detailed") return { sysPrompt: SYSTEM_PROMPTS.describe_scene(lang), tool: describeSceneTool, maxTokens: 650 };
  if (mode === "ocr") return { sysPrompt: SYSTEM_PROMPTS.ocr(lang), tool: ocrTool, maxTokens: 650 };
  if (mode === "identify") return { sysPrompt: SYSTEM_PROMPTS.identify(lang), tool: identifyItemTool, maxTokens: 450 };
  if (mode === "spin_scan") return { sysPrompt: SYSTEM_PROMPTS.spin_scan(lang), tool: spinScanTool, maxTokens: 300 };
  if (mode === "describe_hazard") return { sysPrompt: SYSTEM_PROMPTS.describe_hazard(lang), tool: describeHazardTool, maxTokens: 120 };
  if (mode === "calibration") return { sysPrompt: SYSTEM_PROMPTS.calibration(lang), tool: pointsTool, maxTokens: 150 };
  return { sysPrompt: SYSTEM_PROMPTS.points(lang, target), tool: pointsTool, maxTokens: 400 };
}

// list prices in USD per 1M tokens [in, out], for the cost shown to the admin (an estimate)
const priceOf = (model: string) => (/lite/.test(model) ? [0.1, 0.4] : [1.5, 7.5]);

const MODES: Record<string, Mode> = {
  map: "map", describe_scene: "describe_scene", detailed: "describe_scene", ocr: "ocr", read_text: "ocr",
  identify: "identify", currency: "identify", spin_scan: "spin_scan", describe_hazard: "describe_hazard", calibration: "calibration",
};
const LANGS = ["en", "ar", "fr", "es", "de", "pt", "ru", "tr", "fa", "ur", "he", "hi", "ja", "ko", "zh"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(req) });
  const who = await admit(req, MAX_BYTES);
  if (who instanceof Response) return who;
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...who.cors, "Content-Type": "application/json" } });

  try {
    const { image, images, context, mode, lang, target, max } = await req.json();
    const frames = (Array.isArray(images) && images.length ? images : [image])
      .filter((i: unknown): i is string => typeof i === "string" && /^data:image\/[a-z+.-]+;base64,/.test(i))
      .slice(0, 8);
    if (!frames.length) return json(400, { error: "image required" });

    const useMode: Mode = MODES[String(mode)] ?? "points";
    const useLang: Lang = LANGS.includes(lang) ? lang : "ar";
    // walking asks about once a second and a scan sends a burst
    const refused = await spend(who, FN, 90, 3000);
    if (refused) return refused;

    const { sysPrompt, tool, maxTokens } = buildPrompt(useMode, useLang, typeof target === "string" ? target.slice(0, 80) : undefined,
      Number.isInteger(max) ? Math.min(MAP_MAX, Math.max(4, max)) : MAP_MAX);
    const ctx = typeof context === "string" && context ? `Context: ${context.slice(0, 1000)}\n` : "";
    const userText = `${ctx}Analyze the scene for the blind user in language "${useLang}".`;

    let lastErr = "";
    let quota = false;
    for (const model of modelsFor(useMode)) {
      try {
        const { result, tokensIn, tokensOut } = await callDirect(model, sysPrompt, userText, frames, tool, maxTokens);
        const [pin, pout] = priceOf(model);
        logAiUsage(service, FN, who.userId, {
          kind: "chat", provider: "gemini", model, tokens_in: tokensIn, tokens_out: tokensOut,
          cost_usd: (tokensIn * pin + tokensOut * pout) / 1e6,
        });
        const money = useMode === "identify" ? moneyAnswer(result, useLang) : null;
        return json(200, { ok: true, mode: useMode, model, lang: useLang, ...result, ...(money ?? {}) });
      } catch (e) {
        if (e instanceof QuotaError) quota = true;
        lastErr = e instanceof Error ? e.message : String(e);
        console.warn("blind-eye-vision model failed:", lastErr);
      }
    }
    // the reason stays in the logs; the caller only needs to know whether to wait
    return quota || !lastErr ? json(429, { error: "busy", code: "rate_limit" }) : json(502, { error: "vision unavailable", code: "unavailable" });
  } catch (e) {
    console.error("blind-eye-vision error:", e);
    return json(500, { error: "error", code: "error" });
  }
});
