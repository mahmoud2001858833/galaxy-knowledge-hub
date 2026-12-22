import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Sparkles, Trash2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { DraftInput, parseNumber } from '../shared/DraftInput';
import { accepts, FIELD_KIND_LABELS, FieldKind, FieldSpec } from './test-plan';

interface TestFieldsEditorProps {
  fields: FieldSpec[];
  onAddField: () => void;
  onUpdateField: (id: string, patch: Partial<FieldSpec>) => void;
  onRemoveField: (id: string) => void;
  onRegenerate: () => void;
}

const parseLength = (least: number) => (raw: string) => {
  const n = parseNumber(raw);
  return n !== null && Number.isInteger(n) && n >= least ? n : null;
};
const parseChoices = (raw: string) => raw.split(/[,،]/).map((x) => x.trim()).filter(Boolean);

const TestFieldsEditor: React.FC<TestFieldsEditorProps> = ({
  fields,
  onAddField,
  onUpdateField,
  onRemoveField,
  onRegenerate,
}) => {
  const [probeFieldId, setProbeFieldId] = useState<string>(fields[0]?.id ?? '');
  const [probeValue, setProbeValue] = useState('');

  const probeField = fields.find((f) => f.id === probeFieldId) ?? fields[0];
  const probeResult = useMemo(
    () => (probeField ? accepts(probeField, probeValue) : null),
    [probeField, probeValue],
  );

  return (
    <LabPanel title="1. تعريف حقول النموذج وقواعد التحقق (Field Specifications)">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            حدّد نوع كل حقل وحدوده الدنيا والعليا، ثم اضغط «ولّد حالات الاختبار» لتوليد حالات القيم العادية والحدّية والخاطئة تلقائيا (BVA + EP).
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={onAddField} className="gap-1.5">
              <Plus className="h-4 w-4" />
              إضافة حقل
            </Button>
            <Button type="button" size="sm" onClick={onRegenerate} className="gap-1.5">
              <Sparkles className="h-4 w-4" />
              ولّد حالات الاختبار
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {fields.map((field) => (
            <div key={field.id} className="min-w-0 rounded-2xl border border-border bg-background p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <label htmlFor={`fn-${field.id}`} className="sr-only">اسم الحقل</label>
                <input
                  id={`fn-${field.id}`}
                  type="text"
                  value={field.name}
                  onChange={(e) => onUpdateField(field.id, { name: e.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-input bg-card px-2.5 py-1.5 font-bold text-foreground"
                />
                <label htmlFor={`fk-${field.id}`} className="sr-only">نوع الحقل</label>
                <select
                  id={`fk-${field.id}`}
                  value={field.kind}
                  onChange={(e) => {
                    const kind = e.target.value as FieldKind;
                    onUpdateField(field.id, {
                      kind,
                      min: kind === 'integer' ? 1 : kind === 'decimal' ? 0 : undefined,
                      max: kind === 'integer' || kind === 'decimal' ? 100 : undefined,
                      minLength: kind === 'text' ? 3 : undefined,
                      maxLength: kind === 'text' ? 25 : undefined,
                      minDate: kind === 'date' ? '2026-01-01' : undefined,
                      maxDate: kind === 'date' ? '2026-12-31' : undefined,
                      allowedValues: kind === 'choice' ? ['خيار 1', 'خيار 2', 'خيار 3'] : undefined,
                    });
                  }}
                  className="rounded-lg border border-input bg-card px-2 py-1.5 text-foreground"
                >
                  {(Object.keys(FIELD_KIND_LABELS) as FieldKind[]).map((k) => (
                    <option key={k} value={k}>{FIELD_KIND_LABELS[k].ar}</option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`حذف حقل ${field.name}`}
                  onClick={() => onRemoveField(field.id)}
                  className="h-8 w-8 text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    onChange={(e) => onUpdateField(field.id, { required: e.target.checked })}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  مطلوب
                </label>

                {(field.kind === 'integer' || field.kind === 'decimal') && (
                  <>
                    <label className="inline-flex items-center gap-1 text-muted-foreground">
                      الأدنى
                      <DraftInput
                        type="number"
                        step={field.kind === 'decimal' ? 0.1 : 1}
                        value={String(field.min ?? 0)}
                        parse={parseNumber}
                        onCommit={(v) => onUpdateField(field.id, { min: v })}
                        dir="ltr"
                        className="w-16 rounded-lg border border-input bg-card px-1.5 py-1 font-mono text-foreground"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1 text-muted-foreground">
                      الأقصى
                      <DraftInput
                        type="number"
                        step={field.kind === 'decimal' ? 0.1 : 1}
                        value={String(field.max ?? 100)}
                        parse={parseNumber}
                        onCommit={(v) => onUpdateField(field.id, { max: v })}
                        dir="ltr"
                        className="w-16 rounded-lg border border-input bg-card px-1.5 py-1 font-mono text-foreground"
                      />
                    </label>
                  </>
                )}

                {field.kind === 'text' && (
                  <>
                    <label className="inline-flex items-center gap-1 text-muted-foreground">
                      أقل طول
                      <DraftInput
                        type="number"
                        min={0}
                        value={String(field.minLength ?? 1)}
                        parse={parseLength(0)}
                        onCommit={(v) => onUpdateField(field.id, { minLength: v })}
                        dir="ltr"
                        className="w-16 rounded-lg border border-input bg-card px-1.5 py-1 font-mono text-foreground"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1 text-muted-foreground">
                      أقصى طول
                      <DraftInput
                        type="number"
                        min={1}
                        value={String(field.maxLength ?? 30)}
                        parse={parseLength(1)}
                        onCommit={(v) => onUpdateField(field.id, { maxLength: v })}
                        dir="ltr"
                        className="w-16 rounded-lg border border-input bg-card px-1.5 py-1 font-mono text-foreground"
                      />
                    </label>
                  </>
                )}

                {field.kind === 'date' && (
                  <>
                    <label className="inline-flex items-center gap-1 text-muted-foreground">
                      من
                      <input
                        type="date"
                        value={field.minDate ?? '2026-01-01'}
                        onChange={(e) => onUpdateField(field.id, { minDate: e.target.value })}
                        dir="ltr"
                        className="rounded-lg border border-input bg-card px-1.5 py-1 font-mono text-foreground"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1 text-muted-foreground">
                      إلى
                      <input
                        type="date"
                        value={field.maxDate ?? '2026-12-31'}
                        onChange={(e) => onUpdateField(field.id, { maxDate: e.target.value })}
                        dir="ltr"
                        className="rounded-lg border border-input bg-card px-1.5 py-1 font-mono text-foreground"
                      />
                    </label>
                  </>
                )}

                {field.kind === 'choice' && (
                  <label className="flex w-full items-center gap-1.5 text-muted-foreground">
                    القيم (بفاصلة):
                    <DraftInput
                      type="text"
                      value={(field.allowedValues ?? []).join('، ')}
                      parse={parseChoices}
                      onCommit={(allowedValues) => onUpdateField(field.id, { allowedValues })}
                      className="min-w-0 flex-1 rounded-lg border border-input bg-card px-2 py-1 text-foreground"
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>

        {probeField && (
          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3.5 space-y-2 text-xs">
            <div className="font-black text-primary">جرّب السلوك المرجعي لأي قيمة فورا</div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="probe-field" className="sr-only">اختر الحقل</label>
              <select
                id="probe-field"
                value={probeField.id}
                onChange={(e) => setProbeFieldId(e.target.value)}
                className="max-w-full rounded-xl border border-input bg-card px-2.5 py-1.5 font-bold text-foreground"
              >
                {fields.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <label htmlFor="probe-val" className="sr-only">أدخل قيمة للفحص</label>
              <input
                id="probe-val"
                type="text"
                value={probeValue}
                onChange={(e) => setProbeValue(e.target.value)}
                placeholder="اكتب قيمة لاختبار قبولها أو رفضها..."
                dir="auto"
                className="min-w-[180px] flex-1 rounded-xl border border-input bg-card px-3 py-1.5 font-mono text-foreground"
              />
              {probeResult && (
                <span
                  aria-live="polite"
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold ${
                    probeResult.ok ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'
                  }`}
                >
                  {probeResult.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                  {probeResult.message}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </LabPanel>
  );
};

export default TestFieldsEditor;
