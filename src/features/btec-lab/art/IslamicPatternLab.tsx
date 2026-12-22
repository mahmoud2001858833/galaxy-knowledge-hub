import React, { useMemo, useRef, useState } from 'react';
import { Download, Layers, Printer, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '@/features/science-lab/LabKit';
import { downloadBlob, downloadText, svgToPng } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  KUFIC_STARTERS,
  MATERIAL_PALETTES,
  TILING_LIST,
  patternFor,
  toSvg,
  type LineStyle,
  type PatternFace,
  type TilingKind,
} from './islamic-geometry';
import IslamicPatternConstructions from './IslamicPatternConstructions';
import IslamicPatternKufic from './IslamicPatternKufic';
import IslamicPatternStage from './IslamicPatternStage';

type TabMode = 'pattern' | 'steps' | 'kufic';

interface StoredState {
  tiling: TilingKind;
  angle: number;
  offset: number;
  lineStyle: LineStyle;
  bandWidth: number;
  size: number;
  rotation: number;
  paletteId: string;
  showPolygons: boolean;
  showSymmetry: boolean;
  signatureColors: Record<string, string>;
  faceColors: Record<string, string>;
  kufic: boolean[];
}

const KUFIC_COLS = 15;
const KUFIC_ROWS = 11;

function defaultKufic(): boolean[] {
  const s = KUFIC_STARTERS[0];
  const cells = Array.from({ length: KUFIC_COLS * KUFIC_ROWS }, () => false);
  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      cells[r * KUFIC_COLS + c] = s.pattern[r]?.[c] === '#';
    }
  }
  return cells;
}

const DEFAULT_STATE: StoredState = {
  tiling: '4.8.8',
  angle: 67.5,
  offset: 0,
  lineStyle: 'weave',
  bandWidth: 6,
  size: 56,
  rotation: 0,
  paletteId: 'zellige',
  showPolygons: false,
  showSymmetry: false,
  signatureColors: {},
  faceColors: {},
  kufic: defaultKufic(),
};

const VALID_TILINGS = new Set<string>(TILING_LIST.map((t) => t.id));
const VALID_STYLES = new Set<string>(['line', 'band', 'weave']);

function parseStored(raw: unknown): StoredState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.tiling !== 'string' || !VALID_TILINGS.has(o.tiling)) return null;
  if (typeof o.angle !== 'number' || !Number.isFinite(o.angle)) return null;
  const kuficRaw = Array.isArray(o.kufic) && o.kufic.length === KUFIC_COLS * KUFIC_ROWS
    ? o.kufic.map(Boolean)
    : defaultKufic();
  return {
    tiling: o.tiling as TilingKind,
    angle: Math.min(85, Math.max(15, o.angle)),
    offset: typeof o.offset === 'number' && Number.isFinite(o.offset) ? Math.min(0.3, Math.max(-0.3, o.offset)) : 0,
    lineStyle: typeof o.lineStyle === 'string' && VALID_STYLES.has(o.lineStyle) ? (o.lineStyle as LineStyle) : 'weave',
    bandWidth: typeof o.bandWidth === 'number' && Number.isFinite(o.bandWidth) ? Math.min(14, Math.max(2, o.bandWidth)) : 6,
    size: typeof o.size === 'number' && Number.isFinite(o.size) ? Math.min(110, Math.max(30, o.size)) : 56,
    rotation: typeof o.rotation === 'number' && Number.isFinite(o.rotation) ? Math.min(90, Math.max(-90, o.rotation)) : 0,
    paletteId: typeof o.paletteId === 'string' && MATERIAL_PALETTES.some((p) => p.id === o.paletteId) ? o.paletteId : 'zellige',
    showPolygons: Boolean(o.showPolygons),
    showSymmetry: Boolean(o.showSymmetry),
    signatureColors: o.signatureColors && typeof o.signatureColors === 'object' ? (o.signatureColors as Record<string, string>) : {},
    faceColors: o.faceColors && typeof o.faceColors === 'object' ? (o.faceColors as Record<string, string>) : {},
    kufic: kuficRaw,
  };
}

const STAGE_W = 600;
const STAGE_H = 600;

const IslamicPatternLab: React.FC = () => {
  const [state, setState] = useStored<StoredState>('art/islamic-pattern', DEFAULT_STATE, parseStored);
  const [tab, setTab] = useState<TabMode>('pattern');
  const [paintMode, setPaintMode] = useState<'group' | 'single'>('group');
  const [activeSwatchIdx, setActiveSwatchIdx] = useState(0);
  const [pngSize, setPngSize] = useState<'1200' | '2000' | '3000'>('2000');
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);

  const palette = MATERIAL_PALETTES.find((p) => p.id === state.paletteId) ?? MATERIAL_PALETTES[0];
  const activeColor = palette.fills[activeSwatchIdx % palette.fills.length];

  const pattern = useMemo(
    () => patternFor(state.tiling, STAGE_W, STAGE_H, state.size, state.angle, state.offset),
    [state.tiling, state.size, state.angle, state.offset],
  );

  const tilingMeta = TILING_LIST.find((t) => t.id === state.tiling)!;

  const update = (patch: Partial<StoredState>) => setState((prev) => ({ ...prev, ...patch }));

  const handlePaintFace = (face: PatternFace) => {
    if (paintMode === 'group') {
      setState((prev) => ({
        ...prev,
        signatureColors: { ...prev.signatureColors, [face.signature]: activeColor },
      }));
      setStatusMsg('تم تلوين جميع المناطق المتماثلة باللون المختار.');
    } else {
      setState((prev) => ({
        ...prev,
        faceColors: { ...prev.faceColors, [face.id]: activeColor },
      }));
      setStatusMsg('تم تلوين المنطقة المختارة فقط.');
    }
  };

  const exportSvgFile = (coloringPage: boolean) => {
    const markup = toSvg(pattern, {
      lineStyle: state.lineStyle,
      bandWidth: state.bandWidth,
      palette,
      rotationDeg: state.rotation,
      showPolygons: state.showPolygons && !coloringPage,
      coloringPage,
      signatureColors: state.signatureColors,
      faceColors: state.faceColors,
    });
    downloadText(markup, coloringPage ? `islamic-coloring-${state.tiling}.svg` : `islamic-pattern-${state.tiling}.svg`, 'image/svg+xml');
    setStatusMsg(coloringPage ? 'تم حفظ صفحة التلوين بصيغة SVG.' : 'تم حفظ الزخرفة بصيغة SVG.');
  };

  const exportPngFile = async (coloringPage: boolean) => {
    const width = Number(pngSize);
    if (!coloringPage && svgRef.current) {
      await svgToPng(svgRef.current, `islamic-pattern-${state.tiling}-${width}px.png`, width, palette.background);
      setStatusMsg(`تم حفظ الصورة بدقة ${width} بكسل.`);
      return;
    }
    const markup = toSvg(pattern, {
      lineStyle: state.lineStyle,
      bandWidth: state.bandWidth,
      palette,
      rotationDeg: state.rotation,
      coloringPage: true,
    });
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = new Image();
      await new Promise<void>((ok, fail) => {
        img.onload = () => ok();
        img.onerror = () => fail(new Error('svg'));
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = width;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, width);
      ctx.drawImage(img, 0, 0, width, width);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        downloadBlob(blob, `islamic-coloring-${state.tiling}-${width}px.png`);
        setStatusMsg('تم حفظ صفحة التلوين بصيغة PNG.');
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const uniqueTypes = useMemo(() => new Set(pattern.faces.map((f) => f.signature)).size, [pattern.faces]);

  return (
    <div className="space-y-4">
      {/* Top mode switcher + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 sm:px-4">
        <LabChoice
          label="أقسام أداة الزخرفة الهندسية"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'pattern', label: 'الزخرفة النجمية (Hankin)' },
            { id: 'steps', label: 'خطوات البناء بالفرجار' },
            { id: 'kufic', label: 'الخط الكوفي المربع' },
          ]}
        />

        <div className="flex items-center gap-2">
          {!confirmReset ? (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setConfirmReset(true)}>
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-foreground">مسح التعديلات؟</span>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-7 px-2.5 text-xs"
                onClick={() => {
                  setState({ ...DEFAULT_STATE, kufic: defaultKufic() });
                  setConfirmReset(false);
                  setStatusMsg('تمت إعادة الأداة إلى الوضع الافتراضي.');
                }}
              >
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          )}
        </div>
      </div>

      {tab === 'steps' && <IslamicPatternConstructions />}

      {tab === 'kufic' && (
        <IslamicPatternKufic
          cols={KUFIC_COLS}
          rows={KUFIC_ROWS}
          cells={state.kufic}
          onChange={(next) => update({ kufic: next })}
        />
      )}

      {tab === 'pattern' && (
        <LabLayout
          controls={
            <>
              <LabPanel title="التبليط والهندسة (Polygons in Contact)">
                <div className="space-y-3">
                  <LabChoice
                    label="اختر نوع التبليط"
                    value={state.tiling}
                    onChange={(next) => {
                      const m = TILING_LIST.find((t) => t.id === next);
                      update({
                        tiling: next,
                        angle: m?.defaultAngle ?? 60,
                        signatureColors: {},
                        faceColors: {},
                      });
                    }}
                    options={TILING_LIST.map((t) => ({ id: t.id, label: `${t.id} ${t.name}` }))}
                  />
                  <LabSlider label="زاوية التماس" value={state.angle} min={15} max={85} step={0.5} unit="°" onChange={(v) => update({ angle: v })} />
                  <LabSlider label="إزاحة نقطتي التماس" value={state.offset} min={-0.3} max={0.3} step={0.02} onChange={(v) => update({ offset: v })} />
                  <LabSlider label="حجم الوحدة" value={state.size} min={32} max={100} step={2} unit="px" onChange={(v) => update({ size: v })} />
                  <LabSlider label="الدوران" value={state.rotation} min={-90} max={90} step={5} unit="°" onChange={(v) => update({ rotation: v })} />
                </div>
              </LabPanel>

              <LabPanel title="الأسلوب والشريط (Interlacing)">
                <div className="space-y-3">
                  <LabChoice
                    label="نمط الخط"
                    value={state.lineStyle}
                    onChange={(v) => update({ lineStyle: v })}
                    options={[
                      { id: 'line', label: 'خط مفرد' },
                      { id: 'band', label: 'شريط' },
                      { id: 'weave', label: 'مضفور (فوق وتحت)' },
                    ]}
                  />
                  <LabSlider label="عرض الشريط" value={state.bandWidth} min={2} max={14} step={0.5} unit="px" onChange={(v) => update({ bandWidth: v })} />

                  <div className="flex flex-wrap gap-3 pt-1">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                      <input
                        type="checkbox"
                        checked={state.showPolygons}
                        onChange={(e) => update({ showPolygons: e.target.checked })}
                        className="h-4 w-4 accent-primary"
                      />
                      إظهار المضلعات الأساسية
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                      <input
                        type="checkbox"
                        checked={state.showSymmetry}
                        onChange={(e) => update({ showSymmetry: e.target.checked })}
                        className="h-4 w-4 accent-primary"
                      />
                      مراكز التماثل والمرايا
                    </label>
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="الخامات وتلوين المناطق">
                <div className="space-y-3">
                  <LabChoice
                    label="اختر لوحة الخامة"
                    value={state.paletteId}
                    onChange={(id) => update({ paletteId: id, signatureColors: {}, faceColors: {} })}
                    options={MATERIAL_PALETTES.map((p) => ({ id: p.id, label: p.name }))}
                  />

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">اختر لونا ثم اضغط على أي منطقة في الزخرفة:</div>
                    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="ألوان التلوين">
                      {palette.fills.map((hex, i) => (
                        <button
                          key={hex + i}
                          type="button"
                          role="radio"
                          aria-checked={activeSwatchIdx === i}
                          aria-label={`لون ${i + 1}`}
                          onClick={() => setActiveSwatchIdx(i)}
                          className={`h-8 w-8 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            activeSwatchIdx === i ? 'scale-110 border-primary ring-2 ring-primary/40' : 'border-border'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <LabChoice
                    label="نطاق التلوين عند الضغط"
                    value={paintMode}
                    onChange={setPaintMode}
                    options={[
                      { id: 'group', label: 'كل المناطق المتماثلة' },
                      { id: 'single', label: 'منطقة واحدة فقط' },
                    ]}
                  />

                  {(Object.keys(state.signatureColors).length > 0 || Object.keys(state.faceColors).length > 0) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => update({ signatureColors: {}, faceColors: {} })}
                    >
                      استعادة ألوان الخامة
                    </Button>
                  )}
                </div>
              </LabPanel>

              <LabPanel title="التصدير والطباعة">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground">دقة PNG:</span>
                    <LabChoice
                      label="دقة صورة PNG"
                      value={pngSize}
                      onChange={setPngSize}
                      options={[
                        { id: '1200', label: '1200 px' },
                        { id: '2000', label: '2000 px' },
                        { id: '3000', label: '3000 px' },
                      ]}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" className="gap-1.5" onClick={() => exportSvgFile(false)}>
                      <Download className="h-4 w-4" />
                      حفظ SVG
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => void exportPngFile(false)}>
                      <Download className="h-4 w-4" />
                      حفظ PNG
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => void exportPngFile(true)}>
                      <Printer className="h-4 w-4" />
                      صفحة تلوين (أبيض وأسود)
                    </Button>
                  </div>
                  {statusMsg && (
                    <p className="text-xs font-bold text-success" aria-live="polite">
                      {statusMsg}
                    </p>
                  )}
                </div>
              </LabPanel>
            </>
          }
          stage={
            <IslamicPatternStage
              pattern={pattern}
              lineStyle={state.lineStyle}
              bandWidth={state.bandWidth}
              rotationDeg={state.rotation}
              palette={palette}
              showPolygons={state.showPolygons}
              showSymmetry={state.showSymmetry}
              signatureColors={state.signatureColors}
              faceColors={state.faceColors}
              paintMode={paintMode}
              onPaintFace={handlePaintFace}
              svgRef={svgRef}
            />
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'التبليط', value: state.tiling },
                  { label: 'زاوية التماس', value: fmt(state.angle, 1), unit: '°', tone: 'gold' },
                  { label: 'المناطق المغلقة', value: String(pattern.faces.length), tone: 'success' },
                  { label: 'أنواع المناطق', value: String(uniqueTypes), tone: 'warning' },
                ]}
              />
              <LabLaw
                title="طريقة هانكن للمضلعات المتلامسة (Hankin Polygons-in-Contact)"
                formulas={[
                  `Tiling = ${state.tiling}`,
                  `θ = ${fmt(state.angle, 1)}°`,
                  `δ = ${fmt(state.offset, 2)}`,
                  `Cn = C${tilingMeta.fold}`,
                ]}
                note={`المضلعات في هذا التبليط: ${tilingMeta.polygonsLabel}. تظهر الزخارف الهندسية النجمية تاريخيا في فنون العمارة الإسلامية مثل بلاط الزليج والحفر على الخشب والحجر وتذهيب المخطوطات، وتقوم على تبليط منتظم مخفي تنطلق فيه الأشعة من منتصف كل ضلع بزاوية تماس θ.`}
              />
              {state.showSymmetry && (
                <div className="flex items-start gap-2 rounded-2xl border border-border bg-card p-3 text-xs text-muted-foreground">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>
                    الدوائر المرقمة تبيّن <strong className="text-foreground">مراكز الدوران (Rotation Centres)</strong> وعدد مرات تطابق النمط في الدورة الكاملة، والخطوط المتقطعة تبيّن <strong className="text-foreground">محاور الانعكاس (Mirror Lines)</strong>.
                  </span>
                </div>
              )}
              {state.showPolygons && (
                <div className="flex items-start gap-2 rounded-2xl border border-border bg-card p-3 text-xs text-muted-foreground">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    الخطوط المتقطعة تظهر الشبكة الهندسية الأساسية التي تتلامس فيها المضلعات ضلعا لضلع؛ لاحظ كيف ينطلق كل خطين من منتصف كل ضلع مشترك.
                  </span>
                </div>
              )}
            </>
          }
        />
      )}
    </div>
  );
};

export default IslamicPatternLab;
