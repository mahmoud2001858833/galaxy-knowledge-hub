import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Brush,
  CheckCircle2,
  Download,
  Eraser,
  Highlighter,
  Minus,
  PaintBucket,
  Redo2,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabSlider } from '@/features/science-lab/LabKit';
import { canvasToPng } from '@/features/btec-lab/shared/download';
import { toast } from 'sonner';
import {
  ART_CANVAS_PAPER_HEX,
  ART_PALETTE_SWATCHES,
  floodFillImageData,
  hexToRgba,
} from './ArtChallengePrompts';

export type DrawingTool = 'brush' | 'marker' | 'line' | 'fill' | 'eraser';

interface ArtDrawingBoardProps {
  initialDataUrl?: string | null;
  onSnapshot?: (dataUrl: string) => void;
  onCommit: (dataUrl: string) => void;
}

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 640;
const MAX_HISTORY = 30;
const SIZE_PRESETS = [3, 6, 12, 20, 32] as const;

const TOOL_ITEMS: readonly { id: DrawingTool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'brush', label: 'فرشاة', icon: Brush },
  { id: 'marker', label: 'قلم تحديد', icon: Highlighter },
  { id: 'line', label: 'خط مستقيم', icon: Minus },
  { id: 'fill', label: 'تعبئة', icon: PaintBucket },
  { id: 'eraser', label: 'ممحاة', icon: Eraser },
];

export const ArtDrawingBoard: React.FC<ArtDrawingBoardProps> = ({
  initialDataUrl,
  onSnapshot,
  onCommit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lineStartRef = useRef<{ x: number; y: number } | null>(null);
  const lineSnapshotRef = useRef<ImageData | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const [tool, setTool] = useState<DrawingTool>('brush');
  const [color, setColor] = useState<string>(ART_PALETTE_SWATCHES[0].hex);
  const [size, setSize] = useState<number>(6);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current >= 0 && historyIdxRef.current < historyRef.current.length - 1);
  }, []);

  const schedulePersist = useCallback(() => {
    if (!onSnapshot) return;
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Export PNG; if large, fall back to JPEG so draft stays below 500 KB
      let url = canvas.toDataURL('image/png');
      if (url.length > 480 * 1024) {
        url = canvas.toDataURL('image/jpeg', 0.85);
      }
      onSnapshot(url);
    }, 350);
  }, [onSnapshot]);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const trimmed = historyRef.current.slice(0, historyIdxRef.current + 1);
    trimmed.push(snap);
    if (trimmed.length > MAX_HISTORY) {
      trimmed.shift();
    }
    historyRef.current = trimmed;
    historyIdxRef.current = trimmed.length - 1;
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  // Initialize canvas once and restore any saved draft image
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    ctx.fillStyle = ART_CANVAS_PAPER_HEX;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let cancelled = false;

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        ctx.fillStyle = ART_CANVAS_PAPER_HEX;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
        historyIdxRef.current = 0;
        syncHistoryFlags();
      };
      img.onerror = () => {
        if (cancelled) return;
        historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
        historyIdxRef.current = 0;
        syncHistoryFlags();
      };
      img.src = initialDataUrl;
    } else {
      historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
      historyIdxRef.current = 0;
      syncHistoryFlags();
    }

    return () => {
      cancelled = true;
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
    // Run on mount only; subsequent updates come from pointer interactions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current <= 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    historyIdxRef.current -= 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryFlags();
    schedulePersist();
    setStatusMessage('تم التراجع عن آخر خطوة.');
  }, [schedulePersist, syncHistoryFlags]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    historyIdxRef.current += 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryFlags();
    schedulePersist();
    setStatusMessage('تمت إعادة الخطوة.');
  }, [schedulePersist, syncHistoryFlags]);

  // Keyboard shortcuts for Undo / Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo]);

  /** Maps viewport pointer coordinates accurately to internal canvas pixels. */
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const computeStrokeWidth = (e: React.PointerEvent<HTMLCanvasElement>, baseSize: number) => {
    const hasPressure = (e.pointerType === 'pen' || e.pointerType === 'touch') && e.pressure > 0;
    const factor = hasPressure ? 0.55 + e.pressure * 0.9 : 1;
    const multiplier = tool === 'marker' ? 1.8 : tool === 'eraser' ? 1.5 : 1;
    return Math.max(1.5, baseSize * multiplier * factor);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);

    if (tool === 'fill') {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const changed = floodFillImageData(
        imgData.data,
        canvas.width,
        canvas.height,
        pt.x,
        pt.y,
        hexToRgba(color),
        34,
      );
      if (changed) {
        ctx.putImageData(imgData, 0, 0);
        pushHistory();
        schedulePersist();
        setStatusMessage('تمت تعبئة المساحة باللون المختار.');
      }
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    if (tool === 'line') {
      lineStartRef.current = pt;
      lineSnapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return;
    }

    const strokeWidth = computeStrokeWidth(e, size);
    ctx.save();
    ctx.globalAlpha = tool === 'marker' ? 0.35 : 1;
    ctx.fillStyle = tool === 'eraser' ? ART_CANVAS_PAPER_HEX : color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);

    if (tool === 'line') {
      const start = lineStartRef.current;
      const snap = lineSnapshotRef.current;
      if (!start || !snap) return;
      ctx.putImageData(snap, 0, 0);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const prev = lastPointRef.current ?? pt;
    const strokeWidth = computeStrokeWidth(e, size);

    ctx.save();
    ctx.globalAlpha = tool === 'marker' ? 0.28 : 1;
    ctx.strokeStyle = tool === 'eraser' ? ART_CANVAS_PAPER_HEX : color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = tool === 'marker' ? 'square' : 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    isDrawingRef.current = false;
    activePointerIdRef.current = null;
    lastPointRef.current = null;
    lineStartRef.current = null;
    lineSnapshotRef.current = null;
    pushHistory();
    schedulePersist();
  };

  const handleConfirmClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    ctx.fillStyle = ART_CANVAS_PAPER_HEX;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pushHistory();
    schedulePersist();
    setConfirmClear(false);
    setStatusMessage('تم مسح اللوحة بالكامل.');
  };

  const handleDownloadPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      await canvasToPng(canvas, 'art-challenge.png');
      toast.success('تم تنزيل اللوحة بصيغة PNG.');
    } catch {
      toast.error('تعذّر تنزيل الصورة.');
    }
  };

  const handleCommit = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let url = canvas.toDataURL('image/png');
    if (url.length > 480 * 1024) {
      url = canvas.toDataURL('image/jpeg', 0.88);
    }
    onCommit(url);
  };

  return (
    <div className="space-y-4 rounded-3xl border border-border bg-card p-3 sm:p-5" dir="rtl">
      {/* Toolbar: tools + undo/redo/clear/save */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div role="radiogroup" aria-label="أدوات الرسم" className="flex flex-wrap items-center gap-1.5">
          {TOOL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTool(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="تراجع عن آخر خطوة"
            className="h-8 gap-1 rounded-xl px-2.5 text-xs"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تراجع</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="إعادة الخطوة"
            className="h-8 gap-1 rounded-xl px-2.5 text-xs"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>إعادة</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadPng}
            className="h-8 gap-1 rounded-xl px-2.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span dir="ltr">PNG</span>
          </Button>
          {!confirmClear ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmClear(true)}
              className="h-8 gap-1 rounded-xl px-2.5 text-xs text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مسح اللوحة</span>
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-destructive">تأكيد المسح؟</span>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={handleConfirmClear}
                className="h-6 rounded-lg px-2 text-[11px]"
              >
                نعم
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setConfirmClear(false)}
                className="h-6 rounded-lg px-2 text-[11px]"
              >
                إلغاء
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Palette + custom colour + sizes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground">لوحة الألوان</span>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <span>لون مخصص</span>
              <input
                type="color"
                aria-label="اختيار لون مخصص للرسم"
                value={color}
                onChange={(e) => {
                  setColor(e.target.value);
                  if (tool === 'eraser') setTool('brush');
                }}
                className="h-7 w-9 cursor-pointer rounded-lg border border-border bg-background p-0.5"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="ألوان الرسم الجاهزة">
            {ART_PALETTE_SWATCHES.map((swatch) => {
              const selected = color.toLowerCase() === swatch.hex.toLowerCase() && tool !== 'eraser';
              return (
                <button
                  key={swatch.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={swatch.nameAr}
                  title={swatch.nameAr}
                  onClick={() => {
                    setColor(swatch.hex);
                    if (tool === 'eraser') setTool('brush');
                  }}
                  style={{ backgroundColor: swatch.hex }}
                  className={`h-7 w-7 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selected
                      ? 'scale-110 border-foreground ring-2 ring-primary'
                      : 'border-border hover:scale-105'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground">أحجام سريعة</span>
            <div className="flex items-center gap-1.5">
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSize(preset)}
                  aria-label={`حجم ${preset} بكسل`}
                  className={`rounded-lg border px-2 py-0.5 font-mono text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    size === preset
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                  dir="ltr"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <LabSlider
            label="حجم الأداة"
            value={size}
            min={2}
            max={44}
            step={1}
            unit="px"
            onChange={setSize}
          />
        </div>
      </div>

      {/* Drawing surface: touch-action: none ONLY on the canvas itself */}
      <div className="overflow-hidden rounded-2xl border border-border bg-muted/40 p-1.5 shadow-inner">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          role="img"
          aria-label="لوحة الرسم التفاعلية لتحدي الفن"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{ backgroundColor: ART_CANVAS_PAPER_HEX, touchAction: 'none' }}
          className="block aspect-[3/2] w-full cursor-crosshair rounded-xl border border-border/60"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {statusMessage || 'يُحفظ رسمك تلقائيا في هذا المتصفح أثناء العمل. يدعم القلم واللمس والفأرة.'}
        </p>
        <Button type="button" onClick={handleCommit} className="gap-2 rounded-xl font-bold">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>اعتماد الرسمة لطلب الرأي الآلي</span>
        </Button>
      </div>
    </div>
  );
};

export default ArtDrawingBoard;
