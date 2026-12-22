import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import {
  CONSTRUCTIONS,
  rosette,
  steps,
  type ConstructionElement,
  type ConstructionKind,
} from './islamic-geometry';

const ROLE_STROKE: Record<ConstructionElement['role'], string> = {
  guide: 'hsl(var(--muted-foreground))',
  active: 'hsl(var(--primary))',
  final: 'hsl(var(--gold))',
};

const IslamicPatternConstructions: React.FC = () => {
  const [kind, setKind] = useState<ConstructionKind>('octagram');
  const [stepIdx, setStepIdx] = useState(0);
  const [showRosetteDemo, setShowRosetteDemo] = useState(false);
  const [rosetteFolds, setRosetteFolds] = useState(12);
  const [rosetteAngle, setRosetteAngle] = useState(60);

  const stepList = useMemo(() => steps(kind), [kind]);
  const safeIdx = Math.min(stepIdx, stepList.length - 1);
  const current = stepList[safeIdx];
  const info = CONSTRUCTIONS.find((c) => c.id === kind)!;

  const rosetteSegs = useMemo(
    () => rosette(rosetteFolds, { cx: 200, cy: 200, radius: 155, angleDeg: rosetteAngle }),
    [rosetteFolds, rosetteAngle],
  );

  const selectKind = (next: ConstructionKind) => {
    setKind(next);
    setStepIdx(0);
    setShowRosetteDemo(false);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="space-y-4">
        <LabPanel title="اختر البناء الهندسي (Compass & Straightedge)">
          <div className="space-y-3">
            <LabChoice
              label="نوع البناء الهندسي"
              value={kind}
              onChange={selectKind}
              options={CONSTRUCTIONS.map((c) => ({ id: c.id, label: c.name }))}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {info.summary}{' '}
              <span className="font-mono text-[11px]" dir="ltr">({info.en})</span>
            </p>
          </div>
        </LabPanel>

        <LabPanel title={`الخطوة ${current.step} من ${stepList.length}: ${current.title}`}>
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-foreground" aria-live="polite">
              {current.instruction}
            </p>

            {/* Step progress buttons */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="الانتقال إلى خطوة محددة">
              {stepList.map((s, i) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => {
                    setShowRosetteDemo(false);
                    setStepIdx(i);
                  }}
                  aria-current={i === safeIdx && !showRosetteDemo ? 'step' : undefined}
                  className={`h-8 w-8 rounded-full border text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    i === safeIdx && !showRosetteDemo
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : i < safeIdx
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {s.step}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safeIdx === 0}
                onClick={() => {
                  setShowRosetteDemo(false);
                  setStepIdx((i) => Math.max(0, i - 1));
                }}
                className="gap-1.5"
              >
                <ChevronRight className="h-4 w-4" />
                الخطوة السابقة
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={safeIdx >= stepList.length - 1}
                onClick={() => {
                  setShowRosetteDemo(false);
                  setStepIdx((i) => Math.min(stepList.length - 1, i + 1));
                }}
                className="gap-1.5"
              >
                الخطوة التالية
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </LabPanel>

        <LabPanel title="مختبر الوردة النجمية (Rosette)">
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              جرّب تغيير عدد البتلات وزاوية التماس لبناء وردة نجمية منتظمة بأي رتبة تماثل.
            </p>
            <LabSlider label="عدد البتلات" value={rosetteFolds} min={6} max={18} step={1} onChange={(v) => { setRosetteFolds(v); setShowRosetteDemo(true); }} />
            <LabSlider label="زاوية الرؤوس" value={rosetteAngle} min={25} max={80} step={1} unit="°" onChange={(v) => { setRosetteAngle(v); setShowRosetteDemo(true); }} />
            <Button
              type="button"
              variant={showRosetteDemo ? 'default' : 'outline'}
              size="sm"
              className="gap-2"
              onClick={() => setShowRosetteDemo((s) => !s)}
            >
              <Compass className="h-4 w-4" />
              {showRosetteDemo ? 'العودة إلى خطوات البناء' : 'اعرض الوردة النجمية'}
            </Button>
          </div>
        </LabPanel>
      </div>

      <div className="rounded-3xl border border-border bg-background p-4 shadow-inner">
        {showRosetteDemo ? (
          <svg
            viewBox="0 0 400 400"
            className="mx-auto block h-auto w-full max-w-[520px]"
            role="img"
            aria-label={`وردة نجمية ذات ${rosetteFolds} بتلة بزاوية ${rosetteAngle} درجة`}
          >
            <circle cx={200} cy={200} r={155} fill="none" className="stroke-border" strokeDasharray="5 5" strokeWidth={1.2} />
            <circle cx={200} cy={200} r={3} className="fill-muted-foreground" />
            {rosetteSegs.map((s, i) => (
              <line
                key={i}
                x1={s.x1}
                y1={s.y1}
                x2={s.x2}
                y2={s.y2}
                style={{ stroke: i % 6 < 2 ? 'hsl(var(--primary))' : 'hsl(var(--gold))' }}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            ))}
          </svg>
        ) : (
          <svg
            viewBox="0 0 400 400"
            className="mx-auto block h-auto w-full max-w-[520px]"
            role="img"
            aria-label={`رسم البناء الهندسي: ${info.name}، الخطوة ${current.step}: ${current.title}`}
          >
            {current.elements.map((el, i) => {
              const stroke = ROLE_STROKE[el.role];
              const isGuide = el.role === 'guide';
              if (el.type === 'circle') {
                return (
                  <circle
                    key={i}
                    cx={el.cx}
                    cy={el.cy}
                    r={el.r}
                    fill="none"
                    style={{ stroke }}
                    strokeWidth={isGuide ? 1.2 : 2.5}
                    strokeDasharray={isGuide ? '4 4' : undefined}
                    strokeOpacity={isGuide ? 0.55 : 1}
                  />
                );
              }
              if (el.type === 'line') {
                return (
                  <line
                    key={i}
                    x1={el.x1}
                    y1={el.y1}
                    x2={el.x2}
                    y2={el.y2}
                    style={{ stroke }}
                    strokeWidth={isGuide ? 1.2 : 2.6}
                    strokeDasharray={isGuide ? '4 4' : undefined}
                    strokeOpacity={isGuide ? 0.55 : 1}
                    strokeLinecap="round"
                  />
                );
              }
              if (el.type === 'polygon') {
                return (
                  <polygon
                    key={i}
                    points={el.points.map(([x, y]) => `${x},${y}`).join(' ')}
                    fill={el.role === 'active' ? 'hsl(var(--primary) / 0.08)' : 'none'}
                    style={{ stroke }}
                    strokeWidth={isGuide ? 1.3 : 2.8}
                    strokeDasharray={isGuide ? '4 4' : undefined}
                    strokeLinejoin="round"
                  />
                );
              }
              return (
                <g key={i}>
                  <circle cx={el.x} cy={el.y} r={isGuide ? 3 : 4.5} style={{ fill: stroke }} />
                  {el.label && (
                    <text
                      x={el.x + 8}
                      y={el.y - 8}
                      className="fill-foreground text-[12px] font-bold"
                    >
                      {el.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'hsl(var(--muted-foreground))' }} />
            خطوط مساعدة بالفرجار
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'hsl(var(--primary))' }} />
            الخطوة الحالية
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'hsl(var(--gold))' }} />
            الخطوط المثبتة
          </span>
        </div>
      </div>
    </div>
  );
};

export default IslamicPatternConstructions;
