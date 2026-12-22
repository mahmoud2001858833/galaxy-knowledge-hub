import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Circle,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  Grid3X3,
  Layers,
  Minus,
  Move,
  PaintBucket,
  Pause,
  Pencil,
  Pipette,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { canvasToPng, downloadBlob } from '../shared/download';
import { useStored } from '../shared/useStored';
import { NumberInput } from '../shared/DraftInput';
import { colorName, hexToRgb, isHex } from './color';
import {
  MAX_FRAMES,
  MAX_LAYERS,
  MAX_PALETTE,
  PIXEL_SIZES,
  type PixelDoc,
  type PixelFrame,
  type PixelSize,
  TRANSPARENT,
  compose,
  createDoc,
  createFrame,
  createLayer,
  decode,
  emptyPixels,
  encode,
  encodeGif,
  fill,
  mirror,
  rotate90,
  shift,
  toSpriteSheet,
} from './pixel-model';
import { DEFAULT_PIXEL_DOC, type PixelLesson, READY_PALETTES, STARTER_SPRITES } from './pixel-data';
import { type MirrorMode, PixelCanvasStage, type PixelTool, type SelectionBox } from './PixelCanvasStage';
import { PixelLessonsAndQuiz } from './PixelLessonsAndQuiz';

function cloneDoc(doc: PixelDoc): PixelDoc {
  return {
    size: doc.size,
    palette: [...doc.palette],
    frames: doc.frames.map((f) => ({
      ...f,
      layers: f.layers.map((l) => ({ ...l, pixels: [...l.pixels] })),
    })),
  };
}

function makeUid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

const TOOL_BUTTONS: { id: PixelTool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'pencil', label: 'قلم', icon: Pencil },
  { id: 'eraser', label: 'ممحاة', icon: Eraser },
  { id: 'dither', label: 'تنقيط', icon: Sparkles },
  { id: 'line', label: 'خط', icon: Minus },
  { id: 'rect', label: 'مستطيل', icon: Square },
  { id: 'ellipse', label: 'دائرة', icon: Circle },
  { id: 'fill', label: 'تعبئة', icon: PaintBucket },
  { id: 'pick', label: 'قطارة', icon: Pipette },
  { id: 'select', label: 'تحديد ونقل', icon: Move },
];

const PixelLab: React.FC = () => {
  const [storedEncoded, setStoredEncoded] = useStored<string>(
    'pixel',
    () => encode(STARTER_SPRITES[0].makeDoc()),
    (raw) => {
      const parsed = decode(raw);
      return parsed ? encode(parsed) : null;
    },
  );

  const [doc, setDocState] = useState<PixelDoc>(() => decode(storedEncoded) ?? cloneDoc(DEFAULT_PIXEL_DOC));
  const [past, setPast] = useState<PixelDoc[]>([]);
  const [future, setFuture] = useState<PixelDoc[]>([]);

  const [frameIdx, setFrameIdx] = useState(0);
  const [layerIdx, setLayerIdx] = useState(0);
  const [tool, setTool] = useState<PixelTool>('pencil');
  const [colorIdx, setColorIdx] = useState(0);
  const [filledShape, setFilledShape] = useState(false);
  const [mirrorMode, setMirrorMode] = useState<MirrorMode>('none');
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [onionSkin, setOnionSkin] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exportScale, setExportScale] = useState(8);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Persist compactly when doc settles
  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      setStoredEncoded(encode(doc));
    }, 220);
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
  }, [doc, setStoredEncoded]);

  const safeFrameIdx = Math.max(0, Math.min(doc.frames.length - 1, frameIdx));
  const currentFrame = doc.frames[safeFrameIdx];
  const safeLayerIdx = Math.max(0, Math.min(currentFrame.layers.length - 1, layerIdx));

  // Animation playback timer (respects frame durations)
  useEffect(() => {
    if (!isPlaying || doc.frames.length <= 1) return;
    const delay = Math.max(30, doc.frames[safeFrameIdx]?.delay ?? 140);
    const id = window.setTimeout(() => {
      setFrameIdx((prev) => (prev + 1) % doc.frames.length);
    }, delay);
    return () => window.clearTimeout(id);
  }, [isPlaying, safeFrameIdx, doc.frames]);

  const commitDoc = useCallback((updater: (prev: PixelDoc) => PixelDoc, pushHistory = true) => {
    setDocState((prev) => {
      const next = updater(prev);
      if (pushHistory) {
        setPast((p) => [...p.slice(-39), cloneDoc(prev)]);
        setFuture([]);
      }
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setDocState((cur) => {
        setFuture((f) => [cloneDoc(cur), ...f.slice(0, 39)]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setDocState((cur) => {
        setPast((p) => [...p.slice(-39), cloneDoc(cur)]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  const handlePaintPoints = useCallback(
    (pts: [number, number][], value: number, pushHistory: boolean) => {
      commitDoc((prev) => {
        const fi = Math.max(0, Math.min(prev.frames.length - 1, safeFrameIdx));
        const li = Math.max(0, Math.min(prev.frames[fi].layers.length - 1, safeLayerIdx));
        const next = cloneDoc(prev);
        const px = next.frames[fi].layers[li].pixels;
        for (const [x, y] of pts) {
          if (x >= 0 && x < prev.size && y >= 0 && y < prev.size) {
            px[y * prev.size + x] = value;
          }
        }
        return next;
      }, pushHistory);
    },
    [commitDoc, safeFrameIdx, safeLayerIdx],
  );

  const handleFillAt = useCallback(
    (x: number, y: number) => {
      commitDoc((prev) => {
        const fi = Math.max(0, Math.min(prev.frames.length - 1, safeFrameIdx));
        const li = Math.max(0, Math.min(prev.frames[fi].layers.length - 1, safeLayerIdx));
        const next = cloneDoc(prev);
        const filled = fill(next.frames[fi].layers[li].pixels, prev.size, prev.size, x, y, colorIdx);
        next.frames[fi].layers[li].pixels = Array.from(filled);
        return next;
      });
    },
    [commitDoc, safeFrameIdx, safeLayerIdx, colorIdx],
  );

  const handleMoveSelection = useCallback(
    (box: SelectionBox, dx: number, dy: number) => {
      commitDoc((prev) => {
        const fi = Math.max(0, Math.min(prev.frames.length - 1, safeFrameIdx));
        const li = Math.max(0, Math.min(prev.frames[fi].layers.length - 1, safeLayerIdx));
        const next = cloneDoc(prev);
        const s = prev.size;
        const src = prev.frames[fi].layers[li].pixels;
        const dst = [...src];
        const minX = Math.min(box.x0, box.x1);
        const maxX = Math.max(box.x0, box.x1);
        const minY = Math.min(box.y0, box.y1);
        const maxY = Math.max(box.y0, box.y1);
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            dst[y * s + x] = TRANSPARENT;
          }
        }
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < s && ny >= 0 && ny < s) {
              dst[ny * s + nx] = src[y * s + x];
            }
          }
        }
        next.frames[fi].layers[li].pixels = dst;
        return next;
      });
    },
    [commitDoc, safeFrameIdx, safeLayerIdx],
  );

  // Layer transforms
  const transformActiveLayer = (fn: (pixels: number[], size: number) => Uint8Array) => {
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      const layer = next.frames[safeFrameIdx].layers[safeLayerIdx];
      layer.pixels = Array.from(fn(layer.pixels, prev.size));
      return next;
    });
  };

  // Size change (centers existing drawing on new size)
  const changeSize = (newSize: PixelSize) => {
    if (newSize === doc.size) return;
    commitDoc((prev) => {
      const oldS = prev.size;
      const off = Math.floor((newSize - oldS) / 2);
      const frames: PixelFrame[] = prev.frames.map((fr) => ({
        ...fr,
        layers: fr.layers.map((ly) => {
          const out = emptyPixels(newSize);
          for (let y = 0; y < oldS; y++) {
            for (let x = 0; x < oldS; x++) {
              const nx = x + off;
              const ny = y + off;
              if (nx >= 0 && nx < newSize && ny >= 0 && ny < newSize) {
                out[ny * newSize + nx] = ly.pixels[y * oldS + x];
              }
            }
          }
          return { ...ly, pixels: out };
        }),
      }));
      return { size: newSize, palette: [...prev.palette], frames };
    });
    setStatusMsg(`تم تغيير مقاس اللوحة إلى ${newSize}×${newSize} بكسل.`);
  };

  // Frame operations
  const addFrame = () => {
    if (doc.frames.length >= MAX_FRAMES) return;
    const newId = makeUid('f');
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      next.frames.splice(safeFrameIdx + 1, 0, createFrame(prev.size, currentFrame.delay, newId));
      return next;
    });
    setFrameIdx(safeFrameIdx + 1);
    setLayerIdx(0);
  };

  const duplicateFrame = () => {
    if (doc.frames.length >= MAX_FRAMES) return;
    const newId = makeUid('f');
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      const copy: PixelFrame = {
        id: newId,
        delay: prev.frames[safeFrameIdx].delay,
        layers: prev.frames[safeFrameIdx].layers.map((l, i) => ({
          ...l,
          id: `${newId}-l${i + 1}`,
          pixels: [...l.pixels],
        })),
      };
      next.frames.splice(safeFrameIdx + 1, 0, copy);
      return next;
    });
    setFrameIdx(safeFrameIdx + 1);
  };

  const deleteFrame = () => {
    if (doc.frames.length <= 1) return;
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      next.frames.splice(safeFrameIdx, 1);
      return next;
    });
    setFrameIdx(Math.max(0, safeFrameIdx - 1));
    setLayerIdx(0);
  };

  const reorderFrame = (dir: -1 | 1) => {
    const target = safeFrameIdx + dir;
    if (target < 0 || target >= doc.frames.length) return;
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      const [moved] = next.frames.splice(safeFrameIdx, 1);
      next.frames.splice(target, 0, moved);
      return next;
    });
    setFrameIdx(target);
  };

  // Layer operations
  const addLayer = () => {
    if (currentFrame.layers.length >= MAX_LAYERS) return;
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      const layers = next.frames[safeFrameIdx].layers;
      layers.push(createLayer(prev.size, `طبقة ${layers.length + 1}`, makeUid('l')));
      return next;
    });
    setLayerIdx(currentFrame.layers.length);
  };

  const deleteLayer = (idx: number) => {
    if (currentFrame.layers.length <= 1) return;
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      next.frames[safeFrameIdx].layers.splice(idx, 1);
      return next;
    });
    setLayerIdx(Math.max(0, idx - 1));
  };

  const toggleLayerVisible = (idx: number) => {
    commitDoc((prev) => {
      const next = cloneDoc(prev);
      next.frames[safeFrameIdx].layers[idx].visible = !next.frames[safeFrameIdx].layers[idx].visible;
      return next;
    });
  };

  // Exports
  const renderToCanvas = (pixels: Uint8Array, w: number, h: number, scale: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = pixels[y * w + x];
        if (p !== TRANSPARENT && doc.palette[p]) {
          ctx.fillStyle = doc.palette[p];
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
    return canvas;
  };

  const exportPng = async () => {
    const comp = compose(currentFrame, doc.size, doc.size);
    const canvas = renderToCanvas(comp, doc.size, doc.size, exportScale);
    await canvasToPng(canvas, `pixel-art-${doc.size}x${doc.size}.png`);
    setStatusMsg(`تم حفظ صورة PNG بمقياس ${exportScale}× دون تنعيم.`);
  };

  const exportSpriteSheet = async () => {
    const cols = Math.min(4, doc.frames.length);
    const sheet = toSpriteSheet(doc, cols);
    const canvas = renderToCanvas(sheet.pixels, sheet.width, sheet.height, exportScale);
    await canvasToPng(canvas, `sprite-sheet-${doc.frames.length}f.png`);
    setStatusMsg('تم حفظ شريط الإطارات (Sprite Sheet) بصيغة PNG.');
  };

  const exportGif = () => {
    const composedFrames = doc.frames.map((fr) => compose(fr, doc.size, doc.size));
    const delays = doc.frames.map((fr) => fr.delay);
    const bytes = encodeGif(composedFrames, doc.size, doc.size, doc.palette, delays, exportScale);
    downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'image/gif' }), `pixel-animation-${doc.size}x${doc.size}.gif`);
    setStatusMsg('تم تصدير الرسوم المتحركة بصيغة GIF89a متكررة.');
  };

  const handleLoadDoc = (newDoc: PixelDoc, notice: string) => {
    setIsPlaying(false);
    commitDoc(() => cloneDoc(newDoc));
    setFrameIdx(0);
    setLayerIdx(0);
    setColorIdx(0);
    setStatusMsg(notice);
  };

  const handleStartLessonBlank = (lesson: PixelLesson) => {
    handleLoadDoc(createDoc(lesson.size, lesson.palette), `بدأت درس «${lesson.title}» بلوحة ${lesson.size}×${lesson.size} وألوان الدرس.`);
  };

  const activeHex = doc.palette[colorIdx] ?? doc.palette[0] ?? '#1a1c2c';
  const activeRgb = hexToRgb(activeHex);
  const activeColorName = activeRgb ? colorName(activeRgb) : '';

  return (
    <div className="space-y-5">
      <LabLayout
        controls={
          <>
            {/* Drawing Tools */}
            <LabPanel title="أدوات الرسم">
              <div className="grid grid-cols-3 gap-1.5">
                {TOOL_BUTTONS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={tool === id}
                    onClick={() => setTool(id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      tool === id
                        ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {(tool === 'rect' || tool === 'ellipse') && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs">
                  <span className="font-bold text-foreground">نمط الشكل</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setFilledShape(false)}
                      className={`rounded-full px-2.5 py-0.5 font-bold ${!filledShape ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      مفرّغ
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilledShape(true)}
                      className={`rounded-full px-2.5 py-0.5 font-bold ${filledShape ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      ممتلئ
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3 space-y-2">
                <div className="text-xs font-bold text-muted-foreground">الرسم بالمرآة (Symmetry)</div>
                <LabChoice
                  label="وضع التناظر"
                  value={mirrorMode}
                  onChange={(v) => setMirrorMode(v as MirrorMode)}
                  options={[
                    { id: 'none', label: 'بدون' },
                    { id: 'h', label: 'أفقي' },
                    { id: 'v', label: 'عمودي' },
                  ]}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Button type="button" size="sm" variant="outline" onClick={handleUndo} disabled={past.length === 0} className="gap-1">
                  <Undo2 className="h-3.5 w-3.5" />
                  تراجع
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleRedo} disabled={future.length === 0} className="gap-1">
                  <Redo2 className="h-3.5 w-3.5" />
                  إعادة
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={showGrid ? 'secondary' : 'outline'}
                  onClick={() => setShowGrid((g) => !g)}
                  className="gap-1"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  الشبكة
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={onionSkin ? 'secondary' : 'outline'}
                  onClick={() => setOnionSkin((o) => !o)}
                >
                  شفافية السابق (Onion Skin)
                </Button>
              </div>
            </LabPanel>

            {/* Palette Editor */}
            <LabPanel title={`لوحة الألوان (${doc.palette.length}/${MAX_PALETTE})`}>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-bold text-foreground">
                    <span
                      className="inline-block h-5 w-5 rounded-md border border-border"
                      style={{ backgroundColor: activeHex }}
                      aria-hidden
                    />
                    {activeColorName}
                  </span>
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground" dir="ltr">
                    {activeHex.toUpperCase()}
                  </code>
                </div>

                <div className="grid grid-cols-8 gap-1.5" role="listbox" aria-label="ألوان اللوحة">
                  {doc.palette.map((hex, idx) => (
                    <button
                      key={`${hex}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={colorIdx === idx}
                      aria-label={`لون ${idx + 1}: ${hex}`}
                      onClick={() => {
                        setColorIdx(idx);
                        if (tool === 'eraser') setTool('pencil');
                      }}
                      style={{ backgroundColor: hex }}
                      className={`h-7 w-full rounded-lg border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        colorIdx === idx ? 'scale-105 border-foreground ring-2 ring-primary' : 'border-border'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground">
                    <span>عدّل اللون</span>
                    <input
                      type="color"
                      aria-label="تعديل اللون المحدد"
                      value={activeHex}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (!isHex(v)) return;
                        commitDoc((prev) => {
                          const next = cloneDoc(prev);
                          next.palette[colorIdx] = v;
                          return next;
                        }, false);
                      }}
                      className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={doc.palette.length >= MAX_PALETTE}
                    onClick={() => {
                      commitDoc((prev) => {
                        const next = cloneDoc(prev);
                        next.palette.push('#e07a5f');
                        return next;
                      });
                      setColorIdx(doc.palette.length);
                    }}
                    className="gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    إضافة لون
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={doc.palette.length <= 2}
                    onClick={() => {
                      commitDoc((prev) => {
                        const next = cloneDoc(prev);
                        next.palette.splice(colorIdx, 1);
                        for (const fr of next.frames) {
                          for (const ly of fr.layers) {
                            ly.pixels = ly.pixels.map((p) => {
                              if (p === colorIdx) return TRANSPARENT;
                              if (p !== TRANSPARENT && p > colorIdx) return p - 1;
                              return p;
                            });
                          }
                        }
                        return next;
                      });
                      setColorIdx((i) => Math.max(0, i - 1));
                    }}
                  >
                    حذف اللون
                  </Button>
                </div>

                <div className="space-y-1">
                  <label htmlFor="pixel-ready-palette" className="text-xs font-bold text-muted-foreground">
                    لوحات جاهزة
                  </label>
                  <select
                    id="pixel-ready-palette"
                    defaultValue=""
                    onChange={(e) => {
                      const pal = READY_PALETTES.find((p) => p.id === e.target.value);
                      if (!pal) return;
                      commitDoc((prev) => {
                        const next = cloneDoc(prev);
                        next.palette = [...pal.colors];
                        for (const fr of next.frames) {
                          for (const ly of fr.layers) {
                            ly.pixels = ly.pixels.map((p) => (p !== TRANSPARENT ? p % pal.colors.length : TRANSPARENT));
                          }
                        }
                        return next;
                      });
                      setColorIdx(0);
                      setStatusMsg(`تم تطبيق لوحة «${pal.name}».`);
                    }}
                    className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">اختر لوحة جاهزة...</option>
                    {READY_PALETTES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.en})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </LabPanel>

            {/* Layers & Transforms */}
            <LabPanel title={`الطبقات (${currentFrame.layers.length}/${MAX_LAYERS})`}>
              <div className="space-y-2">
                <div className="space-y-1.5">
                  {[...currentFrame.layers].reverse().map((ly, revIdx) => {
                    const idx = currentFrame.layers.length - 1 - revIdx;
                    const active = idx === safeLayerIdx;
                    return (
                      <div
                        key={ly.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${
                          active ? 'border-primary bg-primary/10' : 'border-border bg-background'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setLayerIdx(idx)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-right font-bold text-foreground"
                        >
                          <Layers className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="truncate">{ly.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleLayerVisible(idx)}
                          aria-label={ly.visible ? `إخفاء ${ly.name}` : `إظهار ${ly.name}`}
                          className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
                        >
                          {ly.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={currentFrame.layers.length <= 1}
                          onClick={() => deleteLayer(idx)}
                          aria-label={`حذف ${ly.name}`}
                          className="rounded-lg p-1 text-muted-foreground hover:text-destructive disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={currentFrame.layers.length >= MAX_LAYERS}
                  onClick={addLayer}
                  className="w-full gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  طبقة جديدة
                </Button>

                {/* Transform active layer */}
                <div className="pt-1">
                  <div className="mb-1.5 text-[11px] font-bold text-muted-foreground">تحويل الطبقة النشطة</div>
                  <div className="flex flex-wrap gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="قلب أفقي"
                      onClick={() => transformActiveLayer((p, s) => mirror(p, s, s, 'h'))}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="قلب عمودي"
                      onClick={() => transformActiveLayer((p, s) => mirror(p, s, s, 'v'))}
                    >
                      <FlipVertical2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="تدوير 90 درجة"
                      onClick={() => transformActiveLayer((p, s) => rotate90(p, s, s, true))}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="إزاحة لأعلى"
                      onClick={() => transformActiveLayer((p, s) => shift(p, s, s, 0, -1, true))}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="إزاحة لأسفل"
                      onClick={() => transformActiveLayer((p, s) => shift(p, s, s, 0, 1, true))}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="إزاحة لليسار"
                      onClick={() => transformActiveLayer((p, s) => shift(p, s, s, -1, 0, true))}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="إزاحة لليمين"
                      onClick={() => transformActiveLayer((p, s) => shift(p, s, s, 1, 0, true))}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </LabPanel>

            {/* Canvas size, Zoom & Export */}
            <LabPanel title="المقاس والتصدير">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">مقاس الشبكة (بكسل)</div>
                  <LabChoice
                    label="مقاس لوحة البكسل"
                    value={String(doc.size)}
                    onChange={(v) => changeSize(Number(v) as PixelSize)}
                    options={PIXEL_SIZES.map((s) => ({ id: String(s), label: `${s}×${s}` }))}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-foreground">التكبير</span>
                  <div className="flex gap-1">
                    {[0.75, 1, 1.25, 1.5].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoom(z)}
                        className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-bold ${
                          zoom === z ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground'
                        }`}
                        dir="ltr"
                      >
                        {Math.round(z * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor="pixel-export-scale" className="font-bold text-foreground">
                    مقياس التصدير
                  </label>
                  <NumberInput
                    id="pixel-export-scale"
                    min={1}
                    max={16}
                    value={exportScale}
                    onNumber={(n) => setExportScale(Math.max(1, Math.min(16, Math.round(n))))}
                    dir="ltr"
                    className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-left font-mono text-xs text-foreground"
                  />
                </div>

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  <Button type="button" size="sm" onClick={exportPng} className="gap-1">
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={exportSpriteSheet} className="gap-1">
                    <Download className="h-3.5 w-3.5" />
                    شريط
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={exportGif} className="gap-1">
                    <Film className="h-3.5 w-3.5" />
                    GIF
                  </Button>
                </div>

                {/* Reset with inline confirm */}
                <div className="border-t border-border pt-2">
                  {!confirmReset ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmReset(true)}
                      className="w-full gap-1.5 text-destructive hover:text-destructive"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      ابدأ من جديد
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs">
                      <p className="font-bold text-foreground">هل تريد مسح اللوحة الحالية والبدء بعمل فارغ؟</p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            handleLoadDoc(createDoc(doc.size, doc.palette), 'تم إنشاء لوحة جديدة فارغة.');
                            setConfirmReset(false);
                          }}
                        >
                          نعم، ابدأ من جديد
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                          إلغاء
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </LabPanel>
          </>
        }
        stage={
          <PixelCanvasStage
            doc={doc}
            frameIdx={safeFrameIdx}
            layerIdx={safeLayerIdx}
            tool={tool}
            colorIdx={colorIdx}
            filledShape={filledShape}
            mirrorMode={mirrorMode}
            zoom={zoom}
            showGrid={showGrid}
            onionSkin={onionSkin}
            isPlaying={isPlaying}
            onPaintPoints={handlePaintPoints}
            onFillAt={handleFillAt}
            onPickColor={(idx) => {
              setColorIdx(idx);
              setTool('pencil');
            }}
            onMoveSelection={handleMoveSelection}
            onCycleColor={(delta) => setColorIdx((c) => (c + delta + doc.palette.length) % doc.palette.length)}
            onUndo={handleUndo}
          />
        }
        footer={
          <>
            {/* Frames Timeline Strip */}
            <LabPanel title="شريط الإطارات (Frames)">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setIsPlaying((p) => !p)}
                      disabled={doc.frames.length <= 1}
                      className="gap-1.5"
                    >
                      {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {isPlaying ? 'إيقاف' : 'تشغيل'}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={addFrame} disabled={doc.frames.length >= MAX_FRAMES} className="gap-1">
                      <Plus className="h-3.5 w-3.5" />
                      إطار جديد
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={duplicateFrame} disabled={doc.frames.length >= MAX_FRAMES} className="gap-1">
                      <Copy className="h-3.5 w-3.5" />
                      تكرار
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => reorderFrame(-1)} disabled={safeFrameIdx === 0}>
                      تقديم
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => reorderFrame(1)} disabled={safeFrameIdx === doc.frames.length - 1}>
                      تأخير
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={deleteFrame}
                      disabled={doc.frames.length <= 1}
                      aria-label="حذف الإطار الحالي"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="pixel-frame-delay" className="font-bold text-muted-foreground">
                      مدة الإطار (مللي ثانية)
                    </label>
                    <NumberInput
                      id="pixel-frame-delay"
                      min={20}
                      max={5000}
                      step={10}
                      value={currentFrame.delay}
                      onNumber={(n) => {
                        const clamped = Math.max(20, Math.min(5000, Math.round(n)));
                        commitDoc((prev) => {
                          const next = cloneDoc(prev);
                          next.frames[safeFrameIdx].delay = clamped;
                          return next;
                        }, false);
                      }}
                      dir="ltr"
                      className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-left font-mono text-xs text-foreground"
                    />
                  </div>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {doc.frames.map((fr, idx) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setFrameIdx(idx);
                        setLayerIdx(0);
                      }}
                      className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        idx === safeFrameIdx
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <div>إطار {idx + 1}</div>
                      <div className="font-mono text-[10px]" dir="ltr">
                        {fr.delay}ms
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </LabPanel>

            {statusMsg && (
              <div aria-live="polite" className="rounded-2xl border border-border bg-accent/40 px-4 py-2 text-xs font-bold text-accent-foreground">
                {statusMsg}
              </div>
            )}

            <LabReadouts
              items={[
                { label: 'مقاس اللوحة', value: `${doc.size}×${doc.size}`, unit: 'px' },
                { label: 'عدد الإطارات', value: String(doc.frames.length), tone: 'gold' },
                { label: 'الألوان في اللوحة', value: String(doc.palette.length), tone: 'success' },
                {
                  label: 'المدة الكلية',
                  value: String(doc.frames.reduce((sum, f) => sum + f.delay, 0)),
                  unit: 'ms',
                  tone: 'warning',
                },
              ]}
            />
          </>
        }
      />

      <PixelLessonsAndQuiz onLoadDoc={handleLoadDoc} onStartLessonBlank={handleStartLessonBlank} />
    </div>
  );
};

export default PixelLab;
