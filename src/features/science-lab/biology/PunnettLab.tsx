import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '../LabKit';

/** مربع بانيت: تزاوج صفة واحدة (2×2) أو صفتين (4×4) مع النسب الجينية والمظهرية لبذور البازلاء. */

type TraitMode = 'mono' | 'di';
type AllelePairA = 'AA' | 'Aa' | 'aa';
type AllelePairB = 'BB' | 'Bb' | 'bb';

const A_OPTS: { id: AllelePairA; label: string }[] = [
  { id: 'AA', label: 'AA (أصفر نقي)' },
  { id: 'Aa', label: 'Aa (أصفر هجين)' },
  { id: 'aa', label: 'aa (أخضر متنحّي)' },
];

const B_OPTS: { id: AllelePairB; label: string }[] = [
  { id: 'BB', label: 'BB (أملس نقي)' },
  { id: 'Bb', label: 'Bb (أملس هجين)' },
  { id: 'bb', label: 'bb (مجعّد متنحّي)' },
];

function gcdNum(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function normalizePair(a: string, b: string): string {
  // Uppercase (dominant) always first
  return a === a.toUpperCase() && b !== b.toUpperCase()
    ? a + b
    : b === b.toUpperCase() && a !== a.toUpperCase()
      ? b + a
      : a + b;
}

function getGametes(aPair: AllelePairA, bPair: AllelePairB | null): string[] {
  const aList = [aPair[0], aPair[1]];
  if (!bPair) return aList;
  const bList = [bPair[0], bPair[1]];
  const res: string[] = [];
  for (const a of aList) {
    for (const b of bList) res.push(a + b);
  }
  return res;
}

function combineGametes(g1: string, g2: string, mode: TraitMode): string {
  if (mode === 'mono') return normalizePair(g1[0], g2[0]);
  return normalizePair(g1[0], g2[0]) + normalizePair(g1[1], g2[1]);
}

function describePhenotype(geno: string, mode: TraitMode): { label: string; yellow: boolean; smooth: boolean } {
  const yellow = geno.includes('A');
  const smooth = mode === 'di' ? geno.includes('B') : true;
  if (mode === 'mono') {
    return { label: yellow ? 'أصفر' : 'أخضر', yellow, smooth: true };
  }
  return {
    label: `${yellow ? 'أصفر' : 'أخضر'} ${smooth ? 'أملس' : 'مجعّد'}`,
    yellow,
    smooth,
  };
}

const PeaIcon: React.FC<{ yellow: boolean; smooth: boolean; size?: number }> = ({ yellow, smooth, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden className="shrink-0">
    {smooth ? (
      <circle
        cx={14}
        cy={14}
        r={10.5}
        style={{ fill: yellow ? 'hsl(var(--gold))' : 'hsl(var(--success))' }}
        className="stroke-foreground/40"
        strokeWidth={1.5}
      />
    ) : (
      <path
        d="M14 3.5 C17.5 3.5 19.5 6 22 7.5 C24.5 9 24.5 13 23 16 C24.5 19 22 22.5 18.5 23.5 C16 24.5 12 24.5 9.5 23.5 C6 22.5 3.5 19 5 16 C3.5 13 3.5 9 6 7.5 C8.5 6 10.5 3.5 14 3.5 Z"
        style={{ fill: yellow ? 'hsl(var(--gold))' : 'hsl(var(--success))' }}
        className="stroke-foreground/40"
        strokeWidth={1.5}
      />
    )}
    <circle cx={10.5} cy={10.5} r={2.2} className="fill-card" opacity={0.45} />
  </svg>
);

const PunnettLab: React.FC = () => {
  const [mode, setMode] = useState<TraitMode>('mono');
  const [p1A, setP1A] = useState<AllelePairA>('Aa');
  const [p2A, setP2A] = useState<AllelePairA>('Aa');
  const [p1B, setP1B] = useState<AllelePairB>('Bb');
  const [p2B, setP2B] = useState<AllelePairB>('Bb');

  const data = useMemo(() => {
    const g1 = getGametes(p1A, mode === 'di' ? p1B : null);
    const g2 = getGametes(p2A, mode === 'di' ? p2B : null);
    const total = g1.length * g2.length;

    const grid = g1.map((rowG) =>
      g2.map((colG) => {
        const genotype = combineGametes(rowG, colG, mode);
        const pheno = describePhenotype(genotype, mode);
        return { genotype, ...pheno };
      }),
    );

    const genoMap = new Map<string, number>();
    const phenoMap = new Map<string, { count: number; yellow: boolean; smooth: boolean }>();

    for (const row of grid) {
      for (const cell of row) {
        genoMap.set(cell.genotype, (genoMap.get(cell.genotype) ?? 0) + 1);
        const cur = phenoMap.get(cell.label);
        if (cur) cur.count += 1;
        else phenoMap.set(cell.label, { count: 1, yellow: cell.yellow, smooth: cell.smooth });
      }
    }

    const genoEntries = Array.from(genoMap.entries()).sort((a, b) => b[1] - a[1]);
    const phenoEntries = Array.from(phenoMap.entries()).sort((a, b) => b[1].count - a[1].count);

    const genoGcd = genoEntries.reduce((g, [, c]) => gcdNum(g, c), genoEntries[0]?.[1] ?? 1);
    const phenoGcd = phenoEntries.reduce((g, [, v]) => gcdNum(g, v.count), phenoEntries[0]?.[1].count ?? 1);

    const genoRatioStr = genoEntries.map(([, c]) => c / genoGcd).join(' : ');
    const phenoRatioStr = phenoEntries.map(([, v]) => v.count / phenoGcd).join(' : ');

    const domCount = grid.flat().filter((c) => c.yellow && (mode === 'mono' || c.smooth)).length;

    return { g1, g2, total, grid, genoEntries, phenoEntries, genoRatioStr, phenoRatioStr, domPct: (domCount / total) * 100 };
  }, [mode, p1A, p2A, p1B, p2B]);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="نوع التزاوج">
            <div className="space-y-3">
              <LabChoice
                label="عدد الصفات الوراثية"
                value={mode}
                onChange={setMode}
                options={[
                  { id: 'mono', label: 'صفة واحدة (2×2)' },
                  { id: 'di', label: 'صفتان (4×4)' },
                ]}
              />
              {mode === 'di' && (
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setP1A('Aa'); setP1B('Bb'); setP2A('Aa'); setP2B('Bb');
                    }}
                  >
                    AaBb × AaBb (9:3:3:1)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setP1A('Aa'); setP1B('Bb'); setP2A('aa'); setP2B('bb');
                    }}
                  >
                    تزاوج اختباري (AaBb × aabb)
                  </Button>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title={`الأب الأول (${mode === 'mono' ? p1A : p1A + p1B})`}>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">لون البذور (A أصفر سائد، a أخضر)</div>
                <LabChoice label="طراز لون البذور للأب الأول" value={p1A} onChange={setP1A} options={A_OPTS} />
              </div>
              {mode === 'di' && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">شكل البذور (B أملس سائد، b مجعّد)</div>
                  <LabChoice label="طراز شكل البذور للأب الأول" value={p1B} onChange={setP1B} options={B_OPTS} />
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title={`الأب الثاني (${mode === 'mono' ? p2A : p2A + p2B})`}>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">لون البذور (A أصفر سائد، a أخضر)</div>
                <LabChoice label="طراز لون البذور للأب الثاني" value={p2A} onChange={setP2A} options={A_OPTS} />
              </div>
              {mode === 'di' && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">شكل البذور (B أملس سائد، b مجعّد)</div>
                  <LabChoice label="طراز شكل البذور للأب الثاني" value={p2B} onChange={setP2B} options={B_OPTS} />
                </div>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-black text-foreground">
              مربع بانيت للتزاوج:{' '}
              <code className="rounded-lg bg-accent px-2 py-0.5 font-mono text-accent-foreground" dir="ltr">
                {mode === 'mono' ? `${p1A} × ${p2A}` : `${p1A}${p1B} × ${p2A}${p2B}`}
              </code>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><PeaIcon yellow smooth size={16} /> أصفر أملس</span>
              <span className="inline-flex items-center gap-1"><PeaIcon yellow={false} smooth size={16} /> أخضر أملس</span>
              {mode === 'di' && (
                <span className="inline-flex items-center gap-1"><PeaIcon yellow smooth={false} size={16} /> مجعّد</span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table
              className="mx-auto w-full max-w-[600px] border-separate border-spacing-1.5 text-center"
              aria-label="جدول مربع بانيت للجاميتات والطرز الجينية للأبناء"
            >
              <thead>
                <tr>
                  <th className="rounded-xl bg-muted/70 px-2 py-2 text-[11px] font-bold text-muted-foreground">
                    جاميتات
                  </th>
                  {data.g2.map((g, ci) => (
                    <th
                      key={`c-${ci}`}
                      className="rounded-xl border border-primary/30 bg-primary/10 px-2 py-2 font-mono text-sm font-black text-primary"
                      dir="ltr"
                    >
                      {g}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.grid.map((row, ri) => (
                  <tr key={`r-${ri}`}>
                    <th
                      scope="row"
                      className="rounded-xl border border-gold/40 bg-accent/60 px-2 py-2 font-mono text-sm font-black text-accent-foreground"
                      dir="ltr"
                    >
                      {data.g1[ri]}
                    </th>
                    {row.map((cell, ci) => (
                      <td
                        key={`cell-${ri}-${ci}`}
                        className="rounded-2xl border border-border bg-card p-2 shadow-sm transition hover:border-primary/50 sm:p-3"
                      >
                        <div className="flex flex-col items-center gap-1">
                          <PeaIcon yellow={cell.yellow} smooth={cell.smooth} size={mode === 'mono' ? 28 : 20} />
                          <span className="font-mono text-xs font-black text-foreground sm:text-sm" dir="ltr">
                            {cell.genotype}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground">{cell.label}</span>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Ratios breakdown */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-3.5">
              <div className="text-xs font-black text-foreground">النسب الجينية (Genotype Ratio)</div>
              <div className="mt-1 font-mono text-sm font-black text-primary" dir="ltr">{data.genoRatioStr}</div>
              <div className="mt-2.5 space-y-1.5">
                {data.genoEntries.map(([g, count]) => (
                  <div key={g} className="flex items-center justify-between text-xs">
                    <code className="font-mono font-bold text-foreground" dir="ltr">{g}</code>
                    <span className="font-mono text-muted-foreground" dir="ltr">
                      {count}/{data.total} ({fmt((count / data.total) * 100, 1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-3.5">
              <div className="text-xs font-black text-foreground">النسب المظهرية (Phenotype Ratio)</div>
              <div className="mt-1 font-mono text-sm font-black text-success" dir="ltr">{data.phenoRatioStr}</div>
              <div className="mt-2.5 space-y-1.5">
                {data.phenoEntries.map(([label, info]) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                      <PeaIcon yellow={info.yellow} smooth={info.smooth} size={15} />
                      {label}
                    </span>
                    <span className="font-mono text-muted-foreground" dir="ltr">
                      {info.count}/{data.total} ({fmt((info.count / data.total) * 100, 1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'عدد الاحتمالات', value: String(data.total) },
              { label: 'الطرز الجينية', value: String(data.genoEntries.length), tone: 'gold' },
              { label: 'الطرز المظهرية', value: String(data.phenoEntries.length), tone: 'success' },
              { label: mode === 'mono' ? 'نسبة الأصفر (سائد)' : 'أصفر أملس (سائدتان)', value: `${fmt(data.domPct, 1)}%`, tone: 'warning' },
            ]}
          />
          <LabLaw
            title={mode === 'mono' ? 'قانون مندل الأول (انعزال الصفات)' : 'قانون مندل الثاني (التوزيع الحر)'}
            formulas={
              mode === 'mono'
                ? ['Aa × Aa → 1 AA : 2 Aa : 1 aa', 'النسبة المظهرية = 3 سائد : 1 متنحّي']
                : ['AaBb × AaBb → 9 : 3 : 3 : 1', 'تتوزع أليلات الصفتين باستقلالية عند تكوين الجاميتات']
            }
            note="الأليل السائد (حرف كبير) يُظهر صفته حتى بوجود نسخة واحدة (هجين)، أما الصفة المتنحّية فلا تظهر إلا في الطراز النقي المتنحي (حرفان صغيران)."
          />
        </>
      }
    />
  );
};

export default PunnettLab;
