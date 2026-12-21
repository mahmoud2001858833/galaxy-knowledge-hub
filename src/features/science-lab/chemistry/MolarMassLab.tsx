import React, { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '../LabKit';
import { ELEMENTS_BY_SYMBOL, parseFormula, renderFormula } from './formula';

/** حاسبة الكتلة المولية: تحليل الصيغة، جدول مساهمة العناصر، مخطط دائري SVG، ومحول الكتلة ↔ المولات. */

const EXAMPLES = ['H2O', 'Ca(OH)2', 'CuSO4·5H2O', 'C6H12O6', 'H2SO4', 'Al2(SO4)3', 'NaCl'] as const;
const SLICE_TOKENS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--primary', '--success', '--warning'] as const;
const AVOGADRO = 6.02214076e23;

type ConvMode = 'm2n' | 'n2m';

function arcPath(cx: number, cy: number, rOuter: number, rInner: number, startAngle: number, endAngle: number): string {
  // Handle full circle (single element compound like O2 or Fe)
  if (endAngle - startAngle >= Math.PI * 2 - 1e-4) {
    return [
      `M ${cx} ${cy - rOuter}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${cy - rOuter}`,
      `Z`,
      `M ${cx} ${cy - rInner}`,
      `A ${rInner} ${rInner} 0 1 0 ${cx - 0.01} ${cy - rInner}`,
      `Z`,
    ].join(' ');
  }
  const x1 = cx + rOuter * Math.cos(startAngle);
  const y1 = cy + rOuter * Math.sin(startAngle);
  const x2 = cx + rOuter * Math.cos(endAngle);
  const y2 = cy + rOuter * Math.sin(endAngle);
  const x3 = cx + rInner * Math.cos(endAngle);
  const y3 = cy + rInner * Math.sin(endAngle);
  const x4 = cx + rInner * Math.cos(startAngle);
  const y4 = cy + rInner * Math.sin(startAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

const MolarMassLab: React.FC = () => {
  const [formula, setFormula] = useState('CuSO4·5H2O');
  const [convMode, setConvMode] = useState<ConvMode>('m2n');
  const [inputVal, setInputVal] = useState('100');
  const [hovered, setHovered] = useState<string | null>(null);

  const parsed = useMemo(() => parseFormula(formula), [formula]);

  const breakdown = useMemo(() => {
    if (!parsed.ok) return null;
    const rows = parsed.order.map((sym, idx) => {
      const el = ELEMENTS_BY_SYMBOL[sym];
      const count = parsed.counts[sym];
      const contrib = count * el.mass;
      return {
        symbol: sym,
        ar: el.ar,
        atomicMass: el.mass,
        count,
        contrib,
        token: SLICE_TOKENS[idx % SLICE_TOKENS.length],
      };
    });
    const molarMass = rows.reduce((s, r) => s + r.contrib, 0);
    const totalAtoms = rows.reduce((s, r) => s + r.count, 0);
    const withPercent = rows.map((r) => ({ ...r, percent: (r.contrib / molarMass) * 100 }));
    return { rows: withPercent, molarMass, totalAtoms };
  }, [parsed]);

  const numericIn = parseFloat(inputVal);
  const validIn = Number.isFinite(numericIn) && numericIn >= 0;
  const converted = useMemo(() => {
    if (!breakdown || !validIn) return null;
    if (convMode === 'm2n') {
      const moles = numericIn / breakdown.molarMass;
      return { mass: numericIn, moles, particles: moles * AVOGADRO };
    }
    const mass = numericIn * breakdown.molarMass;
    return { mass, moles: numericIn, particles: numericIn * AVOGADRO };
  }, [breakdown, convMode, numericIn, validIn]);

  // Donut slices geometry
  const slices = useMemo(() => {
    if (!breakdown) return [];
    let angle = -Math.PI / 2;
    return breakdown.rows.map((row) => {
      const sweep = (row.percent / 100) * Math.PI * 2;
      const start = angle;
      const end = angle + sweep;
      angle = end;
      return { ...row, start, end };
    });
  }, [breakdown]);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="الصيغة الكيميائية">
            <div className="space-y-3">
              <label htmlFor="molar-formula" className="block text-xs font-bold text-muted-foreground">
                أدخل الصيغة (يدعم الأقواس والأملاح المتميّهة والعناصر 1–86)
              </label>
              <Input
                id="molar-formula"
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                placeholder="Ca(OH)2"
                dir="ltr"
                className="font-mono text-base"
              />
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLES.map((ex) => (
                  <Button
                    key={ex}
                    type="button"
                    size="sm"
                    variant={formula.trim() === ex ? 'default' : 'outline'}
                    onClick={() => setFormula(ex)}
                    className="h-7 px-2.5 font-mono text-xs"
                    dir="ltr"
                  >
                    {renderFormula(ex)}
                  </Button>
                ))}
              </div>
            </div>
          </LabPanel>

          <LabPanel title="محوّل الكتلة ↔ المولات">
            <div className="space-y-3">
              <LabChoice
                label="اتجاه التحويل"
                value={convMode}
                onChange={setConvMode}
                options={[
                  { id: 'm2n', label: 'كتلة ← مولات (n = m/M)' },
                  { id: 'n2m', label: 'مولات ← كتلة (m = n·M)' },
                ]}
              />
              <div className="space-y-1.5">
                <label htmlFor="molar-conv-val" className="block text-xs font-bold text-foreground">
                  {convMode === 'm2n' ? 'الكتلة m (غرام)' : 'عدد المولات n (مول)'}
                </label>
                <Input
                  id="molar-conv-val"
                  type="number"
                  min={0}
                  step="any"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  dir="ltr"
                  className="font-mono"
                />
              </div>
              {converted && (
                <div className="rounded-2xl border border-border bg-background p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {convMode === 'm2n' ? 'عدد المولات (n):' : 'الكتلة (m):'}
                    </span>
                    <span className="font-mono font-black text-primary" dir="ltr">
                      {convMode === 'm2n' ? `${fmt(converted.moles, 4)} mol` : `${fmt(converted.mass, 3)} g`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">عدد الجسيمات (N):</span>
                    <span className="font-mono font-bold text-foreground" dir="ltr">
                      {fmt(converted.particles, 3)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="p-4 sm:p-6">
          {!parsed.ok || !breakdown ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-black">صيغة غير صالحة</div>
                <p className="mt-1 text-xs text-foreground">{'error' in parsed ? parsed.error : ''}</p>
              </div>
            </div>
          ) : (
            <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              {/* SVG Donut chart */}
              <svg
                viewBox="0 0 320 320"
                className="mx-auto block h-auto w-full max-w-[300px]"
                role="img"
                aria-label={`مخطط دائري للنسب الكتلية في المركب ${formula} بكتلة مولية ${fmt(breakdown.molarMass, 3)} غرام لكل مول`}
              >
                {slices.map((sl) => {
                  const isActive = hovered === sl.symbol;
                  const rOut = isActive ? 132 : 124;
                  return (
                    <path
                      key={sl.symbol}
                      d={arcPath(160, 160, rOut, 74, sl.start, sl.end)}
                      fillRule="evenodd"
                      style={{ fill: `hsl(var(${sl.token}))` }}
                      className="cursor-pointer stroke-card transition-all"
                      strokeWidth={2.5}
                      onMouseEnter={() => setHovered(sl.symbol)}
                      onMouseLeave={() => setHovered(null)}
                    >
                      <title>{`${sl.ar} (${sl.symbol}): ${fmt(sl.percent, 2)}%`}</title>
                    </path>
                  );
                })}
                <text x={160} y={145} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
                  {hovered ? breakdown.rows.find((r) => r.symbol === hovered)?.ar : 'الكتلة المولية'}
                </text>
                <text x={160} y={172} textAnchor="middle" className="fill-foreground font-mono text-[22px] font-black" direction="ltr">
                  {hovered
                    ? `${fmt(breakdown.rows.find((r) => r.symbol === hovered)?.percent ?? 0, 1)}%`
                    : fmt(breakdown.molarMass, 2)}
                </text>
                <text x={160} y={192} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]" direction="ltr">
                  {hovered
                    ? `${fmt(breakdown.rows.find((r) => r.symbol === hovered)?.contrib ?? 0, 3)} g/mol`
                    : 'g / mol'}
                </text>
              </svg>

              {/* Legend & formula badge */}
              <div className="space-y-3">
                <div className="rounded-2xl border border-border bg-card px-4 py-3 text-center font-mono text-xl font-black text-primary" dir="ltr">
                  {renderFormula(formula)}
                </div>
                <div className="space-y-2">
                  {breakdown.rows.map((r) => (
                    <div
                      key={r.symbol}
                      onMouseEnter={() => setHovered(r.symbol)}
                      onMouseLeave={() => setHovered(null)}
                      className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 text-xs transition hover:border-primary/50"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: `hsl(var(${r.token}))` }} />
                        <span className="font-mono font-black text-foreground" dir="ltr">{r.symbol}</span>
                        <span className="text-muted-foreground">{r.ar} × {r.count}</span>
                      </div>
                      <div className="font-mono font-bold text-foreground" dir="ltr">
                        {fmt(r.percent, 2)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الكتلة المولية (M)', value: breakdown ? fmt(breakdown.molarMass, 3) : '—', unit: 'g/mol' },
              { label: 'عدد الذرات في الوحدة', value: breakdown ? fmt(breakdown.totalAtoms, 0) : '—', tone: 'gold' },
              {
                label: convMode === 'm2n' ? 'عدد المولات (n)' : 'الكتلة (m)',
                value: converted ? fmt(convMode === 'm2n' ? converted.moles : converted.mass, 4) : '—',
                unit: convMode === 'm2n' ? 'mol' : 'g',
                tone: 'success',
              },
              { label: 'عدد العناصر', value: breakdown ? fmt(breakdown.rows.length, 0) : '—', tone: 'warning' },
            ]}
          />

          {breakdown && (
            <LabPanel title="تحليل العناصر المكونة">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 pe-3 font-bold">العنصر</th>
                      <th className="px-3 py-2 font-bold">العدد</th>
                      <th className="px-3 py-2 font-bold">الكتلة الذرية</th>
                      <th className="px-3 py-2 font-bold">المساهمة (g/mol)</th>
                      <th className="py-2 ps-3 font-bold">النسبة الكتلية (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.rows.map((r) => (
                      <tr key={r.symbol} className="border-b border-border/60 last:border-0">
                        <td className="py-2 pe-3 font-bold">
                          <span className="font-mono font-black" style={{ color: `hsl(var(${r.token}))` }} dir="ltr">
                            {r.symbol}
                          </span>
                          <span className="ms-2 text-xs text-muted-foreground">{r.ar}</span>
                        </td>
                        <td className="px-3 py-2 font-mono" dir="ltr">{r.count}</td>
                        <td className="px-3 py-2 font-mono" dir="ltr">{fmt(r.atomicMass, 4)}</td>
                        <td className="px-3 py-2 font-mono font-bold" dir="ltr">{fmt(r.contrib, 3)}</td>
                        <td className="py-2 ps-3 font-mono font-bold" dir="ltr">{fmt(r.percent, 2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LabPanel>
          )}

          <LabLaw
            title="القوانين المستخدمة"
            formulas={['M = Σ (nᵢ · Aᵢ)', 'n = m / M', 'm = n · M', '% العنصر = (nᵢ · Aᵢ / M) × 100%']}
            note="الكتل الذرية معتمدة وفق جدول الاتحاد الدولي للكيمياء البحتة والتطبيقية (IUPAC) للعناصر 1–86."
          />
        </>
      }
    />
  );
};

export default MolarMassLab;
