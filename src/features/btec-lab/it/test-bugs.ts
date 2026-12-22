/**
 * Six small simulated programs with intentional hidden bugs for «مختبر الأخطاء».
 * Pure functions only — no React, no external imports.
 * Exports per-program `reveals(input)` as well as top-level `reveals(bugId, input)`.
 */

export type BugTypeId =
  | 'off-by-one'
  | 'gte-instead-of-gt'
  | 'no-empty-check'
  | 'rounding'
  | 'accepts-letters'
  | 'swapped-message';

export interface BugTypeOption {
  id: BugTypeId;
  label: string;
}

export const BUG_TYPE_OPTIONS: readonly BugTypeOption[] = [
  { id: 'off-by-one', label: 'خطأ الحد بواحد (Off-by-one)' },
  { id: 'gte-instead-of-gt', label: 'استخدام (>=) بدل (>)' },
  { id: 'no-empty-check', label: 'عدم فحص الإدخال الفارغ أو المسافات' },
  { id: 'rounding', label: 'اقتطاع الكسور بدل التقريب الصحيح (Rounding)' },
  { id: 'accepts-letters', label: 'قبول أحرف مدمجة مع الرقم' },
  { id: 'swapped-message', label: 'تبديل رسالتي القبول والرفض' },
];

export interface BugProgram {
  id: BugTypeId;
  title: string;
  spec: string;
  inputLabel: string;
  placeholder: string;
  correctBugType: BugTypeId;
  hint: string;
  explanation: string;
  sampleInputs: string[];
  run: (input: string) => { output: string; expected: string; revealed: boolean };
  reveals: (input: string) => boolean;
}

function runOffByOne(raw: string): { output: string; expected: string; revealed: boolean } {
  const t = raw.trim();
  if (!/^-?\d+$/.test(t)) {
    const msg = 'خطأ: أدخل درجة صحيحة من 0 إلى 100';
    return { output: msg, expected: msg, revealed: false };
  }
  const n = Number(t);
  const expected = n < 0 || n > 100 ? 'مرفوض: الدرجة خارج المجال 0–100' : n >= 50 ? 'ناجح' : 'راسب';
  // BUG: uses n < 100 instead of n <= 100, rejecting 100!
  const output = n < 0 || n >= 100 ? 'مرفوض: الدرجة خارج المجال 0–100' : n >= 50 ? 'ناجح' : 'راسب';
  return { output, expected, revealed: output !== expected };
}

function runGteInsteadOfGt(raw: string): { output: string; expected: string; revealed: boolean } {
  const t = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(t)) {
    const msg = 'خطأ: أدخل قيمة طلب موجبة بالدينار';
    return { output: msg, expected: msg, revealed: false };
  }
  const amount = Number(t);
  const expected = amount > 20 ? 'التوصيل مجاني' : 'رسوم التوصيل: 2 دينار';
  // BUG: uses >= 20 instead of > 20
  const output = amount >= 20 ? 'التوصيل مجاني' : 'رسوم التوصيل: 2 دينار';
  return { output, expected, revealed: output !== expected };
}

function runNoEmptyCheck(raw: string): { output: string; expected: string; revealed: boolean } {
  const trimmed = raw.trim();
  const expected = trimmed.length === 0 ? 'مرفوض: اسم المستخدم مطلوب' : trimmed.length < 3 ? 'مرفوض: يجب 3 أحرف على الأقل' : `تم حفظ الاسم: ${trimmed}`;
  // BUG: if raw is empty or spaces only, skips length check and accepts!
  const output =
    trimmed.length === 0
      ? 'تم حفظ الاسم بنجاح!'
      : trimmed.length < 3
        ? 'مرفوض: يجب 3 أحرف على الأقل'
        : `تم حفظ الاسم: ${trimmed}`;
  return { output, expected, revealed: output !== expected };
}

function runRounding(raw: string): { output: string; expected: string; revealed: boolean } {
  const t = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(t)) {
    const msg = 'خطأ: أدخل سعرا رقميا موجبا';
    return { output: msg, expected: msg, revealed: false };
  }
  const price = Number(t);
  const exact = price * 1.16;
  const expectedVal = Math.round(exact * 100) / 100;
  // BUG: truncates with Math.floor instead of Math.round
  const buggyVal = Math.floor(exact * 100) / 100;
  const expected = `الإجمالي شامل الضريبة: ${expectedVal.toFixed(2)} دينار`;
  const output = `الإجمالي شامل الضريبة: ${buggyVal.toFixed(2)} دينار`;
  return { output, expected, revealed: expectedVal.toFixed(2) !== buggyVal.toFixed(2) };
}

function runAcceptsLetters(raw: string): { output: string; expected: string; revealed: boolean } {
  const t = raw.trim();
  const isStrictInt = /^\d+$/.test(t);
  const strictAge = isStrictInt ? Number(t) : NaN;
  const expected =
    isStrictInt && strictAge >= 14 && strictAge <= 18
      ? `تم قبول العمر: ${strictAge}`
      : 'مرفوض: أدخل عمرا صحيحا من 14 إلى 18';

  // BUG: uses parseInt without validating the entire string, so "16abc" passes!
  const parsed = Number.parseInt(t, 10);
  const output =
    !Number.isNaN(parsed) && parsed >= 14 && parsed <= 18
      ? `تم قبول العمر: ${parsed}`
      : 'مرفوض: أدخل عمرا صحيحا من 14 إلى 18';
  return { output, expected, revealed: output !== expected };
}

function runSwappedMessage(raw: string): { output: string; expected: string; revealed: boolean } {
  const len = Array.from(raw).length;
  const expected = len >= 8 ? 'كلمة المرور مقبولة (8 أحرف فأكثر)' : 'مرفوض: كلمة المرور قصيرة جدا';
  // BUG: swapped true/false branches
  const output = len < 8 ? 'كلمة المرور مقبولة (8 أحرف فأكثر)' : 'مرفوض: كلمة المرور قصيرة جدا';
  return { output, expected, revealed: output !== expected };
}

export const BUG_PROGRAMS: readonly BugProgram[] = [
  {
    id: 'off-by-one',
    title: 'برنامج 1: مدقق درجة الاختبار',
    spec: 'يقبل درجة صحيحة من 0 إلى 100 شاملتين؛ 50 فأكثر «ناجح» وأقل من 50 «راسب»، وأي درجة خارج 0–100 مرفوضة.',
    inputLabel: 'أدخل درجة الطالب',
    placeholder: 'مثال: 75 أو 100',
    correctBugType: 'off-by-one',
    hint: 'اختبر القيم الحدية في أعلى المجال وأسفله: 0 و 50 و 100.',
    explanation: 'استخدم المبرمج الشرط score >= 100 للرفض بدل score > 100، فرفض الدرجة الكاملة 100! هذا خطأ حد بواحد (Off-by-one).',
    sampleInputs: ['49', '50', '99', '100'],
    run: runOffByOne,
    reveals: (input: string) => runOffByOne(input).revealed,
  },
  {
    id: 'gte-instead-of-gt',
    title: 'برنامج 2: حاسبة التوصيل المجاني',
    spec: 'التوصيل مجاني فقط للطلبات التي «تزيد عن 20 دينارا» (أكبر من 20). الطلبات التي تبلغ 20 دينارا أو أقل تدفع 2 دينار رسوما.',
    inputLabel: 'أدخل قيمة الطلب (دينار)',
    placeholder: 'مثال: 19 أو 20 أو 21',
    correctBugType: 'gte-instead-of-gt',
    hint: 'جرّب القيمة الواقعة على الحد الفاصل بالضبط: 20.',
    explanation: 'المواصفة تشترط «أكبر من 20» (> 20)، لكن الشيفرة كتبت (>= 20) فمنحت توصيلا مجانيا للطلب البالغ 20 دينارا بالضبط.',
    sampleInputs: ['19', '20', '20.5'],
    run: runGteInsteadOfGt,
    reveals: (input: string) => runGteInsteadOfGt(input).revealed,
  },
  {
    id: 'no-empty-check',
    title: 'برنامج 3: حفظ اسم المستخدم',
    spec: 'اسم المستخدم حقل مطلوب، ويجب أن يحتوي على 3 أحرف حقيقية على الأقل (لا يقبل الفراغ أو المسافات).',
    inputLabel: 'أدخل اسم المستخدم',
    placeholder: 'جرّب تركه فارغا أو كتابة مسافات',
    correctBugType: 'no-empty-check',
    hint: 'جرّب الضغط على «تشغيل» دون كتابة أي حرف، أو أدخل مسافات فقط.',
    explanation: 'البرنامج لم يتحقق من الإدخال الفارغ قبل الحفظ، فقبل سلسلة فارغة أو مسافات فقط بدلا من رفضها.',
    sampleInputs: ['', '   ', 'ab', 'أحمد'],
    run: runNoEmptyCheck,
    reveals: (input: string) => runNoEmptyCheck(input).revealed,
  },
  {
    id: 'rounding',
    title: 'برنامج 4: حاسبة ضريبة المبيعات 16%',
    spec: 'تحسب السعر شامل ضريبة 16% وتقرّب الناتج لأقرب قرش (خانتين عشريتين بالتقريب القياسي).',
    inputLabel: 'أدخل السعر قبل الضريبة (دينار)',
    placeholder: 'مثال: 10.1 أو 12.55',
    correctBugType: 'rounding',
    hint: 'جرّب سعرا يجعل الخانة العشرية الثالثة بعد الضرب بـ 1.16 تساوي 5 فأكثر، مثل 10.1 أو 12.55.',
    explanation: 'استخدم البرنامج Math.floor لاقتطاع الخانات بدل التقريب الصحيح Math.round؛ فمثلا 10.1 × 1.16 = 11.716 يجب أن تقرّب إلى 11.72 لا 11.71.',
    sampleInputs: ['10', '10.1', '12.55'],
    run: runRounding,
    reveals: (input: string) => runRounding(input).revealed,
  },
  {
    id: 'accepts-letters',
    title: 'برنامج 5: مدقق عمر طالب BTEC',
    spec: 'يقبل عمرا صحيحا من 14 إلى 18 فقط، ويرفض أي إدخال يحتوي على أحرف أو رموز.',
    inputLabel: 'أدخل عمر الطالب',
    placeholder: 'مثال: 16 أو 16سنة أو 16abc',
    correctBugType: 'accepts-letters',
    hint: 'جرّب إدخال رقم صحيح متبوع بأحرف مثل 16abc.',
    explanation: 'دالة parseInt تقرأ الرقم من بداية النص وتتجاهل الأحرف التالية له، فتقبل «16abc» كأنه 16 دون رفض الأحرف.',
    sampleInputs: ['15', 'abc', '16abc'],
    run: runAcceptsLetters,
    reveals: (input: string) => runAcceptsLetters(input).revealed,
  },
  {
    id: 'swapped-message',
    title: 'برنامج 6: فاحص طول كلمة المرور',
    spec: 'يقبل كلمة المرور إذا كان طولها 8 أحرف على الأقل، ويرفضها برسالة واضحة إذا كانت أقصر من 8 أحرف.',
    inputLabel: 'أدخل كلمة مرور تجريبية',
    placeholder: 'مثال: 1234 أو 12345678',
    correctBugType: 'swapped-message',
    hint: 'جرّب كلمة قصيرة من 3 أحرف ثم كلمة من 10 أحرف وقارن الرسالتين.',
    explanation: 'عكس المبرمج الشرط بين فرعي if و else فظهرت رسالة القبول للكلمة القصيرة ورسالة الرفض للكلمة الطويلة!',
    sampleInputs: ['123', 'abcdefgh'],
    run: runSwappedMessage,
    reveals: (input: string) => runSwappedMessage(input).revealed,
  },
];

/** Top-level helper: returns true if `input` reveals the hidden bug in `bugId`. */
export function reveals(bugId: BugTypeId, input: string): boolean {
  const prog = BUG_PROGRAMS.find((b) => b.id === bugId);
  return prog ? prog.reveals(input) : false;
}
