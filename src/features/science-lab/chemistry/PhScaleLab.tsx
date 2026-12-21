import React, { useMemo, useState } from 'react';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** سلّم الحموضة pH: حساب pH وpOH و[H+] و[OH-] عند 25°C مع سلم متدرج و10 مواد يومية. */

type PhMode = 'acid' | 'base' | 'direct';

interface EverydayItem {
  name: string;
  ph: number;
  row: 0 | 1; // stagger labels cleanly above/below
}

const SUBSTANCES: EverydayItem[] = [
  { name: 'عصير الليمون', ph: 2.0, row: 0 },
  { name: 'الخل', ph: 3.0, row: 1 },
  { name: 'القهوة', ph: 5.0, row: 0 },
  { name: 'الحليب', ph: 6.5, row: 1 },
  { name: 'الماء النقي', ph: 7.0, row: 0 },
  { name: 'الدم', ph: 7.4, row: 1 },
  { name: 'صودا الخبز', ph: 8.3, row: 0 },
  { name: 'الصابون', ph: 10.0, row: 1 },
  { name: 'الأمونيا', ph: 11.0, row: 0 },
  { name: 'المبيّض', ph: 12.5, row: 1 },
];

const W = 800;
const H = 370;
const BAR_X = 48;
const BAR_W = W - 96;
const BAR_Y = 175;
const BAR_H = 44;

const PhScaleLab: React.FC = () => {
  const [mode, setMode] = useState<PhMode>('acid');
  const [logConc, setLogConc] = useState(-2); // 10^-2 M = 0.01 M
  const [directPh, setDirectPh] = useState(7.0);

  const calc = useMemo(() => {
    let ph: number;
    if (mode === 'acid') {
      ph = Math.min(14, Math.max(0, -logConc));
    } else if (mode === 'base') {
      const poh = Math.min(14, Math.max(0, -logConc));
      ph = 14 - poh;
    } else {
      ph = directPh;
    }
    const poh = 14 - ph;
    const hConc = Math.pow(10, -ph);
    const ohConc = Math.pow(10, -poh);

    let nature = 'متعادل';
    let tone: 'destructive' | 'warning' | 'success' | 'primary' = 'success';
    if (ph < 3) {
      nature = 'حمضي قوي';
      tone = 'destructive';
    } else if (ph < 6.8) {
      nature = 'حمضي ضعيف / متوسط';
      tone = 'warning';
    } else if (ph <= 7.2) {
      nature = 'متعادل';
      tone = 'success';
    } else if (ph < 11) {
      nature = 'قاعدي متوسط';
      tone = 'primary';
    } else {
      nature = 'قاعدي قوي';
      tone = 'primary';
    }
    return { ph, poh, hConc, ohConc, nature, tone };
  }, [mode, logConc, directPh]);

  const phToX = (v: number) => BAR_X + (Math.min(14, Math.max(0, v)) / 14) * BAR_W;
  const markerX = phToX(calc.ph);

  const selectSubstance = (phVal: number) => {
    setMode('direct');
    setDirectPh(phVal);
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="طريقة الإدخال">
            <div className="space-y-4">
              <LabChoice
                label="اختر نوع المحلول أو الإدخال"
                value={mode}
                onChange={setMode}
                options={[
                  { id: 'acid', label: 'حمض قوي [H⁺]' },
                  { id: 'base', label: 'قاعدة قوية [OH⁻]' },
                  { id: 'direct', label: 'إدخال pH مباشر' },
                ]}
              />

              {mode === 'direct' ? (
                <LabSlider label="قيمة الرقم الهيدروجيني (pH)" value={directPh} min={0} max={14} step={0.1} onChange={setDirectPh} />
              ) : (
                <div className="space-y-2">
                  <LabSlider
                    label={mode === 'acid' ? 'الأس اللوغاريتمي log₁₀[H⁺]' : 'الأس اللوغاريتمي log₁₀[OH⁻]'}
                    value={logConc}
                    min={-7}
                    max={0}
                    step={0.1}
                    onChange={setLogConc}
                    format={(v) => `10^(${fmt(v, 1)}) M`}
                  />
                  <div className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                    التركيز المولاري:{' '}
                    <code className="font-mono font-bold text-foreground" dir="ltr">
                      {fmt(Math.pow(10, logConc), 2)} M (10^{fmt(logConc, 1)})
                    </code>
                  </div>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="مواد يومية على السلّم">
            <div className="grid grid-cols-2 gap-1.5">
              {SUBSTANCES.map((s) => {
                const active = Math.abs(calc.ph - s.ph) < 0.15;
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => selectSubstance(s.ph)}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-background text-foreground hover:border-primary/40'
                    }`}
                  >
                    <span className="truncate">{s.name}</span>
                    <span className="font-mono opacity-80" dir="ltr">{s.ph}</span>
                  </button>
                );
              })}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`سلم الحموضة من 0 إلى 14، المؤشر الحالي عند pH يساوي ${fmt(calc.ph, 2)} (${calc.nature})`}
        >
          <defs>
            <linearGradient id="ph-scale-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" style={{ stopColor: 'hsl(var(--destructive))' }} />
              <stop offset="18%" style={{ stopColor: 'hsl(var(--chart-5))' }} />
              <stop offset="35%" style={{ stopColor: 'hsl(var(--chart-3))' }} />
              <stop offset="50%" style={{ stopColor: 'hsl(var(--success))' }} />
              <stop offset="68%" style={{ stopColor: 'hsl(var(--chart-2))' }} />
              <stop offset="84%" style={{ stopColor: 'hsl(var(--primary))' }} />
              <stop offset="100%" style={{ stopColor: 'hsl(var(--chart-4))' }} />
            </linearGradient>
          </defs>

          {/* Classification banner */}
          <text x={W / 2} y={32} textAnchor="middle" className="fill-foreground text-[16px] font-black">
            {calc.nature} · <tspan className="font-mono" direction="ltr">pH = {fmt(calc.ph, 2)}</tspan>
          </text>
          <text x={BAR_X} y={160} textAnchor="start" className="fill-destructive text-[12px] font-bold">
            حمضي (↑ [H⁺])
          </text>
          <text x={W / 2} y={160} textAnchor="middle" className="fill-success text-[12px] font-bold">
            متعادل (7)
          </text>
          <text x={BAR_X + BAR_W} y={160} textAnchor="end" className="fill-primary text-[12px] font-bold">
            قاعدي (↑ [OH⁻])
          </text>

          {/* Gradient bar */}
          <rect x={BAR_X} y={BAR_Y} width={BAR_W} height={BAR_H} rx={14} fill="url(#ph-scale-grad)" className="stroke-border" strokeWidth={1.5} />

          {/* Ticks 0..14 */}
          {Array.from({ length: 15 }, (_, i) => {
            const x = phToX(i);
            return (
              <g key={i}>
                <line x1={x} y1={BAR_Y} x2={x} y2={BAR_Y + BAR_H} className="stroke-card" strokeWidth={i === 7 ? 2.5 : 1} opacity={0.55} />
                <text x={x} y={BAR_Y + BAR_H + 18} textAnchor="middle" className="fill-foreground font-mono text-[12px] font-bold">
                  {i}
                </text>
              </g>
            );
          })}

          {/* Everyday substances placed on the scale */}
          {SUBSTANCES.map((s) => {
            const sx = phToX(s.ph);
            const isTop = s.row === 0;
            const yStemStart = isTop ? BAR_Y - 4 : BAR_Y + BAR_H + 24;
            const yLabel = isTop ? 82 : 326;
            const yStemEnd = isTop ? yLabel + 14 : yLabel - 16;
            return (
              <g
                key={s.name}
                onClick={() => selectSubstance(s.ph)}
                className="cursor-pointer"
              >
                <line x1={sx} y1={yStemStart} x2={sx} y2={yStemEnd} className="stroke-muted-foreground" strokeDasharray="3 3" strokeWidth={1.2} />
                <circle cx={sx} cy={isTop ? BAR_Y : BAR_Y + BAR_H} r={3.5} className="fill-card stroke-foreground" strokeWidth={1.5} />
                <text x={sx} y={yLabel} textAnchor="middle" className="fill-foreground text-[11px] font-bold">
                  {s.name}
                </text>
                <text x={sx} y={yLabel + (isTop ? 12 : 13)} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
                  {s.ph}
                </text>
              </g>
            );
          })}

          {/* Active marker */}
          <g transform={`translate(${markerX}, ${BAR_Y})`}>
            <polygon points="0,-4 -9,-19 9,-19" className="fill-foreground" />
            <line x1={0} y1={-4} x2={0} y2={BAR_H + 4} className="stroke-foreground" strokeWidth={3} />
            <rect x={-30} y={-44} width={60} height={22} rx={11} className="fill-foreground" />
            <text x={0} y={-29} textAnchor="middle" className="fill-background font-mono text-[11px] font-black" direction="ltr">
              {fmt(calc.ph, 2)}
            </text>
          </g>
        </svg>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الرقم الهيدروجيني pH', value: fmt(calc.ph, 2), tone: calc.tone },
              { label: 'الرقم الهيدروكسيدي pOH', value: fmt(calc.poh, 2), tone: 'gold' },
              { label: 'تركيز [H⁺]', value: fmt(calc.hConc, 2), unit: 'M', tone: 'destructive' },
              { label: 'تركيز [OH⁻]', value: fmt(calc.ohConc, 2), unit: 'M', tone: 'primary' },
            ]}
          />
          <LabLaw
            title="القوانين المستخدمة (عند 25°C)"
            formulas={['pH = −log₁₀[H⁺]', 'pOH = −log₁₀[OH⁻]', 'pH + pOH = 14', 'Kw = [H⁺]·[OH⁻] = 1.0 × 10⁻¹⁴']}
            note="الأحماض والقواعد القوية تتأين كلياً في الماء؛ كل تغيّر بمقدار وحدة واحدة في pH يغيّر تركيز [H⁺] بمقدار 10 أضعاف."
          />
        </>
      }
    />
  );
};

export default PhScaleLab;
