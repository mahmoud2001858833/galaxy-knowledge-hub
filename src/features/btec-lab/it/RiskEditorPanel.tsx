import React, { useMemo, useState } from 'react';
import { Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import {
  band,
  BAND_LABELS,
  CATEGORY_LABELS,
  clampLevel,
  CONTROL_TYPES,
  ControlType,
  LIBRARY,
  LibraryRiskTemplate,
  residualScore,
  RESPONSE_LABELS,
  Risk,
  RiskBand,
  RiskCategory,
  RiskResponse,
  score,
} from './risk-model';
import { NumberInput } from '../shared/DraftInput';

const BAND_TEXT: Record<RiskBand, string> = {
  low: 'text-success bg-success/10 border-success/30',
  medium: 'text-gold-foreground bg-gold/25 border-gold/40',
  high: 'text-warning bg-warning/15 border-warning/40',
  critical: 'text-destructive bg-destructive/15 border-destructive/40',
};

interface RiskEditorPanelProps {
  selected: Risk | null;
  onUpdate: (id: string, patch: Partial<Risk>) => void;
  onRemove: (id: string) => void;
  onAddBlank: () => void;
}

export const RiskEditorPanel: React.FC<RiskEditorPanelProps> = ({ selected, onUpdate, onRemove, onAddBlank }) => (
  <LabPanel title="محرر الخطر المحدد">
    {!selected ? (
      <div className="space-y-3 text-xs text-muted-foreground">
        <p>لا توجد مخاطر في السجل حاليا. أضف خطرا يدويا أو اختر من المكتبة.</p>
        <Button type="button" size="sm" onClick={onAddBlank} className="gap-1.5">
          <Plus className="h-4 w-4" />
          إضافة خطر
        </Button>
      </div>
    ) : (
      <div className="space-y-3 text-xs">
        <div>
          <label htmlFor="rk-title" className="font-bold text-foreground">وصف الخطر</label>
          <input
            id="rk-title"
            type="text"
            value={selected.title}
            onChange={(e) => onUpdate(selected.id, { title: e.target.value })}
            className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="rk-cat" className="font-bold text-foreground">الفئة</label>
            <select
              id="rk-cat"
              value={selected.category}
              onChange={(e) => onUpdate(selected.id, { category: e.target.value as RiskCategory })}
              className="mt-1 w-full rounded-xl border border-input bg-background px-2.5 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.keys(CATEGORY_LABELS) as RiskCategory[]).map((cat) => (
                <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rk-owner" className="font-bold text-foreground">المسؤول عن المعالجة</label>
            <input
              id="rk-owner"
              type="text"
              value={selected.owner}
              onChange={(e) => onUpdate(selected.id, { owner: e.target.value })}
              placeholder="مثال: مشرف المختبر"
              className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="rk-resp" className="font-bold text-foreground">الاستجابة (Response)</label>
            <select
              id="rk-resp"
              value={selected.response}
              onChange={(e) => onUpdate(selected.id, { response: e.target.value as RiskResponse })}
              className="mt-1 w-full rounded-xl border border-input bg-background px-2.5 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.keys(RESPONSE_LABELS) as RiskResponse[]).map((resp) => (
                <option key={resp} value={resp}>{RESPONSE_LABELS[resp].ar} ({RESPONSE_LABELS[resp].en})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rk-ctype" className="font-bold text-foreground">نوع الضابط</label>
            <select
              id="rk-ctype"
              value={selected.controlType ?? 'preventive'}
              onChange={(e) => onUpdate(selected.id, { controlType: e.target.value as ControlType })}
              className="mt-1 w-full rounded-xl border border-input bg-background px-2.5 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.keys(CONTROL_TYPES) as ControlType[]).map((ct) => (
                <option key={ct} value={ct}>{CONTROL_TYPES[ct].ar} ({CONTROL_TYPES[ct].en})</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="rk-control" className="font-bold text-foreground">الضابط الأمني / خطة المعالجة</label>
          <textarea
            id="rk-control"
            rows={2}
            value={selected.control}
            onChange={(e) => onUpdate(selected.id, { control: e.target.value })}
            placeholder="كيّف الضابط ليصف بيئة مشروعك بدقة..."
            className="mt-1 w-full rounded-xl border border-input bg-background p-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-border bg-background p-3">
          <div>
            <label htmlFor="rk-l" className="font-bold text-muted-foreground">الاحتمال الأصلي (1–5)</label>
            <NumberInput
              id="rk-l"
              min={1}
              max={5}
              value={selected.likelihood}
              onNumber={(n) => onUpdate(selected.id, { likelihood: clampLevel(n) })}
              dir="ltr"
              className="mt-1 w-full rounded-lg border border-input bg-card px-2 py-1 font-mono text-sm text-foreground"
            />
          </div>
          <div>
            <label htmlFor="rk-i" className="font-bold text-muted-foreground">الأثر الأصلي (1–5)</label>
            <NumberInput
              id="rk-i"
              min={1}
              max={5}
              value={selected.impact}
              onNumber={(n) => onUpdate(selected.id, { impact: clampLevel(n) })}
              dir="ltr"
              className="mt-1 w-full rounded-lg border border-input bg-card px-2 py-1 font-mono text-sm text-foreground"
            />
          </div>
          <div>
            <label htmlFor="rk-rl" className="font-bold text-muted-foreground">الاحتمال بعد الضابط (1–5)</label>
            <NumberInput
              id="rk-rl"
              min={1}
              max={5}
              value={selected.residualLikelihood}
              onNumber={(n) => onUpdate(selected.id, { residualLikelihood: clampLevel(n) })}
              dir="ltr"
              className="mt-1 w-full rounded-lg border border-input bg-card px-2 py-1 font-mono text-sm text-foreground"
            />
          </div>
          <div>
            <label htmlFor="rk-ri" className="font-bold text-muted-foreground">الأثر بعد الضابط (1–5)</label>
            <NumberInput
              id="rk-ri"
              min={1}
              max={5}
              value={selected.residualImpact}
              onNumber={(n) => onUpdate(selected.id, { residualImpact: clampLevel(n) })}
              dir="ltr"
              className="mt-1 w-full rounded-lg border border-input bg-card px-2 py-1 font-mono text-sm text-foreground"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="font-bold text-muted-foreground">
            الدرجة:{' '}
            <strong className="font-mono text-foreground" dir="ltr">
              {score(selected)} → {residualScore(selected)}
            </strong>
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onRemove(selected.id)}
            className="gap-1 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
            حذف الخطر
          </Button>
        </div>
      </div>
    )}
  </LabPanel>
);

export const RiskLibraryPanel: React.FC<{ onAdd: (tpl: LibraryRiskTemplate) => void }> = ({ onAdd }) => {
  const [libCat, setLibCat] = useState<'all' | RiskCategory>('all');
  const [libQuery, setLibQuery] = useState('');

  const filteredLibrary = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return LIBRARY.filter((item) => {
      if (libCat !== 'all' && item.category !== libCat) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.suggestedControl.toLowerCase().includes(q);
    });
  }, [libCat, libQuery]);

  return (
    <LabPanel title={`مكتبة المخاطر الجاهزة (${LIBRARY.length} خطرا في 6 فئات)`}>
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <span>
            الضوابط هنا إرشادية فقط: بعد إضافة أي خطر إلى سجلك، يجب أن تعدّل الضابط والمسؤول والدرجات لتناسب بيئة مشروعك الفعلية.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <LabChoice
            label="تصفية مكتبة المخاطر حسب الفئة"
            value={libCat}
            onChange={setLibCat}
            options={[
              { id: 'all', label: `الكل (${LIBRARY.length})` },
              ...(Object.keys(CATEGORY_LABELS) as RiskCategory[]).map((c) => ({
                id: c,
                label: CATEGORY_LABELS[c],
              })),
            ]}
          />
          <div className="min-w-[200px] flex-1">
            <label htmlFor="lib-search" className="sr-only">ابحث في مكتبة المخاطر</label>
            <input
              id="lib-search"
              type="search"
              value={libQuery}
              onChange={(e) => setLibQuery(e.target.value)}
              placeholder="ابحث بكلمة مفتاحية (مثال: نسخ، Wi-Fi، خصوصية)..."
              className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredLibrary.map((tpl) => {
            const s = tpl.likelihood * tpl.impact;
            const b = band(s);
            return (
              <div key={tpl.id} className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-background p-3.5 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="rounded-full bg-accent px-2 py-0.5 font-bold text-accent-foreground">
                      {CATEGORY_LABELS[tpl.category]}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 font-mono font-bold ${BAND_TEXT[b]}`}>
                      {tpl.likelihood}×{tpl.impact} = {s} ({BAND_LABELS[b].ar})
                    </span>
                  </div>
                  <div className="font-black text-foreground">{tpl.title}</div>
                  <p className="text-muted-foreground">{tpl.suggestedControl}</p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted-foreground">
                    {RESPONSE_LABELS[tpl.response].ar} · ضابط {CONTROL_TYPES[tpl.controlType].ar}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={() => onAdd(tpl)} className="gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    أضف للسجل
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </LabPanel>
  );
};
