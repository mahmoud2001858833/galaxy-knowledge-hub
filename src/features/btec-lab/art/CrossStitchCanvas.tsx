import React, { useEffect, useRef, useState } from 'react';
import { token } from '@/features/science-lab/LabKit';
import { hexToRgb, readableOn, rgbToHex } from './color';
import {
  CLOTH_SWATCHES,
  drawLine,
  drawRect,
  symbolForColor,
  type StitchGrid,
} from './stitch-model';

export type StitchTool = 'stitch' | 'erase' | 'line' | 'fill' | 'rect' | 'pick' | 'move' | 'stamp';
export type ViewMode = 'cloth' | 'symbols';

interface RenderOpts {
  cellSize: number;
  viewMode: ViewMode;
  clothId: string;
  doneRows: number;
  showNumbers?: boolean;
  cursor?: { x: number; y: number } | null;
  previewGrid?: StitchGrid | null;
}

function shadeHex(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return rgbToHex([
    Math.min(255, Math.max(0, rgb[0] * factor)),
    Math.min(255, Math.max(0, rgb[1] * factor)),
    Math.min(255, Math.max(0, rgb[2] * factor)),
  ]);
}

/**
 * Pure canvas renderer shared by the live stage and PNG exports.
 */
function renderStitchCanvas(
  canvas: HTMLCanvasElement,
  grid: StitchGrid,
  opts: RenderOpts,
) {
  const { cellSize, viewMode, clothId, doneRows, showNumbers = true, cursor, previewGrid } = opts;
  const activeGrid = previewGrid ?? grid;
  const gutter = showNumbers ? 26 : 0;
  const width = gutter + activeGrid.cols * cellSize + 2;
  const height = gutter + activeGrid.rows * cellSize + 2;

  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.scale(dpr, dpr);

  const cloth = CLOTH_SWATCHES.find((c) => c.id === clothId) ?? CLOTH_SWATCHES[0];

  // Background
  ctx.fillStyle = viewMode === 'symbols' ? '#ffffff' : cloth.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle woven Aida cloth texture in cloth mode
  if (viewMode === 'cloth') {
    ctx.fillStyle = cloth.weave;
    for (let r = 0; r < activeGrid.rows; r++) {
      const py = gutter + r * cellSize;
      for (let c = 0; c < activeGrid.cols; c++) {
        const px = gutter + c * cellSize;
        // 4 corner pinholes of Aida cloth
        ctx.fillRect(px, py, 2, 2);
        if (cellSize >= 12) {
          ctx.fillRect(px + cellSize * 0.45, py + 1, 1.2, cellSize - 2);
          ctx.fillRect(px + 1, py + cellSize * 0.45, cellSize - 2, 1.2);
        }
      }
    }
  }

  // Done-rows progress tint
  if (doneRows > 0) {
    const clamped = Math.min(doneRows, activeGrid.rows);
    ctx.fillStyle = viewMode === 'symbols' ? 'rgba(34, 150, 90, 0.10)' : 'rgba(34, 150, 90, 0.14)';
    ctx.fillRect(gutter, gutter, activeGrid.cols * cellSize, clamped * cellSize);
  }

  // Grid lines (every 10th line stronger)
  for (let c = 0; c <= activeGrid.cols; c++) {
    const x = gutter + c * cellSize + 0.5;
    const major = c % 10 === 0;
    ctx.strokeStyle =
      viewMode === 'symbols'
        ? major ? '#1e293b' : '#cbd5e1'
        : major ? 'rgba(120, 95, 65, 0.55)' : 'rgba(120, 95, 65, 0.22)';
    ctx.lineWidth = major ? 1.8 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x, gutter);
    ctx.lineTo(x, gutter + activeGrid.rows * cellSize);
    ctx.stroke();
  }
  for (let r = 0; r <= activeGrid.rows; r++) {
    const y = gutter + r * cellSize + 0.5;
    const major = r % 10 === 0;
    ctx.strokeStyle =
      viewMode === 'symbols'
        ? major ? '#1e293b' : '#cbd5e1'
        : major ? 'rgba(120, 95, 65, 0.55)' : 'rgba(120, 95, 65, 0.22)';
    ctx.lineWidth = major ? 1.8 : 0.7;
    ctx.beginPath();
    ctx.moveTo(gutter, y);
    ctx.lineTo(gutter + activeGrid.cols * cellSize, y);
    ctx.stroke();
  }

  // Stitches
  const pad = Math.max(1.5, cellSize * 0.14);
  const strokeW = Math.max(1.8, cellSize * 0.22);

  for (let r = 0; r < activeGrid.rows; r++) {
    const py = gutter + r * cellSize;
    for (let c = 0; c < activeGrid.cols; c++) {
      const hex = activeGrid.cells[r * activeGrid.cols + c];
      if (!hex) continue;
      const px = gutter + c * cellSize;

      if (viewMode === 'symbols') {
        ctx.fillStyle = hex;
        ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
        const rgb = hexToRgb(hex) ?? [128, 128, 128];
        ctx.fillStyle = readableOn(rgb);
        ctx.font = `700 ${Math.max(8, Math.floor(cellSize * 0.58))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbolForColor(hex), px + cellSize / 2, py + cellSize / 2 + 0.5);
      } else {
        // Bottom arm (\) slightly darker for authentic thread overlap depth
        ctx.lineCap = 'round';
        ctx.lineWidth = strokeW;
        ctx.strokeStyle = shadeHex(hex, 0.8);
        ctx.beginPath();
        ctx.moveTo(px + pad, py + pad);
        ctx.lineTo(px + cellSize - pad, py + cellSize - pad);
        ctx.stroke();

        // Top arm (/) brighter
        ctx.strokeStyle = hex;
        ctx.beginPath();
        ctx.moveTo(px + cellSize - pad, py + pad);
        ctx.lineTo(px + pad, py + cellSize - pad);
        ctx.stroke();

        // Subtle highlight sheen
        if (cellSize >= 14) {
          ctx.lineWidth = Math.max(0.8, strokeW * 0.25);
          ctx.strokeStyle = shadeHex(hex, 1.2);
          ctx.beginPath();
          ctx.moveTo(px + cellSize - pad - 1, py + pad + 1);
          ctx.lineTo(px + cellSize * 0.45, py + cellSize * 0.55);
          ctx.stroke();
        }
      }
    }
  }

  // Row / column headers (every 5th / 10th)
  if (showNumbers) {
    ctx.fillStyle = viewMode === 'symbols' ? '#334155' : clothId === 'charcoal' ? '#e2e8f0' : '#475569';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = cellSize < 12 ? 10 : 5;
    for (let c = 0; c < activeGrid.cols; c++) {
      if ((c + 1) % step === 0 || c === 0) {
        ctx.fillText(String(c + 1), gutter + (c + 0.5) * cellSize, gutter / 2);
      }
    }
    ctx.textAlign = 'right';
    for (let r = 0; r < activeGrid.rows; r++) {
      if ((r + 1) % step === 0 || r === 0) {
        ctx.fillText(String(r + 1), gutter - 4, gutter + (r + 0.5) * cellSize);
      }
    }
  }

  // Done-rows horizontal marker line
  if (doneRows > 0 && doneRows < activeGrid.rows) {
    const ly = gutter + doneRows * cellSize;
    ctx.strokeStyle = token('--success');
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(gutter, ly);
    ctx.lineTo(gutter + activeGrid.cols * cellSize, ly);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Keyboard focus cursor highlight
  if (cursor) {
    ctx.strokeStyle = token('--primary');
    ctx.lineWidth = 2;
    ctx.strokeRect(
      gutter + cursor.x * cellSize + 1,
      gutter + cursor.y * cellSize + 1,
      cellSize - 2,
      cellSize - 2,
    );
  }

  ctx.restore();
}

interface Props {
  grid: StitchGrid;
  tool: StitchTool;
  activeColor: string;
  viewMode: ViewMode;
  clothId: string;
  cellSize: number;
  doneRows: number;
  onPointAction: (x: number, y: number, isStart: boolean) => void;
  onCommitLine: (x0: number, y0: number, x1: number, y1: number) => void;
  onCommitRect: (x0: number, y0: number, x1: number, y1: number) => void;
  onShift: (dx: number, dy: number) => void;
  canvasRef: React.RefObject<HTMLCanvasElement>;
}

const CrossStitchCanvas: React.FC<Props> = ({
  grid,
  tool,
  activeColor,
  viewMode,
  clothId,
  cellSize,
  doneRows,
  onPointAction,
  onCommitLine,
  onCommitRect,
  onShift,
  canvasRef,
}) => {
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragNow, setDragNow] = useState<{ x: number; y: number } | null>(null);
  const isDrawingRef = useRef(false);
  const lastMoveRef = useRef<{ x: number; y: number } | null>(null);

  const gutter = 26;

  const cellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const el = canvasRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;
    const x = Math.floor((cssX - gutter) / cellSize);
    const y = Math.floor((cssY - gutter) / cellSize);
    if (x < 0 || x >= grid.cols || y < 0 || y >= grid.rows) return null;
    return { x, y };
  };

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let preview: StitchGrid | null = null;
    if (dragStart && dragNow) {
      if (tool === 'line') preview = drawLine(grid, dragStart.x, dragStart.y, dragNow.x, dragNow.y, activeColor);
      else if (tool === 'rect') preview = drawRect(grid, dragStart.x, dragStart.y, dragNow.x, dragNow.y, activeColor, false);
    }
    renderStitchCanvas(el, grid, {
      cellSize,
      viewMode,
      clothId,
      doneRows,
      showNumbers: true,
      cursor,
      previewGrid: preview,
    });
  }, [grid, tool, activeColor, viewMode, clothId, cellSize, doneRows, cursor, dragStart, dragNow, canvasRef]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    let { x, y } = cursor;
    if (e.key === 'ArrowUp') { e.preventDefault(); y = Math.max(0, y - 1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); y = Math.min(grid.rows - 1, y + 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); x = Math.min(grid.cols - 1, x + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); x = Math.max(0, x - 1); }
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onPointAction(x, y, true);
      return;
    } else return;
    setCursor({ x, y });
  };

  return (
    <div className="relative overflow-auto p-3" dir="ltr">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={`لوحة تطريز غرزة الإكس بمقاس ${grid.cols} في ${grid.rows}، الموضع الحالي عمود ${cursor.x + 1} صف ${cursor.y + 1}`}
        className="mx-auto block cursor-crosshair rounded-xl border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ touchAction: 'none' }}
        onKeyDown={handleKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const pt = cellFromEvent(e);
          if (!pt) return;
          setCursor(pt);
          isDrawingRef.current = true;
          if (tool === 'line' || tool === 'rect') {
            setDragStart(pt);
            setDragNow(pt);
          } else if (tool === 'move') {
            lastMoveRef.current = pt;
          } else {
            onPointAction(pt.x, pt.y, true);
          }
        }}
        onPointerMove={(e) => {
          if (!isDrawingRef.current) return;
          const pt = cellFromEvent(e);
          if (!pt) return;
          setCursor(pt);
          if (tool === 'line' || tool === 'rect') {
            setDragNow(pt);
          } else if (tool === 'move') {
            if (lastMoveRef.current && (pt.x !== lastMoveRef.current.x || pt.y !== lastMoveRef.current.y)) {
              onShift(pt.x - lastMoveRef.current.x, pt.y - lastMoveRef.current.y);
              lastMoveRef.current = pt;
            }
          } else if (tool === 'stitch' || tool === 'erase') {
            onPointAction(pt.x, pt.y, false);
          }
        }}
        onPointerUp={() => {
          if (isDrawingRef.current && dragStart && dragNow) {
            if (tool === 'line') onCommitLine(dragStart.x, dragStart.y, dragNow.x, dragNow.y);
            else if (tool === 'rect') onCommitRect(dragStart.x, dragStart.y, dragNow.x, dragNow.y);
          }
          isDrawingRef.current = false;
          setDragStart(null);
          setDragNow(null);
          lastMoveRef.current = null;
        }}
        onPointerCancel={() => {
          isDrawingRef.current = false;
          setDragStart(null);
          setDragNow(null);
          lastMoveRef.current = null;
        }}
      />
    </div>
  );
};

export default CrossStitchCanvas;
