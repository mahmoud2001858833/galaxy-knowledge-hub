/**
 * تحديات الجداول الإلكترونية: 16 تحديا في 4 مستويات مع تحقق ديناميكي عبر تغيير المدخلات.
 * لا يعتمد على React ولا على استيرادات @/.
 */
import { evaluate, goalSeek, normalizeCellId } from './sheet-engine';
import type { CellValue } from './sheet-engine';

export { goalSeek };

export interface ChallengeCheck {
  /** تعديل اختياري لقيم المدخلات للتأكد أن الصيغة ديناميكية وليست رقما مكتوبا. */
  mutate?: Record<string, string>;
  /** القيم المتوقعة في الخلايا الهدف بعد التقييم. */
  expected: Record<string, number | string | boolean>;
  tolerance?: number;
}

export interface SheetChallenge {
  id: string;
  level: 1 | 2 | 3 | 4;
  levelTitle: string;
  title: string;
  prompt: string;
  hint: string;
  solution: Record<string, string>;
  cells: Record<string, string>;
  target: string;
  targets?: string[];
  checks: ChallengeCheck[];
}

export interface ChallengeVerification {
  passed: boolean;
  message: string;
}

export const SHEET_LEVELS: readonly { level: 1 | 2 | 3 | 4; title: string; subtitle: string }[] = [
  { level: 1, title: 'المستوى 1: الأساسيات', subtitle: 'SUM وAVERAGE وMAX وMIN والمرجع المطلق' },
  { level: 2, title: 'المستوى 2: الشروط', subtitle: 'IF وIFS وAND وIFERROR' },
  { level: 3, title: 'المستوى 3: الشرطية والنصوص', subtitle: 'COUNTIF وSUMIF وAVERAGEIF ودوال النص' },
  { level: 4, title: 'المستوى 4: البحث والتحليل', subtitle: 'VLOOKUP وINDEX وMATCH وRANK' },
];

export const SHEET_CHALLENGES: SheetChallenge[] = [
  // ================= المستوى 1 =================
  {
    id: 'sheet-l1-sum',
    level: 1,
    levelTitle: 'الأساسيات',
    title: 'مجموع مبيعات المقصف',
    prompt: 'احسب مجموع مبيعات أيام الأسبوع في الخلية B7 باستخدام دالة SUM على النطاق B2:B6.',
    hint: 'اكتب في B7 الصيغة: =SUM(B2:B6)',
    solution: { B7: '=SUM(B2:B6)' },
    target: 'B7',
    cells: {
      A1: 'اليوم', B1: 'المبيعات (دينار)',
      A2: 'الأحد', B2: '45',
      A3: 'الاثنين', B3: '52',
      A4: 'الثلاثاء', B4: '38',
      A5: 'الأربعاء', B5: '61',
      A6: 'الخميس', B6: '49',
      A7: 'المجموع',
    },
    checks: [
      { expected: { B7: 245 } },
      { mutate: { B2: '100', B6: '50' }, expected: { B7: 301 } },
    ],
  },
  {
    id: 'sheet-l1-avg',
    level: 1,
    levelTitle: 'الأساسيات',
    title: 'متوسط علامات الصف',
    prompt: 'احسب المتوسط الحسابي للعلامات في الخلية B7 باستخدام دالة AVERAGE. لاحظ وجود خلية فارغة يجب ألا تحسب صفرا.',
    hint: 'دالة AVERAGE تتجاهل الخلايا الفارغة تلقائيا: =AVERAGE(B2:B6)',
    solution: { B7: '=AVERAGE(B2:B6)' },
    target: 'B7',
    cells: {
      A1: 'الطالب', B1: 'العلامة',
      A2: 'سارة', B2: '88',
      A3: 'عمر', B3: '76',
      A4: 'لينا', B4: '',
      A5: 'طارق', B5: '92',
      A6: 'دانا', B6: '84',
      A7: 'المتوسط',
    },
    checks: [
      { expected: { B7: 85 }, tolerance: 0.01 },
      { mutate: { B2: '60', B4: '100' }, expected: { B7: 82.4 }, tolerance: 0.01 },
    ],
  },
  {
    id: 'sheet-l1-range',
    level: 1,
    levelTitle: 'الأساسيات',
    title: 'المدى الحراري الأسبوعي',
    prompt: 'احسب الفرق بين أعلى درجة حرارة وأدنى درجة حرارة في الخلية B7 باستخدام دالتي MAX وMIN.',
    hint: 'اطرح أدنى قيمة من أعلى قيمة: =MAX(B2:B6)-MIN(B2:B6)',
    solution: { B7: '=MAX(B2:B6)-MIN(B2:B6)' },
    target: 'B7',
    cells: {
      A1: 'اليوم', B1: 'الحرارة (°C)',
      A2: 'السبت', B2: '24',
      A3: 'الأحد', B3: '31',
      A4: 'الاثنين', B4: '28',
      A5: 'الثلاثاء', B5: '19',
      A6: 'الأربعاء', B6: '26',
      A7: 'المدى',
    },
    checks: [
      { expected: { B7: 12 } },
      { mutate: { B3: '35', B5: '15' }, expected: { B7: 20 } },
    ],
  },
  {
    id: 'sheet-l1-absref',
    level: 1,
    levelTitle: 'الأساسيات',
    title: 'ضريبة المبيعات بالمرجع المطلق',
    prompt: 'احسب السعر بعد الضريبة في الخلايا C2 إلى C4 بضرب السعر في B بـ (1 + نسبة الضريبة في E1). ثبّت الخلية E1 بالمرجع المطلق ($E$1) ثم انسخ الصيغة لأسفل.',
    hint: 'في C2 اكتب: =B2*(1+$E$1) ثم استعمل التعبئة لأسفل إلى C4.',
    solution: { C2: '=B2*(1+$E$1)', C3: '=B3*(1+$E$1)', C4: '=B4*(1+$E$1)' },
    target: 'C2',
    targets: ['C2', 'C3', 'C4'],
    cells: {
      A1: 'الصنف', B1: 'السعر', C1: 'بعد الضريبة', D1: 'الضريبة', E1: '16%',
      A2: 'دفتر', B2: '2.5',
      A3: 'حقيبة', B3: '20',
      A4: 'آلة حاسبة', B4: '15',
    },
    checks: [
      { expected: { C2: 2.9, C3: 23.2, C4: 17.4 }, tolerance: 0.01 },
      { mutate: { E1: '10%', B2: '10' }, expected: { C2: 11, C3: 22, C4: 16.5 }, tolerance: 0.01 },
    ],
  },

  // ================= المستوى 2 =================
  {
    id: 'sheet-l2-if',
    level: 2,
    levelTitle: 'الشروط',
    title: 'نتيجة النجاح والرسوب',
    prompt: 'اكتب صيغة IF في الخلايا C2 إلى C4 لتعرض "ناجح" إذا كانت العلامة 50 فأكثر، وإلا تعرض "راسب".',
    hint: 'في C2 اكتب: =IF(B2>=50,"ناجح","راسب") وكررها لأسفل.',
    solution: { C2: '=IF(B2>=50,"ناجح","راسب")', C3: '=IF(B3>=50,"ناجح","راسب")', C4: '=IF(B4>=50,"ناجح","راسب")' },
    target: 'C2',
    targets: ['C2', 'C3', 'C4'],
    cells: {
      A1: 'الطالب', B1: 'العلامة', C1: 'النتيجة',
      A2: 'زيد', B2: '72',
      A3: 'راما', B3: '46',
      A4: 'كريم', B4: '50',
    },
    checks: [
      { expected: { C2: 'ناجح', C3: 'راسب', C4: 'ناجح' } },
      { mutate: { B2: '40', B3: '85', B4: '49' }, expected: { C2: 'راسب', C3: 'ناجح', C4: 'راسب' } },
    ],
  },
  {
    id: 'sheet-l2-ifs',
    level: 2,
    levelTitle: 'الشروط',
    title: 'تصنيف التقدير بدالة IFS',
    prompt: 'في الخلية C2 اكتب صيغة IFS تصنف العلامة في B2 إلى: "امتياز" (90 فأكثر)، "جيد جدا" (80 فأكثر)، "جيد" (70 فأكثر)، أو "مقبول" لما دون ذلك.',
    hint: 'اكتب: =IFS(B2>=90,"امتياز",B2>=80,"جيد جدا",B2>=70,"جيد",TRUE,"مقبول")',
    solution: { C2: '=IFS(B2>=90,"امتياز",B2>=80,"جيد جدا",B2>=70,"جيد",TRUE,"مقبول")' },
    target: 'C2',
    cells: {
      A1: 'الطالب', B1: 'العلامة', C1: 'التقدير',
      A2: 'هبة', B2: '84',
    },
    checks: [
      { expected: { C2: 'جيد جدا' } },
      { mutate: { B2: '95' }, expected: { C2: 'امتياز' } },
      { mutate: { B2: '72' }, expected: { C2: 'جيد' } },
      { mutate: { B2: '60' }, expected: { C2: 'مقبول' } },
    ],
  },
  {
    id: 'sheet-l2-and',
    level: 2,
    levelTitle: 'الشروط',
    title: 'شرط مزدوج باستخدام AND',
    prompt: 'في الخلية D2 اعرض "مؤهل" إذا كان المعدل (B2) لا يقل عن 85 وعدد أيام الغياب (C2) لا يزيد عن 3، وإلا اعرض "غير مؤهل".',
    hint: 'اجمع IF مع AND: =IF(AND(B2>=85,C2<=3),"مؤهل","غير مؤهل")',
    solution: { D2: '=IF(AND(B2>=85,C2<=3),"مؤهل","غير مؤهل")' },
    target: 'D2',
    cells: {
      A1: 'الطالب', B1: 'المعدل', C1: 'الغياب', D1: 'المنحة',
      A2: 'أنس', B2: '88', C2: '2',
    },
    checks: [
      { expected: { D2: 'مؤهل' } },
      { mutate: { B2: '90', C2: '5' }, expected: { D2: 'غير مؤهل' } },
      { mutate: { B2: '80', C2: '1' }, expected: { D2: 'غير مؤهل' } },
    ],
  },
  {
    id: 'sheet-l2-iferror',
    level: 2,
    levelTitle: 'الشروط',
    title: 'معالجة القسمة على صفر بـ IFERROR',
    prompt: 'احسب كلفة القطعة الواحدة في D2 وD3 بقسمة الكلفة الكلية (B) على العدد (C)، واستخدم IFERROR لكي يظهر 0 بدل خطأ #DIV/0! عندما يكون العدد صفرا.',
    hint: 'في D2 اكتب: =IFERROR(B2/C2,0) ثم انسخها إلى D3.',
    solution: { D2: '=IFERROR(B2/C2,0)', D3: '=IFERROR(B3/C3,0)' },
    target: 'D2',
    targets: ['D2', 'D3'],
    cells: {
      A1: 'المنتج', B1: 'الكلفة الكلية', C1: 'العدد', D1: 'كلفة القطعة',
      A2: 'أقلام', B2: '30', C2: '15',
      A3: 'مساطر', B3: '12', C3: '0',
    },
    checks: [
      { expected: { D2: 2, D3: 0 }, tolerance: 0.01 },
      { mutate: { B2: '40', C2: '0', B3: '24', C3: '6' }, expected: { D2: 0, D3: 4 }, tolerance: 0.01 },
    ],
  },

  // ================= المستوى 3 =================
  {
    id: 'sheet-l3-countif',
    level: 3,
    levelTitle: 'الشرطية والنصوص',
    title: 'عد العلامات فوق الحد بـ COUNTIF',
    prompt: 'في الخلية B8 احسب عدد الطلبة الذين حصلوا على علامة 70 فأكثر في النطاق B2:B7 باستخدام COUNTIF.',
    hint: 'اكتب: =COUNTIF(B2:B7,">=70")',
    solution: { B8: '=COUNTIF(B2:B7,">=70")' },
    target: 'B8',
    cells: {
      A1: 'الطالب', B1: 'العلامة',
      A2: 'نور', B2: '85',
      A3: 'ليث', B3: '62',
      A4: 'آية', B4: '70',
      A5: 'مالك', B5: '91',
      A6: 'سلمى', B6: '58',
      A7: 'يزن', B7: '74',
      A8: 'عدد (>=70)',
    },
    checks: [
      { expected: { B8: 4 } },
      { mutate: { B3: '80', B5: '40' }, expected: { B8: 4 } },
      { mutate: { B2: '50', B4: '50', B5: '50', B7: '50' }, expected: { B8: 0 } },
    ],
  },
  {
    id: 'sheet-l3-sumif',
    level: 3,
    levelTitle: 'الشرطية والنصوص',
    title: 'جمع مبيعات فئة محددة بـ SUMIF',
    prompt: 'في الخلية C8 احسب مجموع مبيعات فئة "مشروبات" فقط باستخدام دالة SUMIF.',
    hint: 'اكتب: =SUMIF(B2:B7,"مشروبات",C2:C7)',
    solution: { C8: '=SUMIF(B2:B7,"مشروبات",C2:C7)' },
    target: 'C8',
    cells: {
      A1: 'الصنف', B1: 'الفئة', C1: 'المبيعات',
      A2: 'عصير', B2: 'مشروبات', C2: '30',
      A3: 'شطيرة', B3: 'مأكولات', C3: '55',
      A4: 'ماء', B4: 'مشروبات', C4: '18',
      A5: 'بسكويت', B5: 'مأكولات', C5: '24',
      A6: 'حليب', B6: 'مشروبات', C6: '22',
      A7: 'فطيرة', B7: 'مأكولات', C7: '40',
      B8: 'مجموع المشروبات',
    },
    checks: [
      { expected: { C8: 70 } },
      { mutate: { C2: '50', B5: 'مشروبات' }, expected: { C8: 114 } },
    ],
  },
  {
    id: 'sheet-l3-avgif',
    level: 3,
    levelTitle: 'الشرطية والنصوص',
    title: 'متوسط شعبة محددة بـ AVERAGEIF',
    prompt: 'في الخلية C7 احسب متوسط علامات طلبة الشعبة "أ" باستخدام AVERAGEIF.',
    hint: 'اكتب: =AVERAGEIF(B2:B6,"أ",C2:C6)',
    solution: { C7: '=AVERAGEIF(B2:B6,"أ",C2:C6)' },
    target: 'C7',
    cells: {
      A1: 'الطالب', B1: 'الشعبة', C1: 'العلامة',
      A2: 'تالا', B2: 'أ', C2: '90',
      A3: 'جود', B3: 'ب', C3: '70',
      A4: 'راشد', B4: 'أ', C4: '80',
      A5: 'فرح', B5: 'ب', C5: '60',
      A6: 'سيف', B6: 'أ', C6: '70',
      B7: 'متوسط شعبة أ',
    },
    checks: [
      { expected: { C7: 80 }, tolerance: 0.01 },
      { mutate: { C2: '100', C4: '100', C6: '70' }, expected: { C7: 90 }, tolerance: 0.01 },
    ],
  },
  {
    id: 'sheet-l3-text',
    level: 3,
    levelTitle: 'الشرطية والنصوص',
    title: 'تنظيف النص وتنسيقه',
    prompt: 'في الخلية C2 نظّف الاسم في A2 من الفراغات الزائدة واجعله بأحرف كبيرة (UPPER مع TRIM) ثم اربطه برمز الصف في B2 بفاصل شرطة "-". مثال الناتج: OMAR-IT10.',
    hint: 'اكتب: =UPPER(TRIM(A2))&"-"&B2',
    solution: { C2: '=UPPER(TRIM(A2))&"-"&B2' },
    target: 'C2',
    cells: {
      A1: 'الاسم', B1: 'الشعبة', C1: 'الرمز الموحد',
      A2: '  omar  ', B2: 'IT10',
    },
    checks: [
      { expected: { C2: 'OMAR-IT10' } },
      { mutate: { A2: '   lina   ', B2: 'IT11' }, expected: { C2: 'LINA-IT11' } },
    ],
  },

  // ================= المستوى 4 =================
  {
    id: 'sheet-l4-vlookup-exact',
    level: 4,
    levelTitle: 'البحث والتحليل',
    title: 'البحث عن السعر بـ VLOOKUP الدقيق',
    prompt: 'في الخلية F2 ابحث عن سعر المنتج المكتوب رمزه في E2 ضمن جدول الأسعار A2:C5 (العمود الثالث) باستخدام تطابق تام (FALSE).',
    hint: 'اكتب: =VLOOKUP(E2,A2:C5,3,FALSE)',
    solution: { F2: '=VLOOKUP(E2,A2:C5,3,FALSE)' },
    target: 'F2',
    cells: {
      A1: 'الرمز', B1: 'المنتج', C1: 'السعر', E1: 'الرمز المطلوب', F1: 'السعر',
      A2: 'P101', B2: 'فأرة', C2: '8', E2: 'P103',
      A3: 'P102', B3: 'لوحة مفاتيح', C3: '15',
      A4: 'P103', B4: 'سماعة', C4: '22',
      A5: 'P104', B5: 'شاشة', C5: '110',
    },
    checks: [
      { expected: { F2: 22 } },
      { mutate: { E2: 'P104' }, expected: { F2: 110 } },
      { mutate: { E2: 'P102', C3: '19' }, expected: { F2: 19 } },
    ],
  },
  {
    id: 'sheet-l4-vlookup-approx',
    level: 4,
    levelTitle: 'البحث والتحليل',
    title: 'شرائح الخصم بـ VLOOKUP التقريبي',
    prompt: 'في الخلية E2 استخرج نسبة الخصم لقيمة الفاتورة في D2 من جدول الشرائح المرتب تصاعديا A2:B5 باستخدام البحث التقريبي (TRUE).',
    hint: 'اكتب: =VLOOKUP(D2,A2:B5,2,TRUE)',
    solution: { E2: '=VLOOKUP(D2,A2:B5,2,TRUE)' },
    target: 'E2',
    cells: {
      A1: 'الحد الأدنى', B1: 'الخصم', D1: 'الفاتورة', E1: 'نسبة الخصم',
      A2: '0', B2: '0%', D2: '135',
      A3: '50', B3: '5%',
      A4: '100', B4: '10%',
      A5: '200', B5: '15%',
    },
    checks: [
      { expected: { E2: 0.1 }, tolerance: 0.001 },
      { mutate: { D2: '250' }, expected: { E2: 0.15 }, tolerance: 0.001 },
      { mutate: { D2: '75' }, expected: { E2: 0.05 }, tolerance: 0.001 },
    ],
  },
  {
    id: 'sheet-l4-index-match',
    level: 4,
    levelTitle: 'البحث والتحليل',
    title: 'صاحب أعلى مبيعات بـ INDEX وMATCH',
    prompt: 'في الخلية E2 استخرج اسم الموظف صاحب أعلى مبيعات في B2:B5 بالجمع بين INDEX وMATCH وMAX.',
    hint: 'اكتب: =INDEX(A2:A5,MATCH(MAX(B2:B5),B2:B5,0))',
    solution: { E2: '=INDEX(A2:A5,MATCH(MAX(B2:B5),B2:B5,0))' },
    target: 'E2',
    cells: {
      A1: 'الموظف', B1: 'المبيعات', D1: 'الأعلى مبيعا', E1: 'الاسم',
      A2: 'رامي', B2: '420',
      A3: 'نادية', B3: '580',
      A4: 'خالد', B4: '510',
      A5: 'مي', B5: '490',
    },
    checks: [
      { expected: { E2: 'نادية' } },
      { mutate: { B5: '700' }, expected: { E2: 'مي' } },
      { mutate: { B2: '900' }, expected: { E2: 'رامي' } },
    ],
  },
  {
    id: 'sheet-l4-rank',
    level: 4,
    levelTitle: 'البحث والتحليل',
    title: 'ترتيب المتسابقين بـ RANK',
    prompt: 'في الخلية C2 احسب ترتيب المتسابق الأول (علامته في B2) بين جميع العلامات في $B$2:$B$5 بحيث يحصل الأعلى علامة على المرتبة 1، ثم انسخها إلى C3.',
    hint: 'اكتب في C2: =RANK(B2,$B$2:$B$5,0) ثم انسخها إلى C3.',
    solution: { C2: '=RANK(B2,$B$2:$B$5,0)', C3: '=RANK(B3,$B$2:$B$5,0)' },
    target: 'C2',
    targets: ['C2', 'C3'],
    cells: {
      A1: 'المتسابق', B1: 'النقاط', C1: 'الترتيب',
      A2: 'أحمد', B2: '84',
      A3: 'سلمى', B3: '95',
      A4: 'بشار', B4: '78',
      A5: 'رزان', B5: '90',
    },
    checks: [
      { expected: { C2: 3, C3: 1 } },
      { mutate: { B2: '99', B3: '70' }, expected: { C2: 1, C3: 4 } },
    ],
  },
];

function valuesMatch(actual: CellValue, expected: number | string | boolean, tol = 1e-4): boolean {
  if (typeof expected === 'number') {
    return typeof actual === 'number' && Math.abs(actual - expected) <= tol;
  }
  if (typeof expected === 'boolean') {
    return actual === expected;
  }
  return typeof actual === 'string' && actual.trim().toLowerCase() === expected.trim().toLowerCase();
}

export function verifyChallenge(challenge: SheetChallenge, studentCells: Record<string, string>): ChallengeVerification {
  const targetIds = (challenge.targets ?? [challenge.target]).map(normalizeCellId);
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(studentCells)) {
    normalized[normalizeCellId(k)] = v;
  }

  for (const tid of targetIds) {
    const raw = (normalized[tid] ?? '').trim();
    if (!raw) {
      return { passed: false, message: `الخلية ${tid} فارغة. اكتب الصيغة المطلوبة فيها.` };
    }
    if (!raw.startsWith('=')) {
      return { passed: false, message: 'اكتب صيغة لا رقما' };
    }
  }

  // Evaluate initial state first
  const [initialCheck, ...mutationChecks] = challenge.checks;
  const initialEval = evaluate(normalized);
  for (const [cellId, expected] of Object.entries(initialCheck.expected)) {
    const id = normalizeCellId(cellId);
    const res = initialEval[id];
    if (!res || res.error) {
      return { passed: false, message: `الخلية ${id} أعادت خطأ (${res?.error ?? 'فارغة'}). راجع الصيغة.` };
    }
    if (!valuesMatch(res.value, expected, initialCheck.tolerance)) {
      return { passed: false, message: `القيمة في ${id} غير مطابقة للمطلوب. جرّب مراجعة الدالة والنطاق.` };
    }
  }

  // Re-evaluate after mutating inputs to catch hardcoded formulas like =100+145
  for (const check of mutationChecks) {
    const mutated: Record<string, string> = { ...normalized };
    if (check.mutate) {
      for (const [k, v] of Object.entries(check.mutate)) {
        mutated[normalizeCellId(k)] = v;
      }
    }
    const mutatedEval = evaluate(mutated);
    for (const [cellId, expected] of Object.entries(check.expected)) {
      const id = normalizeCellId(cellId);
      const res = mutatedEval[id];
      if (!res || res.error || !valuesMatch(res.value, expected, check.tolerance)) {
        return { passed: false, message: 'اكتب صيغة لا رقما' };
      }
    }
  }

  return { passed: true, message: 'أحسنت! الصيغة صحيحة وتتحدث تلقائيا عند تغيّر المدخلات.' };
}
