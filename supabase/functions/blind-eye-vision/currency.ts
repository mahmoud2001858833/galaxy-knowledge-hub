// Money is where a confident mistake costs a blind user the most, so an amount is only spoken when the
// model read the number on the note itself, that number matches what it named, the note exists, and it
// says it is sure. Anything else asks for another picture. Pure code: tested in scripts/blind-eye.

export type MoneyReading = {
  category?: unknown;
  spoken?: unknown;
  currency?: unknown; // ISO code
  value?: unknown; // number in the main unit
  printed_number?: unknown; // digits read on the note/coin
  confidence?: unknown; // high | medium | low
  count?: unknown; // how many notes/coins are in view
};

/** Notes that circulate, by currency. Others are accepted only with a matching printed number. */
export const NOTES: Record<string, number[]> = {
  JOD: [1, 5, 10, 20, 50],
  USD: [1, 2, 5, 10, 20, 50, 100],
  EUR: [5, 10, 20, 50, 100, 200, 500],
  SAR: [5, 10, 20, 50, 100, 200, 500],
};

const JOD_AR: Record<number, string> = {
  1: "دينار أردني واحد", 5: "خمسة دنانير أردنية", 10: "عشرة دنانير أردنية",
  20: "عشرون ديناراً أردنياً", 50: "خمسون ديناراً أردنياً",
};

export function digits(v: unknown): number | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const s = String(v)
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace("٫", ".");
  const m = s.match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

const RETAKE = {
  ar: {
    unsure: "أرى نقوداً لكنني لست متأكداً من قيمتها. افرد الورقة أمام الكاميرا على بعد شبر، ثم حاول مرة أخرى.",
    many: "أرى أكثر من ورقة. أرني ورقة واحدة في كل مرة.",
  },
  en: {
    unsure: "I see money but I'm not sure how much. Hold the note flat, a hand's width from the camera, and try again.",
    many: "I see more than one note. Show me one at a time.",
  },
};

/** What to say about money, and whether another picture is needed. Null when it is not about money. */
export function moneyAnswer(r: MoneyReading, lang: string): { spoken: string; needs_retake: boolean; value: number | null } | null {
  if (r.category !== "currency") return null;
  const l = lang === "ar" ? "ar" : "en";
  const count = digits(r.count);
  if (count != null && count > 1) return { spoken: RETAKE[l].many, needs_retake: true, value: null };
  const value = digits(r.value);
  const printed = digits(r.printed_number);
  const code = typeof r.currency === "string" ? r.currency.trim().toUpperCase() : "";
  const known = NOTES[code];
  const sure = r.confidence === "high" && value != null && value > 0 && printed === value && !!code &&
    (!known || known.includes(value));
  if (!sure) return { spoken: RETAKE[l].unsure, needs_retake: true, value: null };
  // the sentence is built from the checked number, not taken from the model
  let spoken: string;
  if (code === "JOD") spoken = l === "ar" ? `${JOD_AR[value]}.` : `${value} Jordanian dinar${value === 1 ? "" : "s"}.`;
  else spoken = l === "ar" ? `${value} ${CURRENCY_AR[code] ?? code}.` : `${value} ${code}.`;
  return { spoken, needs_retake: false, value };
}

const CURRENCY_AR: Record<string, string> = {
  USD: "دولار أمريكي", EUR: "يورو", SAR: "ريال سعودي", AED: "درهم إماراتي", EGP: "جنيه مصري",
  KWD: "دينار كويتي", QAR: "ريال قطري", ILS: "شيكل", IQD: "دينار عراقي", SYP: "ليرة سورية",
};
