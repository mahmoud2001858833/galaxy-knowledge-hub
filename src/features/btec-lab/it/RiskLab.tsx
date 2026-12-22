import React, { useMemo, useState } from 'react';
import { BookOpen, Download, Plus, Printer, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { downloadCsv } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  band,
  BAND_LABELS,
  CATEGORY_LABELS,
  clampLevel,
  CONTROL_TYPES,
  ControlType,
  INITIAL_REGISTER,
  LIBRARY,
  LibraryRiskTemplate,
  residualScore,
  RESPONSE_LABELS,
  Risk,
  RiskBand,
  RiskCategory,
  RiskResponse,
  score,
  sortRisks,
  toCsvRows,
} from './risk-model';
import { RiskEditorPanel, RiskLibraryPanel } from './RiskEditorPanel';
import RiskMatrix from './RiskMatrix';
import RiskScenarios from './RiskScenarios';

interface StoredRiskState {
  projectTitle: string;
  risks: Risk[];
}

const DEFAULT_STATE: StoredRiskState = {
  projectTitle: 'سجل مخاطر مشروع مختبر تكنولوجيا المعلومات',
  risks: INITIAL_REGISTER,
};

const VALID_CATS = new Set<string>(Object.keys(CATEGORY_LABELS));
const VALID_RESP = new Set<string>(Object.keys(RESPONSE_LABELS));
const VALID_CT = new Set<string>(Object.keys(CONTROL_TYPES));

function parseRiskState(raw: unknown): StoredRiskState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.risks)) return null;
  const risks: Risk[] = [];
  for (const item of obj.risks) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.title !== 'string') continue;
    risks.push({
      id: r.id,
      title: r.title.slice(0, 160),
      category: VALID_CATS.has(String(r.category)) ? (r.category as RiskCategory) : 'data',
      likelihood: clampLevel(Number(r.likelihood) || 3),
      impact: clampLevel(Number(r.impact) || 3),
      response: VALID_RESP.has(String(r.response)) ? (r.response as RiskResponse) : 'reduce',
      control: typeof r.control === 'string' ? r.control.slice(0, 260) : '',
      controlType: VALID_CT.has(String(r.controlType)) ? (r.controlType as ControlType) : 'preventive',
      owner: typeof r.owner === 'string' ? r.owner.slice(0, 80) : '',
      residualLikelihood: clampLevel(Number(r.residualLikelihood) || 2),
      residualImpact: clampLevel(Number(r.residualImpact) || 2),
    });
  }
  return {
    projectTitle: typeof obj.projectTitle === 'string' ? obj.projectTitle.slice(0, 120) : DEFAULT_STATE.projectTitle,
    risks,
  };
}

const BAND_TEXT: Record<RiskBand, string> = {
  low: 'text-success bg-success/10 border-success/30',
  medium: 'text-gold-foreground bg-gold/25 border-gold/40',
  high: 'text-warning bg-warning/15 border-warning/40',
  critical: 'text-destructive bg-destructive/15 border-destructive/40',
};

const RiskLab: React.FC = () => {
  const [state, setState] = useStored<StoredRiskState>('risk', DEFAULT_STATE, parseRiskState);
  const [mainTab, setMainTab] = useState<'register' | 'library' | 'practice'>('register');
  const [selectedId, setSelectedId] = useState<string | null>(state.risks[0]?.id ?? null);
  const [confirmReset, setConfirmReset] = useState(false);

  const sorted = useMemo(() => sortRisks(state.risks, 'inherent'), [state.risks]);
  const selected = state.risks.find((r) => r.id === selectedId) ?? sorted[0] ?? null;

  const bandSummary = useMemo(() => {
    const before: Record<RiskBand, number> = { low: 0, medium: 0, high: 0, critical: 0 };
    const after: Record<RiskBand, number> = { low: 0, medium: 0, high: 0, critical: 0 };
    let sumBefore = 0;
    let sumAfter = 0;
    for (const r of state.risks) {
      const s = score(r);
      const rs = residualScore(r);
      before[band(s)] += 1;
      after[band(rs)] += 1;
      sumBefore += s;
      sumAfter += rs;
    }
    const reductionPct = sumBefore > 0 ? Math.round(((sumBefore - sumAfter) / sumBefore) * 100) : 0;
    return { before, after, sumBefore, sumAfter, reductionPct };
  }, [state.risks]);

  const updateRisk = (id: string, patch: Partial<Risk>) => {
    setState((prev) => ({
      ...prev,
      risks: prev.risks.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const addBlankRisk = () => {
    const id = `r-${Date.now()}-${state.risks.length + 1}`;
    const item: Risk = {
      id,
      title: 'خطر جديد — عدّل الوصف',
      category: 'data',
      likelihood: 3,
      impact: 3,
      response: 'reduce',
      control: '',
      controlType: 'preventive',
      owner: '',
      residualLikelihood: 2,
      residualImpact: 2,
    };
    setState((prev) => ({ ...prev, risks: [item, ...prev.risks] }));
    setSelectedId(id);
  };

  const addFromLibrary = (tpl: LibraryRiskTemplate) => {
    const id = `r-${tpl.id}-${Date.now()}`;
    const item: Risk = {
      id,
      title: tpl.title,
      category: tpl.category,
      likelihood: tpl.likelihood,
      impact: tpl.impact,
      response: tpl.response,
      control: tpl.suggestedControl,
      controlType: tpl.controlType,
      owner: 'حدّد المسؤول',
      residualLikelihood: clampLevel(tpl.likelihood - 2),
      residualImpact: clampLevel(tpl.impact - 1),
    };
    setState((prev) => ({ ...prev, risks: [item, ...prev.risks] }));
    setSelectedId(id);
    setMainTab('register');
  };

  const removeRisk = (id: string) => {
    setState((prev) => {
      const next = prev.risks.filter((r) => r.id !== id);
      if (selectedId === id) setSelectedId(next[0]?.id ?? null);
      return { ...prev, risks: next };
    });
  };

  return (
    <div className="space-y-5">
      <div className="space-y-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LabChoice
            label="اختر القسم"
            value={mainTab}
            onChange={setMainTab}
            options={[
              { id: 'register', label: `السجل والمصفوفة (${state.risks.length})` },
              { id: 'library', label: `مكتبة المخاطر (${LIBRARY.length})` },
              { id: 'practice', label: 'السيناريوهات ومثلث CIA والضوابط' },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => downloadCsv(toCsvRows(sorted), 'risk-register.csv')}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" />
              تصدير CSV
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => window.print()} className="gap-1.5">
              <Printer className="h-4 w-4" />
              طباعة التقرير
            </Button>
          </div>
        </div>

        {mainTab === 'register' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-3xl border border-border bg-card p-4">
              <div className="min-w-[220px] flex-1">
                <label htmlFor="risk-project-title" className="text-xs font-bold text-muted-foreground">
                  عنوان سجل المخاطر (يظهر في التقرير المطبوع)
                </label>
                <input
                  id="risk-project-title"
                  type="text"
                  value={state.projectTitle}
                  onChange={(e) => setState((p) => ({ ...p, projectTitle: e.target.value }))}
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
                  <span className="font-bold text-destructive">استعادة السجل الافتراضي؟</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setState(DEFAULT_STATE);
                      setSelectedId(INITIAL_REGISTER[0].id);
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

            <LabReadouts
              items={[
                { label: 'حرج (قبل → بعد)', value: `${bandSummary.before.critical} → ${bandSummary.after.critical}`, tone: 'destructive' },
                { label: 'مرتفع (قبل → بعد)', value: `${bandSummary.before.high} → ${bandSummary.after.high}`, tone: 'warning' },
                { label: 'متوسط (قبل → بعد)', value: `${bandSummary.before.medium} → ${bandSummary.after.medium}`, tone: 'gold' },
                { label: 'انخفاض إجمالي الخطر', value: `${bandSummary.reductionPct}%`, tone: 'success' },
              ]}
            />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <RiskMatrix
                risks={sorted}
                selectedId={selected?.id ?? null}
                onSelect={setSelectedId}
                onMove={(id, l, im, m) =>
                  updateRisk(
                    id,
                    m === 'inherent'
                      ? { likelihood: l, impact: im }
                      : { residualLikelihood: l, residualImpact: im },
                  )
                }
              />

              <RiskEditorPanel
                selected={selected}
                onUpdate={updateRisk}
                onRemove={removeRisk}
                onAddBlank={addBlankRisk}
              />
            </div>

            <LabPanel title="جدول سجل المخاطر المرتّب حسب الأولوية (Risk Register)">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  اضغط على أي صف لتعديله أو تحريكه في المصفوفة. يُرتّب الجدول تلقائيا من الأعلى خطورة إلى الأدنى.
                </p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={addBlankRisk} className="gap-1.5">
                    <Plus className="h-4 w-4" />
                    خطر جديد
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setMainTab('library')} className="gap-1.5">
                    <BookOpen className="h-4 w-4" />
                    أضف من المكتبة
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 px-2">#</th>
                      <th className="py-2 px-2">الخطر</th>
                      <th className="py-2 px-2">الفئة</th>
                      <th className="py-2 px-2">قبل الضابط</th>
                      <th className="py-2 px-2">الاستجابة والضابط</th>
                      <th className="py-2 px-2">بعد الضابط</th>
                      <th className="py-2 px-2">المسؤول</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((r, idx) => {
                      const s = score(r);
                      const rs = residualScore(r);
                      const b1 = band(s);
                      const b2 = band(rs);
                      const isSel = selected?.id === r.id;
                      return (
                        <tr
                          key={r.id}
                          onClick={() => setSelectedId(r.id)}
                          className={`cursor-pointer border-b border-border/60 transition last:border-0 ${
                            isSel ? 'bg-primary/10' : 'hover:bg-muted/40'
                          }`}
                        >
                          <td className="py-2.5 px-2 font-mono font-black text-primary">{idx + 1}</td>
                          <td className="py-2.5 px-2 font-bold text-foreground">{r.title}</td>
                          <td className="py-2.5 px-2 text-muted-foreground">{CATEGORY_LABELS[r.category]}</td>
                          <td className="py-2.5 px-2">
                            <span className={`inline-block rounded-full border px-2 py-0.5 font-mono font-black ${BAND_TEXT[b1]}`}>
                              {s} ({BAND_LABELS[b1].ar})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 max-w-[260px]">
                            <span className="font-bold text-primary">{RESPONSE_LABELS[r.response].ar}: </span>
                            <span className="text-muted-foreground">{r.control || 'لم يُكتب ضابط بعد'}</span>
                          </td>
                          <td className="py-2.5 px-2">
                            <span className={`inline-block rounded-full border px-2 py-0.5 font-mono font-black ${BAND_TEXT[b2]}`}>
                              {rs} ({BAND_LABELS[b2].ar})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-muted-foreground">{r.owner || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </LabPanel>
          </div>
        )}

        {mainTab === 'library' && <RiskLibraryPanel onAdd={addFromLibrary} />}
        {mainTab === 'practice' && <RiskScenarios />}
      </div>

      {/* Print-only report section (no popup window) */}
      <section className="print-sheet hidden print:block space-y-4 p-4 text-foreground" aria-label="تقرير سجل المخاطر للطباعة">
        <div className="border-b border-border pb-3">
          <h2 className="text-xl font-black">{state.projectTitle}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            إجمالي المخاطر: {sorted.length} · انخفاض مجموع الدرجات بعد الضوابط: {bandSummary.reductionPct}% ({bandSummary.sumBefore} → {bandSummary.sumAfter})
          </p>
        </div>
        <table className="w-full border-collapse text-right text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="py-1.5 px-1">#</th>
              <th className="py-1.5 px-1">الخطر</th>
              <th className="py-1.5 px-1">الفئة</th>
              <th className="py-1.5 px-1">الأصلي</th>
              <th className="py-1.5 px-1">الاستجابة والضابط</th>
              <th className="py-1.5 px-1">المتبقي</th>
              <th className="py-1.5 px-1">المسؤول</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.id} className="border-b border-border/60">
                <td className="py-1.5 px-1 font-mono">{i + 1}</td>
                <td className="py-1.5 px-1 font-bold">{r.title}</td>
                <td className="py-1.5 px-1">{CATEGORY_LABELS[r.category]}</td>
                <td className="py-1.5 px-1 font-mono">{score(r)} ({BAND_LABELS[band(score(r))].ar})</td>
                <td className="py-1.5 px-1">{RESPONSE_LABELS[r.response].ar}: {r.control}</td>
                <td className="py-1.5 px-1 font-mono">{residualScore(r)} ({BAND_LABELS[band(residualScore(r))].ar})</td>
                <td className="py-1.5 px-1">{r.owner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export default RiskLab;
