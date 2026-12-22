import React, { useEffect, useRef, useState } from 'react';
import {
  DEVICE_LABELS,
  type Device,
  type DeviceKind,
  type Link,
  type Network,
  type PingResult,
} from './network-sim';

export const STAGE_W = 760;
export const STAGE_H = 430;

interface NetworkStageSvgProps {
  svgRef: React.RefObject<SVGSVGElement>;
  net: Network;
  selectedDeviceId: string | null;
  selectedLinkId: string | null;
  connectFromId: string | null;
  pingResult: PingResult | null;
  pingRunId: number;
  interactiveMode: 'select' | 'connect' | 'cut';
  onSelectDevice: (id: string) => void;
  onSelectLink: (id: string) => void;
  onMoveDevice: (id: string, x: number, y: number) => void;
  onDropPaletteKind?: (kind: DeviceKind, x: number, y: number) => void;
}

function DeviceGlyph({ kind }: { kind: DeviceKind }) {
  const stroke = { stroke: 'hsl(var(--foreground))', strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'pc':
      return (
        <g {...stroke}>
          <rect x={-12} y={-10} width={24} height={15} rx={2} />
          <line x1={-6} y1={9} x2={6} y2={9} />
          <line x1={0} y1={5} x2={0} y2={9} />
        </g>
      );
    case 'laptop':
      return (
        <g {...stroke}>
          <rect x={-10} y={-9} width={20} height={13} rx={1.5} />
          <path d="M -14 7 L 14 7 L 11 4 L -11 4 Z" />
        </g>
      );
    case 'phone':
      return (
        <g {...stroke}>
          <rect x={-7} y={-11} width={14} height={22} rx={2.5} />
          <circle cx={0} cy={7.5} r={1} style={{ fill: 'hsl(var(--foreground))' }} />
        </g>
      );
    case 'server':
      return (
        <g {...stroke}>
          <rect x={-11} y={-11} width={22} height={7} rx={1.5} />
          <rect x={-11} y={-3} width={22} height={7} rx={1.5} />
          <rect x={-11} y={5} width={22} height={7} rx={1.5} />
          <circle cx={-7} cy={-7.5} r={1} style={{ fill: 'hsl(var(--success))', stroke: 'none' }} />
          <circle cx={-7} cy={0.5} r={1} style={{ fill: 'hsl(var(--success))', stroke: 'none' }} />
          <circle cx={-7} cy={8.5} r={1} style={{ fill: 'hsl(var(--primary))', stroke: 'none' }} />
        </g>
      );
    case 'printer':
      return (
        <g {...stroke}>
          <rect x={-8} y={-11} width={16} height={6} rx={1} />
          <rect x={-12} y={-5} width={24} height={11} rx={2} />
          <rect x={-7} y={3} width={14} height={7} rx={1} />
        </g>
      );
    case 'switch':
      return (
        <g {...stroke}>
          <rect x={-14} y={-8} width={28} height={16} rx={3} />
          <path d="M -8 -2 L 8 -2 M 5 -5 L 8 -2 L 5 1" />
          <path d="M 8 3 L -8 3 M -5 0 L -8 3 L -5 6" />
        </g>
      );
    case 'router':
      return (
        <g {...stroke}>
          <circle cx={0} cy={0} r={12} />
          <path d="M -7 0 L 7 0 M 0 -7 L 0 7" />
          <path d="M -4 -4 L -7 0 L -4 4 M 4 -4 L 7 0 L 4 4" />
        </g>
      );
    case 'ap':
      return (
        <g {...stroke}>
          <circle cx={0} cy={5} r={3} />
          <path d="M -6 0 A 8 8 0 0 1 6 0" />
          <path d="M -10 -4 A 13 13 0 0 1 10 -4" />
          <line x1={0} y1={8} x2={0} y2={12} />
        </g>
      );
    case 'firewall':
      return (
        <g {...stroke}>
          <rect x={-12} y={-10} width={24} height={20} rx={2} />
          <line x1={-12} y1={-3} x2={12} y2={-3} />
          <line x1={-12} y1={4} x2={12} y2={4} />
          <line x1={0} y1={-10} x2={0} y2={-3} />
          <line x1={-5} y1={-3} x2={-5} y2={4} />
          <line x1={5} y1={-3} x2={5} y2={4} />
          <line x1={0} y1={4} x2={0} y2={10} />
        </g>
      );
    case 'cloud':
      return (
        <path
          {...stroke}
          d="M -10 7 L 10 7 C 14 7 15 1 11 -1 C 11 -7 4 -10 -1 -7 C -5 -10 -12 -6 -11 0 C -15 1 -14 7 -10 7 Z"
        />
      );
  }
}

export const NetworkStageSvg: React.FC<NetworkStageSvgProps> = ({
  svgRef,
  net,
  selectedDeviceId,
  selectedLinkId,
  connectFromId,
  pingResult,
  pingRunId,
  interactiveMode,
  onSelectDevice,
  onSelectLink,
  onMoveDevice,
  onDropPaletteKind,
}) => {
  const dragRef = useRef<{ id: string; pointerId: number } | null>(null);
  const [packetPos, setPacketPos] = useState<{ x: number; y: number; ok: boolean } | null>(null);

  const byId = new Map<string, Device>(net.devices.map((d) => [d.id, d]));

  // Animate packet along pingResult.path (respecting prefers-reduced-motion)
  useEffect(() => {
    if (!pingResult || pingResult.path.length < 2 || pingRunId === 0) {
      setPacketPos(null);
      return;
    }
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const pts = pingResult.path
      .map((id) => net.devices.find((d) => d.id === id))
      .filter((d): d is Device => Boolean(d))
      .map((d) => ({ x: d.x, y: d.y }));
    if (pts.length < 2) {
      setPacketPos(null);
      return;
    }
    if (reduced) {
      const end = pts[pts.length - 1];
      setPacketPos({ x: end.x, y: end.y, ok: pingResult.ok });
      return;
    }

    let rafId = 0;
    const segMs = 520;
    const totalMs = (pts.length - 1) * segMs;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start); // a frame's timestamp can be earlier than `start`
      if (elapsed >= totalMs) {
        const last = pts[pts.length - 1];
        setPacketPos({ x: last.x, y: last.y, ok: pingResult.ok });
        return;
      }
      const segIdx = Math.min(pts.length - 2, Math.floor(elapsed / segMs));
      const t = (elapsed - segIdx * segMs) / segMs;
      const a = pts[segIdx];
      const b = pts[segIdx + 1];
      setPacketPos({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        ok: pingResult.ok,
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pingResult, pingRunId, net.devices]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: STAGE_W / 2, y: STAGE_H / 2 };
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * STAGE_W;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * STAGE_H;
    return {
      x: Math.round(Math.max(36, Math.min(STAGE_W - 36, x))),
      y: Math.round(Math.max(36, Math.min(STAGE_H - 46, y))),
    };
  };

  // Highlighted edges from pingResult.path
  const pathEdgeSet = new Set<string>();
  if (pingResult && pingResult.path.length > 1) {
    for (let i = 0; i < pingResult.path.length - 1; i++) {
      const u = pingResult.path[i];
      const v = pingResult.path[i + 1];
      pathEdgeSet.add(`${u}|${v}`);
      pathEdgeSet.add(`${v}|${u}`);
    }
  }

  return (
    <div dir="ltr" className="w-full overflow-hidden">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
        className="block h-auto w-full select-none"
        style={{ touchAction: 'none' }}
        role="img"
        aria-label={`مخطط الشبكة التفاعلي يحتوي على ${net.devices.length} أجهزة و${net.links.length} روابط`}
        onDragOver={(e) => {
          if (onDropPaletteKind) e.preventDefault();
        }}
        onDrop={(e) => {
          if (!onDropPaletteKind) return;
          e.preventDefault();
          const kind = e.dataTransfer.getData('text/plain') as DeviceKind;
          if (kind && kind in DEVICE_LABELS) {
            const pt = toStageCoords(e.clientX, e.clientY);
            onDropPaletteKind(kind, pt.x, pt.y);
          }
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const pt = toStageCoords(e.clientX, e.clientY);
          onMoveDevice(dragRef.current.id, pt.x, pt.y);
        }}
        onPointerUp={(e) => {
          if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
            dragRef.current = null;
          }
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
      >
        {/* Subtle dot grid background */}
        <defs>
          <pattern id="net-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx={14} cy={14} r={1} style={{ fill: 'hsl(var(--border))' }} />
          </pattern>
        </defs>
        <rect x={0} y={0} width={STAGE_W} height={STAGE_H} style={{ fill: 'hsl(var(--background))' }} />
        <rect x={0} y={0} width={STAGE_W} height={STAGE_H} fill="url(#net-grid)" />

        {/* Links */}
        {net.links.map((l: Link) => {
          const a = byId.get(l.a);
          const b = byId.get(l.b);
          if (!a || !b) return null;
          const isPath = pathEdgeSet.has(`${l.a}|${l.b}`);
          const isSelected = selectedLinkId === l.id;
          const active = l.up && a.on && b.on;

          const strokeColor = !l.up
            ? 'hsl(var(--destructive))'
            : isPath
              ? pingResult?.ok
                ? 'hsl(var(--success))'
                : 'hsl(var(--destructive))'
              : l.medium === 'fibre'
                ? 'hsl(var(--gold))'
                : l.medium === 'wifi'
                  ? 'hsl(var(--chart-4))'
                  : 'hsl(var(--primary))';

          const dash = !l.up ? '6 5' : l.medium === 'wifi' ? '3 5' : undefined;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          // Link light positions near endpoints
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          const ux = dx / len;
          const uy = dy / len;
          const lightA = { x: a.x + ux * 30, y: a.y + uy * 30 };
          const lightB = { x: b.x - ux * 30, y: b.y - uy * 30 };

          return (
            <g
              key={l.id}
              onClick={() => onSelectLink(l.id)}
              className="cursor-pointer"
            >
              {/* Wide hit target for touch */}
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={16} />
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                style={{ stroke: strokeColor }}
                strokeWidth={isSelected ? 4.5 : isPath ? 3.8 : l.medium === 'fibre' ? 3 : 2.3}
                strokeDasharray={dash}
                strokeOpacity={l.up ? 0.9 : 0.75}
              />
              {/* Endpoint link status lights */}
              {len > 70 && (
                <>
                  <circle
                    cx={lightA.x}
                    cy={lightA.y}
                    r={3.5}
                    style={{ fill: active ? 'hsl(var(--success))' : 'hsl(var(--destructive))', stroke: 'hsl(var(--card))' }}
                    strokeWidth={1}
                  />
                  <circle
                    cx={lightB.x}
                    cy={lightB.y}
                    r={3.5}
                    style={{ fill: active ? 'hsl(var(--success))' : 'hsl(var(--destructive))', stroke: 'hsl(var(--card))' }}
                    strokeWidth={1}
                  />
                </>
              )}
              {/* Cut indicator X so colour is not the only signal */}
              {!l.up && (
                <g transform={`translate(${mx}, ${my})`}>
                  <circle r={9} style={{ fill: 'hsl(var(--card))', stroke: 'hsl(var(--destructive))' }} strokeWidth={1.6} />
                  <path d="M -4 -4 L 4 4 M 4 -4 L -4 4" style={{ stroke: 'hsl(var(--destructive))' }} strokeWidth={1.8} />
                </g>
              )}
            </g>
          );
        })}

        {/* Devices */}
        {net.devices.map((d) => {
          const isSelected = selectedDeviceId === d.id;
          const isConnectSource = connectFromId === d.id;
          const onPath = pingResult?.path.includes(d.id);
          const subtitle = d.ip
            ? d.ip
            : d.interfaces && d.interfaces.length > 0
              ? `${d.interfaces.length} واجهة`
              : DEVICE_LABELS[d.kind].en;

          return (
            <g
              key={d.id}
              transform={`translate(${d.x}, ${d.y})`}
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectDevice(d.id);
                if (interactiveMode === 'select') {
                  dragRef.current = { id: d.id, pointerId: e.pointerId };
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectDevice(d.id);
              }}
            >
              {(isSelected || isConnectSource) && (
                <circle
                  r={29}
                  fill="none"
                  style={{ stroke: isConnectSource ? 'hsl(var(--gold))' : 'hsl(var(--primary))' }}
                  strokeWidth={2.4}
                  strokeDasharray={isConnectSource ? '4 3' : undefined}
                />
              )}
              <circle
                r={24}
                style={{
                  fill: d.on ? 'hsl(var(--card))' : 'hsl(var(--muted))',
                  stroke: !d.on
                    ? 'hsl(var(--destructive))'
                    : onPath
                      ? pingResult?.ok
                        ? 'hsl(var(--success))'
                        : 'hsl(var(--destructive))'
                      : 'hsl(var(--border))',
                }}
                strokeWidth={onPath || !d.on ? 2.4 : 1.8}
                opacity={d.on ? 1 : 0.72}
              />
              <g opacity={d.on ? 1 : 0.45}>
                <DeviceGlyph kind={d.kind} />
              </g>
              {/* Power LED */}
              <circle
                cx={17}
                cy={-16}
                r={4.2}
                style={{ fill: d.on ? 'hsl(var(--success))' : 'hsl(var(--destructive))', stroke: 'hsl(var(--card))' }}
                strokeWidth={1.3}
              />
              {/* Unencrypted Wi-Fi warning dot */}
              {d.kind === 'ap' && d.wifiEncrypted === false && (
                <g transform="translate(-17, -16)">
                  <circle r={6} style={{ fill: 'hsl(var(--warning))' }} />
                  <text y={3} textAnchor="middle" fontSize={9} fontWeight={900} style={{ fill: 'hsl(var(--card))' }}>!</text>
                </g>
              )}
              {/* Label */}
              <text
                y={37}
                textAnchor="middle"
                fontSize={11}
                fontWeight={800}
                style={{ fill: 'hsl(var(--foreground))' }}
              >
                {d.name}
              </text>
              <text
                y={49}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={600}
                style={{ fill: 'hsl(var(--muted-foreground))' }}
              >
                {subtitle}
              </text>
            </g>
          );
        })}

        {/* Animated packet */}
        {packetPos && (
          <g transform={`translate(${packetPos.x}, ${packetPos.y})`} pointerEvents="none">
            <circle
              r={10}
              style={{
                fill: packetPos.ok ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
                stroke: 'hsl(var(--card))',
              }}
              strokeWidth={2.5}
            />
            <text y={3} textAnchor="middle" fontSize={8} fontWeight={900} style={{ fill: 'hsl(var(--card))' }}>
              IP
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
