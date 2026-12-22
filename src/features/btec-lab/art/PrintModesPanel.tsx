import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Focus,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { colorName, hexToRgb } from './color';
import {
  CMYK_PLATES,
  type HalftoneShape,
  type PrintMode,
} from './print-separate';
import type {
  DitherRenderOpts,
  HalftoneRenderOpts,
  LinocutRenderOpts,
  ScreenRenderOpts,
} from './PrintExport';

interface PrintModesPanelProps {
  mode: PrintMode;
  screenOpts: ScreenRenderOpts;
  onScreenChange: (next: ScreenRenderOpts) => void;
  onAutoExtractInks: (count: number) => void;
  halftoneOpts: HalftoneRenderOpts;
  onHalftoneChange: (next: HalftoneRenderOpts) => void;
  linocutOpts: LinocutRenderOpts;
  onLinocutChange: (next: LinocutRenderOpts) => void;
  linocutWarning: boolean;
  linocutThinPct: number;
  ditherOpts: DitherRenderOpts;
  onDitherChange: (next: DitherRenderOpts) => void;
}

const SHAPE_OPTIONS = [
  { id: 'dot', label: 'نقاط دائرية (Dot)' },
  { id: 'line', label: 'خطوط (Line)' },
  { id: 'square', label: 'مربعات (Square)' },
] as const;

const INK_PRESETS = [
  { id: '#18181b', label: 'حبر أسود' },
  { id: '#1d3557', label: 'أزرق نيلي' },
  { id: '#9b2226', label: 'أحمر طباعة' },
  { id: '#1b4332', label: 'أخضر داكن' },
] as const;

export const PrintModesPanel: React.FC<PrintModesPanelProps> = ({
  mode,
  screenOpts,
  onScreenChange,
  onAutoExtractInks,
  halftoneOpts,
  onHalftoneChange,
  linocutOpts,
  onLinocutChange,
  linocutWarning,
  linocutThinPct,
  ditherOpts,
  onDitherChange,
}) => {
  if (mode === 'screen') {
    const moveInk = (idx: number, dir: -1 | 1) => {
      const next = [...screenOpts.inks];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return;
      [next[idx], next[target]] = [next[target], next[idx]];
      onScreenChange({ ...screenOpts, inks: next });
    };

    const updateInkHex = (idx: number, hex: string) => {
      const next = screenOpts.inks.map((item, i) => (i === idx ? { ...item, hex } : item));
      onScreenChange({ ...screenOpts, inks: next });
    };

    const toggleVisible = (idx: number) => {
      const next = screenOpts.inks.map((item, i) => (i === idx ? { ...item, visible: !item.visible } : item));
      onScreenChange({ ...screenOpts, inks: next, soloId: null });
    };

    return (
      <>
        <LabPanel title="طبقات الأحبار (2–6 أحبار)">
          <div className="space-y-3">
            <LabSlider
              label="عدد أحبار الشاشة الحريرية"
              value={screenOpts.inks.length}
              min={2}
              max={6}
              onChange={(v) => onAutoExtractInks(Math.round(v))}
            />

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full gap-1.5"
              onClick={() => onAutoExtractInks(screenOpts.inks.length)}
            >
              <Sparkles className="h-3.5 w-3.5" />
              استخرج أفضل أحبار من الصورة تلقائيا
            </Button>

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-muted-foreground">
                ترتيب الطباعة (من الطبقة الأولى بالأعلى إلى الأخيرة بالأسفل):
              </div>
              {screenOpts.inks.map((ink, idx) => {
                const rgb = hexToRgb(ink.hex) ?? [20, 20, 24];
                const isSolo = screenOpts.soloId === ink.id;
                return (
                  <div
                    key={ink.id}
                    className={`flex items-center gap-2 rounded-2xl border p-2 ${
                      isSolo ? 'border-primary bg-primary/5' : 'border-border bg-background'
                    }`}
                  >
                    <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border">
                      <span className="sr-only">اختر لون الطبقة {idx + 1}</span>
                      <input
                        type="color"
                        value={ink.hex}
                        onChange={(e) => updateInkHex(idx, e.target.value)}
                        className="absolute -inset-2 h-12 w-12 cursor-pointer"
                      />
                    </label>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-black text-foreground">
                        طبقة {idx + 1}: {colorName(rgb)}
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                        {ink.hex.toUpperCase()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant={isSolo ? 'default' : 'outline'}
                        className="h-7 w-7"
                        aria-label={`عرض الطبقة ${idx + 1} وحدها`}
                        aria-pressed={isSolo}
                        title="عرض هذه الطبقة وحدها"
                        onClick={() =>
                          onScreenChange({ ...screenOpts, soloId: isSolo ? null : ink.id })
                        }
                      >
                        <Focus className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        aria-label={ink.visible ? `إخفاء الطبقة ${idx + 1}` : `إظهار الطبقة ${idx + 1}`}
                        onClick={() => toggleVisible(idx)}
                      >
                        {ink.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        disabled={idx === 0}
                        aria-label={`نقل الطبقة ${idx + 1} للأعلى`}
                        onClick={() => moveInk(idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        disabled={idx === screenOpts.inks.length - 1}
                        aria-label={`نقل الطبقة ${idx + 1} للأسفل`}
                        onClick={() => moveInk(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </LabPanel>

        <LabPanel title="التطابق وتراكب الحبر (Registration & Overprint)">
          <div className="space-y-3">
            <LabSlider
              label="انزياح التطابق المتعمّد (Misregistration)"
              value={screenOpts.misregistration}
              min={0}
              max={10}
              unit="px"
              onChange={(v) => onScreenChange({ ...screenOpts, misregistration: Math.round(v) })}
            />
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground">
              <span>معاينة التراكب الشفاف (Overprint Multiply)</span>
              <input
                type="checkbox"
                checked={screenOpts.overprint}
                onChange={(e) => onScreenChange({ ...screenOpts, overprint: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
            </label>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              زيادة الانزياح تُظهر ما يحدث عندما لا تتطابق علامات الشاشات في الاستوديو، وتفعيل التراكب الشفاف يبين كيف يمتزج حبران عند التقائهما.
            </p>
          </div>
        </LabPanel>
      </>
    );
  }

  if (mode === 'halftone') {
    return (
      <LabPanel title="إعدادات النقاط النصفية (Halftone Screen)">
        <div className="space-y-4">
          <LabChoice
            label="نظام ألوان النقاط النصفية"
            value={halftoneOpts.cmykMode ? 'cmyk' : 'single'}
            onChange={(v) => onHalftoneChange({ ...halftoneOpts, cmykMode: v === 'cmyk' })}
            options={[
              { id: 'single', label: 'لون واحد (Mono)' },
              { id: 'cmyk', label: 'رباعي الألوان (CMYK)' },
            ]}
          />

          <LabChoice
            label="شكل النقطة النصفية"
            value={halftoneOpts.shape}
            onChange={(v) => onHalftoneChange({ ...halftoneOpts, shape: v as HalftoneShape })}
            options={SHAPE_OPTIONS}
          />

          <LabSlider
            label="حجم الخلية الشبكية (Cell Size)"
            value={halftoneOpts.cell}
            min={4}
            max={18}
            unit="px"
            onChange={(v) => onHalftoneChange({ ...halftoneOpts, cell: Math.round(v) })}
          />

          {!halftoneOpts.cmykMode ? (
            <>
              <LabSlider
                label="زاوية الشبكة (Screen Angle)"
                value={halftoneOpts.angle}
                min={0}
                max={90}
                unit="°"
                onChange={(v) => onHalftoneChange({ ...halftoneOpts, angle: Math.round(v) })}
              />
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-foreground">لون الحبر</div>
                <LabChoice
                  label="اختر لون حبر النقاط النصفية"
                  value={halftoneOpts.singleInkHex}
                  onChange={(v) => onHalftoneChange({ ...halftoneOpts, singleInkHex: v })}
                  options={INK_PRESETS}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2 rounded-2xl border border-border bg-background p-3">
              <div className="text-xs font-black text-foreground">
                ألواح CMYK وزواياها القياسية (تمنع التداخل Moiré):
              </div>
              {CMYK_PLATES.map((p) => {
                const checked = halftoneOpts.cmykVisible[p.id];
                return (
                  <label
                    key={p.id}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-border/70 px-2.5 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 font-bold text-foreground">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-border"
                        style={{ backgroundColor: p.hex }}
                        aria-hidden
                      />
                      {p.label}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                        {p.angle}°
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          onHalftoneChange({
                            ...halftoneOpts,
                            cmykVisible: { ...halftoneOpts.cmykVisible, [p.id]: e.target.checked },
                          })
                        }
                        className="h-4 w-4 accent-primary"
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </LabPanel>
    );
  }

  if (mode === 'linocut') {
    return (
      <LabPanel title="إعدادات الحفر باللينوكت (Linocut Relief)">
        <div className="space-y-4">
          <LabSlider
            label="عتبة الفصل بين الأسود والأبيض (Threshold)"
            value={linocutOpts.threshold}
            min={15}
            max={85}
            unit="%"
            onChange={(v) => onLinocutChange({ ...linocutOpts, threshold: Math.round(v) })}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={linocutOpts.mirror ? 'default' : 'outline'}
              className="gap-1.5"
              onClick={() => onLinocutChange({ ...linocutOpts, mirror: !linocutOpts.mirror })}
            >
              <FlipHorizontal2 className="h-4 w-4" />
              {linocutOpts.mirror ? 'معاينة لوح النحت (معكوس)' : 'معاينة الطبعة النهائية'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={linocutOpts.invert ? 'default' : 'outline'}
              onClick={() => onLinocutChange({ ...linocutOpts, invert: !linocutOpts.invert })}
            >
              اعكس البارز والغائر
            </Button>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-foreground">لون حبر الطباعة</div>
            <LabChoice
              label="اختر لون حبر اللينوكت"
              value={linocutOpts.inkHex}
              onChange={(v) => onLinocutChange({ ...linocutOpts, inkHex: v })}
              options={INK_PRESETS}
            />
          </div>

          {linocutWarning ? (
            <div className="flex items-start gap-2 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-black">تنبيه تفاصيل دقيقة جدا ({linocutThinPct}%)</div>
                <p className="mt-0.5 leading-relaxed text-foreground">
                  تحتوي الصورة على خطوط رفيعة ونقاط صغيرة قد تتكسر أثناء حفر اللينوليوم. جرّب تعديل العتبة لتبسيط الكتل البارزة.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-success/40 bg-success/10 p-3 text-xs font-bold text-success">
              سمك الكتل مناسب للحفر اليدوي (نسبة التفاصيل الدقيقة {linocutThinPct}%).
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            تذكّر: أي نص أو اتجاه ترسمه على لوح اللينوليوم سيظهر معكوسا على الورق عند الطباعة، لذلك فعّل «معاينة لوح النحت» قبل نقل الرسم إلى اللوح.
          </p>
        </div>
      </LabPanel>
    );
  }

  // Dither mode
  return (
    <LabPanel title="إعدادات التنقيط (Floyd-Steinberg Dithering)">
      <div className="space-y-4">
        <LabSlider
          label="التباين (Contrast)"
          value={ditherOpts.contrast}
          min={50}
          max={180}
          unit="%"
          onChange={(v) => onDitherChange({ ...ditherOpts, contrast: Math.round(v) })}
        />
        <LabSlider
          label="السطوع (Brightness)"
          value={ditherOpts.brightness}
          min={-35}
          max={35}
          unit="%"
          onChange={(v) => onDitherChange({ ...ditherOpts, brightness: Math.round(v) })}
        />
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-foreground">لون حبر التنقيط</div>
          <LabChoice
            label="اختر لون حبر التنقيط"
            value={ditherOpts.inkHex}
            onChange={(v) => onDitherChange({ ...ditherOpts, inkHex: v })}
            options={INK_PRESETS}
          />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          توزع خوارزمية فلويد وستاينبرغ خطأ التقريب على البكسلات المجاورة لإنتاج تدرجات رمادية مقنعة باستخدام حبر واحد فقط.
        </p>
      </div>
    </LabPanel>
  );
};
