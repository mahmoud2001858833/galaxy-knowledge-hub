import React, { useMemo, useRef, useState } from 'react';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** نمو الجماعات الحيوية: النمو الأسّي واللوجستي مع القدرة الاستيعابية K ومؤشر تفاعلي على الرسم. */

type GrowthModel = 'exponential' | 'logistic';

const W = 800;
const H = 400;
const PAD_L = 72;
const PAD_R = 28;
const PAD_T = 30;
const PAD_B = 52;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;
const SAMPLES = 160;

const PopulationLab: React.FC = () => {
  const [model, setModel] = useState<GrowthModel>('logistic');
  const [n0, setN0] = useState(50);
  const [rate, setRate] = useState(0.25);
  const [capK, setCapK] = useState(1000);
  const [tSpan, setTSpan] = useState(30);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const evalN = useMemo(() => {
    return (t: number): number => {
      if (model === 'exponential') {
        return n0 * Math.exp(rate * t);
      }
      const ratio = (capK - n0) / n0;
      return capK / (1 + ratio * Math.exp(-rate * t));
    };
  }, [model, n0, rate, capK]);

  const calc = useMemo(() => {
    const pts: { t: number; n: number }[] = [];
    let maxVal = model === 'logistic' ? Math.max(capK * 1.12, n0 * 1.1) : n0;
    for (let i = 0; i <= SAMPLES; i++) {
      const t = (tSpan * i) / SAMPLES;
      const n = evalN(t);
      pts.push({ t, n });
      if (Number.isFinite(n) && n > maxVal) maxVal = n;
    }
    const yMax = Math.max(10, maxVal * 1.06);
    const nEnd = evalN(tSpan);
    const doublingTime = Math.LN2 / rate;
    const tHalfK =
      model === 'logistic' && n0 < capK / 2
        ? Math.log((capK - n0) / n0) / rate
        : model === 'logistic' && Math.abs(n0 - capK / 2) < 1e-9
          ? 0
          : null;
    return { pts, yMax, nEnd, doublingTime, tHalfK };
  }, [evalN, model, n0, rate, capK, tSpan]);

  const tx = (t: number) => PAD_L + (t / tSpan) * PLOT_W;
  const ny = (n: number) => PAD_T + PLOT_H - (Math.min(calc.yMax, Math.max(0, n)) / calc.yMax) * PLOT_H;

  const linePath = useMemo(
    () =>
      calc.pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${tx(p.t).toFixed(1)} ${ny(p.n).toFixed(1)}`)
        .join(' '),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calc.pts, calc.yMax, tSpan],
  );

  const areaPath = `${linePath} L ${tx(tSpan).toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${tx(0).toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} Z`;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const clamped = Math.min(PAD_L + PLOT_W, Math.max(PAD_L, sx));
    const t = ((clamped - PAD_L) / PLOT_W) * tSpan;
    setHoverT(t);
  };

  const yTicks = Array.from({ length: 5 }, (_, i) => (calc.yMax * i) / 4);
  const xTicks = Array.from({ length: 6 }, (_, i) => (tSpan * i) / 5);

  const hoverN = hoverT !== null ? evalN(hoverT) : null;
  const hoverX = hoverT !== null ? tx(hoverT) : 0;
  const hoverY = hoverN !== null ? ny(hoverN) : 0;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="نموذج النمو">
            <LabChoice
              label="اختر نموذج النمو"
              value={model}
              onChange={setModel}
              options={[
                { id: 'exponential', label: 'نمو أسّي (J)' },
                { id: 'logistic', label: 'نمو لوجستي (S)' },
              ]}
            />
          </LabPanel>

          <LabPanel title="معاملات الجماعة الحيوية">
            <div className="space-y-4">
              <LabSlider label="الحجم الابتدائي (N₀)" value={n0} min={5} max={500} step={5} unit="فرد" onChange={setN0} />
              <LabSlider label="معدل النمو (r)" value={rate} min={0.02} max={0.8} step={0.02} onChange={setRate} />
              {model === 'logistic' && (
                <LabSlider label="القدرة الاستيعابية (K)" value={capK} min={100} max={5000} step={50} unit="فرد" onChange={setCapK} />
              )}
              <LabSlider label="المدى الزمني (t)" value={tSpan} min={5} max={60} step={1} unit="جيل" onChange={setTSpan} />
            </div>
          </LabPanel>

          <p className="text-xs leading-relaxed text-muted-foreground">
            {model === 'exponential'
              ? 'النمو الأسّي يفترض موارد غير محدودة فيتزايد حجم الجماعة بسرعة متصاعدة على شكل حرف J.'
              : 'النمو اللوجستي يأخذ محدودية الموارد بالحسبان؛ يتسارع النمو حتى K/2 ثم يتباطأ ليستقر عند القدرة الاستيعابية K على شكل حرف S.'}
          </p>
        </>
      }
      stage={
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full touch-none select-none"
          role="img"
          aria-label={`منحنى النمو ${model === 'exponential' ? 'الأسي' : 'اللوجستي'}، الحجم الابتدائي ${n0} والحجم النهائي ${fmt(calc.nEnd, 0)}`}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          onPointerLeave={() => setHoverT(null)}
        >
          {/* Grid */}
          <g className="stroke-border" strokeWidth={1}>
            {yTicks.map((val, i) => {
              const y = ny(val);
              return (
                <g key={`y${i}`}>
                  <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} opacity={0.7} />
                  <text x={PAD_L - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground stroke-none font-mono text-[11px]">
                    {fmt(val, 0)}
                  </text>
                </g>
              );
            })}
            {xTicks.map((val, i) => {
              const x = tx(val);
              return (
                <g key={`x${i}`}>
                  <line x1={x} y1={PAD_T} x2={x} y2={PAD_T + PLOT_H} opacity={0.55} />
                  <text x={x} y={PAD_T + PLOT_H + 18} textAnchor="middle" className="fill-muted-foreground stroke-none font-mono text-[11px]">
                    {fmt(val, 0)}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Axes */}
          <line x1={PAD_L} y1={PAD_T + PLOT_H} x2={W - PAD_R} y2={PAD_T + PLOT_H} className="stroke-foreground" strokeWidth={1.8} />
          <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + PLOT_H} className="stroke-foreground" strokeWidth={1.8} />
          <text x={PAD_L + PLOT_W / 2} y={H - 10} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">
            الزمن t (جيل / سنة)
          </text>
          <text x={18} y={PAD_T + PLOT_H / 2} textAnchor="middle" transform={`rotate(-90 18 ${PAD_T + PLOT_H / 2})`} className="fill-muted-foreground text-[12px] font-bold">
            حجم الجماعة N(t)
          </text>

          {/* Carrying capacity K dashed line in logistic mode */}
          {model === 'logistic' && (
            <g>
              <line
                x1={PAD_L}
                y1={ny(capK)}
                x2={W - PAD_R}
                y2={ny(capK)}
                className="stroke-destructive"
                strokeWidth={2}
                strokeDasharray="7 6"
              />
              <text x={W - PAD_R - 6} y={ny(capK) - 7} textAnchor="end" className="fill-destructive font-mono text-[12px] font-black" direction="ltr">
                K = {fmt(capK, 0)}
              </text>

              {/* Inflection point at K/2 if within time span */}
              {calc.tHalfK !== null && calc.tHalfK <= tSpan && (
                <g>
                  <line
                    x1={tx(calc.tHalfK)}
                    y1={ny(capK / 2)}
                    x2={tx(calc.tHalfK)}
                    y2={PAD_T + PLOT_H}
                    className="stroke-gold"
                    strokeDasharray="3 4"
                    strokeWidth={1.5}
                  />
                  <circle cx={tx(calc.tHalfK)} cy={ny(capK / 2)} r={5} className="fill-gold stroke-card" strokeWidth={2} />
                  <text x={tx(calc.tHalfK) + 8} y={ny(capK / 2) + 4} className="fill-gold font-mono text-[11px] font-black" direction="ltr">
                    K/2 (t={fmt(calc.tHalfK, 1)})
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Shaded area & main curve */}
          <path d={areaPath} className="fill-primary" opacity={0.1} />
          <path d={linePath} fill="none" className="stroke-primary" strokeWidth={3.2} strokeLinecap="round" />

          {/* Interactive hover crosshair */}
          {hoverT !== null && hoverN !== null && (
            <g className="pointer-events-none">
              <line x1={hoverX} y1={PAD_T} x2={hoverX} y2={PAD_T + PLOT_H} className="stroke-muted-foreground" strokeDasharray="4 4" strokeWidth={1.3} />
              <line x1={PAD_L} y1={hoverY} x2={W - PAD_R} y2={hoverY} className="stroke-muted-foreground" strokeDasharray="4 4" strokeWidth={1.3} />
              <circle cx={hoverX} cy={hoverY} r={6} className="fill-primary stroke-card" strokeWidth={2.5} />
              {(() => {
                const boxW = 148;
                const boxH = 44;
                const bx = hoverX + 12 + boxW > W - PAD_R ? hoverX - boxW - 12 : hoverX + 12;
                const by = Math.max(PAD_T + 4, Math.min(PAD_T + PLOT_H - boxH - 4, hoverY - 22));
                return (
                  <g>
                    <rect x={bx} y={by} width={boxW} height={boxH} rx={10} className="fill-card stroke-border" strokeWidth={1.5} />
                    <text x={bx + 10} y={by + 18} className="fill-muted-foreground font-mono text-[11px] font-bold" direction="ltr">
                      t = {fmt(hoverT, 2)}
                    </text>
                    <text x={bx + 10} y={by + 35} className="fill-primary font-mono text-[12px] font-black" direction="ltr">
                      N(t) = {fmt(hoverN, 1)}
                    </text>
                  </g>
                );
              })()}
            </g>
          )}
        </svg>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: `الحجم عند t = ${tSpan}`, value: fmt(calc.nEnd, 1), unit: 'فرد' },
              { label: 'زمن التضاعف (ln2 / r)', value: fmt(calc.doublingTime, 2), unit: 'جيل', tone: 'gold' },
              {
                label: 'زمن بلوغ K/2',
                value: calc.tHalfK !== null ? fmt(calc.tHalfK, 2) : '—',
                unit: calc.tHalfK !== null ? 'جيل' : undefined,
                tone: 'success',
              },
              {
                label: model === 'logistic' ? 'القدرة الاستيعابية K' : 'نسبة التضاعف الكلية',
                value: model === 'logistic' ? fmt(capK, 0) : `${fmt(calc.nEnd / n0, 1)}×`,
                tone: 'warning',
              },
            ]}
          />
          <LabLaw
            title="المعادلات الرياضية للنمو"
            formulas={[
              'الأسّي: N(t) = N₀ · e^(r·t)',
              'اللوجستي: N(t) = K / (1 + ((K − N₀)/N₀) · e^(−r·t))',
              't_double = ln(2) / r',
              't_{K/2} = ln((K − N₀) / N₀) / r',
            ]}
            note="مرّر المؤشر أو إصبعك فوق المنحنى لقراءة حجم الجماعة N(t) عند أي لحظة زمنية."
          />
        </>
      }
    />
  );
};

export default PopulationLab;
