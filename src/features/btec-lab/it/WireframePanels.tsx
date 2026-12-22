import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Layers,
  Lock,
  Plus,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LabPanel } from '@/features/science-lab/LabKit';
import {
  COMPONENT_MAP,
  COMPONENT_SPECS,
  type ReviewIssue,
  type WireframeComponentType,
  type WireframeElement,
  type WireframeScreen,
} from './wireframe-model';
import { NumberInput } from '../shared/DraftInput';

const CATEGORY_LABELS: Record<'all' | 'navigation' | 'controls' | 'content' | 'containers', string> = {
  all: 'الكل (22)',
  navigation: 'تنقل',
  controls: 'تحكم وإدخال',
  content: 'محتوى',
  containers: 'حاويات',
};

interface PaletteProps {
  onAddComponent: (type: WireframeComponentType) => void;
}

export const WireframePalettePanel: React.FC<PaletteProps> = ({ onAddComponent }) => {
  const [cat, setCat] = useState<'all' | 'navigation' | 'controls' | 'content' | 'containers'>('all');
  const filtered = cat === 'all' ? COMPONENT_SPECS : COMPONENT_SPECS.filter((s) => s.category === cat);

  return (
    <LabPanel title="مكتبة المكونات (22 مكونا)">
      <div className="mb-3 flex flex-wrap gap-1">
        {(Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setCat(key)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              cat === key
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-border bg-background text-muted-foreground hover:text-foreground',
            )}
          >
            {CATEGORY_LABELS[key]}
          </button>
        ))}
      </div>
      <p className="mb-2.5 text-[11px] text-muted-foreground">
        اضغط على أي مكون لإضافته إلى الشاشة، أو اسحبه مباشرة فوق الإطار.
      </p>
      <div className="grid max-h-[260px] grid-cols-2 gap-1.5 overflow-y-auto pe-1">
        {filtered.map((spec) => (
          <button
            key={spec.type}
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('application/x-wf-component', spec.type);
              e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => onAddComponent(spec.type)}
            className="flex items-center justify-between gap-1 rounded-xl border border-border bg-background px-2.5 py-2 text-start text-xs font-bold text-foreground transition hover:border-primary hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="truncate">{spec.label}</span>
            <Plus className="h-3.5 w-3.5 shrink-0 text-primary" />
          </button>
        ))}
      </div>
    </LabPanel>
  );
};

interface LayersProps {
  elements: WireframeElement[];
  selectedIds: string[];
  onSelect: (id: string, multi: boolean) => void;
  onMoveOrder: (id: string, delta: number) => void;
  onToggleLock: (id: string) => void;
  onDelete: (id: string) => void;
}

export const WireframeLayersPanel: React.FC<LayersProps> = ({
  elements,
  selectedIds,
  onSelect,
  onMoveOrder,
  onToggleLock,
  onDelete,
}) => {
  // Show top-most layer first
  const reversed = [...elements].reverse();

  return (
    <LabPanel title={`الطبقات (${elements.length})`}>
      {reversed.length === 0 ? (
        <p className="text-xs text-muted-foreground">الشاشة فارغة. أضف مكونات من المكتبة.</p>
      ) : (
        <div className="max-h-[220px] space-y-1.5 overflow-y-auto pe-1">
          {reversed.map((el, revIdx) => {
            const actualIndex = elements.length - 1 - revIdx;
            const isSel = selectedIds.includes(el.id);
            const spec = COMPONENT_MAP[el.type];
            return (
              <div
                key={el.id}
                className={cn(
                  'flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs transition',
                  isSel ? 'border-primary bg-primary/10' : 'border-border bg-background',
                )}
              >
                <button
                  type="button"
                  onClick={(e) => onSelect(el.id, e.shiftKey)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-start font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Layers className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{el.text || spec.label}</span>
                  <span className="shrink-0 text-[10px] font-normal text-muted-foreground">({spec.label})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onMoveOrder(el.id, 1)}
                  disabled={actualIndex >= elements.length - 1}
                  aria-label={`رفع الطبقة ${el.text || spec.label} للأمام`}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveOrder(el.id, -1)}
                  disabled={actualIndex <= 0}
                  aria-label={`خفض الطبقة ${el.text || spec.label} للخلف`}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLock(el.id)}
                  aria-label={el.locked ? 'إلغاء القفل' : 'قفل العنصر'}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {el.locked ? <Lock className="h-3.5 w-3.5 text-warning" /> : <Unlock className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(el.id)}
                  aria-label={`حذف ${el.text || spec.label}`}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </LabPanel>
  );
};

interface InspectorProps {
  selected: WireframeElement[];
  screens: WireframeScreen[];
  activeScreenId: string;
  onPatchElement: (id: string, patch: Partial<WireframeElement>) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onNudgeSelected: (dx: number, dy: number) => void;
}

export const WireframeInspectorPanel: React.FC<InspectorProps> = ({
  selected,
  screens,
  activeScreenId,
  onPatchElement,
  onDuplicateSelected,
  onDeleteSelected,
  onNudgeSelected,
}) => {
  if (selected.length === 0) {
    return (
      <LabPanel title="خصائص العنصر">
        <p className="text-xs leading-relaxed text-muted-foreground">
          اختر عنصرا على الشاشة لتعديل نصه أو أبعاده أو ربطه بشاشة أخرى. يمكنك تحديد عدة عناصر بالضغط مع مفتاح Shift.
        </p>
      </LabPanel>
    );
  }

  if (selected.length > 1) {
    return (
      <LabPanel title={`تحديد متعدد (${selected.length} عناصر)`}>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">حرّك العناصر المحددة معا بالأسهم أو عبر الأزرار التالية:</p>
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(0, -8)}>أعلى</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(0, 8)}>أسفل</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(8, 0)}>يمين</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(-8, 0)}>يسار</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={onDuplicateSelected} className="gap-1.5">
              <Copy className="h-3.5 w-3.5" /> تكرار
            </Button>
            <Button type="button" size="sm" variant="destructive" onClick={onDeleteSelected} className="gap-1.5">
              <Trash2 className="h-3.5 w-3.5" /> حذف المحدد
            </Button>
          </div>
        </div>
      </LabPanel>
    );
  }

  const el = selected[0];
  const spec = COMPONENT_MAP[el.type];
  const hasItems = el.type === 'tabs' || el.type === 'bottomnav' || el.type === 'list' || el.type === 'table' || el.type === 'dropdown';

  return (
    <LabPanel title={`خصائص: ${spec.label}`}>
      <div className="space-y-3">
        <div>
          <label htmlFor="wf-prop-text" className="mb-1 block text-xs font-bold text-foreground">
            النص أو التسمية
          </label>
          <input
            id="wf-prop-text"
            type="text"
            value={el.text}
            onChange={(e) => onPatchElement(el.id, { text: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {el.type === 'input' && (
          <div>
            <label htmlFor="wf-prop-ph" className="mb-1 block text-xs font-bold text-foreground">
              النص الإرشادي داخل الحقل
            </label>
            <input
              id="wf-prop-ph"
              type="text"
              value={el.placeholder ?? ''}
              onChange={(e) => onPatchElement(el.id, { placeholder: e.target.value })}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        )}

        {hasItems && (
          <div>
            <label htmlFor="wf-prop-items" className="mb-1 block text-xs font-bold text-foreground">
              العناصر (افصل بينها بفاصلة «،» أو «,»)
            </label>
            <input
              id="wf-prop-items"
              type="text"
              value={(el.items ?? []).join('، ')}
              onChange={(e) =>
                onPatchElement(el.id, {
                  items: e.target.value
                    .split(/[،,]/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        )}

        {el.type === 'progress' && (
          <div>
            <label htmlFor="wf-prop-prog" className="mb-1 block text-xs font-bold text-foreground">
              نسبة التقدم ({el.progress ?? 65}%)
            </label>
            <input
              id="wf-prop-prog"
              type="range"
              min={0}
              max={100}
              value={el.progress ?? 65}
              onChange={(e) => onPatchElement(el.id, { progress: Number(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
        )}

        {(el.type === 'checkbox' || el.type === 'switch') && (
          <label className="flex items-center gap-2 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              checked={Boolean(el.checked)}
              onChange={(e) => onPatchElement(el.id, { checked: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            مفعّل افتراضيا
          </label>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="wf-prop-x" className="mb-0.5 block text-[11px] font-bold text-muted-foreground">الموضع X</label>
            <NumberInput
              id="wf-prop-x"
              dir="ltr"
              value={el.x}
              onNumber={(n) => onPatchElement(el.id, { x: n })}
              className="w-full rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
            />
          </div>
          <div>
            <label htmlFor="wf-prop-y" className="mb-0.5 block text-[11px] font-bold text-muted-foreground">الموضع Y</label>
            <NumberInput
              id="wf-prop-y"
              dir="ltr"
              value={el.y}
              onNumber={(n) => onPatchElement(el.id, { y: n })}
              className="w-full rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
            />
          </div>
          <div>
            <label htmlFor="wf-prop-w" className="mb-0.5 block text-[11px] font-bold text-muted-foreground">العرض W</label>
            <NumberInput
              id="wf-prop-w"
              dir="ltr"
              min={16}
              value={el.w}
              onNumber={(n) => onPatchElement(el.id, { w: Math.max(16, n) })}
              className="w-full rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
            />
          </div>
          <div>
            <label htmlFor="wf-prop-h" className="mb-0.5 block text-[11px] font-bold text-muted-foreground">الارتفاع H</label>
            <NumberInput
              id="wf-prop-h"
              dir="ltr"
              min={16}
              value={el.h}
              onNumber={(n) => onPatchElement(el.id, { h: Math.max(16, n) })}
              className="w-full rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="wf-prop-fs" className="mb-0.5 block text-[11px] font-bold text-muted-foreground">حجم الخط (px)</label>
            <NumberInput
              id="wf-prop-fs"
              dir="ltr"
              min={8}
              max={48}
              value={el.fontSize ?? spec.defaultFontSize}
              onNumber={(n) => onPatchElement(el.id, { fontSize: Math.max(8, Math.min(48, n)) })}
              className="w-full rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
            />
          </div>
          <div>
            <label htmlFor="wf-prop-link" className="mb-0.5 block text-[11px] font-bold text-muted-foreground">الربط إلى شاشة</label>
            <select
              id="wf-prop-link"
              value={el.linkTo ?? ''}
              onChange={(e) => onPatchElement(el.id, { linkTo: e.target.value || undefined })}
              className="w-full rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground"
            >
              <option value="">بلا رابط</option>
              {screens
                .filter((s) => s.id !== activeScreenId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(0, -8)} aria-label="تحريك للأعلى">↑</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(0, 8)} aria-label="تحريك للأسفل">↓</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(8, 0)} aria-label="تحريك لليمين">→</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onNudgeSelected(-8, 0)} aria-label="تحريك لليسار">←</Button>
          <Button type="button" size="sm" variant="outline" onClick={onDuplicateSelected} className="gap-1">
            <Copy className="h-3.5 w-3.5" /> تكرار
          </Button>
          <Button type="button" size="sm" variant="destructive" onClick={onDeleteSelected} className="gap-1">
            <Trash2 className="h-3.5 w-3.5" /> حذف
          </Button>
        </div>
      </div>
    </LabPanel>
  );
};

interface ReviewProps {
  issues: ReviewIssue[];
  onJumpToIssue: (screenId: string, elementId?: string) => void;
}

export const WireframeReviewPanel: React.FC<ReviewProps> = ({ issues, onJumpToIssue }) => {
  const errCount = issues.filter((i) => i.level === 'error').length;
  const warnCount = issues.filter((i) => i.level === 'warning').length;

  return (
    <LabPanel title={`مراجعة قابلية الاستخدام (${issues.length})`}>
      {issues.length === 0 ? (
        <div className="flex items-center gap-2 rounded-2xl border border-border bg-background p-3 text-xs font-bold text-success" aria-live="polite">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          ممتاز: لا توجد ملاحظات على أحجام اللمس أو الحدود أو التداخل أو الروابط.
        </div>
      ) : (
        <div className="space-y-2" aria-live="polite">
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            {errCount > 0 && <span className="text-destructive">أخطاء: {errCount}</span>}
            {warnCount > 0 && <span className="text-warning">تنبيهات: {warnCount}</span>}
          </div>
          <div className="max-h-[220px] space-y-1.5 overflow-y-auto pe-1">
            {issues.map((issue, idx) => (
              <button
                key={`${issue.screenId}-${issue.elementId ?? 'scr'}-${idx}`}
                type="button"
                onClick={() => onJumpToIssue(issue.screenId, issue.elementId)}
                className="flex w-full items-start gap-2 rounded-xl border border-border bg-background p-2.5 text-start text-xs transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {issue.level === 'error' ? (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                )}
                <span className="leading-relaxed text-foreground">{issue.message}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </LabPanel>
  );
};
