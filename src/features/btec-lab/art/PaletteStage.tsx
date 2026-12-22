import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Pipette, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { colorName, hexToRgb, readableOn, rgbToHex, type RGB } from './color';
import {
  RECOLOR_PRESETS,
  SAMPLE_SCENES,
  buildTemperatureMap,
  buildValueStudy,
  describeTemperature,
  recolorByPalette,
  type PaletteEntry,
  type SampleSceneId,
} from './palette-extract';
import type { SavedPalette } from './color-wheel';

export type PaletteViewMode = 'eyedropper' | 'value' | 'temperature' | 'recolor' | 'compare';

interface PixelSource {
  w: number;
  h: number;
  data: Uint8ClampedArray;
  label: string;
}

interface PaletteStageProps {
  source: PixelSource;
  view: PaletteViewMode;
  valueLevels: number;
  onValueLevelsChange: (n: number) => void;
  savedPalettes: SavedPalette[];
  compareSource: PixelSource;
  compareScene: SampleSceneId | 'upload';
  comparePalette: PaletteEntry[];
  compareTemp: number;
  compareHist: number[];
  primaryPalette: PaletteEntry[];
  primaryTemp: number;
  primaryHist: number[];
  onCompareSceneSelect: (scene: SampleSceneId) => void;
  onCompareFilePick: (file: File) => void;
  compareError: string;
}

const MAG_GRID = 7;

export const PaletteStage: React.FC<PaletteStageProps> = ({
  source,
  view,
  valueLevels,
  onValueLevelsChange,
  savedPalettes,
  compareSource,
  compareScene,
  comparePalette,
  compareTemp,
  compareHist,
  primaryPalette,
  primaryTemp,
  primaryHist,
  onCompareSceneSelect,
  onCompareFilePick,
  compareError,
}) => {
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compareCanvasARef = useRef<HTMLCanvasElement | null>(null);
  const compareCanvasBRef = useRef<HTMLCanvasElement | null>(null);
  const compareInputRef = useRef<HTMLInputElement | null>(null);

  // Eyedropper normalized cursor [0..1]
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [pinnedHexes, setPinnedHexes] = useState<string[]>([]);
  const draggingRef = useRef(false);

  // Recolour target palette selection
  const recolorChoices = useMemo(() => {
    const list: { id: string; label: string; colors: string[] }[] = RECOLOR_PRESETS.map((p) => ({
      id: `preset:${p.id}`,
      label: p.name,
      colors: p.colors,
    }));
    if (comparePalette.length >= 2) {
      list.push({
        id: 'compare',
        label: `لوحة الصورة الثانية (${compareSource.label})`,
        colors: comparePalette.map((e) => e.hex),
      });
    }
    savedPalettes.slice(0, 6).forEach((p, idx) => {
      if (p.colors.length >= 2) {
        list.push({ id: `saved:${idx}`, label: `محفوظة: ${p.name}`, colors: p.colors });
      }
    });
    return list;
  }, [savedPalettes, comparePalette, compareSource.label]);

  const [recolorId, setRecolorId] = useState<string>('preset:earth');
  const activeRecolor = recolorChoices.find((c) => c.id === recolorId) ?? recolorChoices[0];

  // Compute rendered pixel buffer for current single-image view
  const renderedPixels = useMemo(() => {
    if (view === 'value') return buildValueStudy(source.data, valueLevels);
    if (view === 'temperature') return buildTemperatureMap(source.data);
    if (view === 'recolor') return recolorByPalette(source.data, activeRecolor?.colors ?? []);
    return source.data;
  }, [source.data, view, valueLevels, activeRecolor]);

  // Paint main canvas whenever buffer or dimensions change
  useEffect(() => {
    if (view === 'compare') return;
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    canvas.width = source.w;
    canvas.height = source.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new ImageData(new Uint8ClampedArray(renderedPixels), source.w, source.h);
    ctx.putImageData(img, 0, 0);
  }, [renderedPixels, source.w, source.h, view]);

  // Paint side-by-side comparison canvases
  useEffect(() => {
    if (view !== 'compare') return;
    const paint = (el: HTMLCanvasElement | null, src: PixelSource) => {
      if (!el) return;
      el.width = src.w;
      el.height = src.h;
      const ctx = el.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(src.data), src.w, src.h), 0, 0);
    };
    paint(compareCanvasARef.current, source);
    paint(compareCanvasBRef.current, compareSource);
  }, [view, source, compareSource]);

  // Sample pixel and 7x7 magnifier grid around cursor from ORIGINAL image
  const sampleInfo = useMemo(() => {
    const px = Math.min(source.w - 1, Math.max(0, Math.round(cursor.x * (source.w - 1))));
    const py = Math.min(source.h - 1, Math.max(0, Math.round(cursor.y * (source.h - 1))));
    const at = (x: number, y: number): RGB => {
      const cx = Math.min(source.w - 1, Math.max(0, x));
      const cy = Math.min(source.h - 1, Math.max(0, y));
      const off = (cy * source.w + cx) * 4;
      return [source.data[off], source.data[off + 1], source.data[off + 2]];
    };
    const centerRgb = at(px, py);
    const hex = rgbToHex(centerRgb);
    const half = Math.floor(MAG_GRID / 2);
    const cells: string[] = [];
    for (let dy = -half; dy <= half; dy++) {
      for (let dx = -half; dx <= half; dx++) {
        cells.push(rgbToHex(at(px + dx, py + dy)));
      }
    }
    return { px, py, rgb: centerRgb, hex, name: colorName(centerRgb), cells };
  }, [source, cursor]);

  const moveCursorFromPointer = (clientX: number, clientY: number) => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    setCursor({ x, y });
  };

  const pinCurrentSample = () => {
    setPinnedHexes((prev) => {
      const next = [sampleInfo.hex, ...prev.filter((h) => h !== sampleInfo.hex)];
      return next.slice(0, 8);
    });
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (view !== 'eyedropper') return;
    const step = e.shiftKey ? 0.08 : 0.02;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setCursor((c) => ({ ...c, x: Math.max(0, c.x - step) }));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setCursor((c) => ({ ...c, x: Math.min(1, c.x + step) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => ({ ...c, y: Math.max(0, c.y - step) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => ({ ...c, y: Math.min(1, c.y + step) }));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pinCurrentSample();
    }
  };

  if (view === 'compare') {
    return (
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-black text-foreground">مقارنة صورتين جنبا إلى جنب</div>
          <div className="flex flex-wrap items-center gap-2">
            <LabChoice
              label="اختر الصورة الثانية للمقارنة"
              value={compareScene === 'upload' ? '' : compareScene}
              onChange={(v) => onCompareSceneSelect(v as SampleSceneId)}
              options={SAMPLE_SCENES.map((s) => ({ id: s.id, label: s.label }))}
            />
            <input
              ref={compareInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
              className="sr-only"
              aria-label="افتح صورة ثانية من جهازك للمقارنة"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onCompareFilePick(f);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => compareInputRef.current?.click()}
              className="gap-1.5"
            >
              <Upload className="h-3.5 w-3.5" />
              صورة ثانية
            </Button>
          </div>
        </div>

        {compareError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-bold text-destructive">
            {compareError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { title: `الصورة الأولى: ${source.label}`, ref: compareCanvasARef, pal: primaryPalette, temp: primaryTemp, hist: primaryHist },
            { title: `الصورة الثانية: ${compareSource.label}`, ref: compareCanvasBRef, pal: comparePalette, temp: compareTemp, hist: compareHist },
          ].map((item) => (
            <div key={item.title} className="space-y-2.5 rounded-2xl border border-border bg-card p-3">
              <div className="text-xs font-black text-foreground">{item.title}</div>
              <canvas
                ref={item.ref}
                role="img"
                aria-label={item.title}
                className="block h-auto w-full rounded-xl border border-border"
              />
              {/* Palette strip */}
              <div className="flex h-7 overflow-hidden rounded-xl border border-border">
                {item.pal.map((e) => (
                  <div
                    key={e.hex}
                    style={{ width: `${Math.max(4, e.share * 100)}%`, backgroundColor: e.hex }}
                    title={`${e.hex.toUpperCase()} (${Math.round(e.share * 100)}%)`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>الحرارة: <strong className="text-foreground">{describeTemperature(item.temp)}</strong></span>
                <span className="font-mono font-bold text-foreground" dir="ltr">
                  {item.temp >= 0 ? `+${item.temp.toFixed(2)}` : item.temp.toFixed(2)}
                </span>
              </div>
              {/* Compact value histogram */}
              <div className="flex h-10 items-end gap-0.5 rounded-lg bg-muted/40 p-1" aria-hidden>
                {item.hist.map((v, i) => {
                  const maxV = Math.max(0.01, ...item.hist);
                  return (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-primary/70"
                      style={{ height: `${Math.max(8, Math.round((v / maxV) * 100))}%` }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Mode-specific inline bar */}
      {view === 'value' && (
        <div className="rounded-2xl border border-border bg-card p-3">
          <LabSlider
            label="عدد مستويات القيم الرمادية (Value Levels)"
            value={valueLevels}
            min={2}
            max={7}
            onChange={(v) => onValueLevelsChange(Math.round(v))}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            إلغاء الصبغة يكشف توازن الإضاءة والظلال. جرّب 3 مستويات لفصل الظل والمتوسط والإضاءة بوضوح.
          </p>
        </div>
      )}

      {view === 'temperature' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-xs">
          <span className="font-bold text-foreground">خريطة الحرارة اللونية (Temperature Map):</span>
          <div className="flex items-center gap-3 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-primary" aria-hidden />
              مناطق باردة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-muted-foreground/50" aria-hidden />
              محايدة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-destructive" aria-hidden />
              مناطق دافئة
            </span>
          </div>
        </div>
      )}

      {view === 'recolor' && (
        <div className="space-y-2.5 rounded-2xl border border-border bg-card p-3">
          <div className="text-xs font-bold text-foreground">اختر لوحة لإعادة تلوين الصورة (Recolour Experiment):</div>
          <LabChoice
            label="اختر لوحة إعادة التلوين"
            value={activeRecolor?.id ?? ''}
            onChange={setRecolorId}
            options={recolorChoices.map((c) => ({ id: c.id, label: c.label }))}
          />
          {activeRecolor && (
            <div className="flex h-5 overflow-hidden rounded-lg border border-border">
              {activeRecolor.colors.map((hex, i) => (
                <div key={`${hex}-${i}`} className="flex-1" style={{ backgroundColor: hex }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Canvas Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <canvas
          ref={mainCanvasRef}
          tabIndex={view === 'eyedropper' ? 0 : -1}
          role="img"
          aria-label={
            view === 'eyedropper'
              ? `صورة ${source.label}. استعمل الماوس أو الأسهم لتحريك القطّارة، واضغط Enter لتثبيت اللون ${sampleInfo.name}.`
              : `معاينة ${source.label}`
          }
          onPointerDown={(e) => {
            if (view !== 'eyedropper') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            moveCursorFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (view !== 'eyedropper') return;
            if (draggingRef.current || e.pointerType === 'mouse') {
              moveCursorFromPointer(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            if (view !== 'eyedropper') return;
            if (draggingRef.current) {
              draggingRef.current = false;
              pinCurrentSample();
            }
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          onKeyDown={handleCanvasKeyDown}
          className={`block h-auto w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            view === 'eyedropper' ? 'cursor-crosshair select-none' : ''
          }`}
          style={view === 'eyedropper' ? { touchAction: 'none' } : undefined}
        />

        {/* Eyedropper crosshair overlay */}
        {view === 'eyedropper' && (
          <div
            aria-hidden
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card shadow-md ring-2 ring-foreground"
            style={{
              left: `${cursor.x * 100}%`,
              top: `${cursor.y * 100}%`,
              width: 18,
              height: 18,
              backgroundColor: sampleInfo.hex,
            }}
          />
        )}
      </div>

      {/* Eyedropper magnifier & pinned colours */}
      {view === 'eyedropper' && (
        <LabPanel title="القطّارة والعدسة المكبّرة (Eyedropper & Magnifier)">
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[120px_1fr]">
            {/* 7x7 Pixel Magnifier */}
            <div className="mx-auto flex flex-col items-center">
              <div
                className="grid overflow-hidden rounded-2xl border-2 border-border shadow-sm"
                style={{ gridTemplateColumns: `repeat(${MAG_GRID}, 14px)` }}
                role="img"
                aria-label={`عدسة مكبّرة حول البكسل عند الإحداثي ${sampleInfo.px} و${sampleInfo.py}`}
              >
                {sampleInfo.cells.map((hex, i) => {
                  const isCenter = i === Math.floor((MAG_GRID * MAG_GRID) / 2);
                  return (
                    <div
                      key={i}
                      style={{ backgroundColor: hex }}
                      className={`h-[14px] w-[14px] ${isCenter ? 'ring-2 ring-inset ring-foreground' : ''}`}
                    />
                  );
                })}
              </div>
              <div className="mt-1.5 font-mono text-[10px] text-muted-foreground" dir="ltr">
                ({sampleInfo.px}, {sampleInfo.py})
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className="flex h-12 w-24 items-end justify-center rounded-xl border border-border pb-1 font-mono text-xs font-black"
                  style={{ backgroundColor: sampleInfo.hex, color: readableOn(sampleInfo.rgb) }}
                  dir="ltr"
                >
                  {sampleInfo.hex.toUpperCase()}
                </div>
                <div className="space-y-0.5">
                  <div className="text-sm font-black text-foreground">{sampleInfo.name}</div>
                  <div className="font-mono text-xs text-muted-foreground" dir="ltr">
                    RGB({sampleInfo.rgb[0]}, {sampleInfo.rgb[1]}, {sampleInfo.rgb[2]})
                  </div>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={pinCurrentSample} className="ms-auto gap-1.5">
                  <Pipette className="h-3.5 w-3.5" />
                  ثبّت العيّنة
                </Button>
              </div>

              <p className="text-[11px] text-muted-foreground">
                <Crosshair className="me-1 inline h-3.5 w-3.5 text-primary" />
                حرّك المؤشر فوق الصورة أو استخدم الأسهم بعد التركيز على الصورة (Shift لحركة أسرع، Enter للتثبيت).
              </p>

              {pinnedHexes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                    <span>عيّنات مثبتة بالقطّارة</span>
                    <button
                      type="button"
                      onClick={() => setPinnedHexes([])}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      مسح
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pinnedHexes.map((hex) => {
                      const rgb = hexToRgb(hex) ?? [128, 128, 128];
                      return (
                        <span
                          key={hex}
                          className="rounded-lg border border-border px-2 py-1 font-mono text-[11px] font-bold"
                          style={{ backgroundColor: hex, color: readableOn(rgb) }}
                          dir="ltr"
                        >
                          {hex.toUpperCase()}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </LabPanel>
      )}
    </div>
  );
};
