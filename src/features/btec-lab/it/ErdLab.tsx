import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  GitFork,
  Link2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import { downloadCsv, downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import { ErdCanvas } from './erd-canvas';
import {
  buildDataDictionary,
  resolveManyToMany,
  sampleModels,
  toSql,
  validateModel,
} from './erd-model';
import type { Field, FieldDataType, Model, RelationKind } from './erd-model';
import { ErdNormalisePanel } from './erd-normalise-panel';

type ErdTab = 'design' | 'sql' | 'dictionary' | 'normalise';
type SqlDialect = 'sqlite' | 'mysql';

const FIELD_TYPES: FieldDataType[] = ['INT', 'VARCHAR', 'TEXT', 'DECIMAL', 'DATE', 'BOOLEAN'];

const DEFAULT_MODEL: Model = sampleModels[0].model;

function parseStoredModel(raw: unknown): Model | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<Model>;
  if (!Array.isArray(o.tables) || !Array.isArray(o.relations)) return null;
  return { tables: o.tables, relations: o.relations };
}

function nextId(prefix: string, existing: string[]): string {
  const set = new Set(existing);
  let n = existing.length + 1;
  while (set.has(`${prefix}_${n}`)) n++;
  return `${prefix}_${n}`;
}

const ErdLab: React.FC = () => {
  const [model, setModel] = useStored<Model>('erd', DEFAULT_MODEL, parseStoredModel);
  const [tab, setTab] = useState<ErdTab>('design');
  const [dialect, setDialect] = useState<SqlDialect>('sqlite');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(model.tables[0]?.id ?? null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // New relation form state
  const [relFrom, setRelFrom] = useState<string>(model.tables[0]?.id ?? '');
  const [relTo, setRelTo] = useState<string>(model.tables[1]?.id ?? model.tables[0]?.id ?? '');
  const [relKind, setRelKind] = useState<RelationKind>('1-n');
  const [relRequired, setRelRequired] = useState<boolean>(true);

  const effectiveSelectedId = model.tables.some((t) => t.id === selectedTableId)
    ? selectedTableId
    : (model.tables[0]?.id ?? null);
  const selectedTable = model.tables.find((t) => t.id === effectiveSelectedId) ?? null;

  const effectiveRelFrom = model.tables.some((t) => t.id === relFrom) ? relFrom : (model.tables[0]?.id ?? '');
  const effectiveRelTo = model.tables.some((t) => t.id === relTo)
    ? relTo
    : (model.tables.find((t) => t.id !== effectiveRelFrom)?.id ?? model.tables[0]?.id ?? '');

  const issues = useMemo(() => validateModel(model), [model]);
  const errorTableIds = useMemo(
    () => new Set(issues.filter((i) => i.level === 'error' && i.tableId).map((i) => i.tableId!)),
    [issues],
  );
  const warningTableIds = useMemo(
    () => new Set(issues.filter((i) => i.level === 'warning' && i.tableId).map((i) => i.tableId!)),
    [issues],
  );

  const sqlText = useMemo(() => toSql(model, dialect), [model, dialect]);
  const dictionary = useMemo(() => buildDataDictionary(model), [model]);

  const handleLoadSample = (m: Model, title: string) => {
    setModel(m);
    setSelectedTableId(m.tables[0]?.id ?? null);
    setStatusMsg(`تم تحميل نموذج: ${title}`);
  };

  const handleAddTable = () => {
    const id = nextId('t', model.tables.map((t) => t.id));
    const num = model.tables.length + 1;
    const newTable = {
      id,
      name: `table_${num}`,
      x: 50 + ((num - 1) % 3) * 240,
      y: 60 + Math.floor((num - 1) / 3) * 190,
      fields: [
        { id: `${id}_f1`, name: `table_${num}_id`, type: 'INT', pk: true, required: true, unique: true },
        { id: `${id}_f2`, name: 'name', type: 'VARCHAR', pk: false, required: true, unique: false },
      ],
    };
    setModel((prev) => ({ ...prev, tables: [...prev.tables, newTable] }));
    setSelectedTableId(id);
    setStatusMsg(`أُضيف جدول جديد: ${newTable.name}`);
  };

  const handleDeleteTable = (id: string) => {
    setModel((prev) => ({
      tables: prev.tables.filter((t) => t.id !== id),
      relations: prev.relations.filter((r) => r.from !== id && r.to !== id),
    }));
    setStatusMsg('تم حذف الجدول والعلاقات المرتبطة به.');
  };

  const handleMoveTable = (id: string, x: number, y: number) => {
    setModel((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === id ? { ...t, x, y } : t)),
    }));
  };

  const updateSelectedTable = (updater: (t: Model['tables'][number]) => Model['tables'][number]) => {
    if (!effectiveSelectedId) return;
    setModel((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === effectiveSelectedId ? updater(t) : t)),
    }));
  };

  const handleAddField = () => {
    if (!selectedTable) return;
    const fId = nextId('f', selectedTable.fields.map((f) => f.id));
    const newField: Field = {
      id: fId,
      name: `field_${selectedTable.fields.length + 1}`,
      type: 'VARCHAR',
      pk: false,
      required: false,
      unique: false,
    };
    updateSelectedTable((t) => ({ ...t, fields: [...t.fields, newField] }));
  };

  const handleUpdateField = (fieldId: string, patch: Partial<Field>) => {
    updateSelectedTable((t) => ({
      ...t,
      fields: t.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    }));
  };

  const handleDeleteField = (fieldId: string) => {
    updateSelectedTable((t) => ({
      ...t,
      fields: t.fields.filter((f) => f.id !== fieldId),
    }));
  };

  const handleAddRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveRelFrom || !effectiveRelTo) return;
    if (effectiveRelFrom === effectiveRelTo) {
      setStatusMsg('اختر جدولين مختلفين لإنشاء علاقة.');
      return;
    }
    const rId = nextId('r', model.relations.map((r) => r.id));
    setModel((prev) => ({
      ...prev,
      relations: [...prev.relations, { id: rId, from: effectiveRelFrom, to: effectiveRelTo, kind: relKind, required: relRequired }],
    }));
    setStatusMsg('أُضيفت العلاقة بين الجدولين.');
  };

  const handleDeleteRelation = (relId: string) => {
    setModel((prev) => ({ ...prev, relations: prev.relations.filter((r) => r.id !== relId) }));
  };

  const handleResolveNm = (relId: string) => {
    const next = resolveManyToMany(model, relId);
    setModel(next);
    const created = next.tables[next.tables.length - 1];
    if (created) setSelectedTableId(created.id);
    setStatusMsg('تم فك علاقة متعدد إلى متعدد بإنشاء جدول وسيط بمفتاح مركب.');
  };

  const handleCopySql = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(sqlText).then(() => {
        setCopiedSql(true);
        window.setTimeout(() => setCopiedSql(false), 2000);
      }).catch(() => {});
    }
  };

  const handleExportDictionaryCsv = () => {
    const rows: (string | number)[][] = [
      ['الجدول', 'الحقل', 'النوع', 'المفتاح', 'إلزامي', 'فريد', 'ملاحظات'],
      ...dictionary.map((d) => [d.table, d.field, d.type, d.key, d.required, d.unique, d.notes]),
    ];
    downloadCsv(rows, 'data-dictionary.csv');
  };

  const handleReset = () => {
    setModel(DEFAULT_MODEL);
    setSelectedTableId(DEFAULT_MODEL.tables[0]?.id ?? null);
    setConfirmReset(false);
    setStatusMsg('تمت إعادة المخطط إلى نموذج مكتبة المدرسة.');
  };

  const tableNameById = (id: string) => model.tables.find((t) => t.id === id)?.name ?? id;

  return (
    <div className="space-y-4">
      {/* Top Bar: Presets + Mode Switch + Reset */}
      <LabPanel className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {sampleModels.map((s) => (
              <Button
                key={s.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleLoadSample(s.model, s.title)}
              >
                {s.title}
              </Button>
            ))}
            <Button type="button" size="sm" onClick={handleAddTable} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" /> أضف جدولا
            </Button>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" /> ابدأ من جديد
          </Button>
        </div>

        {confirmReset && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warning/50 bg-warning/10 p-3 text-xs">
            <span className="font-bold text-foreground">هل تريد مسح المخطط الحالي والعودة إلى نموذج مكتبة المدرسة؟</span>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="destructive" onClick={handleReset}>نعم، ابدأ من جديد</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>إلغاء</Button>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <LabChoice
            label="أقسام مصمّم قواعد البيانات"
            value={tab}
            onChange={(v) => setTab(v as ErdTab)}
            options={[
              { id: 'design', label: 'المخطط (ERD)' },
              { id: 'sql', label: 'شيفرة SQL' },
              { id: 'dictionary', label: 'قاموس البيانات' },
              { id: 'normalise', label: 'تدريب على التطبيع (6)' },
            ]}
          />
          {statusMsg && (
            <span aria-live="polite" className="text-xs font-bold text-primary">
              {statusMsg}
            </span>
          )}
        </div>
      </LabPanel>

      {/* DESIGN MODE */}
      {tab === 'design' && (
        <LabLayout
          controls={
            <>
              {/* Table & Field Editor */}
              <LabPanel title={selectedTable ? `تحرير الجدول: ${selectedTable.name}` : 'تحرير الجدول'}>
                {selectedTable ? (
                  <div className="space-y-3">
                    <div className="flex items-end gap-2">
                      <div className="flex-1 space-y-1">
                        <label htmlFor="erd-table-name" className="block text-xs font-bold text-foreground">اسم الجدول (Table Name)</label>
                        <input
                          id="erd-table-name"
                          type="text"
                          dir="ltr"
                          value={selectedTable.name}
                          onChange={(e) => updateSelectedTable((t) => ({ ...t, name: e.target.value }))}
                          className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteTable(selectedTable.id)}
                        aria-label={`حذف الجدول ${selectedTable.name}`}
                        className="text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {/* Keyboard-accessible position buttons */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-2.5 py-1.5">
                      <span className="text-[11px] font-bold text-muted-foreground">موضع الجدول</span>
                      <div className="flex items-center gap-1">
                        <Button type="button" size="sm" variant="outline" onClick={() => handleMoveTable(selectedTable.id, selectedTable.x - 24, selectedTable.y)} aria-label="تحريك الجدول يسارا">
                          <ArrowLeft className="h-3 w-3" />
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => handleMoveTable(selectedTable.id, selectedTable.x + 24, selectedTable.y)} aria-label="تحريك الجدول يمينا">
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => handleMoveTable(selectedTable.id, selectedTable.x, selectedTable.y - 24)} aria-label="تحريك الجدول لأعلى">
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => handleMoveTable(selectedTable.id, selectedTable.x, selectedTable.y + 24)} aria-label="تحريك الجدول لأسفل">
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    {/* Fields list */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-foreground">الحقول (Fields)</span>
                        <Button type="button" size="sm" variant="outline" onClick={handleAddField} className="gap-1 text-xs">
                          <Plus className="h-3 w-3" /> حقل جديد
                        </Button>
                      </div>

                      <div className="max-h-[260px] space-y-2 overflow-y-auto pe-1">
                        {selectedTable.fields.map((f) => (
                          <div key={f.id} className="space-y-1.5 rounded-xl border border-border bg-background p-2">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                dir="ltr"
                                aria-label="اسم الحقل"
                                value={f.name}
                                onChange={(e) => handleUpdateField(f.id, { name: e.target.value })}
                                className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              />
                              <select
                                aria-label="نوع بيانات الحقل"
                                value={f.type}
                                onChange={(e) => handleUpdateField(f.id, { type: e.target.value })}
                                className="rounded-lg border border-border bg-card px-1.5 py-1 font-mono text-[11px] text-foreground"
                              >
                                {FIELD_TYPES.map((tp) => <option key={tp} value={tp}>{tp}</option>)}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleDeleteField(f.id)}
                                aria-label={`حذف الحقل ${f.name}`}
                                className="rounded-lg p-1 text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-muted-foreground">
                              <label className="inline-flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={f.pk}
                                  onChange={(e) => handleUpdateField(f.id, { pk: e.target.checked, required: e.target.checked ? true : f.required })}
                                  className="h-3.5 w-3.5 accent-primary"
                                />
                                مفتاح أساسي (PK)
                              </label>
                              <label className="inline-flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={f.required}
                                  onChange={(e) => handleUpdateField(f.id, { required: e.target.checked })}
                                  className="h-3.5 w-3.5 accent-primary"
                                />
                                إلزامي
                              </label>
                              <label className="inline-flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={f.unique}
                                  onChange={(e) => handleUpdateField(f.id, { unique: e.target.checked })}
                                  className="h-3.5 w-3.5 accent-primary"
                                />
                                فريد
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">اختر جدولا من اللوحة أو أضف جدولا جديدا لتعديل حقوله.</p>
                )}
              </LabPanel>

              {/* Relations Builder */}
              <LabPanel title="العلاقات (Relationships)">
                <form onSubmit={handleAddRelation} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="erd-rel-from" className="block text-[11px] font-bold text-muted-foreground">من جدول (الطرف 1)</label>
                      <select
                        id="erd-rel-from"
                        value={effectiveRelFrom}
                        onChange={(e) => setRelFrom(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-2 py-1.5 font-mono text-xs text-foreground"
                      >
                        {model.tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="erd-rel-to" className="block text-[11px] font-bold text-muted-foreground">إلى جدول (الطرف 2)</label>
                      <select
                        id="erd-rel-to"
                        value={effectiveRelTo}
                        onChange={(e) => setRelTo(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-2 py-1.5 font-mono text-xs text-foreground"
                      >
                        {model.tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <LabChoice
                      label="نوع العلاقة"
                      value={relKind}
                      onChange={(v) => setRelKind(v as RelationKind)}
                      options={[
                        { id: '1-1', label: '1:1' },
                        { id: '1-n', label: '1:N' },
                        { id: 'n-m', label: 'N:M' },
                      ]}
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <input
                        type="checkbox"
                        checked={relRequired}
                        onChange={(e) => setRelRequired(e.target.checked)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      إلزامية
                    </label>
                  </div>

                  <Button type="submit" size="sm" variant="outline" disabled={model.tables.length < 2} className="w-full gap-1.5">
                    <Link2 className="h-3.5 w-3.5" /> اربط الجدولين
                  </Button>
                </form>

                {model.relations.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-border pt-3">
                    {model.relations.map((rel) => (
                      <div key={rel.id} className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs">
                        <span className="font-mono font-bold text-foreground" dir="ltr">
                          {tableNameById(rel.from)} ({rel.kind.toUpperCase()}) {tableNameById(rel.to)}
                        </span>
                        <div className="flex items-center gap-1">
                          {rel.kind === 'n-m' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleResolveNm(rel.id)}
                              className="h-7 gap-1 px-2 text-[11px] text-warning"
                            >
                              <GitFork className="h-3 w-3" /> فك بجدول وسيط
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteRelation(rel.id)}
                            aria-label="حذف العلاقة"
                            className="rounded p-1 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </LabPanel>
            </>
          }
          stage={
            <div className="p-3 sm:p-4">
              <ErdCanvas
                model={model}
                selectedTableId={effectiveSelectedId}
                errorTableIds={errorTableIds}
                warningTableIds={warningTableIds}
                onSelectTable={setSelectedTableId}
                onMoveTable={handleMoveTable}
              />
            </div>
          }
          footer={
            <LabPanel title={`فحص التصميم المباشر (${issues.length === 0 ? 'سليم' : `${issues.length} ملاحظة`})`}>
              {issues.length === 0 ? (
                <div className="flex items-center gap-2 text-xs font-bold text-success">
                  <CheckCircle2 className="h-4 w-4" /> لم تُكتشف أخطاء أو تحذيرات في تصميم المخطط الحالي.
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {issues.map((issue, idx) => (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => issue.tableId && setSelectedTableId(issue.tableId)}
                        disabled={!issue.tableId}
                        className={cn(
                          'flex w-full items-start gap-2 rounded-xl border p-2.5 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          issue.level === 'error'
                            ? 'border-destructive/40 bg-destructive/10 text-destructive'
                            : 'border-warning/40 bg-warning/10 text-foreground',
                          issue.tableId && 'cursor-pointer hover:opacity-90',
                        )}
                      >
                        {issue.level === 'error' ? (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                        )}
                        <span>
                          <strong className="me-1">{issue.level === 'error' ? '[خطأ]' : '[تنبيه]'}</strong>
                          {issue.message}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </LabPanel>
          }
        />
      )}

      {/* SQL OUTPUT MODE */}
      {tab === 'sql' && (
        <LabPanel title="شيفرة SQL المولّدة (مرتبة حسب الاعتماديات)">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <LabChoice
                label="لهجة SQL"
                value={dialect}
                onChange={(v) => setDialect(v as SqlDialect)}
                options={[
                  { id: 'sqlite', label: 'SQLite' },
                  { id: 'mysql', label: 'MySQL' },
                ]}
              />
              <div className="flex items-center gap-1.5">
                <Button type="button" size="sm" variant="outline" onClick={handleCopySql} className="gap-1.5">
                  {copiedSql ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedSql ? 'تم النسخ' : 'نسخ SQL'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => downloadText(sqlText, `schema-${dialect}.sql`, 'text/sql')}
                  className="gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" /> تنزيل .sql
                </Button>
              </div>
            </div>

            <pre
              dir="ltr"
              className="max-h-[440px] overflow-auto rounded-2xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-foreground"
            >
              <code>{sqlText}</code>
            </pre>
          </div>
        </LabPanel>
      )}

      {/* DATA DICTIONARY MODE */}
      {tab === 'dictionary' && (
        <LabPanel title="قاموس البيانات (Data Dictionary)">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                يوثّق قاموس البيانات جميع الجداول والحقول وأنواعها والقيود والمفاتيح، وهو مستند أساسي في ملفات مشاريع قواعد البيانات.
              </p>
              <Button type="button" size="sm" onClick={handleExportDictionaryCsv} className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> تصدير CSV
              </Button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-xs">
                <thead className="bg-muted/70 font-black text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-start">الجدول</th>
                    <th className="px-3 py-2 text-start">الحقل</th>
                    <th className="px-3 py-2 text-start">النوع</th>
                    <th className="px-3 py-2 text-center">المفتاح</th>
                    <th className="px-3 py-2 text-center">إلزامي</th>
                    <th className="px-3 py-2 text-center">فريد</th>
                    <th className="px-3 py-2 text-start">ملاحظات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {dictionary.map((entry, idx) => (
                    <tr key={`${entry.table}-${entry.field}-${idx}`}>
                      <td className="px-3 py-2 font-mono font-bold text-foreground" dir="ltr">{entry.table}</td>
                      <td className="px-3 py-2 font-mono text-foreground" dir="ltr">{entry.field}</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground" dir="ltr">{entry.type}</td>
                      <td className="px-3 py-2 text-center font-mono font-bold text-primary" dir="ltr">{entry.key}</td>
                      <td className="px-3 py-2 text-center text-foreground">{entry.required}</td>
                      <td className="px-3 py-2 text-center text-foreground">{entry.unique}</td>
                      <td className="px-3 py-2 text-muted-foreground">{entry.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </LabPanel>
      )}

      {/* NORMALISATION PRACTICE MODE */}
      {tab === 'normalise' && <ErdNormalisePanel />}
    </div>
  );
};

export default ErdLab;
