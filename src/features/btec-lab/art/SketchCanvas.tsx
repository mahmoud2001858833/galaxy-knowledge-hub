import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Brush, Download, Eraser, PenTool, Redo2, Trash2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabSlider, token } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { StrokeDoc, drawStroke, simplify, type BrushTool, type Stroke } from './brush';
import { SKETCH_INKS } from './poses';

export interface SketchCanvasHandle {
  clear: () => void;
  getStrokes: () => readonly Stroke[];
  toThumbnail: () => string;
}

interface Props {
  width?: number;
  height?: number;
  underlay?: React.ReactNode;
  underlayOpacity?: number;
  onStrokeEnd?: (strokes: readonly Stroke[]) => void;
  ariaLabel?: string;
}

/** Pressure-aware drawing canvas built on shared `art/brush.ts` (`StrokeDoc`, `drawStroke`). */
export const SketchCanvas = React.forwardRef<SketchCanvasHandle, Props>(
  (
    {
      width = 560,
      height = 560,
      underlay,
      underlayOpacity = 0,
      onStrokeEnd,
      ariaLabel = 'لوحة الرسم السريع',
    },
    ref,
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const docRef = useRef<StrokeDoc>(new StrokeDoc());
    const liveStrokeRef = useRef<Stroke | null>(null);

    const [tool, setTool] = useState<BrushTool>('brush');
    const [inkHex, setInkHex] = useState<string>(SKETCH_INKS[0].hex);
    const [size, setSize] = useState<number>(6);
    const [, setRev] = useState(0);

    const redraw = useCallback(() => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (const s of docRef.current.strokes) {
        drawStroke(ctx, s);
      }
      if (liveStrokeRef.current) {
        drawStroke(ctx, liveStrokeRef.current);
      }
    }, [width, height]);

    useEffect(() => {
      redraw();
    }, [redraw]);

    useImperativeHandle(
      ref,
      () => ({
        clear: () => {
          docRef.current = new StrokeDoc();
          liveStrokeRef.current = null;
          redraw();
          setRev((r) => r + 1);
        },
        getStrokes: () => docRef.current.strokes,
        toThumbnail: () => {
          const out = document.createElement('canvas');
          out.width = 220;
          out.height = Math.round((220 * height) / width);
          const octx = out.getContext('2d');
          const src = canvasRef.current;
          if (octx && src) {
            octx.drawImage(src, 0, 0, out.width, out.height);
          }
          return out.toDataURL('image/png');
        },
      }),
      [height, redraw, width],
    );

    const pointerPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number, number] => {
      const c = canvasRef.current!;
      const rect = c.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * width;
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * height;
      // Stylus sends real pressure (0..1); mouse defaults to 0.5
      const p = e.pressure > 0 ? e.pressure : 0.55;
      return [x, y, p];
    };

    const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      liveStrokeRef.current = {
        points: [pointerPoint(e)],
        color: inkHex,
        size,
        tool,
      };
      redraw();
    };

    const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const st = liveStrokeRef.current;
      if (!st) return;
      const pt = pointerPoint(e);
      const last = st.points[st.points.length - 1];
      if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) >= 1.5) {
        st.points.push(pt);
        redraw();
      }
    };

    const finishStroke = () => {
      const st = liveStrokeRef.current;
      if (!st) return;
      liveStrokeRef.current = null;
      const simplified: Stroke = {
        ...st,
        points: st.points.length > 3 ? simplify(st.points, 0.9) : st.points,
      };
      docRef.current.push(simplified);
      redraw();
      setRev((r) => r + 1);
      onStrokeEnd?.(docRef.current.strokes);
    };

    const handleUndo = () => {
      if (docRef.current.undo()) {
        redraw();
        setRev((r) => r + 1);
        onStrokeEnd?.(docRef.current.strokes);
      }
    };

    const handleRedo = () => {
      if (docRef.current.redo()) {
        redraw();
        setRev((r) => r + 1);
        onStrokeEnd?.(docRef.current.strokes);
      }
    };

    const handleClear = () => {
      docRef.current.clear();
      redraw();
      setRev((r) => r + 1);
      onStrokeEnd?.(docRef.current.strokes);
    };

    const handleDownload = async () => {
      const src = canvasRef.current;
      if (!src) return;
      const out = document.createElement('canvas');
      out.width = width;
      out.height = height;
      const ctx = out.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = token('--card');
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(src, 0, 0);
      await canvasToPng(out, 'gesture-sketch.png');
    };

    return (
      <div className="space-y-3">
        {/* Compact toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2">
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="أداة الرسم">
            <Button
              type="button"
              size="sm"
              variant={tool === 'pen' ? 'default' : 'outline'}
              onClick={() => setTool('pen')}
              className="gap-1"
            >
              <PenTool className="h-3.5 w-3.5" />
              قلم
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tool === 'brush' ? 'default' : 'outline'}
              onClick={() => setTool('brush')}
              className="gap-1"
            >
              <Brush className="h-3.5 w-3.5" />
              فرشاة
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tool === 'eraser' ? 'default' : 'outline'}
              onClick={() => setTool('eraser')}
              className="gap-1"
            >
              <Eraser className="h-3.5 w-3.5" />
              ممحاة
            </Button>
          </div>

          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="لون الحبر">
            {SKETCH_INKS.map((ink) => (
              <button
                key={ink.id}
                type="button"
                role="radio"
                aria-checked={inkHex === ink.hex}
                aria-label={ink.label}
                onClick={() => {
                  setInkHex(ink.hex);
                  if (tool === 'eraser') setTool('brush');
                }}
                className={
                  inkHex === ink.hex
                    ? 'h-6 w-6 rounded-full ring-2 ring-primary ring-offset-2 ring-offset-card'
                    : 'h-6 w-6 rounded-full border border-border'
                }
                style={{ backgroundColor: ink.hex }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!docRef.current.canUndo}
              onClick={handleUndo}
              aria-label="تراجع"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!docRef.current.canRedo}
              onClick={handleRedo}
              aria-label="إعادة"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleClear} aria-label="مسح اللوحة">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleDownload} aria-label="تنزيل الرسم">
              <Download className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <LabSlider label="سُمك الخط" value={size} min={2} max={24} step={1} unit="px" onChange={setSize} />

        {/* Drawing surface with optional onion-skin underlay */}
        <div
          className="relative mx-auto overflow-hidden rounded-2xl border border-border bg-card shadow-inner"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {underlay && underlayOpacity > 0 && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center p-4"
              style={{ opacity: underlayOpacity }}
              aria-hidden
            >
              {underlay}
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            role="img"
            aria-label={ariaLabel}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            style={{ touchAction: 'none' }}
            className="relative z-10 block h-full w-full cursor-crosshair"
          />
        </div>
      </div>
    );
  },
);

SketchCanvas.displayName = 'SketchCanvas';
