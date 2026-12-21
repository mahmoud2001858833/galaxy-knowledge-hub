/**
 * حساب فلكي لمواقيت الصلاة في محافظات الأردن الاثنتي عشرة.
 * يعتمد على موقع الشمس الظاهري (الميل الشمسي ومعادلة الزمن):
 * - زاوية الفجر والعشاء: 18° تحت الأفق
 * - الشروق والغروب: 0.833° تحت الأفق (الانكسار الجوي ونصف قطر قرص الشمس)
 * - العصر: معامل الظل 1 (مذهب الجمهور والمعتمد في الأردن)
 * - التوقيت في الأردن: UTC+3 طوال العام
 */

export interface Governorate {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface PrayerTimesResult {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export type PrayerKey = keyof PrayerTimesResult;

export const JORDAN_TZ_HOURS = 3;

export const GOVERNORATES: Governorate[] = [
  { id: 'amman', name: 'عمّان', lat: 31.9539, lng: 35.9106 },
  { id: 'irbid', name: 'إربد', lat: 32.5568, lng: 35.8469 },
  { id: 'zarqa', name: 'الزرقاء', lat: 32.0728, lng: 36.088 },
  { id: 'balqa', name: 'البلقاء', lat: 32.0392, lng: 35.7272 },
  { id: 'madaba', name: 'مأدبا', lat: 31.716, lng: 35.7939 },
  { id: 'karak', name: 'الكرك', lat: 31.1853, lng: 35.7048 },
  { id: 'tafilah', name: 'الطفيلة', lat: 30.8337, lng: 35.6161 },
  { id: 'maan', name: 'معان', lat: 30.1927, lng: 35.7342 },
  { id: 'aqaba', name: 'العقبة', lat: 29.5321, lng: 35.0063 },
  { id: 'mafraq', name: 'المفرق', lat: 32.3429, lng: 36.208 },
  { id: 'jerash', name: 'جرش', lat: 32.2747, lng: 35.8961 },
  { id: 'ajloun', name: 'عجلون', lat: 32.3326, lng: 35.7518 },
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export const PRAYER_ORDER: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function sinDeg(d: number): number {
  return Math.sin(d * DEG);
}
function cosDeg(d: number): number {
  return Math.cos(d * DEG);
}
function tanDeg(d: number): number {
  return Math.tan(d * DEG);
}
function asinDeg(x: number): number {
  return Math.asin(Math.max(-1, Math.min(1, x))) * RAD;
}
function acosDeg(x: number): number {
  return Math.acos(Math.max(-1, Math.min(1, x))) * RAD;
}
function atan2Deg(y: number, x: number): number {
  return Math.atan2(y, x) * RAD;
}
function acotDeg(x: number): number {
  return Math.atan(1 / x) * RAD;
}

function fixAngle(a: number): number {
  const m = a % 360;
  return m < 0 ? m + 360 : m;
}

function fixHour(h: number): number {
  const m = h % 24;
  return m < 0 ? m + 24 : m;
}

/** اليوم اليولياني عند منتصف الليل العالمي (00:00 UT) لتاريخ ميلادي معين. */
function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

/** الميل الشمسي (درجة) ومعادلة الزمن (ساعات) عند يوم يولياني محدد (صيغة USNO القياسية). */
function sunPosition(jd: number): { decl: number; eqT: number } {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * sinDeg(g) + 0.02 * sinDeg(2 * g));
  const e = 23.439 - 0.00000036 * d;

  const ra = fixHour(atan2Deg(cosDeg(e) * sinDeg(l), cosDeg(l)) / 15);
  const decl = asinDeg(sinDeg(e) * sinDeg(l));

  let eqT = q / 15 - ra;
  while (eqT > 12) eqT -= 24;
  while (eqT < -12) eqT += 24;

  return { decl, eqT };
}

/** نصف قوس النهار أو الزاوية الساعية (بالساعات) عندما يكون ارتفاع الشمس alt درجة. */
function hourAngle(altDeg: number, lat: number, decl: number): number {
  const num = sinDeg(altDeg) - sinDeg(lat) * sinDeg(decl);
  const den = cosDeg(lat) * cosDeg(decl);
  if (Math.abs(den) < 1e-12) return 0;
  return acosDeg(num / den) / 15;
}

function solarNoon(jd: number, lng: number, tzHours: number): number {
  const { eqT } = sunPosition(jd);
  return fixHour(12 + tzHours - lng / 15 - eqT);
}

/**
 * يحسب مواقيت الصلاة الستة بالساعات العشرية المحلية (مثل 5.5 تعني 05:30).
 */
export function prayerTimes(date: Date, lat: number, lng: number, tzHours: number): PrayerTimesResult {
  const jd0 = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate());

  const jdAt = (localHour: number) => jd0 + (localHour - tzHours) / 24;

  // تقديرات ابتدائية للساعة المحلية ثم دورة تحسين واحدة لكل وقت
  let fajrH = 5;
  let sunriseH = 6;
  let dhuhrH = 12;
  let asrH = 15;
  let maghribH = 18;
  let ishaH = 19.5;

  for (let pass = 0; pass < 2; pass++) {
    const jdDhuhr = jdAt(dhuhrH);
    dhuhrH = solarNoon(jdDhuhr, lng, tzHours);

    const sunFajr = sunPosition(jdAt(fajrH));
    fajrH = fixHour(12 + tzHours - lng / 15 - sunFajr.eqT - hourAngle(-18, lat, sunFajr.decl));

    const sunSunrise = sunPosition(jdAt(sunriseH));
    sunriseH = fixHour(12 + tzHours - lng / 15 - sunSunrise.eqT - hourAngle(-0.833, lat, sunSunrise.decl));

    const sunAsr = sunPosition(jdAt(asrH));
    const asrAlt = acotDeg(1 + tanDeg(Math.abs(lat - sunAsr.decl)));
    asrH = fixHour(12 + tzHours - lng / 15 - sunAsr.eqT + hourAngle(asrAlt, lat, sunAsr.decl));

    const sunMaghrib = sunPosition(jdAt(maghribH));
    maghribH = fixHour(12 + tzHours - lng / 15 - sunMaghrib.eqT + hourAngle(-0.833, lat, sunMaghrib.decl));

    const sunIsha = sunPosition(jdAt(ishaH));
    ishaH = fixHour(12 + tzHours - lng / 15 - sunIsha.eqT + hourAngle(-18, lat, sunIsha.decl));
  }

  return {
    fajr: fajrH,
    sunrise: sunriseH,
    dhuhr: dhuhrH,
    asr: asrH,
    maghrib: maghribH,
    isha: ishaH,
  };
}

/** تنسيق الساعة العشرية إلى صيغة 24 ساعة HH:MM. */
export function formatHours24(decimalHours: number): string {
  const totalMinutes = Math.round(fixHour(decimalHours) * 60) % (24 * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** تنسيق الساعة العشرية إلى صيغة 12 ساعة مع صباحاً/مساءً. */
export function formatHours12(decimalHours: number): string {
  const totalMinutes = Math.round(fixHour(decimalHours) * 60) % (24 * 60);
  const h24 = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const suffix = h24 < 12 ? 'ص' : 'م';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** يحوّل اللحظة الحالية إلى الساعة العشرية في توقيت الأردن (UTC+3). */
export function currentJordanDecimalHours(now: Date): number {
  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  return fixHour(utcHours + JORDAN_TZ_HOURS);
}

/** يعيد التاريخ الحالي بتوقيت الأردن (YYYY-MM-DD). */
export function currentJordanIsoDate(now: Date): string {
  const shifted = new Date(now.getTime() + JORDAN_TZ_HOURS * 3600 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** يحدد الصلاة القادمة والوقت المتبقي بالثواني. */
export function nextPrayerCountdown(
  times: PrayerTimesResult,
  nowHours: number,
  tomorrowFajr?: number,
): { key: PrayerKey; remainingSeconds: number; isTomorrow: boolean } {
  for (const key of PRAYER_ORDER) {
    if (times[key] > nowHours) {
      return {
        key,
        remainingSeconds: Math.max(0, Math.round((times[key] - nowHours) * 3600)),
        isTomorrow: false,
      };
    }
  }
  const nextFajr = tomorrowFajr ?? times.fajr;
  const diffHours = 24 - nowHours + nextFajr;
  return {
    key: 'fajr',
    remainingSeconds: Math.max(0, Math.round(diffHours * 3600)),
    isTomorrow: true,
  };
}

/** تنسيق عدد الثواني إلى HH:MM:SS. */
export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
