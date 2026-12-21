/**
 * Complete index of the 114 Surahs of the Holy Quran.
 * - Verse counts: Kufan count (العدّ الكوفي), total = 6236 ayahs.
 * - Revelation place: as printed in the Madinah Mushaf (مصحف المدينة النبوية: 86 مكية، 28 مدنية).
 * - Pure TypeScript module (no React or path-alias imports).
 */

export type RevelationType = 'مكية' | 'مدنية';

export interface Surah {
  n: number;
  name: string;
  ayahs: number;
  type: RevelationType;
}

export const SURAHS: readonly Surah[] = [
  { n: 1, name: 'الفاتحة', ayahs: 7, type: 'مكية' },
  { n: 2, name: 'البقرة', ayahs: 286, type: 'مدنية' },
  { n: 3, name: 'آل عمران', ayahs: 200, type: 'مدنية' },
  { n: 4, name: 'النساء', ayahs: 176, type: 'مدنية' },
  { n: 5, name: 'المائدة', ayahs: 120, type: 'مدنية' },
  { n: 6, name: 'الأنعام', ayahs: 165, type: 'مكية' },
  { n: 7, name: 'الأعراف', ayahs: 206, type: 'مكية' },
  { n: 8, name: 'الأنفال', ayahs: 75, type: 'مدنية' },
  { n: 9, name: 'التوبة', ayahs: 129, type: 'مدنية' },
  { n: 10, name: 'يونس', ayahs: 109, type: 'مكية' },
  { n: 11, name: 'هود', ayahs: 123, type: 'مكية' },
  { n: 12, name: 'يوسف', ayahs: 111, type: 'مكية' },
  { n: 13, name: 'الرعد', ayahs: 43, type: 'مدنية' },
  { n: 14, name: 'إبراهيم', ayahs: 52, type: 'مكية' },
  { n: 15, name: 'الحجر', ayahs: 99, type: 'مكية' },
  { n: 16, name: 'النحل', ayahs: 128, type: 'مكية' },
  { n: 17, name: 'الإسراء', ayahs: 111, type: 'مكية' },
  { n: 18, name: 'الكهف', ayahs: 110, type: 'مكية' },
  { n: 19, name: 'مريم', ayahs: 98, type: 'مكية' },
  { n: 20, name: 'طه', ayahs: 135, type: 'مكية' },
  { n: 21, name: 'الأنبياء', ayahs: 112, type: 'مكية' },
  { n: 22, name: 'الحج', ayahs: 78, type: 'مدنية' },
  { n: 23, name: 'المؤمنون', ayahs: 118, type: 'مكية' },
  { n: 24, name: 'النور', ayahs: 64, type: 'مدنية' },
  { n: 25, name: 'الفرقان', ayahs: 77, type: 'مكية' },
  { n: 26, name: 'الشعراء', ayahs: 227, type: 'مكية' },
  { n: 27, name: 'النمل', ayahs: 93, type: 'مكية' },
  { n: 28, name: 'القصص', ayahs: 88, type: 'مكية' },
  { n: 29, name: 'العنكبوت', ayahs: 69, type: 'مكية' },
  { n: 30, name: 'الروم', ayahs: 60, type: 'مكية' },
  { n: 31, name: 'لقمان', ayahs: 34, type: 'مكية' },
  { n: 32, name: 'السجدة', ayahs: 30, type: 'مكية' },
  { n: 33, name: 'الأحزاب', ayahs: 73, type: 'مدنية' },
  { n: 34, name: 'سبأ', ayahs: 54, type: 'مكية' },
  { n: 35, name: 'فاطر', ayahs: 45, type: 'مكية' },
  { n: 36, name: 'يس', ayahs: 83, type: 'مكية' },
  { n: 37, name: 'الصافات', ayahs: 182, type: 'مكية' },
  { n: 38, name: 'ص', ayahs: 88, type: 'مكية' },
  { n: 39, name: 'الزمر', ayahs: 75, type: 'مكية' },
  { n: 40, name: 'غافر', ayahs: 85, type: 'مكية' },
  { n: 41, name: 'فصلت', ayahs: 54, type: 'مكية' },
  { n: 42, name: 'الشورى', ayahs: 53, type: 'مكية' },
  { n: 43, name: 'الزخرف', ayahs: 89, type: 'مكية' },
  { n: 44, name: 'الدخان', ayahs: 59, type: 'مكية' },
  { n: 45, name: 'الجاثية', ayahs: 37, type: 'مكية' },
  { n: 46, name: 'الأحقاف', ayahs: 35, type: 'مكية' },
  { n: 47, name: 'محمد', ayahs: 38, type: 'مدنية' },
  { n: 48, name: 'الفتح', ayahs: 29, type: 'مدنية' },
  { n: 49, name: 'الحجرات', ayahs: 18, type: 'مدنية' },
  { n: 50, name: 'ق', ayahs: 45, type: 'مكية' },
  { n: 51, name: 'الذاريات', ayahs: 60, type: 'مكية' },
  { n: 52, name: 'الطور', ayahs: 49, type: 'مكية' },
  { n: 53, name: 'النجم', ayahs: 62, type: 'مكية' },
  { n: 54, name: 'القمر', ayahs: 55, type: 'مكية' },
  { n: 55, name: 'الرحمن', ayahs: 78, type: 'مدنية' },
  { n: 56, name: 'الواقعة', ayahs: 96, type: 'مكية' },
  { n: 57, name: 'الحديد', ayahs: 29, type: 'مدنية' },
  { n: 58, name: 'المجادلة', ayahs: 22, type: 'مدنية' },
  { n: 59, name: 'الحشر', ayahs: 24, type: 'مدنية' },
  { n: 60, name: 'الممتحنة', ayahs: 13, type: 'مدنية' },
  { n: 61, name: 'الصف', ayahs: 14, type: 'مدنية' },
  { n: 62, name: 'الجمعة', ayahs: 11, type: 'مدنية' },
  { n: 63, name: 'المنافقون', ayahs: 11, type: 'مدنية' },
  { n: 64, name: 'التغابن', ayahs: 18, type: 'مدنية' },
  { n: 65, name: 'الطلاق', ayahs: 12, type: 'مدنية' },
  { n: 66, name: 'التحريم', ayahs: 12, type: 'مدنية' },
  { n: 67, name: 'الملك', ayahs: 30, type: 'مكية' },
  { n: 68, name: 'القلم', ayahs: 52, type: 'مكية' },
  { n: 69, name: 'الحاقة', ayahs: 52, type: 'مكية' },
  { n: 70, name: 'المعارج', ayahs: 44, type: 'مكية' },
  { n: 71, name: 'نوح', ayahs: 28, type: 'مكية' },
  { n: 72, name: 'الجن', ayahs: 28, type: 'مكية' },
  { n: 73, name: 'المزمل', ayahs: 20, type: 'مكية' },
  { n: 74, name: 'المدثر', ayahs: 56, type: 'مكية' },
  { n: 75, name: 'القيامة', ayahs: 40, type: 'مكية' },
  { n: 76, name: 'الإنسان', ayahs: 31, type: 'مدنية' },
  { n: 77, name: 'المرسلات', ayahs: 50, type: 'مكية' },
  { n: 78, name: 'النبأ', ayahs: 40, type: 'مكية' },
  { n: 79, name: 'النازعات', ayahs: 46, type: 'مكية' },
  { n: 80, name: 'عبس', ayahs: 42, type: 'مكية' },
  { n: 81, name: 'التكوير', ayahs: 29, type: 'مكية' },
  { n: 82, name: 'الانفطار', ayahs: 19, type: 'مكية' },
  { n: 83, name: 'المطففين', ayahs: 36, type: 'مكية' },
  { n: 84, name: 'الانشقاق', ayahs: 25, type: 'مكية' },
  { n: 85, name: 'البروج', ayahs: 22, type: 'مكية' },
  { n: 86, name: 'الطارق', ayahs: 17, type: 'مكية' },
  { n: 87, name: 'الأعلى', ayahs: 19, type: 'مكية' },
  { n: 88, name: 'الغاشية', ayahs: 26, type: 'مكية' },
  { n: 89, name: 'الفجر', ayahs: 30, type: 'مكية' },
  { n: 90, name: 'البلد', ayahs: 20, type: 'مكية' },
  { n: 91, name: 'الشمس', ayahs: 15, type: 'مكية' },
  { n: 92, name: 'الليل', ayahs: 21, type: 'مكية' },
  { n: 93, name: 'الضحى', ayahs: 11, type: 'مكية' },
  { n: 94, name: 'الشرح', ayahs: 8, type: 'مكية' },
  { n: 95, name: 'التين', ayahs: 8, type: 'مكية' },
  { n: 96, name: 'العلق', ayahs: 19, type: 'مكية' },
  { n: 97, name: 'القدر', ayahs: 5, type: 'مكية' },
  { n: 98, name: 'البينة', ayahs: 8, type: 'مدنية' },
  { n: 99, name: 'الزلزلة', ayahs: 8, type: 'مدنية' },
  { n: 100, name: 'العاديات', ayahs: 11, type: 'مكية' },
  { n: 101, name: 'القارعة', ayahs: 11, type: 'مكية' },
  { n: 102, name: 'التكاثر', ayahs: 8, type: 'مكية' },
  { n: 103, name: 'العصر', ayahs: 3, type: 'مكية' },
  { n: 104, name: 'الهمزة', ayahs: 9, type: 'مكية' },
  { n: 105, name: 'الفيل', ayahs: 5, type: 'مكية' },
  { n: 106, name: 'قريش', ayahs: 4, type: 'مكية' },
  { n: 107, name: 'الماعون', ayahs: 7, type: 'مكية' },
  { n: 108, name: 'الكوثر', ayahs: 3, type: 'مكية' },
  { n: 109, name: 'الكافرون', ayahs: 6, type: 'مكية' },
  { n: 110, name: 'النصر', ayahs: 3, type: 'مدنية' },
  { n: 111, name: 'المسد', ayahs: 5, type: 'مكية' },
  { n: 112, name: 'الإخلاص', ayahs: 4, type: 'مكية' },
  { n: 113, name: 'الفلق', ayahs: 5, type: 'مكية' },
  { n: 114, name: 'الناس', ayahs: 6, type: 'مكية' },
];

/** Normalize Arabic text by removing diacritics/tatweel and unifying hamza/alif/taa-marbuta/yaa forms. */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/^سوره\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type SurahSort = 'order-asc' | 'order-desc' | 'length-desc' | 'length-asc';
export type SurahLengthFilter = 'all' | 'long' | 'medium' | 'short';

export function filterAndSortSurahs(options: {
  query: string;
  type: 'all' | RevelationType;
  length: SurahLengthFilter;
  sort: SurahSort;
}): Surah[] {
  const qNorm = normalizeArabic(options.query);
  const qDigits = options.query.trim();

  const filtered = SURAHS.filter((s) => {
    if (options.type !== 'all' && s.type !== options.type) return false;
    if (options.length === 'long' && s.ayahs < 100) return false;
    if (options.length === 'medium' && (s.ayahs < 30 || s.ayahs >= 100)) return false;
    if (options.length === 'short' && s.ayahs >= 30) return false;

    if (qNorm || qDigits) {
      const byNum = /^\d+$/.test(qDigits) && String(s.n) === qDigits;
      const byName = qNorm.length > 0 && normalizeArabic(s.name).includes(qNorm);
      return byNum || byName;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (options.sort) {
      case 'order-asc':
        return a.n - b.n;
      case 'order-desc':
        return b.n - a.n;
      case 'length-desc':
        return b.ayahs - a.ayahs || a.n - b.n;
      case 'length-asc':
        return a.ayahs - b.ayahs || a.n - b.n;
    }
  });
  return sorted;
}

export interface SurahStats {
  totalSurahs: number;
  totalAyahs: number;
  makkiCount: number;
  madaniCount: number;
  makkiAyahs: number;
  madaniAyahs: number;
  longest: Surah;
  shortest: Surah[];
  averageAyahs: number;
}

export function getSurahStats(): SurahStats {
  let totalAyahs = 0;
  let makkiCount = 0;
  let madaniCount = 0;
  let makkiAyahs = 0;
  let madaniAyahs = 0;
  let longest = SURAHS[0];
  let minAyahs = Infinity;

  for (const s of SURAHS) {
    totalAyahs += s.ayahs;
    if (s.type === 'مكية') {
      makkiCount += 1;
      makkiAyahs += s.ayahs;
    } else {
      madaniCount += 1;
      madaniAyahs += s.ayahs;
    }
    if (s.ayahs > longest.ayahs) longest = s;
    if (s.ayahs < minAyahs) minAyahs = s.ayahs;
  }

  return {
    totalSurahs: SURAHS.length,
    totalAyahs,
    makkiCount,
    madaniCount,
    makkiAyahs,
    madaniAyahs,
    longest,
    shortest: SURAHS.filter((s) => s.ayahs === minAyahs),
    averageAyahs: totalAyahs / SURAHS.length,
  };
}

export interface SurahQuizQuestion {
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctId: string;
  explanation: string;
}

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Generate a fresh 10-question quiz on surah revelation place, order, and length. */
export function buildSurahQuiz(count = 10): SurahQuizQuestion[] {
  const questions: SurahQuizQuestion[] = [];

  // 1. Makki vs Madani questions (4 questions: mix of well-known Makki & Madani)
  const makkiPool = shuffle(SURAHS.filter((s) => s.type === 'مكية')).slice(0, 2);
  const madaniPool = shuffle(SURAHS.filter((s) => s.type === 'مدنية')).slice(0, 2);
  for (const s of shuffle([...makkiPool, ...madaniPool])) {
    questions.push({
      id: `type-${s.n}`,
      prompt: `هل سورة «${s.name}» مكية أم مدنية حسب مصحف المدينة النبوية؟`,
      options: [
        { id: 'مكية', label: 'مكية' },
        { id: 'مدنية', label: 'مدنية' },
      ],
      correctId: s.type,
      explanation: `سورة «${s.name}» (رقم ${s.n}) سورة ${s.type}، وعدد آياتها ${s.ayahs} آية.`,
    });
  }

  // 2. Which surah has more ayahs? (3 questions with clearly distinct counts)
  const shuffledAll = shuffle(SURAHS);
  let compareAdded = 0;
  for (let i = 0; i + 3 < shuffledAll.length && compareAdded < 3; i += 4) {
    const group = shuffledAll.slice(i, i + 4);
    const maxAyahs = Math.max(...group.map((g) => g.ayahs));
    const winners = group.filter((g) => g.ayahs === maxAyahs);
    if (winners.length !== 1) continue;
    const winner = winners[0];
    questions.push({
      id: `longer-${winner.n}-${compareAdded}`,
      prompt: 'أيّ السور الآتية أكثر عدداً للآيات؟',
      options: group.map((g) => ({ id: String(g.n), label: `سورة ${g.name}` })),
      correctId: String(winner.n),
      explanation: `سورة «${winner.name}» هي الأطول بين الخيارات بعدد ${winner.ayahs} آية.`,
    });
    compareAdded += 1;
  }

  // 3. Surah order in the Mushaf (3 questions from well-known surahs)
  const famousNumbers = shuffle([1, 2, 3, 12, 18, 19, 36, 55, 56, 67, 78, 108, 110, 112, 113, 114]).slice(0, 3);
  for (const n of famousNumbers) {
    const target = SURAHS[n - 1];
    const distractors = new Set<number>([n]);
    const offsets = shuffle([-12, -5, -2, -1, 1, 2, 5, 10, 15]);
    for (const off of offsets) {
      const cand = n + off;
      if (cand >= 1 && cand <= 114 && !distractors.has(cand)) {
        distractors.add(cand);
      }
      if (distractors.size === 4) break;
    }
    const opts = shuffle(Array.from(distractors)).map((num) => ({
      id: String(num),
      label: `السورة رقم ${num}`,
    }));
    questions.push({
      id: `order-${target.n}`,
      prompt: `ما ترتيب سورة «${target.name}» في المصحف الشريف؟`,
      options: opts,
      correctId: String(target.n),
      explanation: `ترتيب سورة «${target.name}» هو رقم ${target.n} في المصحف الشريف، وهي ${target.type} (${target.ayahs} آية).`,
    });
  }

  return shuffle(questions).slice(0, count);
}
