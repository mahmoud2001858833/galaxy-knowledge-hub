import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Check, Copy, Download, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  LabChoice,
  LabLaw,
  LabLayout,
  LabPanel,
  LabReadouts,
  LabSlider,
} from '@/features/science-lab/LabKit';
import { canvasToPng, downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  HARMONIES,
  colorName,
  hexToRgb,
  readableOn,
  rgbToHsl,
  type Harmony,
} from './color';
import {
  HARMONY_OPTIONS,
  MAX_SAVED_PALETTES,
  SHARED_PALETTES_KEY,
  buildWheelPalette,
  hueToRyb,
  isWarmAngle,
  paletteToCssVars,
  parseSavedPalettes,
  type SavedPalette,
  type WheelMode,
} from './color-wheel';
import { ColorWheelStage } from './ColorWheelStage';
import { ColorWheelPaintMixer } from './ColorWheelPaintMixer';
import { ColorWheelContextAndQuiz } from './ColorWheelContextAndQuiz';

type ToolSection = 'wheel' | 'paint' | 'context' | 'saved';

interface ColorWheelState {
  angle: number;
  saturation: number;
  lightness: number;
  harmony: Harmony;
  mode: WheelMode;
  ratios: [number, number, number];
  roleOffset: number;
}

const DEFAULT_STATE: ColorWheelState = {
  angle: 205,
  saturation: 74,
  lightness: 50,
  harmony: 'triadic',
  mode: 'ryb',
  ratios: [60, 30, 10],
  roleOffset: 0,
};

function parseWheelState(raw: unknown): ColorWheelState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const validHarmonies = Object.keys(HARMONIES) as Harmony[];
  const validModes: WheelMode[] = ['ryb', 'hsl', 'oklch'];
  if (
    typeof r.angle !== 'number' ||
    typeof r.saturation !== 'number' ||
    typeof r.lightness !== 'number' ||
    typeof r.harmony !== 'string' ||
    !validHarmonies.includes(r.harmony as Harmony) ||
    typeof r.mode !== 'string' ||
    !validModes.includes(r.mode as WheelMode)
  ) {
    return null;
  }
  const ratios: [number, number, number] =
    Array.isArray(r.ratios) &&
    r.ratios.length === 3 &&
    r.ratios.every((x) => typeof x === 'number' && Number.isFinite(x))
      ? [r.ratios[0], r.ratios[1], r.ratios[2]]
      : [60, 30, 10];
  return {
    angle: Math.min(359, Math.max(0, Math.round(r.angle))),
    saturation: Math.min(100, Math.max(10, Math.round(r.saturation))),
    lightness: Math.min(85, Math.max(15, Math.round(r.lightness))),
    harmony: r.harmony as Harmony,
    mode: r.mode as WheelMode,
    ratios,
    roleOffset: typeof r.roleOffset === 'number' ? Math.max(0, Math.round(r.roleOffset)) : 0,
  };
}

const WHEEL_MODE_OPTIONS = [
  { id: 'ryb', label: 'عجلة الرسام (RYB)' },
  { id: 'hsl', label: 'عجلة الشاشة (HSL)' },
  { id: 'oklch', label: 'إدراكية (OKLCH)' },
] as const;

const SECTION_OPTIONS = [
  { id: 'wheel', label: 'عجلة الألوان والمعاينة' },
  { id: 'paint', label: 'مدرّب مزج الألوان' },
  { id: 'context', label: 'سياق اللون والاختبار' },
  { id: 'saved', label: 'اللوحات المحفوظة' },
] as const;

const WHEEL_MODE_DESC: Record<WheelMode, string> = {
  ryb: 'عجلة الرسام (أحمر، أصفر، أزرق) توافق مزج الأصباغ التقليدي، فيقابل الأحمر الأخضر ويقابل الأزرق البرتقالي.',
  hsl: 'عجلة الشاشة (HSL) مبنية على ضوء الشاشات (أحمر، أخضر، أزرق)، فتضع السماوي مقابل الأحمر.',
  oklch: 'عجلة الشاشة الإدراكية (OKLCH) توازن السطوع المدرك للعين بحيث تبدو الدرجات المتساوية متكافئة بصريا.',
};

async function exportPalettePng(name: string, colors: string[], ratios?: [number, number, number]) {
  const width = 1200;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Neutral paper card background for exported artwork sheet
  ctx.fillStyle = '#f8f7f3';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 28px Cairo, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(name || 'لوحة ألوان', width - 48, 56);

  ctx.fillStyle = '#52525b';
  ctx.font = '600 16px Cairo, sans-serif';
  const subtitle = ratios
    ? `التوزيع: ${ratios[0]}% · ${ratios[1]}% · ${ratios[2]}%`
    : `${colors.length} ألوان`;
  ctx.fillText(subtitle, width - 48, 86);

  const pad = 48;
  const gap = 16;
  const count = Math.max(1, colors.length);
  const swW = (width - pad * 2 - gap * (count - 1)) / count;
  const swY = 120;
  const swH = 340;

  colors.forEach((hex, idx) => {
    const x = pad + idx * (swW + gap);
    const rgb = hexToRgb(hex) ?? [128, 128, 128];
    ctx.fillStyle = hex;
    ctx.fillRect(x, swY, swW, swH);

    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, swY, swW, swH);

    ctx.fillStyle = readableOn(rgb);
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(hex.toUpperCase(), x + swW / 2, swY + swH - 42);

    ctx.font = 'bold 16px Cairo, sans-serif';
    ctx.fillText(colorName(rgb), x + swW / 2, swY + swH - 16);
  });

  ctx.fillStyle = '#71717a';
  ctx.font = '600 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(colors.map((c) => c.toUpperCase()).join('  ·  '), pad, height - 32);

  const safeFile = (name.trim() || 'palette').replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40);
  await canvasToPng(canvas, `${safeFile}.png`);
}

function formatPaletteCount(n: number): string {
  if (n === 0) return '0 لوحات';
  if (n === 1) return 'لوحة واحدة';
  if (n === 2) return 'لوحتان';
  if (n <= 10) return `${n} لوحات`;
  return `${n} لوحة`;
}

const ColorWheelLab: React.FC = () => {
  const [state, setState] = useStored<ColorWheelState>('color-wheel', DEFAULT_STATE, parseWheelState);
  const [savedPalettes, setSavedPalettes] = useStored<SavedPalette[]>(
    SHARED_PALETTES_KEY,
    [],
    parseSavedPalettes,
  );
  const [section, setSection] = useState<ToolSection>('wheel');
  const [paletteName, setPaletteName] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedCss, setCopiedCss] = useState(false);

  const swatches = useMemo(
    () =>
      buildWheelPalette(
        state.angle,
        state.saturation / 100,
        state.lightness / 100,
        state.harmony,
        state.mode,
      ),
    [state.angle, state.saturation, state.lightness, state.harmony, state.mode],
  );

  const currentColors = useMemo(() => swatches.map((s) => s.hex), [swatches]);

  const handleSavePalette = (e: React.FormEvent) => {
    e.preventDefault();
    const label = paletteName.trim() || `${HARMONIES[state.harmony].name} (${swatches[0]?.name ?? 'لوحة'})`;
    setSavedPalettes((prev) => [{ name: label, colors: currentColors }, ...prev].slice(0, MAX_SAVED_PALETTES));
    setPaletteName('');
    setStatusMsg(`حفظت اللوحة «${label}» في قائمة اللوحات.`);
  };

  const handleDeletePalette = (idx: number) => {
    setSavedPalettes((prev) => prev.filter((_, i) => i !== idx));
    setStatusMsg('حذفت اللوحة من القائمة.');
  };

  const handleLoadPalette = (p: SavedPalette) => {
    const first = p.colors[0];
    const rgb = first ? hexToRgb(first) : null;
    if (rgb) {
      const [h, s, l] = rgbToHsl(rgb);
      const mappedAngle = state.mode === 'ryb' ? Math.round(hueToRyb(h)) : Math.round(h);
      setState((prev) => ({
        ...prev,
        angle: mappedAngle,
        saturation: Math.min(100, Math.max(15, Math.round(s * 100))),
        lightness: Math.min(82, Math.max(20, Math.round(l * 100))),
      }));
      setSection('wheel');
      setStatusMsg(`حملت اللون الأساسي من «${p.name}» على العجلة.`);
    }
  };

  const handleExportCss = (name: string, colors: string[]) => {
    const css = paletteToCssVars(name, colors, state.ratios);
    const safeFile = (name.trim() || 'palette').replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40);
    downloadText(css, `${safeFile}.css`, 'text/css');
    setStatusMsg('تم تنزيل ملف متغيرات CSS.');
  };

  const handleCopyCss = (name: string, colors: string[]) => {
    const css = paletteToCssVars(name, colors, state.ratios);
    if (!navigator.clipboard?.writeText) {
      setStatusMsg('تعذّر النسخ التلقائي؛ استخدم زر تنزيل CSS.');
      return;
    }
    navigator.clipboard
      .writeText(css)
      .then(() => {
        setCopiedCss(true);
        setStatusMsg('تم النسخ إلى الحافظة.');
        window.setTimeout(() => setCopiedCss(false), 2000);
      })
      .catch(() => {
        setStatusMsg('تعذّر النسخ إلى الحافظة؛ استخدم زر تنزيل CSS.');
      });
  };

  const handleReset = () => {
    setState(DEFAULT_STATE);
    setConfirmReset(false);
    setStatusMsg('أعيدت إعدادات العجلة إلى الوضع الافتراضي.');
  };

  const activeName = paletteName.trim() || `${HARMONIES[state.harmony].name} — ${swatches[0]?.name ?? ''}`;

  return (
    <div className="space-y-4">
      {/* Section navigation & reset bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 sm:px-4">
        <LabChoice
          label="أقسام مختبر عجلة الألوان"
          value={section}
          onChange={(v) => setSection(v as ToolSection)}
          options={SECTION_OPTIONS}
        />

        <div className="flex items-center gap-2">
          {!confirmReset ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmReset(true)}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-destructive">إعادة ضبط العجلة؟</span>
              <Button type="button" size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={handleReset}>
                نعم
              </Button>
              <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          )}
        </div>
      </div>

      {section === 'wheel' && (
        <LabLayout
          controls={
            <>
              <LabPanel title="نظام العجلة">
                <div className="space-y-2.5">
                  <LabChoice
                    label="اختر نوع عجلة الألوان"
                    value={state.mode}
                    onChange={(v) => setState((prev) => ({ ...prev, mode: v as WheelMode }))}
                    options={WHEEL_MODE_OPTIONS}
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">{WHEEL_MODE_DESC[state.mode]}</p>
                </div>
              </LabPanel>

              <LabPanel title="التناسق اللوني (Colour Harmony)">
                <LabChoice
                  label="اختر نوع التناسق اللوني"
                  value={state.harmony}
                  onChange={(v) => setState((prev) => ({ ...prev, harmony: v as Harmony }))}
                  options={HARMONY_OPTIONS.map((o) => ({ id: o.id, label: o.label }))}
                />
              </LabPanel>

              <LabPanel title="الزاوية والتشبع والسطوع">
                <div className="space-y-3.5">
                  <LabSlider
                    label="زاوية الصبغة (Hue)"
                    value={state.angle}
                    min={0}
                    max={359}
                    unit="°"
                    onChange={(v) => setState((prev) => ({ ...prev, angle: Math.round(v) }))}
                  />
                  <LabSlider
                    label="التشبع (Saturation)"
                    value={state.saturation}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(v) => setState((prev) => ({ ...prev, saturation: Math.round(v) }))}
                  />
                  <LabSlider
                    label="السطوع (Lightness)"
                    value={state.lightness}
                    min={15}
                    max={85}
                    unit="%"
                    onChange={(v) => setState((prev) => ({ ...prev, lightness: Math.round(v) }))}
                  />
                </div>
              </LabPanel>

              <LabPanel title="حفظ وتصدير اللوحة">
                <form onSubmit={handleSavePalette} className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="cw-palette-name" className="text-xs font-bold text-foreground">
                      اسم اللوحة
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="cw-palette-name"
                        type="text"
                        value={paletteName}
                        onChange={(e) => setPaletteName(e.target.value)}
                        placeholder="مثال: ملصق معرض الربيع"
                        maxLength={60}
                        className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                      <Button type="submit" size="sm" className="shrink-0 gap-1.5">
                        <BookmarkPlus className="h-4 w-4" />
                        احفظ
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => void exportPalettePng(activeName, currentColors, state.ratios)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل PNG
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => handleExportCss(activeName, currentColors)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل CSS
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => handleCopyCss(activeName, currentColors)}
                    >
                      {copiedCss ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCss ? 'تم النسخ' : 'نسخ CSS'}
                    </Button>
                  </div>

                  <div className="text-[11px] text-muted-foreground">
                    المحفوظ لديك: {formatPaletteCount(savedPalettes.length)} (الحد الأقصى 24 لوحة، مشتركة مع أداة «لوحة من صورة»).
                  </div>
                </form>
              </LabPanel>
            </>
          }
          stage={
            <ColorWheelStage
              angle={state.angle}
              saturation={state.saturation / 100}
              lightness={state.lightness / 100}
              harmony={state.harmony}
              mode={state.mode}
              swatches={swatches}
              ratios={state.ratios}
              roleOffset={state.roleOffset}
              onAngleChange={(angle) => setState((prev) => ({ ...prev, angle }))}
              onRatiosChange={(ratios) => setState((prev) => ({ ...prev, ratios }))}
              onRotateRoles={() => setState((prev) => ({ ...prev, roleOffset: (prev.roleOffset + 1) % Math.max(1, swatches.length) }))}
            />
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'اللون الأساسي', value: swatches[0]?.hex.toUpperCase() ?? '—' },
                  { label: 'الزاوية', value: String(state.angle), unit: '°', tone: 'gold' },
                  {
                    label: 'حرارة اللون',
                    value: isWarmAngle(state.angle, state.mode) ? 'Warm' : 'Cool',
                    tone: isWarmAngle(state.angle, state.mode) ? 'warning' : 'primary',
                  },
                  { label: 'التوزيع', value: `${state.ratios[0]}-${state.ratios[1]}-${state.ratios[2]}`, tone: 'success' },
                ]}
              />
              <LabLaw
                title="قاعدة التناسق اللوني"
                formulas={[
                  `${HARMONIES[state.harmony].en}: ${HARMONIES[state.harmony].offsets.map((o) => `${o >= 0 ? '+' : ''}${o}°`).join(' , ')}`,
                  `60-30-10 = ${state.ratios[0]}% + ${state.ratios[1]}% + ${state.ratios[2]}%`,
                ]}
                note="التناسق اللوني نقطة بداية لتنظيم علاقة الألوان، لكن السطوع (Value) والتباين ومساحة كل لون في التصميم هي التي تصنع الوضوح والتوازن."
              />
            </>
          }
        />
      )}

      {section === 'paint' && (
        <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-inner">
          <ColorWheelPaintMixer />
        </div>
      )}

      {section === 'context' && (
        <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-inner">
          <ColorWheelContextAndQuiz />
        </div>
      )}

      {section === 'saved' && (
        <LabPanel title={`اللوحات المحفوظة (${formatPaletteCount(savedPalettes.length)} / 24)`}>
          {savedPalettes.length === 0 ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              لا توجد لوحات محفوظة بعد. عد إلى «عجلة الألوان والمعاينة» واحفظ لوحتك الأولى، أو أرسل لوحة مستخرجة من أداة «لوحة من صورة».
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {savedPalettes.map((pal, idx) => (
                <div key={`${pal.name}-${idx}`} className="rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate text-sm font-black text-foreground">{pal.name}</div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      aria-label={`حذف لوحة ${pal.name}`}
                      onClick={() => handleDeletePalette(idx)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="mt-2 flex h-12 overflow-hidden rounded-xl border border-border">
                    {pal.colors.map((hex, ci) => (
                      <div
                        key={`${hex}-${ci}`}
                        className="flex-1"
                        style={{ backgroundColor: hex }}
                        title={hex.toUpperCase()}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 font-mono text-[10px] text-muted-foreground" dir="ltr">
                    {pal.colors.map((hex, ci) => (
                      <span key={`${hex}-${ci}`} className="rounded bg-muted px-1.5 py-0.5">
                        {hex.toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Button type="button" size="sm" variant="outline" onClick={() => handleLoadPalette(pal)}>
                      افتح على العجلة
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void exportPalettePng(pal.name, pal.colors)}
                    >
                      PNG
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleExportCss(pal.name, pal.colors)}
                    >
                      CSS
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </LabPanel>
      )}

      <div aria-live="polite" className="min-h-[1.25rem] text-xs font-bold text-primary">
        {statusMsg}
      </div>
    </div>
  );
};

export default ColorWheelLab;
