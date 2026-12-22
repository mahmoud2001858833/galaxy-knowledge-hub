import React, { useId, useRef } from 'react';
import { Download, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { downloadSvg, svgToPng } from '../shared/download';
import { token } from '@/features/science-lab/LabKit';
import type { FlowLayout, FlowNode } from './flow-engine';

interface FlowchartCanvasProps {
  chart: FlowLayout;
  activeStmtId?: string | null;
  errorStmtId?: string | null;
  selectedStmtId?: string | null;
  onSelectStmt?: (id: string) => void;
}

function renderShape(node: FlowNode, fill: string, stroke: string, strokeWidth: number) {
  const { x, y, w, h, shape } = node;
  if (shape === 'terminal') {
    return (
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={h / 2}
        ry={h / 2}
        style={{ fill, stroke }}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (shape === 'io') {
    const skew = 16;
    const pts = `${x + skew},${y} ${x + w},${y} ${x + w - skew},${y + h} ${x},${y + h}`;
    return <polygon points={pts} style={{ fill, stroke }} strokeWidth={strokeWidth} strokeLinejoin="round" />;
  }
  if (shape === 'decision') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const pts = `${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`;
    return <polygon points={pts} style={{ fill, stroke }} strokeWidth={strokeWidth} strokeLinejoin="round" />;
  }
  return <rect x={x} y={y} width={w} height={h} rx={8} ry={8} style={{ fill, stroke }} strokeWidth={strokeWidth} />;
}

export const FlowchartCanvas: React.FC<FlowchartCanvasProps> = ({
  chart,
  activeStmtId,
  errorStmtId,
  selectedStmtId,
  onSelectStmt,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const markerId = useId().replace(/:/g, '');

  const handleSvgExport = () => {
    if (svgRef.current) downloadSvg(svgRef.current, 'flowchart.svg');
  };

  const handlePngExport = async () => {
    if (!svgRef.current) return;
    await svgToPng(svgRef.current, 'flowchart.png', Math.max(1200, chart.width * 2), token('--background'));
  };

  const vbW = Math.max(380, chart.width);
  const vbH = Math.max(260, chart.height);

  return (
    <div className="space-y-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Standard flowchart symbol legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <svg width={24} height={14} viewBox="0 0 24 14" aria-hidden>
              <rect x={1} y={1} width={22} height={12} rx={6} style={{ fill: 'hsl(var(--primary) / 0.16)', stroke: 'hsl(var(--primary))' }} strokeWidth={1.5} />
            </svg>
            بداية / نهاية (Terminal)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width={24} height={14} viewBox="0 0 24 14" aria-hidden>
              <polygon points="5,1 23,1 19,13 1,13" style={{ fill: 'hsl(var(--chart-1) / 0.14)', stroke: 'hsl(var(--chart-1))' }} strokeWidth={1.5} />
            </svg>
            إدخال / إخراج (I/O)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width={24} height={14} viewBox="0 0 24 14" aria-hidden>
              <rect x={1} y={1} width={22} height={12} rx={2} style={{ fill: 'hsl(var(--card))', stroke: 'hsl(var(--chart-2))' }} strokeWidth={1.5} />
            </svg>
            معالجة (Process)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width={24} height={16} viewBox="0 0 24 16" aria-hidden>
              <polygon points="12,1 23,8 12,15 1,8" style={{ fill: 'hsl(var(--gold) / 0.16)', stroke: 'hsl(var(--gold))' }} strokeWidth={1.5} />
            </svg>
            قرار / تكرار (Decision)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={handleSvgExport}>
            <Download className="h-3.5 w-3.5" />
            SVG
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={handlePngExport}>
            <ImageIcon className="h-3.5 w-3.5" />
            PNG
          </Button>
        </div>
      </div>

      <div className="overflow-auto rounded-2xl border border-border bg-card/70 p-2" style={{ maxHeight: '620px' }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="mx-auto block h-auto max-w-full"
          style={{ minWidth: Math.min(vbW, 340), width: vbW }}
          role="img"
          aria-label={`مخطط انسيابي يضم ${chart.nodes.length} من الرموز القياسية`}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX={9}
              refY={5}
              markerWidth={6}
              markerHeight={6}
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'hsl(var(--muted-foreground))' }} />
            </marker>
          </defs>

          {/* Edges */}
          {chart.edges.map((edge, ei) => {
            const ptsStr = edge.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            const p0 = edge.points[0];
            const p1 = edge.points[1] ?? p0;
            const labelX = (p0.x + p1.x) / 2;
            const labelY = (p0.y + p1.y) / 2 - 6;
            return (
              <g key={`e-${ei}`}>
                <polyline
                  points={ptsStr}
                  fill="none"
                  style={{ stroke: 'hsl(var(--muted-foreground))' }}
                  strokeWidth={1.75}
                  strokeLinejoin="round"
                  markerEnd={`url(#${markerId})`}
                />
                {edge.label && (
                  <g>
                    <rect
                      x={labelX - 16}
                      y={labelY - 11}
                      width={32}
                      height={16}
                      rx={6}
                      style={{ fill: 'hsl(var(--card))', stroke: 'hsl(var(--border))' }}
                      strokeWidth={1}
                    />
                    <text
                      x={labelX}
                      y={labelY + 1}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={700}
                      style={{
                        fill: edge.label === 'نعم' ? 'hsl(var(--success))' : 'hsl(var(--warning))',
                      }}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {chart.nodes.map((node) => {
            const isActive = Boolean(node.stmtId && activeStmtId === node.stmtId);
            const isErr = Boolean(node.stmtId && errorStmtId === node.stmtId);
            const isSelected = Boolean(node.stmtId && selectedStmtId === node.stmtId);

            let fill = 'hsl(var(--card))';
            let stroke = 'hsl(var(--chart-2))';
            if (node.shape === 'terminal') {
              fill = 'hsl(var(--primary) / 0.14)';
              stroke = 'hsl(var(--primary))';
            } else if (node.shape === 'io') {
              fill = 'hsl(var(--chart-1) / 0.12)';
              stroke = 'hsl(var(--chart-1))';
            } else if (node.shape === 'decision') {
              fill = 'hsl(var(--gold) / 0.15)';
              stroke = 'hsl(var(--gold))';
            }

            let strokeWidth = 1.8;
            if (isSelected) {
              stroke = 'hsl(var(--primary))';
              strokeWidth = 2.6;
            }
            if (isActive) {
              fill = 'hsl(var(--gold) / 0.34)';
              stroke = 'hsl(var(--gold))';
              strokeWidth = 3.2;
            }
            if (isErr) {
              fill = 'hsl(var(--destructive) / 0.18)';
              stroke = 'hsl(var(--destructive))';
              strokeWidth = 3.2;
            }

            return (
              <g
                key={node.id}
                onClick={() => node.stmtId && onSelectStmt?.(node.stmtId)}
                style={{ cursor: node.stmtId ? 'pointer' : 'default' }}
              >
                {renderShape(node, fill, stroke, strokeWidth)}
                <text
                  x={node.x + node.w / 2}
                  y={node.y + node.h / 2 + 4}
                  textAnchor="middle"
                  fontSize={node.shape === 'decision' ? 11.5 : 12}
                  fontWeight={node.shape === 'terminal' || isActive ? 800 : 700}
                  style={{ fill: 'hsl(var(--foreground))' }}
                >
                  {node.text}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
