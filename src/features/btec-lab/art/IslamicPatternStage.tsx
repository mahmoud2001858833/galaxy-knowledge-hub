import React, { useMemo } from 'react';
import {
  orderedSignatures,
  resolveFaceColor,
  weave,
  type LineStyle,
  type MaterialPalette,
  type PatternData,
  type PatternFace,
} from './islamic-geometry';

interface Props {
  pattern: PatternData;
  lineStyle: LineStyle;
  bandWidth: number;
  rotationDeg: number;
  palette: MaterialPalette;
  showPolygons: boolean;
  showSymmetry: boolean;
  signatureColors: Record<string, string>;
  faceColors: Record<string, string>;
  paintMode: 'group' | 'single';
  onPaintFace: (face: PatternFace) => void;
  svgRef: React.RefObject<SVGSVGElement>;
}

const IslamicPatternStage: React.FC<Props> = ({
  pattern,
  lineStyle,
  bandWidth,
  rotationDeg,
  palette,
  showPolygons,
  showSymmetry,
  signatureColors,
  faceColors,
  paintMode,
  onPaintFace,
  svgRef,
}) => {
  const { width: w, height: h, segments, polygons, faces: faceList, symmetry } = pattern;

  const sigOrder = useMemo(() => orderedSignatures(faceList), [faceList]);
  const woven = useMemo(
    () => (lineStyle === 'weave' ? weave(segments, bandWidth) : null),
    [lineStyle, segments, bandWidth],
  );

  const basePaths = useMemo(() => woven?.filter((p) => p.layer === 'base') ?? [], [woven]);
  const overPaths = useMemo(() => woven?.filter((p) => p.layer === 'over') ?? [], [woven]);

  const outerW = bandWidth + 2.4;
  const lineW = Math.max(1.6, bandWidth * 0.35);

  return (
    <div className="relative select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`زخرفة هندسية إسلامية بتبليط ${pattern.kind} وزاوية تماس ${pattern.angleDeg} درجة، تحتوي على ${faceList.length} منطقة قابلة للتلوين`}
      >
        <defs>
          <clipPath id="islamic-pattern-clip">
            <rect x={0} y={0} width={w} height={h} />
          </clipPath>
        </defs>

        <rect x={0} y={0} width={w} height={h} style={{ fill: palette.background }} />

        <g clipPath="url(#islamic-pattern-clip)">
          <g transform={`rotate(${rotationDeg} ${w / 2} ${h / 2})`}>
            {/* Interactive colourable regions */}
            <g>
              {faceList.map((f) => {
                const fill = resolveFaceColor(f, palette, sigOrder, signatureColors, faceColors);
                const pts = f.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                return (
                  <polygon
                    key={f.id}
                    points={pts}
                    style={{ fill, cursor: 'pointer' }}
                    stroke="transparent"
                    strokeWidth={0.5}
                    tabIndex={0}
                    role="button"
                    aria-label={
                      paintMode === 'group'
                        ? `تلوين مجموعة مناطق من نوع ${f.sides} أضلاع`
                        : `تلوين منطقة واحدة من ${f.sides} أضلاع`
                    }
                    className="transition-opacity hover:opacity-85 focus:outline-none focus-visible:opacity-75"
                    onClick={() => onPaintFace(f)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPaintFace(f);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Underlying tiling polygons */}
            {showPolygons && (
              <g pointerEvents="none">
                {polygons.map((poly) => (
                  <polygon
                    key={poly.id}
                    points={poly.vertices.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ')}
                    fill="none"
                    style={{ stroke: palette.stroke }}
                    strokeOpacity={0.35}
                    strokeWidth={1.1}
                    strokeDasharray="5 4"
                  />
                ))}
              </g>
            )}

            {/* Pattern strokes */}
            <g pointerEvents="none">
              {lineStyle === 'line' &&
                segments.map((s, i) => (
                  <line
                    key={i}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    style={{ stroke: palette.stroke }}
                    strokeWidth={lineW}
                    strokeLinecap="round"
                  />
                ))}

              {lineStyle === 'band' && (
                <>
                  {segments.map((s, i) => (
                    <line
                      key={`o-${i}`}
                      x1={s.x1}
                      y1={s.y1}
                      x2={s.x2}
                      y2={s.y2}
                      style={{ stroke: palette.stroke }}
                      strokeWidth={outerW}
                      strokeLinecap="round"
                    />
                  ))}
                  {segments.map((s, i) => (
                    <line
                      key={`i-${i}`}
                      x1={s.x1}
                      y1={s.y1}
                      x2={s.x2}
                      y2={s.y2}
                      style={{ stroke: palette.bandFill }}
                      strokeWidth={bandWidth}
                      strokeLinecap="round"
                    />
                  ))}
                </>
              )}

              {lineStyle === 'weave' && (
                <>
                  {basePaths.map((p) => (
                    <path
                      key={`bc-${p.id}`}
                      d={p.d}
                      fill="none"
                      style={{ stroke: palette.stroke }}
                      strokeWidth={outerW + 0.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {basePaths.map((p) => (
                    <path
                      key={`bf-${p.id}`}
                      d={p.d}
                      fill="none"
                      style={{ stroke: palette.bandFill }}
                      strokeWidth={bandWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {overPaths.map((p) => (
                    <g key={p.id}>
                      <path
                        d={p.casingD}
                        fill="none"
                        style={{ stroke: palette.stroke }}
                        strokeWidth={outerW + 0.8}
                        strokeLinecap="butt"
                        strokeLinejoin="round"
                      />
                      <path
                        d={p.d}
                        fill="none"
                        style={{ stroke: palette.bandFill }}
                        strokeWidth={bandWidth}
                        strokeLinecap="butt"
                        strokeLinejoin="round"
                      />
                    </g>
                  ))}
                </>
              )}
            </g>

            {/* Symmetry overlay (rotation centers & mirror lines) */}
            {showSymmetry && (
              <g pointerEvents="none">
                {symmetry.mirrors.map((m, i) => (
                  <line
                    key={`m-${i}`}
                    x1={m.x1}
                    y1={m.y1}
                    x2={m.x2}
                    y2={m.y2}
                    style={{ stroke: 'hsl(var(--gold))' }}
                    strokeWidth={1.6}
                    strokeDasharray="7 5"
                    strokeOpacity={0.9}
                  />
                ))}
                {symmetry.rotations.map((rot, i) => (
                  <g key={`r-${i}`} transform={`translate(${rot.x.toFixed(1)}, ${rot.y.toFixed(1)})`}>
                    <circle
                      r={9}
                      style={{ fill: 'hsl(var(--primary))', stroke: 'hsl(var(--card))' }}
                      strokeWidth={2}
                      fillOpacity={0.92}
                    />
                    <text
                      y={3.5}
                      textAnchor="middle"
                      style={{ fill: 'hsl(var(--primary-foreground))' }}
                      fontSize={9}
                      fontWeight={800}
                    >
                      {rot.fold}
                    </text>
                  </g>
                ))}
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};

export default IslamicPatternStage;
