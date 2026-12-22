import React, { useRef, useState } from 'react';
import {
  fontFamilyFor,
  POSTER_SIZES,
  snap,
  type OrnamentElement,
  type PosterDoc,
  type PosterElement,
  type ShapeElement,
  type SnapGuide,
} from './poster-model';

interface StageProps {
  doc: PosterDoc;
  selectedIds: string[];
  multiSelect: boolean;
  showGuides: boolean;
  showBleed: boolean;
  onSelect: (ids: string[]) => void;
  onLiveChange: (elements: PosterElement[]) => void;
  onCommit: (elements: PosterElement[]) => void;
}

type DragState =
  | {
      kind: 'move';
      startX: number;
      startY: number;
      orig: Map<string, { x: number; y: number }>;
      leadId: string;
    }
  | {
      kind: 'resize';
      id: string;
      startX: number;
      startY: number;
      orig: { x: number; y: number; w: number; h: number };
    }
  | {
      kind: 'rotate';
      id: string;
      cx: number;
      cy: number;
    };

function ShapeSvg({ el }: { el: ShapeElement }) {
  const { w, h, shape, fill, stroke, strokeWidth, radius } = el;
  const f = fill || 'none';
  const s = stroke || (shape === 'line' || shape === 'wave' ? fill || 'none' : 'none');
  const sw = strokeWidth || (shape === 'line' || shape === 'wave' ? 4 : 0);

  if (shape === 'rect') {
    return <rect x={0} y={0} width={w} height={h} rx={radius} fill={f} stroke={s} strokeWidth={sw} />;
  }
  if (shape === 'circle') {
    return <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={f} stroke={s} strokeWidth={sw} />;
  }
  if (shape === 'triangle') {
    return <polygon points={`${w / 2},0 ${w},${h} 0,${h}`} fill={f} stroke={s} strokeWidth={sw} strokeLinejoin="round" />;
  }
  if (shape === 'line') {
    return <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={s} strokeWidth={Math.max(2, sw)} strokeLinecap="round" />;
  }
  if (shape === 'star') {
    const outerR = Math.min(w, h) / 2;
    const innerR = outerR * 0.44;
    const pts = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      return `${(w / 2 + Math.cos(ang) * r).toFixed(1)},${(h / 2 + Math.sin(ang) * r).toFixed(1)}`;
    }).join(' ');
    return <polygon points={pts} fill={f} stroke={s} strokeWidth={sw} strokeLinejoin="round" />;
  }
  if (shape === 'arrow') {
    const sh = h * 0.28;
    const hx = w - Math.min(w * 0.35, h);
    const pts = `0,${sh} ${hx},${sh} ${hx},0 ${w},${h / 2} ${hx},${h} ${hx},${h - sh} 0,${h - sh}`;
    return <polygon points={pts} fill={f} stroke={s} strokeWidth={sw} strokeLinejoin="round" />;
  }
  // wave
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return `${(t * w).toFixed(1)},${(h / 2 + Math.sin(t * Math.PI * 4) * h * 0.38).toFixed(1)}`;
  }).join(' ');
  return <polyline points={pts} fill="none" stroke={s} strokeWidth={Math.max(2, sw)} strokeLinecap="round" />;
}

function OrnamentSvg({ el }: { el: OrnamentElement }) {
  const { w, h, ornament, color, strokeWidth } = el;
  if (ornament === 'corner-frame') {
    const c = Math.min(w, h) * 0.14;
    return (
      <g fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
        <rect x={8} y={8} width={Math.max(4, w - 16)} height={Math.max(4, h - 16)} />
        <path d={`M 0 ${c} L 0 0 L ${c} 0`} />
        <path d={`M ${w - c} 0 L ${w} 0 L ${w} ${c}`} />
        <path d={`M ${w} ${h - c} L ${w} ${h} L ${w - c} ${h}`} />
        <path d={`M ${c} ${h} L 0 ${h} L 0 ${h - c}`} />
      </g>
    );
  }
  if (ornament === 'star-8') {
    const s = Math.min(w, h) * 0.68;
    const x0 = (w - s) / 2;
    const y0 = (h - s) / 2;
    return (
      <g fill="none" stroke={color} strokeWidth={strokeWidth}>
        <rect x={x0} y={y0} width={s} height={s} />
        <rect x={x0} y={y0} width={s} height={s} transform={`rotate(45 ${w / 2} ${h / 2})`} />
        <circle cx={w / 2} cy={h / 2} r={s * 0.24} />
      </g>
    );
  }
  if (ornament === 'divider') {
    const cy = h / 2;
    const cx = w / 2;
    return (
      <g stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
        <line x1={0} y1={cy} x2={Math.max(0, cx - 18)} y2={cy} />
        <line x1={Math.min(w, cx + 18)} y1={cy} x2={w} y2={cy} />
        <polygon points={`${cx},${cy - 9} ${cx + 9},${cy} ${cx},${cy + 9} ${cx - 9},${cy}`} fill={color} stroke="none" />
      </g>
    );
  }
  if (ornament === 'arch') {
    const r = Math.min(w / 2, h * 0.45);
    return (
      <path
        d={`M 0 ${h} L 0 ${r} Q 0 0 ${w / 2} 0 Q ${w} 0 ${w} ${r} L ${w} ${h}`}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    );
  }
  // dots-grid
  const cols = 6;
  const rows = 4;
  return (
    <g fill={color}>
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => (
          <circle
            key={`${r}-${c}`}
            cx={((c + 0.5) / cols) * w}
            cy={((r + 0.5) / rows) * h}
            r={Math.max(2.5, strokeWidth * 1.25)}
          />
        )),
      )}
    </g>
  );
}

export const PosterStage: React.FC<StageProps> = ({
  doc,
  selectedIds,
  multiSelect,
  showGuides,
  showBleed,
  onSelect,
  onLiveChange,
  onCommit,
}) => {
  const spec = POSTER_SIZES[doc.size];
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const latestElsRef = useRef<PosterElement[]>(doc.elements);
  latestElsRef.current = doc.elements;
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);

  const toDocCoords = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * spec.w,
      y: ((clientY - rect.top) / rect.height) * spec.h,
    };
  };

  const handleElementDown = (e: React.PointerEvent, el: PosterElement) => {
    e.stopPropagation();
    const isMulti = multiSelect || e.shiftKey;
    let nextSelected: string[];
    if (isMulti) {
      nextSelected = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
      onSelect(nextSelected);
    } else {
      nextSelected = selectedIds.includes(el.id) ? selectedIds : [el.id];
      if (!selectedIds.includes(el.id)) onSelect(nextSelected);
    }
    if (el.locked) return;

    const pt = toDocCoords(e.clientX, e.clientY);
    const orig = new Map<string, { x: number; y: number }>();
    for (const item of doc.elements) {
      if (nextSelected.includes(item.id) && !item.locked) {
        orig.set(item.id, { x: item.x, y: item.y });
      }
    }
    if (orig.size === 0) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { kind: 'move', startX: pt.x, startY: pt.y, orig, leadId: el.id };
  };

  const handleResizeDown = (e: React.PointerEvent, el: PosterElement) => {
    e.stopPropagation();
    if (el.locked) return;
    const pt = toDocCoords(e.clientX, e.clientY);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: 'resize',
      id: el.id,
      startX: pt.x,
      startY: pt.y,
      orig: { x: el.x, y: el.y, w: el.w, h: el.h },
    };
  };

  const handleRotateDown = (e: React.PointerEvent, el: PosterElement) => {
    e.stopPropagation();
    if (el.locked) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { kind: 'rotate', id: el.id, cx: el.x + el.w / 2, cy: el.y + el.h / 2 };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = toDocCoords(e.clientX, e.clientY);

    if (drag.kind === 'move') {
      let dx = pt.x - drag.startX;
      let dy = pt.y - drag.startY;
      const leadOrig = drag.orig.get(drag.leadId);
      const leadEl = latestElsRef.current.find((x) => x.id === drag.leadId);
      if (leadOrig && leadEl) {
        const snapped = snap({ x: leadOrig.x + dx, y: leadOrig.y + dy, w: leadEl.w, h: leadEl.h }, doc, 10);
        dx = snapped.x - leadOrig.x;
        dy = snapped.y - leadOrig.y;
        setSnapGuides(snapped.guides);
      }
      const next = latestElsRef.current.map((item) => {
        const o = drag.orig.get(item.id);
        return o ? { ...item, x: Math.round(o.x + dx), y: Math.round(o.y + dy) } : item;
      });
      onLiveChange(next);
    } else if (drag.kind === 'resize') {
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      const nextW = Math.max(24, Math.round(drag.orig.w + dx));
      const nextH = Math.max(18, Math.round(drag.orig.h + dy));
      const next = latestElsRef.current.map((item) => (item.id === drag.id ? { ...item, w: nextW, h: nextH } : item));
      onLiveChange(next);
    } else if (drag.kind === 'rotate') {
      const deg = Math.round(((Math.atan2(pt.y - drag.cy, pt.x - drag.cx) * 180) / Math.PI + 90) % 360);
      const snappedDeg = Math.abs(deg % 15) <= 2 ? Math.round(deg / 15) * 15 : deg;
      const next = latestElsRef.current.map((item) => (item.id === drag.id ? { ...item, rotation: snappedDeg } : item));
      onLiveChange(next);
    }
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setSnapGuides([]);
    onCommit(latestElsRef.current);
  };

  const singleSelected = selectedIds.length === 1 ? doc.elements.find((e) => e.id === selectedIds[0]) ?? null : null;
  const bleedPctX = (Math.round(Math.min(spec.w, spec.h) * 0.025) / spec.w) * 100;
  const bleedPctY = (Math.round(Math.min(spec.w, spec.h) * 0.025) / spec.h) * 100;

  return (
    <div className="flex items-center justify-center p-3 sm:p-5">
      <div
        ref={stageRef}
        onPointerDown={() => onSelect([])}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full max-w-[540px] select-none overflow-hidden rounded-xl border border-border shadow-md"
        style={{
          aspectRatio: `${spec.w} / ${spec.h}`,
          backgroundColor: doc.background,
          touchAction: 'none',
        }}
        role="img"
        aria-label={`مساحة تصميم الملصق بمقاس ${spec.label} ويحتوي على ${doc.elements.length} عناصر`}
      >
        {/* Safe margin & bleed guides */}
        {showGuides && (
          <div
            className="pointer-events-none absolute border border-dashed"
            style={{
              left: `${(spec.margin / spec.w) * 100}%`,
              top: `${(spec.margin / spec.h) * 100}%`,
              right: `${(spec.margin / spec.w) * 100}%`,
              bottom: `${(spec.margin / spec.h) * 100}%`,
              borderColor: 'hsl(var(--primary) / 0.45)',
            }}
          />
        )}
        {showBleed && (
          <div
            className="pointer-events-none absolute border-2 border-dashed"
            style={{
              left: `${bleedPctX}%`,
              top: `${bleedPctY}%`,
              right: `${bleedPctX}%`,
              bottom: `${bleedPctY}%`,
              borderColor: 'hsl(var(--destructive) / 0.65)',
            }}
          />
        )}

        {/* Render poster elements */}
        {doc.elements.map((el) => {
          const isSel = selectedIds.includes(el.id);
          return (
            <div
              key={el.id}
              onPointerDown={(e) => handleElementDown(e, el)}
              style={{
                position: 'absolute',
                left: `${(el.x / spec.w) * 100}%`,
                top: `${(el.y / spec.h) * 100}%`,
                width: `${(el.w / spec.w) * 100}%`,
                height: `${(el.h / spec.h) * 100}%`,
                transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                opacity: el.opacity,
                cursor: el.locked ? 'not-allowed' : 'move',
                outline: isSel ? '2px solid hsl(var(--primary))' : undefined,
                outlineOffset: isSel ? '2px' : undefined,
              }}
            >
              {el.type === 'shape' && (
                <svg viewBox={`0 0 ${el.w} ${el.h}`} className="block h-full w-full overflow-visible pointer-events-none">
                  <ShapeSvg el={el} />
                </svg>
              )}

              {el.type === 'ornament' && (
                <svg viewBox={`0 0 ${el.w} ${el.h}`} className="block h-full w-full overflow-visible pointer-events-none">
                  <OrnamentSvg el={el} />
                </svg>
              )}

              {el.type === 'image' && (
                <div
                  className="h-full w-full overflow-hidden pointer-events-none"
                  style={{ borderRadius: `${el.radius}px` }}
                >
                  {el.src ? (
                    <img
                      src={el.src}
                      alt={el.name}
                      className="h-full w-full"
                      style={{ objectFit: el.fit }}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted/60 text-xs font-bold text-muted-foreground">
                      صورة
                    </div>
                  )}
                </div>
              )}

              {el.type === 'text' && (
                <svg
                  viewBox={`0 0 ${el.w} ${el.h}`}
                  className="block h-full w-full overflow-visible pointer-events-none"
                >
                  {el.bg && <rect x={0} y={0} width={el.w} height={el.h} rx={10} fill={el.bg} />}
                  <foreignObject x={0} y={0} width={el.w} height={el.h}>
                    <div
                      dir={el.dir}
                      style={{
                        width: '100%',
                        height: '100%',
                        padding: el.bg ? '8px 12px' : '2px 4px',
                        fontFamily: fontFamilyFor(el.font),
                        fontWeight: el.weight,
                        fontSize: `${el.size}px`,
                        lineHeight: el.lineHeight,
                        textAlign: el.align,
                        color: el.color,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        WebkitTextStroke:
                          el.outlineColor && el.outlineWidth > 0
                            ? `${el.outlineWidth}px ${el.outlineColor}`
                            : undefined,
                      }}
                    >
                      {el.text}
                    </div>
                  </foreignObject>
                </svg>
              )}
            </div>
          );
        })}

        {/* Resize & Rotate handles for single selected unlocked element */}
        {singleSelected && !singleSelected.locked && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: `${(singleSelected.x / spec.w) * 100}%`,
              top: `${(singleSelected.y / spec.h) * 100}%`,
              width: `${(singleSelected.w / spec.w) * 100}%`,
              height: `${(singleSelected.h / spec.h) * 100}%`,
              transform: singleSelected.rotation ? `rotate(${singleSelected.rotation}deg)` : undefined,
            }}
          >
            {/* Rotate handle (top-center) */}
            <button
              type="button"
              aria-label="تدوير العنصر"
              onPointerDown={(e) => handleRotateDown(e, singleSelected)}
              className="pointer-events-auto absolute -top-6 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-card bg-gold shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {/* Bottom-right resize handle */}
            <button
              type="button"
              aria-label="تغيير حجم العنصر"
              onPointerDown={(e) => handleResizeDown(e, singleSelected)}
              className="pointer-events-auto absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-card bg-primary shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        )}

        {/* Live snap guides */}
        {snapGuides.map((g, i) =>
          g.axis === 'x' ? (
            <div
              key={`gx-${i}`}
              className="pointer-events-none absolute top-0 bottom-0 w-[1.5px]"
              style={{
                left: `${(g.pos / spec.w) * 100}%`,
                backgroundColor: g.kind === 'center' ? 'hsl(var(--gold))' : 'hsl(var(--chart-5))',
              }}
            />
          ) : (
            <div
              key={`gy-${i}`}
              className="pointer-events-none absolute left-0 right-0 h-[1.5px]"
              style={{
                top: `${(g.pos / spec.h) * 100}%`,
                backgroundColor: g.kind === 'center' ? 'hsl(var(--gold))' : 'hsl(var(--chart-5))',
              }}
            />
          ),
        )}
      </div>
    </div>
  );
};
