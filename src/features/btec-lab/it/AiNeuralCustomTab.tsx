import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, StepForward, Trash2 } from 'lucide-react';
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
  makeData,
  mlp,
  trainTabularTree,
  type ActivationKind,
  type DatasetKind,
  type TabularRow,
} from './ai-models';
import { NumberInput } from '../shared/DraftInput';

export const AiNeuralSection: React.FC = () => {
  const [dataset, setDataset] = useState<DatasetKind>('xor');
  const [activation, setActivation] = useState<ActivationKind>('tanh');
  const [h1, setH1] = useState(4);
  const [h2, setH2] = useState(3);
  const [lr, setLr] = useState(0.4);
  const [epoch, setEpoch] = useState(0);
  const [loss, setLoss] = useState(0);
  const [acc, setAcc] = useState(0);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);

  const data = useMemo(() => makeData(dataset, 90, 0.14, 77, 2), [dataset]);
  const layers = useMemo(() => (h2 > 0 ? [2, h1, h2, 2] : [2, h1, 2]), [h1, h2]);
  const netRef = useRef<ReturnType<typeof mlp>>(mlp({ layers: [2, 4, 3, 2], activation: 'tanh', seed: 9 }));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setRunning(false);
    setEpoch(0);
    setLoss(0);
    setAcc(0);
    netRef.current = mlp({ layers, activation, seed: 9 });
    setTick((t) => t + 1);
  }, [layers, activation, dataset]);

  const trainEpochs = (n = 3) => {
    let last = { loss: 0, accuracy: 0 };
    for (let i = 0; i < n; i++) {
      last = netRef.current.trainStep(data, lr);
    }
    setEpoch((e) => e + n);
    setLoss(last.loss);
    setAcc(last.accuracy);
    setTick((t) => t + 1);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => trainEpochs(3), 75);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, data, lr]);

  // Draw mini decision boundary canvas
  useEffect(() => {
    void tick;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const grid = 34;
    const cell = size / grid;
    const c0 = token('--chart-1', 0.28);
    const c1 = token('--chart-5', 0.28);
    const s0 = token('--chart-1', 1);
    const s1 = token('--chart-5', 1);
    const card = token('--card');

    ctx.clearRect(0, 0, size, size);
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const wx = ((gx + 0.5) / grid) * 2 - 1;
        const wy = 1 - ((gy + 0.5) / grid) * 2;
        const cls = netRef.current.predict(wx, wy);
        ctx.fillStyle = cls === 0 ? c0 : c1;
        ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
      }
    }
    for (const p of data) {
      const sx = ((p.x + 1) / 2) * size;
      const sy = ((1 - p.y) / 2) * size;
      ctx.fillStyle = p.label === 0 ? s0 : s1;
      ctx.strokeStyle = card;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [data, tick]);

  // Compute node positions for SVG network diagram
  const W = 440;
  const H = 260;
  const net = netRef.current;
  const nodePositions = useMemo(() => {
    void tick;
    return net.layers.map((count, li) => {
      const x = 52 + (li / Math.max(1, net.layers.length - 1)) * (W - 104);
      return Array.from({ length: count }, (_, ni) => {
        const y = ((ni + 1) / (count + 1)) * (H - 36) + 18;
        return { x, y };
      });
    });
  }, [net, tick]);

  const inputLabels = ['x₁', 'x₂'];
  const outputLabels = ['فئة أ', 'فئة ب'];

  return (
    <LabLayout
      controls={
        <LabPanel title="بنية الشبكة العصبية (MLP)">
          <div className="space-y-3">
            <LabChoice
              label="مجموعة البيانات"
              value={dataset}
              onChange={setDataset}
              options={[
                { id: 'xor', label: 'XOR' },
                { id: 'circles', label: 'دوائر' },
                { id: 'moons', label: 'هلالان' },
                { id: 'spiral', label: 'لولب' },
              ]}
            />
            <LabChoice
              label="دالة التنشيط (Activation)"
              value={activation}
              onChange={setActivation}
              options={[
                { id: 'tanh', label: 'tanh' },
                { id: 'relu', label: 'ReLU' },
                { id: 'sigmoid', label: 'Sigmoid' },
              ]}
            />
            <LabSlider label="عصبونات الطبقة المخفية 1" value={h1} min={2} max={8} step={1} onChange={setH1} />
            <LabSlider label="عصبونات الطبقة المخفية 2" value={h2} min={0} max={6} step={1} onChange={setH2} />
            <LabSlider label="معدل التعلّم" value={lr} min={0.05} max={1.0} step={0.05} onChange={setLr} />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => setRunning((r) => !r)} className="gap-1.5">
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'إيقاف' : 'درّب الشبكة'}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => trainEpochs(10)} className="gap-1">
                <StepForward className="h-4 w-4" /> +10 حقب
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setRunning(false);
                  setEpoch(0);
                  setLoss(0);
                  setAcc(0);
                  netRef.current = mlp({ layers, activation, seed: 9 + epoch });
                  setTick((t) => t + 1);
                }}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              سماكة كل وصلة تعبّر عن قيمة الوزن (Weight): اللون الأزرق يمثّل وزنا موجبا، والبرتقالي يمثّل وزنا سالبا.
            </p>
          </div>
        </LabPanel>
      }
      stage={
        <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <div className="mb-1.5 text-xs font-black text-foreground">مخطط الأوزان الحي (Live Weights)</div>
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-2xl border border-border bg-card" role="img" aria-label={`مخطط شبكة عصبية بطبقات ${layers.join('-')} بعد ${epoch} حقبة تدريب`}>
              {/* Edges */}
              {net.weights.map((mat, l) =>
                mat.map((row, j) =>
                  row.map((w, i) => {
                    const p1 = nodePositions[l]?.[i];
                    const p2 = nodePositions[l + 1]?.[j];
                    if (!p1 || !p2) return null;
                    const mag = Math.min(1, Math.abs(w) / 2.5);
                    return (
                      <line
                        key={`e-${l}-${i}-${j}`}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        strokeWidth={0.8 + mag * 4.2}
                        opacity={0.22 + mag * 0.78}
                        style={{ stroke: w >= 0 ? 'hsl(var(--chart-1))' : 'hsl(var(--chart-5))' }}
                      />
                    );
                  }),
                ),
              )}
              {/* Nodes */}
              {nodePositions.map((col, li) =>
                col.map((pos, ni) => (
                  <g key={`n-${li}-${ni}`}>
                    <circle cx={pos.x} cy={pos.y} r={14} className="fill-card stroke-foreground" strokeWidth={2} />
                    <text x={pos.x} y={pos.y + 4} textAnchor="middle" className="fill-foreground text-[10px] font-bold">
                      {li === 0 ? inputLabels[ni] : li === nodePositions.length - 1 ? outputLabels[ni] : `h${ni + 1}`}
                    </text>
                  </g>
                )),
              )}
            </svg>
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="mb-1.5 self-start text-xs font-black text-foreground">حدّ القرار الناتج</div>
            <canvas
              ref={canvasRef}
              width={240}
              height={240}
              role="img"
              aria-label={`حد القرار للشبكة العصبية بدقة ${fmt(acc * 100, 1)}%`}
              className="block aspect-square w-full max-w-[240px] rounded-2xl border border-border"
            />
          </div>
        </div>
      }
      footer={
        <LabReadouts
          items={[
            { label: 'الحقبة (Epoch)', value: String(epoch) },
            { label: 'البنية', value: layers.join(' → '), tone: 'gold' },
            { label: 'الخسارة (Loss)', value: fmt(loss, 3), tone: 'warning' },
            { label: 'الدقة', value: `${fmt(acc * 100, 1)}%`, tone: 'success' },
          ]}
        />
      }
    />
  );
};

interface CustomProps {
  features: string[];
  rows: TabularRow[];
  onChangeRows: (rows: TabularRow[]) => void;
  onChangeFeatures: (f: string[]) => void;
}

export const AiCustomDataSection: React.FC<CustomProps> = ({
  features,
  rows,
  onChangeRows,
  onChangeFeatures,
}) => {
  const [maxDepth, setMaxDepth] = useState(3);
  const [testVals, setTestVals] = useState<[number, number]>([170, 8]);
  const [newF1, setNewF1] = useState('180');
  const [newF2, setNewF2] = useState('7');
  const [newLabel, setNewLabel] = useState('تفاح');

  const tree = useMemo(() => trainTabularTree(rows, features, maxDepth), [rows, features, maxDepth]);
  const prediction = useMemo(() => tree.predict(testVals), [tree, testVals]);

  const addRow = () => {
    const lbl = newLabel.trim();
    if (!lbl) return;
    const v1 = parseFloat(newF1) || 0;
    const v2 = parseFloat(newF2) || 0;
    onChangeRows([...rows, { id: `row-${rows.length + 1}-${Math.round(v1)}`, features: [v1, v2], label: lbl }]);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <LabPanel title="جدول بياناتك (أمثلة التدريب)">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="custom-f1-name" className="mb-1 block text-[11px] font-bold text-muted-foreground">اسم الميزة 1</label>
              <input
                id="custom-f1-name"
                type="text"
                value={features[0] ?? ''}
                onChange={(e) => onChangeFeatures([e.target.value, features[1] ?? ''])}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
              />
            </div>
            <div>
              <label htmlFor="custom-f2-name" className="mb-1 block text-[11px] font-bold text-muted-foreground">اسم الميزة 2</label>
              <input
                id="custom-f2-name"
                type="text"
                value={features[1] ?? ''}
                onChange={(e) => onChangeFeatures([features[0] ?? '', e.target.value])}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
              />
            </div>
          </div>

          <div className="max-h-[280px] overflow-auto rounded-2xl border border-border">
            <table className="w-full text-xs">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th className="px-2 py-2 text-start font-bold">{features[0] || 'ميزة 1'}</th>
                  <th className="px-2 py-2 text-start font-bold">{features[1] || 'ميزة 2'}</th>
                  <th className="px-2 py-2 text-start font-bold">الفئة (Label)</th>
                  <th className="px-2 py-2 text-center font-bold">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.id} className="bg-card">
                    <td className="px-2 py-1.5">
                      <NumberInput
                        dir="ltr"
                        aria-label={`${features[0]} للعينة ${row.label}`}
                        value={row.features[0] ?? 0}
                        onNumber={(n) =>
                          onChangeRows(
                            rows.map((r) =>
                              r.id === row.id ? { ...r, features: [n, r.features[1] ?? 0] } : r,
                            ),
                          )
                        }
                        className="w-20 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <NumberInput
                        dir="ltr"
                        aria-label={`${features[1]} للعينة ${row.label}`}
                        value={row.features[1] ?? 0}
                        onNumber={(n) =>
                          onChangeRows(
                            rows.map((r) =>
                              r.id === row.id ? { ...r, features: [r.features[0] ?? 0, n] } : r,
                            ),
                          )
                        }
                        className="w-20 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        aria-label="فئة العينة"
                        value={row.label}
                        onChange={(e) =>
                          onChangeRows(rows.map((r) => (r.id === row.id ? { ...r, label: e.target.value } : r)))
                        }
                        className="w-24 rounded border border-border bg-background px-1.5 py-0.5 text-xs font-bold"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => rows.length > 2 && onChangeRows(rows.filter((r) => r.id !== row.id))}
                        disabled={rows.length <= 2}
                        aria-label={`حذف العينة ${row.label}`}
                        className="rounded p-1 text-muted-foreground hover:text-destructive disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-border bg-background p-2.5">
            <div>
              <label htmlFor="add-f1" className="block text-[10px] font-bold text-muted-foreground">{features[0]}</label>
              <input id="add-f1" type="number" dir="ltr" value={newF1} onChange={(e) => setNewF1(e.target.value)} className="w-20 rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs" />
            </div>
            <div>
              <label htmlFor="add-f2" className="block text-[10px] font-bold text-muted-foreground">{features[1]}</label>
              <input id="add-f2" type="number" dir="ltr" value={newF2} onChange={(e) => setNewF2(e.target.value)} className="w-20 rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs" />
            </div>
            <div>
              <label htmlFor="add-lbl" className="block text-[10px] font-bold text-muted-foreground">الفئة</label>
              <input id="add-lbl" type="text" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} className="w-24 rounded-lg border border-border bg-card px-2 py-1 text-xs" />
            </div>
            <Button type="button" size="sm" onClick={addRow} className="gap-1">
              <Plus className="h-3.5 w-3.5" /> إضافة مثال
            </Button>
          </div>
        </div>
      </LabPanel>

      <div className="space-y-4">
        <LabPanel title="قواعد شجرة القرار المستخلصة بالعربية">
          <div className="space-y-3">
            <LabSlider label="عمق الشجرة الأقصى" value={maxDepth} min={1} max={5} step={1} onChange={setMaxDepth} />
            <ul className="space-y-2 text-xs">
              {tree.rules.map((rule, idx) => (
                <li key={idx} className="rounded-xl border border-border bg-background p-2.5 font-bold leading-relaxed text-foreground">
                  {idx + 1}. {rule}
                </li>
              ))}
            </ul>
          </div>
        </LabPanel>

        <LabPanel title="اختبر مثالا جديدا">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="test-f1" className="mb-1 block text-xs font-bold text-foreground">{features[0]}</label>
                <NumberInput
                  id="test-f1"
                  dir="ltr"
                  value={testVals[0]}
                  onNumber={(n) => setTestVals([n, testVals[1]])}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="test-f2" className="mb-1 block text-xs font-bold text-foreground">{features[1]}</label>
                <NumberInput
                  id="test-f2"
                  dir="ltr"
                  value={testVals[1]}
                  onNumber={(n) => setTestVals([testVals[0], n])}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm"
                />
              </div>
            </div>
            <div className="rounded-2xl border border-primary/30 bg-primary/10 p-3" aria-live="polite">
              <div className="text-xs font-bold text-muted-foreground">توقّع الشجرة:</div>
              <div className="mt-0.5 text-lg font-black text-primary">{prediction.label}</div>
              {prediction.path.length > 0 && (
                <div className="mt-1.5 text-[11px] text-muted-foreground">
                  المسار المتّبع: {prediction.path.join(' ← ')}
                </div>
              )}
            </div>
          </div>
        </LabPanel>
      </div>
    </div>
  );
};
