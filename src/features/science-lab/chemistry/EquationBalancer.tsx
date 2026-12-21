import React, { useMemo, useState } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '../LabKit';
import { ELEMENTS_BY_SYMBOL, parseFormula, renderFormula } from './formula';

/** موازنة المعادلات الكيميائية: حل الفضاء الصفري لمصفوفة العناصر بحذف غاوس الكسري الدقيق (BigInt). */

interface Frac {
  n: bigint;
  d: bigint;
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcm(a: bigint, b: bigint): bigint {
  return (a / gcd(a, b)) * b;
}

function frac(n: bigint, d: bigint = 1n): Frac {
  if (n === 0n) return { n: 0n, d: 1n };
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

const fSub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const fMul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
const fDiv = (a: Frac, b: Frac): Frac => frac(a.n * b.d, a.d * b.n);
const fNeg = (a: Frac): Frac => ({ n: -a.n, d: a.d });

/** Find a strictly positive integer null-space vector for M·x = 0 via exact BigInt RREF. */
function solveNullSpacePositive(matrix: number[][]): { ok: true; coeffs: number[]; multiple: boolean } | { ok: false } {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return { ok: false };

  const A: Frac[][] = matrix.map((row) => row.map((v) => frac(BigInt(v))));
  const pivotCols: number[] = [];
  let r = 0;

  for (let c = 0; c < cols && r < rows; c++) {
    let pivot = r;
    while (pivot < rows && A[pivot][c].n === 0n) pivot++;
    if (pivot === rows) continue;
    [A[r], A[pivot]] = [A[pivot], A[r]];
    const pv = A[r][c];
    for (let j = c; j < cols; j++) A[r][j] = fDiv(A[r][j], pv);
    for (let i = 0; i < rows; i++) {
      if (i !== r && A[i][c].n !== 0n) {
        const factor = A[i][c];
        for (let j = c; j < cols; j++) {
          A[i][j] = fSub(A[i][j], fMul(factor, A[r][j]));
        }
      }
    }
    pivotCols.push(c);
    r++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  if (freeCols.length === 0) return { ok: false };

  // Build basis vectors for null space
  const basis: Frac[][] = freeCols.map((fc) => {
    const vec: Frac[] = Array.from({ length: cols }, () => frac(0n));
    vec[fc] = frac(1n);
    pivotCols.forEach((pc, rowIdx) => {
      vec[pc] = fNeg(A[rowIdx][fc]);
    });
    return vec;
  });

  // Convert rational vector to reduced positive integers if possible
  const toPositiveInts = (vec: Frac[]): number[] | null => {
    let commonDen = 1n;
    for (const v of vec) commonDen = lcm(commonDen, v.d);
    let ints = vec.map((v) => (v.n * commonDen) / v.d);
    if (ints.every((v) => v < 0n)) ints = ints.map((v) => -v);
    if (ints.some((v) => v <= 0n)) return null;
    let g = ints[0];
    for (const v of ints) g = gcd(g, v);
    const reduced = ints.map((v) => Number(v / g));
    if (reduced.some((v) => !Number.isSafeInteger(v) || v <= 0)) return null;
    return reduced;
  };

  if (basis.length === 1) {
    const res = toPositiveInts(basis[0]);
    return res ? { ok: true, coeffs: res, multiple: false } : { ok: false };
  }

  // Multiple free variables: sum basis vectors with unit weights to check for a valid positive solution
  const combined: Frac[] = Array.from({ length: cols }, (_, c) =>
    basis.reduce((acc, b) => frac(acc.n * b[c].d + b[c].n * acc.d, acc.d * b[c].d), frac(0n)),
  );
  const res = toPositiveInts(combined);
  if (res) return { ok: true, coeffs: res, multiple: true };
  return { ok: false };
}

interface BalancedResult {
  ok: true;
  reactants: { formula: string; coeff: number }[];
  products: { formula: string; coeff: number }[];
  elements: { symbol: string; name: string; left: number; right: number }[];
  multiple: boolean;
}

type BalanceOutcome = BalancedResult | { ok: false; error: string };

function balanceEquation(input: string): BalanceOutcome {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: 'أدخل معادلة كيميائية للموازنة، مثل Fe + O2 -> Fe2O3.' };

  const arrowParts = trimmed.split(/\s*(?:->|-->|=>|→|⟶|=)\s*/);
  if (arrowParts.length !== 2 || !arrowParts[0].trim() || !arrowParts[1].trim()) {
    return {
      ok: false,
      error: 'يجب فصل المتفاعلات عن النواتج بسهم واحد مثل -> أو → أو علامة =.',
    };
  }

  const splitSide = (side: string) =>
    side
      .split('+')
      .map((s) => s.trim().replace(/^\d+\s*/, '')) // strip any user-typed leading coefficients
      .filter(Boolean);

  const leftRaw = splitSide(arrowParts[0]);
  const rightRaw = splitSide(arrowParts[1]);

  if (leftRaw.length === 0 || rightRaw.length === 0) {
    return { ok: false, error: 'تأكد من وجود صيغ كيميائية في كلا طرفي المعادلة.' };
  }

  const parsedLeft: { formula: string; counts: Record<string, number> }[] = [];
  const parsedRight: { formula: string; counts: Record<string, number> }[] = [];
  const elemOrder: string[] = [];
  const leftElems = new Set<string>();
  const rightElems = new Set<string>();

  for (const f of leftRaw) {
    const res = parseFormula(f);
    if ('error' in res) return { ok: false, error: res.error };
    parsedLeft.push({ formula: f, counts: res.counts });
    for (const sym of res.order) {
      leftElems.add(sym);
      if (!elemOrder.includes(sym)) elemOrder.push(sym);
    }
  }

  for (const f of rightRaw) {
    const res = parseFormula(f);
    if ('error' in res) return { ok: false, error: res.error };
    parsedRight.push({ formula: f, counts: res.counts });
    for (const sym of res.order) {
      rightElems.add(sym);
      if (!elemOrder.includes(sym)) elemOrder.push(sym);
    }
  }

  for (const sym of elemOrder) {
    if (!leftElems.has(sym) || !rightElems.has(sym)) {
      return {
        ok: false,
        error: `لا يمكن موازنة المعادلة: العنصر "${sym}" موجود في طرف واحد فقط.`,
      };
    }
  }

  // Element matrix: reactants positive, products negative
  const matrix = elemOrder.map((sym) => [
    ...parsedLeft.map((sp) => sp.counts[sym] ?? 0),
    ...parsedRight.map((sp) => -(sp.counts[sym] ?? 0)),
  ]);

  const solved = solveNullSpacePositive(matrix);
  if (!solved.ok) {
    return {
      ok: false,
      error: 'تعذّرت موازنة هذه المعادلة بمعاملات صحيحة موجبة. تحقّق من صحة الصيغ الكيميائية في الطرفين.',
    };
  }

  const reactants = parsedLeft.map((sp, i) => ({ formula: sp.formula, coeff: solved.coeffs[i] }));
  const products = parsedRight.map((sp, i) => ({
    formula: sp.formula,
    coeff: solved.coeffs[parsedLeft.length + i],
  }));

  const elements = elemOrder.map((sym) => {
    const left = reactants.reduce((sum, r, i) => sum + r.coeff * (parsedLeft[i].counts[sym] ?? 0), 0);
    const right = products.reduce((sum, p, i) => sum + p.coeff * (parsedRight[i].counts[sym] ?? 0), 0);
    return {
      symbol: sym,
      name: ELEMENTS_BY_SYMBOL[sym]?.ar ?? sym,
      left,
      right,
    };
  });

  if (elements.some((e) => e.left !== e.right)) {
    return { ok: false, error: 'تعذّرت موازنة المعادلة بشكل دقيق.' };
  }

  return { ok: true, reactants, products, elements, multiple: solved.multiple };
}

const EXAMPLES = [
  { label: 'أكسدة الحديد', eq: 'Fe + O2 -> Fe2O3' },
  { label: 'احتراق الميثان', eq: 'CH4 + O2 -> CO2 + H2O' },
  { label: 'تعادل بأقواس', eq: 'Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O' },
  { label: 'ألومنيوم وحمض', eq: 'Al + HCl -> AlCl3 + H2' },
  { label: 'ملح متميّه', eq: 'CuSO4·5H2O -> CuSO4 + H2O' },
  { label: 'التنفس الخلوي', eq: 'C6H12O6 + O2 -> CO2 + H2O' },
  { label: 'تحميص البيريت', eq: 'FeS2 + O2 -> Fe2O3 + SO2' },
  { label: 'أكسدة واختزال', eq: 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2' },
] as const;

const EquationBalancer: React.FC = () => {
  const [input, setInput] = useState('Fe + O2 -> Fe2O3');
  const outcome = useMemo(() => balanceEquation(input), [input]);

  const totalCoeffs = outcome.ok
    ? outcome.reactants.reduce((s, r) => s + r.coeff, 0) + outcome.products.reduce((s, p) => s + p.coeff, 0)
    : 0;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="أدخل المعادلة الكيميائية">
            <div className="space-y-3">
              <label htmlFor="chem-eq-input" className="block text-xs font-bold text-muted-foreground">
                استخدم <code dir="ltr">-&gt;</code> أو <code dir="ltr">→</code> أو <code dir="ltr">=</code> بين الطرفين (يدعم الأقواس والأملاح المتميّهة <code dir="ltr">·</code>)
              </label>
              <Input
                id="chem-eq-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Fe + O2 -> Fe2O3"
                dir="ltr"
                className="font-mono text-base"
              />
            </div>
          </LabPanel>

          <LabPanel title="أمثلة جاهزة (8 معادلات)">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {EXAMPLES.map((ex) => (
                <Button
                  key={ex.eq}
                  type="button"
                  variant={input.trim() === ex.eq ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setInput(ex.eq)}
                  className="h-auto justify-between gap-2 px-3 py-2 text-right"
                >
                  <span className="text-xs font-bold">{ex.label}</span>
                  <code className="truncate font-mono text-[11px] opacity-80" dir="ltr">
                    {ex.eq}
                  </code>
                </Button>
              ))}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-5 sm:p-6">
          {'error' in outcome ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-black">تعذّرت الموازنة</div>
                <p className="mt-1 text-xs leading-relaxed text-foreground">{outcome.error}</p>
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="mb-2 text-xs font-bold text-muted-foreground">المعادلة الموزونة</div>
                <div
                  dir="ltr"
                  className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-3 rounded-2xl border border-border bg-card px-4 py-6 text-center font-mono text-lg font-bold text-foreground sm:text-2xl"
                >
                  {outcome.reactants.map((r, i) => (
                    <React.Fragment key={`r-${i}`}>
                      {i > 0 && <span className="text-muted-foreground">+</span>}
                      <span className="inline-flex items-baseline gap-1">
                        {r.coeff > 1 && (
                          <span className="rounded-lg bg-primary px-2 py-0.5 text-base font-black text-primary-foreground sm:text-xl">
                            {r.coeff}
                          </span>
                        )}
                        <span>{renderFormula(r.formula)}</span>
                      </span>
                    </React.Fragment>
                  ))}
                  <span className="px-2 text-gold font-black">→</span>
                  {outcome.products.map((p, i) => (
                    <React.Fragment key={`p-${i}`}>
                      {i > 0 && <span className="text-muted-foreground">+</span>}
                      <span className="inline-flex items-baseline gap-1">
                        {p.coeff > 1 && (
                          <span className="rounded-lg bg-primary px-2 py-0.5 text-base font-black text-primary-foreground sm:text-xl">
                            {p.coeff}
                          </span>
                        )}
                        <span>{renderFormula(p.formula)}</span>
                      </span>
                    </React.Fragment>
                  ))}
                </div>
                {outcome.multiple && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    ملاحظة: لهذه المعادلة أكثر من موازنة مستقلة؛ تم عرض أبسط مجموعة معاملات صحيحة موجبة.
                  </p>
                )}
              </div>

              {/* Visual SVG comparison of atom counts */}
              <svg
                viewBox={`0 0 700 ${Math.max(120, outcome.elements.length * 42 + 44)}`}
                className="block h-auto w-full rounded-2xl border border-border bg-card"
                role="img"
                aria-label="مخطط تساوي عدد ذرات كل عنصر بين المتفاعلات والنواتج"
              >
                <text x={350} y={24} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
                  توازن الذرات: المتفاعلات (يسار) = النواتج (يمين)
                </text>
                {(() => {
                  const maxAtom = Math.max(...outcome.elements.map((e) => e.left), 1);
                  const barMax = 210;
                  return outcome.elements.map((el, idx) => {
                    const y = 44 + idx * 40;
                    const barW = (el.left / maxAtom) * barMax;
                    return (
                      <g key={el.symbol}>
                        <rect x={350 - 38 - barW} y={y} width={barW} height={22} rx={6} className="fill-primary" opacity={0.85} />
                        <text x={350 - 44 - barW} y={y + 15} textAnchor="end" className="fill-foreground font-mono text-[12px] font-bold">
                          {el.left}
                        </text>
                        <rect x={350 - 30} y={y} width={60} height={22} rx={11} className="fill-accent" />
                        <text x={350} y={y + 15} textAnchor="middle" className="fill-accent-foreground font-mono text-[12px] font-black">
                          {el.symbol}
                        </text>
                        <rect x={350 + 38} y={y} width={barW} height={22} rx={6} className="fill-success" opacity={0.85} />
                        <text x={350 + 44 + barW} y={y + 15} textAnchor="start" className="fill-foreground font-mono text-[12px] font-bold">
                          {el.right} ✓
                        </text>
                      </g>
                    );
                  });
                })()}
              </svg>

              {/* Atom count table */}
              <div className="overflow-x-auto rounded-2xl border border-border bg-card p-3">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 pe-3 font-bold">العنصر</th>
                      <th className="px-3 py-2 font-bold">المتفاعلات</th>
                      <th className="px-3 py-2 font-bold">النواتج</th>
                      <th className="py-2 ps-3 font-bold">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outcome.elements.map((el) => (
                      <tr key={el.symbol} className="border-b border-border/60 last:border-0">
                        <td className="py-2 pe-3 font-bold">
                          <span className="font-mono text-primary" dir="ltr">{el.symbol}</span>
                          <span className="ms-2 text-xs text-muted-foreground">{el.name}</span>
                        </td>
                        <td className="px-3 py-2 font-mono font-bold" dir="ltr">{el.left}</td>
                        <td className="px-3 py-2 font-mono font-bold" dir="ltr">{el.right}</td>
                        <td className="py-2 ps-3">
                          <span className="inline-flex items-center gap-1 font-bold text-success">
                            <Check className="h-4 w-4" /> متوازن
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'عدد المتفاعلات', value: outcome.ok ? fmt(outcome.reactants.length, 0) : '—' },
              { label: 'عدد النواتج', value: outcome.ok ? fmt(outcome.products.length, 0) : '—', tone: 'gold' },
              { label: 'عدد العناصر', value: outcome.ok ? fmt(outcome.elements.length, 0) : '—', tone: 'success' },
              { label: 'مجموع المعاملات', value: outcome.ok ? fmt(totalCoeffs, 0) : '—', tone: 'warning' },
            ]}
          />
          <LabLaw
            title="قانون حفظ الكتلة"
            formulas={['Σ(ذرات العنصر في المتفاعلات) = Σ(ذرات العنصر في النواتج)', 'M · x = 0']}
            note="تُحل المعادلة بتكوين مصفوفة العناصر وحساب الفضاء الصفري الدقيق بالكسور الصحيحة لضمان أصغر معاملات صحيحة موجبة."
          />
        </>
      }
    />
  );
};

export default EquationBalancer;
