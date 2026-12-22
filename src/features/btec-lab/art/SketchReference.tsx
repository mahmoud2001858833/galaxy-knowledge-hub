import React from 'react';
import {
  lineOfAction,
  poseSkeleton,
  type PoseDef,
  type StillObjectId,
  type VariantOpts,
} from './poses';

interface PoseProps {
  pose: PoseDef;
  variant?: VariantOpts;
  showLineOfAction?: boolean;
  className?: string;
}

/** Renders a modest, gender-neutral wooden artist mannequin for gesture drawing. */
export const MannequinSvg: React.FC<PoseProps> = ({
  pose,
  variant,
  showLineOfAction = false,
  className = 'h-full w-full',
}) => {
  const sk = poseSkeleton(pose, variant);
  const loa = showLineOfAction ? lineOfAction(pose, variant) : [];
  const loaPoints = loa.map((p) => `${p[0]},${p[1]}`).join(' ');

  const limb = (a: [number, number], b: [number, number], width: number) => (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={b[0]}
      y2={b[1]}
      strokeWidth={width}
      strokeLinecap="round"
      className="stroke-foreground/85"
    />
  );

  // Ribcage & pelvis polygons for clear mass orientation
  const torsoPoly = [
    sk.lShoulder,
    sk.rShoulder,
    sk.rHip,
    sk.lHip,
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox="0 0 200 260"
      className={className}
      role="img"
      aria-label={`وضعية رسم سريع: ${pose.name}`}
    >
      {/* Subtle ground line */}
      <line
        x1={26}
        y1={232}
        x2={174}
        y2={232}
        className="stroke-border"
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />

      {/* Back limbs */}
      {limb(sk.lHip, sk.lKnee, 11)}
      {limb(sk.lKnee, sk.lAnkle, 9)}
      {limb(sk.lShoulder, sk.lElbow, 8.5)}
      {limb(sk.lElbow, sk.lWrist, 7)}

      {/* Torso mass */}
      <polygon
        points={torsoPoly}
        className="fill-muted-foreground/30 stroke-foreground"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <line
        x1={sk.pelvis[0]}
        y1={sk.pelvis[1]}
        x2={sk.neck[0]}
        y2={sk.neck[1]}
        className="stroke-foreground/50"
        strokeWidth={2}
        strokeDasharray="3 3"
      />

      {/* Front limbs */}
      {limb(sk.rHip, sk.rKnee, 11)}
      {limb(sk.rKnee, sk.rAnkle, 9)}
      {limb(sk.rShoulder, sk.rElbow, 8.5)}
      {limb(sk.rElbow, sk.rWrist, 7)}

      {/* Neck & Head */}
      <line
        x1={sk.neck[0]}
        y1={sk.neck[1]}
        x2={sk.head[0]}
        y2={sk.head[1]}
        className="stroke-foreground"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <ellipse
        cx={sk.head[0]}
        cy={sk.head[1]}
        rx={12}
        ry={14.5}
        className="fill-card stroke-foreground"
        strokeWidth={2.5}
      />

      {/* Joint pins for clear proportion landmarks */}
      {[
        sk.lShoulder,
        sk.rShoulder,
        sk.lElbow,
        sk.rElbow,
        sk.lHip,
        sk.rHip,
        sk.lKnee,
        sk.rKnee,
      ].map((pt, idx) => (
        <circle
          key={idx}
          cx={pt[0]}
          cy={pt[1]}
          r={3.2}
          className="fill-card stroke-foreground"
          strokeWidth={1.6}
        />
      ))}

      {/* Optional Line of Action */}
      {showLineOfAction && loaPoints && (
        <polyline
          points={loaPoints}
          fill="none"
          style={{ stroke: 'hsl(var(--gold))' }}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />
      )}
    </svg>
  );
};

interface ObjProps {
  objectId: StillObjectId;
  mirror?: boolean;
  showGuide?: boolean;
  className?: string;
}

/** Renders one of the 5 still-life objects (chair, jug, book, plant, shoe) from clean primitives. */
export const StillObjectSvg: React.FC<ObjProps> = ({
  objectId,
  mirror = false,
  showGuide = false,
  className = 'h-full w-full',
}) => {
  const tf = mirror ? 'translate(200, 0) scale(-1, 1)' : undefined;
  return (
    <svg
      viewBox="0 0 200 260"
      className={className}
      role="img"
      aria-label={`مجسم تدريب للرسم: ${objectId}`}
    >
      <g transform={tf}>
        <line x1={22} y1={226} x2={178} y2={226} className="stroke-border" strokeWidth={1.5} strokeDasharray="4 4" />
        {objectId === 'chair' && (
          <>
            {showGuide && (
              <rect x={54} y={48} width={92} height={174} fill="none" style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="5 4" strokeWidth={1.5} />
            )}
            <polygon points="58,132 134,118 150,136 74,150" className="fill-muted-foreground/25 stroke-foreground" strokeWidth={2.5} strokeLinejoin="round" />
            <line x1={60} y1={134} x2={56} y2={216} className="stroke-foreground" strokeWidth={4} strokeLinecap="round" />
            <line x1={74} y1={150} x2={74} y2={224} className="stroke-foreground" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={148} y1={138} x2={146} y2={220} className="stroke-foreground" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={134} y1={120} x2={132} y2={204} className="stroke-foreground/70" strokeWidth={3.5} strokeLinecap="round" />
            {/* Backrest */}
            <line x1={60} y1={132} x2={54} y2={52} className="stroke-foreground" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={134} y1={118} x2={128} y2={42} className="stroke-foreground" strokeWidth={4.5} strokeLinecap="round" />
            <polygon points="55,58 129,48 131,82 57,92" className="fill-muted-foreground/20 stroke-foreground" strokeWidth={2.2} />
          </>
        )}
        {objectId === 'jug' && (
          <>
            {showGuide && (
              <line x1={100} y1={34} x2={100} y2={228} style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="5 4" strokeWidth={1.8} />
            )}
            <path d="M126,96 C166,96 168,162 128,170" fill="none" className="stroke-foreground" strokeWidth={7} strokeLinecap="round" />
            <path
              d="M78,56 L122,56 Q114,88 128,108 C154,142 148,196 124,220 L76,220 C52,196 46,142 72,108 Q86,88 78,56 Z"
              className="fill-muted-foreground/25 stroke-foreground"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <ellipse cx={100} cy={56} rx={22} ry={6.5} className="fill-card stroke-foreground" strokeWidth={2.2} />
            <ellipse cx={100} cy={156} rx={42} ry={10} fill="none" className="stroke-muted-foreground/60" strokeDasharray="4 4" strokeWidth={1.5} />
          </>
        )}
        {objectId === 'book' && (
          <>
            {showGuide && (
              <line x1={100} y1={84} x2={100} y2={198} style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="5 4" strokeWidth={1.8} />
            )}
            <polygon points="24,162 100,192 176,162 162,104 100,126 38,104" className="fill-muted-foreground/20 stroke-foreground" strokeWidth={2.5} strokeLinejoin="round" />
            <path d="M38,104 Q68,88 100,116 Q132,88 162,104 L168,154 Q134,140 100,178 Q66,140 32,154 Z" className="fill-card stroke-foreground" strokeWidth={2.4} strokeLinejoin="round" />
            <line x1={100} y1={116} x2={100} y2={188} className="stroke-foreground" strokeWidth={2.4} />
            <path d="M52,118 Q74,112 92,128 M148,118 Q126,112 108,128 M48,136 Q72,130 92,148 M152,136 Q128,130 108,148" fill="none" className="stroke-muted-foreground/60" strokeWidth={1.6} />
          </>
        )}
        {objectId === 'plant' && (
          <>
            {showGuide && (
              <path d="M100,152 Q96,95 62,62 M100,152 Q105,92 142,58" fill="none" style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="5 4" strokeWidth={1.8} />
            )}
            <polygon points="66,154 134,154 124,220 76,220" className="fill-muted-foreground/25 stroke-foreground" strokeWidth={2.5} strokeLinejoin="round" />
            <ellipse cx={100} cy={154} rx={34} ry={8} className="fill-card stroke-foreground" strokeWidth={2.2} />
            <path d="M100,152 Q92,106 60,72 M100,152 Q104,98 102,48 M100,152 Q114,108 144,78" fill="none" className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />
            <ellipse cx={58} cy={72} rx={22} ry={10} transform="rotate(-32 58 72)" className="fill-muted-foreground/30 stroke-foreground" strokeWidth={2.2} />
            <ellipse cx={102} cy={48} rx={12} ry={24} className="fill-muted-foreground/30 stroke-foreground" strokeWidth={2.2} />
            <ellipse cx={144} cy={78} rx={22} ry={10} transform="rotate(28 144 78)" className="fill-muted-foreground/30 stroke-foreground" strokeWidth={2.2} />
            <ellipse cx={76} cy={112} rx={18} ry={9} transform="rotate(-48 76 112)" className="fill-muted-foreground/20 stroke-foreground" strokeWidth={2} />
            <ellipse cx={128} cy={116} rx={18} ry={9} transform="rotate(42 128 116)" className="fill-muted-foreground/20 stroke-foreground" strokeWidth={2} />
          </>
        )}
        {objectId === 'shoe' && (
          <>
            {showGuide && (
              <rect x={30} y={118} width={144} height={88} fill="none" style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="5 4" strokeWidth={1.5} />
            )}
            <path
              d="M36,192 L166,192 Q174,192 172,180 Q168,162 140,156 L108,128 L86,136 Q78,154 62,150 L44,126 L34,158 Q30,178 36,192 Z"
              className="fill-muted-foreground/25 stroke-foreground"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <path d="M34,192 L170,192 L166,204 L38,204 Z" className="fill-card stroke-foreground" strokeWidth={2.4} strokeLinejoin="round" />
            <line x1={96} y1={140} x2={116} y2={152} className="stroke-foreground" strokeWidth={2.2} strokeLinecap="round" />
            <line x1={104} y1={148} x2={124} y2={160} className="stroke-foreground" strokeWidth={2.2} strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  );
};
