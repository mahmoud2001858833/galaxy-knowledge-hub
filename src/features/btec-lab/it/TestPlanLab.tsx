import React, { useMemo, useState } from 'react';
import { Download, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { downloadCsv } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  buildRecordsFromFields,
  CASE_TYPE_LABELS,
  CaseStatus,
  CaseType,
  FIELD_KIND_LABELS,
  FieldKind,
  FieldSpec,
  READY_EXAMPLES,
  summary,
  TestCaseRecord,
  toCsvRows,
} from './test-plan';
import TestBugLab from './TestBugLab';
import TestFieldsEditor from './TestFieldsEditor';
import TestReferenceQuiz from './TestReferenceQuiz';

interface StoredTestPlan {
  planTitle: string;
  fields: FieldSpec[];
  cases: TestCaseRecord[];
}

const DEFAULT_PRESET = READY_EXAMPLES[0];

const makeInitialPlan = (): StoredTestPlan => ({
  planTitle: `خطة اختبار: ${DEFAULT_PRESET.title}`,
  fields: DEFAULT_PRESET.fields.map((f) => ({ ...f, allowedValues: f.allowedValues ? [...f.allowedValues] : undefined })),
  cases: buildRecordsFromFields(DEFAULT_PRESET.fields),
});

const VALID_KINDS = new Set<string>(Object.keys(FIELD_KIND_LABELS));
const VALID_TYPES = new Set<string>(['normal', 'boundary', 'erroneous']);
const VALID_STATUS = new Set<string>(['pending', 'pass', 'fail']);

function parsePlan(raw: unknown): StoredTestPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.fields) || !Array.isArray(obj.cases)) return null;
  const fields: FieldSpec[] = [];
  for (const item of obj.fields) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Record<string, unknown>;
    if (typeof f.id !== 'string' || typeof f.name !== 'string') continue;
    fields.push({
      id: f.id,
      name: f.name.slice(0, 80),
      kind: VALID_KINDS.has(String(f.kind)) ? (f.kind as FieldKind) : 'text',
      required: Boolean(f.required),
      min: typeof f.min === 'number' && Number.isFinite(f.min) ? f.min : undefined,
      max: typeof f.max === 'number' && Number.isFinite(f.max) ? f.max : undefined,
      minLength: typeof f.minLength === 'number' && Number.isFinite(f.minLength) ? f.minLength : undefined,
      maxLength: typeof f.maxLength === 'number' && Number.isFinite(f.maxLength) ? f.maxLength : undefined,
      minDate: typeof f.minDate === 'string' ? f.minDate : undefined,
      maxDate: typeof f.maxDate === 'string' ? f.maxDate : undefined,
      allowedValues: Array.isArray(f.allowedValues)
        ? f.allowedValues.filter((x): x is string => typeof x === 'string')
        : undefined,
    });
  }
  const cases: TestCaseRecord[] = [];
  for (const item of obj.cases) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    if (typeof c.id !== 'string') continue;
    cases.push({
      id: c.id,
      fieldId: typeof c.fieldId === 'string' ? c.fieldId : undefined,
      fieldName: typeof c.fieldName === 'string' ? c.fieldName : 'عام',
      type: VALID_TYPES.has(String(c.type)) ? (c.type as CaseType) : 'normal',
      value: typeof c.value === 'string' ? c.value : '',
      reason: typeof c.reason === 'string' ? c.reason : '',
      expected: typeof c.expected === 'string' ? c.expected : '',
      actual: typeof c.actual === 'string' ? c.actual : '',
      status: VALID_STATUS.has(String(c.status)) ? (c.status as CaseStatus) : 'pending',
      fixNote: typeof c.fixNote === 'string' ? c.fixNote : '',
      retestDate: typeof c.retestDate === 'string' ? c.retestDate : '',
    });
  }
  return {
    planTitle: typeof obj.planTitle === 'string' ? obj.planTitle.slice(0, 120) : 'خطة اختبار البرنامج',
    fields,
    cases,
  };
}

const TYPE_BADGE: Record<CaseType, string> = {
  normal: 'border-success/40 bg-success/10 text-success',
  boundary: 'border-gold/50 bg-gold/20 text-gold-foreground',
  erroneous: 'border-destructive/40 bg-destructive/10 text-destructive',
};

const TestPlanLab: React.FC = () => {
  const [plan, setPlan] = useStored<StoredTestPlan>('test-plan', makeInitialPlan, parsePlan);
  const [tab, setTab] = useState<'planner' | 'bugs' | 'ref'>('planner');
  const [typeFilter, setTypeFilter] = useState<'all' | CaseType>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => summary(plan.cases), [plan.cases]);
  const visibleCases = useMemo(
    () => (typeFilter === 'all' ? plan.cases : plan.cases.filter((c) => c.type === typeFilter)),
    [plan.cases, typeFilter],
  );

  const loadPreset = (presetId: string) => {
    const preset = READY_EXAMPLES.find((p) => p.id === presetId);
    if (!preset) return;
    setPlan({
      planTitle: `خطة اختبار: ${preset.title}`,
      fields: preset.fields.map((f) => ({ ...f, allowedValues: f.allowedValues ? [...f.allowedValues] : undefined })),
      cases: buildRecordsFromFields(preset.fields),
    });
  };

  const addField = () => {
    const nextField: FieldSpec = {
      id: `f-${Date.now()}`,
      name: `حقل ${plan.fields.length + 1}`,
      kind: 'integer',
      required: true,
      min: 1,
      max: 100,
    };
    setPlan((p) => ({ ...p, fields: [...p.fields, nextField] }));
  };

  const updateField = (id: string, patch: Partial<FieldSpec>) => {
    setPlan((p) => ({
      ...p,
      fields: p.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const removeField = (id: string) => {
    setPlan((p) => ({ ...p, fields: p.fields.filter((f) => f.id !== id) }));
  };

  const regenerateAllCases = () => {
    setPlan((p) => ({ ...p, cases: buildRecordsFromFields(p.fields) }));
  };

  const addManualCase = () => {
    const firstField = plan.fields[0];
    const rec: TestCaseRecord = {
      id: `tc-manual-${Date.now()}`,
      fieldId: firstField?.id,
      fieldName: firstField?.name ?? 'عام',
      type: 'normal',
      value: '',
      reason: 'حالة مضافة يدويا',
      expected: 'مقبول',
      actual: '',
      status: 'pending',
      fixNote: '',
      retestDate: '',
    };
    setPlan((p) => ({ ...p, cases: [rec, ...p.cases] }));
  };

  const updateCase = (id: string, patch: Partial<TestCaseRecord>) => {
    setPlan((p) => ({
      ...p,
      cases: p.cases.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const removeCase = (id: string) => {
    setPlan((p) => ({ ...p, cases: p.cases.filter((c) => c.id !== id) }));
  };

  return (
    <div className="space-y-5">
      <div className="space-y-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LabChoice
            label="اختر قسم أداة خطة الاختبار"
            value={tab}
            onChange={setTab}
            options={[
              { id: 'planner', label: `مولّد وخطة الاختبار (${plan.cases.length})` },
              { id: 'bugs', label: 'مختبر الأخطاء (6 برامج)' },
              { id: 'ref', label: 'المرجع والاختبار القصير (8 أسئلة)' },
            ]}
          />
          {tab === 'planner' && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => downloadCsv(toCsvRows(plan.cases), 'test-plan.csv')}
                className="gap-1.5"
              >
                <Download className="h-4 w-4" />
                تصدير CSV
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => window.print()} className="gap-1.5">
                <Printer className="h-4 w-4" />
                طباعة الخطة
              </Button>
            </div>
          )}
        </div>

        {tab === 'planner' && (
          <div className="space-y-5">
            <div className="rounded-3xl border border-border bg-card p-4 space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-[220px] flex-1">
                  <label htmlFor="tp-title" className="text-xs font-bold text-muted-foreground">
                    عنوان خطة الاختبار (Test Plan Title)
                  </label>
                  <input
                    id="tp-title"
                    type="text"
                    value={plan.planTitle}
                    onChange={(e) => setPlan((p) => ({ ...p, planTitle: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                {!confirmReset ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
                    <RotateCcw className="h-4 w-4" />
                    ابدأ من جديد
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs">
                    <span className="font-bold text-destructive">استعادة المثال الافتراضي؟</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        setPlan(makeInitialPlan());
                        setConfirmReset(false);
                      }}
                    >
                      تأكيد
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                      إلغاء
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="font-bold text-muted-foreground">أمثلة جاهزة:</span>
                {READY_EXAMPLES.map((ex) => (
                  <Button key={ex.id} type="button" size="sm" variant="outline" onClick={() => loadPreset(ex.id)}>
                    {ex.title}
                  </Button>
                ))}
              </div>
            </div>

            <LabReadouts
              items={[
                { label: 'إجمالي الحالات', value: String(stats.total), tone: 'primary' },
                { label: 'عادي / حدّي / خاطئ', value: `${stats.byType.normal} / ${stats.byType.boundary} / ${stats.byType.erroneous}`, tone: 'gold' },
                { label: 'ناجح / فاشل', value: `${stats.byStatus.pass} / ${stats.byStatus.fail}`, tone: stats.byStatus.fail > 0 ? 'destructive' : 'success' },
                { label: 'نسبة النجاح (المنفّذ)', value: stats.executed ? `${stats.passRate}%` : '—', tone: 'warning' },
              ]}
            />

            <TestFieldsEditor
              fields={plan.fields}
              onAddField={addField}
              onUpdateField={updateField}
              onRemoveField={removeField}
              onRegenerate={regenerateAllCases}
            />

            <LabPanel title="2. جدول حالات الاختبار وتسجيل النتائج (Test Plan & Execution Log)">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <LabChoice
                    label="تصفية حالات الاختبار حسب النوع"
                    value={typeFilter}
                    onChange={setTypeFilter}
                    options={[
                      { id: 'all', label: `الكل (${plan.cases.length})` },
                      { id: 'normal', label: `عادي (${stats.byType.normal})` },
                      { id: 'boundary', label: `حدّي (${stats.byType.boundary})` },
                      { id: 'erroneous', label: `خاطئ (${stats.byType.erroneous})` },
                    ]}
                  />
                  <Button type="button" size="sm" variant="outline" onClick={addManualCase} className="gap-1.5">
                    <Plus className="h-4 w-4" />
                    إضافة حالة يدويا
                  </Button>
                </div>

                {!stats.hasAllTypes && plan.cases.length > 0 && (
                  <div className="rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-xs font-bold text-foreground">
                    ملاحظة تغطية: خطة الاختبار الجيدة تشمل الأنواع الثلاثة معا (عادي وحدّي وخاطئ).
                  </div>
                )}

                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-right text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 px-1.5">#</th>
                        <th className="py-2 px-1.5">الحقل</th>
                        <th className="py-2 px-1.5">النوع</th>
                        <th className="py-2 px-1.5">المدخل</th>
                        <th className="py-2 px-1.5">المتوقع</th>
                        <th className="py-2 px-1.5">النتيجة الفعلية</th>
                        <th className="py-2 px-1.5">الحالة</th>
                        <th className="py-2 px-1.5">ملاحظة الإصلاح</th>
                        <th className="py-2 px-1.5">إعادة الاختبار</th>
                        <th className="py-2 px-1.5"><span className="sr-only">حذف</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleCases.map((c, i) => (
                        <tr key={c.id} className="border-b border-border/60 align-top last:border-0">
                          <td className="py-2 px-1.5 font-mono font-bold text-muted-foreground" dir="ltr">
                            TC-{String(i + 1).padStart(2, '0')}
                          </td>
                          <td className="py-2 px-1.5 font-bold text-foreground">{c.fieldName ?? 'عام'}</td>
                          <td className="py-2 px-1.5">
                            <select
                              aria-label={`نوع الحالة ${i + 1}`}
                              value={c.type}
                              onChange={(e) => updateCase(c.id, { type: e.target.value as CaseType })}
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${TYPE_BADGE[c.type]}`}
                            >
                              {(['normal', 'boundary', 'erroneous'] as const).map((t) => (
                                <option key={t} value={t}>{CASE_TYPE_LABELS[t].ar}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-1.5">
                            <input
                              type="text"
                              aria-label={`بيانات الإدخال للحالة ${i + 1}`}
                              value={c.value}
                              onChange={(e) => updateCase(c.id, { value: e.target.value })}
                              placeholder="(فارغ)"
                              dir="auto"
                              className="w-28 rounded-lg border border-input bg-background px-2 py-1 font-mono text-foreground"
                            />
                            <div className="mt-0.5 max-w-[140px] text-[10px] text-muted-foreground">{c.reason}</div>
                          </td>
                          <td className="py-2 px-1.5">
                            <input
                              type="text"
                              aria-label={`النتيجة المتوقعة للحالة ${i + 1}`}
                              value={c.expected}
                              onChange={(e) => updateCase(c.id, { expected: e.target.value })}
                              className="w-44 rounded-lg border border-input bg-background px-2 py-1 text-foreground"
                            />
                          </td>
                          <td className="py-2 px-1.5">
                            <input
                              type="text"
                              aria-label={`النتيجة الفعلية للحالة ${i + 1}`}
                              value={c.actual}
                              onChange={(e) => updateCase(c.id, { actual: e.target.value })}
                              placeholder="سجّل ما ظهر..."
                              className="w-36 rounded-lg border border-input bg-background px-2 py-1 text-foreground"
                            />
                          </td>
                          <td className="py-2 px-1.5">
                            <select
                              aria-label={`حالة النجاح للحالة ${i + 1}`}
                              value={c.status}
                              onChange={(e) => updateCase(c.id, { status: e.target.value as CaseStatus })}
                              className={`rounded-lg border px-2 py-1 font-bold ${
                                c.status === 'pass'
                                  ? 'border-success/50 bg-success/10 text-success'
                                  : c.status === 'fail'
                                    ? 'border-destructive/50 bg-destructive/10 text-destructive'
                                    : 'border-input bg-background text-muted-foreground'
                              }`}
                            >
                              <option value="pending">قيد الانتظار</option>
                              <option value="pass">ناجح ✓</option>
                              <option value="fail">فاشل ✗</option>
                            </select>
                          </td>
                          <td className="py-2 px-1.5">
                            <input
                              type="text"
                              aria-label={`ملاحظة الإصلاح للحالة ${i + 1}`}
                              value={c.fixNote}
                              onChange={(e) => updateCase(c.id, { fixNote: e.target.value })}
                              placeholder="عند الفشل..."
                              className="w-32 rounded-lg border border-input bg-background px-2 py-1 text-foreground"
                            />
                          </td>
                          <td className="py-2 px-1.5">
                            <input
                              type="date"
                              aria-label={`تاريخ إعادة الاختبار للحالة ${i + 1}`}
                              value={c.retestDate}
                              onChange={(e) => updateCase(c.id, { retestDate: e.target.value })}
                              dir="ltr"
                              className="rounded-lg border border-input bg-background px-1.5 py-1 font-mono text-foreground"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={`حذف الحالة ${i + 1}`}
                              onClick={() => removeCase(c.id)}
                              className="h-7 w-7 text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </LabPanel>
          </div>
        )}

        {tab === 'bugs' && <TestBugLab />}
        {tab === 'ref' && <TestReferenceQuiz />}
      </div>

      {/* Print-only report */}
      <section className="print-sheet hidden print:block space-y-4 p-4 text-foreground" aria-label="نسخة الطباعة لخطة الاختبار">
        <div className="border-b border-border pb-3">
          <h2 className="text-xl font-black">{plan.planTitle}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            إجمالي الحالات: {stats.total} (عادي: {stats.byType.normal} · حدّي: {stats.byType.boundary} · خاطئ: {stats.byType.erroneous}) · ناجح: {stats.byStatus.pass} · فاشل: {stats.byStatus.fail}
          </p>
        </div>
        <table className="w-full border-collapse text-right text-[11px]">
          <thead>
            <tr className="border-b border-border">
              <th className="py-1 px-1">#</th>
              <th className="py-1 px-1">الحقل</th>
              <th className="py-1 px-1">النوع</th>
              <th className="py-1 px-1">المدخل</th>
              <th className="py-1 px-1">المتوقع</th>
              <th className="py-1 px-1">الفعلي</th>
              <th className="py-1 px-1">الحالة</th>
              <th className="py-1 px-1">الإصلاح وإعادة الاختبار</th>
            </tr>
          </thead>
          <tbody>
            {plan.cases.map((c, i) => (
              <tr key={c.id} className="border-b border-border/60">
                <td className="py-1 px-1 font-mono">TC-{String(i + 1).padStart(2, '0')}</td>
                <td className="py-1 px-1 font-bold">{c.fieldName ?? 'عام'}</td>
                <td className="py-1 px-1">{CASE_TYPE_LABELS[c.type].ar}</td>
                <td className="py-1 px-1 font-mono">{c.value === '' ? '(فارغ)' : c.value}</td>
                <td className="py-1 px-1">{c.expected}</td>
                <td className="py-1 px-1">{c.actual || '—'}</td>
                <td className="py-1 px-1">{c.status === 'pass' ? 'ناجح' : c.status === 'fail' ? 'فاشل' : 'قيد الانتظار'}</td>
                <td className="py-1 px-1">{c.fixNote} {c.retestDate ? `(${c.retestDate})` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export default TestPlanLab;
