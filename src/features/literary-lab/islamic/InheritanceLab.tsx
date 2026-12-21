import React, { useId, useMemo, useState } from 'react';
import { AlertTriangle, Minus, Plus, RotateCcw, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import {
  EMPTY_HEIRS,
  HEIR_META,
  INHERITANCE_PRESETS,
  distribute,
  type HeirKey,
  type HeirsInput,
} from './inheritance';

/** حاسبة المواريث التعليمية: الفروض، التعصيب، الحجب، العول، والرد بكسور دقيقة. */

const GROUP_TITLES: Record<'spouses' | 'descendants' | 'ascendants' | 'collaterals', string> = {
  spouses: 'الزوجان',
  descendants: 'الفروع (الأبناء وأبناء الابن)',
  ascendants: 'الأصول (الآباء والأجداد)',
  collaterals: 'الحواشي (الإخوة والأخوات)',
};

const GROUPS_ORDER: readonly ('spouses' | 'descendants' | 'ascendants' | 'collaterals')[] = [
  'spouses',
  'descendants',
  'ascendants',
  'collaterals',
];

const SLICE_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(var(--primary))',
  'hsl(var(--gold))',
  'hsl(var(--success))',
];

const HEIR_LABEL_MAP = Object.fromEntries(
  HEIR_META.map((m) => [m.key, m]),
) as Record<HeirKey, (typeof HEIR_META)[number]>;

function heirDisplayName(key: HeirKey, count: number): string {
  const meta = HEIR_LABEL_MAP[key];
  return count > 1 ? meta.pluralLabel : meta.label;
}

const InheritanceLab: React.FC = () => {
  const [heirs, setHeirs] = useState<HeirsInput>(() => ({
    ...EMPTY_HEIRS,
    wives: 1,
    sons: 1,
    daughters: 2,
  }));
  const [grossEstate, setGrossEstate] = useState<number>(12000);
  const [funeralCost, setFuneralCost] = useState<number>(0);
  const [debts, setDebts] = useState<number>(0);
  const [bequest, setBequest] = useState<number>(0);
  const [activePreset, setActivePreset] = useState<string>('family');

  const grossId = useId();
  const funeralId = useId();
  const debtsId = useId();
  const bequestId = useId();

  const afterDebts = Math.max(0, grossEstate - funeralCost - debts);
  const maxLegalBequest = afterDebts / 3;
  const bequestExceedsThird = bequest > maxLegalBequest + 0.001 && afterDebts > 0;
  const netEstate = Math.max(0, afterDebts - bequest);

  const result = useMemo(() => distribute(heirs), [heirs]);

  const inheritingShares = useMemo(
    () => result.shares.filter((s) => s.num > 0),
    [result.shares],
  );

  const updateHeir = (key: HeirKey, delta: number) => {
    setActivePreset('');
    setHeirs((prev) => {
      const max = HEIR_LABEL_MAP[key].max;
      const nextVal = Math.max(0, Math.min(max, prev[key] + delta));
      const next: HeirsInput = { ...prev, [key]: nextVal };
      if (key === 'husband' && nextVal > 0) next.wives = 0;
      if (key === 'wives' && nextVal > 0) next.husband = 0;
      return next;
    });
  };

  const applyPreset = (id: string) => {
    const preset = INHERITANCE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setActivePreset(id);
    setHeirs({ ...EMPTY_HEIRS, ...preset.heirs });
  };

  const resetAll = () => {
    setActivePreset('');
    setHeirs({ ...EMPTY_HEIRS });
  };

  const parseAmount = (raw: string): number => {
    const n = parseFloat(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  // Donut chart geometry
  const R = 74;
  const C = 2 * Math.PI * R;
  const slices = useMemo(() => {
    let cumulative = 0;
    return inheritingShares.map((s, idx) => {
      const fracVal = s.num / s.den;
      const len = fracVal * C;
      const offset = -cumulative * C;
      cumulative += fracVal;
      return {
        ...s,
        fracVal,
        len,
        offset,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      };
    });
  }, [inheritingShares, C]);

  const statusText = result.unsupported
    ? 'مسألة خلافية'
    : result.shares.length === 0
      ? '—'
      : result.awl
        ? 'عول'
        : result.radd
          ? 'ردّ'
          : 'عادلة';

  const statusTone = result.unsupported
    ? 'warning'
    : result.awl
      ? 'destructive'
      : result.radd
        ? 'gold'
        : 'success';

  const totalHeirIndividuals = inheritingShares.reduce((sum, s) => sum + s.count, 0);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="مسائل جاهزة (أمثلة تعليمية)">
            <div className="flex flex-wrap gap-1.5">
              {INHERITANCE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  aria-pressed={activePreset === p.id}
                  className={
                    activePreset === p.id
                      ? 'rounded-full border border-transparent bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-sm transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                      : 'rounded-full border border-border bg-background px-3 py-1.5 text-xs font-bold text-muted-foreground transition hover:text-foreground motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
            {activePreset && (
              <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                {INHERITANCE_PRESETS.find((p) => p.id === activePreset)?.description}
              </p>
            )}
          </LabPanel>

          <LabPanel title="قيمة التركة والحقوق المتقدمة (دينار أردني)">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor={grossId} className="block text-xs font-bold text-foreground">
                  إجمالي التركة
                </label>
                <input
                  id={grossId}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={100}
                  value={grossEstate}
                  onChange={(e) => setGrossEstate(parseAmount(e.target.value))}
                  dir="ltr"
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-left font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor={funeralId} className="block text-xs font-bold text-foreground">
                  التجهيز والدفن
                </label>
                <input
                  id={funeralId}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={50}
                  value={funeralCost}
                  onChange={(e) => setFuneralCost(parseAmount(e.target.value))}
                  dir="ltr"
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-left font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor={debtsId} className="block text-xs font-bold text-foreground">
                  الديون
                </label>
                <input
                  id={debtsId}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={50}
                  value={debts}
                  onChange={(e) => setDebts(parseAmount(e.target.value))}
                  dir="ltr"
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-left font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor={bequestId} className="block text-xs font-bold text-foreground">
                  الوصية (بحدّ الثلث)
                </label>
                <input
                  id={bequestId}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={50}
                  value={bequest}
                  onChange={(e) => setBequest(parseAmount(e.target.value))}
                  dir="ltr"
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-left font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-2xl border border-border bg-background px-3 py-2 text-xs">
              <span className="font-bold text-muted-foreground">صافي التركة القابلة للتوزيع</span>
              <span className="font-mono text-sm font-black text-primary" dir="ltr">
                {fmt(netEstate, 2)} JOD
              </span>
            </div>

            {bequestExceedsThird && (
              <p className="mt-2 rounded-xl border border-warning/40 bg-accent/50 px-3 py-2 text-[11px] leading-relaxed text-accent-foreground">
                تنبيه شرعي: الوصية تتجاوز ثلث الباقي بعد التجهيز والديون ({fmt(maxLegalBequest, 2)} د.أ)، ولا ينفذ ما زاد على الثلث إلا بإجازة الورثة.
              </p>
            )}
          </LabPanel>

          <LabPanel title="اختيار الورثة">
            <div className="space-y-4">
              {GROUPS_ORDER.map((groupKey) => {
                const items = HEIR_META.filter((m) => m.group === groupKey);
                return (
                  <div key={groupKey} className="space-y-2">
                    <div className="text-xs font-black text-muted-foreground">{GROUP_TITLES[groupKey]}</div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
                      {items.map((item) => {
                        const count = heirs[item.key];
                        return (
                          <div
                            key={item.key}
                            className={
                              count > 0
                                ? 'flex items-center justify-between gap-2 rounded-2xl border border-primary/40 bg-primary/5 px-3 py-1.5'
                                : 'flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3 py-1.5'
                            }
                          >
                            <span className="text-xs font-bold text-foreground">{item.label}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => updateHeir(item.key, -1)}
                                disabled={count <= 0}
                                aria-label={`إنقاص عدد ${item.label}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-foreground transition hover:border-primary disabled:opacity-40 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden />
                              </button>
                              <span
                                className="min-w-[1.75rem] text-center font-mono text-sm font-black text-foreground"
                                aria-live="polite"
                              >
                                {count}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateHeir(item.key, 1)}
                                disabled={count >= item.max}
                                aria-label={`زيادة عدد ${item.label}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-foreground transition hover:border-primary disabled:opacity-40 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <Button type="button" variant="outline" size="sm" onClick={resetAll} className="w-full gap-2">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                تصفير جميع الورثة
              </Button>
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {result.unsupported ? (
            <div
              role="status"
              className="rounded-3xl border border-warning/50 bg-accent/50 p-5 text-accent-foreground"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-warning" aria-hidden />
                <div className="space-y-2">
                  <h4 className="text-base font-black text-foreground">مسألة خلافية بين المذاهب الفقهية</h4>
                  <p className="text-sm leading-relaxed text-foreground/90">{result.unsupported}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    لم تُعرض أرقام توزيع في هذه الحالة احتراماً لاختلاف المذاهب المعتبرة؛ ويُرجَع فيها إلى المحكمة الشرعية أو دائرة قاضي القضاة.
                  </p>
                </div>
              </div>
            </div>
          ) : result.shares.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <Scale className="h-7 w-7" aria-hidden />
              </div>
              <div className="text-base font-black text-foreground">اختر الورثة لبدء الحساب</div>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                أضف الورثة من القائمة الجانبية أو اختر إحدى المسائل التعليمية الجاهزة لمشاهدة الفروض والتعصيب والحجب والعول والرد.
              </p>
            </div>
          ) : (
            <>
              {/* Donut chart & legend */}
              <div className="grid items-center gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
                <div className="mx-auto w-full max-w-[220px]">
                  <svg
                    viewBox="0 0 200 200"
                    className="block h-auto w-full"
                    role="img"
                    aria-label={`مخطط دائري لتوزيع التركة، أصل المسألة ${result.base}، عدد فئات الورثة المستحقين ${inheritingShares.length}`}
                  >
                    <circle
                      cx={100}
                      cy={100}
                      r={R}
                      fill="none"
                      className="stroke-muted"
                      strokeWidth={26}
                    />
                    <g transform="rotate(-90 100 100)">
                      {slices.map((s) => (
                        <circle
                          key={s.heir}
                          cx={100}
                          cy={100}
                          r={R}
                          fill="none"
                          strokeWidth={26}
                          strokeDasharray={`${Math.max(0, s.len - 1.2)} ${C}`}
                          strokeDashoffset={s.offset}
                          style={{ stroke: s.color }}
                        />
                      ))}
                    </g>
                    <text
                      x={100}
                      y={92}
                      textAnchor="middle"
                      className="fill-muted-foreground text-[11px] font-bold"
                    >
                      {result.awl ? 'أصل المسألة بعد العول' : result.radd ? 'المقام بعد الرد' : 'أصل المسألة'}
                    </text>
                    <text
                      x={100}
                      y={116}
                      textAnchor="middle"
                      className="fill-foreground font-mono text-[24px] font-black"
                    >
                      {result.base}
                    </text>
                  </svg>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-black text-foreground">توزيع الأنصبة</h4>
                    {result.awl && (
                      <span className="rounded-full border border-destructive/40 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-bold text-destructive">
                        مسألة عول (زادت الفروض على الواحد)
                      </span>
                    )}
                    {result.radd && (
                      <span className="rounded-full border border-gold/50 bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                        مسألة ردّ (أُعيد الفائض على أصحاب الفروض)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {slices.map((s) => {
                      const pct = s.fracVal * 100;
                      const groupMoney = netEstate * s.fracVal;
                      return (
                        <div
                          key={s.heir}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: s.color }}
                              aria-hidden
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-black text-foreground">
                                {heirDisplayName(s.heir, s.count)}
                                {s.count > 1 ? ` (${s.count})` : ''}
                              </div>
                              <div className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                                {s.num}/{s.den} ({fmt(pct, 1)}%)
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 font-mono text-xs font-black text-primary" dir="ltr">
                            {fmt(groupMoney, 2)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Detailed shares table */}
              <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full min-w-[540px] border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/60 text-muted-foreground">
                      <th className="px-3 py-2.5 font-black">الوارث</th>
                      <th className="px-3 py-2.5 text-center font-black">العدد</th>
                      <th className="px-3 py-2.5 text-center font-black">النصيب (الكسر)</th>
                      <th className="px-3 py-2.5 text-center font-black">نصيب المجموعة (د.أ)</th>
                      <th className="px-3 py-2.5 text-center font-black">نصيب الفرد (د.أ)</th>
                      <th className="px-3 py-2.5 font-black">السبب الشرعي / الحجب</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.shares.map((s) => {
                      const fracVal = s.num / s.den;
                      const groupMoney = netEstate * fracVal;
                      const perPerson = s.count > 0 ? groupMoney / s.count : 0;
                      const isBlocked = Boolean(s.blockedBy) || s.num === 0;
                      return (
                        <tr
                          key={s.heir}
                          className={
                            isBlocked
                              ? 'border-b border-border/60 bg-muted/25 text-muted-foreground last:border-b-0'
                              : 'border-b border-border/60 last:border-b-0'
                          }
                        >
                          <td className="px-3 py-2.5 font-bold text-foreground">
                            {heirDisplayName(s.heir, s.count)}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono">{s.count}</td>
                          <td className="px-3 py-2.5 text-center font-mono font-bold" dir="ltr">
                            {s.num > 0 ? (
                              <span>
                                {s.num}/{s.den}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">
                                  ({fmt(fracVal * 100, 1)}%)
                                </span>
                              </span>
                            ) : (
                              '0'
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono font-bold text-foreground" dir="ltr">
                            {fmt(groupMoney, 2)}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono" dir="ltr">
                            {fmt(perPerson, 2)}
                          </td>
                          <td className="px-3 py-2.5 leading-relaxed">
                            {s.blockedBy && (
                              <span className="me-1.5 inline-block rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                محجوب بـ: {s.blockedBy}
                              </span>
                            )}
                            <span>{s.reason}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Institutional note */}
          <div className="rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <strong className="font-black text-foreground">تنبيه مهم: </strong>
            هذه الحاسبة أداة تعليمية لشرح قواعد علم الفرائض والمواريث، ولا تُغني عن الفتوى أو حصر الإرث الرسمي؛ في القضايا الواقعية يُرجَع إلى{' '}
            <strong className="font-bold text-foreground">دائرة قاضي القضاة والمحاكم الشرعية المختصة</strong>.
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'صافي التركة', value: fmt(netEstate, 2), unit: 'د.أ' },
              { label: 'أصل المسألة', value: result.base > 0 ? String(result.base) : '—', tone: 'gold' },
              { label: 'الأفراد المستحقون', value: String(totalHeirIndividuals), tone: 'success' },
              { label: 'حالة المسألة', value: statusText, tone: statusTone },
            ]}
          />
          <LabLaw
            title="قواعد توزيع التركة في الفقه الإسلامي"
            formulas={[
              '1) التجهيز ← 2) سداد الديون ← 3) الوصية (≤ 1/3) ← 4) الإرث',
              'أصحاب الفروض ← العصبات (للذكر مثل حظ الأنثيين) ← العول أو الرد',
            ]}
            note="العول: زيادة مجموع الفروض على الواحد الصحيح فيُنقص من كل فرض بنسبةٍ متساوية. والردّ: إعادة ما بقي بعد الفروض على أصحابها بنسبة فروضهم عند عدم وجود عاصب، ولا يُردّ على أحد الزوجين مع وجود ورثة آخرين."
          />
        </>
      }
    />
  );
};

export default InheritanceLab;
