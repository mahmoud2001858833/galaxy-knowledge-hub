import React, { useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, token } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import { HAND_STEPS } from './proportions';

export const ProportionsHand: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [step, setStep] = useState(5);
  const [side, setSide] = useState<'palm' | 'back'>('palm');
  const [showLabels, setShowLabels] = useState(true);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const info = HAND_STEPS[step - 1] ?? HAND_STEPS[4];

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    downloadSvg(svgRef.current, `hand-construction-step${step}.svg`);
    setExportNote('تم تنزيل ورقة بناء اليد بصيغة SVG.');
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await svgToPng(svgRef.current, `hand-construction-step${step}.png`, 1400, token('--card'));
      setExportNote('تم تنزيل ورقة بناء اليد بصيغة PNG.');
    } catch {
      setExportNote('تعذّر حفظ PNG؛ جرّب SVG.');
    }
  };

  // Finger geometry in 520×520 canvas (palm block y=260..410, middle finger tip y=108 -> length ≈ palm!)
  const fingers = [
    { name: 'السبابة', base: [198, 258], j1: [188, 200], j2: [182, 162], tip: [178, 132], w: 22 },
    { name: 'الوسطى', base: [242, 248], j1: [242, 186], j2: [242, 142], tip: [242, 108], w: 23 },
    { name: 'البنصر', base: [286, 256], j1: [294, 198], j2: [299, 158], tip: [302, 128], w: 21 },
    { name: 'الخنصر', base: [324, 274], j1: [338, 228], j2: [347, 198], tip: [353, 174], w: 18 },
  ];

  const flipTransform = side === 'back' ? 'translate(520, 0) scale(-1, 1)' : undefined;

  return (
    <LabLayout
      controls={
        <LabPanel title="بناء اليد في 5 خطوات">
          <div className="space-y-4">
            <LabChoice
              label="جانب اليد"
              value={side}
              onChange={setSide}
              options={[
                { id: 'palm', label: 'راحة اليد (أمامي)' },
                { id: 'back', label: 'ظهر اليد (خلفي)' },
              ]}
            />

            <div className="space-y-2">
              <div className="text-xs font-bold text-muted-foreground">اختر الخطوة</div>
              <div className="flex flex-wrap gap-1.5">
                {HAND_STEPS.map((s) => (
                  <Button
                    key={s.step}
                    type="button"
                    size="sm"
                    variant={step === s.step ? 'default' : 'outline'}
                    onClick={() => setStep(s.step)}
                  >
                    خطوة {s.step}
                  </Button>
                ))}
              </div>
              <div className="rounded-2xl border border-border bg-accent/40 p-3 text-xs leading-relaxed">
                <div className="mb-1 flex items-center justify-between font-black text-foreground">
                  <span>{info.title}</span>
                  <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                    {info.en}
                  </span>
                </div>
                <p className="text-muted-foreground">{info.desc}</p>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              إظهار قياسات النسب والأقواس
            </label>

            <div className="flex flex-wrap gap-2">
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
      }
      stage={
        <div className="p-3">
          <svg
            ref={svgRef}
            viewBox="0 0 520 520"
            role="img"
            aria-label={`بناء اليد من أشكال هندسية بسيطة، الخطوة ${step} من 5: ${info.title}`}
            className="mx-auto block h-auto w-full max-w-[520px] rounded-2xl bg-card"
          >
            {/* Proportions vertical ruler (palm ≈ middle finger) */}
            {showLabels && (
              <g className="stroke-primary/60" strokeWidth={1.3}>
                <line x1={68} y1={108} x2={68} y2={248} />
                <line x1={60} y1={108} x2={76} y2={108} />
                <line x1={60} y1={248} x2={76} y2={248} />
                <line x1={68} y1={248} x2={68} y2={402} style={{ stroke: 'hsl(var(--gold))' }} />
                <line x1={60} y1={402} x2={76} y2={402} style={{ stroke: 'hsl(var(--gold))' }} />
                <text x={54} y={182} textAnchor="end" className="fill-primary stroke-none text-[11px] font-bold">
                  طول الوسطى
                </text>
                <text x={54} y={330} textAnchor="end" className="stroke-none text-[11px] font-bold" style={{ fill: 'hsl(var(--gold))' }}>
                  طول الكف
                </text>
                <text x={68} y={425} textAnchor="middle" className="fill-muted-foreground stroke-none text-[10px] font-bold">
                  متقاربان (1 : 1)
                </text>
              </g>
            )}

            <g transform={flipTransform} strokeLinecap="round" strokeLinejoin="round">
              {/* Step 1: Wrist rectangle + Palm pentagon */}
              <rect
                x={204}
                y={402}
                width={104}
                height={76}
                rx={12}
                className="fill-muted/40 stroke-foreground/70"
                strokeWidth={1.6}
                strokeDasharray={step >= 5 ? '4 4' : undefined}
              />
              <polygon
                points="196,402 184,264 242,246 334,274 316,402"
                className={step >= 5 ? 'fill-primary/10 stroke-muted-foreground' : 'fill-primary/15 stroke-primary'}
                strokeWidth={step >= 5 ? 1.3 : 2.2}
                strokeDasharray={step >= 5 ? '5 4' : undefined}
              />

              {/* Step 2: Thumb wedge triangle + Knuckle arc */}
              {step >= 2 && (
                <g>
                  <polygon
                    points="196,396 144,328 186,288"
                    className="fill-gold/15 stroke-gold"
                    strokeWidth={1.8}
                    strokeDasharray={step >= 5 ? '4 4' : undefined}
                  />
                  <path
                    d="M 180 264 Q 246 234 336 276"
                    fill="none"
                    style={{ stroke: 'hsl(var(--chart-2))' }}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                </g>
              )}

              {/* Step 3: Finger center rays + Thumb ray + fingertip arc */}
              {step >= 3 && (
                <g>
                  {fingers.map((f) => (
                    <line
                      key={f.name}
                      x1={f.base[0]}
                      y1={f.base[1]}
                      x2={f.tip[0]}
                      y2={f.tip[1]}
                      className="stroke-primary"
                      strokeWidth={step >= 5 ? 1.2 : 2.2}
                      strokeDasharray={step >= 5 ? '3 3' : undefined}
                    />
                  ))}
                  {/* Thumb axis */}
                  <line
                    x1={144}
                    y1={328}
                    x2={106}
                    y2={244}
                    style={{ stroke: 'hsl(var(--gold))' }}
                    strokeWidth={step >= 5 ? 1.2 : 2.2}
                    strokeDasharray={step >= 5 ? '3 3' : undefined}
                  />
                  {/* Fingertip envelope arc */}
                  <path
                    d="M 174 132 Q 245 90 356 174"
                    fill="none"
                    style={{ stroke: 'hsl(var(--chart-5))' }}
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                </g>
              )}

              {/* Step 4: Joint circles & parallel phalange arcs */}
              {step >= 4 && (
                <g>
                  <path d="M 184 202 Q 246 172 342 228" fill="none" style={{ stroke: 'hsl(var(--chart-2))' }} strokeWidth={1.3} strokeDasharray="4 4" />
                  <path d="M 178 164 Q 245 130 350 198" fill="none" style={{ stroke: 'hsl(var(--chart-2))' }} strokeWidth={1.3} strokeDasharray="4 4" />
                  {fingers.map((f) => (
                    <g key={`j-${f.name}`} style={{ fill: 'hsl(var(--chart-2))' }}>
                      <circle cx={f.base[0]} cy={f.base[1]} r={4} />
                      <circle cx={f.j1[0]} cy={f.j1[1]} r={3.5} />
                      <circle cx={f.j2[0]} cy={f.j2[1]} r={3} />
                    </g>
                  ))}
                  <circle cx={144} cy={328} r={4} style={{ fill: 'hsl(var(--gold))' }} />
                  <circle cx={124} cy={284} r={3.5} style={{ fill: 'hsl(var(--gold))' }} />
                </g>
              )}

              {/* Step 5: Clean cylindrical fingers + palm contour */}
              {step >= 5 && (
                <g>
                  {fingers.map((f) => (
                    <line
                      key={`cyl-${f.name}`}
                      x1={f.base[0]}
                      y1={f.base[1]}
                      x2={f.tip[0]}
                      y2={f.tip[1]}
                      strokeWidth={f.w}
                      className="stroke-primary/15"
                    />
                  ))}
                  {fingers.map((f) => (
                    <line
                      key={`out-${f.name}`}
                      x1={f.base[0]}
                      y1={f.base[1]}
                      x2={f.tip[0]}
                      y2={f.tip[1]}
                      strokeWidth={f.w - 3}
                      className="stroke-card"
                    />
                  ))}
                  {/* Outer clean silhouette contour */}
                  <path
                    d="M 206 472 L 204 402 C 176 382, 152 356, 134 328 L 100 250 C 94 236, 114 226, 125 240 L 160 294 L 182 284 L 166 134 C 165 118, 189 116, 192 132 L 208 248 L 228 246 L 230 110 C 231 94, 255 94, 256 110 L 258 246 L 274 250 L 290 130 C 293 114, 315 118, 313 134 L 298 260 L 314 268 L 343 174 C 348 160, 366 166, 362 182 L 334 282 L 320 402 L 308 472"
                    fill="none"
                    className="stroke-foreground"
                    strokeWidth={2.4}
                  />
                  {/* Palm creases or dorsal tendon lines */}
                  {side === 'palm' ? (
                    <g className="stroke-foreground/50" strokeWidth={1.3} fill="none">
                      <path d="M 202 318 Q 254 310 318 300" />
                      <path d="M 196 322 Q 238 352 246 392" />
                    </g>
                  ) : (
                    <g className="stroke-foreground/45" strokeWidth={1.2} fill="none">
                      <line x1={256} y1={386} x2={242} y2={264} />
                      <line x1={268} y1={386} x2={286} y2={270} />
                      <line x1={244} y1={386} x2={200} y2={272} />
                    </g>
                  )}
                </g>
              )}
            </g>
          </svg>
        </div>
      }
      footer={
        <LabLaw
          title="مفتاح رسم اليد بسهولة"
          formulas={['Middle Finger ≈ Palm Length', 'Knuckles + Joints follow curved arcs']}
          note="لا تبدأ برسم الأصابع منفردة؛ اجمع الكف أولا في شكل هندسي بسيط، ثم قسّم الأصابع على أقواس متدرّجة."
        />
      }
    />
  );
};
