import React from 'react';
import { formatMinutes, type ScenarioKind, type SimSample, type WeatherKind } from './iot-sim';

interface Props {
  scenario: ScenarioKind;
  weather: WeatherKind;
  sample: SimSample;
  tick: number;
  reducedMotion: boolean;
}

export const IotSceneSvg: React.FC<Props> = ({ scenario, weather, sample, tick, reducedMotion }) => {
  const hour = (sample.t % 1440) / 60;
  const isDay = hour >= 6 && hour <= 18.5;
  const sunProgress = isDay ? (hour - 6) / 12.5 : 0;
  const sunX = 70 + sunProgress * 460;
  const sunY = isDay ? 88 - Math.sin(sunProgress * Math.PI) * 58 : 34;
  const fanAngle = sample.fan ? (reducedMotion ? 20 : (tick * 42) % 360) : 0;
  const dropOffset = sample.pump && !reducedMotion ? (tick * 9) % 28 : 0;
  const curtainW = sample.curtain ? 320 : 28;

  if (scenario === 'classroom') {
    const seats = Math.min(12, Math.ceil(sample.occupancy / 2.5));
    return (
      <svg
        viewBox="0 0 600 300"
        className="block h-auto w-full bg-card"
        role="img"
        aria-label={`مشهد الصف الذكي عند الساعة ${formatMinutes(sample.t)}: الحرارة ${sample.temp} درجة، ثاني أكسيد الكربون ${sample.co2} جزء بالمليون، عدد الطلبة ${sample.occupancy}`}
      >
        {/* Sky through classroom window */}
        <rect
          x={0}
          y={0}
          width={600}
          height={300}
          className="fill-background"
        />
        {/* Classroom walls */}
        <rect x={44} y={36} width={512} height={224} rx={18} className="fill-card stroke-border" strokeWidth={2} />

        {/* Window */}
        <rect
          x={74}
          y={72}
          width={140}
          height={92}
          rx={10}
          style={{
            fill: isDay ? 'hsl(var(--chart-1) / 0.18)' : 'hsl(var(--foreground) / 0.14)',
          }}
          className="stroke-border"
          strokeWidth={2}
        />
        {isDay && (
          <circle cx={112} cy={104} r={14} style={{ fill: 'hsl(var(--gold))' }} opacity={weather === 'winter' ? 0.55 : 0.9} />
        )}
        {/* Window shade curtain */}
        <rect
          x={74}
          y={72}
          width={140}
          height={sample.curtain ? 70 : 12}
          rx={6}
          style={{ fill: 'hsl(var(--muted-foreground) / 0.45)' }}
        />

        {/* Whiteboard */}
        <rect x={246} y={70} width={220} height={84} rx={8} className="fill-background stroke-border" strokeWidth={2} />
        <text x={356} y={108} textAnchor="middle" className="fill-foreground text-[13px] font-black">
          الصف الذكي — {formatMinutes(sample.t)}
        </text>
        <text x={356} y={128} textAnchor="middle" className="fill-muted-foreground text-[11px]" direction="ltr">
          CO₂: {sample.co2} ppm · {sample.light} lux
        </text>

        {/* Ceiling Lamp */}
        <rect x={280} y={38} width={120} height={10} rx={5} className="fill-foreground/60" />
        {sample.lamp && (
          <polygon
            points="286,48 394,48 450,248 230,248"
            style={{ fill: 'hsl(var(--gold) / 0.18)' }}
          />
        )}

        {/* Ventilation Fan on right wall */}
        <g transform="translate(514, 108)">
          <circle r={24} className="fill-muted stroke-border" strokeWidth={2} />
          <g transform={`rotate(${fanAngle})`}>
            <rect x={-3} y={-18} width={6} height={36} rx={3} style={{ fill: sample.fan ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
            <rect x={-18} y={-3} width={36} height={6} rx={3} style={{ fill: sample.fan ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
          </g>
          <text y={38} textAnchor="middle" className="fill-muted-foreground text-[10px] font-bold">
            {sample.fan ? 'تهوية نشطة' : 'تهوية متوقفة'}
          </text>
        </g>

        {/* Heater unit */}
        <rect
          x={482}
          y={202}
          width={56}
          height={44}
          rx={8}
          className="stroke-border"
          style={{ fill: sample.heater ? 'hsl(var(--destructive) / 0.25)' : 'hsl(var(--muted))' }}
        />
        <text x={510} y={228} textAnchor="middle" className="fill-foreground text-[10px] font-bold">
          {sample.heater ? 'تدفئة' : 'مطفأة'}
        </text>

        {/* Student desks & occupancy icons */}
        {Array.from({ length: 12 }, (_, idx) => {
          const col = idx % 6;
          const row = Math.floor(idx / 6);
          const dx = 92 + col * 62;
          const dy = 186 + row * 38;
          const occupied = idx < seats;
          return (
            <g key={idx}>
              <rect x={dx} y={dy + 12} width={44} height={12} rx={4} className="fill-muted stroke-border" />
              {occupied && (
                <circle
                  cx={dx + 22}
                  cy={dy + 4}
                  r={7}
                  style={{ fill: 'hsl(var(--chart-1))' }}
                />
              )}
            </g>
          );
        })}

        {/* Status pill */}
        <text x={300} y={282} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
          عدد الطلبة: {sample.occupancy} · الحرارة: {sample.temp}°م · القدرة: {sample.power} واط
        </text>
      </svg>
    );
  }

  // Greenhouse SVG
  const tankFillH = Math.round((sample.tank / 100) * 116);
  const plantGood = sample.temp >= 18 && sample.temp <= 29 && sample.soil >= 35;

  return (
    <svg
      viewBox="0 0 600 300"
      className="block h-auto w-full bg-card"
      role="img"
      aria-label={`رسم البيت الزراعي الذكي عند الساعة ${formatMinutes(sample.t)}: الحرارة ${sample.temp} درجة، رطوبة التربة ${sample.soil}%، خزان الماء ${sample.tank}%`}
    >
      {/* Sky background */}
      <rect
        x={0}
        y={0}
        width={600}
        height={232}
        style={{
          fill: isDay
            ? weather === 'khamsin'
              ? 'hsl(var(--warning) / 0.14)'
              : 'hsl(var(--chart-1) / 0.12)'
            : 'hsl(var(--foreground) / 0.1)',
        }}
      />
      {/* Sun or Moon */}
      <circle
        cx={sunX}
        cy={sunY}
        r={isDay ? 18 : 13}
        style={{ fill: isDay ? 'hsl(var(--gold))' : 'hsl(var(--muted-foreground))' }}
        opacity={isDay ? 0.9 : 0.65}
      />

      {/* Ground */}
      <rect x={0} y={232} width={600} height={68} className="fill-muted" />

      {/* Greenhouse Glass Structure */}
      <path
        d="M 110 232 L 110 116 Q 110 66 280 66 Q 450 66 450 116 L 450 232 Z"
        className="fill-card/70 stroke-border"
        strokeWidth={2.5}
      />
      {/* Roof ribs */}
      <line x1={200} y1={72} x2={200} y2={232} className="stroke-border" strokeDasharray="4 4" />
      <line x1={280} y1={66} x2={280} y2={232} className="stroke-border" strokeDasharray="4 4" />
      <line x1={360} y1={72} x2={360} y2={232} className="stroke-border" strokeDasharray="4 4" />

      {/* Moving Shade Curtain */}
      <rect
        x={120}
        y={74}
        width={curtainW}
        height={16}
        rx={6}
        style={{ fill: sample.curtain ? 'hsl(var(--primary) / 0.65)' : 'hsl(var(--muted-foreground) / 0.35)' }}
      />

      {/* Grow Lamp & Light Cone */}
      <rect x={236} y={96} width={88} height={10} rx={5} className="fill-foreground/70" />
      {sample.lamp && (
        <polygon
          points="242,106 318,106 372,226 188,226"
          style={{ fill: 'hsl(var(--gold) / 0.24)' }}
        />
      )}

      {/* Irrigation pipe + animated water droplets */}
      <line x1={155} y1={138} x2={405} y2={138} className="stroke-primary/60" strokeWidth={3} />
      {sample.pump &&
        [180, 230, 280, 330, 380].map((dx, idx) => (
          <g key={dx}>
            <circle
              cx={dx}
              cy={148 + ((dropOffset + idx * 7) % 58)}
              r={3.5}
              style={{ fill: 'hsl(var(--chart-1))' }}
            />
            <circle
              cx={dx}
              cy={176 + ((dropOffset + idx * 7) % 40)}
              r={3}
              style={{ fill: 'hsl(var(--chart-1))' }}
              opacity={0.7}
            />
          </g>
        ))}

      {/* Soil Bed */}
      <rect x={128} y={214} width={304} height={22} rx={8} style={{ fill: 'hsl(var(--warning) / 0.35)' }} className="stroke-border" />

      {/* Plants */}
      {[175, 235, 295, 355].map((px) => (
        <g key={px}>
          <line x1={px} y1={214} x2={px} y2={182} strokeWidth={3.5} style={{ stroke: plantGood ? 'hsl(var(--success))' : 'hsl(var(--warning))' }} />
          <ellipse cx={px - 11} cy={194} rx={11} ry={6} style={{ fill: plantGood ? 'hsl(var(--success))' : 'hsl(var(--warning))' }} />
          <ellipse cx={px + 11} cy={188} rx={11} ry={6} style={{ fill: plantGood ? 'hsl(var(--success))' : 'hsl(var(--warning))' }} />
          <circle cx={px} cy={176} r={5} style={{ fill: plantGood ? 'hsl(var(--chart-2))' : 'hsl(var(--destructive))' }} />
        </g>
      ))}

      {/* Exhaust Fan on Left Wall */}
      <g transform="translate(110, 152)">
        <circle r={22} className="fill-card stroke-border" strokeWidth={2} />
        <g transform={`rotate(${fanAngle})`}>
          <rect x={-3} y={-16} width={6} height={32} rx={3} style={{ fill: sample.fan ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
          <rect x={-16} y={-3} width={32} height={6} rx={3} style={{ fill: sample.fan ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
        </g>
      </g>

      {/* Heater on Right Inside */}
      <rect
        x={410}
        y={178}
        width={30}
        height={34}
        rx={6}
        className="stroke-border"
        style={{ fill: sample.heater ? 'hsl(var(--destructive) / 0.3)' : 'hsl(var(--muted))' }}
      />
      {sample.heater && (
        <line x1={418} y1={186} x2={418} y2={204} strokeWidth={3} style={{ stroke: 'hsl(var(--destructive))' }} />
      )}
      {sample.heater && (
        <line x1={430} y1={186} x2={430} y2={204} strokeWidth={3} style={{ stroke: 'hsl(var(--destructive))' }} />
      )}

      {/* Water Tank Outside Right */}
      <g transform="translate(490, 108)">
        <rect x={0} y={0} width={66} height={124} rx={10} className="fill-card stroke-border" strokeWidth={2} />
        <rect
          x={4}
          y={120 - tankFillH}
          width={58}
          height={tankFillH}
          rx={6}
          style={{ fill: sample.tank < 20 ? 'hsl(var(--destructive) / 0.5)' : 'hsl(var(--chart-1) / 0.55)' }}
        />
        <text x={33} y={66} textAnchor="middle" className="fill-foreground text-[12px] font-black" direction="ltr">
          {Math.round(sample.tank)}%
        </text>
        <text x={33} y={142} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
          خزان الماء
        </text>
      </g>

      {/* Bottom Clock & Active Actuators Bar */}
      <text x={280} y={266} textAnchor="middle" className="fill-foreground text-[12px] font-black">
        الساعة {formatMinutes(sample.t)} · القدرة الحالية: {sample.power} واط
      </text>
      <text x={280} y={286} textAnchor="middle" className="fill-muted-foreground text-[11px]">
        {[
          sample.fan ? 'مروحة' : null,
          sample.pump ? 'ري' : null,
          sample.heater ? 'مدفأة' : null,
          sample.lamp ? 'مصباح' : null,
          sample.curtain ? 'ستارة' : null,
        ]
          .filter(Boolean)
          .join(' + ') || 'جميع المشغّلات في وضع السكون'}
      </text>
    </svg>
  );
};
