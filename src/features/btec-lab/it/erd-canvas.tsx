import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Download, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { token } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import type { Model, Relation, Table } from './erd-model';

const TABLE_W = 200;
const HEADER_H = 34;
const ROW_H = 24;
const PAD_BOTTOM = 10;

function tableHeight(t: Table): number {
  return HEADER_H + Math.max(1, t.fields.length) * ROW_H + PAD_BOTTOM;
}

interface AnchorPoint {
  x: number;
  y: number;
  dx: number; // outward unit vector x
  dy: number; // outward unit vector y
}

function computeEndpoints(a: Table, b: Table): { p1: AnchorPoint; p2: AnchorPoint } {
  const ha = tableHeight(a);
  const hb = tableHeight(b);
  const ca = { x: a.x + TABLE_W / 2, y: a.y + ha / 2 };
  const cb = { x: b.x + TABLE_W / 2, y: b.y + hb / 2 };
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx >= 0) {
      return {
        p1: { x: a.x + TABLE_W, y: ca.y, dx: 1, dy: 0 },
        p2: { x: b.x, y: cb.y, dx: -1, dy: 0 },
      };
    }
    return {
      p1: { x: a.x, y: ca.y, dx: -1, dy: 0 },
      p2: { x: b.x + TABLE_W, y: cb.y, dx: 1, dy: 0 },
    };
  }
  if (dy >= 0) {
    return {
      p1: { x: ca.x, y: a.y + ha, dx: 0, dy: 1 },
      p2: { x: cb.x, y: b.y, dx: 0, dy: -1 },
    };
  }
  return {
    p1: { x: ca.x, y: a.y, dx: 0, dy: -1 },
    p2: { x: cb.x, y: b.y + hb, dx: 0, dy: 1 },
  };
}

/** Draw Crow's-Foot cardinality marker anchored at edge point p pointing outward along (dx, dy). */
const CrowMarker: React.FC<{ p: AnchorPoint; many: boolean; required: boolean; stroke: string }> = ({
  p,
  many,
  required,
  stroke,
}) => {
  // Normal vector perpendicular to (dx, dy)
  const nx = -p.dy;
  const ny = p.dx;
  const tipX = p.x;
  const tipY = p.y;
  const footX = p.x + p.dx * 16;
  const footY = p.y + p.dy * 16;
  const barX = p.x + p.dx * (many ? 18 : 10);
  const barY = p.y + p.dy * (many ? 18 : 10);

  return (
    <g stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="round">
      {many ? (
        <>
          <line x1={footX} y1={footY} x2={tipX + nx * 8} y2={tipY + ny * 8} />
          <line x1={footX} y1={footY} x2={tipX} y2={tipY} />
          <line x1={footX} y1={footY} x2={tipX - nx * 8} y2={tipY - ny * 8} />
        </>
      ) : (
        <line x1={tipX + p.dx * 6 + nx * 7} y1={tipY + p.dy * 6 + ny * 7} x2={tipX + p.dx * 6 - nx * 7} y2={tipY + p.dy * 6 - ny * 7} />
      )}
      {required ? (
        <line x1={barX + nx * 7} y1={barY + ny * 7} x2={barX - nx * 7} y2={barY - ny * 7} />
      ) : (
        <circle cx={barX + p.dx * 3} cy={barY + p.dy * 3} r={4} className="fill-card" />
      )}
    </g>
  );
};

interface ErdCanvasProps {
  model: Model;
  selectedTableId: string | null;
  errorTableIds: Set<string>;
  warningTableIds: Set<string>;
  onSelectTable: (id: string) => void;
  onMoveTable: (id: string, x: number, y: number) => void;
}

const BASE_W = 820;
const BASE_H = 480;

export const ErdCanvas: React.FC<ErdCanvasProps> = ({
  model,
  selectedTableId,
  errorTableIds,
  warningTableIds,
  onSelectTable,
  onMoveTable,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ tableId: string; offsetX: number; offsetY: number } | null>(null);

  const vw = BASE_W / zoom;
  const vh = BASE_H / zoom;
  const vx = pan.x;
  const vy = pan.y;

  const clientToSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = vx + ((clientX - rect.left) / Math.max(1, rect.width)) * vw;
    const y = vy + ((clientY - rect.top) / Math.max(1, rect.height)) * vh;
    return { x, y };
  };

  const handleTablePointerDown = (e: React.PointerEvent, t: Table) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    onSelectTable(t.id);
    const pt = clientToSvg(e.clientX, e.clientY);
    dragRef.current = { tableId: t.id, offsetX: pt.x - t.x, offsetY: pt.y - t.y };
  };

  const handleSvgPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    onMoveTable(drag.tableId, Math.round(pt.x - drag.offsetX), Math.round(pt.y - drag.offsetY));
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent) => {
    if (!selectedTableId) return;
    const t = model.tables.find((x) => x.id === selectedTableId);
    if (!t) return;
    const step = e.shiftKey ? 40 : 16;
    if (e.key === 'ArrowLeft') { e.preventDefault(); onMoveTable(t.id, t.x - step, t.y); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onMoveTable(t.id, t.x + step, t.y); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); onMoveTable(t.id, t.x, t.y - step); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); onMoveTable(t.id, t.x, t.y + step); }
  };

  const tableMap = new Map(model.tables.map((t) => [t.id, t]));

  const relationLabel = (kind: Relation['kind']) => (kind === '1-1' ? '1 : 1' : kind === '1-n' ? '1 : N' : 'N : M');

  return (
    <div className="space-y-2.5">
      {/* Canvas controls (zoom, pan, export) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <Button type="button" size="sm" variant="outline" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))} aria-label="تكبير المخطط">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.15).toFixed(2)))} aria-label="تصغير المخطط">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} aria-label="إعادة ضبط المنظور" title="إعادة ضبط التكبير">
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
          <Button type="button" size="sm" variant="outline" onClick={() => setPan((p) => ({ ...p, x: p.x - 60 }))} aria-label="تحريك اللوحة يسارا">
            <ArrowLeft className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setPan((p) => ({ ...p, x: p.x + 60 }))} aria-label="تحريك اللوحة يمينا">
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setPan((p) => ({ ...p, y: p.y - 60 }))} aria-label="تحريك اللوحة لأعلى">
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setPan((p) => ({ ...p, y: p.y + 60 }))} aria-label="تحريك اللوحة لأسفل">
            <ArrowDown className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => svgRef.current && void svgToPng(svgRef.current, 'erd-diagram.png', 1600, token('--background'))}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> PNG
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => svgRef.current && downloadSvg(svgRef.current, 'erd-diagram.svg')}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> SVG
          </Button>
        </div>
      </div>

      {/* SVG Stage */}
      <div
        tabIndex={0}
        onKeyDown={handleCanvasKeyDown}
        aria-label="لوحة مخطط الكيانات والعلاقات، اسحب الجداول أو حرّك الجدول المحدد بمفاتيح الأسهم"
        className="overflow-hidden rounded-3xl border border-border bg-background shadow-inner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <svg
          ref={svgRef}
          viewBox={`${vx} ${vy} ${vw} ${vh}`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          style={{ touchAction: 'none' }}
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`مخطط قاعدة بيانات يضم ${model.tables.length} جداول و${model.relations.length} علاقات بترميز قدم الغراب`}
        >
          {/* Subtle dot grid */}
          <defs>
            <pattern id="erd-grid-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" className="fill-border" />
            </pattern>
          </defs>
          <rect x={vx - 1000} y={vy - 1000} width={vw + 2000} height={vh + 2000} fill="url(#erd-grid-dots)" />

          {/* Relations (Crow's-Foot) */}
          {model.relations.map((rel) => {
            const a = tableMap.get(rel.from);
            const b = tableMap.get(rel.to);
            if (!a || !b) return null;
            const { p1, p2 } = computeEndpoints(a, b);
            const sx = p1.x + p1.dx * 22;
            const sy = p1.y + p1.dy * 22;
            const ex = p2.x + p2.dx * 22;
            const ey = p2.y + p2.dy * 22;
            const mx = (sx + ex) / 2;
            const my = (sy + ey) / 2;
            const stroke = rel.kind === 'n-m' ? 'hsl(var(--warning))' : 'hsl(var(--primary))';
            const pathD = p1.dx !== 0
              ? `M ${p1.x} ${p1.y} L ${sx} ${sy} L ${mx} ${sy} L ${mx} ${ey} L ${ex} ${ey} L ${p2.x} ${p2.y}`
              : `M ${p1.x} ${p1.y} L ${sx} ${sy} L ${sx} ${my} L ${ex} ${my} L ${ex} ${ey} L ${p2.x} ${p2.y}`;

            return (
              <g key={rel.id}>
                <path d={pathD} fill="none" stroke={stroke} strokeWidth={2.2} strokeDasharray={rel.kind === 'n-m' ? '6 4' : undefined} />
                <CrowMarker p={p1} many={rel.kind === 'n-m'} required={true} stroke={stroke} />
                <CrowMarker p={p2} many={rel.kind === '1-n' || rel.kind === 'n-m'} required={rel.required} stroke={stroke} />
                <rect x={mx - 22} y={my - 11} width={44} height={22} rx={8} className="fill-card stroke-border" strokeWidth={1.2} />
                <text x={mx} y={my + 4} textAnchor="middle" className="fill-foreground text-[11px] font-black" direction="ltr">
                  {relationLabel(rel.kind)}
                </text>
              </g>
            );
          })}

          {/* Tables */}
          {model.tables.map((t) => {
            const h = tableHeight(t);
            const selected = t.id === selectedTableId;
            const hasErr = errorTableIds.has(t.id);
            const hasWarn = !hasErr && warningTableIds.has(t.id);
            const borderStroke = hasErr
              ? 'hsl(var(--destructive))'
              : selected
                ? 'hsl(var(--primary))'
                : hasWarn
                  ? 'hsl(var(--warning))'
                  : 'hsl(var(--border))';

            return (
              <g
                key={t.id}
                transform={`translate(${t.x}, ${t.y})`}
                onPointerDown={(e) => handleTablePointerDown(e, t)}
                className="cursor-grab active:cursor-grabbing"
              >
                <rect
                  x={0}
                  y={0}
                  width={TABLE_W}
                  height={h}
                  rx={12}
                  className="fill-card"
                  stroke={borderStroke}
                  strokeWidth={selected || hasErr ? 2.5 : 1.5}
                />
                <path
                  d={`M 0 12 Q 0 0 12 0 L ${TABLE_W - 12} 0 Q ${TABLE_W} 0 ${TABLE_W} 12 L ${TABLE_W} ${HEADER_H} L 0 ${HEADER_H} Z`}
                  style={{ fill: selected ? 'hsl(var(--primary))' : 'hsl(var(--accent))' }}
                />
                <text
                  x={TABLE_W / 2}
                  y={22}
                  textAnchor="middle"
                  direction="ltr"
                  className={selected ? 'fill-primary-foreground text-[13px] font-black' : 'fill-accent-foreground text-[13px] font-black'}
                >
                  {t.name.length > 20 ? `${t.name.slice(0, 19)}…` : t.name}
                </text>

                {t.fields.length === 0 ? (
                  <text x={TABLE_W / 2} y={HEADER_H + 18} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                    (بلا حقول)
                  </text>
                ) : (
                  t.fields.map((f, idx) => {
                    const fy = HEADER_H + idx * ROW_H + 17;
                    return (
                      <g key={f.id}>
                        {idx > 0 && (
                          <line x1={8} x2={TABLE_W - 8} y1={HEADER_H + idx * ROW_H} y2={HEADER_H + idx * ROW_H} className="stroke-border" strokeWidth={0.7} />
                        )}
                        <text x={12} y={fy} direction="ltr" className={f.pk ? 'fill-primary text-[11px] font-black' : 'fill-foreground text-[11px] font-bold'}>
                          {f.pk ? 'PK ' : ''}{f.name.length > 15 ? `${f.name.slice(0, 14)}…` : f.name}
                        </text>
                        <text x={TABLE_W - 10} y={fy} textAnchor="end" direction="ltr" className="fill-muted-foreground text-[10px]">
                          {f.type}{f.required && !f.pk ? '*' : ''}
                        </text>
                      </g>
                    );
                  })
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <p className="text-[11px] text-muted-foreground">
        اسحب أي جدول بالفأرة أو اللمس، أو اضغط عليه ثم استخدم مفاتيح الأسهم على لوحة المفاتيح لتحريكه. ترميز قدم الغراب: خط (|) يعني واحد، وثلاثة خطوط متفرعة تعني متعدد (N)، والدائرة (O) تعني اختياري.
      </p>
    </div>
  );
};
