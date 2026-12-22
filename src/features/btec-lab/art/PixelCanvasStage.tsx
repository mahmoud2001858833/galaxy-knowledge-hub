import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { token } from '@/features/science-lab/LabKit';
import {
  type PixelDoc,
  TRANSPARENT,
  compose,
  ellipse,
  jaggies,
  line,
  rect,
} from './pixel-model';

export type PixelTool =
  | 'pencil'
  | 'eraser'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'fill'
  | 'pick'
  | 'select'
  | 'dither';

export type MirrorMode = 'none' | 'h' | 'v';

export interface SelectionBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface Props {
  doc: PixelDoc;
  frameIdx: number;
  layerIdx: number;
  tool: PixelTool;
  colorIdx: number;
  filledShape: boolean;
  mirrorMode: MirrorMode;
  zoom: number;
  showGrid: boolean;
  onionSkin: boolean;
  isPlaying: boolean;
  onPaintPoints: (pts: [number, number][], value: number, pushHistory: boolean) => void;
  onFillAt: (x: number, y: number) => void;
  onPickColor: (idx: number) => void;
  onMoveSelection: (box: SelectionBox, dx: number, dy: number) => void;
  onCycleColor: (delta: number) => void;
  onUndo: () => void;
}

export const PixelCanvasStage: React.FC<Props> = ({
  doc,
  frameIdx,
  layerIdx,
  tool,
  colorIdx,
  filledShape,
  mirrorMode,
  zoom,
  showGrid,
  onionSkin,
  isPlaying,
  onPaintPoints,
  onFillAt,
  onPickColor,
  onMoveSelection,
  onCycleColor,
  onUndo,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const realPreviewRef = useRef<HTMLCanvasElement | null>(null);
  const tilePreviewRef = useRef<HTMLCanvasElement | null>(null);

  const [cursor, setCursor] = useState<[number, number]>([0, 0]);
  const [dragStart, setDragStart] = useState<[number, number] | null>(null);
  const [dragCurrent, setDragCurrent] = useState<[number, number] | null>(null);
  const [selection, setSelection] = useState<SelectionBox | null>(null);
  const [movingSel, setMovingSel] = useState(false);
  const [strokeTrace, setStrokeTrace] = useState<[number, number][]>([]);
  const [previewMode, setPreviewMode] = useState<'real' | 'tiled'>('real');
  const drawingRef = useRef(false);
  const lastCellRef = useRef<[number, number] | null>(null);
  const strokePtsRef = useRef<[number, number][]>([]);

  const safeFrameIdx = Math.max(0, Math.min(doc.frames.length - 1, frameIdx));
  const frame = doc.frames[safeFrameIdx];
  const prevFrame = safeFrameIdx > 0 ? doc.frames[safeFrameIdx - 1] : doc.frames.length > 1 ? doc.frames[doc.frames.length - 1] : null;
  const size = doc.size;
  const cellPx = Math.max(6, Math.round((320 / size) * zoom));
  const canvasPx = size * cellPx;

  const composed = useMemo(() => compose(frame, size, size), [frame, size]);
  const prevComposed = useMemo(
    () => (onionSkin && prevFrame && prevFrame.id !== frame.id ? compose(prevFrame, size, size) : null),
    [onionSkin, prevFrame, frame.id, size],
  );

  const jaggieReport = useMemo(() => {
    if (strokeTrace.length < 3) return null;
    return jaggies(strokeTrace);
  }, [strokeTrace]);

  // Helper to apply mirror symmetry to a list of coordinates
  const withMirror = useCallback((pts: [number, number][]): [number, number][] => {
    if (mirrorMode === 'none') return pts;
    const out: [number, number][] = [];
    for (const [x, y] of pts) {
      out.push([x, y]);
      if (mirrorMode === 'h') out.push([size - 1 - x, y]);
      if (mirrorMode === 'v') out.push([x, size - 1 - y]);
    }
    return out;
  }, [mirrorMode, size]);

  // Preview shape points while dragging line/rect/ellipse
  const previewPts = useMemo<[number, number][]>(() => {
    if (!dragStart || !dragCurrent) return [];
    const [x0, y0] = dragStart;
    const [x1, y1] = dragCurrent;
    if (tool === 'line') return withMirror(line(x0, y0, x1, y1));
    if (tool === 'rect') return withMirror(rect(x0, y0, x1, y1, filledShape));
    if (tool === 'ellipse') return withMirror(ellipse(x0, y0, x1, y1, filledShape));
    return [];
  }, [dragStart, dragCurrent, tool, filledShape, withMirror]);

  // Render main editor canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgA = token('--card');
    const bgB = token('--muted');
    const gridColor = token('--border', 0.75);
    const primaryColor = token('--primary');
    const goldColor = token('--gold');
    const warnColor = token('--warning');

    ctx.clearRect(0, 0, canvasPx, canvasPx);

    // Checkerboard background
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? bgA : bgB;
        ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
      }
    }

    // Onion skin of previous frame
    if (prevComposed && !isPlaying) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const p = prevComposed[y * size + x];
          if (p !== TRANSPARENT && doc.palette[p]) {
            ctx.fillStyle = doc.palette[p];
            ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
          }
        }
      }
      ctx.restore();
    }

    // Composed pixels
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = composed[y * size + x];
        if (p !== TRANSPARENT && doc.palette[p]) {
          ctx.fillStyle = doc.palette[p];
          ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
        }
      }
    }

    // Shape drag preview
    if (previewPts.length > 0 && doc.palette[colorIdx]) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = doc.palette[colorIdx];
      for (const [x, y] of previewPts) {
        if (x >= 0 && x < size && y >= 0 && y < size) {
          ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
        }
      }
      ctx.restore();
    }

    // Highlight jaggies from last drawn stroke
    if (jaggieReport && jaggieReport.indices.length > 0 && !isPlaying) {
      ctx.save();
      ctx.strokeStyle = warnColor;
      ctx.lineWidth = Math.max(1.5, cellPx * 0.14);
      for (const idx of jaggieReport.indices) {
        const pt = strokeTrace[idx];
        if (pt) {
          ctx.strokeRect(pt[0] * cellPx + 1, pt[1] * cellPx + 1, cellPx - 2, cellPx - 2);
        }
      }
      ctx.restore();
    }

    // Pixel grid
    if (showGrid && cellPx >= 6) {
      ctx.save();
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < size; i++) {
        const pos = i * cellPx + 0.5;
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvasPx);
        ctx.moveTo(0, pos);
        ctx.lineTo(canvasPx, pos);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Mirror axis line
    if (mirrorMode !== 'none' && !isPlaying) {
      ctx.save();
      ctx.strokeStyle = goldColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      if (mirrorMode === 'h') {
        ctx.moveTo(canvasPx / 2, 0);
        ctx.lineTo(canvasPx / 2, canvasPx);
      } else {
        ctx.moveTo(0, canvasPx / 2);
        ctx.lineTo(canvasPx, canvasPx / 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Selection marquee
    if (selection && !isPlaying) {
      const minX = Math.min(selection.x0, selection.x1);
      const maxX = Math.max(selection.x0, selection.x1);
      const minY = Math.min(selection.y0, selection.y1);
      const maxY = Math.max(selection.y0, selection.y1);
      ctx.save();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        minX * cellPx + 1,
        minY * cellPx + 1,
        (maxX - minX + 1) * cellPx - 2,
        (maxY - minY + 1) * cellPx - 2,
      );
      ctx.restore();
    }

    // Keyboard/hover cursor
    if (!isPlaying) {
      ctx.save();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(cursor[0] * cellPx + 1, cursor[1] * cellPx + 1, cellPx - 2, cellPx - 2);
      ctx.restore();
    }
  }, [
    composed,
    prevComposed,
    doc.palette,
    size,
    cellPx,
    canvasPx,
    showGrid,
    mirrorMode,
    previewPts,
    colorIdx,
    selection,
    cursor,
    isPlaying,
    jaggieReport,
    strokeTrace,
  ]);

  // Render real-size & tiled preview canvases
  useEffect(() => {
    const drawPixels = (canvas: HTMLCanvasElement | null, repeat: number, scale: number) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = size * scale * repeat;
      const h = size * scale * repeat;
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      for (let ry = 0; ry < repeat; ry++) {
        for (let rx = 0; rx < repeat; rx++) {
          for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
              const p = composed[y * size + x];
              if (p !== TRANSPARENT && doc.palette[p]) {
                ctx.fillStyle = doc.palette[p];
                ctx.fillRect((rx * size + x) * scale, (ry * size + y) * scale, scale, scale);
              }
            }
          }
        }
      }
    };
    const scale = size <= 16 ? 3 : size <= 24 ? 2 : 1;
    drawPixels(realPreviewRef.current, 1, scale);
    drawPixels(tilePreviewRef.current, 3, size <= 16 ? 2 : 1);
  }, [composed, doc.palette, size]);

  const cellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rectBox = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rectBox.left) / rectBox.width;
    const ry = (e.clientY - rectBox.top) / rectBox.height;
    return [
      Math.max(0, Math.min(size - 1, Math.floor(rx * size))),
      Math.max(0, Math.min(size - 1, Math.floor(ry * size))),
    ];
  };

  const applyBrushAt = (pts: [number, number][], pushHistory: boolean) => {
    const value = tool === 'eraser' ? TRANSPARENT : colorIdx;
    const filtered = tool === 'dither' ? pts.filter(([x, y]) => (x + y) % 2 === 0) : pts;
    if (filtered.length > 0) {
      onPaintPoints(withMirror(filtered), value, pushHistory);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlaying) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [cx, cy] = cellFromEvent(e);
    setCursor([cx, cy]);

    if (tool === 'pick') {
      const picked = composed[cy * size + cx];
      if (picked !== TRANSPARENT) onPickColor(picked);
      return;
    }
    if (tool === 'fill') {
      onFillAt(cx, cy);
      return;
    }
    if (tool === 'select') {
      if (
        selection &&
        cx >= Math.min(selection.x0, selection.x1) &&
        cx <= Math.max(selection.x0, selection.x1) &&
        cy >= Math.min(selection.y0, selection.y1) &&
        cy <= Math.max(selection.y0, selection.y1)
      ) {
        setMovingSel(true);
        setDragStart([cx, cy]);
        setDragCurrent([cx, cy]);
      } else {
        setMovingSel(false);
        setSelection({ x0: cx, y0: cy, x1: cx, y1: cy });
        setDragStart([cx, cy]);
        setDragCurrent([cx, cy]);
      }
      return;
    }
    if (tool === 'line' || tool === 'rect' || tool === 'ellipse') {
      setDragStart([cx, cy]);
      setDragCurrent([cx, cy]);
      return;
    }

    drawingRef.current = true;
    lastCellRef.current = [cx, cy];
    strokePtsRef.current = [[cx, cy]];
    applyBrushAt([[cx, cy]], true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [cx, cy] = cellFromEvent(e);
    setCursor([cx, cy]);

    if (tool === 'select' && dragStart) {
      setDragCurrent([cx, cy]);
      if (!movingSel) {
        setSelection({ x0: dragStart[0], y0: dragStart[1], x1: cx, y1: cy });
      }
      return;
    }
    if ((tool === 'line' || tool === 'rect' || tool === 'ellipse') && dragStart) {
      setDragCurrent([cx, cy]);
      return;
    }
    if (!drawingRef.current || !lastCellRef.current) return;
    const [lx, ly] = lastCellRef.current;
    if (lx === cx && ly === cy) return;
    const seg = line(lx, ly, cx, cy);
    for (const pt of seg) {
      const last = strokePtsRef.current[strokePtsRef.current.length - 1];
      if (!last || last[0] !== pt[0] || last[1] !== pt[1]) {
        strokePtsRef.current.push(pt);
      }
    }
    lastCellRef.current = [cx, cy];
    applyBrushAt(seg, false);
  };

  const handlePointerUp = () => {
    if (tool === 'select' && dragStart && dragCurrent) {
      if (movingSel && selection) {
        const dx = dragCurrent[0] - dragStart[0];
        const dy = dragCurrent[1] - dragStart[1];
        if (dx !== 0 || dy !== 0) {
          onMoveSelection(selection, dx, dy);
          setSelection({
            x0: Math.max(0, Math.min(size - 1, selection.x0 + dx)),
            y0: Math.max(0, Math.min(size - 1, selection.y0 + dy)),
            x1: Math.max(0, Math.min(size - 1, selection.x1 + dx)),
            y1: Math.max(0, Math.min(size - 1, selection.y1 + dy)),
          });
        }
      }
      setMovingSel(false);
      setDragStart(null);
      setDragCurrent(null);
      return;
    }
    if ((tool === 'line' || tool === 'rect' || tool === 'ellipse') && dragStart && dragCurrent) {
      if (previewPts.length > 0) {
        onPaintPoints(previewPts, colorIdx, true);
        if (tool === 'line') {
          setStrokeTrace(line(dragStart[0], dragStart[1], dragCurrent[0], dragCurrent[1]));
        }
      }
      setDragStart(null);
      setDragCurrent(null);
      return;
    }
    if (drawingRef.current) {
      drawingRef.current = false;
      lastCellRef.current = null;
      if (tool === 'pencil') {
        setStrokeTrace([...strokePtsRef.current]);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (isPlaying) return;
    const [cx, cy] = cursor;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setCursor([Math.min(size - 1, cx + 1), cy]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setCursor([Math.max(0, cx - 1), cy]);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor([cx, Math.max(0, cy - 1)]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor([cx, Math.min(size - 1, cy + 1)]);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (tool === 'fill') onFillAt(cx, cy);
      else if (tool === 'pick') {
        const p = composed[cy * size + cx];
        if (p !== TRANSPARENT) onPickColor(p);
      } else {
        applyBrushAt([[cx, cy]], true);
      }
    } else if (e.key === ']') {
      e.preventDefault();
      onCycleColor(1);
    } else if (e.key === '[') {
      e.preventDefault();
      onCycleColor(-1);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      onUndo();
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>
            المؤشر:{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground" dir="ltr">
              {cursor[0]}, {cursor[1]}
            </code>
          </span>
          <span>
            الطبقة:{' '}
            <strong className="text-foreground">{frame.layers[layerIdx]?.name ?? 'طبقة 1'}</strong>
          </span>
          <span>
            الإطار:{' '}
            <code className="font-mono text-foreground" dir="ltr">
              {safeFrameIdx + 1}/{doc.frames.length}
            </code>
          </span>
        </div>
        {selection && (
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-primary">تحريك التحديد:</span>
            <button
              type="button"
              onClick={() => {
                onMoveSelection(selection, 0, -1);
                setSelection({ ...selection, y0: Math.max(0, selection.y0 - 1), y1: Math.max(0, selection.y1 - 1) });
              }}
              aria-label="تحريك التحديد للأعلى"
              className="rounded-lg border border-border bg-card px-2 py-0.5 font-bold text-foreground hover:bg-muted"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => {
                onMoveSelection(selection, 0, 1);
                setSelection({ ...selection, y0: Math.min(size - 1, selection.y0 + 1), y1: Math.min(size - 1, selection.y1 + 1) });
              }}
              aria-label="تحريك التحديد للأسفل"
              className="rounded-lg border border-border bg-card px-2 py-0.5 font-bold text-foreground hover:bg-muted"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => {
                onMoveSelection(selection, -1, 0);
                setSelection({ ...selection, x0: Math.max(0, selection.x0 - 1), x1: Math.max(0, selection.x1 - 1) });
              }}
              aria-label="تحريك التحديد لليسار"
              className="rounded-lg border border-border bg-card px-2 py-0.5 font-bold text-foreground hover:bg-muted"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => {
                onMoveSelection(selection, 1, 0);
                setSelection({ ...selection, x0: Math.min(size - 1, selection.x0 + 1), x1: Math.min(size - 1, selection.x1 + 1) });
              }}
              aria-label="تحريك التحديد لليمين"
              className="rounded-lg border border-border bg-card px-2 py-0.5 font-bold text-foreground hover:bg-muted"
            >
              →
            </button>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="rounded-lg border border-border bg-card px-2 py-0.5 text-muted-foreground hover:text-foreground"
            >
              إلغاء التحديد
            </button>
          </div>
        )}
      </div>

      {/* Main drawing canvas */}
      <div className="flex flex-col items-center gap-4 xl:flex-row xl:items-start xl:justify-center">
        <div className="max-w-full overflow-auto rounded-2xl border border-border bg-muted/40 p-2">
          <canvas
            ref={canvasRef}
            width={canvasPx}
            height={canvasPx}
            tabIndex={0}
            role="img"
            aria-label={`لوحة رسم البكسل بمقاس ${size} في ${size} بكسل، استخدم الأسهم للتحرك والمسافة للرسم`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            style={{ touchAction: 'none', width: canvasPx, height: canvasPx, imageRendering: 'pixelated' }}
            className="block cursor-crosshair rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Live Real-Size & Tiled Preview */}
        <div className="w-full max-w-[220px] shrink-0 space-y-3 rounded-2xl border border-border bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-foreground">المعاينة الحية</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setPreviewMode('real')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  previewMode === 'real' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}
              >
                حجم حقيقي
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('tiled')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  previewMode === 'tiled' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}
              >
                تكرار 3×3
              </button>
            </div>
          </div>

          <div className="flex min-h-[116px] items-center justify-center rounded-xl border border-border bg-muted/40 p-2">
            <canvas
              ref={realPreviewRef}
              role="img"
              aria-label="معاينة الرسمة بالحجم الحقيقي"
              style={{ imageRendering: 'pixelated', display: previewMode === 'real' ? 'block' : 'none' }}
              className="rounded border border-border/60"
            />
            <canvas
              ref={tilePreviewRef}
              role="img"
              aria-label="معاينة تكرار الرسمة في شبكة 3 في 3"
              style={{ imageRendering: 'pixelated', display: previewMode === 'tiled' ? 'block' : 'none' }}
              className="rounded border border-border/60"
            />
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            استخدم الأسهم على لوحة المفاتيح للتحريك وزر المسافة للرسم، والأقواس{' '}
            <code className="font-mono" dir="ltr">[ ]</code> لتغيير اللون.
          </p>
        </div>
      </div>

      {/* Live Jaggies Analysis Hint */}
      {jaggieReport && (
        <div
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
            jaggieReport.count === 0
              ? 'border-success/40 bg-success/10 text-foreground'
              : 'border-warning/50 bg-warning/10 text-foreground'
          }`}
        >
          <div>
            <strong className="font-black">فحص نعومة الخط (Jaggies): </strong>
            {jaggieReport.hint}
          </div>
          <button
            type="button"
            onClick={() => setStrokeTrace([])}
            className="text-[11px] font-bold text-muted-foreground underline hover:text-foreground"
          >
            إخفاء
          </button>
        </div>
      )}
    </div>
  );
};
