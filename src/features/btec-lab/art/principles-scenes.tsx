import React from 'react';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import {
  balance,
  balanceItemsFromState,
  type PrincipleId,
  type PrinciplesSceneState,
} from './principles';

interface SceneProps {
  active: PrincipleId;
  state: PrinciplesSceneState;
  onChange: <K extends PrincipleId>(id: K, patch: Partial<PrinciplesSceneState[K]>) => void;
}

const W = 520;
const H = 320;

export const PrinciplesSceneStage: React.FC<{ active: PrincipleId; state: PrinciplesSceneState }> = ({ active, state }) => {
  switch (active) {
    case 'elements': {
      const s = state.elements;
      const pts = Array.from({ length: s.points }, (_, i) => {
        const ang = (i * Math.PI * 2) / Math.max(1, s.points) - Math.PI / 2;
        const r = 92 + (i % 2 === 0 ? 12 : -10);
        return { x: W / 2 + Math.cos(ang) * r, y: H / 2 + Math.sin(ang) * r };
      });
      const pointsStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد النقطة والخط والشكل: ${s.points} نقاط`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <g className="stroke-border" strokeWidth={1} opacity={0.5}>
            {[1, 2, 3, 4].map((i) => (
              <line key={`v${i}`} x1={(W / 5) * i} y1={16} x2={(W / 5) * i} y2={H - 16} />
            ))}
            {[1, 2, 3].map((i) => (
              <line key={`h${i}`} x1={16} y1={(H / 4) * i} x2={W - 16} y2={(H / 4) * i} />
            ))}
          </g>
          {s.connect === 'open' && pts.length > 1 && (
            <polyline
              points={pointsStr}
              fill="none"
              strokeWidth={s.lineWeight}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ stroke: 'hsl(var(--primary))' }}
            />
          )}
          {s.connect === 'closed' && pts.length > 2 && (
            <polygon
              points={pointsStr}
              style={{
                fill: s.fill ? 'hsl(var(--primary) / 0.24)' : 'none',
                stroke: 'hsl(var(--primary))',
              }}
              strokeWidth={s.lineWeight}
              strokeLinejoin="round"
            />
          )}
          {pts.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={6} style={{ fill: 'hsl(var(--gold))', stroke: 'hsl(var(--card))' }} strokeWidth={2} />
            </g>
          ))}
        </svg>
      );
    }

    case 'space': {
      const s = state.space;
      const pad = (s.margin / 100) * W * 0.6;
      const innerW = Math.max(80, W - pad * 2);
      const innerH = Math.max(80, H - pad * 2);
      const scale = Math.sqrt(s.coverage / 100);
      const bw = innerW * 0.42 * scale;
      const bh = innerH * 0.56 * scale;
      const blocks =
        s.clusters === 'grouped'
          ? [
              { x: pad + innerW * 0.12, y: pad + (innerH - bh) / 2, w: bw, h: bh, tone: '--primary' },
              { x: pad + innerW * 0.12 + bw + 10, y: pad + (innerH - bh) / 2, w: bw * 0.72, h: bh * 0.62, tone: '--chart-2' },
              { x: pad + innerW * 0.12 + bw + 10, y: pad + (innerH - bh) / 2 + bh * 0.68, w: bw * 0.72, h: bh * 0.32, tone: '--gold' },
            ]
          : [
              { x: pad + 6, y: pad + 6, w: bw * 0.9, h: bh * 0.65, tone: '--primary' },
              { x: W - pad - bw * 0.85 - 6, y: pad + 10, w: bw * 0.85, h: bh * 0.55, tone: '--chart-2' },
              { x: pad + innerW * 0.35, y: H - pad - bh * 0.52 - 6, w: bw * 0.8, h: bh * 0.52, tone: '--gold' },
            ];
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد الكتلة والفراغ: نسبة الكتلة ${s.coverage}%`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <rect
            x={pad}
            y={pad}
            width={innerW}
            height={innerH}
            rx={12}
            fill="none"
            className="stroke-border"
            strokeDasharray="6 5"
            strokeWidth={1.5}
          />
          {blocks.map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={10} style={{ fill: `hsl(var(${b.tone}))` }} opacity={0.9} />
          ))}
          <text x={W - 14} y={24} textAnchor="end" className="fill-muted-foreground text-[11px] font-bold">
            الفراغ السلبي: {100 - s.coverage}%
          </text>
        </svg>
      );
    }

    case 'balance': {
      const s = state.balance;
      const items = balanceItemsFromState(s);
      const res = balance(items);
      const cx = res.x * W;
      const tiltDeg = Math.max(-14, Math.min(14, (res.x - 0.5) * 48));
      const darkFill = s.rightDark === 'dark' ? 'hsl(var(--foreground))' : s.rightDark === 'medium' ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.35)';
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد التوازن: إزاحة مركز الثقل ${res.offset.toFixed(2)}`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          {/* Center axis */}
          <line x1={W / 2} y1={22} x2={W / 2} y2={H - 58} className="stroke-border" strokeDasharray="5 5" strokeWidth={1.5} />
          {s.mode === 'radial' ? (
            <g>
              <circle cx={W / 2} cy={H / 2 - 14} r={26} style={{ fill: 'hsl(var(--gold))' }} />
              {items.slice(1).map((it, i) => (
                <g key={i}>
                  <line x1={W / 2} y1={H / 2 - 14} x2={it.x * W} y2={it.y * (H - 40) + 6} className="stroke-border" strokeWidth={1.5} />
                  <circle cx={it.x * W} cy={it.y * (H - 40) + 6} r={10 + s.rightSize * 5} style={{ fill: darkFill }} />
                </g>
              ))}
            </g>
          ) : (
            <g transform={`rotate(${tiltDeg}, ${W / 2}, ${H - 80})`}>
              <line x1={52} y1={H - 80} x2={W - 52} y2={H - 80} className="stroke-foreground" strokeWidth={4} strokeLinecap="round" />
              {items.map((it, i) => {
                const r = Math.sqrt(it.area) * 16;
                const fill = i === 0 && s.mode === 'asymmetric' ? 'hsl(var(--primary))' : darkFill;
                return (
                  <circle
                    key={i}
                    cx={it.x * W}
                    cy={H - 80 - r - 3}
                    r={r}
                    style={{ fill, stroke: 'hsl(var(--card))' }}
                    strokeWidth={2}
                  />
                );
              })}
            </g>
          )}
          {/* Fulcrum */}
          <polygon points={`${W / 2},${H - 78} ${W / 2 - 18},${H - 44} ${W / 2 + 18},${H - 44}`} style={{ fill: 'hsl(var(--gold))' }} />
          {/* Center of mass marker */}
          <line x1={cx} y1={H - 36} x2={cx} y2={H - 18} strokeWidth={3} style={{ stroke: res.offset < 0.05 ? 'hsl(var(--success))' : 'hsl(var(--destructive))' }} />
          <circle cx={cx} cy={H - 27} r={5} style={{ fill: res.offset < 0.05 ? 'hsl(var(--success))' : 'hsl(var(--destructive))' }} />
          <text x={W / 2} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
            مركز الثقل (الإزاحة: {res.offset.toFixed(2)})
          </text>
        </svg>
      );
    }

    case 'contrast': {
      const s = state.contrast;
      const bgAlpha = 0.08 + (s.valueDiff / 100) * 0.85;
      const smallR = 22;
      const bigR = Math.min(84, smallR * s.sizeRatio * 0.72);
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد التباين: فرق الإضاءة ${s.valueDiff}% ونسبة الحجم ${s.sizeRatio}`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <rect x={28} y={24} width={W - 56} height={H - 48} rx={20} style={{ fill: `hsl(var(--foreground) / ${bgAlpha.toFixed(2)})` }} />
          {/* Secondary shapes */}
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={110 + i * 62}
              cy={H / 2 + (i % 2 === 0 ? -36 : 38)}
              r={smallR}
              style={{ fill: 'hsl(var(--muted-foreground) / 0.5)' }}
            />
          ))}
          {/* Main contrasting element */}
          {s.shapeDiff === 'different' ? (
            <polygon
              points={`${365},${H / 2 - bigR} ${365 + bigR},${H / 2 + bigR * 0.85} ${365 - bigR},${H / 2 + bigR * 0.85}`}
              style={{ fill: s.valueDiff >= 50 ? 'hsl(var(--card))' : 'hsl(var(--primary))', stroke: 'hsl(var(--gold))' }}
              strokeWidth={3}
            />
          ) : (
            <circle
              cx={365}
              cy={H / 2}
              r={bigR}
              style={{ fill: s.valueDiff >= 50 ? 'hsl(var(--card))' : 'hsl(var(--primary))', stroke: 'hsl(var(--gold))' }}
              strokeWidth={3}
            />
          )}
        </svg>
      );
    }

    case 'emphasis': {
      const s = state.emphasis;
      const focalX = W * 0.38;
      const focalY = H * 0.5;
      const push = (s.isolation / 100) * 58;
      const others = [
        [0.16, 0.24], [0.36, 0.2], [0.58, 0.22], [0.78, 0.24],
        [0.16, 0.5], [0.64, 0.5], [0.82, 0.5],
        [0.18, 0.78], [0.4, 0.8], [0.62, 0.78], [0.82, 0.78],
      ].map(([rx, ry]) => {
        const x = rx * W;
        const y = ry * H;
        const dx = x - focalX;
        const dy = y - focalY;
        const len = Math.hypot(dx, dy) || 1;
        return { x: Math.max(24, Math.min(W - 24, x + (dx / len) * push)), y: Math.max(24, Math.min(H - 24, y + (dy / len) * push)) };
      });
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد التركيز: عزل ${s.isolation}% وتكبير ${s.scale}`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          {s.linesPoint && others.map((o, i) => (
            <line key={`l${i}`} x1={o.x} y1={o.y} x2={focalX} y2={focalY} className="stroke-border" strokeDasharray="4 4" strokeWidth={1.5} />
          ))}
          {others.map((o, i) => (
            <circle key={i} cx={o.x} cy={o.y} r={16} style={{ fill: 'hsl(var(--muted-foreground) / 0.35)' }} />
          ))}
          <circle
            cx={focalX}
            cy={focalY}
            r={18 * s.scale}
            style={{ fill: s.accentColor ? 'hsl(var(--chart-5))' : 'hsl(var(--muted-foreground) / 0.55)', stroke: 'hsl(var(--card))' }}
            strokeWidth={3}
          />
        </svg>
      );
    }

    case 'proportion': {
      const s = state.proportion;
      const pad = 28;
      const fw = W - pad * 2;
      const fh = H - pad * 2;
      const splitX = pad + fw * s.ratio;
      const mainW = fw * s.ratio;
      const subW = fw * (1 - s.ratio);
      const subH = fh * (s.subScale / 100);
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد التناسب: نسبة التقسيم ${s.ratio.toFixed(2)}`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <rect x={pad} y={pad} width={fw} height={fh} rx={12} className="fill-card stroke-border" strokeWidth={2} />
          <rect x={pad + 8} y={pad + 8} width={Math.max(12, mainW - 14)} height={fh - 16} rx={10} style={{ fill: 'hsl(var(--primary) / 0.25)', stroke: 'hsl(var(--primary))' }} strokeWidth={2} />
          <rect x={splitX + 6} y={pad + 8} width={Math.max(12, subW - 14)} height={Math.max(20, subH - 16)} rx={10} style={{ fill: 'hsl(var(--gold) / 0.35)', stroke: 'hsl(var(--gold))' }} strokeWidth={2} />
          {s.showGrid && (
            <>
              <line x1={pad + fw * 0.618} y1={pad - 6} x2={pad + fw * 0.618} y2={pad + fh + 6} style={{ stroke: 'hsl(var(--chart-2))' }} strokeDasharray="5 4" strokeWidth={2} />
              <text x={pad + fw * 0.618} y={pad - 10} textAnchor="middle" className="text-[11px] font-bold" style={{ fill: 'hsl(var(--chart-2))', direction: 'ltr' }}>
                0.618 (φ)
              </text>
            </>
          )}
          <text x={pad + mainW / 2} y={H / 2 + 4} textAnchor="middle" className="fill-foreground text-sm font-black" style={{ direction: 'ltr' }}>
            {Math.round(s.ratio * 100)}%
          </text>
          <text x={splitX + subW / 2} y={pad + 8 + Math.max(20, subH - 16) / 2 + 4} textAnchor="middle" className="fill-foreground text-xs font-black" style={{ direction: 'ltr' }}>
            {Math.round((1 - s.ratio) * 100)}%
          </text>
        </svg>
      );
    }

    case 'rhythm': {
      const s = state.rhythm;
      const totalGap = s.spacing * (s.count - 1);
      const unitW = Math.max(16, Math.min(48, (W - 72 - totalGap) / s.count));
      const totalW = unitW * s.count + totalGap;
      const startX = (W - totalW) / 2;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد الإيقاع والتكرار: ${s.count} وحدات بنمط ${s.pattern}`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <line x1={28} y1={H - 44} x2={W - 28} y2={H - 44} className="stroke-border" strokeWidth={2} />
          {Array.from({ length: s.count }, (_, i) => {
            const x = startX + i * (unitW + s.spacing);
            const h =
              s.pattern === 'regular'
                ? 130
                : s.pattern === 'alternating'
                  ? i % 2 === 0 ? 175 : 90
                  : 52 + (i / Math.max(1, s.count - 1)) * 165;
            const fill =
              s.pattern === 'alternating' && i % 2 === 1
                ? 'hsl(var(--gold))'
                : s.pattern === 'progressive'
                  ? `hsl(var(--primary) / ${(0.35 + (i / Math.max(1, s.count - 1)) * 0.65).toFixed(2)})`
                  : 'hsl(var(--primary))';
            return <rect key={i} x={x} y={H - 44 - h} width={unitW} height={h} rx={unitW / 4} style={{ fill }} />;
          })}
        </svg>
      );
    }

    case 'movement': {
      const s = state.movement;
      const n = 7;
      const pts = Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1);
        const x = 60 + t * (W - 120);
        const arc = Math.sin(t * Math.PI) * (s.curve / 100) * 105;
        const y = H * 0.68 - t * 90 - arc + 35;
        return { x, y, t };
      });
      const pathD = `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد الحركة: انحناء ${s.curve}% وميل ${s.tilt} درجة`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <path d={pathD} fill="none" strokeDasharray="6 6" strokeWidth={2} style={{ stroke: 'hsl(var(--gold))' }} />
          {pts.map((p, i) => {
            const sz = s.gradual ? 12 + p.t * 24 : 22;
            const op = s.gradual ? 0.3 + p.t * 0.7 : 0.85;
            return (
              <g key={i} transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) rotate(${s.tilt})`}>
                <polygon points={`${sz},0 ${-sz * 0.7},${-sz * 0.6} ${-sz * 0.4},0 ${-sz * 0.7},${sz * 0.6}`} style={{ fill: 'hsl(var(--primary))' }} opacity={op} />
              </g>
            );
          })}
        </svg>
      );
    }

    case 'unity': {
      const s = state.unity;
      const colors = s.sharedColor
        ? ['--primary', '--primary', '--primary', '--primary', '--primary', '--primary']
        : ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--destructive'];
      const v = s.variety / 100;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد الوحدة والتنوع: التنوع ${s.variety}%`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const cx = 120 + col * 140;
            const cy = 96 + row * 124;
            const size = 34 + ((i * 19) % 30 - 14) * v;
            const rot = ((i * 27) % 60 - 30) * v;
            const op = s.sharedColor ? 0.45 + (i % 3) * 0.25 : 0.88;
            const kind = s.sharedShape ? 0 : i % 3;
            return (
              <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot.toFixed(1)})`}>
                {kind === 0 && (
                  <rect x={-size} y={-size * 0.75} width={size * 2} height={size * 1.5} rx={12} style={{ fill: `hsl(var(${colors[i]}))` }} opacity={op} />
                )}
                {kind === 1 && (
                  <circle cx={0} cy={0} r={size * 0.85} style={{ fill: `hsl(var(${colors[i]}))` }} opacity={op} />
                )}
                {kind === 2 && (
                  <polygon points={`0,${-size} ${size},${size * 0.8} ${-size},${size * 0.8}`} style={{ fill: `hsl(var(${colors[i]}))` }} opacity={op} />
                )}
              </g>
            );
          })}
        </svg>
      );
    }

    case 'hierarchy': {
      const s = state.hierarchy;
      const titleH = Math.round(16 * s.titleScale);
      const subOp = s.subtitleWeight === 'bold' ? 0.9 : s.subtitleWeight === 'medium' ? 0.72 : 0.45;
      const y1 = 44;
      const y2 = y1 + titleH + s.gap;
      const y3 = y2 + 24 + s.gap;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد التدرج البصري: حجم العنوان ${s.titleScale.toFixed(1)}`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          <rect x={36} y={24} width={W - 72} height={H - 48} rx={18} className="fill-card stroke-border" strokeWidth={1.5} />
          <text x={W - 60} y={y1 + titleH * 0.75} textAnchor="end" className="fill-foreground font-black" style={{ fontSize: `${titleH}px` }}>
            معرض التصميم السنوي
          </text>
          <text
            x={W - 60}
            y={y2 + 18}
            textAnchor="end"
            style={{ fill: `hsl(var(--primary) / ${subOp})`, fontSize: '18px', fontWeight: s.subtitleWeight === 'bold' ? 800 : s.subtitleWeight === 'medium' ? 600 : 400 }}
          >
            أعمال طلبة مسار الفن والتصميم — القاعة الكبرى
          </text>
          <g style={{ opacity: s.bodyOpacity / 100 }}>
            <text x={W - 60} y={y3 + 14} textAnchor="end" className="fill-muted-foreground" style={{ fontSize: '13px' }}>
              يفتح المعرض أبوابه يوم الخميس من الساعة العاشرة صباحا حتى الثالثة عصرا.
            </text>
            <text x={W - 60} y={y3 + 36} textAnchor="end" className="fill-muted-foreground" style={{ fontSize: '13px' }}>
              يتضمن العرض ملصقات مطبوعة ودراسات لونية ونماذج أولية من مشاريع الطلبة.
            </text>
          </g>
        </svg>
      );
    }

    case 'gestalt': {
      const s = state.gestalt;
      const k = s.strength / 100;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مشهد الجشطالت: ${s.law} بشدة ${s.strength}%`}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          {s.law === 'proximity' && (
            <g>
              {[0, 1, 2, 3, 4, 5].map((col) =>
                [0, 1, 2].map((row) => {
                  const groupShift = col >= 3 ? k * 70 : -k * 30;
                  const x = 105 + col * 58 + groupShift;
                  const y = 92 + row * 64;
                  return <circle key={`${col}-${row}`} cx={x} cy={y} r={14} style={{ fill: 'hsl(var(--primary))' }} />;
                }),
              )}
            </g>
          )}
          {s.law === 'similarity' && (
            <g>
              {[0, 1, 2, 3, 4, 5].map((col) =>
                [0, 1, 2].map((row) => {
                  const x = 92 + col * 67;
                  const y = 92 + row * 68;
                  const isAlt = col % 2 === 1;
                  const fill = isAlt && k > 0.3 ? 'hsl(var(--gold))' : 'hsl(var(--primary))';
                  const rx = isAlt ? 14 * (1 - k) : 14;
                  return <rect key={`${col}-${row}`} x={x - 14} y={y - 14} width={28} height={28} rx={rx} style={{ fill }} />;
                }),
              )}
            </g>
          )}
          {s.law === 'closure' && (
            <g>
              {/* Kanizsa triangle */}
              {[
                { cx: W / 2, cy: 76 },
                { cx: W / 2 - 96, cy: 236 },
                { cx: W / 2 + 96, cy: 236 },
              ].map((c, i) => (
                <circle key={i} cx={c.cx} cy={c.cy} r={34} style={{ fill: 'hsl(var(--primary))' }} />
              ))}
              <polygon
                points={`${W / 2},${76 + (1 - k) * 40} ${W / 2 - 96 * (0.4 + 0.6 * k)},${236 - (1 - k) * 30} ${W / 2 + 96 * (0.4 + 0.6 * k)},${236 - (1 - k) * 30}`}
                className="fill-background"
              />
            </g>
          )}
          {s.law === 'continuity' && (
            <g>
              {Array.from({ length: 11 }, (_, i) => {
                const t = i / 10;
                const x1 = 60 + t * (W - 120);
                const y1 = H / 2 + Math.sin(t * Math.PI * 1.6) * (75 * k + 12);
                const y2 = H / 2 - Math.sin(t * Math.PI * 1.6) * (75 * k + 12);
                return (
                  <g key={i}>
                    <circle cx={x1} cy={y1} r={9} style={{ fill: 'hsl(var(--primary))' }} />
                    <circle cx={x1} cy={y2} r={9} style={{ fill: 'hsl(var(--gold))' }} />
                  </g>
                );
              })}
            </g>
          )}
          {s.law === 'figure-ground' && (
            <g>
              <rect x={110} y={40} width={300} height={240} rx={16} style={{ fill: 'hsl(var(--foreground))' }} opacity={0.35 + k * 0.6} />
              {/* Vase / profiles illusion */}
              <path
                d={`M ${260 - 46 * (0.4 + 0.6 * k)} 40 C ${260 - 20} 105, ${260 - 84 * (0.4 + 0.6 * k)} 150, ${260 - 28} 195 C ${260 - 52} 225, ${260 - 60} 255, ${260 - 65} 280 L ${260 + 65} 280 C ${260 + 60} 255, ${260 + 52} 225, ${260 + 28} 195 C ${260 + 84 * (0.4 + 0.6 * k)} 150, ${260 + 20} 105, ${260 + 46 * (0.4 + 0.6 * k)} 40 Z`}
                className="fill-background"
              />
            </g>
          )}
        </svg>
      );
    }
  }
};

export const PrinciplesSceneControls: React.FC<SceneProps> = ({ active, state, onChange }) => {
  switch (active) {
    case 'elements': {
      const s = state.elements;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="عدد النقاط" value={s.points} min={2} max={10} step={1} onChange={(points) => onChange('elements', { points })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">الربط بالخطوط</div>
              <LabChoice
                label="نوع الربط بالخطوط"
                value={s.connect}
                onChange={(connect) => onChange('elements', { connect })}
                options={[
                  { id: 'none', label: 'نقاط فقط' },
                  { id: 'open', label: 'خط مفتوح' },
                  { id: 'closed', label: 'شكل مغلق' },
                ]}
              />
            </div>
            <LabSlider label="سمك الخط" value={s.lineWeight} min={1} max={8} step={1} unit="px" onChange={(lineWeight) => onChange('elements', { lineWeight })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">تعبئة الشكل</div>
              <LabChoice
                label="تعبئة الشكل"
                value={s.fill ? 'on' : 'off'}
                onChange={(v) => onChange('elements', { fill: v === 'on' })}
                options={[
                  { id: 'off', label: 'مفرغ' },
                  { id: 'on', label: 'مملوء' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'space': {
      const s = state.space;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="نسبة الكتلة المشغولة" value={s.coverage} min={15} max={85} step={1} unit="%" onChange={(coverage) => onChange('space', { coverage })} />
            <LabSlider label="الهامش المحيط" value={s.margin} min={0} max={24} step={1} unit="%" onChange={(margin) => onChange('space', { margin })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">تنظيم الكتل</div>
              <LabChoice
                label="تنظيم الكتل"
                value={s.clusters}
                onChange={(clusters) => onChange('space', { clusters })}
                options={[
                  { id: 'scattered', label: 'مبعثرة' },
                  { id: 'grouped', label: 'مجمّعة' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'balance': {
      const s = state.balance;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">نوع التوازن</div>
              <LabChoice
                label="نوع التوازن"
                value={s.mode}
                onChange={(mode) => onChange('balance', { mode })}
                options={[
                  { id: 'symmetric', label: 'متماثل' },
                  { id: 'asymmetric', label: 'غير متماثل' },
                  { id: 'radial', label: 'إشعاعي' },
                ]}
              />
            </div>
            <LabSlider label="بعد الكتلة عن المركز" value={s.rightPos} min={56} max={88} step={1} unit="%" onChange={(rightPos) => onChange('balance', { rightPos })} />
            <LabSlider label="حجم الكتلة" value={s.rightSize} min={1} max={3.2} step={0.1} onChange={(rightSize) => onChange('balance', { rightSize })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">الثقل اللوني</div>
              <LabChoice
                label="الثقل اللوني"
                value={s.rightDark}
                onChange={(rightDark) => onChange('balance', { rightDark })}
                options={[
                  { id: 'light', label: 'فاتح' },
                  { id: 'medium', label: 'متوسط' },
                  { id: 'dark', label: 'داكن' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'contrast': {
      const s = state.contrast;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="فرق الإضاءة" value={s.valueDiff} min={5} max={100} step={1} unit="%" onChange={(valueDiff) => onChange('contrast', { valueDiff })} />
            <LabSlider label="نسبة الحجم" value={s.sizeRatio} min={1} max={4.5} step={0.1} unit="×" onChange={(sizeRatio) => onChange('contrast', { sizeRatio })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">شكل العنصر الرئيسي</div>
              <LabChoice
                label="شكل العنصر الرئيسي"
                value={s.shapeDiff}
                onChange={(shapeDiff) => onChange('contrast', { shapeDiff })}
                options={[
                  { id: 'same', label: 'مطابق للبقية' },
                  { id: 'different', label: 'شكل مغاير' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'emphasis': {
      const s = state.emphasis;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="عزل النقطة البؤرية" value={s.isolation} min={0} max={100} step={5} unit="%" onChange={(isolation) => onChange('emphasis', { isolation })} />
            <LabSlider label="تكبير النقطة البؤرية" value={s.scale} min={1} max={2.5} step={0.1} unit="×" onChange={(scale) => onChange('emphasis', { scale })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">لون مميز</div>
              <LabChoice
                label="لون مميز للنقطة البؤرية"
                value={s.accentColor ? 'on' : 'off'}
                onChange={(v) => onChange('emphasis', { accentColor: v === 'on' })}
                options={[
                  { id: 'off', label: 'لون موحد' },
                  { id: 'on', label: 'لون مميز' },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">خطوط توجيه</div>
              <LabChoice
                label="خطوط توجيه نحو البؤرة"
                value={s.linesPoint ? 'on' : 'off'}
                onChange={(v) => onChange('emphasis', { linesPoint: v === 'on' })}
                options={[
                  { id: 'off', label: 'دون خطوط' },
                  { id: 'on', label: 'إظهار الخطوط' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'proportion': {
      const s = state.proportion;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="نسبة التقسيم" value={s.ratio} min={0.25} max={0.78} step={0.01} onChange={(ratio) => onChange('proportion', { ratio })} />
            <LabSlider label="ارتفاع العنصر الثانوي" value={s.subScale} min={25} max={100} step={5} unit="%" onChange={(subScale) => onChange('proportion', { subScale })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">دليل النسبة الذهبية</div>
              <LabChoice
                label="إظهار دليل النسبة الذهبية"
                value={s.showGrid ? 'on' : 'off'}
                onChange={(v) => onChange('proportion', { showGrid: v === 'on' })}
                options={[
                  { id: 'on', label: 'ظاهر' },
                  { id: 'off', label: 'مخفي' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'rhythm': {
      const s = state.rhythm;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">نمط الإيقاع</div>
              <LabChoice
                label="نمط الإيقاع"
                value={s.pattern}
                onChange={(pattern) => onChange('rhythm', { pattern })}
                options={[
                  { id: 'regular', label: 'منتظم' },
                  { id: 'alternating', label: 'متناوب' },
                  { id: 'progressive', label: 'متدرج' },
                ]}
              />
            </div>
            <LabSlider label="عدد الوحدات" value={s.count} min={3} max={10} step={1} onChange={(count) => onChange('rhythm', { count })} />
            <LabSlider label="المسافة البينية" value={s.spacing} min={4} max={28} step={1} unit="px" onChange={(spacing) => onChange('rhythm', { spacing })} />
          </div>
        </LabPanel>
      );
    }

    case 'movement': {
      const s = state.movement;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="انحناء المسار" value={s.curve} min={0} max={100} step={5} unit="%" onChange={(curve) => onChange('movement', { curve })} />
            <LabSlider label="زاوية الميل" value={s.tilt} min={-45} max={45} step={1} unit="°" onChange={(tilt) => onChange('movement', { tilt })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">تدرج الحجم والشفافية</div>
              <LabChoice
                label="تدرج الحجم والشفافية"
                value={s.gradual ? 'on' : 'off'}
                onChange={(v) => onChange('movement', { gradual: v === 'on' })}
                options={[
                  { id: 'off', label: 'ثابت' },
                  { id: 'on', label: 'متدرج' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'unity': {
      const s = state.unity;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">توحيد الألوان</div>
              <LabChoice
                label="توحيد الألوان"
                value={s.sharedColor ? 'on' : 'off'}
                onChange={(v) => onChange('unity', { sharedColor: v === 'on' })}
                options={[
                  { id: 'off', label: 'ألوان متفرقة' },
                  { id: 'on', label: 'لوحة موحدة' },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">عائلة الأشكال</div>
              <LabChoice
                label="عائلة الأشكال"
                value={s.sharedShape ? 'on' : 'off'}
                onChange={(v) => onChange('unity', { sharedShape: v === 'on' })}
                options={[
                  { id: 'off', label: 'أشكال متنوعة' },
                  { id: 'on', label: 'عائلة واحدة' },
                ]}
              />
            </div>
            <LabSlider label="درجة التنوع" value={s.variety} min={0} max={100} step={5} unit="%" onChange={(variety) => onChange('unity', { variety })} />
          </div>
        </LabPanel>
      );
    }

    case 'hierarchy': {
      const s = state.hierarchy;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <LabSlider label="حجم العنوان" value={s.titleScale} min={1} max={3} step={0.1} unit="×" onChange={(titleScale) => onChange('hierarchy', { titleScale })} />
            <LabSlider label="الفصل بين المستويات" value={s.gap} min={4} max={28} step={1} unit="px" onChange={(gap) => onChange('hierarchy', { gap })} />
            <LabSlider label="وضوح النص الثانوي" value={s.bodyOpacity} min={45} max={100} step={5} unit="%" onChange={(bodyOpacity) => onChange('hierarchy', { bodyOpacity })} />
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">وزن العنوان الفرعي</div>
              <LabChoice
                label="وزن العنوان الفرعي"
                value={s.subtitleWeight}
                onChange={(subtitleWeight) => onChange('hierarchy', { subtitleWeight })}
                options={[
                  { id: 'light', label: 'خفيف' },
                  { id: 'medium', label: 'متوسط' },
                  { id: 'bold', label: 'عريض' },
                ]}
              />
            </div>
          </div>
        </LabPanel>
      );
    }

    case 'gestalt': {
      const s = state.gestalt;
      return (
        <LabPanel title="أدوات التحكم">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">قانون الجشطالت (Gestalt)</div>
              <LabChoice
                label="اختر قانون الجشطالت"
                value={s.law}
                onChange={(law) => onChange('gestalt', { law })}
                options={[
                  { id: 'proximity', label: 'التقارب' },
                  { id: 'similarity', label: 'التشابه' },
                  { id: 'closure', label: 'الإغلاق' },
                  { id: 'continuity', label: 'الاستمرارية' },
                  { id: 'figure-ground', label: 'الشكل والأرضية' },
                ]}
              />
            </div>
            <LabSlider label="شدة التطبيق" value={s.strength} min={0} max={100} step={5} unit="%" onChange={(strength) => onChange('gestalt', { strength })} />
          </div>
        </LabPanel>
      );
    }
  }
};
