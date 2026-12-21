import React, { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '../LabKit';

/** حاسبة المصفوفات (2×2 و 3×3): الجمع والطرح والضرب والمنقول والمحدد والنظير الضربي بالكسور الدقيقة والخطوات. */

type MatSize = '2' | '3';
type MatOp = 'add' | 'sub' | 'mul' | 'scale' | 'det' | 'inv' | 'trans';

interface Frac {
  n: bigint;
  d: bigint;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function makeFrac(n: bigint, d: bigint = 1n): Frac {
  if (n === 0n) return { n: 0n, d: 1n };
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBig(n, d);
  return { n: n / g, d: d / g };
}

/** Convert decimal number (up to 4 decimals) to an exact BigInt fraction. */
function toFrac(val: number): Frac {
  if (!Number.isFinite(val)) return { n: 0n, d: 1n };
  const s = val.toFixed(4).replace(/\.?0+$/, '');
  if (!s.includes('.')) return makeFrac(BigInt(s || '0'), 1n);
  const [intPart, decPart] = s.split('.');
  const scale = 10n ** BigInt(decPart.length);
  const neg = intPart.startsWith('-');
  const absInt = BigInt(neg ? intPart.slice(1) : intPart);
  const num = absInt * scale + BigInt(decPart);
  return makeFrac(neg ? -num : num, scale);
}

const fAdd = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.d + b.n * a.d, a.d * b.d);
const fSub = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.d - b.n * a.d, a.d * b.d);
const fMul = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.n, a.d * b.d);
const fDiv = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.d, a.d * b.n);
const fNeg = (a: Frac): Frac => ({ n: -a.n, d: a.d });

function fmtFrac(f: Frac): string {
  if (f.d === 1n) return f.n.toString();
  return `${f.n.toString()}/${f.d.toString()}`;
}

function det2(m: Frac[][]): Frac {
  return fSub(fMul(m[0][0], m[1][1]), fMul(m[0][1], m[1][0]));
}

function minorMat(m: Frac[][], skipR: number, skipC: number): Frac[][] {
  return m
    .filter((_, r) => r !== skipR)
    .map((row) => row.filter((_, c) => c !== skipC));
}

function detMat(m: Frac[][]): Frac {
  if (m.length === 2) return det2(m);
  const c0 = fMul(m[0][0], det2(minorMat(m, 0, 0)));
  const c1 = fMul(m[0][1], det2(minorMat(m, 0, 1)));
  const c2 = fMul(m[0][2], det2(minorMat(m, 0, 2)));
  return fAdd(fSub(c0, c1), c2);
}

function cofactorMatrix(m: Frac[][]): Frac[][] {
  const n = m.length;
  if (n === 2) {
    return [
      [m[1][1], fNeg(m[1][0])],
      [fNeg(m[0][1]), m[0][0]],
    ];
  }
  return Array.from({ length: 3 }, (_, r) =>
    Array.from({ length: 3 }, (_, c) => {
      const subDet = det2(minorMat(m, r, c));
      return (r + c) % 2 === 1 ? fNeg(subDet) : subDet;
    }),
  );
}

function transposeMat(m: Frac[][]): Frac[][] {
  const n = m.length;
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => m[c][r]));
}

const DEFAULT_A: number[][] = [
  [2, 1, 0],
  [1, 3, 2],
  [0, 1, 2],
];

const DEFAULT_B: number[][] = [
  [1, 0, 2],
  [-1, 2, 1],
  [3, 1, 0],
];

const MatrixGridView: React.FC<{ title?: string; matrix: Frac[][]; accent?: boolean }> = ({ title, matrix, accent }) => (
  <div className="inline-flex flex-col items-center gap-1.5">
    {title && <div className="text-xs font-bold text-muted-foreground">{title}</div>}
    <div
      dir="ltr"
      className={`inline-grid gap-1.5 rounded-2xl border-x-4 px-3 py-2.5 ${
        accent ? 'border-primary bg-primary/5' : 'border-foreground/50 bg-card'
      }`}
      style={{ gridTemplateColumns: `repeat(${matrix.length}, minmax(3.2rem, 1fr))` }}
    >
      {matrix.flatMap((row, r) =>
        row.map((cell, c) => (
          <div
            key={`${r}-${c}`}
            className="flex min-h-[2.4rem] items-center justify-center rounded-xl border border-border bg-background px-2 font-mono text-sm font-black text-foreground"
          >
            {fmtFrac(cell)}
          </div>
        )),
      )}
    </div>
  </div>
);

const MatrixLab: React.FC = () => {
  const [sizeId, setSizeId] = useState<MatSize>('2');
  const [op, setOp] = useState<MatOp>('inv');
  const [matA, setMatA] = useState<number[][]>(DEFAULT_A);
  const [matB, setMatB] = useState<number[][]>(DEFAULT_B);
  const [scalarK, setScalarK] = useState(2);

  const n = Number(sizeId);
  const needsB = op === 'add' || op === 'sub' || op === 'mul';

  const A: Frac[][] = useMemo(
    () => Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => toFrac(matA[r][c]))),
    [matA, n],
  );
  const B: Frac[][] = useMemo(
    () => Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => toFrac(matB[r][c]))),
    [matB, n],
  );

  const updateCell = (which: 'A' | 'B', r: number, c: number, raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val)) return;
    const setter = which === 'A' ? setMatA : setMatB;
    setter((prev) => prev.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? val : v)) : row)));
  };

  const computed = useMemo(() => {
    const detA = detMat(A);
    const cofA = cofactorMatrix(A);
    const adjA = transposeMat(cofA);

    let resultMat: Frac[][] | null = null;
    let singular = false;

    if (op === 'add') {
      resultMat = A.map((row, r) => row.map((v, c) => fAdd(v, B[r][c])));
    } else if (op === 'sub') {
      resultMat = A.map((row, r) => row.map((v, c) => fSub(v, B[r][c])));
    } else if (op === 'mul') {
      resultMat = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (_, c) => {
          let sum = makeFrac(0n);
          for (let k = 0; k < n; k++) sum = fAdd(sum, fMul(A[r][k], B[k][c]));
          return sum;
        }),
      );
    } else if (op === 'scale') {
      const kf = toFrac(scalarK);
      resultMat = A.map((row) => row.map((v) => fMul(kf, v)));
    } else if (op === 'trans') {
      resultMat = transposeMat(A);
    } else if (op === 'inv') {
      if (detA.n === 0n) {
        singular = true;
      } else {
        resultMat = adjA.map((row) => row.map((v) => fDiv(v, detA)));
      }
    }

    // Build cofactor expansion formula for det(A)
    let detStepFormula = '';
    if (n === 2) {
      detStepFormula = `det(A) = (${fmtFrac(A[0][0])})(${fmtFrac(A[1][1])}) − (${fmtFrac(A[0][1])})(${fmtFrac(A[1][0])}) = ${fmtFrac(detA)}`;
    } else {
      const m0 = det2(minorMat(A, 0, 0));
      const m1 = det2(minorMat(A, 0, 1));
      const m2 = det2(minorMat(A, 0, 2));
      detStepFormula = `det(A) = (${fmtFrac(A[0][0])})·(${fmtFrac(m0)}) − (${fmtFrac(A[0][1])})·(${fmtFrac(m1)}) + (${fmtFrac(A[0][2])})·(${fmtFrac(m2)}) = ${fmtFrac(detA)}`;
    }

    return { detA, cofA, adjA, resultMat, singular, detStepFormula };
  }, [A, B, n, op, scalarK]);

  const opLabel: Record<MatOp, string> = {
    add: 'A + B',
    sub: 'A − B',
    mul: 'A × B',
    scale: `${scalarK} · A`,
    det: 'det(A)',
    inv: 'A⁻¹',
    trans: 'Aᵀ',
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="حجم المصفوفة والعملية">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">البُعد</div>
                <LabChoice
                  label="حجم المصفوفة"
                  value={sizeId}
                  onChange={setSizeId}
                  options={[
                    { id: '2', label: '2 × 2' },
                    { id: '3', label: '3 × 3' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">العملية</div>
                <LabChoice
                  label="اختر العملية الحسابية"
                  value={op}
                  onChange={setOp}
                  options={[
                    { id: 'add', label: 'A + B' },
                    { id: 'sub', label: 'A − B' },
                    { id: 'mul', label: 'A × B' },
                    { id: 'scale', label: 'k · A' },
                    { id: 'det', label: 'det(A)' },
                    { id: 'inv', label: 'A⁻¹' },
                    { id: 'trans', label: 'Aᵀ (المنقول)' },
                  ]}
                />
              </div>

              {op === 'scale' && (
                <LabSlider label="الثابت k" value={scalarK} min={-10} max={10} step={0.5} onChange={setScalarK} />
              )}
            </div>
          </LabPanel>

          <LabPanel title="المصفوفة A">
            <div className="space-y-3">
              <div className="grid gap-2" dir="ltr" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                {Array.from({ length: n }, (_, r) =>
                  Array.from({ length: n }, (_, c) => (
                    <input
                      key={`a-${r}-${c}`}
                      type="number"
                      step="any"
                      aria-label={`عنصر المصفوفة A صف ${r + 1} عمود ${c + 1}`}
                      value={matA[r][c]}
                      onChange={(e) => updateCell('A', r, c, e.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-background px-2 text-center font-mono text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  )),
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" size="sm" variant="outline" onClick={() => setMatA(DEFAULT_A)}>
                  مصفوفة قابلة للعكس
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setMatA([
                      [1, 2, 3],
                      [2, 4, 6],
                      [1, 1, 1],
                    ])
                  }
                >
                  مصفوفة منفردة (det=0)
                </Button>
              </div>
            </div>
          </LabPanel>

          {needsB && (
            <LabPanel title="المصفوفة B">
              <div className="grid gap-2" dir="ltr" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                {Array.from({ length: n }, (_, r) =>
                  Array.from({ length: n }, (_, c) => (
                    <input
                      key={`b-${r}-${c}`}
                      type="number"
                      step="any"
                      aria-label={`عنصر المصفوفة B صف ${r + 1} عمود ${c + 1}`}
                      value={matB[r][c]}
                      onChange={(e) => updateCell('B', r, c, e.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-background px-2 text-center font-mono text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  )),
                )}
              </div>
            </LabPanel>
          )}
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          <div className="text-sm font-black text-foreground">
            النتيجة:{' '}
            <code className="rounded-lg bg-accent px-2 py-0.5 font-mono text-accent-foreground" dir="ltr">
              {opLabel[op]}
            </code>
          </div>

          {/* Main Result Area */}
          <div className="flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-border bg-card p-5">
            {op === 'det' ? (
              <div className="space-y-2 text-center">
                <div className="text-xs font-bold text-muted-foreground">قيمة المحدّد</div>
                <div className="font-mono text-3xl font-black text-primary" dir="ltr">
                  det(A) = {fmtFrac(computed.detA)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {computed.detA.n === 0n ? 'المصفوفة منفردة (ليس لها نظير ضربي)' : 'المصفوفة غير منفردة (لها نظير ضربي وحيد)'}
                </div>
              </div>
            ) : computed.singular ? (
              <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <div className="font-black">لا يوجد نظير ضربي (A⁻¹)</div>
                  <p className="mt-1 text-xs leading-relaxed text-foreground">
                    لأن محدّد المصفوفة <code dir="ltr">det(A) = 0</code>، فالمصفوفة منفردة ولا يمكن القسمة على صفر لإيجاد النظير الضربي.
                  </p>
                </div>
              </div>
            ) : computed.resultMat ? (
              <MatrixGridView title={`الناتج (${opLabel[op]})`} matrix={computed.resultMat} accent />
            ) : null}
          </div>

          {/* Detailed Steps for det and inverse */}
          {(op === 'det' || op === 'inv') && (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
              <div className="text-xs font-black text-foreground">
                {op === 'det' ? 'خطوات حساب المحدّد (التوسيع بالعوامل المرافقة على الصف الأول)' : 'خطوات حساب النظير الضربي (A⁻¹ = adj(A) / det(A))'}
              </div>

              <div className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
                <div className="font-bold text-foreground">1. حساب المحدّد det(A):</div>
                <code className="block overflow-x-auto font-mono font-bold text-primary" dir="ltr">
                  {computed.detStepFormula}
                </code>
              </div>

              {op === 'inv' && !computed.singular && (
                <>
                  <div className="rounded-xl border border-border bg-background p-3 text-xs space-y-3">
                    <div className="font-bold text-foreground">
                      2. إيجاد مصفوفة العوامل المرافقة (C) ثم منقولها للحصول على المصفوفة الملحقة adj(A):
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-6">
                      <MatrixGridView title="مصفوفة العوامل المرافقة C" matrix={computed.cofA} />
                      <MatrixGridView title="المصفوفة الملحقة adj(A) = Cᵀ" matrix={computed.adjA} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-background p-3 text-xs">
                    <span className="font-bold text-foreground">3. القسمة على المحدّد: </span>
                    <code className="font-mono font-bold text-primary" dir="ltr">
                      A⁻¹ = (1 / {fmtFrac(computed.detA)}) · adj(A)
                    </code>
                    <span className="ms-1 text-muted-foreground">بالكسور المختصرة الدقيقة كما في الناتج أعلاه.</span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'حجم المصفوفة', value: `${n} × ${n}` },
              { label: 'محدّد المصفوفة det(A)', value: fmtFrac(computed.detA), tone: computed.detA.n === 0n ? 'destructive' : 'gold' },
              { label: 'قابلية العكس', value: computed.detA.n === 0n ? 'منفردة' : 'قابلة للعكس', tone: computed.detA.n === 0n ? 'destructive' : 'success' },
              { label: 'العملية الحالية', value: opLabel[op], tone: 'warning' },
            ]}
          />
          <LabLaw
            title="القواعد المستخدمة"
            formulas={['det(A₂×₂) = ad − bc', 'det(A₃×₃) = Σ (−1)ⁱ⁺ʲ a₁ⱼ M₁ⱼ', 'A⁻¹ = (1 / det(A)) · adj(A)', 'A · A⁻¹ = I']}
            note="تُجرى جميع الحسابات بالكسور الصحيحة الدقيقة (BigInt) لتجنّب أخطاء التقريب العشري وعرض النظير الضربي بصورة p/q."
          />
        </>
      }
    />
  );
};

export default MatrixLab;
