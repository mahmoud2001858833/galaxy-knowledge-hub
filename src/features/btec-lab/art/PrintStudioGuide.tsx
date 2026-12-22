import React from 'react';
import { BookOpen, CheckSquare, Download, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { colorName, hexToRgb } from './color';
import { CMYK_PLATES, TECHNIQUE_GUIDES, type PrintMode } from './print-separate';
import type { HalftoneRenderOpts, ScreenInkLayer } from './PrintExport';

interface PrintStudioGuideProps {
  mode: PrintMode;
  screenInks: ScreenInkLayer[];
  halftoneOpts: HalftoneRenderOpts;
  checkedSteps: Record<string, boolean>;
  onToggleCheck: (key: string) => void;
  exporting: boolean;
  onExportComposite: () => void;
  onExportScreenLayer: (index: number, filmPositive: boolean) => void;
  onExportCmykPlate: (plate: 'c' | 'm' | 'y' | 'k', filmPositive: boolean) => void;
  onExportLinocutBlock: () => void;
}

export const PrintStudioGuide: React.FC<PrintStudioGuideProps> = ({
  mode,
  screenInks,
  halftoneOpts,
  checkedSteps,
  onToggleCheck,
  exporting,
  onExportComposite,
  onExportScreenLayer,
  onExportCmykPlate,
  onExportLinocutBlock,
}) => {
  const guide = TECHNIQUE_GUIDES[mode];

  return (
    <div className="space-y-4">
      {/* Full-size Layer Export Panel with Registration Marks */}
      <LabPanel title="تصدير الطبقات بالحجم الكامل مع علامات التطابق (Registration Marks)">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              تُضاف هوامش بيضاء وأربع علامات تطابق في الزوايا لكل ملف PNG لتتمكن من محاذاة الطبقات بدقة عند الطباعة الفعلية.
            </p>
            <Button
              type="button"
              size="sm"
              disabled={exporting}
              onClick={onExportComposite}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'يتم التصدير...' : 'تنزيل المعاينة الكاملة (PNG)'}
            </Button>
          </div>

          {mode === 'screen' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {screenInks.map((ink, idx) => {
                const rgb = hexToRgb(ink.hex) ?? [20, 20, 24];
                return (
                  <div
                    key={ink.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-background p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-5 w-5 shrink-0 rounded-lg border border-border"
                        style={{ backgroundColor: ink.hex }}
                        aria-hidden
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-foreground">
                          طبقة {idx + 1}: {colorName(rgb)}
                        </div>
                        <div className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                          {ink.hex.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={exporting}
                        onClick={() => onExportScreenLayer(idx, false)}
                        className="h-7 flex-1 text-[11px]"
                      >
                        ملون PNG
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={exporting}
                        onClick={() => onExportScreenLayer(idx, true)}
                        className="h-7 flex-1 text-[11px]"
                      >
                        فيلم أسود للتعريض
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'halftone' && halftoneOpts.cmykMode && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CMYK_PLATES.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-background p-2.5"
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-black text-foreground">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-border"
                        style={{ backgroundColor: p.hex }}
                        aria-hidden
                      />
                      {p.id.toUpperCase()}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {p.angle}°
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={exporting}
                      onClick={() => onExportCmykPlate(p.id, false)}
                      className="h-7 text-[11px]"
                    >
                      لوح ملون PNG
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={exporting}
                      onClick={() => onExportCmykPlate(p.id, true)}
                      className="h-7 text-[11px]"
                    >
                      فيلم أسود PNG
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {mode === 'linocut' && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={exporting}
                onClick={onExportLinocutBlock}
                className="gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                تنزيل مخطط لوح النحت المعكوس (للنسخ على اللينوليوم)
              </Button>
            </div>
          )}
        </div>
      </LabPanel>

      {/* Studio Checklist (Materials & Safety) + Verified History */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LabPanel title={`قائمة الاستوديو: ${guide.name} (المواد والسلامة)`}>
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-foreground">
                <CheckSquare className="h-3.5 w-3.5 text-primary" />
                المواد والأدوات المطلوبة
              </div>
              <div className="space-y-1.5">
                {guide.materials.map((item, idx) => {
                  const key = `${mode}:mat:${idx}`;
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start gap-2 rounded-xl border border-border/70 bg-background px-2.5 py-1.5 text-xs text-foreground"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checkedSteps[key])}
                        onChange={() => onToggleCheck(key)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                      />
                      <span className={checkedSteps[key] ? 'line-through opacity-70' : ''}>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-destructive">
                <ShieldAlert className="h-3.5 w-3.5" />
                قواعد السلامة في المشغل
              </div>
              <div className="space-y-1.5">
                {guide.safety.map((item, idx) => {
                  const key = `${mode}:safe:${idx}`;
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-2.5 py-1.5 text-xs text-foreground"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checkedSteps[key])}
                        onChange={() => onToggleCheck(key)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                      />
                      <span className={checkedSteps[key] ? 'line-through opacity-70' : ''}>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </LabPanel>

        <LabPanel title={`لمحة تاريخية: ${guide.name}`}>
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-background p-3.5">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="space-y-1.5">
                <div className="text-xs font-black text-foreground">
                  {guide.name} (<span dir="ltr">{guide.en}</span>)
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{guide.history}</p>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              عند توثيق تجربتك في ملف BTEC، اذكر التقنية التي اخترتها وعدد الطبقات أو زاوية الشبكة، مع صورة للطبقات المفصولة وتجربة المطبوعة النهائية.
            </p>
          </div>
        </LabPanel>
      </div>
    </div>
  );
};
