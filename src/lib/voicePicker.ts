/** اختيار صوت القراءة حسب اللغة والجنس.
 * المشكلة القديمة: المطابقة كانت بـ includes('male') — وهاي بتطابق «female» كمان — وبكلمات قليلة
 * ما بتلاقي أسماء الأصوات الحقيقية، فكان يرجع لأول صوت (غالباً ذكر). هون قوائم أسماء معروفة
 * لأصوات Windows/Edge وmacOS/iOS وChrome وAndroid، وإذا ما في صوت من الجنس المطلوب بنقول هيك صراحة. */

export type VoiceGender = 'female' | 'male';
export type VoiceLang = 'ar' | 'en';

const FEMALE = {
  ar: ['hoda', 'salma', 'zariyah', 'sana', 'fatima', 'laila', 'layla', 'rana', 'noura', 'mouna', 'aysha', 'amal', 'amany', 'reem', 'maryam', 'mariam', 'amina', 'iman', 'lana', 'amira', 'yasmin', 'dalia', 'nour'],
  en: ['zira', 'aria', 'jenny', 'ana', 'michelle', 'sonia', 'libby', 'maisie', 'hazel', 'susan', 'heather', 'natasha', 'clara', 'emily', 'samantha', 'victoria', 'karen', 'moira', 'tessa', 'fiona', 'serena', 'allison', 'ava', 'susan', 'kate', 'nicky', 'zoe', 'joanna', 'salli', 'kimberly', 'ivy', 'emma', 'amy', 'olivia', 'catherine', 'veena', 'kathy', 'shelley', 'sandy', 'flo', 'grandma'],
};
const MALE = {
  ar: ['naayf', 'hamed', 'shakir', 'taim', 'hamdan', 'ali', 'bassel', 'fahed', 'omar', 'jamal', 'abdullah', 'moaz', 'laith', 'hedi', 'saleh', 'ismael', 'rami', 'maged', 'majed', 'tarik', 'tarek', 'nayef', 'khalid'],
  en: ['david', 'mark', 'guy', 'ryan', 'thomas', 'william', 'christopher', 'eric', 'roger', 'steffan', 'brian', 'daniel', 'alex', 'fred', 'tom', 'aaron', 'arthur', 'rishi', 'oliver', 'george', 'james', 'matthew', 'justin', 'joey', 'russell', 'gordon', 'ralph', 'albert', 'bruce', 'junior', 'rocko', 'eddy', 'reed', 'grandpa'],
};

const words = (name: string) => name.toLowerCase().split(/[^a-z؀-ۿ]+/).filter(Boolean);

/** جنس الصوت من اسمه، أو null إذا مش معروف. */
export function voiceGender(v: SpeechSynthesisVoice): VoiceGender | null {
  const w = words(v.name);
  if (w.includes('female') || w.includes('woman')) return 'female';
  if (w.includes('male') || w.includes('man')) return 'male';
  const lang: VoiceLang = v.lang?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  const both = (list: Record<VoiceLang, string[]>) => [...list[lang], ...list[lang === 'ar' ? 'en' : 'ar']];
  if (w.some((x) => both(FEMALE).includes(x))) return 'female';
  if (w.some((x) => both(MALE).includes(x))) return 'male';
  // Android (Google TTS): ar-xa-x-arz/arc = أنثى، ard/are = ذكر · en-us-x-sfg/tpc = أنثى، iol/iom/tpd = ذكر
  const n = v.name.toLowerCase();
  if (/-x-(arz|arc|sfg|tpc|tpf)/.test(n)) return 'female';
  if (/-x-(ard|are|iol|iom|tpd)/.test(n)) return 'male';
  // صوت «Google العربية» و«Google US English» بكروم أنثوية
  if (/^google (العربية|us english|arabic)/.test(n)) return 'female';
  return null;
}

const matchesLang = (v: SpeechSynthesisVoice, lang: VoiceLang) => {
  const l = (v.lang || '').toLowerCase().replace('_', '-');
  return lang === 'ar' ? l.startsWith('ar') || /arabic|العربية/i.test(v.name) : l.startsWith('en');
};

/** تفضيل: لهجة أردنية/شامية ثم سعودية، والأصوات الطبيعية (Natural/Online/Premium) أولاً. */
function score(v: SpeechSynthesisVoice, lang: VoiceLang): number {
  const l = (v.lang || '').toLowerCase();
  const n = v.name.toLowerCase();
  let s = 0;
  if (/natural|online|neural|premium|enhanced/.test(n)) s += 4;
  if (lang === 'ar') {
    if (l === 'ar-jo') s += 3;
    else if (/ar-(sy|lb|ps)/.test(l)) s += 2;
    else if (l === 'ar-sa' || l === 'ar-001') s += 1;
  } else if (l === 'en-us' || l === 'en-gb') s += 1;
  if (v.localService) s += 1;
  return s;
}

export interface VoicePick {
  voice: SpeechSynthesisVoice | null;
  /** true إذا الصوت المختار من الجنس المطلوب فعلاً */
  exact: boolean;
  /** درجة النبرة المقترحة (بنعدّلها أكثر لما ما في صوت من الجنس المطلوب) */
  pitch: number;
}

export function pickVoice(voices: SpeechSynthesisVoice[], lang: VoiceLang, gender: VoiceGender): VoicePick {
  const inLang = voices.filter((v) => matchesLang(v, lang)).sort((a, b) => score(b, lang) - score(a, lang));
  const exact = inLang.find((v) => voiceGender(v) === gender);
  if (exact) return { voice: exact, exact: true, pitch: 1 };
  // ما في صوت معروف الجنس المطلوب: صوت مجهول الجنس قبل صوت من الجنس الآخر، مع تعديل النبرة
  const unknown = inLang.find((v) => voiceGender(v) === null);
  const any = unknown ?? inLang[0] ?? null;
  return { voice: any, exact: false, pitch: gender === 'female' ? 1.25 : 0.8 };
}

/** قائمة الأصوات بعد ما يحمّلها المتصفح (كروم بيرجّع قائمة فاضية قبل voiceschanged). */
export function loadVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !window.speechSynthesis) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', done);
      clearTimeout(t);
      resolve(window.speechSynthesis.getVoices());
    };
    const t = setTimeout(done, timeoutMs);
    window.speechSynthesis.addEventListener('voiceschanged', done);
  });
}
