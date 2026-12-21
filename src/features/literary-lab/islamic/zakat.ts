/**
 * دوال حاسبة الزكاة التعليمية:
 * المال، الذهب، الفضة، الزروع والثمار، والأنعام (الغنم، البقر، الإبل).
 * حسابات تعليمية وفق القواعد الفقهية المقررة مع الإشارة الموجزة لمواطن الخلاف الفقهي دون إفتاء.
 */

export interface ZakatResult {
  due: boolean;
  amount: number;
  text: string;
}

export type CropIrrigationMethod = 'rain' | 'irrigated' | 'mixed';

export const GOLD_NISAB_GRAMS = 85;
export const SILVER_NISAB_GRAMS = 595;
export const CROPS_NISAB_KG = 653;
export const MONEY_ZAKAT_RATE = 0.025;

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function formatNum(value: number, maxDigits = 2): string {
  if (!Number.isFinite(value)) return '0';
  return (+value.toFixed(maxDigits)).toString();
}

/**
 * زكاة المال النقدي: النصاب = 85 غراماً من الذهب الخالص (عيار 24)، والمقدار الواجب 2.5% بعد حولان الحول.
 */
export function zakatMoney(amount: number, goldGramPrice: number): ZakatResult {
  if (!Number.isFinite(goldGramPrice) || goldGramPrice <= 0) {
    return {
      due: false,
      amount: 0,
      text: 'يرجى إدخال سعر غرام الذهب الخالص (عيار 24) لحساب قيمة النصاب.',
    };
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return {
      due: false,
      amount: 0,
      text: 'يرجى إدخال مبلغ مالي صحيح (صفر فأكثر).',
    };
  }

  const nisab = GOLD_NISAB_GRAMS * goldGramPrice;
  if (amount < nisab) {
    const remaining = nisab - amount;
    return {
      due: false,
      amount: 0,
      text: `لا تجب الزكاة؛ لأن المبلغ أقل من النصاب (${formatNum(nisab)}، ويلزم ${formatNum(remaining)} لبلوغه).`,
    };
  }

  const zakat = round4(amount * MONEY_ZAKAT_RATE);
  return {
    due: true,
    amount: zakat,
    text: `تجب الزكاة بمقدار ${formatNum(zakat)} (بنسبة 2.5% بعد بلوغ النصاب ${formatNum(nisab)} وحولان الحول).`,
  };
}

/**
 * زكاة الذهب: يُحسب صافي الذهب الخالص (عيار 24) بمقارنة (الغرامات × العيار ÷ 24) بنصاب 85 غراماً.
 * يعيد المقدار الواجب بغرامات الذهب الخالص (عيار 24) مع بيان المكافئ بالعيار المختار في النص.
 */
export function zakatGold(grams: number, karat: number): ZakatResult {
  if (!Number.isFinite(grams) || grams < 0 || !Number.isFinite(karat) || karat <= 0 || karat > 24) {
    return {
      due: false,
      amount: 0,
      text: 'يرجى إدخال وزن صحيح بالغرام وعيار ذهب صحيح (حتى 24).',
    };
  }

  const pureGrams = (grams * karat) / 24;
  if (pureGrams < GOLD_NISAB_GRAMS) {
    return {
      due: false,
      amount: 0,
      text: `لا تجب الزكاة؛ صافي الذهب الخالص هو ${formatNum(pureGrams)} غرام، وهو أقل من النصاب (85 غراماً عيار 24).`,
    };
  }

  const pureDue = round4(pureGrams * MONEY_ZAKAT_RATE);
  const sameKaratDue = round4(grams * MONEY_ZAKAT_RATE);
  const karatNote =
    karat === 24
      ? `${formatNum(pureDue)} غرام من الذهب عيار 24`
      : `${formatNum(pureDue)} غرام ذهب خالص (عيار 24)، أي ما يعادل ${formatNum(sameKaratDue)} غرام من عيار ${karat}`;

  return {
    due: true,
    amount: pureDue,
    text: `تجب الزكاة بمقدار ${karatNote} (2.5% بعد حولان الحول).`,
  };
}

/**
 * زكاة الفضة: النصاب 595 غراماً من الفضة الخالصة، والمقدار الواجب 2.5%.
 */
export function zakatSilver(grams: number): ZakatResult {
  if (!Number.isFinite(grams) || grams < 0) {
    return {
      due: false,
      amount: 0,
      text: 'يرجى إدخال وزن صحيح بالغرام.',
    };
  }

  if (grams < SILVER_NISAB_GRAMS) {
    return {
      due: false,
      amount: 0,
      text: `لا تجب الزكاة؛ الوزن أقل من نصاب الفضة (${SILVER_NISAB_GRAMS} غراماً).`,
    };
  }

  const dueGrams = round4(grams * MONEY_ZAKAT_RATE);
  return {
    due: true,
    amount: dueGrams,
    text: `تجب الزكاة بمقدار ${formatNum(dueGrams)} غرام فضة (2.5% بعد حولان الحول).`,
  };
}

/**
 * زكاة الزروع والثمار: النصاب 653 كغ (خمسة أوسق).
 * - بعل/مطر (rain): 10% (العُشر)
 * - ريّ بكلفة (irrigated): 5% (نصف العُشر)
 * - مشترك (mixed): 7.5% (ثلاثة أرباع العُشر)
 */
export function zakatCrops(kg: number, method: CropIrrigationMethod): ZakatResult {
  if (!Number.isFinite(kg) || kg < 0) {
    return {
      due: false,
      amount: 0,
      text: 'يرجى إدخال وزن المحصول بالكيلوغرام بشكل صحيح.',
    };
  }

  if (kg < CROPS_NISAB_KG) {
    return {
      due: false,
      amount: 0,
      text: `لا تجب الزكاة؛ المحصول أقل من النصاب (${CROPS_NISAB_KG} كغ / خمسة أوسق).`,
    };
  }

  const rates: Record<CropIrrigationMethod, { rate: number; label: string }> = {
    rain: { rate: 0.1, label: 'العُشر (10%) للسقي بماء المطر دون كلفة' },
    irrigated: { rate: 0.05, label: 'نصف العُشر (5%) للريّ بكلفة ومؤونة' },
    mixed: { rate: 0.075, label: 'ثلاثة أرباع العُشر (7.5%) للسقي المشترك' },
  };

  const info = rates[method];
  const dueKg = round4(kg * info.rate);
  return {
    due: true,
    amount: dueKg,
    text: `تجب الزكاة يوم الحصاد بمقدار ${formatNum(dueKg)} كغ (${info.label}).`,
  };
}

function formatSheepCount(count: number): string {
  if (count === 1) return 'شاة واحدة';
  if (count === 2) return 'شاتان';
  if (count >= 3 && count <= 10) return `${count} شياه`;
  return `${count} شاة`;
}

/**
 * زكاة الغنم (الضأن والماعز السائمة):
 * 40–120: شاة، 121–200: شاتان، 201–399: 3 شياه، ومن 400 فأكثر: في كل 100 شاة.
 */
export function zakatSheep(n: number): ZakatResult {
  const count = Math.floor(n);
  if (!Number.isFinite(n) || count < 0) {
    return { due: false, amount: 0, text: 'يرجى إدخال عدد صحيح للغنم.' };
  }
  if (count < 40) {
    return { due: false, amount: 0, text: 'لا تجب الزكاة؛ العدد أقل من النصاب (40 شاة).' };
  }

  let dueCount: number;
  if (count <= 120) dueCount = 1;
  else if (count <= 200) dueCount = 2;
  else if (count <= 399) dueCount = 3;
  else dueCount = Math.floor(count / 100);

  return {
    due: true,
    amount: dueCount,
    text: `تجب الزكاة بمقدار: ${formatSheepCount(dueCount)} (بعد حولان الحول وتوافر الشروط).`,
  };
}

function formatTabi(count: number): string {
  if (count === 1) return 'تبيع واحد (أتمّ سنة)';
  if (count === 2) return 'تبيعان';
  if (count >= 3 && count <= 10) return `${count} أتبعة`;
  return `${count} تبيعاً`;
}

function formatMusinnah(count: number): string {
  if (count === 1) return 'مسنّة واحدة (أتمّت سنتين)';
  if (count === 2) return 'مسنّتان';
  if (count >= 3 && count <= 10) return `${count} مسنّات`;
  return `${count} مسنّة`;
}

/**
 * زكاة البقر والجاموس السائمة:
 * النصاب 30؛ في كل 30 تبيع وفي كل 40 مسنّة (مع تقليل الباقي/الوقص).
 */
export function zakatCows(n: number): ZakatResult {
  const count = Math.floor(n);
  if (!Number.isFinite(n) || count < 0) {
    return { due: false, amount: 0, text: 'يرجى إدخال عدد صحيح للبقر.' };
  }
  if (count < 30) {
    return { due: false, amount: 0, text: 'لا تجب الزكاة؛ العدد أقل من النصاب (30 بقرة).' };
  }

  let bestMusinnah = 0;
  let bestTabi = 0;
  let bestCovered = -1;

  for (let m = Math.floor(count / 40); m >= 0; m--) {
    const t = Math.floor((count - m * 40) / 30);
    const covered = m * 40 + t * 30;
    if (covered > bestCovered) {
      bestCovered = covered;
      bestMusinnah = m;
      bestTabi = t;
    }
  }

  const totalHeads = bestMusinnah + bestTabi;
  const parts: string[] = [];
  if (bestTabi > 0) parts.push(formatTabi(bestTabi));
  if (bestMusinnah > 0) parts.push(formatMusinnah(bestMusinnah));

  const altMultipleOf120 =
    count >= 120 && bestCovered % 120 === 0 && bestTabi === 0 && bestMusinnah > 0
      ? ` (أو ${formatTabi(bestCovered / 30)} بالتخيير في مضاعفات 120)`
      : '';

  return {
    due: true,
    amount: totalHeads,
    text: `تجب الزكاة بمقدار: ${parts.join(' و')}${altMultipleOf120}.`,
  };
}

function formatBintLabun(count: number): string {
  if (count === 1) return 'بنت لبون (أتمّت سنتين)';
  if (count === 2) return 'بنتا لبون';
  if (count >= 3 && count <= 10) return `${count} بنات لبون`;
  return `${count} بنت لبون`;
}

function formatHiqqah(count: number): string {
  if (count === 1) return 'حِقّة واحدة (أتمّت 3 سنوات)';
  if (count === 2) return 'حِقّتان';
  if (count >= 3 && count <= 10) return `${count} حِقاق`;
  return `${count} حِقّة`;
}

/**
 * زكاة الإبل السائمة (وفق مذهب الجمهور فيما زاد على 120: في كل 40 بنت لبون وفي كل 50 حقة).
 */
export function zakatCamels(n: number): ZakatResult {
  const count = Math.floor(n);
  if (!Number.isFinite(n) || count < 0) {
    return { due: false, amount: 0, text: 'يرجى إدخال عدد صحيح للإبل.' };
  }
  if (count < 5) {
    return { due: false, amount: 0, text: 'لا تجب الزكاة؛ العدد أقل من النصاب (5 من الإبل).' };
  }
  if (count <= 24) {
    const sheep = Math.floor(count / 5);
    return { due: true, amount: sheep, text: `تجب الزكاة بمقدار: ${formatSheepCount(sheep)} (شاة في كل خمس من الإبل).` };
  }
  if (count <= 35) {
    return { due: true, amount: 1, text: 'تجب الزكاة بمقدار بنت مخاض واحدة (أنثى إبل أتمّت سنة).' };
  }
  if (count <= 45) {
    return { due: true, amount: 1, text: 'تجب الزكاة بمقدار بنت لبون واحدة (أنثى إبل أتمّت سنتين).' };
  }
  if (count <= 60) {
    return { due: true, amount: 1, text: 'تجب الزكاة بمقدار حِقّة واحدة (أنثى إبل أتمّت ثلاث سنوات).' };
  }
  if (count <= 75) {
    return { due: true, amount: 1, text: 'تجب الزكاة بمقدار جَذَعة واحدة (أنثى إبل أتمّت أربع سنوات).' };
  }
  if (count <= 90) {
    return { due: true, amount: 2, text: 'تجب الزكاة بمقدار بنتي لبون.' };
  }
  if (count <= 120) {
    return { due: true, amount: 2, text: 'تجب الزكاة بمقدار حِقّتين.' };
  }

  let bestHiqqah = 0;
  let bestBintLabun = 0;
  let bestCovered = -1;

  for (let h = Math.floor(count / 50); h >= 0; h--) {
    const b = Math.floor((count - h * 50) / 40);
    const covered = h * 50 + b * 40;
    if (covered > bestCovered) {
      bestCovered = covered;
      bestHiqqah = h;
      bestBintLabun = b;
    }
  }

  const totalHeads = bestHiqqah + bestBintLabun;
  const parts: string[] = [];
  if (bestBintLabun > 0) parts.push(formatBintLabun(bestBintLabun));
  if (bestHiqqah > 0) parts.push(formatHiqqah(bestHiqqah));

  const altMultipleOf200 =
    count >= 200 && bestCovered % 200 === 0 && bestBintLabun === 0 && bestHiqqah > 0
      ? ` (أو ${formatBintLabun(bestCovered / 40)} بالتخيير في مضاعفات 200)`
      : '';

  return {
    due: true,
    amount: totalHeads,
    text: `تجب الزكاة عند الجمهور بمقدار: ${parts.join(' و')}${altMultipleOf200} (وللحنفية تفصيل آخر فيما زاد على 120).`,
  };
}
