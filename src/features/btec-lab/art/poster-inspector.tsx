import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Copy,
  Layers,
  Lock,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { NumberInput } from '../shared/DraftInput';
import {
  POSTER_FONTS,
  POSTER_THEMES,
  review,
  type OrnamentKind,
  type PosterDoc,
  type PosterElement,
  type PosterFontId,
  type ShapeKind,
} from './poster-model';

interface InspectorProps {
  doc: PosterDoc;
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  onUpdateElement: (id: string, patch: Partial<PosterElement>) => void;
  onNudge: (dx: number, dy: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
}

const QUICK_SWATCHES = ['#17252E', '#FFFFFF', '#1E4E68', '#C89B3C', '#1B5E4A', '#9A3D28', '#F7F3E9', '#101C2C'];

export const PosterInspector: React.FC<InspectorProps> = ({
  doc,
  selectedIds,
  onSelect,
  onUpdateElement,
  onNudge,
  onDuplicate,
  onDelete,
  onMoveLayer,
}) => {
  const issues = review(doc);
  const selected = selectedIds.length === 1 ? doc.elements.find((e) => e.id === selectedIds[0]) ?? null : null;

  return (
    <div className="space-y-4">
      {/* Selected Element Inspector */}
      <LabPanel title={selected ? `خصائص: ${selected.name}` : selectedIds.length > 1 ? `محدد (${selectedIds.length} عناصر)` : 'خصائص العنصر'}>
        {selected ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onUpdateElement(selected.id, { locked: !selected.locked })}
                className="gap-1 text-xs"
              >
                {selected.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                {selected.locked ? 'مقفول' : 'قفل'}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onDuplicate} className="gap-1 text-xs">
                <Copy className="h-3.5 w-3.5" />
                تكرار
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onDelete} className="gap-1 text-xs text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
                حذف
              </Button>
            </div>

            {/* Position, Size, Rotation */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label htmlFor="el-x" className="text-[11px] font-bold text-muted-foreground">س (X)</label>
                <NumberInput
                  id="el-x"
                  value={Math.round(selected.x)}
                  onNumber={(x) => onUpdateElement(selected.id, { x: Math.max(-200, Math.min(1200, Math.round(x))) })}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="el-y" className="text-[11px] font-bold text-muted-foreground">ص (Y)</label>
                <NumberInput
                  id="el-y"
                  value={Math.round(selected.y)}
                  onNumber={(y) => onUpdateElement(selected.id, { y: Math.max(-200, Math.min(1200, Math.round(y))) })}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="el-rot" className="text-[11px] font-bold text-muted-foreground">دوران °</label>
                <NumberInput
                  id="el-rot"
                  value={Math.round(selected.rotation)}
                  onNumber={(rotation) => onUpdateElement(selected.id, { rotation: Math.max(-360, Math.min(360, Math.round(rotation))) })}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="el-w" className="text-[11px] font-bold text-muted-foreground">العرض</label>
                <NumberInput
                  id="el-w"
                  value={Math.round(selected.w)}
                  onNumber={(w) => onUpdateElement(selected.id, { w: Math.max(20, Math.min(1200, Math.round(w))) })}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="el-h" className="text-[11px] font-bold text-muted-foreground">الارتفاع</label>
                <NumberInput
                  id="el-h"
                  value={Math.round(selected.h)}
                  onNumber={(h) => onUpdateElement(selected.id, { h: Math.max(12, Math.min(1200, Math.round(h))) })}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="el-op" className="text-[11px] font-bold text-muted-foreground">الشفافية %</label>
                <NumberInput
                  id="el-op"
                  value={Math.round(selected.opacity * 100)}
                  onNumber={(p) => onUpdateElement(selected.id, { opacity: Math.max(0.1, Math.min(1, p / 100)) })}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Keyboard / touch nudge buttons */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs">
              <span className="font-bold text-muted-foreground">تحريك دقيق:</span>
              <div className="flex items-center gap-1" dir="ltr">
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => onNudge(-8, 0)} aria-label="تحريك لليسار"><ArrowLeft className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => onNudge(0, -8)} aria-label="تحريك للأعلى"><ArrowUp className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => onNudge(0, 8)} aria-label="تحريك للأسفل"><ArrowDown className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => onNudge(8, 0)} aria-label="تحريك لليمين"><ArrowRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>

            {/* TEXT PROPERTIES */}
            {selected.type === 'text' && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="space-y-1">
                  <label htmlFor="txt-content" className="text-xs font-bold text-foreground">النص</label>
                  <textarea
                    id="txt-content"
                    rows={3}
                    dir={selected.dir}
                    value={selected.text}
                    onChange={(e) => onUpdateElement(selected.id, { text: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-border bg-background px-2.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="txt-font" className="text-[11px] font-bold text-muted-foreground">الخط</label>
                    <select
                      id="txt-font"
                      value={selected.font}
                      onChange={(e) => onUpdateElement(selected.id, { font: e.target.value as PosterFontId })}
                      className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
                    >
                      {POSTER_FONTS.map((f) => (
                        <option key={f.id} value={f.id}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="txt-weight" className="text-[11px] font-bold text-muted-foreground">السُمك</label>
                    <select
                      id="txt-weight"
                      value={selected.weight}
                      onChange={(e) => onUpdateElement(selected.id, { weight: Number(e.target.value) as 400 | 600 | 700 | 900 })}
                      className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
                    >
                      <option value={400}>عادي (400)</option>
                      <option value={600}>متوسط (600)</option>
                      <option value={700}>عريض (700)</option>
                      <option value={900}>ثقيل (900)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="txt-size" className="text-[11px] font-bold text-muted-foreground">الحجم (px)</label>
                    <NumberInput
                      id="txt-size"
                      value={selected.size}
                      onNumber={(size) => onUpdateElement(selected.id, { size: Math.max(8, Math.min(140, Math.round(size))) })}
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="txt-lh" className="text-[11px] font-bold text-muted-foreground">تباعد الأسطر</label>
                    <NumberInput
                      id="txt-lh"
                      value={selected.lineHeight}
                      step={0.05}
                      onNumber={(lineHeight) => onUpdateElement(selected.id, { lineHeight: Math.max(0.9, Math.min(2.5, Number(lineHeight.toFixed(2)))) })}
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <LabChoice
                    label="المحاذاة"
                    value={selected.align}
                    onChange={(align) => onUpdateElement(selected.id, { align })}
                    options={[
                      { id: 'right', label: 'يمين' },
                      { id: 'center', label: 'وسط' },
                      { id: 'left', label: 'يسار' },
                    ]}
                  />
                  <LabChoice
                    label="الاتجاه"
                    value={selected.dir}
                    onChange={(dir) => onUpdateElement(selected.id, { dir })}
                    options={[
                      { id: 'rtl', label: 'عربي' },
                      { id: 'ltr', label: 'إنجليزي' },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="txt-color" className="text-[11px] font-bold text-muted-foreground">لون النص</label>
                    <input
                      id="txt-color"
                      type="color"
                      value={selected.color}
                      onChange={(e) => onUpdateElement(selected.id, { color: e.target.value, role: undefined })}
                      className="h-7 w-10 cursor-pointer rounded border border-border bg-background"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`اختيار اللون ${hex}`}
                        onClick={() => onUpdateElement(selected.id, { color: hex, role: undefined })}
                        className="h-6 w-6 rounded-full border border-border"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2 py-1">
                    <label htmlFor="txt-bg" className="text-[11px] font-bold text-muted-foreground">خلفية النص</label>
                    <div className="flex items-center gap-1">
                      <input
                        id="txt-bg"
                        type="color"
                        value={selected.bg || '#FFFFFF'}
                        onChange={(e) => onUpdateElement(selected.id, { bg: e.target.value })}
                        className="h-6 w-7 cursor-pointer rounded border border-border"
                      />
                      {selected.bg && (
                        <button type="button" onClick={() => onUpdateElement(selected.id, { bg: '' })} className="text-[10px] font-bold text-destructive">
                          بلا
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2 py-1">
                    <label htmlFor="txt-out" className="text-[11px] font-bold text-muted-foreground">حدود النص</label>
                    <div className="flex items-center gap-1">
                      <input
                        id="txt-out"
                        type="color"
                        value={selected.outlineColor || '#17252E'}
                        onChange={(e) => onUpdateElement(selected.id, { outlineColor: e.target.value, outlineWidth: Math.max(1, selected.outlineWidth) })}
                        className="h-6 w-7 cursor-pointer rounded border border-border"
                      />
                      <NumberInput
                        aria-label="سمك حدود النص"
                        value={selected.outlineWidth}
                        onNumber={(outlineWidth) => onUpdateElement(selected.id, { outlineWidth: Math.max(0, Math.min(8, Math.round(outlineWidth))) })}
                        className="w-10 rounded border border-border bg-card px-1 text-center font-mono text-[11px]"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SHAPE PROPERTIES */}
            {selected.type === 'shape' && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="space-y-1">
                  <label htmlFor="shp-kind" className="text-[11px] font-bold text-muted-foreground">نوع الشكل</label>
                  <select
                    id="shp-kind"
                    value={selected.shape}
                    onChange={(e) => onUpdateElement(selected.id, { shape: e.target.value as ShapeKind })}
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
                  >
                    <option value="rect">مستطيل</option>
                    <option value="circle">دائرة / بيضاوي</option>
                    <option value="triangle">مثلث</option>
                    <option value="line">خط</option>
                    <option value="star">نجمة</option>
                    <option value="arrow">سهم</option>
                    <option value="wave">موجة</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2 py-1">
                    <label htmlFor="shp-fill" className="text-[11px] font-bold text-muted-foreground">التعبئة</label>
                    <input
                      id="shp-fill"
                      type="color"
                      value={selected.fill || '#1E4E68'}
                      onChange={(e) => onUpdateElement(selected.id, { fill: e.target.value, role: undefined })}
                      className="h-6 w-8 cursor-pointer rounded border border-border"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2 py-1">
                    <label htmlFor="shp-stroke" className="text-[11px] font-bold text-muted-foreground">الإطار</label>
                    <input
                      id="shp-stroke"
                      type="color"
                      value={selected.stroke || '#C89B3C'}
                      onChange={(e) => onUpdateElement(selected.id, { stroke: e.target.value, strokeWidth: Math.max(2, selected.strokeWidth) })}
                      className="h-6 w-8 cursor-pointer rounded border border-border"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="shp-sw" className="text-[11px] font-bold text-muted-foreground">سمك الإطار</label>
                    <NumberInput
                      id="shp-sw"
                      value={selected.strokeWidth}
                      onNumber={(strokeWidth) => onUpdateElement(selected.id, { strokeWidth: Math.max(0, Math.min(20, Math.round(strokeWidth))) })}
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs"
                      dir="ltr"
                    />
                  </div>
                  {selected.shape === 'rect' && (
                    <div className="space-y-1">
                      <label htmlFor="shp-rad" className="text-[11px] font-bold text-muted-foreground">تدوير الزوايا</label>
                      <NumberInput
                        id="shp-rad"
                        value={selected.radius}
                        onNumber={(radius) => onUpdateElement(selected.id, { radius: Math.max(0, Math.min(120, Math.round(radius))) })}
                        className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs"
                        dir="ltr"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ORNAMENT PROPERTIES */}
            {selected.type === 'ornament' && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="space-y-1">
                  <label htmlFor="orn-kind" className="text-[11px] font-bold text-muted-foreground">نوع الزخرفة</label>
                  <select
                    id="orn-kind"
                    value={selected.ornament}
                    onChange={(e) => onUpdateElement(selected.id, { ornament: e.target.value as OrnamentKind })}
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
                  >
                    <option value="corner-frame">إطار ركني</option>
                    <option value="star-8">نجمة ثمانية</option>
                    <option value="divider">فاصل زخرفي</option>
                    <option value="arch">قوس معماري</option>
                    <option value="dots-grid">شبكة نقاط</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="orn-color" className="text-[11px] font-bold text-muted-foreground">لون الزخرفة</label>
                  <input
                    id="orn-color"
                    type="color"
                    value={selected.color}
                    onChange={(e) => onUpdateElement(selected.id, { color: e.target.value, role: undefined })}
                    className="h-7 w-10 cursor-pointer rounded border border-border"
                  />
                </div>
              </div>
            )}

            {/* IMAGE PROPERTIES */}
            {selected.type === 'image' && (
              <div className="space-y-3 border-t border-border pt-3">
                <LabChoice
                  label="ملاءمة الصورة"
                  value={selected.fit}
                  onChange={(fit) => onUpdateElement(selected.id, { fit })}
                  options={[
                    { id: 'cover', label: 'ملء الإطار' },
                    { id: 'contain', label: 'إظهار كامل' },
                  ]}
                />
                <div className="space-y-1">
                  <label htmlFor="img-rad" className="text-[11px] font-bold text-muted-foreground">تدوير الحواف</label>
                  <NumberInput
                    id="img-rad"
                    value={selected.radius}
                    onNumber={(radius) => onUpdateElement(selected.id, { radius: Math.max(0, Math.min(120, Math.round(radius))) })}
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs"
                    dir="ltr"
                  />
                </div>
              </div>
            )}
          </div>
        ) : selectedIds.length > 1 ? (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">حددت {selectedIds.length} عناصر معا. يمكنك سحبها كمجموعة أو تحريكها بالأسهم أو تكرارها.</p>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={onDuplicate} className="gap-1"><Copy className="h-3.5 w-3.5" />تكرار المجموعة</Button>
              <Button type="button" size="sm" variant="outline" onClick={onDelete} className="gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />حذف المجموعة</Button>
            </div>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            انقر على أي عنصر في الملصق أو من قائمة الطبقات لتعديل نصه وألوانه وحجمه وموضعه.
          </p>
        )}
      </LabPanel>

      {/* Layers Panel */}
      <LabPanel title={`الطبقات (${doc.elements.length})`}>
        <div className="max-h-52 space-y-1.5 overflow-y-auto pe-1">
          {[...doc.elements].reverse().map((el) => {
            const active = selectedIds.includes(el.id);
            return (
              <div
                key={el.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                  active ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-background text-muted-foreground'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect([el.id])}
                  className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-right font-bold"
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{el.name}</span>
                  {el.locked && <Lock className="h-3 w-3 shrink-0 text-gold" aria-hidden />}
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => onMoveLayer(el.id, 'up')} aria-label={`رفع الطبقة ${el.name}`}>
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => onMoveLayer(el.id, 'down')} aria-label={`خفض الطبقة ${el.name}`}>
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </LabPanel>

      {/* Live Design Review */}
      <LabPanel title={`فحص التصميم (${issues.length === 0 ? 'سليم' : `${issues.length} ملاحظات`})`}>
        {issues.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl border border-success/40 bg-success/10 p-3 text-xs font-bold text-foreground" aria-live="polite">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />
            التباين والهوامش والتسلسل وعدد الخطوط والألوان كلها ضمن الحدود السليمة.
          </div>
        ) : (
          <ul className="space-y-2" aria-live="polite">
            {issues.map((issue, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    if (issue.elementId) onSelect([issue.elementId]);
                  }}
                  className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-right text-xs leading-relaxed transition ${
                    issue.level === 'error'
                      ? 'border-destructive/40 bg-destructive/10 text-foreground'
                      : 'border-warning/40 bg-warning/10 text-foreground'
                  }`}
                >
                  {issue.level === 'error' ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                  )}
                  <span>{issue.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </LabPanel>
    </div>
  );
};

export const ThemeQuickBar: React.FC<{ activeThemeId: string; onPick: (themeId: string) => void }> = ({ activeThemeId, onPick }) => (
  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="لوحات ألوان الملصق">
    {POSTER_THEMES.map((th) => {
      const active = th.id === activeThemeId;
      return (
        <button
          key={th.id}
          type="button"
          onClick={() => onPick(th.id)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            active ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground'
          }`}
        >
          <span className="inline-flex overflow-hidden rounded-full border border-border">
            <span className="h-3 w-3" style={{ backgroundColor: th.bg }} />
            <span className="h-3 w-3" style={{ backgroundColor: th.primary }} />
            <span className="h-3 w-3" style={{ backgroundColor: th.accent }} />
          </span>
          {th.name}
        </button>
      );
    })}
  </div>
);
