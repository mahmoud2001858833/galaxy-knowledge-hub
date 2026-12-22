import React from 'react';
import { ArtLessonDiagramId } from './ArtLessonsData';

interface ArtLessonSvgProps {
  id: ArtLessonDiagramId;
  label: string;
}

/**
 * Clean educational SVG diagrams for DrawingTips lessons.
 * Uses only platform design tokens (works in both light and dark mode).
 */
export const ArtLessonSvg: React.FC<ArtLessonSvgProps> = ({ id, label }) => {
  const c1 = 'hsl(var(--chart-1))';
  const c2 = 'hsl(var(--chart-2))';
  const c3 = 'hsl(var(--chart-3))';
  const c4 = 'hsl(var(--chart-4))';
  const c5 = 'hsl(var(--chart-5))';
  const fg = 'hsl(var(--foreground))';
  const muted = 'hsl(var(--muted-foreground))';
  const border = 'hsl(var(--border))';
  const card = 'hsl(var(--card))';
  const bg = 'hsl(var(--background))';
  const primary = 'hsl(var(--primary))';
  const gold = 'hsl(var(--gold))';

  return (
    <svg
      viewBox="0 0 240 128"
      role="img"
      aria-label={label}
      className="h-32 w-full rounded-2xl border border-border bg-background"
    >
      {id === 'basic-forms' && (
        <g>
          {/* Cube */}
          <polygon points="32,54 66,40 94,54 60,68" fill={c1} fillOpacity={0.22} stroke={c1} strokeWidth={1.6} />
          <polygon points="32,54 60,68 60,100 32,86" fill={c1} fillOpacity={0.35} stroke={c1} strokeWidth={1.6} />
          <polygon points="94,54 60,68 60,100 94,86" fill={c1} fillOpacity={0.12} stroke={c1} strokeWidth={1.6} />
          {/* Cylinder */}
          <ellipse cx="136" cy="46" rx="22" ry="9" fill={c2} fillOpacity={0.2} stroke={c2} strokeWidth={1.6} />
          <path d="M114 46 L114 92 A22 9 0 0 0 158 92 L158 46" fill={c2} fillOpacity={0.14} stroke={c2} strokeWidth={1.6} />
          <ellipse cx="136" cy="92" rx="22" ry="9" fill="none" stroke={c2} strokeDasharray="3 3" strokeWidth={1.2} />
          {/* Sphere */}
          <circle cx="198" cy="70" r="26" fill={gold} fillOpacity={0.18} stroke={gold} strokeWidth={1.6} />
          <ellipse cx="198" cy="70" rx="26" ry="9" fill="none" stroke={gold} strokeDasharray="3 3" strokeWidth={1.2} />
          <ellipse cx="198" cy="70" rx="9" ry="26" fill="none" stroke={gold} strokeDasharray="3 3" strokeWidth={1.2} />
        </g>
      )}

      {id === 'shoulder-warmup' && (
        <g>
          {/* Short choppy lines (top) */}
          <path d="M24 34 L36 31 M40 36 L52 32 M56 35 L68 33 M72 37 L84 32 M88 35 L100 34" stroke={c5} strokeWidth={2} strokeLinecap="round" />
          <circle cx="24" cy="34" r="2.5" fill={c5} />
          <circle cx="100" cy="34" r="2.5" fill={c5} />
          {/* Smooth confident lines from shoulder (bottom) */}
          <line x1="24" y1="68" x2="122" y2="68" stroke={primary} strokeWidth={2.2} strokeLinecap="round" />
          <line x1="24" y1="84" x2="122" y2="84" stroke={primary} strokeWidth={2.2} strokeOpacity={0.7} strokeLinecap="round" />
          <line x1="24" y1="100" x2="122" y2="100" stroke={primary} strokeWidth={2.2} strokeOpacity={0.45} strokeLinecap="round" />
          {/* Confident overlapping ellipses */}
          <ellipse cx="182" cy="68" rx="36" ry="30" fill="none" stroke={c2} strokeWidth={2} />
          <ellipse cx="182" cy="68" rx="34" ry="28" fill="none" stroke={c2} strokeOpacity={0.45} strokeWidth={1.5} transform="rotate(8 182 68)" />
        </g>
      )}

      {id === 'light-zones' && (
        <g>
          <defs>
            <radialGradient id="art-lesson-sphere" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor={card} />
              <stop offset="45%" stopColor={primary} stopOpacity={0.35} />
              <stop offset="82%" stopColor={fg} stopOpacity={0.78} />
              <stop offset="100%" stopColor={primary} stopOpacity={0.4} />
            </radialGradient>
          </defs>
          {/* Light ray */}
          <circle cx="42" cy="24" r="8" fill={gold} />
          <line x1="54" y1="30" x2="88" y2="46" stroke={gold} strokeWidth={1.8} strokeDasharray="4 3" />
          {/* Cast shadow */}
          <ellipse cx="152" cy="100" rx="46" ry="11" fill={fg} fillOpacity={0.28} />
          {/* Sphere */}
          <circle cx="122" cy="68" r="34" fill="url(#art-lesson-sphere)" stroke={border} strokeWidth={1.2} />
          {/* Callout dots */}
          <circle cx="109" cy="52" r="3" fill={gold} />
          <circle cx="136" cy="80" r="3" fill={c5} />
          <circle cx="174" cy="100" r="3" fill={primary} />
        </g>
      )}

      {id === 'eraser-highlight' && (
        <g>
          {[0.06, 0.24, 0.44, 0.66, 0.88].map((op, idx) => (
            <rect
              key={idx}
              x={22 + idx * 39}
              y={32}
              width={36}
              height={62}
              rx={6}
              fill={fg}
              fillOpacity={op}
              stroke={border}
              strokeWidth={1.2}
            />
          ))}
          {/* Subtractive erased streak across darker steps */}
          <path
            d="M112 72 Q154 50 198 60"
            fill="none"
            stroke={card}
            strokeWidth={6}
            strokeLinecap="round"
            strokeOpacity={0.9}
          />
        </g>
      )}

      {id === 'perspective-vp' && (
        <g>
          {/* Horizon */}
          <line x1="12" y1="54" x2="228" y2="54" stroke={gold} strokeWidth={1.5} strokeDasharray="5 3" />
          <circle cx="120" cy="54" r="4" fill={c5} />
          {/* Converging guides */}
          <line x1="120" y1="54" x2="22" y2="16" stroke={muted} strokeOpacity={0.45} strokeWidth={1} />
          <line x1="120" y1="54" x2="218" y2="16" stroke={muted} strokeOpacity={0.45} strokeWidth={1} />
          <line x1="120" y1="54" x2="22" y2="116" stroke={muted} strokeOpacity={0.45} strokeWidth={1} />
          <line x1="120" y1="54" x2="218" y2="116" stroke={muted} strokeOpacity={0.45} strokeWidth={1} />
          {/* Box below horizon */}
          <rect x="36" y="76" width="44" height="34" fill={c1} fillOpacity={0.25} stroke={c1} strokeWidth={1.6} />
          <polygon points="36,76 80,76 96,65 62,65" fill={c1} fillOpacity={0.14} stroke={c1} strokeWidth={1.4} />
          <polygon points="80,76 96,65 96,92 80,110" fill={c1} fillOpacity={0.35} stroke={c1} strokeWidth={1.4} />
          {/* Box above horizon */}
          <rect x="160" y="18" width="40" height="24" fill={c2} fillOpacity={0.24} stroke={c2} strokeWidth={1.6} />
          <polygon points="160,42 200,42 182,48 148,48" fill={c2} fillOpacity={0.14} stroke={c2} strokeWidth={1.4} />
        </g>
      )}

      {id === 'color-harmony' && (
        <g>
          {/* Simplified token wheel */}
          <circle cx="80" cy="64" r="40" fill="none" stroke={border} strokeWidth={10} />
          <circle cx="80" cy="24" r="9" fill={c1} />
          <circle cx="115" cy="44" r="9" fill={c2} />
          <circle cx="115" cy="84" r="9" fill={c3} />
          <circle cx="80" cy="104" r="9" fill={c5} />
          <circle cx="45" cy="84" r="9" fill={c4} />
          <circle cx="45" cy="44" r="9" fill={primary} />
          {/* Complementary chord */}
          <line x1="80" y1="33" x2="80" y2="95" stroke={fg} strokeWidth={1.8} strokeDasharray="3 3" />
          {/* Ratio bars (60 / 30 / 10) */}
          <rect x="148" y="34" width="68" height="16" rx={5} fill={c1} />
          <rect x="148" y="58" width="44" height="16" rx={5} fill={c2} />
          <rect x="148" y="82" width="20" height="16" rx={5} fill={c5} />
        </g>
      )}

      {id === 'color-mixing' && (
        <g>
          {/* 5 mixing steps from warm to muted neutral to cool */}
          <rect x="20" y="42" width="36" height="44" rx={8} fill={c5} />
          <rect x="62" y="42" width="36" height="44" rx={8} fill={c5} fillOpacity={0.62} />
          <rect x="104" y="42" width="32" height="44" rx={8} fill={muted} fillOpacity={0.45} />
          <rect x="142" y="42" width="36" height="44" rx={8} fill={c1} fillOpacity={0.62} />
          <rect x="184" y="42" width="36" height="44" rx={8} fill={c1} />
          <path d="M38 98 L202 98" stroke={muted} strokeWidth={1.5} strokeDasharray="3 3" />
        </g>
      )}

      {id === 'ambient-light' && (
        <g>
          {/* Warm lamp half */}
          <rect x="18" y="20" width="96" height="88" rx={12} fill={gold} fillOpacity={0.18} stroke={gold} strokeWidth={1.4} />
          <circle cx="66" cy="36" r="7" fill={gold} />
          <rect x="44" y="54" width="44" height="36" rx={6} fill={c1} fillOpacity={0.7} />
          {/* Daylight balanced half */}
          <rect x="126" y="20" width="96" height="88" rx={12} fill={card} stroke={primary} strokeWidth={1.4} />
          <circle cx="174" cy="36" r="7" fill={primary} fillOpacity={0.35} stroke={primary} strokeWidth={1.4} />
          <rect x="152" y="54" width="44" height="36" rx={6} fill={c1} />
        </g>
      )}

      {id === 'rule-of-thirds' && (
        <g>
          <rect x="26" y="16" width="188" height="96" rx={10} fill={card} stroke={border} strokeWidth={1.5} />
          {/* 3x3 grid */}
          <line x1="88.6" y1="16" x2="88.6" y2="112" stroke={muted} strokeOpacity={0.45} strokeDasharray="4 3" />
          <line x1="151.3" y1="16" x2="151.3" y2="112" stroke={muted} strokeOpacity={0.45} strokeDasharray="4 3" />
          <line x1="26" y1="48" x2="214" y2="48" stroke={muted} strokeOpacity={0.45} strokeDasharray="4 3" />
          <line x1="26" y1="80" x2="214" y2="80" stroke={muted} strokeOpacity={0.45} strokeDasharray="4 3" />
          {/* Horizon at bottom third + subject at right-top intersection */}
          <line x1="26" y1="80" x2="214" y2="80" stroke={c2} strokeWidth={2} />
          <circle cx="151.3" cy="48" r="12" fill={c5} fillOpacity={0.25} stroke={c5} strokeWidth={2} />
          <circle cx="151.3" cy="48" r="4" fill={c5} />
        </g>
      )}

      {id === 'visual-balance' && (
        <g>
          {/* Seesaw balance beam */}
          <polygon points="120,86 110,104 130,104" fill={muted} fillOpacity={0.5} />
          <line x1="34" y1="84" x2="206" y2="84" stroke={fg} strokeWidth={2.2} strokeLinecap="round" />
          {/* Large muted mass on one side */}
          <rect x="44" y="34" width="58" height="46" rx={10} fill={primary} fillOpacity={0.2} stroke={primary} strokeWidth={1.5} />
          {/* Small high-contrast accent on other side */}
          <circle cx="184" cy="64" r="16" fill={c5} />
        </g>
      )}

      {id === 'grid-observation' && (
        <g>
          {/* Reference grid */}
          <rect x="22" y="20" width="84" height="84" rx={8} fill={card} stroke={border} strokeWidth={1.4} />
          {[50, 78].map((pos) => (
            <React.Fragment key={pos}>
              <line x1={pos} y1="20" x2={pos} y2="104" stroke={muted} strokeOpacity={0.35} />
              <line x1="22" y1={pos - 2} x2="106" y2={pos - 2} stroke={muted} strokeOpacity={0.35} />
            </React.Fragment>
          ))}
          <path d="M40 88 Q64 26 88 88 Z" fill={c2} fillOpacity={0.25} stroke={c2} strokeWidth={1.8} />
          {/* Arrow */}
          <path d="M114 62 L126 62" stroke={primary} strokeWidth={2} strokeLinecap="round" />
          {/* Drawing grid */}
          <rect x="134" y="20" width="84" height="84" rx={8} fill={card} stroke={primary} strokeWidth={1.4} />
          {[162, 190].map((pos) => (
            <React.Fragment key={pos}>
              <line x1={pos} y1="20" x2={pos} y2="104" stroke={primary} strokeOpacity={0.25} />
              <line x1="134" y1={pos - 114} x2="218" y2={pos - 114} stroke={primary} strokeOpacity={0.25} />
            </React.Fragment>
          ))}
          <path d="M152 88 Q176 26 200 88 Z" fill="none" stroke={fg} strokeWidth={1.8} strokeDasharray="4 3" />
        </g>
      )}

      {id === 'mirror-review' && (
        <g>
          {/* Symmetry mirror axis */}
          <line x1="120" y1="16" x2="120" y2="112" stroke={gold} strokeWidth={2} strokeDasharray="5 3" />
          {/* Original portrait outline (slightly tilted) */}
          <g transform="rotate(-7 70 64)">
            <ellipse cx="70" cy="64" rx="22" ry="28" fill={c1} fillOpacity={0.18} stroke={c1} strokeWidth={1.8} />
            <line x1="70" y1="36" x2="70" y2="92" stroke={c1} strokeOpacity={0.6} strokeWidth={1.2} />
            <line x1="48" y1="60" x2="92" y2="60" stroke={c1} strokeOpacity={0.6} strokeWidth={1.2} />
          </g>
          {/* Mirrored check reveals tilt */}
          <g transform="rotate(7 170 64)">
            <ellipse cx="170" cy="64" rx="22" ry="28" fill={c5} fillOpacity={0.18} stroke={c5} strokeWidth={1.8} />
            <line x1="170" y1="36" x2="170" y2="92" stroke={c5} strokeOpacity={0.6} strokeWidth={1.2} />
            <line x1="148" y1="60" x2="192" y2="60" stroke={c5} strokeOpacity={0.6} strokeWidth={1.2} />
          </g>
        </g>
      )}

      {/* Subtle baseline frame accent */}
      <rect x="0.5" y="0.5" width="239" height="127" rx="15" fill="none" stroke={bg} strokeOpacity={0.01} />
    </svg>
  );
};

export default ArtLessonSvg;
