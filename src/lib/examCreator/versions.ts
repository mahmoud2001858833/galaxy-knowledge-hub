// نماذج الامتحان (أ/ب/ج/د) — منطق نقي بلا استيرادات.
// النموذج «أ» هو الترتيب الأصلي؛ بقية النماذج خلط حتمي (نفس العنوان والرقم = نفس الخلط دائماً)
// لترتيب الأسئلة ولخيارات الاختيار من متعدد. الإجابة نص الخيار، فيبقى مفتاح كل نموذج صحيحاً تلقائياً.

export const VERSION_LETTERS = ["أ", "ب", "ج", "د"];

interface VQ { type: string; options?: string[]; answer: string }

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates with a seeded generator; never returns the identity order when n > 1. */
function shuffled<T>(arr: T[], rand: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((x, i) => x === arr[i])) out.push(out.shift()!);
  return out;
}

/** Of up to 24 seeded shuffles, the one leaving the fewest items where they were (neighbours can't copy by position). */
function spread<T>(arr: T[], rand: () => number, keep: (out: T[]) => number): T[] {
  let best = shuffled(arr, rand), bestKept = keep(best);
  for (let k = 1; k < 24 && bestKept > 0; k++) {
    const c = shuffled(arr, rand), n = keep(c);
    if (n < bestKept) { best = c; bestKept = n; }
  }
  return best;
}

/** Version `index` (0 = أ, unchanged) of the questions, shuffled deterministically from `seed`. */
export function makeVersion<Q extends VQ>(questions: Q[], index: number, seed: string): Q[] {
  if (index <= 0) return questions;
  const rand = rng(hash(`${seed}#${index}`));
  const order = spread(questions, rand, (out) => out.filter((q, i) => q === questions[i]).length);
  return order.map((q) => {
    if (q.type !== "multiple_choice" || !q.options || q.options.length < 2) return q;
    const was = q.options.indexOf(q.answer);
    // the correct answer moves to another letter whenever possible
    const options = spread(q.options, rand, (out) => (was >= 0 && out.indexOf(q.answer) === was ? 1 : 0));
    return { ...q, options };
  });
}
