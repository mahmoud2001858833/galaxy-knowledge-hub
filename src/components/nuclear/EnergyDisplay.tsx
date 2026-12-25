import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, TrendingUp, Calculator, Atom, Home, Leaf, Flame } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import {
  BINDING_ENERGY_CURVE,
  MASS_DEFECT_REACTIONS,
  type BindingEnergyPoint,
} from '@/data/nuclear-data';

export const EnergyDisplay: React.FC = () => {
  const [selectedNuclide, setSelectedNuclide] = useState<BindingEnergyPoint>(
    BINDING_ENERGY_CURVE.find((p) => p.symbol === '⁵⁶Fe') ?? BINDING_ENERGY_CURVE[6]
  );
  const [reactionId, setReactionId] = useState<string>('u235');
  const [fuelMassGrams, setFuelMassGrams] = useState<number>(10);

  const selectedReaction = useMemo(
    () => MASS_DEFECT_REACTIONS.find((r) => r.id === reactionId) ?? MASS_DEFECT_REACTIONS[0],
    [reactionId]
  );

  // Physics calculations for E = Δm * c²
  const calc = useMemo(() => {
    const deltaMU = selectedReaction.reactantMassU - selectedReaction.productMassU;
    const massFractionConverted = deltaMU / selectedReaction.reactantMassU;
    const convertedMassGrams = fuelMassGrams * massFractionConverted;
    const convertedMassKg = convertedMassGrams / 1000;
    const speedOfLightSq = 8.98755179e16; // c² in m²/s²
    const totalJoules = convertedMassKg * speedOfLightSq;
    const totalTJ = totalJoules / 1e12;
    const electricalGWh = (totalJoules / 3.6e12) * 0.35; // assuming 35% thermal-to-electric efficiency
    const coalTons = totalJoules / 2.93e10; // ~29.3 GJ per ton of coal
    const homesPoweredYear = Math.round((electricalGWh * 1e6) / 4500);
    const co2SavedTons = Math.round(coalTons * 2.42);

    return {
      deltaMU,
      massFractionPct: massFractionConverted * 100,
      convertedMassGrams,
      totalTJ,
      electricalGWh,
      coalTons,
      homesPoweredYear,
      co2SavedTons,
    };
  }, [selectedReaction, fuelMassGrams]);

  // SVG Coordinate mapper for Binding Energy Per Nucleon (Non-linear X scale to expand light fusion nuclei clearly!)
  const chartPoints = useMemo(() => {
    const W = 760;
    const H = 290;
    const padL = 54;
    const padR = 28;
    const padT = 26;
    const padB = 42;
    const mapX = (A: number) => {
      // Square-root scale gives crisp spacing to H-2, He-4, C-12 AND Fe-56..U-238
      const norm = Math.sqrt(A) / Math.sqrt(245);
      return padL + norm * (W - padL - padR);
    };
    const mapY = (be: number) => {
      const norm = Math.min(1, Math.max(0, be / 9.6));
      return H - padB - norm * (H - padT - padB);
    };

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      mapX,
      mapY,
      nodes: BINDING_ENERGY_CURVE.map((pt) => ({
        ...pt,
        cx: mapX(pt.massNumber),
        cy: mapY(pt.bindingPerNucleonMeV),
      })),
    };
  }, []);

  const polylinePath = useMemo(
    () =>
      chartPoints.nodes
        .map((n, idx) => `${idx === 0 ? 'M' : 'L'} ${n.cx.toFixed(1)} ${n.cy.toFixed(1)}`)
        .join(' '),
    [chartPoints]
  );

  return (
    <div className="space-y-6">
      {/* 1. Interactive Binding Energy Per Nucleon Curve (Fe-56 Peak) */}
      <Card className="bg-slate-900/90 border-slate-800 shadow-xl overflow-hidden">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-100">
              <Atom className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
              منحنى طاقة الربط النووي لكل نوكليون (B / A) — سر الانشطار والاندماج
            </CardTitle>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="outline" className="border-purple-500/40 text-purple-600 dark:text-purple-300 bg-purple-500/10">
                يسار الحديد: اندماج نووي
              </Badge>
              <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-300 bg-amber-500/10">
                القمة: الحديد ⁵⁶Fe (8.79 MeV)
              </Badge>
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-300 bg-emerald-500/10">
                يمين الحديد: انشطار نووي
              </Badge>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            اضغط على أي نواة على المنحنى لفحص طاقة ربطها واستقرارها النووي؛ تتحرر الطاقة دائماً عند الانتقال نحو الأعلى باتجاه قمة الحديد-56.
          </p>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          <div
            data-preserve-dark
            className="w-full rounded-2xl border border-slate-800 p-3 overflow-x-auto"
            style={{ backgroundColor: '#020617' }}
          >
            <svg
              viewBox={`0 0 ${chartPoints.W} ${chartPoints.H}`}
              className="w-full min-w-[560px] h-auto select-none"
              style={{ direction: "ltr" }}
            >
              <defs>
                <linearGradient id="beCurveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="48%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>

              {/* Shaded Fusion & Fission Zones */}
              <rect
                x={chartPoints.padL}
                y={chartPoints.padT}
                width={chartPoints.mapX(56) - chartPoints.padL}
                height={chartPoints.H - chartPoints.padT - chartPoints.padB}
                fill="rgba(168, 85, 247, 0.07)"
              />
              <rect
                x={chartPoints.mapX(56)}
                y={chartPoints.padT}
                width={chartPoints.W - chartPoints.padR - chartPoints.mapX(56)}
                height={chartPoints.H - chartPoints.padT - chartPoints.padB}
                fill="rgba(16, 185, 129, 0.06)"
              />

              {/* Horizontal Grid Lines (0 to 9 MeV) */}
              {[0, 2, 4, 6, 8, 9].map((val) => {
                const y = chartPoints.mapY(val);
                return (
                  <g key={val}>
                    <line
                      x1={chartPoints.padL}
                      y1={y}
                      x2={chartPoints.W - chartPoints.padR}
                      y2={y}
                      stroke="rgba(148, 163, 184, 0.16)"
                      strokeDasharray="4 4"
                    />
                    <text x={chartPoints.padL - 10} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="11">
                      {val} MeV
                    </text>
                  </g>
                );
              })}

              {/* Fe-56 Peak Vertical Marker */}
              <line
                x1={chartPoints.mapX(56)}
                y1={chartPoints.padT}
                x2={chartPoints.mapX(56)}
                y2={chartPoints.H - chartPoints.padB}
                stroke="#f59e0b"
                strokeWidth="1.4"
                strokeDasharray="5 4"
              />

              {/* Curve Path */}
              <path d={polylinePath} fill="none" stroke="url(#beCurveGrad)" strokeWidth="3.2" strokeLinecap="round" />

              {/* Interactive Nuclide Points */}
              {chartPoints.nodes.map((node) => {
                const isSelected = selectedNuclide.symbol === node.symbol;
                const dotColor =
                  node.region === 'peak' ? '#fbbf24' : node.region === 'fusion' ? '#c084fc' : '#34d399';
                const labelBelow = node.symbol === '²³⁸U' || node.symbol === '⁷Li' || node.symbol === '²H';
                const labelDx = node.symbol === '²³⁵U' ? -10 : node.symbol === '²³⁸U' ? 6 : 0;
                return (
                  <g
                    key={node.symbol}
                    onClick={() => setSelectedNuclide(node)}
                    style={{ cursor: 'pointer' }}
                  >
                    {isSelected && (
                      <circle cx={node.cx} cy={node.cy} r={13} fill={dotColor} opacity={0.25} />
                    )}
                    <circle
                      cx={node.cx}
                      cy={node.cy}
                      r={isSelected ? 7.5 : 5.5}
                      fill={dotColor}
                      stroke="#020617"
                      strokeWidth="2"
                    />
                    <text
                      x={node.cx + labelDx}
                      y={labelBelow ? node.cy + 19 : node.cy - 11}
                      textAnchor="middle"
                      fill={isSelected ? '#ffffff' : '#cbd5e1'}
                      fontSize={isSelected ? '12' : '10.5'}
                      fontWeight={isSelected ? '700' : '600'}
                    >
                      {node.symbol}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis Caption */}
              <text
                x={(chartPoints.W + chartPoints.padL) / 2}
                y={chartPoints.H - 10}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="11.5"
              >
                العدد الكتلي للنواة A = Z + N (مقياس جذري لتوضيح النوى الخفيفة والثقيلة)
              </text>
            </svg>
          </div>

          {/* Selected Nuclide Inspector Strip */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div>
              <span className="text-xs text-slate-400">النواة المختارة</span>
              <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-2 mt-0.5">
                <span dir="ltr">{selectedNuclide.symbol}</span>
                <span>— {selectedNuclide.nameAr}</span>
              </div>
              <span className="text-xs text-slate-500">
                البروتونات Z={selectedNuclide.protons} | النيوترونات N={selectedNuclide.massNumber - selectedNuclide.protons}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400">طاقة الربط لكل نوكليون (B/A)</span>
              <p dir="ltr" className="text-xl font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {selectedNuclide.bindingPerNucleonMeV.toFixed(2)} MeV
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">طاقة الربط الكلية للنواة (B)</span>
              <p dir="ltr" className="text-xl font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">
                {(selectedNuclide.bindingPerNucleonMeV * selectedNuclide.massNumber).toFixed(1)} MeV
              </p>
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">
              {selectedNuclide.note}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Interactive Mass-Defect & E = Δm·c² Calculator */}
      <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-100">
            <Calculator className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            مختبر تكافؤ الكتلة والطاقة التفاعلي (<span dir="ltr">E = Δm · c²</span>)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Reaction & Mass Controls */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">اختر التفاعل النووي للمعايرة:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MASS_DEFECT_REACTIONS.map((rx) => {
                    const active = rx.id === reactionId;
                    return (
                      <button
                        key={rx.id}
                        type="button"
                        onClick={() => setReactionId(rx.id)}
                        className={`text-right p-3 rounded-xl border transition-all ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 shadow-md'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-100">{rx.name}</div>
                        <div dir="ltr" className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                          {rx.equation}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-300">كتلة الوقود النووي الداخلة في التفاعل:</span>
                  <span dir="ltr" className="text-sm font-mono font-extrabold text-amber-600 dark:text-amber-400">
                    {fuelMassGrams >= 1000 ? `${(fuelMassGrams / 1000).toFixed(2)} kg` : `${fuelMassGrams} g`}
                  </span>
                </div>
                <Slider
                  value={[fuelMassGrams]}
                  min={1}
                  max={1000}
                  step={1}
                  onValueChange={(v) => setFuelMassGrams(v[0])}
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[1, 10, 50, 250, 1000].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setFuelMassGrams(g)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                        fuelMassGrams === g
                          ? 'border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {g === 1000 ? '1 كغم' : `${g} غرام`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">كتلة المتفاعلات الذرية:</span>
                  <span dir="ltr" className="font-mono text-slate-200">{selectedReaction.reactantMassU.toFixed(5)} u</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">كتلة النواتج الذرية:</span>
                  <span dir="ltr" className="font-mono text-slate-200">{selectedReaction.productMassU.toFixed(5)} u</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5">
                  <span className="text-slate-300 font-bold">النقص الكتلي لكل حدث (Δm):</span>
                  <span dir="ltr" className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {calc.deltaMU.toFixed(5)} u ({calc.massFractionPct.toFixed(3)}%)
                  </span>
                </div>
              </div>
            </div>

            {/* Equivalence Outputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col justify-between">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300 text-xs font-bold">
                  <Zap className="w-4 h-4" />
                  الكتلة المتحولة لطاقة صافية
                </div>
                <p dir="ltr" className="text-2xl font-mono font-extrabold text-amber-600 dark:text-amber-400 my-2">
                  {calc.convertedMassGrams < 1
                    ? `${(calc.convertedMassGrams * 1000).toFixed(2)} mg`
                    : `${calc.convertedMassGrams.toFixed(3)} g`}
                </p>
                <span className="text-[11px] text-slate-400">
                  طاقة حرارية كلية: <b dir="ltr">{calc.totalTJ.toFixed(2)} TJ</b>
                </span>
              </div>

              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 flex flex-col justify-between">
                <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-300 text-xs font-bold">
                  <Home className="w-4 h-4" />
                  منازل تُغذّى بالكهرباء لسنة كاملة
                </div>
                <p dir="ltr" className="text-2xl font-mono font-extrabold text-cyan-600 dark:text-cyan-400 my-2">
                  {calc.homesPoweredYear.toLocaleString('en-US')}
                </p>
                <span className="text-[11px] text-slate-400">
                  صافي الكهرباء: <b dir="ltr">{calc.electricalGWh.toFixed(2)} GWh</b>
                </span>
              </div>

              <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-4 flex flex-col justify-between">
                <div className="flex items-center gap-2 text-orange-600 dark:text-orange-300 text-xs font-bold">
                  <Flame className="w-4 h-4" />
                  مكافئ الفحم الحجري المحترق
                </div>
                <p dir="ltr" className="text-2xl font-mono font-extrabold text-orange-600 dark:text-orange-400 my-2">
                  {Math.round(calc.coalTons).toLocaleString('en-US')} t
                </p>
                <span className="text-[11px] text-slate-400">طن من الفحم الحجري لنفس الطاقة</span>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col justify-between">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-300 text-xs font-bold">
                  <Leaf className="w-4 h-4" />
                  انبعاثات CO₂ التي يتم تفاديها
                </div>
                <p dir="ltr" className="text-2xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400 my-2">
                  {calc.co2SavedTons.toLocaleString('en-US')} t
                </p>
                <span className="text-[11px] text-slate-400">طاقة خالية من الانبعاثات الكربونية</span>
              </div>
            </div>
          </div>

          {/* Logarithmic Energy Density Scale */}
          <div className="border-t border-slate-800 pt-5">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              <h4 className="text-sm font-bold text-slate-200">مقارنة كثافة الطاقة النوعية (لكل 1 كغم وقود — مقياس لوغاريتمي)</h4>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'احتراق الخشب الجاف', value: '15 MJ/kg', pct: 8, bar: 'bg-amber-600' },
                { label: 'البنزين والنفط المكرر', value: '46 MJ/kg', pct: 16, bar: 'bg-orange-500' },
                { label: 'وقود الهيدروجين الكيميائي', value: '142 MJ/kg', pct: 25, bar: 'bg-sky-500' },
                { label: 'انشطار اليورانيوم-235 النقي', value: '82,000,000 MJ/kg (82 TJ)', pct: 84, bar: 'bg-gradient-to-r from-emerald-600 to-teal-400' },
                { label: 'اندماج الديوتيريوم والتريتيوم (D-T)', value: '338,000,000 MJ/kg (338 TJ)', pct: 100, bar: 'bg-gradient-to-r from-purple-600 to-cyan-400' },
              ].map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-3">
                  <span className="col-span-4 sm:col-span-3 text-slate-300 font-medium">{row.label}</span>
                  <div className="col-span-5 sm:col-span-6 h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full ${row.bar}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${row.pct}%` }}
                      transition={{ duration: 0.8, delay: idx * 0.1 }}
                    />
                  </div>
                  <span dir="ltr" className="col-span-3 text-left font-mono text-[11px] text-slate-300 font-bold">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
