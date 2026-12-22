/**
 * Pure defensive cybersecurity utilities for the BTEC CyberLab tool.
 * No React or external app imports so this module can be tested standalone.
 */

export interface PasswordCrackEstimates {
  online: string;
  offline: string;
}

export interface PasswordReport {
  bits: number;
  level: 0 | 1 | 2 | 3 | 4;
  issues: string[];
  tips: string[];
  crack: PasswordCrackEstimates;
}

export const CRACK_RATE_ASSUMPTIONS = {
  onlinePerSec: 100,
  offlinePerSec: 1e10,
  onlineLabel: 'هجوم عبر الإنترنت بمعدل 100 تخمين في الثانية (مع تقييد المحاولات)',
  offlineLabel: 'هجوم محلي سريع على بصمة مسرّبة بمعدل 10 مليارات تخمين في الثانية',
} as const;

/** At least 200 common weak passwords (lowercase) to penalise directly. */
export const COMMON_PASSWORDS: readonly string[] = [
  '123456', '123456789', '12345678', '12345', '1234567', '1234567890', '1234', '123123',
  '000000', '111111', '222222', '333333', '444444', '555555', '666666', '777777', '888888', '999999',
  '654321', '987654321', '123321', '112233', '121212', '102030', '123654', '147258', '159753', '789456',
  'password', 'password1', 'password123', 'pass123', 'pass1234', 'passw0rd', 'p@ssword', 'p@ssw0rd',
  'qwerty', 'qwerty123', 'qwertyuiop', 'qwert', 'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm', '1q2w3e4r',
  '1qaz2wsx', 'qazwsx', 'zaq12wsx', 'admin', 'admin123', 'administrator', 'root', 'toor', 'guest', 'user',
  'login', 'welcome', 'welcome1', 'welcome123', 'letmein', 'access', 'master', 'system', 'default', 'test',
  'test123', 'testing', 'demo', 'sample', 'secret', 'superman', 'batman', 'spiderman', 'ironman', 'shadow',
  'dragon', 'monkey', 'sunshine', 'princess', 'football', 'soccer', 'basketball', 'baseball', 'hockey',
  'iloveyou', 'iloveu', 'love', 'lovely', 'lover', 'forever', 'angel', 'star', 'stars', 'flower', 'rose',
  'jordan', 'amman', 'irbid', 'zarqa', 'aqaba', 'petra', 'arabia', 'palestine', 'syria', 'egypt', 'dubai',
  'ahmad', 'ahmed', 'mohammad', 'mohammed', 'omar', 'ali', 'khaled', 'zaid', 'tariq', 'sara', 'lina', 'noor',
  'nour', 'rana', 'dana', 'layla', 'maya', 'yousef', 'hamza', 'rami', 'sami', 'fadi', 'huda', 'salma',
  'school', 'student', 'teacher', 'college', 'university', 'class', 'study', 'btec', 'grade', 'exam',
  'computer', 'internet', 'network', 'security', 'cyber', 'hacker', 'coding', 'python', 'server', 'office',
  'google', 'facebook', 'instagram', 'youtube', 'tiktok', 'snapchat', 'whatsapp', 'twitter', 'gaming', 'gamer',
  'minecraft', 'fortnite', 'roblox', 'fifa', 'pubg', 'valorant', 'pokemon', 'naruto', 'anime', 'music',
  'hello', 'hello123', 'hi1234', 'abc123', 'abcd1234', 'abcdef', 'abcdefg', 'a1b2c3', 'abcde', 'xyz123',
  '0000', '1111', '2020', '2021', '2022', '2023', '2024', '2025', '2026', '2000', '2005', '2008', '2010',
  'summer', 'winter', 'spring', 'autumn', 'friday', 'monday', 'sunday', 'january', 'march', 'april',
  'coffee', 'chocolate', 'pizza', 'apple', 'orange', 'banana', 'cookie', 'candy', 'honey', 'sugar',
  'freedom', 'jordan123', 'amman123', 'ahmad123', 'sara123', 'school123', 'student123', 'admin1234',
  'changeme', 'trustno1', 'whatever', 'nothing', 'please', 'monkey123', 'dragon123', 'master123',
  'qwerty1', '12345a', '1234qwer', 'asdf1234', 'pass', 'passwd', 'mypc', 'laptop', 'phone', 'mobile',
  'كلمةالسر', 'المرور', 'الاردن', 'الأردن', 'عمان', 'اربد', 'الزرقاء', 'العقبة', 'البتراء', 'مدرسة',
  'طالب', 'معلم', 'محمد', 'احمد', 'أحمد', 'عمر', 'سارة', 'نور', 'خالد', 'يوسف', 'حمزة', 'لين', 'دانا',
  'كرةالقدم', 'النجاح', 'مرحبا', 'اهلا', 'أهلا', 'حاسوب', 'انترنت', 'مختبر', 'تشفير', 'حماية',
];

const COMMON_SET = new Set(COMMON_PASSWORDS.map((w) => w.toLowerCase()));

const DICTIONARY_WORDS: readonly string[] = [
  'ahmad', 'ahmed', 'mohammad', 'muhammad', 'mohamed', 'mahmoud', 'omar', 'khaled', 'yousef', 'ibrahim', 'sara', 'fatima', 'layan', 'noor',
  'أحمد', 'احمد', 'محمد', 'محمود', 'خالد', 'يوسف', 'سارة', 'فاطمة',
  'password', 'pass', 'admin', 'login', 'welcome', 'secret', 'jordan', 'amman', 'school', 'student',
  'teacher', 'love', 'football', 'dragon', 'monkey', 'master', 'shadow', 'sunshine', 'flower', 'summer',
  'winter', 'coffee', 'apple', 'orange', 'hello', 'world', 'computer', 'network', 'cyber', 'hacker',
  'gamer', 'music', 'family', 'friend', 'happy', 'dream', 'light', 'night', 'water', 'earth', 'king',
  'queen', 'prince', 'princess', 'star', 'moon', 'fire', 'gold', 'silver', 'blue', 'green', 'black',
  'white', 'super', 'power', 'magic', 'speed', 'storm', 'tiger', 'eagle', 'wolf', 'lion', 'falcon',
  'الأردن', 'الاردن', 'عمان', 'مدرسة', 'طالب', 'معلم', 'كلمة', 'مرور', 'حماية', 'أمان', 'امان',
  'نجاح', 'حاسوب', 'شبكة', 'مرحبا', 'صديق', 'عائلة', 'قمر', 'شمس', 'بحر', 'جبل', 'سماء',
];

const KEYBOARD_SEQS = [
  'abcdefghijklmnopqrstuvwxyz',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '01234567890',
  'ابتثجحخدذرزسشصضطظعغفقكلمنهوي',
];

function deLeet(s: string): string {
  return s
    .toLowerCase()
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/!/g, 'i')
    .replace(/0/g, 'o')
    .replace(/\$/g, 's')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b');
}

function hasSequentialRun(s: string): boolean {
  const lower = s.toLowerCase();
  for (let i = 0; i <= lower.length - 4; i++) {
    const chunk = lower.slice(i, i + 4);
    const rev = chunk.split('').reverse().join('');
    for (const seq of KEYBOARD_SEQS) {
      if (seq.includes(chunk) || seq.includes(rev)) return true;
    }
  }
  return false;
}

function hasRepeats(s: string): boolean {
  if (/(.)\1{2,}/.test(s)) return true;
  if (/(.{2,})\1+/.test(s)) return true;
  return false;
}

function formatDurationArabic(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0.001) return 'أقل من جزء من الثانية';
  if (seconds < 1) return 'أقل من ثانية واحدة';
  if (seconds < 60) {
    const n = Math.round(seconds);
    return n === 1 ? 'ثانية واحدة' : n === 2 ? 'ثانيتان' : n <= 10 ? `${n} ثوان` : `${n} ثانية`;
  }
  const minutes = seconds / 60;
  if (minutes < 60) {
    const n = Math.round(minutes);
    return n === 1 ? 'دقيقة واحدة' : n === 2 ? 'دقيقتان' : n <= 10 ? `${n} دقائق` : `${n} دقيقة`;
  }
  const hours = minutes / 60;
  if (hours < 24) {
    const n = Math.round(hours);
    return n === 1 ? 'ساعة واحدة' : n === 2 ? 'ساعتان' : n <= 10 ? `${n} ساعات` : `${n} ساعة`;
  }
  const days = hours / 24;
  if (days < 30) {
    const n = Math.round(days);
    return n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يوما`;
  }
  const months = days / 30;
  if (months < 12) {
    const n = Math.round(months);
    return n === 1 ? 'شهر واحد' : n === 2 ? 'شهران' : n <= 10 ? `${n} أشهر` : `${n} شهرا`;
  }
  const years = days / 365.25;
  if (years < 1000) {
    const n = Math.round(years);
    return n === 1 ? 'سنة واحدة' : n === 2 ? 'سنتان' : n <= 10 ? `${n} سنوات` : `${n} سنة`;
  }
  if (years < 1e6) return `نحو ${Math.round(years / 1000)} ألف سنة`;
  if (years < 1e9) return `نحو ${Math.round(years / 1e6)} مليون سنة`;
  if (years < 1e12) return `نحو ${Math.round(years / 1e9)} مليار سنة`;
  return 'أكثر من تريليون سنة';
}

/**
 * Analyse password strength with penalties for common passwords, dictionary words,
 * sequences, repeats, years, and leetspeak substitutions.
 */
export function passwordReport(pw: string): PasswordReport {
  if (!pw) {
    return {
      bits: 0,
      level: 0,
      issues: ['لم تدخل كلمة مرور بعد'],
      tips: ['ابدأ بعبارة مرور من 4 كلمات غير مترابطة، أو 14 حرفا على الأقل'],
      crack: { online: 'فوري', offline: 'فوري' },
    };
  }

  const chars = Array.from(pw);
  const len = chars.length;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasDigit = /[0-9\u0660-\u0669]/.test(pw);
  const hasArabic = /[\u0621-\u064A]/.test(pw);
  const hasSymbol = /[^a-zA-Z0-9\u0621-\u064A\u0660-\u0669\s]/.test(pw);
  const hasSpace = /\s/.test(pw);

  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasDigit) pool += 10;
  if (hasArabic) pool += 28;
  if (hasSymbol) pool += 32;
  if (hasSpace) pool += 1;
  if (pool === 0) pool = 10;

  let bits = len * Math.log2(pool);
  const issues: string[] = [];
  const tips: string[] = [];

  const lower = pw.toLowerCase();
  const normalized = deLeet(pw);
  const stripped = lower.replace(/[^a-z\u0621-\u064A]/g, '');
  const strippedLeet = normalized.replace(/[^a-z\u0621-\u064A]/g, '');

  const isExactCommon = COMMON_SET.has(lower) || COMMON_SET.has(normalized);
  const isLeetVariant = !COMMON_SET.has(lower) && COMMON_SET.has(normalized);

  if (isExactCommon) {
    issues.push('كلمة المرور موجودة في قوائم كلمات المرور الشائعة التي يجربها المهاجمون أولا');
    bits = Math.min(bits, 8);
  }
  if (isLeetVariant) {
    issues.push('استبدال الحروف بأرقام ورموز مثل @ و0 و3 لا يخدع أدوات التخمين الحديثة');
    bits = Math.min(bits, 14);
  }

  if (!isExactCommon) {
    const matchedDict = DICTIONARY_WORDS.find(
      (w) => w.length >= 4 && (lower.includes(w) || normalized.includes(w) || stripped === w || strippedLeet === w),
    );
    if (matchedDict) {
      issues.push('تحتوي على كلمة قاموسية أو اسم شائع يسهل تخمينه');
      bits = Math.max(4, bits - matchedDict.length * 3.2);
      if (normalized.includes(matchedDict) && !lower.includes(matchedDict)) {
        issues.push('استبدال الحروف برموز مشابهة (Leetspeak) معروف لبرامج التخمين');
        bits = Math.max(4, bits - 6);
      }
      // A name or word plus a year or a couple of characters is among the first patterns tried.
      const rest = normalized.replace(matchedDict, '').length;
      if (rest <= 4) bits = Math.min(bits, 18);
    }
  }

  if (hasSequentialRun(pw)) {
    issues.push('تحتوي على تسلسل متوقع مثل 1234 أو abcd أو qwerty');
    bits = Math.max(4, bits - 16);
  }

  if (hasRepeats(pw)) {
    issues.push('تحتوي على أحرف أو مقاطع مكررة تقلل العشوائية');
    bits = Math.max(4, bits - 12);
  }

  if (/(19[5-9]\d|20[0-3]\d)/.test(pw)) {
    issues.push('تحتوي على رقم سنة مألوفة (مثل سنة ميلاد أو سنة حالية)');
    bits = Math.max(4, bits - 10);
  }

  // One word or name with a year or a few digits and at most one symbol on each side: a stock cracking rule.
  if (/^[a-z\u0621-\u064A]{2,14}[^a-z\u0621-\u064A\d]?\d{1,4}[^a-z\u0621-\u064A\d]?$/i.test(pw)) {
    issues.push('كلمة واحدة تتبعها أرقام: نمط تجربه أدوات التخمين قبل غيره');
    bits = Math.min(bits, 26);
  }

  const uniqueRatio = new Set(chars).size / len;
  if (len >= 6 && uniqueRatio < 0.5) {
    issues.push('تنوع الأحرف الفريدة منخفض جدا مقارنة بطول الكلمة');
    bits = Math.max(4, bits * 0.65);
  }

  if (len < 8) {
    issues.push('الطول قصير جدا (أقل من 8 أحرف)');
    tips.push('ارفع الطول إلى 12 حرفا على الأقل، والأفضل 16 حرفا أو عبارة من 4 كلمات');
  } else if (len < 12) {
    issues.push('الطول متوسط، وزيادة الطول ترفع الأمان أكثر من إضافة رمز واحد');
    tips.push('أضف بضعة أحرف أخرى أو استخدم عبارة مرور من 4 كلمات عشوائية');
  }

  const activeSets = [hasLower || hasArabic, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  if (activeSets < 2 && len < 16) {
    issues.push('تعتمد على نوع واحد فقط من الأحرف');
    tips.push('امزج بين الحروف والأرقام والرموز، أو اختر عبارة مرور طويلة من كلمات مستقلة');
  }

  if (issues.length === 0) {
    tips.push('ممتاز: لا تستخدم هذه الكلمة في أكثر من حساب، وفعّل التحقق بخطوتين');
  } else if (tips.length === 0) {
    tips.push('استبدل الأنماط المتوقعة بعبارة من 4 كلمات عشوائية لا علاقة بينها');
  }

  const finalBits = Math.max(0, Math.round(bits * 10) / 10);
  const level: 0 | 1 | 2 | 3 | 4 =
    finalBits < 24 ? 0 : finalBits < 40 ? 1 : finalBits < 60 ? 2 : finalBits < 80 ? 3 : 4;

  // Average guesses = 2^(bits - 1)
  const avgGuesses = Math.pow(2, Math.max(0, finalBits - 1));
  const onlineSeconds = avgGuesses / CRACK_RATE_ASSUMPTIONS.onlinePerSec;
  const offlineSeconds = avgGuesses / CRACK_RATE_ASSUMPTIONS.offlinePerSec;

  return {
    bits: finalBits,
    level,
    issues,
    tips,
    crack: {
      online: formatDurationArabic(onlineSeconds),
      offline: formatDurationArabic(offlineSeconds),
    },
  };
}

/** 120+ memorable Arabic words for passphrase generation (no tanween). */
export const PASSPHRASE_WORDS_AR: readonly string[] = [
  'غيمة', 'دفتر', 'نخلة', 'جسر', 'بوصلة', 'مئذنة', 'سفينة', 'قنديل', 'زيتون', 'مكتبة',
  'مطرقة', 'سحابة', 'شراع', 'قلعة', 'مصباح', 'نافذة', 'حديقة', 'موجة', 'نجمة', 'خيمة',
  'قلم', 'مفتاح', 'ساعة', 'خريطة', 'طائرة', 'قطار', 'مرفأ', 'وادي', 'صخرة', 'نبع',
  'شلال', 'غابة', 'حقل', 'سنبلة', 'بستان', 'رمان', 'تينة', 'لوز', 'زعتر', 'نعناع',
  'هيل', 'قهوة', 'فنجان', 'إبريق', 'طبق', 'سلة', 'حقيبة', 'معطف', 'وشاح', 'قبعة',
  'مرآة', 'لوحة', 'فرشاة', 'وتر', 'ناي', 'طبلة', 'مسرح', 'ستارة', 'قاعة', 'منصة',
  'مختبر', 'عدسة', 'منظار', 'مجهر', 'كوكب', 'مذنب', 'مدار', 'مجرة', 'شفق', 'فجر',
  'غروب', 'ندى', 'برد', 'ثلج', 'رعد', 'برق', 'نسيم', 'عاصفة', 'مظلة', 'شرفة',
  'درج', 'قنطرة', 'عمود', 'قبة', 'بوابة', 'ساحة', 'زقاق', 'رصيف', 'ميناء', 'منارة',
  'صقر', 'غزال', 'هدهد', 'نورس', 'دلفين', 'سلحفاة', 'نحلة', 'فراشة', 'حمامة', 'يمامة',
  'بذرة', 'جذر', 'غصن', 'ورقة', 'زهرة', 'ياسمين', 'ريحان', 'سوسن', 'خزامى', 'أرز',
  'سنديان', 'صفصاف', 'صنوبر', 'مرجان', 'لؤلؤ', 'ياقوت', 'زمرد', 'فيروز', 'عنبر', 'فضة',
];

/** 120+ clear English words for passphrase generation. */
export const PASSPHRASE_WORDS_EN: readonly string[] = [
  'cedar', 'lantern', 'compass', 'harbor', 'pebble', 'meadow', 'falcon', 'canyon', 'ribbon', 'quartz',
  'acorn', 'anchor', 'apricot', 'aurora', 'bamboo', 'basket', 'beacon', 'breeze', 'bridge', 'cactus',
  'candle', 'canvas', 'castle', 'cavern', 'cherry', 'clover', 'cobalt', 'copper', 'coral', 'crater',
  'cypress', 'desert', 'dolphin', 'ember', 'emerald', 'fable', 'feather', 'fennel', 'fern', 'fjord',
  'flute', 'forest', 'fossil', 'garden', 'garnet', 'geyser', 'glacier', 'granite', 'grove', 'hazel',
  'horizon', 'indigo', 'island', 'ivory', 'jasmine', 'juniper', 'kayak', 'kettle', 'lagoon', 'laurel',
  'lemon', 'linden', 'lotus', 'magnet', 'maple', 'marble', 'marsh', 'meteor', 'mint', 'mirage',
  'mosaic', 'nectar', 'nebula', 'nutmeg', 'oasis', 'obsidian', 'olive', 'opal', 'orbit', 'orchard',
  'osprey', 'otter', 'paddle', 'palace', 'papyrus', 'parcel', 'peacock', 'pepper', 'petrel', 'pillar',
  'pine', 'planet', 'plover', 'pomegranate', 'poplar', 'prism', 'pumice', 'quill', 'radish', 'reef',
  'river', 'robin', 'saffron', 'sailing', 'sandal', 'sapphire', 'sequoia', 'shell', 'silver', 'sparrow',
  'spruce', 'starlight', 'summit', 'sundial', 'thistle', 'timber', 'topaz', 'tulip', 'valley', 'velvet',
];

export const PASSPHRASE_WORDS_ALL: readonly string[] = [...PASSPHRASE_WORDS_AR, ...PASSPHRASE_WORDS_EN];

/** Build a passphrase of n words using the provided random generator in [0, 1). */
export function passphrase(
  words: readonly string[],
  n: number,
  random: () => number,
  separator = '-',
): string {
  if (!words.length || n <= 0) return '';
  const count = Math.max(1, Math.floor(n));
  const picked: string[] = [];
  for (let i = 0; i < count; i++) {
    const r = random();
    const clamped = Number.isFinite(r) ? Math.min(0.999999999, Math.max(0, r)) : 0;
    const idx = Math.floor(clamped * words.length);
    picked.push(words[idx]);
  }
  return picked.join(separator);
}

// ============================================================
// Alphabets & Normalization (Arabic + Latin)
// ============================================================

export const LATIN_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const ARABIC_ALPHA = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';

export const ARABIC_NORMALIZATION_NOTE =
  'في التشفير العربي تُوحّد أشكال الألف (أ إ آ → ا)، وتُعامل التاء المربوطة (ة) مثل الهاء (ه)، والألف المقصورة (ى) و(ئ) مثل الياء (ي)، و(ؤ) مثل الواو (و)، بينما تبقى المسافات والأرقام وعلامات الترقيم والتشكيل كما هي دون تغيير.';

const ARABIC_NORM_MAP: Record<string, string> = {
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ٱ': 'ا',
  'ة': 'ه',
  'ى': 'ي',
  'ئ': 'ي',
  'ؤ': 'و',
};

export function normalizeArabicChar(ch: string): string {
  return ARABIC_NORM_MAP[ch] ?? ch;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** Caesar cipher for both Latin (26) and Arabic (28) letters; other characters stay unchanged. */
export function caesar(text: string, shift: number): string {
  const s = Math.trunc(shift);
  let out = '';
  for (const ch of text) {
    const upper = ch.toUpperCase();
    const li = LATIN_ALPHA.indexOf(upper);
    if (li !== -1) {
      const shifted = LATIN_ALPHA[mod(li + s, 26)];
      out += ch === upper ? shifted : shifted.toLowerCase();
      continue;
    }
    const normAr = normalizeArabicChar(ch);
    const ai = ARABIC_ALPHA.indexOf(normAr);
    if (ai !== -1) {
      out += ARABIC_ALPHA[mod(ai + s, 28)];
      continue;
    }
    out += ch;
  }
  return out;
}

/** Vigenère cipher supporting both Latin and Arabic letters and keys. */
export function vigenere(text: string, key: string, decrypt = false): string {
  const keyShifts: number[] = [];
  for (const kch of key) {
    const u = kch.toUpperCase();
    const li = LATIN_ALPHA.indexOf(u);
    if (li !== -1) {
      keyShifts.push(li);
      continue;
    }
    const ai = ARABIC_ALPHA.indexOf(normalizeArabicChar(kch));
    if (ai !== -1) {
      keyShifts.push(ai);
    }
  }
  if (keyShifts.length === 0) return text;

  const dir = decrypt ? -1 : 1;
  let ki = 0;
  let out = '';
  for (const ch of text) {
    const upper = ch.toUpperCase();
    const li = LATIN_ALPHA.indexOf(upper);
    if (li !== -1) {
      const shift = keyShifts[ki % keyShifts.length] * dir;
      ki += 1;
      const shifted = LATIN_ALPHA[mod(li + shift, 26)];
      out += ch === upper ? shifted : shifted.toLowerCase();
      continue;
    }
    const normAr = normalizeArabicChar(ch);
    const ai = ARABIC_ALPHA.indexOf(normAr);
    if (ai !== -1) {
      const shift = keyShifts[ki % keyShifts.length] * dir;
      ki += 1;
      out += ARABIC_ALPHA[mod(ai + shift, 28)];
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Monoalphabetic substitution cipher for Latin and Arabic letters.
 * Accepts either a character map object or a replacement alphabet string (26 Latin or 28 Arabic letters).
 */
export function substitution(
  text: string,
  mapping: Record<string, string> | string,
  decrypt = false,
): string {
  const forward = new Map<string, string>();
  const backward = new Map<string, string>();

  if (typeof mapping === 'string') {
    const chars = Array.from(mapping);
    if (chars.length === 26 && LATIN_ALPHA.includes(chars[0].toUpperCase())) {
      for (let i = 0; i < 26; i++) {
        const plain = LATIN_ALPHA[i];
        const sub = chars[i].toUpperCase();
        forward.set(plain, sub);
        backward.set(sub, plain);
      }
    } else if (chars.length === 28) {
      for (let i = 0; i < 28; i++) {
        const plain = ARABIC_ALPHA[i];
        const sub = normalizeArabicChar(chars[i]);
        forward.set(plain, sub);
        backward.set(sub, plain);
      }
    }
  } else {
    for (const [k, v] of Object.entries(mapping)) {
      if (!k || !v) continue;
      const nk = LATIN_ALPHA.includes(k.toUpperCase()) ? k.toUpperCase() : normalizeArabicChar(k);
      const nv = LATIN_ALPHA.includes(v.toUpperCase()) ? v.toUpperCase() : normalizeArabicChar(v);
      forward.set(nk, nv);
      backward.set(nv, nk);
    }
  }

  const table = decrypt ? backward : forward;
  let out = '';
  for (const ch of text) {
    const upper = ch.toUpperCase();
    if (LATIN_ALPHA.includes(upper)) {
      const rep = table.get(upper);
      if (!rep) {
        out += ch;
      } else {
        out += ch === upper ? rep.toUpperCase() : rep.toLowerCase();
      }
      continue;
    }
    const normAr = normalizeArabicChar(ch);
    if (ARABIC_ALPHA.includes(normAr)) {
      out += table.get(normAr) ?? ch;
      continue;
    }
    out += ch;
  }
  return out;
}

export interface LetterFreqEntry {
  letter: string;
  count: number;
  pct: number;
  script: 'ar' | 'en';
}

/** Letter frequency analysis for Arabic (normalized) and Latin letters. */
export function letterFrequency(text: string): LetterFreqEntry[] {
  const counts = new Map<string, { count: number; script: 'ar' | 'en' }>();
  let total = 0;

  for (const ch of text) {
    const upper = ch.toUpperCase();
    if (LATIN_ALPHA.includes(upper)) {
      total += 1;
      const prev = counts.get(upper);
      counts.set(upper, { count: (prev?.count ?? 0) + 1, script: 'en' });
      continue;
    }
    const normAr = normalizeArabicChar(ch);
    if (ARABIC_ALPHA.includes(normAr)) {
      total += 1;
      const prev = counts.get(normAr);
      counts.set(normAr, { count: (prev?.count ?? 0) + 1, script: 'ar' });
    }
  }

  if (total === 0) return [];
  return Array.from(counts.entries())
    .map(([letter, info]) => ({
      letter,
      count: info.count,
      pct: Math.round((info.count / total) * 1000) / 10,
      script: info.script,
    }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter));
}

/** Standard reference frequencies (%) for English and Arabic letters. */
export const EN_REF_FREQ: Record<string, number> = {
  E: 12.7, T: 9.1, A: 8.2, O: 7.5, I: 7.0, N: 6.7, S: 6.3, H: 6.1, R: 6.0,
  D: 4.3, L: 4.0, C: 2.8, U: 2.8, M: 2.4, W: 2.4, F: 2.2, G: 2.0, Y: 2.0,
  P: 1.9, B: 1.5, V: 1.0, K: 0.8, J: 0.15, X: 0.15, Q: 0.1, Z: 0.07,
};

export const AR_REF_FREQ: Record<string, number> = {
  'ا': 15.8, 'ل': 11.4, 'م': 6.6, 'ن': 6.5, 'ي': 6.4, 'و': 5.8, 'ه': 5.4, 'ر': 4.8,
  'ت': 4.5, 'ب': 4.3, 'ع': 3.7, 'د': 3.1, 'ف': 2.8, 'ق': 2.6, 'س': 2.5, 'ك': 2.3,
  'ح': 1.9, 'ج': 1.5, 'ش': 1.3, 'ص': 1.1, 'خ': 1.0, 'ط': 0.9, 'ذ': 0.9, 'ث': 0.8,
  'ض': 0.8, 'ز': 0.7, 'غ': 0.5, 'ظ': 0.3,
};

export interface CaesarBreakResult {
  shift: number;
  plaintext: string;
  script: 'ar' | 'en';
  score: number;
  candidates: { shift: number; plaintext: string; score: number }[];
}

/** Find the most likely Caesar encryption shift using letter frequency scoring. */
export function breakCaesar(text: string): CaesarBreakResult {
  let arCount = 0;
  let enCount = 0;
  for (const ch of text) {
    if (LATIN_ALPHA.includes(ch.toUpperCase())) enCount += 1;
    else if (ARABIC_ALPHA.includes(normalizeArabicChar(ch))) arCount += 1;
  }
  const script: 'ar' | 'en' = arCount >= enCount && arCount > 0 ? 'ar' : 'en';
  const alphaSize = script === 'ar' ? 28 : 26;
  const ref = script === 'ar' ? AR_REF_FREQ : EN_REF_FREQ;

  const candidates: { shift: number; plaintext: string; score: number }[] = [];
  for (let shift = 0; shift < alphaSize; shift++) {
    const plaintext = caesar(text, -shift);
    let score = 0;
    let letters = 0;
    for (const ch of plaintext) {
      const key = script === 'ar' ? normalizeArabicChar(ch) : ch.toUpperCase();
      if (key in ref) {
        score += ref[key];
        letters += 1;
      }
    }
    const avgScore = letters > 0 ? Math.round((score / letters) * 100) / 100 : 0;
    candidates.push({ shift, plaintext, score: avgScore });
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0] ?? { shift: 0, plaintext: text, score: 0 };
  return {
    shift: best.shift,
    plaintext: best.plaintext,
    script,
    score: best.score,
    candidates: candidates.slice(0, 5),
  };
}

// ============================================================
// Hashing helpers & XOR
// ============================================================

/** Count differing bits (Hamming distance) between two hex strings. */
export function hammingBits(hexA: string, hexB: string): number {
  const a = hexA.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  const b = hexB.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  const len = Math.min(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < len; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x > 0) {
      diff += x & 1;
      x >>= 1;
    }
  }
  diff += Math.abs(a.length - b.length) * 4;
  return diff;
}

/** Return per-bit difference flags (0 or 1) for visualising avalanche effect. */
export function hexBitDiff(hexA: string, hexB: string): { bitsA: number[]; bitsB: number[]; diff: number[] } {
  const a = hexA.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  const b = hexB.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  const len = Math.min(a.length, b.length);
  const bitsA: number[] = [];
  const bitsB: number[] = [];
  const diff: number[] = [];
  for (let i = 0; i < len; i++) {
    const va = parseInt(a[i], 16);
    const vb = parseInt(b[i], 16);
    for (let bit = 3; bit >= 0; bit--) {
      const ba = (va >> bit) & 1;
      const bb = (vb >> bit) & 1;
      bitsA.push(ba);
      bitsB.push(bb);
      diff.push(ba ^ bb);
    }
  }
  return { bitsA, bitsB, diff };
}

/** Symmetric XOR cipher: applying twice with the same key restores the original text. */
export function xorCipher(text: string, key: string): string {
  if (!key) return text;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    out += String.fromCharCode(code);
  }
  return out;
}

export function stringToHex(text: string): string {
  return Array.from(text)
    .map((ch) => ch.charCodeAt(0).toString(16).padStart(2, '0'))
    .join(' ');
}

// ============================================================
// Educational Small-Prime RSA with BigInt
// ============================================================

export function isPrimeBig(n: bigint): boolean {
  if (n < 2n) return false;
  if (n === 2n || n === 3n) return true;
  if (n % 2n === 0n || n % 3n === 0n) return false;
  for (let i = 5n; i * i <= n; i += 6n) {
    if (n % i === 0n || n % (i + 2n) === 0n) return false;
  }
  return true;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function modInverseBig(e: bigint, phi: bigint): bigint {
  let t = 0n;
  let newT = 1n;
  let r = phi;
  let newR = ((e % phi) + phi) % phi;
  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1n) throw new Error('العدد e لا يملك معكوسا ضربيا بالنسبة إلى φ(n)');
  return t < 0n ? t + phi : t;
}

function modPowBig(base: bigint, exp: bigint, modulus: bigint): bigint {
  if (modulus <= 0n) throw new Error('المقياس n يجب أن يكون موجبا');
  if (modulus === 1n) return 0n;
  let result = 1n;
  let b = ((base % modulus) + modulus) % modulus;
  let e = exp;
  while (e > 0n) {
    if ((e & 1n) === 1n) result = (result * b) % modulus;
    e >>= 1n;
    b = (b * b) % modulus;
  }
  return result;
}

export interface RsaKeyPair {
  p: bigint;
  q: bigint;
  n: bigint;
  phi: bigint;
  e: bigint;
  d: bigint;
}

export function validateRsaPrimes(pInput: number | bigint, qInput: number | bigint): string | null {
  const p = BigInt(pInput);
  const q = BigInt(qInput);
  if (p < 3n || q < 3n) return 'اختر عددين أوليين أكبر من أو يساوي 3';
  if (!isPrimeBig(p)) return `العدد ${p.toString()} ليس عددا أوليا`;
  if (!isPrimeBig(q)) return `العدد ${q.toString()} ليس عددا أوليا`;
  if (p === q) return 'يجب أن يكون العددان الأوليان p و q مختلفين';
  if (p * q < 15n) return 'حاصل الضرب n = p × q صغير جدا للتجربة';
  if (p > 100000n || q > 100000n) return 'اختر أعدادا أولية أصغر من 100000 للعرض التعليمي';
  return null;
}

/** Generate an educational RSA key pair from two distinct small primes using BigInt. */
export function rsaKeys(pInput: number | bigint, qInput: number | bigint): RsaKeyPair {
  const err = validateRsaPrimes(pInput, qInput);
  if (err) throw new Error(err);
  const p = BigInt(pInput);
  const q = BigInt(qInput);
  const n = p * q;
  const phi = (p - 1n) * (q - 1n);

  const preferred = [65537n, 257n, 17n, 7n, 5n, 3n];
  let e = 0n;
  for (const cand of preferred) {
    if (cand < phi && gcdBig(cand, phi) === 1n) {
      e = cand;
      break;
    }
  }
  if (e === 0n) {
    for (let cand = 3n; cand < phi; cand += 2n) {
      if (gcdBig(cand, phi) === 1n) {
        e = cand;
        break;
      }
    }
  }
  if (e === 0n) throw new Error('تعذر إيجاد أس عام مناسب لهذين العددين');
  const d = modInverseBig(e, phi);
  return { p, q, n, phi, e, d };
}

/** Encrypt message integer m (0 <= m < n) with public key (e, n). */
export function rsaEncrypt(mInput: number | bigint, eInput: number | bigint, nInput: number | bigint): bigint {
  const m = BigInt(mInput);
  const e = BigInt(eInput);
  const n = BigInt(nInput);
  if (m < 0n || m >= n) {
    throw new Error(`الرسالة الرقمية يجب أن تكون بين 0 و ${(n - 1n).toString()}`);
  }
  return modPowBig(m, e, n);
}

/** Decrypt ciphertext integer c (0 <= c < n) with private key (d, n). */
export function rsaDecrypt(cInput: number | bigint, dInput: number | bigint, nInput: number | bigint): bigint {
  const c = BigInt(cInput);
  const d = BigInt(dInput);
  const n = BigInt(nInput);
  if (c < 0n || c >= n) {
    throw new Error(`القيمة المشفرة يجب أن تكون بين 0 و ${(n - 1n).toString()}`);
  }
  return modPowBig(c, d, n);
}

// ============================================================
// 10 Decoding Challenges for Ciphers Tab
// ============================================================

export interface CipherChallenge {
  id: string;
  title: string;
  kind: 'caesar-ar' | 'caesar-en' | 'freq-en' | 'vigenere-en' | 'vigenere-ar' | 'substitution' | 'rsa';
  ciphertext: string;
  clue: string;
  hint: string;
  answer: string;
  acceptedAnswers?: string[];
  dir: 'rtl' | 'ltr';
}

export const CIPHER_CHALLENGES: readonly CipherChallenge[] = [
  {
    id: 'c1',
    title: 'تحدي 1: قيصر عربي (إزاحة معروفة)',
    kind: 'caesar-ar',
    ciphertext: caesar('الامان يبدا بكلمة قوية', 3),
    clue: 'شُفّر النص بشيفرة قيصر بإزاحة +3 إلى الأمام.',
    hint: 'أرجِع كل حرف 3 خطوات إلى الخلف في الأبجدية العربية (إزاحة -3).',
    answer: 'الامان يبدا بكلمة قوية',
    acceptedAnswers: ['الامان يبدا بكلمة قوية', 'الأمان يبدأ بكلمة قوية', 'الامان يبدا بكلمه قويه'],
    dir: 'rtl',
  },
  {
    id: 'c2',
    title: 'تحدي 2: قيصر إنجليزي (إزاحة +5)',
    kind: 'caesar-en',
    ciphertext: caesar('SECURE NETWORK', 5),
    clue: 'شُفّر النص الإنجليزي بشيفرة قيصر بإزاحة +5.',
    hint: 'أرجِع كل حرف 5 خطوات للخلف: X تصبح S و J تصبح E.',
    answer: 'SECURE NETWORK',
    dir: 'ltr',
  },
  {
    id: 'c3',
    title: 'تحدي 3: قيصر عربي (اكتشف الإزاحة)',
    kind: 'caesar-ar',
    ciphertext: caesar('حماية البيانات مسؤولية الجميع في المختبر', 7),
    clue: 'شُفّرت الجملة بشيفرة قيصر بإزاحة مجهولة. استخدم أداة تحليل التكرار أو جرّب الإزاحات.',
    hint: 'أكثر حرف تكرارا في النص المشفر يقابل حرف الألف (ا). الإزاحة هي +7.',
    answer: 'حماية البيانات مسؤولية الجميع في المختبر',
    acceptedAnswers: ['حماية البيانات مسؤولية الجميع في المختبر', 'حمايه البيانات مسؤوليه الجميع في المختبر'],
    dir: 'rtl',
  },
  {
    id: 'c4',
    title: 'تحدي 4: كسر قيصر بتحليل التكرار',
    kind: 'freq-en',
    ciphertext: caesar('THE SYSTEM UPDATES PROTECT EVERY COMPUTER IN THE LAB', 11),
    clue: 'إزاحة مجهولة لنص إنجليزي طويل نسبيا. راقب الحرف الأكثر تكرارا ليقابله الحرف E.',
    hint: 'الإزاحة المستخدمة للتشفير هي +11. جرّب كسر قيصر التلقائي.',
    answer: 'THE SYSTEM UPDATES PROTECT EVERY COMPUTER IN THE LAB',
    dir: 'ltr',
  },
  {
    id: 'c5',
    title: 'تحدي 5: شيفرة فيجنير (مفتاح إنجليزي)',
    kind: 'vigenere-en',
    ciphertext: vigenere('BACKUP DAILY', 'KEY'),
    clue: 'شُفّرت الرسالة بشيفرة فيجنير (Vigenère) باستخدام المفتاح KEY.',
    hint: 'أدخل النص المشفر في أداة فيجنير واختر وضع فك التشفير بالمفتاح KEY.',
    answer: 'BACKUP DAILY',
    dir: 'ltr',
  },
  {
    id: 'c6',
    title: 'تحدي 6: شيفرة فيجنير (مفتاح عربي)',
    kind: 'vigenere-ar',
    ciphertext: vigenere('تحديث النظام ضروري', 'امن'),
    clue: 'شُفّرت الرسالة العربية بشيفرة فيجنير بالمفتاح «امن».',
    hint: 'استخدم أداة فيجنير بوضع فك التشفير واكتب المفتاح «امن» دون همزة أو بها.',
    answer: 'تحديث النظام ضروري',
    dir: 'rtl',
  },
  {
    id: 'c7',
    title: 'تحدي 7: قيصر إنجليزي (ROT13)',
    kind: 'caesar-en',
    ciphertext: caesar('VERIFY EVERY LINK', 13),
    clue: 'شُفّر النص بأشهر إزاحة متماثلة في قيصر (تطبيقها مرتين يعيد النص الأصلي).',
    hint: 'الإزاحة المتماثلة في الأبجدية الإنجليزية ذات 26 حرفا هي 13 (ROT13).',
    answer: 'VERIFY EVERY LINK',
    dir: 'ltr',
  },
  {
    id: 'c8',
    title: 'تحدي 8: استبدال معكوس (Atbash)',
    kind: 'substitution',
    ciphertext: substitution('FIREWALL', 'ZYXWVUTSRQPONMLKJIHGFEDCBA'),
    clue: 'شيفرة الاستبدال المعكوس: A↔Z، B↔Y، C↔X وهكذا.',
    hint: 'كل حرف يُستبدل بنظيره من نهاية الأبجدية: U تصبح F و R تصبح I.',
    answer: 'FIREWALL',
    dir: 'ltr',
  },
  {
    id: 'c9',
    title: 'تحدي 9: فك تشفير رقم بـ RSA',
    kind: 'rsa',
    ciphertext: String(rsaEncrypt(9n, rsaKeys(11n, 13n).e, rsaKeys(11n, 13n).n)),
    clue: 'المفتاح العام (e = 7, n = 143) والعددان الأوليان p = 11 و q = 13. ما الرقم الأصلي m؟',
    hint: 'أدخل p = 11 و q = 13 في مختبر RSA لتحصل على d = 103، ثم فك تشفير القيمة المشفرة.',
    answer: '9',
    dir: 'ltr',
  },
  {
    id: 'c10',
    title: 'تحدي 10: فك تشفير رقم بـ RSA (أكبر)',
    kind: 'rsa',
    ciphertext: String(rsaEncrypt(42n, rsaKeys(17n, 19n).e, rsaKeys(17n, 19n).n)),
    clue: 'المفتاح ناتج من p = 17 و q = 19 (n = 323). فك تشفير الرقم المشفر لمعرفة m.',
    hint: 'اضبط p = 17 و q = 19 في أداة RSA ثم أدخل القيمة المشفرة في حقل فك التشفير.',
    answer: '42',
    dir: 'ltr',
  },
];

export function checkCipherAnswer(challenge: CipherChallenge, raw: string): boolean {
  const clean = (s: string) =>
    Array.from(s.trim().replace(/\s+/g, ' '))
      .map((ch) => (LATIN_ALPHA.includes(ch.toUpperCase()) ? ch.toUpperCase() : normalizeArabicChar(ch)))
      .join('');
  const user = clean(raw);
  if (!user) return false;
  const targets = challenge.acceptedAnswers ?? [challenge.answer];
  return targets.some((t) => clean(t) === user);
}
