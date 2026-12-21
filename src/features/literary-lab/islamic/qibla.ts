/**
 * حساب اتجاه القبلة والمسافة إلى الكعبة المشرفة باستخدام حساب المثلثات الكروية (الدائرة العظمى).
 */

export const KAABA_LAT = 21.4225;
export const KAABA_LNG = 39.8262;
const EARTH_RADIUS_KM = 6371;

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

/**
 * زاوية القبلة بالدرجات مع عقارب الساعة من الشمال الحقيقي [0, 360).
 */
export function qiblaBearing(lat: number, lng: number): number {
  const phi1 = lat * DEG;
  const phi2 = KAABA_LAT * DEG;
  const dLambda = (KAABA_LNG - lng) * DEG;

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);

  if (Math.abs(x) < 1e-12 && Math.abs(y) < 1e-12) return 0;
  const deg = Math.atan2(y, x) * RAD;
  return (deg + 360) % 360;
}

/**
 * المسافة التقريبية على سطح الكرة الأرضية (هافرساين) إلى الكعبة المشرفة بالكيلومتر.
 */
export function distanceToKaaba(lat: number, lng: number): number {
  const phi1 = lat * DEG;
  const phi2 = KAABA_LAT * DEG;
  const dPhi = (KAABA_LAT - lat) * DEG;
  const dLambda = (KAABA_LNG - lng) * DEG;

  const sinDPhi = Math.sin(dPhi / 2);
  const sinDLambda = Math.sin(dLambda / 2);
  const a = sinDPhi * sinDPhi + Math.cos(phi1) * Math.cos(phi2) * sinDLambda * sinDLambda;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  return EARTH_RADIUS_KM * c;
}

const COMPASS_SECTORS: readonly string[] = [
  'الشمال',
  'الشمال الشرقي',
  'الشرق',
  'الجنوب الشرقي',
  'الجنوب',
  'الجنوب الغربي',
  'الغرب',
  'الشمال الغربي',
];

/** وصف الاتجاه التقريبي باللغة العربية اعتماداً على الزاوية من الشمال الحقيقي. */
export function describeBearingArabic(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_SECTORS[index];
}
