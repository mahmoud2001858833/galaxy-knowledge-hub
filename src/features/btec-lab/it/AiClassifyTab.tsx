import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Sparkles, StepForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  LabChoice,
  LabLayout,
  LabPanel,
  LabReadouts,
  LabSlider,
  fmt,
  token,
} from '@/features/science-lab/LabKit';
import {
  confusion,
  decisionTree,
  knn,
  logisticRegression,
  makeData,
  metrics,
  mlp,
  split,
  type DataPoint,
  type DatasetKind,
} from './ai-models';

type ModelKind = 'knn' | 'logistic' | 'tree' | 'mlp';

const CLASS_TOKENS = ['--chart-1', '--chart-5', '--chart-2'] as const;
const CLASS_NAMES = ['الفئة أ', 'الفئة ب', 'الفئة ج'] as const;
const CLASS_SHAPES = ['●', '▲', '■'] as const;

interface Props {
  points: DataPoint[];
  onChangePoints: (pts: DataPoint[]) => void;
}

export const AiClassifyTab: React.FC<Props> = ({ points, onChangePoints }) => {
  const [dataset, setDataset] = useState<DatasetKind>('moons');
  const [numClasses, setNumClasses] = useState<2 | 3>(2);
  const [noise, setNoise] = useState(0.18);
  const [splitRatio, setSplitRatio] = useState(0.75);
  const [modelKind, setModelKind] = useState<ModelKind>('mlp');
  const [kVal, setKVal] = useState(5);
  const [maxDepth, setMaxDepth] = useState(4);
  const [lr, setLr] = useState(0.35);
  const [brushClass, setBrushClass] = useState(0);
  const [running, setRunning] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [lossHistory, setLossHistory] = useState<number[]>([]);
  const [overfitNote, setOverfitNote] = useState('');

  // Keyboard-accessible coordinate input for adding a point
  const [kbX, setKbX] = useState('0.0');
  const [kbY, setKbY] = useState('0.0');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const iterativeRef = useRef<ReturnType<typeof logisticRegression> | ReturnType<typeof mlp> | null>(null);
  const [tickVersion, setTickVersion] = useState(0);

  const detectedClasses = useMemo(
    () => Math.max(2, Math.min(3, points.reduce((m, p) => Math.max(m, p.label + 1), 0))) as 2 | 3,
    [points],
  );

  const { train, test } = useMemo(() => split(points, splitRatio, 42), [points, splitRatio]);

  // Reset iterative model when dataset, split, or model kind changes
  useEffect(() => {
    setRunning(false);
    setEpoch(0);
    setLossHistory([]);
    if (modelKind === 'logistic') {
      iterativeRef.current = logisticRegression(train, { lr, epochs: 0, numClasses: detectedClasses, seed: 17 });
    } else if (modelKind === 'mlp') {
      iterativeRef.current = mlp({ layers: [2, 8, 6, detectedClasses], activation: 'tanh', seed: 17 });
    } else {
      iterativeRef.current = null;
    }
    setTickVersion((v) => v + 1);
  }, [train, modelKind, detectedClasses, lr]);

  const stepModel = (steps = 1) => {
    const m = iterativeRef.current;
    if (!m || train.length === 0) return;
    const losses: number[] = [];
    for (let i = 0; i < steps; i++) {
      const res = m.trainStep(train, lr);
      losses.push(res.loss);
    }
    setEpoch((e) => e + steps);
    setLossHistory((prev) => [...prev, ...losses].slice(-150));
    setTickVersion((v) => v + 1);
  };

  useEffect(() => {
    if (!running || (modelKind !== 'logistic' && modelKind !== 'mlp')) return;
    const id = window.setInterval(() => {
      stepModel(2);
    }, 80);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, modelKind, train, lr]);

  // Current predictor
  const predictor = useMemo(() => {
    void tickVersion;
    if (modelKind === 'knn') return knn(train, kVal);
    if (modelKind === 'tree') return decisionTree(train, maxDepth);
    return iterativeRef.current ?? knn(train, 3);
  }, [modelKind, train, kVal, maxDepth, tickVersion]);

  const evalStats = useMemo(() => {
    const trainPred = train.map((p) => predictor.predict(p.x, p.y));
    const testPred = test.map((p) => predictor.predict(p.x, p.y));
    const trainActual = train.map((p) => p.label);
    const testActual = test.map((p) => p.label);
    const trainMet = metrics(trainActual, trainPred);
    const testMet = metrics(testActual, testPred);
    const conf = confusion(testActual, testPred);
    return { trainMet, testMet, conf };
  }, [predictor, train, test]);

  // Draw decision boundary + points on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const grid = 48;
    const cell = size / grid;
    const bgCol = token('--background');
    const borderCol = token('--border');
    const cardCol = token('--card');
    const fgCol = token('--foreground');
    const fills = CLASS_TOKENS.map((t) => token(t, 0.24));
    const solids = CLASS_TOKENS.map((t) => token(t, 1));

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, size, size);

    // Decision regions
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const wx = ((gx + 0.5) / grid) * 2 - 1;
        const wy = 1 - ((gy + 0.5) / grid) * 2;
        const cls = predictor.predict(wx, wy);
        ctx.fillStyle = fills[cls % fills.length];
        ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
      }
    }

    // Axes
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();

    const drawPts = (pts: readonly DataPoint[], isTest: boolean) => {
      for (const p of pts) {
        const sx = ((p.x + 1) / 2) * size;
        const sy = ((1 - p.y) / 2) * size;
        ctx.fillStyle = solids[p.label % solids.length];
        ctx.strokeStyle = isTest ? fgCol : cardCol;
        ctx.lineWidth = isTest ? 2.2 : 1.5;

        if (p.label === 0) {
          ctx.beginPath();
          ctx.arc(sx, sy, isTest ? 6.5 : 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (p.label === 1) {
          const r = isTest ? 7 : 5.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy - r);
          ctx.lineTo(sx + r, sy + r * 0.85);
          ctx.lineTo(sx - r, sy + r * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          const r = isTest ? 6 : 4.8;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
          ctx.strokeRect(sx - r, sy - r, r * 2, r * 2);
        }
      }
    };

    drawPts(train, false);
    drawPts(test, true);
  }, [predictor, train, test]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const wx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const wy = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const clampedX = Math.max(-1, Math.min(1, +wx.toFixed(3)));
    const clampedY = Math.max(-1, Math.min(1, +wy.toFixed(3)));
    onChangePoints([...points, { x: clampedX, y: clampedY, label: brushClass }]);
    setOverfitNote('');
  };

  const loadPreset = (kind: DatasetKind, nCls: 2 | 3 = numClasses, nNoise = noise) => {
    setDataset(kind);
    setNumClasses(nCls);
    setNoise(nNoise);
    onChangePoints(makeData(kind, 110, nNoise, 2026 + kind.length * 13, nCls));
    setOverfitNote('');
  };

  const triggerOverfitDemo = (mode: 'knn1' | 'deepTree') => {
    const noisy = makeData('moons', 90, 0.55, 99, 2);
    onChangePoints(noisy);
    setDataset('moons');
    setNoise(0.55);
    setSplitRatio(0.65);
    if (mode === 'knn1') {
      setModelKind('knn');
      setKVal(1);
      setOverfitNote(
        'لاحظ مثال فرط التخصيص (Overfitting) مع k = 1 وبيانات عالية الضوضاء: دقة التدريب 100% لأن النموذج حفظ كل نقطة، لكن دقة الاختبار تنخفض بوضوح. جرّب رفع k إلى 9 وقارن النتيجتين.',
      );
    } else {
      setModelKind('tree');
      setMaxDepth(9);
      setOverfitNote(
        'لاحظ مثال فرط التخصيص (Overfitting) مع شجرة قرار بعمق 9 على بيانات عالية الضوضاء: دقة التدريب مرتفعة جدا لكن دقة الاختبار أضعف. خفّض العمق الأقصى إلى 3 ولاحظ التحسّن على بيانات الاختبار.',
      );
    }
  };

  const isIterative = modelKind === 'logistic' || modelKind === 'mlp';
  const maxLoss = Math.max(1, ...lossHistory);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="1. البيانات والرسم">
            <div className="space-y-3">
              <LabChoice
                label="مجموعة بيانات جاهزة"
                value={dataset}
                onChange={(d) => loadPreset(d)}
                options={[
                  { id: 'blobs', label: 'مجموعات (Blobs)' },
                  { id: 'circles', label: 'دوائر (Circles)' },
                  { id: 'moons', label: 'هلالان (Moons)' },
                  { id: 'xor', label: 'XOR' },
                  { id: 'spiral', label: 'لولب (Spiral)' },
                ]}
              />
              <div className="flex flex-wrap items-center gap-2">
                <LabChoice
                  label="عدد الفئات"
                  value={String(numClasses)}
                  onChange={(v) => {
                    const c = v === '3' ? 3 : 2;
                    loadPreset(dataset, c, noise);
                  }}
                  options={[
                    { id: '2', label: 'فئتان' },
                    { id: '3', label: '3 فئات' },
                  ]}
                />
              </div>
              <LabSlider
                label="مستوى الضوضاء (Noise)"
                value={noise}
                min={0}
                max={0.7}
                step={0.05}
                onChange={(v) => loadPreset(dataset, numClasses, v)}
              />
              <LabSlider
                label="نسبة التدريب (Train Split)"
                value={Math.round(splitRatio * 100)}
                min={40}
                max={90}
                step={5}
                unit="%"
                onChange={(v) => setSplitRatio(v / 100)}
              />
              <div className="space-y-1.5 border-t border-border pt-2.5">
                <div className="text-xs font-bold text-foreground">رسم نقاط بيدك (اضغط داخل اللوحة)</div>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 1, 2].map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setBrushClass(cls)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${
                        brushClass === cls ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground'
                      }`}
                    >
                      <span>{CLASS_SHAPES[cls]}</span>
                      <span>{CLASS_NAMES[cls]}</span>
                    </button>
                  ))}
                  <Button type="button" size="sm" variant="outline" onClick={() => onChangePoints([])}>
                    مسح النقاط
                  </Button>
                </div>
                <div className="flex flex-wrap items-end gap-1.5 pt-1">
                  <div>
                    <label htmlFor="ai-kb-x" className="block text-[10px] font-bold text-muted-foreground">X (-1..1)</label>
                    <input id="ai-kb-x" type="number" step="0.1" min={-1} max={1} dir="ltr" value={kbX} onChange={(e) => setKbX(e.target.value)} className="w-16 rounded-lg border border-border bg-background px-1.5 py-1 font-mono text-xs" />
                  </div>
                  <div>
                    <label htmlFor="ai-kb-y" className="block text-[10px] font-bold text-muted-foreground">Y (-1..1)</label>
                    <input id="ai-kb-y" type="number" step="0.1" min={-1} max={1} dir="ltr" value={kbY} onChange={(e) => setKbY(e.target.value)} className="w-16 rounded-lg border border-border bg-background px-1.5 py-1 font-mono text-xs" />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => {
                      const x = Math.max(-1, Math.min(1, parseFloat(kbX) || 0));
                      const y = Math.max(-1, Math.min(1, parseFloat(kbY) || 0));
                      onChangePoints([...points, { x, y, label: brushClass }]);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> أضف نقطة
                  </Button>
                </div>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="2. النموذج والتدريب">
            <div className="space-y-3">
              <LabChoice
                label="اختر نموذج التصنيف"
                value={modelKind}
                onChange={(m) => { setModelKind(m); setOverfitNote(''); }}
                options={[
                  { id: 'knn', label: 'kNN' },
                  { id: 'logistic', label: 'انحدار لوجستي' },
                  { id: 'tree', label: 'شجرة قرار' },
                  { id: 'mlp', label: 'شبكة عصبية (MLP)' },
                ]}
              />

              {modelKind === 'knn' && (
                <LabSlider label="عدد الجيران (k)" value={kVal} min={1} max={15} step={2} onChange={setKVal} />
              )}
              {modelKind === 'tree' && (
                <LabSlider label="العمق الأقصى للشجرة (Max Depth)" value={maxDepth} min={1} max={10} step={1} onChange={setMaxDepth} />
              )}
              {isIterative && (
                <>
                  <LabSlider label="معدل التعلّم (Learning Rate)" value={lr} min={0.05} max={1.0} step={0.05} onChange={setLr} />
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => setRunning((r) => !r)} className="gap-1.5">
                      {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      {running ? 'إيقاف' : 'درّب النموذج'}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => stepModel(5)} className="gap-1">
                      <StepForward className="h-4 w-4" /> +5 حقب
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRunning(false);
                        setEpoch(0);
                        setLossHistory([]);
                        iterativeRef.current =
                          modelKind === 'logistic'
                            ? logisticRegression(train, { lr, epochs: 0, numClasses: detectedClasses, seed: 17 })
                            : mlp({ layers: [2, 8, 6, detectedClasses], activation: 'tanh', seed: 17 });
                        setTickVersion((v) => v + 1);
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}

              <div className="space-y-1.5 border-t border-border pt-2.5">
                <div className="text-xs font-bold text-foreground">تجربة فرط التخصيص (Overfitting)</div>
                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" variant="outline" onClick={() => triggerOverfitDemo('knn1')} className="gap-1 text-xs">
                    <Sparkles className="h-3.5 w-3.5" /> kNN (k=1) + ضوضاء
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => triggerOverfitDemo('deepTree')} className="gap-1 text-xs">
                    <Sparkles className="h-3.5 w-3.5" /> شجرة عميقة + ضوضاء
                  </Button>
                </div>
                {overfitNote && (
                  <p className="rounded-xl border border-warning/40 bg-accent/50 p-2.5 text-xs leading-relaxed text-foreground" aria-live="polite">
                    {overfitNote}
                  </p>
                )}
              </div>
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>مناطق القرار (Decision Regions) — النقاط بإطار داكن هي مجموعة الاختبار.</span>
            <span dir="ltr" className="font-mono">
              Train: {train.length} · Test: {test.length} {isIterative ? `· Epoch: ${epoch}` : ''}
            </span>
          </div>

          <div className="mx-auto max-w-[440px]">
            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              role="img"
              aria-label={`لوحة تصنيف تفاعلية تعرض ${points.length} نقطة ومناطق قرار النموذج بدقة اختبار ${fmt(evalStats.testMet.accuracy * 100, 1)}%`}
              onPointerDown={handleCanvasPointerDown}
              className="block aspect-square w-full cursor-crosshair rounded-2xl border border-border"
              style={{ touchAction: 'none' }}
            />
          </div>

          {/* Loss Curve & Confusion Matrix side-by-side */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs font-black text-foreground">
                <span>منحنى الخسارة (Loss Curve)</span>
                {lossHistory.length > 0 && (
                  <span dir="ltr" className="font-mono text-primary">{fmt(lossHistory[lossHistory.length - 1], 3)}</span>
                )}
              </div>
              {lossHistory.length < 2 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  {isIterative ? 'اضغط «درّب النموذج» لمشاهدة انخفاض الخسارة عبر الحقب.' : 'هذا النموذج لا يعتمد على حقب تدريبية متكررة.'}
                </p>
              ) : (
                <svg viewBox="0 0 260 110" className="block h-auto w-full" role="img" aria-label="منحنى تغيّر الخسارة أثناء التدريب">
                  <line x1={26} y1={10} x2={26} y2={92} className="stroke-border" />
                  <line x1={26} y1={92} x2={252} y2={92} className="stroke-border" />
                  <polyline
                    fill="none"
                    className="stroke-primary"
                    strokeWidth={2.5}
                    points={lossHistory
                      .map((l, idx) => {
                        const x = 26 + (idx / Math.max(1, lossHistory.length - 1)) * 224;
                        const y = 92 - (Math.min(l, maxLoss) / maxLoss) * 78;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  <text x={24} y={16} textAnchor="end" className="fill-muted-foreground text-[9px]" direction="ltr">{fmt(maxLoss, 1)}</text>
                  <text x={24} y={94} textAnchor="end" className="fill-muted-foreground text-[9px]" direction="ltr">0</text>
                </svg>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="mb-1.5 text-xs font-black text-foreground">مصفوفة الالتباس للاختبار (Confusion Matrix)</div>
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-1 text-center text-xs">
                  <thead>
                    <tr>
                      <th className="rounded bg-muted px-1.5 py-1 text-[10px] text-muted-foreground">فعلي \ متوقّع</th>
                      {evalStats.conf.labels.map((l) => (
                        <th key={`h-${l}`} className="rounded bg-muted px-2 py-1 font-bold text-foreground">
                          {CLASS_SHAPES[l % 3]} {CLASS_NAMES[l % 3]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {evalStats.conf.matrix.map((row, ri) => (
                      <tr key={`r-${ri}`}>
                        <th scope="row" className="rounded bg-muted/60 px-2 py-1 font-bold text-foreground">
                          {CLASS_SHAPES[evalStats.conf.labels[ri] % 3]}
                        </th>
                        {row.map((val, ci) => (
                          <td
                            key={`c-${ri}-${ci}`}
                            dir="ltr"
                            className={`rounded border px-2 py-1.5 font-mono font-black ${
                              ri === ci ? 'border-success/40 bg-success/15 text-success' : val > 0 ? 'border-destructive/30 bg-destructive/10 text-destructive' : 'border-border bg-background text-muted-foreground'
                            }`}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      }
      footer={
        <LabReadouts
          items={[
            { label: 'دقة التدريب (Train)', value: `${fmt(evalStats.trainMet.accuracy * 100, 1)}%` },
            { label: 'دقة الاختبار (Test)', value: `${fmt(evalStats.testMet.accuracy * 100, 1)}%`, tone: evalStats.trainMet.accuracy - evalStats.testMet.accuracy > 0.15 ? 'warning' : 'success' },
            { label: 'الضبط (Precision)', value: `${fmt(evalStats.testMet.precision * 100, 1)}%`, tone: 'gold' },
            { label: 'الاستدعاء / F1', value: `${fmt(evalStats.testMet.recall * 100, 0)}% / ${fmt(evalStats.testMet.f1 * 100, 0)}%`, tone: 'primary' },
          ]}
        />
      }
    />
  );
};
