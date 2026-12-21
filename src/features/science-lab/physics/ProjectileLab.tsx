import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** حركة المقذوفات: زاوية وسرعة وجاذبية وارتفاع إطلاق، مسار حي ومقارنة بمسار سابق. */

const PLANETS = [
  { id: 'earth', label: 'الأرض', g: 9.8 },
  { id: 'moon', label: 'القمر', g: 1.62 },
  { id: 'mars', label: 'المريخ', g: 3.71 },
  { id: 'jupiter', label: 'المشتري', g: 24.79 },
] as const;
type PlanetId = (typeof PLANETS)[number]['id'];

const W = 800, H = 420, PAD = 48;

function solve(v: number, deg: number, g: number, h0: number) {
  const th = (deg * Math.PI) / 180;
  const vx = v * Math.cos(th), vy = v * Math.sin(th);
  const T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g; // time to hit y=0
  const R = vx * T;
  const tPeak = Math.max(0, vy / g);
  const Hmax = h0 + (vy * vy) / (2 * g);
  return { vx, vy, T, R, Hmax, tPeak, at: (t: number) => ({ x: vx * t, y: h0 + vy * t - 0.5 * g * t * t }) };
}

const ProjectileLab: React.FC = () => {
  const [v, setV] = useState(20);
  const [deg, setDeg] = useState(45);
  const [h0, setH0] = useState(0);
  const [planet, setPlanet] = useState<PlanetId>('earth');
  const g = PLANETS.find((p) => p.id === planet)!.g;
  const s = useMemo(() => solve(v, deg, g, h0), [v, deg, g, h0]);
  const [ghost, setGhost] = useState<{ v: number; deg: number; g: number; h0: number; label: string } | null>(null);
  const gs = useMemo(() => (ghost ? solve(ghost.v, ghost.deg, ghost.g, ghost.h0) : null), [ghost]);

  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const raf = useRef<number>();
  useEffect(() => { setT(0); setRunning(false); }, [v, deg, g, h0]);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const speed = Math.max(1, s.T / 3); // whole flight ≈ 3 s of screen time
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed; last = now;
      setT((p) => { const n = p + dt; if (n >= s.T) { setRunning(false); return s.T; } return n; });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current!);
  }, [running, s.T]);

  // world → screen scale, fitted to the bigger of this flight and the ghost
  const span = Math.max(s.R, s.Hmax * 1.6, gs?.R ?? 0, (gs?.Hmax ?? 0) * 1.6, 10);
  const top = Math.max(s.Hmax, gs?.Hmax ?? 0, span * 0.45);
  const k = Math.min((W - PAD * 2) / span, (H - PAD * 2) / top);
  const X = (x: number) => W - PAD - x * k; // RTL: launch from the right
  const Y = (y: number) => H - PAD - y * k;

  const trace = (q: ReturnType<typeof solve>) => Array.from({ length: 81 }, (_, i) => { const p = q.at((q.T * i) / 80); return `${X(p.x).toFixed(1)},${Y(Math.max(0, p.y)).toFixed(1)}`; }).join(' ');
  const path = trace(s);

  const ball = s.at(t);
  const vyNow = s.vy - g * t;
  const peak = s.at(s.tPeak);
  const gridStep = Math.pow(10, Math.floor(Math.log10(span / 4 || 1)));

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="شروط الإطلاق">
            <div className="space-y-4">
              <LabSlider label="السرعة الابتدائية" value={v} min={1} max={60} step={0.5} unit="م/ث" onChange={setV} />
              <LabSlider label="زاوية الإطلاق" value={deg} min={0} max={90} step={1} unit="°" onChange={setDeg} />
              <LabSlider label="ارتفاع الإطلاق" value={h0} min={0} max={50} step={0.5} unit="م" onChange={setH0} />
            </div>
          </LabPanel>
          <LabPanel title="الجاذبية">
            <LabChoice label="اختر الكوكب" value={planet} onChange={setPlanet} options={PLANETS.map((p) => ({ id: p.id, label: `${p.label} (${p.g})` }))} />
          </LabPanel>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { if (t >= s.T) setT(0); setRunning((r) => !r); }} className="gap-2">
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{running ? 'إيقاف' : t > 0 && t < s.T ? 'تابع' : 'أطلق'}
            </Button>
            <Button variant="outline" onClick={() => { setRunning(false); setT(0); }} className="gap-2"><RotateCcw className="h-4 w-4" />من البداية</Button>
            <Button variant="outline" onClick={() => setGhost({ v, deg, g, h0, label: `${v} م/ث، ${deg}°` })}>ثبّت المسار للمقارنة</Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">جرّب: ثبّت مسار زاوية 30° ثم غيّرها إلى 60°. بدون ارتفاع إطلاق، المدى نفسه لأن sin(2θ) متساوٍ للزاويتين.</p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`مسار مقذوف: المدى ${fmt(s.R)} متر وأقصى ارتفاع ${fmt(s.Hmax)} متر`}>
          {/* grid */}
          <g className="stroke-border" strokeWidth={1}>
            {Array.from({ length: Math.ceil(span / gridStep) + 2 }, (_, i) => i * gridStep).filter((x) => X(x) > PAD / 2).map((x) => (
              <g key={`x${x}`}><line x1={X(x)} x2={X(x)} y1={PAD / 2} y2={H - PAD} /><text x={X(x)} y={H - PAD + 18} textAnchor="middle" className="fill-muted-foreground stroke-none text-[11px]">{fmt(x, 0)}</text></g>
            ))}
            {Array.from({ length: 30 }, (_, i) => i * gridStep).filter((y) => Y(y) > PAD / 2).map((y) => (
              <g key={`y${y}`}><line x1={PAD} x2={W - PAD} y1={Y(y)} y2={Y(y)} /><text x={W - PAD + 8} y={Y(y) + 4} className="fill-muted-foreground stroke-none text-[11px]">{fmt(y, 0)}</text></g>
            ))}
          </g>
          <line x1={PAD / 2} x2={W - PAD / 2} y1={Y(0)} y2={Y(0)} className="stroke-foreground" strokeWidth={2} />
          {h0 > 0 && <rect x={X(0)} y={Y(h0)} width={14} height={h0 * k} className="fill-muted" />}
          {gs && <polyline points={trace(gs)} fill="none" strokeWidth={2.5} strokeDasharray="6 6" style={{ stroke: 'hsl(var(--gold))' }} />}
          <polyline points={path} fill="none" strokeWidth={3} className="stroke-primary" strokeLinecap="round" opacity={0.85} />
          {/* peak marker */}
          <g>
            <line x1={X(peak.x)} x2={X(peak.x)} y1={Y(peak.y)} y2={Y(0)} className="stroke-muted-foreground" strokeDasharray="3 5" />
            <circle cx={X(peak.x)} cy={Y(peak.y)} r={4} className="fill-gold" />
            <text x={X(peak.x)} y={Y(peak.y) - 10} textAnchor="middle" className="fill-foreground text-[12px] font-bold">أقصى ارتفاع {fmt(s.Hmax)} م</text>
          </g>
          {/* velocity vectors on the ball */}
          {t > 0 && (
            <g>
              <line x1={X(ball.x)} y1={Y(Math.max(0, ball.y))} x2={X(ball.x) - s.vx * 1.6} y2={Y(Math.max(0, ball.y))} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-4))' }} />
              <line x1={X(ball.x)} y1={Y(Math.max(0, ball.y))} x2={X(ball.x)} y2={Y(Math.max(0, ball.y)) - vyNow * 1.6} strokeWidth={2.5} className="stroke-destructive" />
            </g>
          )}
          <circle cx={X(ball.x)} cy={Y(Math.max(0, ball.y))} r={9} className="fill-primary stroke-card" strokeWidth={3} />
          <text x={X(s.R)} y={Y(0) + 34} textAnchor="middle" className="fill-primary text-[12px] font-black">المدى {fmt(s.R)} م</text>
          <text x={PAD} y={PAD / 2 + 4} className="fill-muted-foreground text-[11px]">الزمن {fmt(t, 2)} ث · المحور بالمتر</text>
          {ghost && <text x={PAD} y={PAD / 2 + 22} className="text-[11px] font-bold" style={{ fill: 'hsl(var(--gold))' }}>المسار المثبّت: {ghost.label}</text>}
        </svg>
      }
      footer={
        <>
          <LabReadouts items={[
            { label: 'المدى الأفقي', value: fmt(s.R), unit: 'م' },
            { label: 'أقصى ارتفاع', value: fmt(s.Hmax), unit: 'م', tone: 'gold' },
            { label: 'زمن التحليق', value: fmt(s.T), unit: 'ث', tone: 'success' },
            { label: 'السرعة الأفقية', value: fmt(s.vx), unit: 'م/ث', tone: 'warning' },
          ]} />
          <LabLaw
            title="القوانين المستخدمة"
            formulas={['vx = v·cosθ', 'vy = v·sinθ − g·t', 'y = h + vy₀·t − ½g·t²', 'Hmax = h + vy₀² / 2g', h0 === 0 ? 'R = v²·sin2θ / g' : 'R = vx · T']}
            note="مقاومة الهواء مهملة. السهم البرتقالي هو السرعة الأفقية (ثابتة)، والأحمر هو الرأسية (تتغير بسبب الجاذبية)."
          />
        </>
      }
    />
  );
};

export default ProjectileLab;
