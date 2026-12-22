import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Brush, Eraser, PenTool, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type BrushTool, type Stroke, drawStroke, simplify } from './brush';
import {
  ASPECT_RATIOS,
  type AspectRatio,
  BOARD_INK_COLORS,
  type CameraMove,
  drawCameraArrowOverlay,
} from './storyboard-model';

interface Props {
  aspect: AspectRatio;
  strokes: Stroke[];
  cameraMove: CameraMove;
  showArrows: boolean;
  onChangeStrokes: (next: Stroke[]) => void;
}

export const StoryboardCanvas: React.FC<Props> = ({
  aspect,
  strokes,
  cameraMove,
  showArrows,
  onChangeStrokes,
}) => {
  const dims = ASPECT_RATIOS.find((a) => a.id === aspect) ?? ASPECT_RATIOS[0];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<BrushTool>('pen');
  const [color, setColor] = useState<string>(BOARD_INK_COLORS[0].hex);
  const [size, setSize] = useState(4);
  const activePtsRef = useRef<[number, number, number][] | null>(null);

  const renderAll = useCallback((liveStroke?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dims.w, dims.h);

    // Light paper surface (data surface for drawing)
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, dims.w, dims.h);

    // Subtle rule-of-thirds guide
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(dims.w / 3, 0);
    ctx.lineTo(dims.w / 3, dims.h);
    ctx.moveTo((dims.w * 2) / 3, 0);
    ctx.lineTo((dims.w * 2) / 3, dims.h);
    ctx.moveTo(0, dims.h / 3);
    ctx.lineTo(dims.w, dims.h / 3);
    ctx.moveTo(0, (dims.h * 2) / 3);
    ctx.lineTo(dims.w, (dims.h * 2) / 3);
    ctx.stroke();
    ctx.restore();

    // Draw saved strokes on an offscreen layer so eraser doesn't punch through paper background
    const layer = document.createElement('canvas');
    layer.width = dims.w;
    layer.height = dims.h;
    const lctx = layer.getContext('2d');
    if (lctx) {
      for (const s of strokes) drawStroke(lctx, s);
      if (liveStroke) drawStroke(lctx, liveStroke);
      ctx.drawImage(layer, 0, 0);
    }

    if (showArrows) {
      drawCameraArrowOverlay(ctx, cameraMove, dims.w, dims.h);
    }
  }, [strokes, dims.w, dims.h, cameraMove, showArrows]);

  useEffect(() => {
    renderAll(null);
  }, [renderAll]);

  const toCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number, number] => {
    const rectBox = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rectBox.left) / rectBox.width) * dims.w;
    const y = ((e.clientY - rectBox.top) / rectBox.height) * dims.h;
    const p = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    return [Number(x.toFixed(1)), Number(y.toFixed(1)), Number(p.toFixed(2))];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasPoint(e);
    activePtsRef.current = [pt];
    renderAll({ points: [pt], color, size, tool });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activePtsRef.current) return;
    const pt = toCanvasPoint(e);
    activePtsRef.current.push(pt);
    renderAll({ points: activePtsRef.current, color, size, tool });
  };

  const finishStroke = () => {
    const pts = activePtsRef.current;
    activePtsRef.current = null;
    if (!pts || pts.length === 0) return;
    const compact = simplify(pts, 1.8).map(
      ([x, y, p]): [number, number, number] => [Number(x.toFixed(1)), Number(y.toFixed(1)), Number(p.toFixed(2))],
    );
    onChangeStrokes([...strokes, { points: compact, color, size, tool }]);
  };

  // Keyboard-friendly quick rough figure stamp for accessibility / fast blocking
  const addQuickFigure = () => {
    const cx = dims.w * 0.5;
    const cy = dims.h * 0.44;
    const r = Math.min(dims.w, dims.h) * 0.11;
    const head: [number, number, number][] = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return [Number((cx + Math.cos(a) * r).toFixed(1)), Number((cy - r + Math.sin(a) * r).toFixed(1)), 0.55];
    });
    const shoulders: [number, number, number][] = [
      [Number((cx - r * 2.1).toFixed(1)), Number((cy + r * 2.2).toFixed(1)), 0.55],
      [Number((cx - r * 1.4).toFixed(1)), Number((cy + r * 0.4).toFixed(1)), 0.55],
      [Number((cx + r * 1.4).toFixed(1)), Number((cy + r * 0.4).toFixed(1)), 0.55],
      [Number((cx + r * 2.1).toFixed(1)), Number((cy + r * 2.2).toFixed(1)), 0.55],
    ];
    onChangeStrokes([
      ...strokes,
      { points: head, color, size: 3, tool: 'pen' },
      { points: shoulders, color, size: 3, tool: 'pen' },
    ]);
  };

  return (
    <div className="space-y-3">
      {/* Compact drawing toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={tool === 'pen'}
            onClick={() => setTool('pen')}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
              tool === 'pen' ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            قلم
          </button>
          <button
            type="button"
            aria-pressed={tool === 'brush'}
            onClick={() => setTool('brush')}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
              tool === 'brush' ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground'
            }`}
          >
            <Brush className="h-3.5 w-3.5" />
            فرشاة
          </button>
          <button
            type="button"
            aria-pressed={tool === 'eraser'}
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
              tool === 'eraser' ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" />
            ممحاة
          </button>

          <div className="flex items-center gap-1 ps-1">
            {BOARD_INK_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={c.name}
                aria-pressed={color === c.hex && tool !== 'eraser'}
                onClick={() => {
                  setColor(c.hex);
                  if (tool === 'eraser') setTool('pen');
                }}
                style={{ backgroundColor: c.hex }}
                className={`h-5 w-5 rounded-full border ${color === c.hex && tool !== 'eraser' ? 'ring-2 ring-primary' : 'border-border'}`}
              />
            ))}
          </div>

          <label className="flex items-center gap-1.5 ps-1 text-[11px] font-bold text-muted-foreground">
            <span>السُمك</span>
            <input
              type="range"
              min={2}
              max={16}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-16 accent-primary"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={addQuickFigure} className="gap-1 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            تخطيط شخصية
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={strokes.length === 0}
            onClick={() => onChangeStrokes(strokes.slice(0, -1))}
            className="gap-1 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            تراجع
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={strokes.length === 0}
            onClick={() => onChangeStrokes([])}
            aria-label="مسح رسم اللوحة"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Drawing frame */}
      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          width={dims.w}
          height={dims.h}
          role="img"
          aria-label={`مساحة رسم اللقطة بنسبة ${aspect}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{ touchAction: 'none', maxWidth: '100%', height: 'auto' }}
          className="block cursor-crosshair rounded-2xl border-2 border-border shadow-sm"
        />
      </div>
    </div>
  );
};
