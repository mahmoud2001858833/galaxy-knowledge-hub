import React, { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt, token } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import {
  BODY_CANONS,
  POSE_PRESETS,
  bodyGuide,
  poseSkeleton,
  type BodyAgePreset,
  type BodyBuild,
  type JointId,
  type PoseAngles,
  type Vec2,
} from './proportions';

export interface BodyState {
  canon: BodyAgePreset;
  heads: number;
  build: BodyBuild;
  angles: Required<PoseAngles>;
  showClothes: boolean;
  showRuler: boolean;
}

const W = 560;
const H = 640;
const FIGURE_X_OFFSET = 32; // leave clean space on left/right for head-unit ruler

type DragJoint = 'elbowL' | 'wristL' | 'elbowR' | 'wristR' | 'kneeL' | 'ankleL' | 'kneeR' | 'ankleR' | 'headCenter';

const DRAGGABLE: { id: DragJoint; label: string }[] = [
  { id: 'headCenter', label: 'الرأس والجذع' },
  { id: 'elbowL', label: 'المرفق الأيسر' },
  { id: 'wristL', label: 'الرسغ الأيسر' },
  { id: 'elbowR', label: 'المرفق الأيمن' },
  { id: 'wristR', label: 'الرسغ الأيمن' },
  { id: 'kneeL', label: 'الركبة اليسرى' },
  { id: 'ankleL', label: 'الكاحل الأيسر' },
  { id: 'kneeR', label: 'الركبة اليمنى' },
  { id: 'ankleR', label: 'الكاحل الأيمن' },
];

function angleDownDeg(origin: Vec2, target: Vec2): number {
  const dx = target[0] - origin[0];
  const dy = target[1] - origin[1];
  return (Math.atan2(-dx, dy) * 180) / Math.PI;
}

function wrap180(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a < -180) a += 360;
  return a;
}

interface Props {
  state: BodyState;
  onChange: (updater: (prev: BodyState) => BodyState) => void;
}

export const ProportionsBody: React.FC<Props> = ({ state, onChange }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<DragJoint | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const guide = useMemo(
    () => bodyGuide({ heads: state.heads, age: state.canon, build: state.build }),
    [state.heads, state.canon, state.build],
  );

  const skel = useMemo(
    () => poseSkeleton(state.angles, { heads: state.heads, build: state.build }),
    [state.angles, state.heads, state.build],
  );

  const sx = (nx: number) => FIGURE_X_OFFSET + nx * (W - 140);
  const sy = (ny: number) => ny * H;
  const pt = (id: JointId): Vec2 => [sx(skel.joints[id][0]), sy(skel.joints[id][1])];

  const updateAngle = (patch: Partial<PoseAngles>) => {
    onChange((prev) => ({ ...prev, angles: { ...prev.angles, ...patch } }));
  };

  const applyCanon = (canon: BodyAgePreset) => {
    const found = BODY_CANONS.find((c) => c.id === canon);
    if (!found) return;
    onChange((prev) => ({ ...prev, canon, heads: found.heads }));
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const target: Vec2 = [(px - FIGURE_X_OFFSET) / (W - 140), py / H];
    const j = skel.joints;

    if (dragging === 'headCenter') {
      const a = wrap180(angleDownDeg(j.pelvis, target) - 180);
      updateAngle({ torsoTilt: Math.max(-28, Math.min(28, Math.round(a))) });
    } else if (dragging === 'elbowL') {
      const a = wrap180(angleDownDeg(j.shoulderL, target) - state.angles.torsoTilt);
      updateAngle({ shoulderL: Math.max(-155, Math.min(160, Math.round(a))) });
    } else if (dragging === 'wristL') {
      const world = angleDownDeg(j.elbowL, target);
      const rel = wrap180(world - (state.angles.shoulderL + state.angles.torsoTilt));
      updateAngle({ elbowL: Math.max(-140, Math.min(140, Math.round(rel))) });
    } else if (dragging === 'elbowR') {
      const a = wrap180(angleDownDeg(j.shoulderR, target) - state.angles.torsoTilt);
      updateAngle({ shoulderR: Math.max(-160, Math.min(155, Math.round(a))) });
    } else if (dragging === 'wristR') {
      const world = angleDownDeg(j.elbowR, target);
      const rel = wrap180(world - (state.angles.shoulderR + state.angles.torsoTilt));
      updateAngle({ elbowR: Math.max(-140, Math.min(140, Math.round(rel))) });
    } else if (dragging === 'kneeL') {
      const a = wrap180(angleDownDeg(j.hipL, target));
      updateAngle({ hipL: Math.max(-95, Math.min(95, Math.round(a))) });
    } else if (dragging === 'ankleL') {
      const world = angleDownDeg(j.kneeL, target);
      const rel = wrap180(world - state.angles.hipL);
      updateAngle({ kneeL: Math.max(-125, Math.min(125, Math.round(rel))) });
    } else if (dragging === 'kneeR') {
      const a = wrap180(angleDownDeg(j.hipR, target));
      updateAngle({ hipR: Math.max(-95, Math.min(95, Math.round(a))) });
    } else if (dragging === 'ankleR') {
      const world = angleDownDeg(j.kneeR, target);
      const rel = wrap180(world - state.angles.hipR);
      updateAngle({ kneeR: Math.max(-125, Math.min(125, Math.round(rel))) });
    }
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    downloadSvg(svgRef.current, `body-proportions-${state.heads}heads.svg`);
    setExportNote('تم تنزيل ورقة نسب الجسم بصيغة SVG.');
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await svgToPng(svgRef.current, `body-proportions-${state.heads}heads.png`, 1400, token('--card'));
      setExportNote('تم تنزيل ورقة نسب الجسم بصيغة PNG.');
    } catch {
      setExportNote('تعذّر حفظ PNG؛ جرّب تنزيل SVG.');
    }
  };

  const headPx = guide.headHeight * H;
  const headRx = headPx * 0.34;
  const headRy = headPx * 0.48;
  const limbStroke = Math.max(10, headPx * 0.24);
  const legStroke = Math.max(13, headPx * 0.31);

  // Modest simple clothing tunic polygon (shoulders -> waist -> slightly flared tunic hem below hips)
  const shL = pt('shoulderL');
  const shR = pt('shoulderR');
  const hipL = pt('hipL');
  const hipR = pt('hipR');
  const tunicPath = `M ${shL[0].toFixed(1)} ${shL[1].toFixed(1)} L ${shR[0].toFixed(1)} ${shR[1].toFixed(1)} L ${(hipR[0] + 5).toFixed(1)} ${(hipR[1] + headPx * 0.25).toFixed(1)} L ${(hipL[0] - 5).toFixed(1)} ${(hipL[1] + headPx * 0.25).toFixed(1)} Z`;

  const canonInfo = BODY_CANONS.find((c) => c.id === state.canon) ?? BODY_CANONS[3];

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="وحدات الرأس والبنية (Head Units)">
            <div className="space-y-3">
              <LabChoice
                label="اختر الدليل العمري للجسم"
                value={state.canon}
                onChange={applyCanon}
                options={BODY_CANONS.map((c) => ({ id: c.id, label: c.ar }))}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">{canonInfo.note}</p>

              <LabSlider
                label="الطول بوحدات الرأس"
                value={state.heads}
                min={4}
                max={8.5}
                step={0.5}
                unit="رأس"
                onChange={(heads) => onChange((p) => ({ ...p, heads }))}
              />
              <LabChoice
                label="البنية الجسدية"
                value={state.build}
                onChange={(build) => onChange((p) => ({ ...p, build }))}
                options={[
                  { id: 'slim', label: 'نحيف' },
                  { id: 'average', label: 'متوسط' },
                  { id: 'broad', label: 'عريض الكتفين' },
                ]}
              />

              <div className="flex flex-wrap gap-3 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={state.showClothes}
                    onChange={(e) => onChange((p) => ({ ...p, showClothes: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                  ملابس بسيطة محتشمة
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={state.showRuler}
                    onChange={(e) => onChange((p) => ({ ...p, showRuler: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                  مسطرة وحدات الرأس
                </label>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="تحريك وضعية المانيكان (Pose)">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {POSE_PRESETS.map((p) => (
                  <Button
                    key={p.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onChange((prev) => ({ ...prev, angles: { ...p.angles } }))}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                اسحب أي مفصل على الشكل مباشرة، أو حرّكه بدقة من منزلقات الزوايا أدناه:
              </p>

              <LabSlider
                label="ميل الجذع"
                value={state.angles.torsoTilt}
                min={-28}
                max={28}
                step={2}
                unit="°"
                onChange={(torsoTilt) => updateAngle({ torsoTilt })}
              />
              <LabSlider
                label="الذراع اليمنى (الكتف)"
                value={state.angles.shoulderR}
                min={-155}
                max={155}
                step={4}
                unit="°"
                onChange={(shoulderR) => updateAngle({ shoulderR })}
              />
              <LabSlider
                label="الذراع اليسرى (الكتف)"
                value={state.angles.shoulderL}
                min={-155}
                max={155}
                step={4}
                unit="°"
                onChange={(shoulderL) => updateAngle({ shoulderL })}
              />
              <LabSlider
                label="الساق اليمنى (الورك)"
                value={state.angles.hipR}
                min={-90}
                max={90}
                step={4}
                unit="°"
                onChange={(hipR) => updateAngle({ hipR })}
              />
              <LabSlider
                label="الساق اليسرى (الورك)"
                value={state.angles.hipL}
                min={-90}
                max={90}
                step={4}
                unit="°"
                onChange={(hipL) => updateAngle({ hipL })}
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" size="sm" onClick={handleExportPng} className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  ورقة رسم PNG
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleExportSvg} className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  تنزيل SVG
                </Button>
              </div>
              {exportNote && (
                <p className="text-xs font-bold text-success" role="status" aria-live="polite">
                  {exportNote}
                </p>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="p-3">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`دليل نسب الجسم بطول ${fmt(state.heads, 1)} رأس مع مسطرة وحدات الرأس ومانيكان قابل للتحريك`}
            onPointerMove={onPointerMove}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
            className="mx-auto block h-auto w-full max-w-[560px] select-none rounded-2xl bg-card touch-none"
          >
            {/* Head-unit horizontal lines & stacked head-ovals ruler on the right */}
            {state.showRuler && (
              <g>
                {Array.from({ length: Math.ceil(state.heads) }, (_, i) => {
                  const y0 = sy(guide.topY + i * guide.headHeight);
                  const y1 = Math.min(sy(guide.bottomY), sy(guide.topY + (i + 1) * guide.headHeight));
                  const hSlice = y1 - y0;
                  return (
                    <g key={`hu-${i}`}>
                      <line x1={22} y1={y0} x2={W - 18} y2={y0} className="stroke-border" strokeWidth={1} strokeDasharray="4 4" />
                      {hSlice > 14 && (
                        <>
                          <ellipse
                            cx={W - 52}
                            cy={y0 + hSlice / 2}
                            rx={Math.min(16, headRx * 0.55)}
                            ry={hSlice / 2 - 2}
                            className="fill-primary/10 stroke-primary/50"
                            strokeWidth={1.1}
                          />
                          <text x={W - 22} y={y0 + hSlice / 2 + 4} textAnchor="end" className="fill-muted-foreground text-[10px] font-bold">
                            {i + 1}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}
                <line x1={22} y1={sy(guide.bottomY)} x2={W - 18} y2={sy(guide.bottomY)} className="stroke-foreground/50" strokeWidth={1.5} />

                {/* Landmarks labels on the left */}
                {guide.landmarks.map((lm) => (
                  <g key={lm.id}>
                    <line
                      x1={22}
                      y1={sy(lm.y)}
                      x2={125}
                      y2={sy(lm.y)}
                      style={{ stroke: 'hsl(var(--gold))' }}
                      strokeWidth={1.1}
                      opacity={0.75}
                    />
                    <text x={24} y={sy(lm.y) - 4} className="fill-foreground text-[10px] font-bold">
                      {lm.name}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* Clothed modest silhouette underneath joints */}
            {state.showClothes && (
              <g strokeLinecap="round" strokeLinejoin="round">
                {/* Trousers (legs) */}
                <line x1={pt('hipL')[0]} y1={pt('hipL')[1]} x2={pt('kneeL')[0]} y2={pt('kneeL')[1]} strokeWidth={legStroke * 1.25} style={{ stroke: 'hsl(var(--chart-1))' }} opacity={0.35} />
                <line x1={pt('kneeL')[0]} y1={pt('kneeL')[1]} x2={pt('ankleL')[0]} y2={pt('ankleL')[1]} strokeWidth={legStroke * 1.05} style={{ stroke: 'hsl(var(--chart-1))' }} opacity={0.35} />
                <line x1={pt('hipR')[0]} y1={pt('hipR')[1]} x2={pt('kneeR')[0]} y2={pt('kneeR')[1]} strokeWidth={legStroke * 1.25} style={{ stroke: 'hsl(var(--chart-1))' }} opacity={0.35} />
                <line x1={pt('kneeR')[0]} y1={pt('kneeR')[1]} x2={pt('ankleR')[0]} y2={pt('ankleR')[1]} strokeWidth={legStroke * 1.05} style={{ stroke: 'hsl(var(--chart-1))' }} opacity={0.35} />

                {/* Sleeves */}
                <line x1={shL[0]} y1={shL[1]} x2={pt('elbowL')[0]} y2={pt('elbowL')[1]} strokeWidth={limbStroke * 1.25} style={{ stroke: 'hsl(var(--chart-2))' }} opacity={0.35} />
                <line x1={pt('elbowL')[0]} y1={pt('elbowL')[1]} x2={pt('wristL')[0]} y2={pt('wristL')[1]} strokeWidth={limbStroke * 0.95} style={{ stroke: 'hsl(var(--chart-2))' }} opacity={0.35} />
                <line x1={shR[0]} y1={shR[1]} x2={pt('elbowR')[0]} y2={pt('elbowR')[1]} strokeWidth={limbStroke * 1.25} style={{ stroke: 'hsl(var(--chart-2))' }} opacity={0.35} />
                <line x1={pt('elbowR')[0]} y1={pt('elbowR')[1]} x2={pt('wristR')[0]} y2={pt('wristR')[1]} strokeWidth={limbStroke * 0.95} style={{ stroke: 'hsl(var(--chart-2))' }} opacity={0.35} />

                {/* Modest tunic / shirt block */}
                <path d={tunicPath} style={{ fill: 'hsl(var(--chart-2))' }} fillOpacity={0.28} className="stroke-foreground/60" strokeWidth={1.6} />
              </g>
            )}

            {/* Mannequin skeleton lines */}
            <g className="stroke-foreground" strokeWidth={2.4} strokeLinecap="round">
              {skel.bones.map(([a, b], i) => {
                const pa = pt(a);
                const pb = pt(b);
                return <line key={i} x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} />;
              })}
            </g>

            {/* Simple stylized head oval */}
            <g transform={`translate(${pt('headCenter')[0]}, ${pt('headCenter')[1]}) rotate(${state.angles.torsoTilt + state.angles.headTilt})`}>
              <ellipse cx={0} cy={0} rx={headRx} ry={headRy} className="fill-card stroke-foreground" strokeWidth={2.2} />
              <line x1={-headRx * 0.7} y1={0} x2={headRx * 0.7} y2={0} className="stroke-primary/60" strokeWidth={1.1} />
              <line x1={0} y1={-headRy * 0.8} x2={0} y2={headRy * 0.8} style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={1.1} />
            </g>

            {/* Simple shoes at ankles */}
            {(['ankleL', 'ankleR'] as JointId[]).map((aid) => {
              const p = pt(aid);
              return <ellipse key={aid} cx={p[0]} cy={p[1] + 5} rx={11} ry={5} className="fill-foreground/65" />;
            })}

            {/* Draggable joint handles */}
            {DRAGGABLE.map((d) => {
              const p = pt(d.id);
              const isHead = d.id === 'headCenter';
              return (
                <circle
                  key={d.id}
                  cx={p[0]}
                  cy={p[1]}
                  r={isHead ? 7 : 6.5}
                  style={{ fill: dragging === d.id ? 'hsl(var(--gold))' : 'hsl(var(--primary))' }}
                  className="cursor-grab stroke-card active:cursor-grabbing"
                  strokeWidth={2}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    svgRef.current?.setPointerCapture(e.pointerId);
                    setDragging(d.id);
                  }}
                >
                  <title>{d.label} (اسحب للتحريك)</title>
                </circle>
              );
            })}

            <text x={W / 2} y={H - 10} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
              اسحب النقاط الزرقاء لتحريك المفاصل · أدلة تعليمية تقريبية وتتنوع نسب البشر الحقيقيين
            </text>
          </svg>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'عدد وحدات الرأس', value: fmt(state.heads, 1) },
              { label: 'منتصف الجسم (وحدة)', value: fmt(state.heads / 2, 1), tone: 'gold' },
              { label: 'عرض الكتفين (وحدة)', value: fmt((guide.shoulderHalfW * 2) / guide.headHeight, 1), tone: 'success' },
              { label: 'ميل الجذع', value: `${state.angles.torsoTilt}°`, tone: 'warning' },
            ]}
          />
          <LabLaw
            title="دليل وحدات الرأس (Teaching Canons)"
            formulas={[
              '1 yr ≈ 4 heads',
              '7 yrs ≈ 6 heads',
              'Adult ≈ 7.5 heads',
              'Idealised = 8 heads',
            ]}
            note={guide.note}
          />
        </>
      }
    />
  );
};
