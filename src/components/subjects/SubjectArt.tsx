import React from 'react';

/**
 * Light animated line-art for each platform (pure SVG + CSS, no images, no canvas). Drawn in white for
 * coloured bands. Animations are transform/opacity only and stop with reduced motion or the light tier
 * (see .afaq-art-* in src/index.css).
 */
export type SubjectArtKind = 'physics' | 'chemistry' | 'biology' | 'math' | 'arabic' | 'english' | 'islamic' | 'bayan' | 'robotWorld' | 'robotArm' | 'robotGen' | 'it' | 'art';

const S = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const Physics = () => (
  <g {...S} strokeWidth="2.2">
    <circle cx="100" cy="100" r="11" fill="currentColor" stroke="none" />
    {[0, 60, 120].map((r, i) => (
      <g key={r} transform={`rotate(${r} 100 100)`}>
        <ellipse cx="100" cy="100" rx="78" ry="28" opacity="0.75" />
        <g className="afaq-art-spin" style={{ transformOrigin: '100px 100px', animationDuration: `${7 + i * 2}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}>
          <circle cx="178" cy="100" r="6" fill="currentColor" stroke="none" />
        </g>
      </g>
    ))}
  </g>
);

const Chemistry = () => (
  <g {...S} strokeWidth="2.4">
    <path d="M82 40h36M88 40v42L54 150a12 12 0 0 0 11 18h70a12 12 0 0 0 11-18L112 82V40" />
    <path d="M66 128h68" opacity="0.6" />
    {[[86, 150, 0], [104, 142, 0.9], [118, 154, 1.7], [96, 160, 2.4]].map(([x, y, d], i) => (
      <circle key={i} className="afaq-art-bubble" cx={x} cy={y} r={4 + (i % 2) * 2} style={{ animationDelay: `${d}s` }} />
    ))}
    <g opacity="0.8" className="afaq-art-float">
      <circle cx="150" cy="52" r="9" /><circle cx="172" cy="36" r="6" /><circle cx="172" cy="68" r="6" />
      <path d="M158 47l8-6M158 57l8 6" />
    </g>
  </g>
);

const Biology = () => {
  const pts = Array.from({ length: 9 }, (_, i) => i);
  return (
    <g {...S} strokeWidth="2.4">
      <g className="afaq-art-sway" style={{ transformOrigin: '100px 100px' }}>
        <path d="M70 20C130 50 130 80 70 110S10 170 70 190" transform="translate(30 -5)" />
        <path d="M130 20C70 50 70 80 130 110S190 170 130 190" transform="translate(-30 -5)" />
        {pts.map((i) => {
          const y = 28 + i * 19;
          const w = Math.abs(Math.cos((i / 8) * Math.PI * 1.5)) * 52 + 6;
          return <line key={i} x1={100 - w / 2} x2={100 + w / 2} y1={y} y2={y} opacity={0.55 + (i % 2) * 0.3} />;
        })}
      </g>
    </g>
  );
};

const MathArt = () => (
  <g {...S} strokeWidth="2.2">
    <path d="M20 110h160M100 30v150" opacity="0.5" />
    {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${40 + i * 20} 106v8`} opacity="0.5" />)}
    <path className="afaq-art-draw" d="M20 150C50 150 60 60 100 60S150 150 180 150" strokeWidth="3" pathLength={1} />
    <path className="afaq-art-draw" d="M20 70Q60 160 100 110T180 70" opacity="0.7" pathLength={1} style={{ animationDelay: '0.8s' }} />
    <text x="150" y="44" fill="currentColor" stroke="none" fontSize="22" fontStyle="italic" className="afaq-art-float">∫</text>
    <text x="34" y="52" fill="currentColor" stroke="none" fontSize="18" opacity="0.8">π</text>
  </g>
);

/** An eight-pointed star (khatam), the classic Islamic geometric motif. */
const Star = ({ r = 60, cx = 100, cy = 100 }: { r?: number; cx?: number; cy?: number }) => (
  <g>
    <rect x={cx - r * 0.7} y={cy - r * 0.7} width={r * 1.4} height={r * 1.4} />
    <rect x={cx - r * 0.7} y={cy - r * 0.7} width={r * 1.4} height={r * 1.4} transform={`rotate(45 ${cx} ${cy})`} />
  </g>
);

const Islamic = () => (
  <g {...S} strokeWidth="2.2">
    <g className="afaq-art-spin" style={{ transformOrigin: '100px 100px', animationDuration: '40s' }}>
      <Star r={70} />
      <Star r={42} />
      <circle cx="100" cy="100" r="16" />
    </g>
  </g>
);

const Arabic = () => (
  <g {...S} strokeWidth="2.4">
    <text x="100" y="118" textAnchor="middle" fill="currentColor" stroke="none" fontSize="64" fontWeight="700" className="afaq-art-float">ض</text>
    <path className="afaq-art-draw" d="M30 150c30-18 50 10 70-4s40-20 70 2" pathLength={1} />
    <circle cx="62" cy="52" r="4" fill="currentColor" stroke="none" />
    <circle cx="140" cy="46" r="4" fill="currentColor" stroke="none" />
    <path d="M40 40l8 8M160 150l8 8" opacity="0.6" />
  </g>
);

const English = () => (
  <g {...S} strokeWidth="2.2">
    <rect x="34" y="44" width="92" height="64" rx="16" />
    <path d="M58 108l-6 20 26-20" />
    <text x="80" y="86" textAnchor="middle" fill="currentColor" stroke="none" fontSize="30" fontWeight="700">Aa</text>
    <g className="afaq-art-float" style={{ animationDelay: '1s' }}>
      <rect x="96" y="98" width="72" height="50" rx="14" opacity="0.8" />
      <text x="132" y="130" textAnchor="middle" fill="currentColor" stroke="none" fontSize="20" fontWeight="700">أ ب</text>
    </g>
  </g>
);

const Bayan = () => (
  <g {...S} strokeWidth="2.4">
    <rect x="40" y="36" width="104" height="132" rx="14" opacity="0.8" />
    {[64, 82, 100, 118].map((y, i) => <path key={y} className="afaq-art-draw" d={`M58 ${y}h${68 - i * 10}`} pathLength={1} style={{ animationDelay: `${i * 0.35}s` }} />)}
    <g className="afaq-art-float">
      <path d="M150 120l26-62 10 4-26 62-12 6z" />
      <path d="M170 64l10 4" />
    </g>
    <path d="M58 140l8 8 16-18" strokeWidth="3" />
  </g>
);

/** A friendly robot head with blinking eyes and an antenna signal. */
const RobotWorld = () => (
  <g {...S} strokeWidth="2.4">
    <rect x="52" y="66" width="96" height="78" rx="20" />
    <path d="M100 66V44" />
    <circle cx="100" cy="38" r="6" fill="currentColor" stroke="none" />
    {[0, 1].map((i) => <path key={i} className="afaq-art-bubble" d={`M${84 - i * 10} ${28 - i * 8}a${22 + i * 10} ${22 + i * 10} 0 0 1 ${32 + i * 20} 0`} opacity="0.6" style={{ animationDelay: `${i * 0.8}s` }} />)}
    <g className="afaq-art-float">
      <circle cx="80" cy="100" r="9" fill="currentColor" stroke="none" />
      <circle cx="120" cy="100" r="9" fill="currentColor" stroke="none" />
    </g>
    <path d="M82 124h36" />
    <path d="M52 104H38M148 104h14" />
    <path d="M70 144v22h60v-22" opacity="0.75" />
  </g>
);

/** A two-link robot arm sweeping over a target. */
const RobotArm = () => (
  <g {...S} strokeWidth="2.6">
    <path d="M44 172h112" opacity="0.7" />
    <rect x="70" y="152" width="40" height="20" rx="6" />
    <g className="afaq-art-sway" style={{ transformOrigin: '90px 152px' }}>
      <path d="M90 152L72 94" strokeWidth="9" opacity="0.9" />
      <circle cx="72" cy="94" r="8" fill="currentColor" stroke="none" />
      <path d="M72 94l58-24" strokeWidth="7" opacity="0.9" />
      <path d="M130 70l12-10M130 70l14 4" />
    </g>
    <circle cx="90" cy="152" r="7" fill="currentColor" stroke="none" />
    <circle cx="150" cy="58" r="10" strokeDasharray="4 4" className="afaq-art-spin" style={{ transformOrigin: '150px 58px', animationDuration: '9s' }} />
  </g>
);

/** Gears turning, with sparks: the robot generator. */
const gearPath = (cx: number, cy: number, r: number, teeth: number) => {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r + 8;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};
const RobotGen = () => (
  <g {...S} strokeWidth="2.3">
    <g className="afaq-art-spin" style={{ transformOrigin: '82px 112px', animationDuration: '12s' }}>
      <path d={gearPath(82, 112, 38, 10)} />
      <circle cx="82" cy="112" r="12" />
    </g>
    <g className="afaq-art-spin" style={{ transformOrigin: '140px 70px', animationDuration: '8s', animationDirection: 'reverse' }}>
      <path d={gearPath(140, 70, 22, 7)} />
      <circle cx="140" cy="70" r="7" />
    </g>
    {[[150, 140, 0], [170, 112, 0.6], [128, 162, 1.2]].map(([x, y, d]) => (
      <path key={`${x}`} className="afaq-art-bubble" d={`M${x} ${y - 8}v16M${x - 8} ${y}h16`} style={{ animationDelay: `${d}s` }} />
    ))}
  </g>
);

/** A code window: brackets, lines being typed, a blinking cursor. */
const ITArt = () => (
  <g {...S} strokeWidth="2.4">
    <rect x="30" y="44" width="140" height="112" rx="14" />
    <path d="M30 66h140" opacity="0.7" />
    {[44, 58, 72].map((x) => <circle key={x} cx={x} cy="55" r="3" fill="currentColor" stroke="none" />)}
    <path d="M56 92l-12 12 12 12M92 92l12 12-12 12" />
    {[90, 106, 122].map((y, i) => <path key={y} className="afaq-art-draw" d={`M116 ${y}h${36 - i * 8}`} pathLength={1} style={{ animationDelay: `${i * 0.4}s` }} />)}
    <rect className="afaq-art-bubble" x="116" y="132" width="10" height="4" fill="currentColor" stroke="none" />
  </g>
);

/** A palette with paint wells and a brush painting a stroke. */
const ArtArt = () => (
  <g {...S} strokeWidth="2.4">
    <path d="M100 40c-38 0-66 26-66 60 0 30 24 50 46 50 12 0 14-10 10-18-4-9 2-16 12-16h18c24 0 40-14 40-34 0-24-26-42-60-42z" />
    {[[74, 76], [100, 64], [128, 74], [66, 104]].map(([x, y], i) => (
      <circle key={i} className="afaq-art-float" cx={x} cy={y} r="8" fill="currentColor" stroke="none" opacity={0.55 + i * 0.12} style={{ animationDelay: `${i * 0.5}s` }} />
    ))}
    <path className="afaq-art-draw" d="M112 160c18 4 34-2 50-14" pathLength={1} strokeWidth="5" />
    <g className="afaq-art-sway" style={{ transformOrigin: '170px 130px' }}>
      <path d="M150 150l34-50" strokeWidth="5" />
      <path d="M146 156l6-8" strokeWidth="8" />
    </g>
  </g>
);

const ART: Record<SubjectArtKind, React.FC> = {
  physics: Physics, chemistry: Chemistry, biology: Biology, math: MathArt, arabic: Arabic, english: English, islamic: Islamic, bayan: Bayan,
  robotWorld: RobotWorld, robotArm: RobotArm, robotGen: RobotGen,
  it: ITArt, art: ArtArt,
};

export const SubjectArt: React.FC<{ kind: SubjectArtKind; className?: string }> = ({ kind, className }) => {
  const Art = ART[kind];
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className}>
      <Art />
    </svg>
  );
};
