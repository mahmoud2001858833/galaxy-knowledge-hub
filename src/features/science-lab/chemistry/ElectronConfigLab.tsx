import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '../LabKit';
import { ELEMENTS } from './formula';

/** التوزيع الإلكتروني ونموذج بور للعناصر Z = 1–36 وفق مبدأ أوفباو واستثناءات الكروم والنحاس وقاعدة هوند. */

interface SubshellSpec {
  n: number;
  l: 's' | 'p' | 'd';
  label: string;
  orbitals: number;
  cap: number;
}

const AUFBAU: SubshellSpec[] = [
  { n: 1, l: 's', label: '1s', orbitals: 1, cap: 2 },
  { n: 2, l: 's', label: '2s', orbitals: 1, cap: 2 },
  { n: 2, l: 'p', label: '2p', orbitals: 3, cap: 6 },
  { n: 3, l: 's', label: '3s', orbitals: 1, cap: 2 },
  { n: 3, l: 'p', label: '3p', orbitals: 3, cap: 6 },
  { n: 4, l: 's', label: '4s', orbitals: 1, cap: 2 },
  { n: 3, l: 'd', label: '3d', orbitals: 5, cap: 10 },
  { n: 4, l: 'p', label: '4p', orbitals: 3, cap: 6 },
];

const SUP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};
const toSup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');

const ELEMENTS_36 = ELEMENTS.slice(0, 36);
const SHELL_NAMES = ['K', 'L', 'M', 'N'] as const;

interface FilledSubshell extends SubshellSpec {
  electrons: number;
}

function buildConfig(z: number) {
  const filled: FilledSubshell[] = [];
  let rem = z;
  for (const sub of AUFBAU) {
    if (rem <= 0) break;
    const e = Math.min(rem, sub.cap);
    filled.push({ ...sub, electrons: e });
    rem -= e;
  }

  // Real Aufbau exceptions: Cr (24) -> [Ar] 4s1 3d5, Cu (29) -> [Ar] 4s1 3d10
  let isException = false;
  if (z === 24 || z === 29) {
    isException = true;
    const s4 = filled.find((f) => f.label === '4s');
    const d3 = filled.find((f) => f.label === '3d');
    if (s4 && d3) {
      s4.electrons = 1;
      d3.electrons = z === 24 ? 5 : 10;
    }
  }

  const fullNotation = filled.map((f) => `${f.label}${toSup(f.electrons)}`).join(' ');

  // Noble gas shorthand
  let coreSymbol = '';
  let coreCount = 0;
  if (z > 18) {
    coreSymbol = '[Ar]';
    coreCount = 18;
  } else if (z > 10) {
    coreSymbol = '[Ne]';
    coreCount = 10;
  } else if (z > 2) {
    coreSymbol = '[He]';
    coreCount = 2;
  }

  let shorthand = fullNotation;
  if (coreSymbol) {
    let skipped = 0;
    const rest: FilledSubshell[] = [];
    for (const f of filled) {
      if (skipped < coreCount) {
        skipped += f.electrons;
      } else {
        rest.push(f);
      }
    }
    shorthand = `${coreSymbol} ${rest.map((f) => `${f.label}${toSup(f.electrons)}`).join(' ')}`;
  }

  // Electrons per shell K, L, M, N
  const shells = [0, 0, 0, 0];
  for (const f of filled) shells[f.n - 1] += f.electrons;

  // Valence electrons
  const highestN = Math.max(...filled.map((f) => f.n));
  let valence = shells[highestN - 1];
  let valenceNote = `إلكترونات المستوى الأخير (n = ${highestN})`;
  if (z >= 21 && z <= 29) {
    const e4s = filled.find((f) => f.label === '4s')?.electrons ?? 0;
    const e3d = filled.find((f) => f.label === '3d')?.electrons ?? 0;
    valence = e4s + e3d;
    valenceNote = `عنصر انتقالي: ${e4s} في 4s + ${e3d} في 3d`;
  } else if (z === 30) {
    valence = 2;
    valenceNote = 'المستوى 3d مكتمل (10)، إلكترونات التكافؤ في 4s';
  }

  // Last subshell(s) for Hund's rule diagram (for Cr/Cu show 4s and 3d to illustrate the shift)
  const lastSub = filled[filled.length - 1];
  const hundSubs = isException
    ? filled.filter((f) => f.label === '4s' || f.label === '3d')
    : [lastSub];

  return { filled, fullNotation, shorthand, shells, valence, valenceNote, isException, hundSubs };
}

/** Fill orbitals according to Hund's rule: single spin-up first, then spin-down pairs. */
function hundBoxes(orbitals: number, electrons: number): Array<{ up: boolean; down: boolean }> {
  return Array.from({ length: orbitals }, (_, i) => ({
    up: i < electrons,
    down: i < electrons - orbitals,
  }));
}

const W = 520;
const H = 420;
const CX = W / 2;
const CY = H / 2;
const RADII = [56, 98, 140, 182];
const RING_TOKENS = ['--chart-1', '--chart-2', '--chart-4', '--gold'] as const;

const ElectronConfigLab: React.FC = () => {
  const [z, setZ] = useState(24); // Start on Cr to showcase the real exception immediately, or user can pick any 1..36
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  );
  const [playing, setPlaying] = useState(() => !reducedMotion);
  const [angle, setAngle] = useState(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) setPlaying(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setAngle((a) => (a + dt * 0.45) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const element = ELEMENTS_36[z - 1];
  const cfg = useMemo(() => buildConfig(z), [z]);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اختر العنصر (Z = 1–36)">
            <div className="space-y-4">
              <LabSlider label="العدد الذري (Z)" value={z} min={1} max={36} step={1} onChange={setZ} />

              <div className="grid grid-cols-6 gap-1.5" role="listbox" aria-label="قائمة العناصر من 1 إلى 36">
                {ELEMENTS_36.map((el) => {
                  const selected = el.z === z;
                  const isExc = el.z === 24 || el.z === 29;
                  return (
                    <button
                      key={el.z}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setZ(el.z)}
                      title={`${el.z} — ${el.ar} (${el.en})`}
                      className={`flex flex-col items-center rounded-xl border py-1.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        selected
                          ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                          : isExc
                            ? 'border-gold/70 bg-accent/50 text-foreground hover:border-primary'
                            : 'border-border bg-background text-foreground hover:border-primary/50'
                      }`}
                    >
                      <span className="font-mono text-[9px] opacity-75">{el.z}</span>
                      <span className="font-mono text-xs font-black" dir="ltr">{el.symbol}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-muted-foreground">
                العنصران المحددان بإطار ذهبي (<code dir="ltr">Cr 24</code> و<code dir="ltr">Cu 29</code>) يمثلان استثناءين حقيقيين لقاعدة أوفباو.
              </p>
            </div>
          </LabPanel>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setPlaying((p) => !p)} className="gap-2">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف دوران الإلكترونات' : 'تشغيل دوران الإلكترونات'}
            </Button>
          </div>
        </>
      }
      stage={
        <div className="space-y-4 p-4 sm:p-5">
          {/* Bohr Model SVG */}
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="mx-auto block h-auto w-full max-w-[480px]"
            role="img"
            aria-label={`نموذج بور لذرة ${element.ar} (${element.symbol})، العدد الذري ${element.z}، توزيع المستويات ${cfg.shells.filter((c) => c > 0).join(' - ')}`}
          >
            {/* Shell rings */}
            {cfg.shells.map((count, sIdx) => {
              if (count === 0) return null;
              const r = RADII[sIdx];
              const rot = angle * (sIdx % 2 === 0 ? 1 : -0.75) * (1 - sIdx * 0.14);
              const token = RING_TOKENS[sIdx];
              return (
                <g key={SHELL_NAMES[sIdx]}>
                  <circle
                    cx={CX}
                    cy={CY}
                    r={r}
                    fill="none"
                    className="stroke-border"
                    strokeWidth={1.6}
                    strokeDasharray="4 4"
                  />
                  {/* Shell letter label */}
                  <text
                    x={CX}
                    y={CY - r - 6}
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[10px] font-bold"
                  >
                    {SHELL_NAMES[sIdx]} ({count})
                  </text>
                  {/* Electrons on ring */}
                  {Array.from({ length: count }, (_, eIdx) => {
                    const theta = rot + (eIdx / count) * Math.PI * 2 - Math.PI / 2;
                    const ex = CX + r * Math.cos(theta);
                    const ey = CY + r * Math.sin(theta);
                    return (
                      <circle
                        key={eIdx}
                        cx={ex}
                        cy={ey}
                        r={5.5}
                        className="stroke-card"
                        strokeWidth={1.5}
                        style={{ fill: `hsl(var(${token}))` }}
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Nucleus */}
            <circle cx={CX} cy={CY} r={30} className="fill-primary stroke-card" strokeWidth={3} />
            <text x={CX} y={CY - 2} textAnchor="middle" className="fill-primary-foreground font-mono text-[18px] font-black">
              {element.symbol}
            </text>
            <text x={CX} y={CY + 14} textAnchor="middle" className="fill-primary-foreground font-mono text-[10px] font-bold" opacity={0.9}>
              Z = {element.z}
            </text>
            <text x={CX} y={H - 12} textAnchor="middle" className="fill-foreground text-[13px] font-black">
              {element.ar} ({element.en})
            </text>
          </svg>

          {/* Exception callout for Cr and Cu */}
          {cfg.isException && (
            <div className="rounded-2xl border border-gold/60 bg-accent/50 p-3 text-xs leading-relaxed text-foreground">
              <span className="font-black text-accent-foreground">استثناء حقيقي لمبدأ أوفباو: </span>
              {z === 24
                ? 'في الكروم (Cr) ينتقل إلكترون من 4s إلى 3d ليصبح المستوى الفرعي 3d نصف ممتلئ (3d⁵)، وهو أكثر استقراراً طاقياً.'
                : 'في النحاس (Cu) ينتقل إلكترون من 4s إلى 3d ليصبح المستوى الفرعي 3d ممتلئاً تماماً (3d¹⁰)، وهو أكثر استقراراً طاقياً.'}
            </div>
          )}

          {/* Full & shorthand notation */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="text-[11px] font-bold text-muted-foreground">التوزيع الإلكتروني الكامل</div>
              <div className="mt-1.5 font-mono text-sm font-black text-foreground" dir="ltr">
                {cfg.fullNotation}
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="text-[11px] font-bold text-muted-foreground">الترميز المختصر بالغاز النبيل</div>
              <div className="mt-1.5 font-mono text-sm font-black text-primary" dir="ltr">
                {cfg.shorthand}
              </div>
            </div>
          </div>

          {/* Hund's rule orbital boxes */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-foreground">مربعات الأفلاك (قاعدة هوند) للمستوى الفرعي الأخير</span>
              <span className="text-[11px] text-muted-foreground">تُملأ الأفلاك فرادى (↑) قبل الازدواج (↓)</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5" dir="ltr">
              {cfg.hundSubs.map((sub) => {
                const boxes = hundBoxes(sub.orbitals, sub.electrons);
                return (
                  <div key={sub.label} className="flex flex-col items-center gap-1.5">
                    <div className="flex gap-1.5">
                      {boxes.map((b, idx) => (
                        <div
                          key={idx}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-primary/50 bg-background font-mono text-lg font-black"
                          aria-label={`فلك ${sub.label} رقم ${idx + 1}: ${b.up ? (b.down ? 'إلكترونان مزدوجان' : 'إلكترون منفرد') : 'فارغ'}`}
                        >
                          {b.up && <span className="text-primary">↑</span>}
                          {b.down && <span className="text-gold">↓</span>}
                        </div>
                      ))}
                    </div>
                    <span className="font-mono text-xs font-black text-muted-foreground">
                      {sub.label}{toSup(sub.electrons)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'المستويات K · L · M · N', value: cfg.shells.filter((c) => c > 0).join(' · ') },
              { label: 'إلكترونات التكافؤ', value: String(cfg.valence), tone: 'gold' },
              { label: 'المستوى الفرعي الأخير', value: `${cfg.filled[cfg.filled.length - 1].label}${toSup(cfg.filled[cfg.filled.length - 1].electrons)}`, tone: 'success' },
              { label: 'العدد الذري (Z)', value: String(element.z), tone: 'warning' },
            ]}
          />
          <LabLaw
            title="القواعد المستخدمة"
            formulas={['1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p', 'السعة القصوى للمستوى = 2n²', 'Cr: [Ar] 4s¹ 3d⁵', 'Cu: [Ar] 4s¹ 3d¹⁰']}
            note={cfg.valenceNote}
          />
        </>
      }
    />
  );
};

export default ElectronConfigLab;
