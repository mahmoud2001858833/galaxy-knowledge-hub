/**
 * Pure BTEC test-plan generator (Boundary Value Analysis + Equivalence Partitioning),
 * reference validator `accepts`, coverage summary, CSV export, and 3 ready form examples.
 * No React or external app imports so this module can be tested standalone.
 */

export type FieldKind = 'integer' | 'decimal' | 'text' | 'choice' | 'date' | 'email' | 'boolean';
export type CaseType = 'normal' | 'boundary' | 'erroneous';
export type CaseStatus = 'pending' | 'pass' | 'fail';

export interface FieldSpec {
  id: string;
  name: string;
  kind: FieldKind;
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  minDate?: string; // YYYY-MM-DD
  maxDate?: string; // YYYY-MM-DD
  allowedValues?: string[];
}

export interface GeneratedCase {
  id: string;
  type: CaseType;
  value: string;
  reason: string;
  expected: string;
  fieldId?: string;
  fieldName?: string;
}

export interface TestCaseRecord extends GeneratedCase {
  actual: string;
  status: CaseStatus;
  fixNote: string;
  retestDate: string;
}

export const FIELD_KIND_LABELS: Record<FieldKind, { ar: string; en: string }> = {
  integer: { ar: 'عدد صحيح', en: 'Integer' },
  decimal: { ar: 'عدد عشري', en: 'Decimal' },
  text: { ar: 'نص', en: 'Text' },
  choice: { ar: 'اختيار من قائمة', en: 'Choice' },
  date: { ar: 'تاريخ', en: 'Date' },
  email: { ar: 'بريد إلكتروني', en: 'Email' },
  boolean: { ar: 'نعم / لا', en: 'Yes / No' },
};

export const CASE_TYPE_LABELS: Record<CaseType, { ar: string; en: string }> = {
  normal: { ar: 'عادي', en: 'Normal' },
  boundary: { ar: 'حدّي', en: 'Boundary' },
  erroneous: { ar: 'خاطئ', en: 'Erroneous' },
};

const YES_NO_VALUES = new Set(['نعم', 'لا', 'yes', 'no', 'true', 'false']);

function parseIsoDate(raw: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

function shiftIsoDate(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  if (!dt) return iso;
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** Reference validator for any FieldSpec and raw user input string. */
export function accepts(field: FieldSpec, raw: string): { ok: boolean; message: string } {
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    if (field.required) {
      return { ok: false, message: 'مرفوض: الحقل مطلوب ولا يقبل قيمة فارغة' };
    }
    return { ok: true, message: 'مقبول: الحقل اختياري ويمكن تركه فارغا' };
  }

  switch (field.kind) {
    case 'integer': {
      if (!/^[+-]?\d+$/.test(trimmed)) {
        return { ok: false, message: 'مرفوض: يجب إدخال عدد صحيح فقط دون أحرف أو كسور عشرية' };
      }
      const n = Number(trimmed);
      if (!Number.isSafeInteger(n)) {
        return { ok: false, message: 'مرفوض: العدد خارج النطاق الرقمي المدعوم' };
      }
      if (field.min !== undefined && n < field.min) {
        return { ok: false, message: `مرفوض: القيمة أقل من الحد الأدنى (${field.min})` };
      }
      if (field.max !== undefined && n > field.max) {
        return { ok: false, message: `مرفوض: القيمة أكبر من الحد الأقصى (${field.max})` };
      }
      return { ok: true, message: 'مقبول: عدد صحيح ضمن المجال المسموح' };
    }

    case 'decimal': {
      if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(trimmed)) {
        return { ok: false, message: 'مرفوض: يجب إدخال عدد رقمي صالح' };
      }
      const n = Number(trimmed);
      if (!Number.isFinite(n)) {
        return { ok: false, message: 'مرفوض: القيمة ليست عددا صالحا' };
      }
      if (field.min !== undefined && n < field.min) {
        return { ok: false, message: `مرفوض: القيمة أقل من الحد الأدنى (${field.min})` };
      }
      if (field.max !== undefined && n > field.max) {
        return { ok: false, message: `مرفوض: القيمة أكبر من الحد الأقصى (${field.max})` };
      }
      return { ok: true, message: 'مقبول: عدد عشري ضمن المجال المسموح' };
    }

    case 'text': {
      const len = Array.from(trimmed).length;
      if (field.minLength !== undefined && len < field.minLength) {
        return { ok: false, message: `مرفوض: النص أقصر من الحد الأدنى (${field.minLength} أحرف)` };
      }
      if (field.maxLength !== undefined && len > field.maxLength) {
        return { ok: false, message: `مرفوض: النص أطول من الحد الأقصى (${field.maxLength} حرفا)` };
      }
      return { ok: true, message: 'مقبول: النص ضمن الطول المسموح' };
    }

    case 'choice': {
      const allowed = (field.allowedValues ?? []).map((v) => v.trim()).filter(Boolean);
      if (allowed.length === 0) {
        return { ok: true, message: 'مقبول: لا توجد قيود على القائمة' };
      }
      const match = allowed.some((v) => v.toLowerCase() === trimmed.toLowerCase());
      if (!match) {
        return { ok: false, message: `مرفوض: القيمة ليست من الخيارات المسموحة (${allowed.join('، ')})` };
      }
      return { ok: true, message: 'مقبول: اختيار صحيح من القائمة المحددة' };
    }

    case 'date': {
      const dt = parseIsoDate(trimmed);
      if (!dt) {
        return { ok: false, message: 'مرفوض: صيغة التاريخ غير صالحة أو اليوم غير موجود (المطلوب YYYY-MM-DD)' };
      }
      if (field.minDate) {
        const minD = parseIsoDate(field.minDate);
        if (minD && dt.getTime() < minD.getTime()) {
          return { ok: false, message: `مرفوض: التاريخ أقدم من الحد الأدنى (${field.minDate})` };
        }
      }
      if (field.maxDate) {
        const maxD = parseIsoDate(field.maxDate);
        if (maxD && dt.getTime() > maxD.getTime()) {
          return { ok: false, message: `مرفوض: التاريخ أحدث من الحد الأقصى (${field.maxDate})` };
        }
      }
      return { ok: true, message: 'مقبول: تاريخ صحيح ضمن الفترة المسموحة' };
    }

    case 'email': {
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && !trimmed.includes('..');
      if (!valid) {
        return { ok: false, message: 'مرفوض: صيغة البريد الإلكتروني غير صحيحة' };
      }
      return { ok: true, message: 'مقبول: صيغة بريد إلكتروني صحيحة' };
    }

    case 'boolean': {
      if (!YES_NO_VALUES.has(trimmed.toLowerCase())) {
        return { ok: false, message: 'مرفوض: يجب اختيار نعم أو لا فقط' };
      }
      return { ok: true, message: 'مقبول: قيمة منطقية صالحة (نعم/لا)' };
    }
  }
}

function fmtNum(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

/**
 * Generate deduplicated test cases for one field using Boundary Value Analysis (BVA)
 * and Equivalence Partitioning (EP).
 */
export function generateCases(field: FieldSpec): GeneratedCase[] {
  const out: GeneratedCase[] = [];
  const seen = new Set<string>();
  let seq = 1;

  const push = (type: CaseType, value: string, reason: string) => {
    if (seen.has(value)) return;
    seen.add(value);
    const check = accepts(field, value);
    out.push({
      id: `${field.id}-tc-${seq++}`,
      fieldId: field.id,
      fieldName: field.name,
      type,
      value,
      reason,
      expected: check.message,
    });
  };

  switch (field.kind) {
    case 'integer': {
      const lo = field.min ?? 1;
      const hi = field.max ?? 100;
      const mid = Math.floor((lo + hi) / 2);
      push('normal', String(mid), 'قيمة وسطية ضمن فئة التكافؤ المقبولة');
      push('boundary', String(lo - 1), 'أقل من الحد الأدنى بواحد (خارج المجال)');
      push('boundary', String(lo), 'على الحد الأدنى بالضبط');
      if (lo + 1 <= hi) push('boundary', String(lo + 1), 'فوق الحد الأدنى بواحد (داخل المجال)');
      if (hi - 1 >= lo) push('boundary', String(hi - 1), 'تحت الحد الأقصى بواحد (داخل المجال)');
      push('boundary', String(hi), 'على الحد الأقصى بالضبط');
      push('boundary', String(hi + 1), 'أكبر من الحد الأقصى بواحد (خارج المجال)');
      push('erroneous', `${mid}.5`, 'عدد عشري لحقل يقبل أعدادا صحيحة فقط');
      push('erroneous', 'abc', 'أحرف بدل أرقام');
      if (field.required) {
        push('erroneous', '', 'إدخال فارغ لحقل مطلوب');
      } else {
        push('normal', '', 'إدخال فارغ لحقل اختياري');
      }
      if (lo >= 0) push('erroneous', String(lo - 10), 'عدد سالب بعيد عن المجال');
      break;
    }

    case 'decimal': {
      const lo = field.min ?? 0;
      const hi = field.max ?? 100;
      const mid = Math.round(((lo + hi) / 2) * 100) / 100;
      const step = hi - lo >= 1 ? 0.1 : 0.01;
      push('normal', fmtNum(mid), 'قيمة عشرية وسطية ضمن المجال المقبول');
      push('boundary', fmtNum(lo - step), 'أقل من الحد الأدنى مباشرة');
      push('boundary', fmtNum(lo), 'على الحد الأدنى بالضبط');
      push('boundary', fmtNum(lo + step), 'فوق الحد الأدنى مباشرة');
      push('boundary', fmtNum(hi - step), 'تحت الحد الأقصى مباشرة');
      push('boundary', fmtNum(hi), 'على الحد الأقصى بالضبط');
      push('boundary', fmtNum(hi + step), 'أعلى من الحد الأقصى مباشرة');
      push('erroneous', '12.5.3', 'عدد بصيغة عشريتين غير صالحة');
      push('erroneous', 'سعر', 'نص غير رقمي');
      push(field.required ? 'erroneous' : 'normal', '', field.required ? 'إدخال فارغ لحقل مطلوب' : 'إدخال فارغ لحقل اختياري');
      break;
    }

    case 'text': {
      const minL = Math.max(1, field.minLength ?? 3);
      const maxL = Math.max(minL + 2, field.maxLength ?? 20);
      const midL = Math.floor((minL + maxL) / 2);
      const makeStr = (len: number) => 'أ'.repeat(Math.max(0, len));
      push('normal', makeStr(midL), `نص بطول وسطي (${midL} أحرف)`);
      if (minL > 1) push('boundary', makeStr(minL - 1), `أقصر من الحد الأدنى بحرف واحد (${minL - 1})`);
      push('boundary', makeStr(minL), `على الحد الأدنى للطول بالضبط (${minL})`);
      push('boundary', makeStr(maxL), `على الحد الأقصى للطول بالضبط (${maxL})`);
      push('boundary', makeStr(maxL + 1), `أطول من الحد الأقصى بحرف واحد (${maxL + 1})`);
      push(field.required ? 'erroneous' : 'normal', '', field.required ? 'نص فارغ لحقل مطلوب' : 'نص فارغ لحقل اختياري');
      if (field.required) push('erroneous', '   ', 'مسافات فقط دون نص فعلي');
      break;
    }

    case 'choice': {
      const opts = (field.allowedValues ?? ['خيار 1', 'خيار 2']).filter(Boolean);
      if (opts[0]) push('normal', opts[0], 'أول خيار مسموح في القائمة');
      if (opts.length > 1) push('boundary', opts[opts.length - 1], 'آخر خيار مسموح في القائمة');
      push('erroneous', 'خيار غير موجود', 'قيمة خارج القائمة المسموحة');
      push(field.required ? 'erroneous' : 'normal', '', field.required ? 'دون اختيار لحقل مطلوب' : 'دون اختيار لحقل اختياري');
      break;
    }

    case 'date': {
      const minD = field.minDate || '2026-01-01';
      const maxD = field.maxDate || '2026-12-31';
      const d1 = parseIsoDate(minD);
      const d2 = parseIsoDate(maxD);
      const midIso =
        d1 && d2
          ? new Date(Math.floor((d1.getTime() + d2.getTime()) / 2)).toISOString().slice(0, 10)
          : '2026-06-15';
      push('normal', midIso, 'تاريخ وسطي ضمن الفترة المسموحة');
      push('boundary', shiftIsoDate(minD, -1), 'قبل الحد الأدنى بيوم واحد');
      push('boundary', minD, 'تاريخ الحد الأدنى بالضبط');
      push('boundary', maxD, 'تاريخ الحد الأقصى بالضبط');
      push('boundary', shiftIsoDate(maxD, 1), 'بعد الحد الأقصى بيوم واحد');
      push('erroneous', '2026-02-30', 'تاريخ غير موجود في التقويم (30 شباط)');
      push('erroneous', '15/06/2026', 'صيغة تاريخ غير مطابقة للمعيار YYYY-MM-DD');
      push(field.required ? 'erroneous' : 'normal', '', field.required ? 'تاريخ فارغ لحقل مطلوب' : 'تاريخ فارغ لحقل اختياري');
      break;
    }

    case 'email': {
      push('normal', 'student@example.edu', 'بريد إلكتروني صحيح الصيغة');
      push('boundary', 'a@b.co', 'أقصر صيغة بريد إلكتروني صالحة');
      push('erroneous', 'student.example.edu', 'يفتقد رمز @');
      push('erroneous', 'student@', 'يفتقد اسم النطاق بعد @');
      push('erroneous', 'student@example', 'يفتقد الامتداد بعد النقطة');
      push('erroneous', 'stu dent@example.com', 'يحتوي على مسافة داخل البريد');
      push(field.required ? 'erroneous' : 'normal', '', field.required ? 'بريد فارغ لحقل مطلوب' : 'بريد فارغ لحقل اختياري');
      break;
    }

    case 'boolean': {
      push('normal', 'نعم', 'قيمة إيجابية صالحة');
      push('normal', 'لا', 'قيمة سلبية صالحة');
      push('erroneous', 'ربما', 'قيمة غير منطقية خارج نعم/لا');
      push(field.required ? 'erroneous' : 'normal', '', field.required ? 'قيمة فارغة لحقل مطلوب' : 'قيمة فارغة لحقل اختياري');
      break;
    }
  }

  return out;
}

export interface PlanSummary {
  total: number;
  byType: Record<CaseType, number>;
  byStatus: Record<CaseStatus, number>;
  executed: number;
  passRate: number;
  hasAllTypes: boolean;
}

/** Aggregate coverage and pass/fail statistics for a list of test cases. */
export function summary(
  cases: readonly { type: CaseType; status?: CaseStatus }[],
): PlanSummary {
  const byType: Record<CaseType, number> = { normal: 0, boundary: 0, erroneous: 0 };
  const byStatus: Record<CaseStatus, number> = { pass: 0, fail: 0, pending: 0 };
  for (const c of cases) {
    byType[c.type] += 1;
    const st = c.status ?? 'pending';
    byStatus[st] += 1;
  }
  const executed = byStatus.pass + byStatus.fail;
  const passRate = executed > 0 ? Math.round((byStatus.pass / executed) * 100) : 0;
  return {
    total: cases.length,
    byType,
    byStatus,
    executed,
    passRate,
    hasAllTypes: byType.normal > 0 && byType.boundary > 0 && byType.erroneous > 0,
  };
}

const STATUS_AR: Record<CaseStatus, string> = {
  pending: 'لم يُنفّذ',
  pass: 'ناجح (Pass)',
  fail: 'فاشل (Fail)',
};

/** Format test cases as CSV rows suitable for downloadCsv. */
export function toCsvRows(cases: readonly TestCaseRecord[]): (string | number)[][] {
  const header = [
    'رقم الحالة',
    'الحقل',
    'نوع الاختبار',
    'بيانات الإدخال',
    'سبب الاختيار',
    'النتيجة المتوقعة',
    'النتيجة الفعلية',
    'الحالة',
    'ملاحظة الإصلاح',
    'تاريخ إعادة الاختبار',
  ];
  const rows = cases.map((c, idx) => [
    `TC-${String(idx + 1).padStart(2, '0')}`,
    c.fieldName ?? 'عام',
    CASE_TYPE_LABELS[c.type].ar,
    c.value === '' ? '(فارغ)' : c.value,
    c.reason,
    c.expected,
    c.actual,
    STATUS_AR[c.status],
    c.fixNote,
    c.retestDate,
  ]);
  return [header, ...rows];
}

// ============================================================
// Three Ready BTEC Examples
// ============================================================

export interface TestPlanPreset {
  id: string;
  title: string;
  description: string;
  fields: FieldSpec[];
}

export const READY_EXAMPLES: readonly TestPlanPreset[] = [
  {
    id: 'ex-register',
    title: 'نموذج تسجيل طالب',
    description: 'نموذج تسجيل في ناد مدرسي يتحقق من الاسم والبريد والعمر والصف وموافقة ولي الأمر.',
    fields: [
      { id: 'f-name', name: 'الاسم الكامل', kind: 'text', required: true, minLength: 3, maxLength: 30 },
      { id: 'f-age', name: 'العمر', kind: 'integer', required: true, min: 14, max: 18 },
      { id: 'f-email', name: 'البريد الإلكتروني', kind: 'email', required: true },
      { id: 'f-grade', name: 'المسار الدراسي', kind: 'choice', required: true, allowedValues: ['تكنولوجيا المعلومات', 'الفن والتصميم', 'الهندسة'] },
      { id: 'f-consent', name: 'موافقة ولي الأمر', kind: 'boolean', required: true },
    ],
  },
  {
    id: 'ex-discount',
    title: 'حاسبة خصم متجر',
    description: 'حاسبة أسعار تتحقق من سعر القطعة والكمية ونسبة الخصم وعضوية العميل.',
    fields: [
      { id: 'f-price', name: 'سعر الوحدة (دينار)', kind: 'decimal', required: true, min: 0.5, max: 1000 },
      { id: 'f-qty', name: 'الكمية', kind: 'integer', required: true, min: 1, max: 50 },
      { id: 'f-disc', name: 'نسبة الخصم (%)', kind: 'integer', required: false, min: 0, max: 50 },
      { id: 'f-member', name: 'عميل مسجل', kind: 'boolean', required: true },
    ],
  },
  {
    id: 'ex-booking',
    title: 'حجز موعد مختبر',
    description: 'نظام حجز لمختبر المدرسة يشمل تاريخ الزيارة وعدد الحضور والغرض والبريد.',
    fields: [
      { id: 'f-date', name: 'تاريخ الموعد', kind: 'date', required: true, minDate: '2026-09-01', maxDate: '2026-12-31' },
      { id: 'f-visitors', name: 'عدد الطلبة', kind: 'integer', required: true, min: 1, max: 6 },
      { id: 'f-purpose', name: 'نوع النشاط', kind: 'choice', required: true, allowedValues: ['مشروع BTEC', 'تدريب شبكات', 'طباعة ثلاثية'] },
      { id: 'f-contact', name: 'بريد التأكيد', kind: 'email', required: true },
    ],
  },
];

export function buildRecordsFromFields(fields: readonly FieldSpec[]): TestCaseRecord[] {
  return fields.flatMap((f) =>
    generateCases(f).map((c) => ({
      ...c,
      actual: '',
      status: 'pending' as CaseStatus,
      fixNote: '',
      retestDate: '',
    })),
  );
}
