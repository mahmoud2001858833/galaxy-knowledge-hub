import React, { useMemo } from 'react';
import {
  DEVICE_FRAMES,
  type WireframeProject,
} from './wireframe-model';

interface Props {
  project: WireframeProject;
  activeScreenId: string;
  onSelectScreen: (id: string) => void;
}

/** خريطة تدفق المستخدم (User Flow) تُرسم تلقائيا من روابط الشاشات في المشروع. */
export const WireframeFlow: React.FC<Props> = ({ project, activeScreenId, onSelectScreen }) => {
  const layout = useMemo(() => {
    const nodeW = 168;
    const nodeH = 74;
    const gapX = 56;
    const gapY = 48;
    const cols = Math.min(3, Math.max(1, project.screens.length));
    const nodes = project.screens.map((s, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 32 + col * (nodeW + gapX);
      const y = 32 + row * (nodeH + gapY);
      return { screen: s, x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 };
    });

    const byId = new Map(nodes.map((n) => [n.screen.id, n]));
    const edges: {
      id: string;
      from: (typeof nodes)[number];
      to: (typeof nodes)[number];
      label: string;
    }[] = [];

    for (const s of project.screens) {
      const from = byId.get(s.id);
      if (!from) continue;
      for (const el of s.elements) {
        if (!el.linkTo) continue;
        const to = byId.get(el.linkTo);
        if (!to || to.screen.id === from.screen.id) continue;
        edges.push({ id: `${s.id}-${el.id}-${to.screen.id}`, from, to, label: el.text || el.type });
      }
    }

    const rows = Math.ceil(project.screens.length / cols);
    const width = Math.max(420, 64 + cols * nodeW + (cols - 1) * gapX);
    const height = Math.max(180, 64 + rows * nodeH + (rows - 1) * gapY);
    return { nodes, edges, nodeW, nodeH, width, height };
  }, [project.screens]);

  const frame = DEVICE_FRAMES[project.device];

  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>خريطة تدفق المستخدم (User Flow) — تُحدَّث تلقائيا عند ربط أي عنصر بشاشة أخرى.</span>
        <span dir="ltr" className="font-mono">
          {project.screens.length} screens · {layout.edges.length} links · {frame.en}
        </span>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card p-2">
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="mx-auto block h-auto min-w-[340px] max-w-full"
          role="img"
          aria-label={`خريطة تدفق المستخدم وتضم ${project.screens.length} شاشات و${layout.edges.length} روابط`}
        >
          <defs>
            <marker id="wf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fill-primary" />
            </marker>
          </defs>

          {layout.edges.map((edge, idx) => {
            const x1 = edge.from.cx;
            const y1 = edge.from.cy;
            const x2 = edge.to.cx;
            const y2 = edge.to.cy;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const curveOffset = (idx % 2 === 0 ? -1 : 1) * 26;
            const cx = mx;
            const cy = my + curveOffset;
            return (
              <g key={edge.id}>
                <path
                  d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                  fill="none"
                  className="stroke-primary"
                  strokeWidth={2}
                  markerEnd="url(#wf-arrow)"
                  opacity={0.85}
                />
                <rect
                  x={cx - 46}
                  y={cy - 11}
                  width={92}
                  height={20}
                  rx={6}
                  className="fill-card stroke-border"
                  strokeWidth={1}
                />
                <text
                  x={cx}
                  y={cy + 3}
                  textAnchor="middle"
                  className="fill-foreground text-[10px] font-bold"
                >
                  {edge.label.length > 14 ? `${edge.label.slice(0, 13)}…` : edge.label}
                </text>
              </g>
            );
          })}

          {layout.nodes.map((node, idx) => {
            const active = node.screen.id === activeScreenId;
            return (
              <g
                key={node.screen.id}
                onClick={() => onSelectScreen(node.screen.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`الانتقال إلى الشاشة ${node.screen.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectScreen(node.screen.id);
                  }
                }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={layout.nodeW}
                  height={layout.nodeH}
                  rx={14}
                  className={active ? 'fill-primary/15 stroke-primary' : 'fill-card stroke-border'}
                  strokeWidth={active ? 2.5 : 1.5}
                />
                <text
                  x={node.cx}
                  y={node.y + 30}
                  textAnchor="middle"
                  className="fill-foreground text-[13px] font-black"
                >
                  {idx + 1}. {node.screen.name}
                </text>
                <text
                  x={node.cx}
                  y={node.y + 52}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {node.screen.elements.length} عناصر
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {layout.edges.length === 0 && (
        <p className="text-xs text-muted-foreground">
          لا توجد روابط بين الشاشات بعد. اختر زرا أو عنصرا ثم حدّد «الرابط إلى شاشة» في لوحة الخصائص لربط الشاشات ببعضها.
        </p>
      )}
    </div>
  );
};
