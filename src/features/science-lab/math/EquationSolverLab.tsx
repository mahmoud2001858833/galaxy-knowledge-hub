import React, { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** حلّ المعادلات خطوة بخطوة: خطية، تربيعية (بالمميز والرأس والتحليل)، ونظام معادلتين بقاعدة كرامر مع رسم بياني SVG. */

type SolverMode = 'linear' | 'quadratic' | 'system';

interface StepItem {
  text: string;
  formula?: string;
}

const W = 760;
const H = 380;
const PAD = 42;

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function formatLinearFactor(num: number, den: number): string {
  // Root is r = num / den -> factor (x - r) or (den*x - num)
  if (num === 0) return 'x';
  const sign = num > 0 ? '−' : '+';
  const absN = Math.abs(num);
  if (den === 1) return `(x ${sign} ${absN})`;
  return `(x ${sign} ${absN}/${den})`;
}

/** Attempt exact rational factored form a(x - r1)(x - r2) when a, b, c have ≤2 decimals and Δ is a perfect square. */
function tryFactoredForm(a: number, b: number, c: number): string | null {
  if (a === 0) return null;
  const scale = 100;
  const A = Math.round(a * scale);
  const B = Math.round(b * scale);
  const C = Math.round(c * scale);
  if (Math.abs(A / scale - a) > 1e-6 || Math.abs(B / scale - b) > 1e-6 || Math.abs(C / scale - c) > 1e-6) {
    return null;
  }
  const D = B * B - 4 * A * C;
  if (D < 0) return null;
  const s = Math.round(Math.sqrt(D));
  if (s * s !== D) return null;

  const makeFrac = (num: number, den: number) => {
    const g = gcdInt(num, den);
    let rn = num / g;
    let rd = den / g;
    if (rd < 0) {
      rn = -rn;
      rd = -rd;
    }
    return { n: rn, d: rd };
  };

  const r1 = makeFrac(-B + s, 2 * A);
  const r2 = makeFrac(-B - s, 2 * A);
  const f1 = formatLinearFactor(r1.n, r1.d);
  const f2 = formatLinearFactor(r2.n, r2.d);
  const aPrefix = a === 1 ? '' : a === -1 ? '−' : `${fmt(a, 2)}`;
  if (r1.n === r2.n && r1.d === r2.d) return `${aPrefix}${f1}² = 0`;
  return `${aPrefix}${f1}${f2} = 0`;
}

const EquationSolverLab: React.FC = () => {
  const [mode, setMode] = useState<SolverMode>('quadratic');

  // Linear: ax + b = c
  const [linA, setLinA] = useState(2);
  const [linB, setLinB] = useState(-4);
  const [linC, setLinC] = useState(6);

  // Quadratic: ax² + bx + c = 0
  const [qA, setQA] = useState(1);
  const [qB, setQB] = useState(-3);
  const [qC, setQC] = useState(-4);

  // System: a1*x + b1*y = c1, a2*x + b2*y = c2
  const [sys, setSys] = useState({ a1: 2, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1 });

  const setSysField = (key: keyof typeof sys, raw: string) => {
    const v = parseFloat(raw);
    if (Number.isFinite(v)) setSys((prev) => ({ ...prev, [key]: v }));
  };

  // Solve Linear
  const linSol = useMemo(() => {
    const steps: StepItem[] = [
      { text: 'المعادلة الأصلية:', formula: `${fmt(linA)}x ${linB >= 0 ? '+' : '−'} ${fmt(Math.abs(linB))} = ${fmt(linC)}` },
    ];
    const rhs = linC - linB;
    steps.push({ text: 'ننقل الحد الثابت إلى الطرف الآخر بعكس الإشارة:', formula: `${fmt(linA)}x = ${fmt(linC)} − (${fmt(linB)}) = ${fmt(rhs)}` });
    if (linA === 0) {
      if (rhs === 0) {
        steps.push({ text: 'الطرفان متطابقان (0 = 0)، لذا يوجد عدد لا نهائي من الحلول.' });
        return { kind: 'infinite' as const, x: null as number | null, steps };
      }
      steps.push({ text: 'معامل x يساوي صفراً والطرف الآخر لا يساوي صفراً، لذا لا يوجد حل.' });
      return { kind: 'none' as const, x: null as number | null, steps };
    }
    const x = rhs / linA;
    steps.push({ text: 'نقسم الطرفين على معامل x:', formula: `x = ${fmt(rhs)} / ${fmt(linA)} = ${fmt(x, 3)}` });
    return { kind: 'unique' as const, x, steps };
  }, [linA, linB, linC]);

  // Solve Quadratic
  const quadSol = useMemo(() => {
    const steps: StepItem[] = [
      {
        text: 'المعادلة بالصورة القياسية:',
        formula: `${fmt(qA)}x² ${qB >= 0 ? '+' : '−'} ${fmt(Math.abs(qB))}x ${qC >= 0 ? '+' : '−'} ${fmt(Math.abs(qC))} = 0`,
      },
    ];
    if (qA === 0) {
      if (qB === 0) {
        steps.push({ text: qC === 0 ? 'المعادلة متطابقة (0 = 0): عدد لا نهائي من الحلول.' : 'المعادلة متناقضة: لا يوجد حل.' });
        return { kind: 'degenerate' as const, disc: 0, roots: [] as number[], complex: null as string | null, vertex: null as { x: number; y: number } | null, factored: null as string | null, steps };
      }
      const x = -qC / qB;
      steps.push({ text: 'لأن a = 0 تتحول إلى معادلة خطية:', formula: `x = ${fmt(-qC)} / ${fmt(qB)} = ${fmt(x, 3)}` });
      return { kind: 'degenerate' as const, disc: 0, roots: [x], complex: null, vertex: null, factored: null, steps };
    }

    const disc = qB * qB - 4 * qA * qC;
    const vx = -qB / (2 * qA);
    const vy = qA * vx * vx + qB * vx + qC;
    const factored = tryFactoredForm(qA, qB, qC);

    steps.push({
      text: 'نحسب المميّز Δ = b² − 4ac:',
      formula: `Δ = (${fmt(qB)})² − 4(${fmt(qA)})(${fmt(qC)}) = ${fmt(disc, 3)}`,
    });
    steps.push({
      text: 'إحداثيات رأس القطع المكافئ (−b/2a , f(−b/2a)):',
      formula: `V = (${fmt(vx, 2)}, ${fmt(vy, 2)})`,
    });

    if (disc > 1e-10) {
      const sq = Math.sqrt(disc);
      const r1 = (-qB + sq) / (2 * qA);
      const r2 = (-qB - sq) / (2 * qA);
      steps.push({
        text: 'المميّز موجب (Δ > 0)، لذا يوجد جذران حقيقيان مختلفان:',
        formula: `x₁ = (${fmt(-qB)} + ${fmt(sq, 3)}) / ${fmt(2 * qA)} = ${fmt(r1, 3)}   ,   x₂ = ${fmt(r2, 3)}`,
      });
      if (factored) {
        steps.push({ text: 'الصورة المحلَّلة إلى عوامل (لأن الجذرين نسبيان):', formula: factored });
      }
      return { kind: 'two-real' as const, disc, roots: [r1, r2], complex: null, vertex: { x: vx, y: vy }, factored, steps };
    }

    if (Math.abs(disc) <= 1e-10) {
      const r = -qB / (2 * qA);
      steps.push({
        text: 'المميّز يساوي صفراً (Δ = 0)، لذا يوجد جذر حقيقي واحد مكرّر:',
        formula: `x = −(${fmt(qB)}) / (2·${fmt(qA)}) = ${fmt(r, 3)}`,
      });
      if (factored) {
        steps.push({ text: 'الصورة المحلَّلة:', formula: factored });
      }
      return { kind: 'one-real' as const, disc: 0, roots: [r], complex: null, vertex: { x: vx, y: vy }, factored, steps };
    }

    const realPart = -qB / (2 * qA);
    const imagPart = Math.sqrt(-disc) / Math.abs(2 * qA);
    const complex = `${fmt(realPart, 2)} ± ${fmt(imagPart, 2)}i`;
    steps.push({
      text: 'المميّز سالب (Δ < 0)، لذا لا توجد جذور حقيقية، والجذران مركّبان مترافقان:',
      formula: `x = ${complex}`,
    });
    return { kind: 'complex' as const, disc, roots: [] as number[], complex, vertex: { x: vx, y: vy }, factored: null, steps };
  }, [qA, qB, qC]);

  // Solve 2x2 System via Cramer's Rule
  const sysSol = useMemo(() => {
    const { a1, b1, c1, a2, b2, c2 } = sys;
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;
    const steps: StepItem[] = [
      { text: 'محدّد المعاملات (D):', formula: `D = (${fmt(a1)})(${fmt(b2)}) − (${fmt(a2)})(${fmt(b1)}) = ${fmt(D, 3)}` },
      { text: 'محدّد المتغيّر x (Dx):', formula: `Dx = (${fmt(c1)})(${fmt(b2)}) − (${fmt(c2)})(${fmt(b1)}) = ${fmt(Dx, 3)}` },
      { text: 'محدّد المتغيّر y (Dy):', formula: `Dy = (${fmt(a1)})(${fmt(c2)}) − (${fmt(a2)})(${fmt(c1)}) = ${fmt(Dy, 3)}` },
    ];
    if (Math.abs(D) < 1e-10) {
      if (Math.abs(Dx) < 1e-10 && Math.abs(Dy) < 1e-10) {
        steps.push({ text: 'D = Dx = Dy = 0: المستقيمان متطابقان ويوجد عدد لا نهائي من الحلول.' });
        return { kind: 'infinite' as const, D, Dx, Dy, x: null as number | null, y: null as number | null, steps };
      }
      steps.push({ text: 'D = 0 مع Dx ≠ 0 أو Dy ≠ 0: المستقيمان متوازيان ولا يتقاطعان (لا يوجد حل).' });
      return { kind: 'none' as const, D, Dx, Dy, x: null as number | null, y: null as number | null, steps };
    }
    const x = Dx / D;
    const y = Dy / D;
    steps.push({
      text: 'بتطبيق قاعدة كرامر:',
      formula: `x = Dx / D = ${fmt(x, 3)}   ,   y = Dy / D = ${fmt(y, 3)}`,
    });
    return { kind: 'unique' as const, D, Dx, Dy, x, y, steps };
  }, [sys]);

  // Compute SVG plotting window
  const graph = useMemo(() => {
    let cx = 0;
    let cy = 0;
    let halfX = 8;
    let halfY = 6;

    if (mode === 'linear' && linSol.x !== null) {
      cx = linSol.x;
      cy = linC;
      halfX = Math.max(6, Math.abs(linSol.x) + 4);
      halfY = Math.max(6, Math.abs(linC) + 4);
    } else if (mode === 'quadratic' && quadSol.vertex) {
      cx = quadSol.vertex.x;
      cy = quadSol.vertex.y;
      const spreadX = quadSol.roots.length > 0 ? Math.max(...quadSol.roots.map((r) => Math.abs(r - cx))) : 3;
      halfX = Math.max(6, spreadX * 1.8 + 2);
      halfY = Math.max(6, Math.abs(cy) + 5);
    } else if (mode === 'system' && sysSol.x !== null && sysSol.y !== null) {
      cx = sysSol.x;
      cy = sysSol.y;
      halfX = Math.max(6, Math.abs(cx) + 4);
      halfY = Math.max(6, Math.abs(cy) + 4);
    }

    const xMin = cx - halfX;
    const xMax = cx + halfX;
    const yMin = cy - halfY;
    const yMax = cy + halfY;
    const sx = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (W - PAD * 2);
    const sy = (y: number) => H - PAD - ((y - yMin) / (yMax - yMin)) * (H - PAD * 2);
    return { xMin, xMax, yMin, yMax, sx, sy };
  }, [mode, linSol.x, linC, quadSol.vertex, quadSol.roots, sysSol.x, sysSol.y]);

  const sampleCurve = (fn: (x: number) => number): string => {
    const pts: string[] = [];
    const stepsCount = 160;
    for (let i = 0; i <= stepsCount; i++) {
      const x = graph.xMin + ((graph.xMax - graph.xMin) * i) / stepsCount;
      const y = fn(x);
      if (!Number.isFinite(y)) continue;
      const clampedY = Math.max(graph.yMin - 50, Math.min(graph.yMax + 50, y));
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${graph.sx(x).toFixed(1)} ${graph.sy(clampedY).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  /** Draw line ax + by = c clipped to graph bounds. */
  const lineSegment = (a: number, b: number, c: number): { x1: number; y1: number; x2: number; y2: number } | null => {
    if (a === 0 && b === 0) return null;
    if (Math.abs(b) > 1e-9) {
      const y1 = (c - a * graph.xMin) / b;
      const y2 = (c - a * graph.xMax) / b;
      return { x1: graph.sx(graph.xMin), y1: graph.sy(y1), x2: graph.sx(graph.xMax), y2: graph.sy(y2) };
    }
    const x = c / a;
    return { x1: graph.sx(x), y1: PAD, x2: graph.sx(x), y2: H - PAD };
  };

  const activeSteps = mode === 'linear' ? linSol.steps : mode === 'quadratic' ? quadSol.steps : sysSol.steps;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="نوع المعادلة">
            <LabChoice
              label="اختر نوع المعادلة"
              value={mode}
              onChange={setMode}
              options={[
                { id: 'linear', label: 'خطية (ax+b=c)' },
                { id: 'quadratic', label: 'تربيعية (ax²+bx+c=0)' },
                { id: 'system', label: 'نظام معادلتين (كرامر)' },
              ]}
            />
          </LabPanel>

          <LabPanel title="المعاملات">
            {mode === 'linear' && (
              <div className="space-y-4">
                <LabSlider label="المعامل a" value={linA} min={-10} max={10} step={0.5} onChange={setLinA} />
                <LabSlider label="الحد الثابت b" value={linB} min={-15} max={15} step={0.5} onChange={setLinB} />
                <LabSlider label="الطرف الأيمن c" value={linC} min={-15} max={15} step={0.5} onChange={setLinC} />
              </div>
            )}

            {mode === 'quadratic' && (
              <div className="space-y-4">
                <LabSlider label="معامل x² (a)" value={qA} min={-6} max={6} step={0.5} onChange={setQA} />
                <LabSlider label="معامل x (b)" value={qB} min={-12} max={12} step={0.5} onChange={setQB} />
                <LabSlider label="الحد الثابت (c)" value={qC} min={-12} max={12} step={0.5} onChange={setQC} />
              </div>
            )}

            {mode === 'system' && (
              <div className="space-y-3 text-xs">
                <div className="font-bold text-muted-foreground">المعادلة (1): <code dir="ltr">a₁x + b₁y = c₁</code></div>
                <div className="grid grid-cols-3 gap-2" dir="ltr">
                  {(['a1', 'b1', 'c1'] as const).map((k) => (
                    <label key={k} className="space-y-1">
                      <span className="block font-mono text-[11px] font-bold text-muted-foreground">{k}</span>
                      <Input
                        type="number"
                        step="0.5"
                        value={sys[k]}
                        onChange={(e) => setSysField(k, e.target.value)}
                        className="h-9 font-mono"
                      />
                    </label>
                  ))}
                </div>
                <div className="font-bold text-muted-foreground">المعادلة (2): <code dir="ltr">a₂x + b₂y = c₂</code></div>
                <div className="grid grid-cols-3 gap-2" dir="ltr">
                  {(['a2', 'b2', 'c2'] as const).map((k) => (
                    <label key={k} className="space-y-1">
                      <span className="block font-mono text-[11px] font-bold text-muted-foreground">{k}</span>
                      <Input
                        type="number"
                        step="0.5"
                        value={sys[k]}
                        onChange={(e) => setSysField(k, e.target.value)}
                        className="h-9 font-mono"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </LabPanel>

          <LabPanel title="خطوات الحل">
            <ol className="space-y-2.5 text-xs">
              {activeSteps.map((st, idx) => (
                <li key={idx} className="rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-black text-primary-foreground">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-bold text-foreground">{st.text}</div>
                      {st.formula && (
                        <code className="block overflow-x-auto rounded-lg bg-card px-2 py-1 font-mono text-xs font-bold text-primary" dir="ltr">
                          {st.formula}
                        </code>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </LabPanel>
        </>
      }
      stage={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="التمثيل البياني للمعادلة ونقاط الجذور أو التقاطع"
        >
          <defs>
            <clipPath id="eq-plot-clip">
              <rect x={PAD} y={PAD} width={W - PAD * 2} height={H - PAD * 2} />
            </clipPath>
          </defs>

          {/* Grid */}
          <g className="stroke-border" strokeWidth={1}>
            {Array.from({ length: 9 }, (_, i) => graph.xMin + ((graph.xMax - graph.xMin) * i) / 8).map((vx, i) => (
              <g key={`gx${i}`}>
                <line x1={graph.sx(vx)} y1={PAD} x2={graph.sx(vx)} y2={H - PAD} opacity={0.6} />
                <text x={graph.sx(vx)} y={H - PAD + 16} textAnchor="middle" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                  {fmt(vx, 1)}
                </text>
              </g>
            ))}
            {Array.from({ length: 7 }, (_, i) => graph.yMin + ((graph.yMax - graph.yMin) * i) / 6).map((vy, i) => (
              <g key={`gy${i}`}>
                <line x1={PAD} y1={graph.sy(vy)} x2={W - PAD} y2={graph.sy(vy)} opacity={0.6} />
                <text x={PAD - 6} y={graph.sy(vy) + 3} textAnchor="end" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                  {fmt(vy, 1)}
                </text>
              </g>
            ))}
          </g>

          {/* Coordinate axes if inside view */}
          <g clipPath="url(#eq-plot-clip)">
            {graph.yMin <= 0 && graph.yMax >= 0 && (
              <line x1={PAD} y1={graph.sy(0)} x2={W - PAD} y2={graph.sy(0)} className="stroke-foreground" strokeWidth={1.6} />
            )}
            {graph.xMin <= 0 && graph.xMax >= 0 && (
              <line x1={graph.sx(0)} y1={PAD} x2={graph.sx(0)} y2={H - PAD} className="stroke-foreground" strokeWidth={1.6} />
            )}

            {/* Linear plot */}
            {mode === 'linear' && (
              <>
                <path d={sampleCurve((x) => linA * x + linB)} fill="none" className="stroke-primary" strokeWidth={3} />
                <line
                  x1={PAD}
                  y1={graph.sy(linC)}
                  x2={W - PAD}
                  y2={graph.sy(linC)}
                  strokeWidth={2.2}
                  strokeDasharray="6 5"
                  style={{ stroke: 'hsl(var(--chart-4))' }}
                />
                {linSol.x !== null && (
                  <g>
                    <circle cx={graph.sx(linSol.x)} cy={graph.sy(linC)} r={6.5} className="fill-destructive stroke-card" strokeWidth={2.5} />
                    <text
                      x={graph.sx(linSol.x) + 10}
                      y={graph.sy(linC) - 10}
                      className="fill-destructive font-mono text-[12px] font-black"
                      direction="ltr"
                    >
                      ({fmt(linSol.x, 2)}, {fmt(linC, 1)})
                    </text>
                  </g>
                )}
              </>
            )}

            {/* Quadratic plot */}
            {mode === 'quadratic' && (
              <>
                <path d={sampleCurve((x) => qA * x * x + qB * x + qC)} fill="none" className="stroke-primary" strokeWidth={3} />
                {quadSol.vertex && (
                  <g>
                    <circle cx={graph.sx(quadSol.vertex.x)} cy={graph.sy(quadSol.vertex.y)} r={5.5} className="fill-gold stroke-card" strokeWidth={2} />
                    <text
                      x={graph.sx(quadSol.vertex.x)}
                      y={graph.sy(quadSol.vertex.y) + (qA >= 0 ? 18 : -12)}
                      textAnchor="middle"
                      className="fill-gold font-mono text-[11px] font-black"
                      direction="ltr"
                    >
                      V({fmt(quadSol.vertex.x, 2)}, {fmt(quadSol.vertex.y, 2)})
                    </text>
                  </g>
                )}
                {quadSol.roots.map((r, i) => (
                  <g key={i}>
                    <circle cx={graph.sx(r)} cy={graph.sy(0)} r={6.5} className="fill-destructive stroke-card" strokeWidth={2.5} />
                    <text
                      x={graph.sx(r)}
                      y={graph.sy(0) - 12}
                      textAnchor="middle"
                      className="fill-destructive font-mono text-[11px] font-black"
                      direction="ltr"
                    >
                      x{quadSol.roots.length > 1 ? i + 1 : ''}={fmt(r, 2)}
                    </text>
                  </g>
                ))}
              </>
            )}

            {/* System plot */}
            {mode === 'system' && (
              <>
                {(() => {
                  const l1 = lineSegment(sys.a1, sys.b1, sys.c1);
                  const l2 = lineSegment(sys.a2, sys.b2, sys.c2);
                  return (
                    <>
                      {l1 && <line {...l1} className="stroke-primary" strokeWidth={3} />}
                      {l2 && <line {...l2} strokeWidth={3} style={{ stroke: 'hsl(var(--chart-4))' }} />}
                    </>
                  );
                })()}
                {sysSol.x !== null && sysSol.y !== null && (
                  <g>
                    <circle cx={graph.sx(sysSol.x)} cy={graph.sy(sysSol.y)} r={6.5} className="fill-destructive stroke-card" strokeWidth={2.5} />
                    <text
                      x={graph.sx(sysSol.x) + 10}
                      y={graph.sy(sysSol.y) - 10}
                      className="fill-destructive font-mono text-[12px] font-black"
                      direction="ltr"
                    >
                      ({fmt(sysSol.x, 2)}, {fmt(sysSol.y, 2)})
                    </text>
                  </g>
                )}
              </>
            )}
          </g>

          <rect x={PAD} y={PAD} width={W - PAD * 2} height={H - PAD * 2} fill="none" className="stroke-border" strokeWidth={1.5} />
        </svg>
      }
      footer={
        <>
          {mode === 'linear' && (
            <LabReadouts
              items={[
                { label: 'الحل (x)', value: linSol.x !== null ? fmt(linSol.x, 3) : linSol.kind === 'infinite' ? '∞ حلول' : 'لا يوجد حل' },
                { label: 'الميل (a)', value: fmt(linA, 2), tone: 'gold' },
                { label: 'المقطع الصادي (b)', value: fmt(linB, 2), tone: 'success' },
                { label: 'الطرف الأيمن (c)', value: fmt(linC, 2), tone: 'warning' },
              ]}
            />
          )}

          {mode === 'quadratic' && (
            <LabReadouts
              items={[
                { label: 'المميّز (Δ)', value: fmt(quadSol.disc, 2), tone: quadSol.disc < 0 ? 'destructive' : 'gold' },
                {
                  label: 'الجذور',
                  value:
                    quadSol.roots.length === 2
                      ? `${fmt(quadSol.roots[0], 2)} , ${fmt(quadSol.roots[1], 2)}`
                      : quadSol.roots.length === 1
                        ? fmt(quadSol.roots[0], 2)
                        : quadSol.complex ?? '—',
                  tone: 'primary',
                },
                {
                  label: 'الرأس (h, k)',
                  value: quadSol.vertex ? `(${fmt(quadSol.vertex.x, 2)}, ${fmt(quadSol.vertex.y, 2)})` : '—',
                  tone: 'success',
                },
                { label: 'التحليل', value: quadSol.factored ? 'جذور نسبية' : 'غير قابل نسبياً', tone: 'warning' },
              ]}
            />
          )}

          {mode === 'system' && (
            <LabReadouts
              items={[
                { label: 'المحدّد (D)', value: fmt(sysSol.D, 2), tone: sysSol.D === 0 ? 'destructive' : 'gold' },
                { label: 'قيمة x', value: sysSol.x !== null ? fmt(sysSol.x, 3) : '—' },
                { label: 'قيمة y', value: sysSol.y !== null ? fmt(sysSol.y, 3) : '—', tone: 'success' },
                {
                  label: 'حالة النظام',
                  value: sysSol.kind === 'unique' ? 'حل وحيد' : sysSol.kind === 'infinite' ? '∞ حلول' : 'لا يوجد حل',
                  tone: sysSol.kind === 'unique' ? 'success' : 'warning',
                },
              ]}
            />
          )}

          <LabLaw
            title="القوانين المستخدمة"
            formulas={
              mode === 'linear'
                ? ['ax + b = c', 'x = (c − b) / a  (a ≠ 0)']
                : mode === 'quadratic'
                  ? ['Δ = b² − 4ac', 'x = (−b ± √Δ) / (2a)', 'V = (−b / 2a, f(−b / 2a))']
                  : ['D = a₁b₂ − a₂b₁', 'x = Dx / D', 'y = Dy / D  (D ≠ 0)']
            }
            note="النقاط الحمراء على الرسم البياني تشير إلى الجذور الحقيقية أو نقطة التقاطع، والنقطة الذهبية تشير إلى رأس القطع المكافئ."
          />
        </>
      }
    />
  );
};

export default EquationSolverLab;
