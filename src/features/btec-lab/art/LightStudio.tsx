import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, EyeOff, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import {
  PORTRAIT_PRESETS,
  ZONE_META,
  getZoneCallouts,
  renderScene,
  type LightParams,
  type ShapeKind,
} from './light-render';

export interface StudioState {
  shape: Exclude<ShapeKind, 'head'>;
  light: LightParams;
  valueSteps: number; // 0, 3, 5, 9
  monochrome: boolean;
  showZones: boolean;
}

const SHAPES: { id: Exclude<ShapeKind, 'head'>; label: string }[] = [
  { id: 'sphere', label: 'كرة' },
  { id: 'cube', label: 'مكعب' },
  { id: 'cylinder', label: 'أسطوانة' },
  { id: 'cone', label: 'مخروط' },
  { id: 'vase', label: 'مزهرية' },
];

const VALUE_STEPS_OPTS = [
  { id: '0', label: 'متدرّج' },
  { id: '3', label: '3 درجات' },
  { id: '5', label: '5 درجات' },
  { id: '9', label: '9 درجات' },
] as const;

const LOW_W = 148;
const LOW_H = 111;
const HIGH_W = 340;
const HIGH_H = 255;

interface Props {
  portraitMode: boolean;
  state: StudioState;
  onChange: (updater: (prev: StudioState) => StudioState) => void;
}

export const LightStudio: React.FC<Props> = ({ portraitMode, state, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [activePreset, setActivePreset] = useState<'front' | 'split' | 'rembrandt' | 'rim'>('rembrandt');
  const [exportNote, setExportNote] = useState<string | null>(null);

  const activeShape: ShapeKind = portraitMode ? 'head' : state.shape;

  // Render fast low-res while dragging, then refine cleanly after pointer release or short idle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const paint = (w: number, h: number) => {
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const pixels = renderScene(w, h, {
        shape: activeShape,
        light: state.light,
        valueSteps: state.valueSteps,
        monochrome: state.monochrome,
      });
      ctx.putImageData(new ImageData(pixels, w, h), 0, 0);
    };

    paint(LOW_W, LOW_H);
    if (dragging) return;
    const timer = window.setTimeout(() => paint(HIGH_W, HIGH_H), 90);
    return () => window.clearTimeout(timer);
  }, [activeShape, state.light, state.valueSteps, state.monochrome, dragging]);

  const updateLight = (patch: Partial<LightParams>) => {
    onChange((prev) => ({ ...prev, light: { ...prev.light, ...patch } }));
  };

  // Map azimuth [-180..180] and elevation [5..85] to normalized handle coordinates on stage
  const lampHandle = useMemo(() => {
    const clampedAz = Math.max(-135, Math.min(135, state.light.azimuth));
    const x = 0.5 + (clampedAz / 135) * 0.42;
    const y = 0.72 - ((state.light.elevation - 5) / 80) * 0.6;
    return { x, y };
  }, [state.light.azimuth, state.light.elevation]);

  const callouts = useMemo(
    () => (state.showZones && !portraitMode && state.shape === 'sphere' ? getZoneCallouts(state.light) : []),
    [state.showZones, portraitMode, state.shape, state.light],
  );

  const applyPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.08, Math.min(0.76, (e.clientY - rect.top) / rect.height));
    const azimuth = Math.round(((nx - 0.5) / 0.42) * 135);
    const elevation = Math.round(5 + ((0.72 - ny) / 0.6) * 80);
    updateLight({
      azimuth: Math.max(-180, Math.min(180, azimuth)),
      elevation: Math.max(5, Math.min(85, elevation)),
    });
  };

  const onStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 15 : 6;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateLight({ azimuth: Math.min(180, state.light.azimuth + step) });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateLight({ azimuth: Math.max(-180, state.light.azimuth - step) });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateLight({ elevation: Math.min(85, state.light.elevation + step) });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateLight({ elevation: Math.max(5, state.light.elevation - step) });
    }
  };

  const handleExport = async () => {
    if (!canvasRef.current) return;
    try {
      await canvasToPng(canvasRef.current, `light-study-${activeShape}.png`);
      setExportNote('تم تنزيل دراسة الضوء والظل بصيغة PNG.');
    } catch {
      setExportNote('تعذّر حفظ الصورة.');
    }
  };

  const applyPortraitPreset = (id: 'front' | 'split' | 'rembrandt' | 'rim') => {
    const p = PORTRAIT_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setActivePreset(id);
    updateLight({
      azimuth: p.azimuth,
      elevation: p.elevation,
      softness: p.softness,
      reflected: p.reflected,
    });
  };

  const presetInfo = PORTRAIT_PRESETS.find((p) => p.id === activePreset)!;
  const warmthLabel =
    state.light.warmth > 0.15
      ? 'ضوء دافئ وظلال باردة'
      : state.light.warmth < -0.15
        ? 'ضوء بارد وظلال دافئة'
        : 'محايد';

  return (
    <LabLayout
      controls={
        <>
          {portraitMode ? (
            <LabPanel title="إضاءة البورتريه (Portrait Lighting)">
              <div className="space-y-3">
                <LabChoice
                  label="اختر نمط إضاءة البورتريه"
                  value={activePreset}
                  onChange={applyPortraitPreset}
                  options={PORTRAIT_PRESETS.map((p) => ({ id: p.id, label: p.ar }))}
                />
                <div className="rounded-2xl border border-border bg-accent/40 p-3 text-xs leading-relaxed text-foreground">
                  <div className="mb-1 flex items-center justify-between font-black">
                    <span>{presetInfo.ar}</span>
                    <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {presetInfo.en}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{presetInfo.note}</p>
                </div>
              </div>
            </LabPanel>
          ) : (
            <LabPanel title="الجسم وسلّم القيم">
              <div className="space-y-3">
                <LabChoice
                  label="اختر المجسّم"
                  value={state.shape}
                  onChange={(shape) => onChange((p) => ({ ...p, shape }))}
                  options={SHAPES}
                />
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">عرض القيم (Value Posterize)</div>
                  <LabChoice
                    label="عدد درجات القيم الضوئية"
                    value={String(state.valueSteps)}
                    onChange={(v) => onChange((p) => ({ ...p, valueSteps: Number(v) }))}
                    options={VALUE_STEPS_OPTS}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={state.monochrome ? 'default' : 'outline'}
                    onClick={() => onChange((p) => ({ ...p, monochrome: !p.monochrome }))}
                  >
                    {state.monochrome ? 'عرض أبيض وأسود (مفعّل)' : 'أبيض وأسود (سلم القيم)'}
                  </Button>
                  {state.shape === 'sphere' && (
                    <Button
                      type="button"
                      size="sm"
                      variant={state.showZones ? 'default' : 'outline'}
                      className="gap-1.5"
                      onClick={() => onChange((p) => ({ ...p, showZones: !p.showZones }))}
                    >
                      {state.showZones ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      مناطق الظل
                    </Button>
                  )}
                </div>
              </div>
            </LabPanel>
          )}

          <LabPanel title="التحكم بمصدر الضوء">
            <div className="space-y-3.5">
              <LabSlider
                label="اتجاه الضوء (Azimuth)"
                value={state.light.azimuth}
                min={-180}
                max={180}
                step={2}
                unit="°"
                onChange={(azimuth) => updateLight({ azimuth })}
              />
              <LabSlider
                label="ارتفاع الضوء (Elevation)"
                value={state.light.elevation}
                min={5}
                max={85}
                step={1}
                unit="°"
                onChange={(elevation) => updateLight({ elevation })}
              />
              <LabSlider
                label="شدة الضوء"
                value={Math.round(state.light.intensity * 100)}
                min={40}
                max={145}
                step={5}
                unit="%"
                onChange={(v) => updateLight({ intensity: v / 100 })}
              />
              <LabSlider
                label="نعومة الضوء والظل"
                value={Math.round(state.light.softness * 100)}
                min={0}
                max={100}
                step={5}
                unit="%"
                onChange={(v) => updateLight({ softness: v / 100 })}
              />
              <LabSlider
                label="الضوء المنعكس (Reflected)"
                value={Math.round(state.light.reflected * 100)}
                min={0}
                max={100}
                step={5}
                unit="%"
                onChange={(v) => updateLight({ reflected: v / 100 })}
              />
              <LabSlider
                label="حرارة الضوء (بارد ← دافئ)"
                value={Math.round(state.light.warmth * 100)}
                min={-100}
                max={100}
                step={10}
                unit="%"
                onChange={(v) => updateLight({ warmth: v / 100 })}
              />
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold text-muted-foreground">{warmthLabel}</span>
                <Button type="button" size="sm" variant="outline" onClick={handleExport} className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  تنزيل PNG
                </Button>
              </div>
              {exportNote && (
                <p className="text-xs font-bold text-success" role="status" aria-live="polite">
                  {exportNote}
                </p>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-3 p-3">
          <div
            ref={stageRef}
            tabIndex={0}
            role="img"
            aria-label={`محاكاة الضوء والظل على ${portraitMode ? 'رأس مبسّط' : SHAPES.find((s) => s.id === state.shape)?.label}. اتجاه الضوء ${state.light.azimuth} درجة وارتفاعه ${state.light.elevation} درجة. اسحب المصباح أو استخدم الأسهم.`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
              applyPointer(e);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              applyPointer(e);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onKeyDown={onStageKeyDown}
            className="relative aspect-[4/3] w-full cursor-crosshair select-none overflow-hidden rounded-2xl border border-border bg-muted touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <canvas ref={canvasRef} className="block h-full w-full" />

            {/* Draggable lamp indicator */}
            <div
              style={{ left: `${lampHandle.x * 100}%`, top: `${lampHandle.y * 100}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              aria-hidden
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-card bg-gold text-gold-foreground shadow-lg">
                <Sun className="h-5 w-5" />
              </div>
            </div>

            {/* Labelled zone pins on sphere */}
            {callouts.map((c) => (
              <div
                key={c.id}
                style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border bg-card/90 px-2 py-0.5 text-[10px] font-black text-foreground shadow-sm backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
                  {c.ar}
                </span>
              </div>
            ))}

            <div className="pointer-events-none absolute bottom-2 start-2 rounded-full bg-card/85 px-2.5 py-1 text-[11px] font-bold text-foreground backdrop-blur-sm">
              اسحب المصباح أو استخدم مفاتيح الأسهم
            </div>
          </div>

          {/* 6-Zone guide cards when zones are shown */}
          {!portraitMode && state.showZones && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ZONE_META.map((z) => (
                <div key={z.id} className="rounded-2xl border border-border bg-card p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-1 font-black text-foreground">
                    <span>{z.ar}</span>
                    <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                      {z.en}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{z.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'اتجاه الضوء', value: `${state.light.azimuth}°` },
              { label: 'ارتفاع الضوء', value: `${state.light.elevation}°`, tone: 'gold' },
              { label: 'النعومة', value: `${Math.round(state.light.softness * 100)}%`, tone: 'success' },
              { label: 'الضوء المنعكس', value: `${Math.round(state.light.reflected * 100)}%`, tone: 'warning' },
            ]}
          />
          <LabLaw
            title="قاعدة الضوء الدافئ والظل البارد (Warm Light, Cool Shadow)"
            formulas={['N · L > 0 ⇒ Light / Halftone', 'N · L ≤ 0 ⇒ Core Shadow + Reflected Bounce']}
            note="الضوء المنعكس على أسفل الكرة يساعد على إظهار استدارتها، لكنه يبقى دائما أغمق من أغمق درجة في الجانب المضاء."
          />
        </>
      }
    />
  );
};
