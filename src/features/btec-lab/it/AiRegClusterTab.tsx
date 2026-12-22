import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  LabChoice,
  LabLaw,
  LabLayout,
  LabPanel,
  LabReadouts,
  LabSlider,
  fmt,
} from '@/features/science-lab/LabKit';
import {
  elbowCurve,
  kmeans,
  linearRegression,
  makeData,
  rng,
  type Point2D,
} from './ai-models';

function makeRegPreset(seed = 5): Point2D[] {
  const rand = rng(seed);
  const pts: Point2D[] = [];
  for (let i = 0; i < 24; i++) {
    const x = -0.9 + (i / 23) * 1.8;
    const y = Math.max(-0.95, Math.min(0.95, 0.72 * x + 0.12 + (rand() - 0.5) * 0.28));
    pts.push({ x: +x.toFixed(3), y: +y.toFixed(3) });
  }
  return pts;
}

export const AiRegressionSection: React.FC = () => {
  const [points, setPoints] = useState<Point2D[]>(() => makeRegPreset(5));
  const [lrPreset, setLrPreset] = useState<'small' | 'good' | 'diverge'>('good');
  const [lr, setLr] = useState(0.15);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reg = useMemo(() => linearRegression(points, { lr, epochs: 80 }), [points, lr]);
  const maxStep = Math.max(0, reg.history.length - 1);
  const cur = reg.history[Math.min(stepIdx, maxStep)] ?? { epoch: 0, w: 0, b: 0, mse: 0 };

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [lr, points]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= maxStep) {
          setPlaying(false);
          return maxStep;
        }
        return prev + 1;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [playing, maxStep]);

  const selectPreset = (p: 'small' | 'good' | 'diverge') => {
    setLrPreset(p);
    if (p === 'small') setLr(0.006);
    else if (p === 'good') setLr(0.15);
    else setLr(1.45);
  };

  const W = 440;
  const H = 280;
  const PAD = 34;
  const toSx = (x: number) => PAD + ((x + 1) / 2) * (W - PAD * 2);
  const toSy = (y: number) => H - PAD - ((y + 1) / 2) * (H - PAD * 2);

  const handleSvgClick = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const svgY = ((e.clientY - rect.top) / rect.height) * H;
    const x = Math.max(-1, Math.min(1, ((svgX - PAD) / (W - PAD * 2)) * 2 - 1));
    const y = Math.max(-1, Math.min(1, 1 - ((svgY - PAD) / (H - PAD * 2)) * 2));
    setPoints((prev) => [...prev, { x: +x.toFixed(3), y: +y.toFixed(3) }]);
  };

  const yLeft = Math.max(-3, Math.min(3, cur.w * -1 + cur.b));
  const yRight = Math.max(-3, Math.min(3, cur.w * 1 + cur.b));

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="معدل التعلّم (Learning Rate)">
            <div className="space-y-3">
              <LabChoice
                label="حالة معدل التعلّم"
                value={lrPreset}
                onChange={selectPreset}
                options={[
                  { id: 'small', label: 'صغير جدا (0.006)' },
                  { id: 'good', label: 'مناسب (0.15)' },
                  { id: 'diverge', label: 'متباعد (1.45)' },
                ]}
              />
              <LabSlider label="معدل التعلّم (α)" value={lr} min={0.005} max={1.6} step={0.005} onChange={setLr} />
              <LabSlider label="الحقبة (Epoch)" value={stepIdx} min={0} max={maxStep} step={1} onChange={setStepIdx} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => { if (stepIdx >= maxStep) setStepIdx(0); setPlaying((p) => !p); }} className="gap-1.5">
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {playing ? 'إيقاف' : 'شغّل النزول الاشتقاقي'}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setStepIdx((s) => Math.min(maxStep, s + 1))}>
                  <StepForward className="h-4 w-4" />
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setPoints(makeRegPreset(5 + points.length))}>
                  <RotateCcw className="h-4 w-4" /> بيانات جديدة
                </Button>
              </div>
              {reg.diverged && stepIdx >= maxStep - 1 && (
                <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-bold text-destructive" aria-live="polite">
                  تباعد النموذج (Diverged)! لأن معدل التعلّم كبير جدا فقفز الخط فوق القيمة الصغرى للخطأ.
                </p>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-3 p-4">
          <p className="text-xs text-muted-foreground">اضغط داخل الرسم لإضافة نقاط جديدة وشاهد كيف يتعلّم الخط الميل والتقاطع عبر النزول الاشتقاقي.</p>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            onPointerDown={handleSvgClick}
            className="block h-auto w-full cursor-crosshair rounded-2xl border border-border bg-card"
            style={{ touchAction: 'none' }}
            role="img"
            aria-label={`رسم الانحدار الخطي عند الحقبة ${cur.epoch} بمتوسط مربع خطأ ${fmt(cur.mse, 4)}`}
          >
            <line x1={PAD} y1={toSy(0)} x2={W - PAD} y2={toSy(0)} className="stroke-border" />
            <line x1={toSx(0)} y1={PAD} x2={toSx(0)} y2={H - PAD} className="stroke-border" />
            {points.map((p, i) => (
              <g key={i}>
                <line
                  x1={toSx(p.x)}
                  y1={toSy(p.y)}
                  x2={toSx(p.x)}
                  y2={toSy(Math.max(-1.2, Math.min(1.2, cur.w * p.x + cur.b)))}
                  className="stroke-destructive/40"
                  strokeDasharray="3 3"
                />
                <circle cx={toSx(p.x)} cy={toSy(p.y)} r={4.5} style={{ fill: 'hsl(var(--chart-1))' }} />
              </g>
            ))}
            <line
              x1={toSx(-1)}
              y1={toSy(yLeft)}
              x2={toSx(1)}
              y2={toSy(yRight)}
              strokeWidth={3}
              className={reg.diverged && cur.mse > 2 ? 'stroke-destructive' : 'stroke-primary'}
            />
          </svg>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الحقبة', value: `${cur.epoch}/${maxStep}` },
              { label: 'الميل (w)', value: fmt(cur.w, 3), tone: 'gold' },
              { label: 'التقاطع (b)', value: fmt(cur.b, 3), tone: 'success' },
              { label: 'الخطأ (MSE)', value: fmt(cur.mse, 4), tone: cur.mse > 1 ? 'destructive' : 'primary' },
            ]}
          />
          <LabLaw
            title="معادلة الانحدار الخطي والنزول الاشتقاقي"
            formulas={['ŷ = w·x + b', 'MSE = (1/n) Σ (ŷ − y)²', 'w ← w − α · ∂MSE/∂w']}
            note="الخطوط المتقطعة الحمراء تمثل الفارق (الخطأ) بين كل نقطة والخط المتوقَّع."
          />
        </>
      }
    />
  );
};

const CLUSTER_COLORS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--primary'] as const;

export const AiClusteringSection: React.FC = () => {
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(14);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const points = useMemo(() => makeData('blobs', 75, 0.22, seed, 3).map(({ x, y }) => ({ x, y })), [seed]);
  const res = useMemo(() => kmeans(points, k, seed + 5), [points, k, seed]);
  const elbow = useMemo(() => elbowCurve(points, 6, seed + 5), [points, seed]);

  const maxStep = Math.max(0, res.steps.length - 1);
  const cur = res.steps[Math.min(stepIdx, maxStep)] ?? { iter: 0, centroids: [], assignments: [], inertia: 0 };

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [k, seed]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= maxStep) {
          setPlaying(false);
          return maxStep;
        }
        return prev + 1;
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [playing, maxStep]);

  const W = 420;
  const H = 280;
  const PAD = 28;
  const sx = (x: number) => PAD + ((x + 1) / 2) * (W - PAD * 2);
  const sy = (y: number) => H - PAD - ((y + 1) / 2) * (H - PAD * 2);
  const maxInertia = Math.max(1, ...elbow.map((e) => e.inertia));

  return (
    <LabLayout
      controls={
        <LabPanel title="إعدادات التجميع (k-Means)">
          <div className="space-y-3">
            <LabSlider label="عدد المجموعات (k)" value={k} min={1} max={6} step={1} onChange={setK} />
            <LabSlider label="الخطوة (Iteration)" value={stepIdx} min={0} max={maxStep} step={1} onChange={setStepIdx} />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => { if (stepIdx >= maxStep) setStepIdx(0); setPlaying((p) => !p); }} className="gap-1.5">
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {playing ? 'إيقاف' : 'شغّل الخطوات'}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setStepIdx((s) => Math.min(maxStep, s + 1))}>
                <StepForward className="h-4 w-4" /> خطوة
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setSeed((s) => s + 7)}>
                <RotateCcw className="h-4 w-4" /> بيانات جديدة
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              في كل خطوة تُنسب كل نقطة إلى أقرب مركز (Centroid)، ثم يتحرك كل مركز إلى متوسط نقاط مجموعته حتى يستقر.
            </p>
          </div>
        </LabPanel>
      }
      stage={
        <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <div className="mb-1.5 text-xs font-black text-foreground">توزيع المجموعات والمراكز (خطوة {cur.iter})</div>
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-2xl border border-border bg-card" role="img" aria-label={`مخطط تجميع k-means بعدد ${k} مجموعات عند الخطوة ${cur.iter}`}>
              {points.map((p, i) => {
                const cIdx = cur.assignments[i] ?? 0;
                return (
                  <circle
                    key={i}
                    cx={sx(p.x)}
                    cy={sy(p.y)}
                    r={4.5}
                    style={{ fill: `hsl(var(${CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length]}))` }}
                    opacity={0.85}
                  />
                );
              })}
              {cur.centroids.map((c, ci) => (
                <g key={ci}>
                  <circle
                    cx={sx(c.x)}
                    cy={sy(c.y)}
                    r={10}
                    className="stroke-card"
                    strokeWidth={3}
                    style={{ fill: `hsl(var(${CLUSTER_COLORS[ci % CLUSTER_COLORS.length]}))` }}
                  />
                  <text x={sx(c.x)} y={sy(c.y) + 4} textAnchor="middle" className="fill-card text-[10px] font-black">
                    {ci + 1}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="mb-1.5 text-xs font-black text-foreground">مخطط المرفق (Elbow Chart)</div>
            <svg viewBox="0 0 240 180" className="block h-auto w-full" role="img" aria-label="مخطط المرفق لاختيار عدد المجموعات المناسب">
              <line x1={32} y1={14} x2={32} y2={150} className="stroke-border" />
              <line x1={32} y1={150} x2={224} y2={150} className="stroke-border" />
              <polyline
                fill="none"
                className="stroke-primary"
                strokeWidth={2.5}
                points={elbow
                  .map((pt, i) => {
                    const x = 44 + (i / Math.max(1, elbow.length - 1)) * 168;
                    const y = 148 - (pt.inertia / maxInertia) * 124;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ')}
              />
              {elbow.map((pt, i) => {
                const x = 44 + (i / Math.max(1, elbow.length - 1)) * 168;
                const y = 148 - (pt.inertia / maxInertia) * 124;
                return (
                  <g key={pt.k}>
                    <circle
                      cx={x}
                      cy={y}
                      r={pt.k === k ? 6 : 4}
                      className={pt.k === k ? 'fill-gold stroke-foreground' : 'fill-primary'}
                      strokeWidth={pt.k === k ? 2 : 0}
                    />
                    <text x={x} y={166} textAnchor="middle" className="fill-muted-foreground text-[10px]" direction="ltr">
                      k={pt.k}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              انظر أين ينكسر المنحنى بشكل واضح (المرفق): بعد k=3 يصبح انخفاض التشتّت (Inertia) طفيفا.
            </p>
          </div>
        </div>
      }
      footer={
        <LabReadouts
          items={[
            { label: 'عدد المجموعات (k)', value: String(k) },
            { label: 'الخطوة الحالية', value: `${cur.iter}/${maxStep}`, tone: 'gold' },
            { label: 'التشتّت الداخلي (Inertia)', value: fmt(cur.inertia, 2), tone: 'success' },
            { label: 'عدد النقاط', value: String(points.length), tone: 'primary' },
          ]}
        />
      }
    />
  );
};
