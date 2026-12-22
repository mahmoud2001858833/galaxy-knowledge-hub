import React, { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabSlider, token } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import { gridLines, type Vec2 } from './perspective-math';

export interface GridState {
  orientation: 'landscape' | 'portrait';
  vpCount: '1' | '2' | '3';
  horizonRatio: number; // 0.1 to 0.9 of paper height
  vps: [Vec2, Vec2, Vec2]; // normalized to paper coordinates (can be <0 or >1!)
  densities: [number, number, number];
  strengths: [number, number, number];
  showVerticals: boolean;
}

// Workspace canvas viewBox (margin around paper so VPs can sit outside the paper!)
const STAGE_W = 840;
const STAGE_H = 560;

const VP_COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-5))'];
const VP_LABELS = ['نقطة التلاشي 1 (يسار)', 'نقطة التلاشي 2 (يمين)', 'نقطة التلاشي 3 (عمودية)'];

interface Props {
  state: GridState;
  onChange: (updater: (prev: GridState) => GridState) => void;
}

export const PerspectiveGrid: React.FC<Props> = ({ state, onChange }) => {
  const stageRef = useRef<SVGSVGElement | null>(null);
  const exportRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<number | 'horizon' | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);

  // A4 aspect ratio: 297 × 210 mm
  const paper = useMemo(() => {
    if (state.orientation === 'landscape') {
      const w = 520;
      const h = Math.round((w * 210) / 297);
      return { x: (STAGE_W - w) / 2, y: (STAGE_H - h) / 2, w, h };
    }
    const h = 410;
    const w = Math.round((h * 210) / 297);
    return { x: (STAGE_W - w) / 2, y: (STAGE_H - h) / 2, w, h };
  }, [state.orientation]);

  const activeCount = Number(state.vpCount);

  const activeVpsStage = useMemo<Vec2[]>(() => {
    const list: Vec2[] = [];
    for (let i = 0; i < activeCount; i++) {
      const [nx, ny] = state.vps[i];
      const yVal = i < 2 ? state.horizonRatio : ny;
      list.push([paper.x + nx * paper.w, paper.y + yVal * paper.h]);
    }
    return list;
  }, [activeCount, state.vps, state.horizonRatio, paper]);

  const segments = useMemo(
    () => gridLines(activeVpsStage, paper, state.densities.slice(0, activeCount)),
    [activeVpsStage, paper, state.densities, activeCount],
  );

  // Printable A4 SVG coordinates (297×210 or 210×297 scaled × 4 for crisp print)
  const printW = state.orientation === 'landscape' ? 1188 : 840;
  const printH = state.orientation === 'landscape' ? 840 : 1188;
  const printSegments = useMemo(() => {
    const vpsPrint: Vec2[] = [];
    for (let i = 0; i < activeCount; i++) {
      const [nx, ny] = state.vps[i];
      const yVal = i < 2 ? state.horizonRatio : ny;
      vpsPrint.push([nx * printW, yVal * printH]);
    }
    return gridLines(vpsPrint, { x: 0, y: 0, w: printW, h: printH }, state.densities.slice(0, activeCount));
  }, [activeCount, state.vps, state.horizonRatio, state.densities, printW, printH]);

  const horYStage = paper.y + state.horizonRatio * paper.h;

  const clientToStage = (e: React.PointerEvent<SVGSVGElement>): Vec2 => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - rect.left) / rect.width) * STAGE_W,
      ((e.clientY - rect.top) / rect.height) * STAGE_H,
    ];
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragging === null) return;
    const [sx, sy] = clientToStage(e);
    const nx = Math.max(-0.45, Math.min(1.45, (sx - paper.x) / paper.w));
    const ny = Math.max(-0.45, Math.min(1.55, (sy - paper.y) / paper.h));

    if (dragging === 'horizon') {
      const clampedH = Math.max(0.05, Math.min(0.95, (sy - paper.y) / paper.h));
      onChange((prev) => ({
        ...prev,
        horizonRatio: Number(clampedH.toFixed(3)),
        vps: [
          [prev.vps[0][0], Number(clampedH.toFixed(3))],
          [prev.vps[1][0], Number(clampedH.toFixed(3))],
          prev.vps[2],
        ],
      }));
    } else {
      const idx = dragging;
      onChange((prev) => {
        const nextVps: [Vec2, Vec2, Vec2] = [[...prev.vps[0]], [...prev.vps[1]], [...prev.vps[2]]];
        if (idx < 2) {
          const clampedH = Math.max(0.05, Math.min(0.95, ny));
          nextVps[idx] = [Number(nx.toFixed(3)), Number(clampedH.toFixed(3))];
          nextVps[1 - idx] = [nextVps[1 - idx][0], Number(clampedH.toFixed(3))];
          return { ...prev, horizonRatio: Number(clampedH.toFixed(3)), vps: nextVps };
        }
        nextVps[2] = [Number(nx.toFixed(3)), Number(ny.toFixed(3))];
        return { ...prev, vps: nextVps };
      });
    }
  };

  const updateVpCoord = (idx: number, axis: 0 | 1, val: number) => {
    onChange((prev) => {
      const nextVps: [Vec2, Vec2, Vec2] = [[...prev.vps[0]], [...prev.vps[1]], [...prev.vps[2]]];
      nextVps[idx][axis] = val;
      if (axis === 1 && idx < 2) {
        nextVps[0][1] = val;
        nextVps[1][1] = val;
        return { ...prev, horizonRatio: val, vps: nextVps };
      }
      return { ...prev, vps: nextVps };
    });
  };

  const handleExportSvg = () => {
    if (!exportRef.current) return;
    downloadSvg(exportRef.current, `perspective-grid-a4-${state.vpCount}pt.svg`);
    setExportNote('تم تنزيل شبكة A4 بصيغة SVG للطباعة.');
  };

  const handleExportPng = async () => {
    if (!exportRef.current) return;
    try {
      await svgToPng(
        exportRef.current,
        `perspective-grid-a4-${state.vpCount}pt.png`,
        state.orientation === 'landscape' ? 2480 : 1754,
        token('--card'),
      );
      setExportNote('تم تنزيل شبكة A4 بصيغة PNG عالية الدقة.');
    } catch {
      setExportNote('تعذّر حفظ صورة PNG؛ جرّب تنزيل ملف SVG.');
    }
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="إعداد ورقة الرسم (A4)">
            <div className="space-y-3">
              <LabChoice
                label="اتجاه ورقة A4"
                value={state.orientation}
                onChange={(orientation) => onChange((p) => ({ ...p, orientation }))}
                options={[
                  { id: 'landscape', label: 'أفقي (Landscape)' },
                  { id: 'portrait', label: 'عمودي (Portrait)' },
                ]}
              />
              <LabChoice
                label="عدد نقاط التلاشي في الشبكة"
                value={state.vpCount}
                onChange={(vpCount) =>
                  onChange((p) => ({
                    ...p,
                    vpCount,
                    vps:
                      vpCount === '1'
                        ? [[0.5, p.horizonRatio], p.vps[1], p.vps[2]]
                        : vpCount === '2'
                          ? [[-0.12, p.horizonRatio], [1.12, p.horizonRatio], p.vps[2]]
                          : [[-0.15, p.horizonRatio], [1.15, p.horizonRatio], [0.5, 1.35]],
                  }))
                }
                options={[
                  { id: '1', label: 'نقطة واحدة' },
                  { id: '2', label: 'نقطتان' },
                  { id: '3', label: '3 نقاط' },
                ]}
              />

              <LabSlider
                label="ارتفاع خط الأفق"
                value={Math.round(state.horizonRatio * 100)}
                min={5}
                max={95}
                step={1}
                unit="%"
                onChange={(pct) => {
                  const r = pct / 100;
                  onChange((p) => ({
                    ...p,
                    horizonRatio: r,
                    vps: [[p.vps[0][0], r], [p.vps[1][0], r], p.vps[2]],
                  }));
                }}
              />

              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={state.showVerticals}
                  onChange={(e) => onChange((p) => ({ ...p, showVerticals: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                إظهار خطوط مرجعية عمودية مساعدة
              </label>
            </div>
          </LabPanel>

          <LabPanel title="كثافة وقوة الخطوط لكل نقطة">
            <div className="space-y-4">
              {Array.from({ length: activeCount }, (_, i) => (
                <div key={i} className="space-y-2 rounded-2xl border border-border bg-background/60 p-3">
                  <div className="flex items-center gap-2 text-xs font-black text-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: VP_COLORS[i] }} aria-hidden />
                    {VP_LABELS[i]}
                  </div>
                  <LabSlider
                    label="الموضع الأفقي (يمكن خارج الورقة)"
                    value={Math.round(state.vps[i][0] * 100)}
                    min={-40}
                    max={140}
                    step={2}
                    unit="%"
                    onChange={(v) => updateVpCoord(i, 0, v / 100)}
                  />
                  {i === 2 && (
                    <LabSlider
                      label="الموضع الرأسي للنقطة الثالثة"
                      value={Math.round(state.vps[2][1] * 100)}
                      min={-40}
                      max={150}
                      step={2}
                      unit="%"
                      onChange={(v) => updateVpCoord(2, 1, v / 100)}
                    />
                  )}
                  <LabSlider
                    label="كثافة الخطوط"
                    value={state.densities[i]}
                    min={6}
                    max={48}
                    step={2}
                    onChange={(d) =>
                      onChange((p) => {
                        const densities: [number, number, number] = [...p.densities];
                        densities[i] = d;
                        return { ...p, densities };
                      })
                    }
                  />
                  <LabSlider
                    label="قوة الخطوط"
                    value={Math.round(state.strengths[i] * 100)}
                    min={15}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(s) =>
                      onChange((p) => {
                        const strengths: [number, number, number] = [...p.strengths];
                        strengths[i] = s / 100;
                        return { ...p, strengths };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </LabPanel>

          <LabPanel title="تصدير للطباعة (A4)">
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={handleExportPng} className="gap-1.5">
                <Download className="h-4 w-4" />
                تنزيل PNG (A4)
              </Button>
              <Button type="button" variant="outline" onClick={handleExportSvg} className="gap-1.5">
                <Download className="h-4 w-4" />
                تنزيل SVG
              </Button>
            </div>
            {exportNote && (
              <p className="mt-2 text-xs font-bold text-success" role="status" aria-live="polite">
                {exportNote}
              </p>
            )}
          </LabPanel>
        </>
      }
      stage={
        <div className="p-2">
          <svg
            ref={stageRef}
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            role="img"
            aria-label={`مساحة عمل شبكة المنظور لورقة A4 مع ${activeCount} نقاط تلاشي قابلة للسحب داخل الورقة وخارجها`}
            onPointerMove={onPointerMove}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
            className="block h-auto w-full select-none touch-none"
          >
            {/* Outer drafting desk area */}
            <rect x={0} y={0} width={STAGE_W} height={STAGE_H} className="fill-muted/40" />

            {/* Paper sheet A4 */}
            <rect
              x={paper.x}
              y={paper.y}
              width={paper.w}
              height={paper.h}
              className="fill-card stroke-foreground/40"
              strokeWidth={1.8}
            />

            {/* Optional vertical guides inside paper */}
            {state.showVerticals && state.vpCount !== '3' && (
              <g className="stroke-border" strokeWidth={0.8} opacity={0.6}>
                {Array.from({ length: 11 }, (_, i) => {
                  const x = paper.x + ((i + 1) / 12) * paper.w;
                  return <line key={i} x1={x} y1={paper.y} x2={x} y2={paper.y + paper.h} />;
                })}
              </g>
            )}

            {/* Perspective grid rays clipped strictly to paper */}
            <g>
              {segments.map((s, idx) => (
                <line
                  key={idx}
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  style={{ stroke: VP_COLORS[s.vpIndex], strokeOpacity: state.strengths[s.vpIndex] }}
                  strokeWidth={1}
                />
              ))}
            </g>

            {/* Draggable horizon line across desk */}
            <g>
              <line
                x1={20}
                y1={horYStage}
                x2={STAGE_W - 20}
                y2={horYStage}
                strokeWidth={2}
                strokeDasharray="7 5"
                style={{ stroke: 'hsl(var(--gold))' }}
              />
              <rect
                x={20}
                y={horYStage - 12}
                width={STAGE_W - 40}
                height={24}
                fill="transparent"
                className="cursor-ns-resize"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  stageRef.current?.setPointerCapture(e.pointerId);
                  setDragging('horizon');
                }}
              />
              <text
                x={paper.x + paper.w - 8}
                y={horYStage - 7}
                textAnchor="end"
                className="pointer-events-none text-[11px] font-bold"
                style={{ fill: 'hsl(var(--gold))' }}
              >
                خط الأفق (اسحب لأعلى أو أسفل)
              </text>
            </g>

            {/* Connecting dashed line from outside VPs to paper border */}
            {activeVpsStage.map(([vx, vy], i) => (
              <g key={`vp-${i}`}>
                <circle
                  cx={vx}
                  cy={vy}
                  r={11}
                  style={{ fill: VP_COLORS[i] }}
                  className="cursor-grab stroke-card active:cursor-grabbing"
                  strokeWidth={2.5}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    stageRef.current?.setPointerCapture(e.pointerId);
                    setDragging(i);
                  }}
                />
                <text
                  x={vx}
                  y={vy + 4}
                  textAnchor="middle"
                  className="pointer-events-none fill-primary-foreground text-[11px] font-black"
                >
                  {i + 1}
                </text>
                <text
                  x={vx}
                  y={vy - 16}
                  textAnchor="middle"
                  className="pointer-events-none text-[11px] font-bold"
                  style={{ fill: VP_COLORS[i] }}
                >
                  ن.ت {i + 1}
                </text>
              </g>
            ))}

            <text x={paper.x + 10} y={paper.y - 8} className="fill-muted-foreground text-[11px] font-bold">
              ورقة A4 ({state.orientation === 'landscape' ? 'أفقي' : 'عمودي'}) · اسحب النقاط حتى خارج الورقة
            </text>
          </svg>

          {/* Hidden clean printable A4 SVG for exact export */}
          <svg
            ref={exportRef}
            viewBox={`0 0 ${printW} ${printH}`}
            className="sr-only"
            aria-hidden
          >
            <rect x={0} y={0} width={printW} height={printH} className="fill-card" />
            <rect x={12} y={12} width={printW - 24} height={printH - 24} fill="none" className="stroke-border" strokeWidth={2} />
            {state.showVerticals && state.vpCount !== '3' && (
              <g className="stroke-border" strokeWidth={0.9} opacity={0.55}>
                {Array.from({ length: 11 }, (_, i) => {
                  const x = ((i + 1) / 12) * printW;
                  return <line key={i} x1={x} y1={0} x2={x} y2={printH} />;
                })}
              </g>
            )}
            {printSegments.map((s, idx) => (
              <line
                key={idx}
                x1={s.x1}
                y1={s.y1}
                x2={s.x2}
                y2={s.y2}
                style={{ stroke: VP_COLORS[s.vpIndex], strokeOpacity: state.strengths[s.vpIndex] }}
                strokeWidth={1.3}
              />
            ))}
            <line
              x1={0}
              y1={state.horizonRatio * printH}
              x2={printW}
              y2={state.horizonRatio * printH}
              strokeWidth={2.2}
              strokeDasharray="10 6"
              style={{ stroke: 'hsl(var(--gold))' }}
            />
          </svg>
        </div>
      }
      footer={
        <LabLaw
          title="لماذا نضع نقاط التلاشي خارج الورقة أحيانا؟"
          formulas={['Distance(VP1, VP2) ↑  ⇒  Distortion ↓']}
          note="عندما تقترب نقطتا التلاشي داخل الورقة تبدو زوايا المباني حادة ومشوّهة. إبعاد النقطتين خارج حواف ورقة A4 يعطي منظورا طبيعيا مريحا للعين."
        />
      }
    />
  );
};
