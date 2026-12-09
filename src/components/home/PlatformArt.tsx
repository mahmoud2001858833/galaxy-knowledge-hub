import React from 'react';
import type { ConnectedPlatform } from '@/config/platformSections';

/**
 * Small illustrations for the sister-platform cards, drawn in the logo's language:
 * flat shapes, mosaic diamonds, the green / blue / gold palette. Inline SVG, ~1 KB each, no requests.
 */

const C = {
  green: 'hsl(var(--brand-from))',
  blue: 'hsl(var(--brand-to))',
  gold: 'hsl(var(--gold))',
  terra: 'hsl(var(--chart-5))',
  ink: 'hsl(var(--foreground) / 0.75)',
  line: 'hsl(var(--border))',
  card: 'hsl(var(--card))',
};

const Tiles: React.FC<{ pts: [number, number, string][]; s?: number }> = ({ pts, s = 7 }) => (
  <g>
    {pts.map(([x, y, c], i) => (
      <rect key={i} x={x} y={y} width={s} height={s} rx={1} fill={c} transform={`rotate(45 ${x + s / 2} ${y + s / 2})`} opacity={0.85} />
    ))}
  </g>
);

/** مستقبل الطلاب: steps rising to a university, a graduation cap above. */
const FutureArt = () => (
  <>
    <line x1="20" y1="160" x2="300" y2="160" stroke={C.line} strokeWidth="2" />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={36 + i * 30} y={140 - i * 16} width="30" height={20 + i * 16} rx="3" fill={C.blue} opacity={0.35 + i * 0.15} />
    ))}
    <g transform="translate(176 62)">
      <polygon points="0,30 54,6 108,30" fill={C.blue} />
      <rect x="6" y="30" width="96" height="8" fill={C.blue} opacity="0.85" />
      {[14, 36, 58, 80].map((x) => (
        <rect key={x} x={x} y="40" width="10" height="48" rx="2" fill={C.blue} opacity="0.7" />
      ))}
      <rect x="0" y="88" width="108" height="10" rx="2" fill={C.blue} />
    </g>
    <g transform="translate(112 28)">
      <polygon points="0,14 28,2 56,14 28,26" fill={C.green} />
      <path d="M14 19 v10 q14 8 28 0 v-10" fill={C.green} opacity="0.8" />
      <line x1="50" y1="15" x2="50" y2="32" stroke={C.gold} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="50" cy="34" r="3.5" fill={C.gold} />
    </g>
    <path d="M60 118 Q 120 40 186 70" fill="none" stroke={C.gold} strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" />
    <Tiles pts={[[268, 34, C.gold], [286, 52, C.green], [252, 18, C.blue], [30, 46, C.gold], [46, 30, C.green]]} />
  </>
);

/** مُدام: a recycle loop around a sprouting leaf. */
const MudamArt = () => (
  <>
    <g transform="translate(160 95)" fill="none" strokeWidth="11" strokeLinecap="round">
      <path d="M -50 -22 A 56 56 0 0 1 30 -48" stroke={C.green} />
      <path d="M 54 -6 A 56 56 0 0 1 4 55" stroke={C.green} opacity="0.75" />
      <path d="M -28 48 A 56 56 0 0 1 -56 -4" stroke={C.green} opacity="0.55" />
    </g>
    <g transform="translate(160 95)" fill={C.green}>
      <polygon points="24,-62 44,-44 18,-36" />
      <polygon points="18,62 -6,62 10,42" opacity="0.75" />
      <polygon points="-66,-18 -52,8 -42,-16" opacity="0.55" />
    </g>
    <g transform="translate(160 98)">
      <path d="M0 26 V -4" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
      <path d="M0 2 C -26 -2 -28 -26 -24 -32 C -6 -30 4 -16 0 2 Z" fill={C.green} opacity="0.9" />
      <path d="M0 -6 C 22 -10 26 -30 22 -36 C 6 -34 -2 -22 0 -6 Z" fill={C.blue} opacity="0.8" />
    </g>
    <Tiles pts={[[46, 40, C.gold], [62, 58, C.blue], [262, 130, C.gold], [276, 112, C.green], [36, 140, C.green], [280, 40, C.blue]]} />
  </>
);

/** الحكاية الأردنية: a rock-cut facade under the sun, between dunes. */
const StoryArt = () => (
  <>
    <circle cx="250" cy="48" r="20" fill={C.gold} opacity="0.85" />
    <path d="M0 150 Q 70 118 140 146 T 320 140 V190 H0 Z" fill={C.gold} opacity="0.3" />
    <path d="M0 168 Q 90 140 180 164 T 320 160 V190 H0 Z" fill={C.terra} opacity="0.28" />
    <g transform="translate(108 30)">
      <rect x="0" y="0" width="104" height="132" rx="4" fill={C.terra} opacity="0.22" />
      <polygon points="14,46 52,26 90,46" fill={C.terra} opacity="0.75" />
      <rect x="40" y="6" width="24" height="22" rx="10" fill={C.terra} opacity="0.65" />
      {[16, 34, 62, 80].map((x) => (
        <rect key={x} x={x} y="56" width="8" height="64" rx="2" fill={C.terra} opacity="0.7" />
      ))}
      <path d="M44 120 V 80 a 8 8 0 0 1 16 0 V 120 Z" fill={C.ink} opacity="0.55" />
      <rect x="8" y="118" width="88" height="8" rx="2" fill={C.terra} opacity="0.8" />
    </g>
    <Tiles pts={[[40, 40, C.green], [58, 24, C.gold], [24, 60, C.blue], [276, 92, C.green]]} />
  </>
);

/** خطى التطوع: footsteps walking up to a heart with a sprout. */
const KhutaArt = () => {
  const steps: [number, number, number][] = [
    [48, 152, -20], [76, 136, -10], [104, 128, -26], [134, 110, -14], [160, 104, -30], [190, 86, -18],
  ];
  return (
    <>
      {steps.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} fill={C.terra} opacity={0.35 + i * 0.1}>
          <ellipse cx="0" cy="0" rx="6" ry="10" />
          <circle cx="-3" cy="-13" r="2" />
          <circle cx="2" cy="-14" r="2" />
        </g>
      ))}
      <g transform="translate(236 70)">
        <path d="M0 22 C -30 4 -30 -22 -12 -24 C -4 -25 0 -18 0 -14 C 0 -18 4 -25 12 -24 C 30 -22 30 4 0 22 Z" fill={C.terra} />
        <path d="M0 -14 V -34" stroke={C.green} strokeWidth="3" strokeLinecap="round" />
        <path d="M0 -30 C -12 -34 -14 -44 -12 -48 C -2 -46 2 -40 0 -30 Z" fill={C.green} />
        <path d="M0 -26 C 10 -30 14 -40 12 -44 C 2 -42 -2 -36 0 -26 Z" fill={C.green} opacity="0.75" />
      </g>
      <Tiles pts={[[272, 132, C.gold], [288, 114, C.blue], [36, 40, C.gold], [52, 56, C.green], [196, 30, C.blue]]} />
    </>
  );
};

const ART: Partial<Record<ConnectedPlatform['id'], React.FC>> = {
  future: FutureArt,
  mudam: MudamArt,
  story: StoryArt,
  khuta: KhutaArt,
};

export const PlatformArt: React.FC<{ id: ConnectedPlatform['id']; className?: string }> = ({ id, className }) => {
  const Art = ART[id];
  if (!Art) return null;
  return (
    <svg viewBox="0 0 320 190" className={className} aria-hidden preserveAspectRatio="xMidYMid meet">
      <Art />
    </svg>
  );
};
