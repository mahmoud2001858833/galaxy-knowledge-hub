import React, { useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { SketchCanvas, type SketchCanvasHandle } from './SketchCanvas';
import { WARMUPS, scoreWarmup, type WarmupKind } from './poses';

interface Props {
  onCompleteWarmup: (kind: WarmupKind, score: number) => void;
}

const WarmupGuideSvg: React.FC<{ kind: WarmupKind }> = ({ kind }) => (
  <svg viewBox="0 0 560 400" className="h-full w-full" aria-hidden>
    {kind === 'lines' && (
      <>
        {[
          [60, 70, 500, 70],
          [80, 150, 480, 190],
          [70, 260, 490, 220],
          [90, 330, 470, 330],
        ].map(([x1, y1, x2, y2], idx) => (
          <g key={idx}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-muted-foreground" strokeDasharray="6 6" strokeWidth={1.5} />
            <circle cx={x1} cy={y1} r={6} className="fill-primary" />
            <circle cx={x2} cy={y2} r={6} className="fill-primary" />
          </g>
        ))}
      </>
    )}
    {kind === 'ellipses' && (
      <>
        {[
          [40, 40, 220, 140],
          [300, 40, 220, 140],
          [40, 220, 220, 140],
          [300, 220, 220, 140],
        ].map(([x, y, w, h], idx) => (
          <g key={idx}>
            <rect x={x} y={y} width={w} height={h} fill="none" className="stroke-primary" strokeWidth={2} />
            <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} className="stroke-muted-foreground" strokeDasharray="4 4" />
            <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} className="stroke-muted-foreground" strokeDasharray="4 4" />
          </g>
        ))}
      </>
    )}
    {kind === 'parallel' && (
      <>
        <line x1={80} y1={70} x2={480} y2={110} className="stroke-primary" strokeWidth={2.5} />
        {[130, 190, 250, 310].map((y) => (
          <line key={y} x1={80} y1={y} x2={480} y2={y + 40} className="stroke-muted-foreground" strokeDasharray="6 6" strokeWidth={1.4} />
        ))}
      </>
    )}
    {kind === 'circles' && (
      <>
        {[
          [145, 115, 76],
          [415, 115, 76],
          [145, 290, 66],
          [415, 290, 66],
        ].map(([cx, cy, r], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill="none" className="stroke-muted-foreground" strokeDasharray="6 6" strokeWidth={1.6} />
        ))}
      </>
    )}
    {kind === 'waves' && (
      <>
        {[100, 200, 300].map((y) => (
          <path
            key={y}
            d={`M40,${y} Q110,${y - 42} 180,${y} T320,${y} T460,${y} T520,${y}`}
            fill="none"
            className="stroke-muted-foreground"
            strokeDasharray="6 6"
            strokeWidth={1.6}
          />
        ))}
      </>
    )}
  </svg>
);

/** 5 تمارين إحماء لليد قبل جلسة الرسم السريع مع تقييم لطيف للتحكم. */
export const SketchWarmups: React.FC<Props> = ({ onCompleteWarmup }) => {
  const { attempt } = useToolPractice();
  const [kind, setKind] = useState<WarmupKind>('lines');
  const [result, setResult] = useState<{ score: number; message: string } | null>(null);
  const canvasRef = useRef<SketchCanvasHandle | null>(null);

  const active = WARMUPS.find((w) => w.id === kind) ?? WARMUPS[0];

  const handleEvaluate = () => {
    const strokes = canvasRef.current?.getStrokes() ?? [];
    const res = scoreWarmup(kind, strokes, 560, 400);
    setResult(res);
    if (res.score > 0) {
      attempt(`sketch:warmup:${kind}`, res.score >= 70);
      onCompleteWarmup(kind, res.score);
    }
  };

  const handleSelectKind = (next: WarmupKind) => {
    setKind(next);
    setResult(null);
    canvasRef.current?.clear();
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اختر تمرين الإحماء (5 تمارين)">
            <div className="space-y-3">
              <LabChoice
                label="نوع تمرين الإحماء"
                value={kind}
                onChange={(v) => handleSelectKind(v as WarmupKind)}
                options={WARMUPS.map((w) => ({ id: w.id, label: w.name }))}
              />
              <div className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                {active.en}
              </div>
              <p className="text-xs leading-relaxed text-foreground">{active.instruction}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={handleEvaluate} className="gap-1.5">
                  <Check className="h-4 w-4" />
                  قيّم التمرين
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    canvasRef.current?.clear();
                    setResult(null);
                  }}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-4 w-4" />
                  لوحة جديدة
                </Button>
              </div>
            </div>
          </LabPanel>

          {result && (
            <LabPanel title="ملاحظة على التحكم">
              <div aria-live="polite" className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold text-muted-foreground">مؤشر السلاسة والتحكم</span>
                  <span
                    className={
                      result.score >= 80
                        ? 'font-mono text-2xl font-black text-success'
                        : 'font-mono text-2xl font-black text-primary'
                    }
                    dir="ltr"
                  >
                    {result.score}/100
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-foreground">{result.message}</p>
              </div>
            </LabPanel>
          )}
        </>
      }
      stage={
        <div className="p-3">
          <SketchCanvas
            ref={canvasRef}
            width={560}
            height={400}
            underlay={<WarmupGuideSvg kind={kind} />}
            underlayOpacity={0.55}
            ariaLabel={`لوحة تمرين الإحماء: ${active.name}`}
          />
        </div>
      }
    />
  );
};
