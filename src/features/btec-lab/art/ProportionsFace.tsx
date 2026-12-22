import React, { useMemo, useRef, useState } from 'react';
import { Download, ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabSlider, token } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import { readImage } from '../shared/imageFile';
import {
  EXPRESSIONS,
  FACE_CONSTRUCTION_STEPS,
  faceGuide,
  type AgeGroup,
  type ExpressionId,
  type FaceSliders,
  type FaceView,
  type Vec2,
} from './proportions';

export interface FaceState {
  age: AgeGroup;
  view: FaceView;
  step: number;
  expression: ExpressionId;
  sliders: Required<FaceSliders>;
  showGuides: boolean;
}

const SIZE = 520;
const pt = (v: Vec2) => `${(v[0] * SIZE).toFixed(1)},${(v[1] * SIZE).toFixed(1)}`;
const poly = (pts: Vec2[]) => pts.map(pt).join(' ');
const smoothClosedPath = (pts: Vec2[]) => {
  if (pts.length < 3) return '';
  const n = pts.length;
  const mid = (a: Vec2, b: Vec2): Vec2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[n - 1], pts[0]);
  let d = `M ${(start[0] * SIZE).toFixed(1)} ${(start[1] * SIZE).toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += ` Q ${(p[0] * SIZE).toFixed(1)} ${(p[1] * SIZE).toFixed(1)} ${(m[0] * SIZE).toFixed(1)} ${(m[1] * SIZE).toFixed(1)}`;
  }
  return d + ' Z';
};
const quadPath = ([a, b, c]: [Vec2, Vec2, Vec2]) =>
  `M ${(a[0] * SIZE).toFixed(1)} ${(a[1] * SIZE).toFixed(1)} Q ${(b[0] * SIZE).toFixed(1)} ${(b[1] * SIZE).toFixed(1)} ${(c[0] * SIZE).toFixed(1)} ${(c[1] * SIZE).toFixed(1)}`;

interface Props {
  state: FaceState;
  onChange: (updater: (prev: FaceState) => FaceState) => void;
}

export const ProportionsFace: React.FC<Props> = ({ state, onChange }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Local photo overlay — stays strictly in memory on this device, never stored in localStorage
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoOpacity, setPhotoOpacity] = useState(0.55);
  const [photoScale, setPhotoScale] = useState(1);
  const [photoOffsetY, setPhotoOffsetY] = useState(0);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const guide = useMemo(
    () => faceGuide({ age: state.age, view: state.view, ...state.sliders }),
    [state.age, state.view, state.sliders],
  );

  const { features, lines } = guide;
  const visibleLines = state.showGuides ? lines.filter((l) => l.step <= state.step) : [];

  const updateSlider = (patch: Partial<FaceSliders>) => {
    onChange((prev) => ({ ...prev, sliders: { ...prev.sliders, ...patch } }));
  };

  const pickExpression = (id: ExpressionId) => {
    const exp = EXPRESSIONS.find((e) => e.id === id);
    if (!exp) return;
    onChange((prev) => ({
      ...prev,
      expression: id,
      sliders: {
        ...prev.sliders,
        browHeight: exp.browHeight,
        browTilt: exp.browTilt,
        eyeOpen: exp.eyeOpen,
        mouthCurve: exp.mouthCurve,
        mouthOpen: exp.mouthOpen,
      },
    }));
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    try {
      const canvas = await readImage(file, 900);
      setPhotoUrl(canvas.toDataURL('image/jpeg', 0.85));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'تعذّر فتح الصورة.');
    }
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    downloadSvg(svgRef.current, `face-proportions-${state.age}-${state.view}.svg`);
    setExportNote('تم تنزيل ورقة نسب الوجه بصيغة SVG.');
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await svgToPng(svgRef.current, `face-proportions-${state.age}-${state.view}.png`, 1400, token('--card'));
      setExportNote('تم تنزيل ورقة نسب الوجه بصيغة PNG للطباعة.');
    } catch {
      setExportNote('تعذّر حفظ PNG؛ جرّب تنزيل SVG.');
    }
  };

  const activeStepInfo = FACE_CONSTRUCTION_STEPS[state.step - 1] ?? FACE_CONSTRUCTION_STEPS[5];
  const activeExpInfo = EXPRESSIONS.find((e) => e.id === state.expression) ?? EXPRESSIONS[0];

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="العمر والزاوية وخطوات البناء">
            <div className="space-y-3">
              <LabChoice
                label="الفئة العمرية للوجه"
                value={state.age}
                onChange={(age) => onChange((p) => ({ ...p, age }))}
                options={[
                  { id: 'child', label: 'طفل' },
                  { id: 'teen', label: 'مراهق' },
                  { id: 'adult', label: 'بالغ' },
                ]}
              />
              <LabChoice
                label="زاوية النظر للوجه"
                value={state.view}
                onChange={(view) => onChange((p) => ({ ...p, view }))}
                options={[
                  { id: 'front', label: 'أمامي (Front)' },
                  { id: 'threeQuarter', label: 'ثلاثة أرباع (3/4)' },
                  { id: 'side', label: 'جانبي (Profile)' },
                ]}
              />

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">خطوات بناء الوجه (1 إلى 6)</div>
                <div className="flex flex-wrap gap-1.5">
                  {FACE_CONSTRUCTION_STEPS.map((s) => (
                    <Button
                      key={s.step}
                      type="button"
                      size="sm"
                      variant={state.step === s.step ? 'default' : 'outline'}
                      onClick={() => onChange((p) => ({ ...p, step: s.step }))}
                    >
                      {s.step}
                    </Button>
                  ))}
                </div>
                <div className="rounded-2xl border border-border bg-accent/40 p-2.5 text-xs leading-relaxed">
                  <div className="font-black text-foreground">{activeStepInfo.title}</div>
                  <p className="mt-0.5 text-muted-foreground">{activeStepInfo.desc}</p>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={state.showGuides}
                  onChange={(e) => onChange((p) => ({ ...p, showGuides: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                إظهار خطوط النسب والإرشاد
              </label>
            </div>
          </LabPanel>

          <LabPanel title="التعابير الثمانية (8 Expressions)">
            <div className="space-y-3">
              <LabChoice
                label="اختر تعبير الوجه"
                value={state.expression}
                onChange={pickExpression}
                options={EXPRESSIONS.map((e) => ({ id: e.id, label: e.ar }))}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">{activeExpInfo.note}</p>

              <LabSlider
                label="ارتفاع الحاجبين"
                value={Math.round(state.sliders.browHeight * 100)}
                min={-100}
                max={100}
                step={5}
                onChange={(v) => updateSlider({ browHeight: v / 100 })}
              />
              <LabSlider
                label="ميل الحاجبين (غضب ← حزن)"
                value={Math.round(state.sliders.browTilt * 100)}
                min={-100}
                max={100}
                step={5}
                onChange={(v) => updateSlider({ browTilt: v / 100 })}
              />
              <LabSlider
                label="انفتاح العينين"
                value={Math.round(state.sliders.eyeOpen * 100)}
                min={35}
                max={135}
                step={5}
                unit="%"
                onChange={(v) => updateSlider({ eyeOpen: v / 100 })}
              />
              <LabSlider
                label="انحناء الفم (عبوس ← ابتسامة)"
                value={Math.round(state.sliders.mouthCurve * 100)}
                min={-100}
                max={100}
                step={5}
                onChange={(v) => updateSlider({ mouthCurve: v / 100 })}
              />
              <LabSlider
                label="انفتاح الفم"
                value={Math.round(state.sliders.mouthOpen * 100)}
                min={0}
                max={100}
                step={5}
                unit="%"
                onChange={(v) => updateSlider({ mouthOpen: v / 100 })}
              />
            </div>
          </LabPanel>

          <LabPanel title="تنويع ملامح الوجه">
            <div className="space-y-2.5">
              <LabSlider
                label="عرض الوجه"
                value={Math.round(state.sliders.faceWidth * 100)}
                min={80}
                max={120}
                step={2}
                unit="%"
                onChange={(v) => updateSlider({ faceWidth: v / 100 })}
              />
              <LabSlider
                label="عرض الفك"
                value={Math.round(state.sliders.jawWidth * 100)}
                min={75}
                max={120}
                step={2}
                unit="%"
                onChange={(v) => updateSlider({ jawWidth: v / 100 })}
              />
              <LabSlider
                label="حجم العين"
                value={Math.round(state.sliders.eyeSize * 100)}
                min={75}
                max={130}
                step={2}
                unit="%"
                onChange={(v) => updateSlider({ eyeSize: v / 100 })}
              />
              <LabSlider
                label="طول الأنف"
                value={Math.round(state.sliders.noseLength * 100)}
                min={80}
                max={120}
                step={2}
                unit="%"
                onChange={(v) => updateSlider({ noseLength: v / 100 })}
              />
              <LabSlider
                label="عرض الفم"
                value={Math.round(state.sliders.mouthWidth * 100)}
                min={75}
                max={125}
                step={2}
                unit="%"
                onChange={(v) => updateSlider({ mouthWidth: v / 100 })}
              />
            </div>
          </LabPanel>

          <LabPanel title="مقارنة فوق صورتك أو تصدير ورقة رسم">
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                يمكنك اختيار صورة من جهازك لمقارنة خطوط النسب فوقها؛ تبقى الصورة على جهازك فقط ولا تُرفع أبدا.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoPick}
                className="sr-only"
                aria-label="اختر صورة محلية لعرض خطوط النسب فوقها"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()} className="gap-1.5">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {photoUrl ? 'غيّر الصورة' : 'اختر صورة محلية'}
                </Button>
                {photoUrl && (
                  <Button type="button" size="sm" variant="outline" onClick={() => setPhotoUrl(null)} className="gap-1.5 text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                    أزل الصورة
                  </Button>
                )}
              </div>
              {photoError && (
                <p className="text-xs font-bold text-destructive" role="alert">
                  {photoError}
                </p>
              )}
              {photoUrl && (
                <div className="space-y-2 rounded-2xl border border-border bg-background/60 p-3">
                  <LabSlider
                    label="شفافية الصورة"
                    value={Math.round(photoOpacity * 100)}
                    min={15}
                    max={95}
                    step={5}
                    unit="%"
                    onChange={(v) => setPhotoOpacity(v / 100)}
                  />
                  <LabSlider
                    label="تكبير الصورة"
                    value={Math.round(photoScale * 100)}
                    min={60}
                    max={150}
                    step={5}
                    unit="%"
                    onChange={(v) => setPhotoScale(v / 100)}
                  />
                  <LabSlider
                    label="إزاحة الصورة عموديا"
                    value={photoOffsetY}
                    min={-80}
                    max={80}
                    step={4}
                    unit="بكسل"
                    onChange={setPhotoOffsetY}
                  />
                </div>
              )}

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
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label={`دليل نسب الوجه لـ${state.age === 'child' ? 'طفل' : state.age === 'teen' ? 'مراهق' : 'بالغ'} بزاوية ${state.view === 'front' ? 'أمامية' : state.view === 'threeQuarter' ? 'ثلاثة أرباع' : 'جانبية'} وتعبير ${activeExpInfo.ar}`}
            className="mx-auto block h-auto w-full max-w-[520px] rounded-2xl bg-card"
          >
            {/* Optional student photo underneath — guide lines only mode when photo active */}
            {photoUrl && (
              <image
                href={photoUrl}
                x={SIZE / 2 - (SIZE * photoScale) / 2}
                y={SIZE / 2 - (SIZE * photoScale) / 2 + photoOffsetY}
                width={SIZE * photoScale}
                height={SIZE * photoScale}
                preserveAspectRatio="xMidYMid slice"
                opacity={photoOpacity}
              />
            )}

            {/* Construction guide lines */}
            {visibleLines.map((l) => (
              <g key={l.id}>
                <line
                  x1={l.x1 * SIZE}
                  y1={l.y1 * SIZE}
                  x2={l.x2 * SIZE}
                  y2={l.y2 * SIZE}
                  strokeWidth={l.id === 'eyes' || l.id === 'center' ? 1.6 : 1.1}
                  strokeDasharray={l.dashed ? '5 4' : undefined}
                  style={{
                    stroke:
                      l.id === 'eyes'
                        ? 'hsl(var(--primary))'
                        : l.id === 'center'
                          ? 'hsl(var(--gold))'
                          : 'hsl(var(--chart-2))',
                  }}
                  opacity={0.78}
                />
                {l.id !== 'center' && (
                  <text
                    x={l.x2 * SIZE + 4}
                    y={l.y2 * SIZE + 3.5}
                    className="fill-muted-foreground text-[10px] font-bold"
                  >
                    {l.label}
                  </text>
                )}
              </g>
            ))}

            {/* When student photo is loaded, show ONLY guide lines + oval reference so it's a clean overlay */}
            {!photoUrl && (
              <g strokeLinecap="round" strokeLinejoin="round">
                {/* Step 1: Cranium circle (dashed) + head oval */}
                <ellipse
                  cx={features.craniumCx * SIZE}
                  cy={features.craniumCy * SIZE}
                  rx={features.craniumRx * SIZE}
                  ry={features.craniumRy * SIZE}
                  fill="none"
                  className="stroke-muted-foreground"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  opacity={0.55}
                />
                <path
                  d={smoothClosedPath(features.headOutlinePoints)}
                  className="fill-primary/5 stroke-foreground"
                  strokeWidth={2.2}
                />

                {/* Step 3: Eyes and Eyebrows */}
                {state.step >= 3 &&
                  features.eyes.map((eye, idx) => (
                    <g key={`eye-${idx}`}>
                      <ellipse
                        cx={eye.cx * SIZE}
                        cy={eye.cy * SIZE}
                        rx={eye.rx * SIZE}
                        ry={eye.ry * SIZE}
                        className="fill-card stroke-foreground"
                        strokeWidth={1.8}
                      />
                      <circle
                        cx={eye.pupilX * SIZE}
                        cy={eye.pupilY * SIZE}
                        r={Math.max(2.5, eye.pupilR * SIZE)}
                        className="fill-foreground"
                      />
                      <path
                        d={quadPath(eye.brow)}
                        fill="none"
                        className="stroke-foreground"
                        strokeWidth={2.6}
                      />
                    </g>
                  ))}

                {/* Step 4: Simple clean nose line */}
                {state.step >= 4 && (
                  <polyline
                    points={poly(features.nosePoints)}
                    fill="none"
                    className="stroke-foreground"
                    strokeWidth={1.8}
                  />
                )}

                {/* Step 5: Mouth */}
                {state.step >= 5 && (
                  <g>
                    {features.mouthOpenAmt > 0.08 && (
                      <path
                        d={`${quadPath(features.mouthUpper)} L ${(features.mouthLower[2][0] * SIZE).toFixed(1)} ${(features.mouthLower[2][1] * SIZE).toFixed(1)} Q ${(features.mouthLower[1][0] * SIZE).toFixed(1)} ${(features.mouthLower[1][1] * SIZE).toFixed(1)} ${(features.mouthLower[0][0] * SIZE).toFixed(1)} ${(features.mouthLower[0][1] * SIZE).toFixed(1)} Z`}
                        className="fill-foreground/15"
                      />
                    )}
                    <path d={quadPath(features.mouthUpper)} fill="none" className="stroke-foreground" strokeWidth={1.9} />
                    <path d={quadPath(features.mouthLower)} fill="none" className="stroke-foreground" strokeWidth={1.6} />
                  </g>
                )}

                {/* Step 6: Ears & neck */}
                {state.step >= 6 && (
                  <g>
                    {features.ears.map((ear, idx) => {
                      const dir = ear.side === 'left' ? -1 : 1;
                      const x = ear.x * SIZE;
                      const topY = ear.topY * SIZE;
                      const botY = ear.botY * SIZE;
                      const w = ear.width * SIZE * dir;
                      return (
                        <path
                          key={`ear-${idx}`}
                          d={`M ${x} ${topY} C ${x + w} ${topY}, ${x + w} ${botY}, ${x} ${botY}`}
                          fill="none"
                          className="stroke-foreground"
                          strokeWidth={1.8}
                        />
                      );
                    })}
                    <polyline
                      points={`${pt(features.neckPoints[0])} ${pt(features.neckPoints[1])}`}
                      fill="none"
                      className="stroke-foreground/80"
                      strokeWidth={1.8}
                    />
                    <polyline
                      points={`${pt(features.neckPoints[2])} ${pt(features.neckPoints[3])}`}
                      fill="none"
                      className="stroke-foreground/80"
                      strokeWidth={1.8}
                    />
                  </g>
                )}
              </g>
            )}

            {/* Five-eye width ruler on front view when guides enabled */}
            {state.showGuides && state.view === 'front' && state.step >= 3 && (
              <g opacity={0.75}>
                {Array.from({ length: 6 }, (_, i) => {
                  const x = (features.headLeftX + ((features.headRightX - features.headLeftX) * i) / 5) * SIZE;
                  return (
                    <line
                      key={i}
                      x1={x}
                      y1={(features.eyeLineY - 0.04) * SIZE}
                      x2={x}
                      y2={(features.eyeLineY + 0.04) * SIZE}
                      strokeWidth={1}
                      strokeDasharray="2 2"
                      className="stroke-primary"
                    />
                  );
                })}
              </g>
            )}
          </svg>
        </div>
      }
      footer={
        <LabLaw
          title="قواعد نسب الوجه التعليمية (Face Proportion Guide)"
          formulas={[
            'Eye Line ≈ 1/2 Head Height (Adult)',
            'Face Width ≈ 5 Eye Widths',
            'Ears ≈ Brow Line → Nose Base',
          ]}
          note="هذه الخطوط نقطة انطلاق تعليمية تساعد على ضبط التوازن. ملامح الناس الحقيقيين تتنوّع بجمال في شكل العين والأنف والفك."
        />
      }
    />
  );
};
