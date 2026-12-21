/**
 * التحويل بين التاريخ الميلادي والتاريخ الهجري وفق تقويم أم القرى
 * باستخدام واجهة Intl.DateTimeFormat القياسية في المتصفح وNode.js.
 */

export interface HijriDate {
  y: number;
  m: number;
  d: number;
}

export interface HijriMonthInfo {
  number: number;
  name: string;
  sacred: boolean;
  summary: string;
}

export interface HijriOccasion {
  id: string;
  name: string;
  hijriMonth: number;
  hijriDay: number;
  note: string;
  gregorian: Date | null;
}

export const HIJRI_MONTHS: readonly HijriMonthInfo[] = [
  { number: 1, name: 'محرّم', sacred: true, summary: 'أول أشهر السنة الهجرية ومن الأشهر الحرم.' },
  { number: 2, name: 'صفر', sacred: false, summary: 'الشهر الثاني من السنة الهجرية.' },
  { number: 3, name: 'ربيع الأول', sacred: false, summary: 'الشهر الثالث من السنة الهجرية.' },
  { number: 4, name: 'ربيع الآخر', sacred: false, summary: 'الشهر الرابع من السنة الهجرية.' },
  { number: 5, name: 'جمادى الأولى', sacred: false, summary: 'الشهر الخامس من السنة الهجرية.' },
  { number: 6, name: 'جمادى الآخرة', sacred: false, summary: 'الشهر السادس من السنة الهجرية.' },
  { number: 7, name: 'رجب', sacred: true, summary: 'الشهر السابع ومن الأشهر الحرم (الشهر الفرد).' },
  { number: 8, name: 'شعبان', sacred: false, summary: 'الشهر الثامن ويسبق شهر رمضان المبارك.' },
  { number: 9, name: 'رمضان', sacred: false, summary: 'الشهر التاسع، شهر الصيام المبارك.' },
  { number: 10, name: 'شوّال', sacred: false, summary: 'الشهر العاشر وفي أوله عيد الفطر السعيد.' },
  { number: 11, name: 'ذو القعدة', sacred: true, summary: 'الشهر الحادي عشر ومن الأشهر الحرم وأشهر الحج.' },
  { number: 12, name: 'ذو الحجة', sacred: true, summary: 'الشهر الثاني عشر، من الأشهر الحرم وفيه موسم الحج وعيد الأضحى.' },
];

export const GREGORIAN_MONTHS_AR: readonly string[] = [
  'كانون الثاني (يناير)',
  'شباط (فبراير)',
  'آذار (مارس)',
  'نيسان (أبريل)',
  'أيار (مايو)',
  'حزيران (يونيو)',
  'تموز (يوليو)',
  'آب (أغسطس)',
  'أيلول (سبتمبر)',
  'تشرين الأول (أكتوبر)',
  'تشرين الثاني (نوفمبر)',
  'كانون الأول (ديسمبر)',
];

export const WEEKDAYS_AR: readonly string[] = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

const DAY_MS = 86_400_000;
const ANCHOR_HIJRI_YEAR = 1446;
const ANCHOR_UTC_MS = Date.UTC(2024, 6, 7); // 1 محرم 1446 هـ ≈ 7 تموز 2024 م

const umalquraFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

/**
 * يحوّل تاريخاً ميلادياً (Date) إلى التاريخ الهجري { y, m, d } وفق تقويم أم القرى بتوقيت UTC.
 */
export function toHijri(date: Date): HijriDate {
  const parts = umalquraFormatter.formatToParts(date);
  let y = 0;
  let m = 0;
  let d = 0;
  for (const part of parts) {
    if (part.type === 'year') y = parseInt(part.value, 10);
    else if (part.type === 'month') m = parseInt(part.value, 10);
    else if (part.type === 'day') d = parseInt(part.value, 10);
  }
  return { y, m, d };
}

/**
 * يحوّل تاريخاً هجرياً (y, m, d) إلى Date ميلادي بتوقيت UTC (منتصف الليل)،
 * ويعيد null إذا كان التاريخ غير صالح (مثل اليوم 30 في شهر هجري من 29 يوماً).
 */
export function fromHijri(y: number, m: number, d: number): Date | null {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (y < 1 || y > 2500 || m < 1 || m > 12 || d < 1 || d > 30) return null;

  let days = Math.round((y - ANCHOR_HIJRI_YEAR) * 354.36667 + (m - 1) * 29.530588 + (d - 1));

  for (let i = 0; i < 40; i++) {
    const candidate = new Date(ANCHOR_UTC_MS + days * DAY_MS);
    if (Number.isNaN(candidate.getTime())) return null;
    const h = toHijri(candidate);
    if (h.y === y && h.m === m && h.d === d) return candidate;

    const step = Math.round((y - h.y) * 354.36667 + (m - h.m) * 29.530588 + (d - h.d));
    if (step === 0) break;
    days += step;
  }

  for (let offset = -5; offset <= 5; offset++) {
    const candidate = new Date(ANCHOR_UTC_MS + (days + offset) * DAY_MS);
    if (Number.isNaN(candidate.getTime())) continue;
    const h = toHijri(candidate);
    if (h.y === y && h.m === m && h.d === d) return candidate;
  }

  return null;
}

/** عدد أيام الشهر الهجري المحدد (29 أو 30 يوماً) وفق تقويم أم القرى. */
export function hijriMonthLength(y: number, m: number): number {
  return fromHijri(y, m, 30) !== null ? 30 : 29;
}

/** أبرز المناسبات الإسلامية في سنة هجرية مختارة مع ما يقابلها بالميلادي. */
export function getYearOccasions(hijriYear: number): HijriOccasion[] {
  const templates: ReadonlyArray<Omit<HijriOccasion, 'gregorian'>> = [
    { id: 'new-year', name: 'رأس السنة الهجرية', hijriMonth: 1, hijriDay: 1, note: 'بداية العام الهجري الجديد في الأول من محرّم.' },
    { id: 'ashura', name: 'يوم عاشوراء', hijriMonth: 1, hijriDay: 10, note: 'العاشر من شهر الله المحرّم.' },
    { id: 'mawlid', name: 'ذكرى المولد النبوي الشريف', hijriMonth: 3, hijriDay: 12, note: 'التاريخ المشهور لمولد النبي ﷺ في ربيع الأول.' },
    { id: 'isra', name: 'ذكرى الإسراء والمعراج', hijriMonth: 7, hijriDay: 27, note: 'التاريخ المشهور لذكرى الإسراء والمعراج في شهر رجب.' },
    { id: 'ramadan', name: 'بداية شهر رمضان المبارك', hijriMonth: 9, hijriDay: 1, note: 'بداية شهر الصيام (يُثبت شرعاً برؤية الهلال).' },
    { id: 'fitr', name: 'عيد الفطر السعيد', hijriMonth: 10, hijriDay: 1, note: 'أول أيام شهر شوّال بعد إتمام صيام رمضان.' },
    { id: 'arafah', name: 'يوم عرفة', hijriMonth: 12, hijriDay: 9, note: 'التاسع من ذي الحجة، أعظم أركان الحج.' },
    { id: 'adha', name: 'عيد الأضحى المبارك', hijriMonth: 12, hijriDay: 10, note: 'العاشر من ذي الحجة (يوم النحر).' },
  ];

  return templates.map((item) => ({
    ...item,
    gregorian: fromHijri(hijriYear, item.hijriMonth, item.hijriDay),
  }));
}

/** تنسيق تاريخ UTC ميلادي بالعربية مع اسم اليوم. */
export function formatGregorianArabicUTC(date: Date): string {
  const weekday = WEEKDAYS_AR[date.getUTCDay()];
  const day = date.getUTCDate();
  const month = GREGORIAN_MONTHS_AR[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${weekday}، ${day} ${month} ${year} م`;
}

/** تنسيق تاريخ هجري بالعربية. */
export function formatHijriArabic(h: HijriDate): string {
  const monthName = HIJRI_MONTHS[h.m - 1]?.name ?? String(h.m);
  return `${h.d} ${monthName} ${h.y} هـ`;
}
