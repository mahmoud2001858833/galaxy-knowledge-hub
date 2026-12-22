import React, { useEffect, useRef, useState } from 'react';
import { renderTileToCanvas } from './repeat-render';
import {
  type Colourway,
  type StampKind,
  type StrokePoint,
  type TileItem,
  type TileLayer,
} from './repeat-tile';

export type RepeatTool = 'brush' | 'eraser' | StampKind;

interface Props {
  layers: TileLayer[];
  activeLayerIdx: number;
  colourway: Colourway;
  tool: RepeatTool;
  colorSlot: number;
  brushSize: number;
  brushOpacity: number;
  stampRotation: number;
  showGuides: boolean;
  onAddItem: (item: TileItem) => void;
}

const TILE_PX = 340;

const RepeatTileCanvas: React.FC<Props> = ({
  layers,
  activeLayerIdx,
  colourway,
  tool,
  colorSlot,
  brushSize,
  brushOpacity,
  stampRotation,
  showGuides,
  onAddItem,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokeRef = useRef<StrokePoint[] | null>(null);
  const lastTimeRef = useRef<number>(0);
  const [liveStroke, setLiveStroke] = useState<TileItem | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    renderTileToCanvas(
      el,
      layers,
      colourway,
      TILE_PX,
      liveStroke ? { layerIndex: activeLayerIdx, item: liveStroke } : null,
      showGuides,
      cursor,
    );
  }, [layers, activeLayerIdx, colourway, liveStroke, showGuides, cursor]);

  const normCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const el = canvasRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    return { x, y };
  };

  const computePressure = (e: React.PointerEvent<HTMLCanvasElement>, prev: StrokePoint | null, now: number): number => {
    if (e.pointerType === 'pen' && e.pressure > 0) {
      return Math.max(0.18, Math.min(1.25, e.pressure * 1.15));
    }
    if (!prev) return 0.72;
    const dt = Math.max(4, now - lastTimeRef.current);
    const pt = normCoords(e);
    if (!pt) return 0.72;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const speed = dist / (dt / 1000);
    const target = Math.max(0.32, Math.min(1.05, 1.0 - speed * 0.25));
    return prev.p * 0.55 + target * 0.45;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const cur = cursor ?? { x: 0.5, y: 0.5 };
    const step = 0.05;
    let nx = cur.x;
    let ny = cur.y;
    if (e.key === 'ArrowUp') { e.preventDefault(); ny = (ny - step + 1) % 1; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); ny = (ny + step) % 1; }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nx = (nx + step) % 1; }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); nx = (nx - step + 1) % 1; }
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (tool === 'brush' || tool === 'eraser') {
        onAddItem({
          type: 'stroke',
          points: [{ x: cur.x, y: cur.y, p: 0.8 }],
          size: brushSize / 100,
          colorSlot: tool === 'eraser' ? -1 : colorSlot,
          opacity: brushOpacity,
        });
      } else {
        onAddItem({
          type: 'stamp',
          stamp: tool,
          x: cur.x,
          y: cur.y,
          size: Math.max(0.04, brushSize / 65),
          rot: stampRotation,
          colorSlot,
          opacity: brushOpacity,
        });
      }
      return;
    } else return;
    setCursor({ x: nx, y: ny });
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-bold text-foreground">بلاطة الرسم (التفاف تلقائي للحواف)</span>
        <span>اسحب عبر الحافة لتعود الضربة من الجهة المقابلة</span>
      </div>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="بلاطة رسم النمط المتكرر؛ استعمل المؤشر أو الأسهم ومفتاح المسافة للرسم والختم"
        className="mx-auto block aspect-square w-full max-w-[340px] cursor-crosshair rounded-2xl border-2 border-border shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ touchAction: 'none' }}
        onKeyDown={handleKeyDown}
        onBlur={() => setCursor(null)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const pt = normCoords(e);
          if (!pt) return;
          if (tool !== 'brush' && tool !== 'eraser') {
            onAddItem({
              type: 'stamp',
              stamp: tool,
              x: ((pt.x % 1) + 1) % 1,
              y: ((pt.y % 1) + 1) % 1,
              size: Math.max(0.035, brushSize / 65),
              rot: stampRotation,
              colorSlot,
              opacity: brushOpacity,
            });
            return;
          }
          const now = performance.now();
          lastTimeRef.current = now;
          const p = computePressure(e, null, now);
          const first: StrokePoint = { x: pt.x, y: pt.y, p };
          strokeRef.current = [first];
          setLiveStroke({
            type: 'stroke',
            points: [first],
            size: brushSize / 100,
            colorSlot: tool === 'eraser' ? -1 : colorSlot,
            opacity: brushOpacity,
          });
        }}
        onPointerMove={(e) => {
          if (!strokeRef.current) return;
          const pt = normCoords(e);
          if (!pt) return;
          const prev = strokeRef.current[strokeRef.current.length - 1];
          if (Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.008) return;
          const now = performance.now();
          const p = computePressure(e, prev, now);
          lastTimeRef.current = now;
          const nextPt: StrokePoint = { x: pt.x, y: pt.y, p };
          strokeRef.current.push(nextPt);
          setLiveStroke({
            type: 'stroke',
            points: [...strokeRef.current],
            size: brushSize / 100,
            colorSlot: tool === 'eraser' ? -1 : colorSlot,
            opacity: brushOpacity,
          });
        }}
        onPointerUp={() => {
          if (strokeRef.current && strokeRef.current.length > 0) {
            onAddItem({
              type: 'stroke',
              points: strokeRef.current,
              size: brushSize / 100,
              colorSlot: tool === 'eraser' ? -1 : colorSlot,
              opacity: brushOpacity,
            });
          }
          strokeRef.current = null;
          setLiveStroke(null);
        }}
        onPointerCancel={() => {
          strokeRef.current = null;
          setLiveStroke(null);
        }}
      />
    </div>
  );
};

export default RepeatTileCanvas;
