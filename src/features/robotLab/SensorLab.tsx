import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * «الحساسات والقيادة الذاتية»: a differential-drive robot in a 2D arena.
 *  - يدوي: you drive (buttons or arrow keys / WASD).
 *  - تجنّب العوائق: five ultrasonic rays decide the wheel speeds (a reactive controller).
 *  - تتبّع الخط: two infrared sensors under the robot follow a black track.
 * The panel shows every sensor reading, both wheel speeds, and the rule that is firing right now.
 */

type Mode = 'manual' | 'avoid' | 'line';
interface Bot { x: number; y: number; th: number; vl: number; vr: number }
type Obstacle = { kind: 'rect'; x: number; y: number; w: number; h: number } | { kind: 'circle'; x: number; y: number; r: number };

const AW = 640;
const AH = 400;
const R = 16; // robot radius
const AXLE = 28;
const RAY_ANGLES = [-60, -30, 0, 30, 60];
const RAY_LABEL = ['يمين بعيد', 'يمين', 'أمامي', 'يسار', 'يسار بعيد'];
const RANGE = 140;
const MAX_V = 120; // px/s

const OBSTACLES: Obstacle[] = [
  { kind: 'rect', x: 0, y: 0, w: AW, h: 10 }, { kind: 'rect', x: 0, y: AH - 10, w: AW, h: 10 },
  { kind: 'rect', x: 0, y: 0, w: 10, h: AH }, { kind: 'rect', x: AW - 10, y: 0, w: 10, h: AH },
  { kind: 'rect', x: 150, y: 90, w: 30, h: 150 }, { kind: 'rect', x: 330, y: 0, w: 26, h: 140 },
  { kind: 'rect', x: 330, y: 260, w: 26, h: 140 }, { kind: 'circle', x: 500, y: 120, r: 38 },
  { kind: 'circle', x: 520, y: 300, r: 30 }, { kind: 'rect', x: 230, y: 300, w: 60, h: 40 },
];

/** A closed track for line following (rounded "bean"), sampled as a polyline. */
const TRACK: [number, number][] = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 240; i++) {
    const t = (i / 240) * Math.PI * 2;
    const r = 1 + 0.28 * Math.cos(2 * t) - 0.12 * Math.sin(3 * t);
    pts.push([AW / 2 + 200 * r * Math.cos(t), AH / 2 + 118 * r * Math.sin(t)]);
  }
  return pts;
})();
const TRACK_PATH = `M${TRACK.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
const LINE_W = 18;

function distToTrack(x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < TRACK.length; i++) {
    const [ax, ay] = TRACK[i];
    const [bx, by] = TRACK[(i + 1) % TRACK.length];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
    if (d < best) best = d;
  }
  return best;
}

const inside = (o: Obstacle, x: number, y: number, pad = 0) =>
  o.kind === 'rect' ? x >= o.x - pad && x <= o.x + o.w + pad && y >= o.y - pad && y <= o.y + o.h + pad : Math.hypot(x - o.x, y - o.y) <= o.r + pad;

function castRay(x: number, y: number, ang: number): number {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  for (let d = R; d <= RANGE; d += 2) {
    const px = x + c * d;
    const py = y + s * d;
    if (OBSTACLES.some((o) => inside(o, px, py))) return d - R;
  }
  return RANGE - R;
}

const START: Record<Mode, Bot> = {
  manual: { x: 70, y: 330, th: -Math.PI / 2, vl: 0, vr: 0 },
  avoid: { x: 70, y: 330, th: -Math.PI / 2, vl: 0, vr: 0 },
  line: { x: TRACK[0][0], y: TRACK[0][1], th: Math.PI / 2, vl: 0, vr: 0 },
};

interface Readout { rays: number[]; ir: [boolean, boolean]; rule: string }

export const SensorLab: React.FC = () => {
  const [mode, setMode] = useState<Mode>('avoid');
  const [running, setRunning] = useState(true);
  const [bot, setBot] = useState<Bot>(START.avoid);
  const [readout, setReadout] = useState<Readout>({ rays: RAY_ANGLES.map(() => RANGE - R), ir: [false, false], rule: '' });
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [bumps, setBumps] = useState(0);
  const botRef = useRef(bot);
  const keys = useRef<Set<string>>(new Set());
  const trailRef = useRef<[number, number][]>([]);
  const manualCmd = useRef<{ f: number; t: number }>({ f: 0, t: 0 });

  const reset = useCallback((m: Mode = mode) => {
    botRef.current = { ...START[m] };
    trailRef.current = [];
    setBot(botRef.current);
    setTrail([]);
    setBumps(0);
  }, [mode]);

  useEffect(() => { reset(mode); }, [mode, reset]);

  // keyboard driving
  useEffect(() => {
    if (mode !== 'manual') return;
    const pressed = keys.current;
    const map: Record<string, string> = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
    const down = (e: KeyboardEvent) => {
      const k = map[e.code];
      if (!k || (e.target as HTMLElement)?.closest('input,textarea')) return;
      e.preventDefault();
      pressed.add(k);
    };
    const up = (e: KeyboardEvent) => { const k = map[e.code]; if (k) pressed.delete(k); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); pressed.clear(); };
  }, [mode]);

  // simulation loop
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const b = { ...botRef.current };
      const rays = RAY_ANGLES.map((a) => castRay(b.x, b.y, b.th - (a * Math.PI) / 180));
      // IR sensors sit 18px ahead, 9px either side
      const irPos = [-1, 1].map((side) => [b.x + Math.cos(b.th) * 18 + Math.cos(b.th + (side * Math.PI) / 2) * 9, b.y + Math.sin(b.th) * 18 + Math.sin(b.th + (side * Math.PI) / 2) * 9]);
      const ir: [boolean, boolean] = [distToTrack(irPos[0][0], irPos[0][1]) < LINE_W / 2, distToTrack(irPos[1][0], irPos[1][1]) < LINE_W / 2];
      let rule = '';

      if (mode === 'manual') {
        const k = keys.current;
        const f = (k.has('f') ? 1 : 0) - (k.has('b') ? 1 : 0) + manualCmd.current.f;
        const t = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0) + manualCmd.current.t;
        b.vl = Math.max(-1, Math.min(1, f + t * 0.6)) * MAX_V;
        b.vr = Math.max(-1, Math.min(1, f - t * 0.6)) * MAX_V;
        rule = f || t ? 'أنت بتسوق: كل عجل بسرعة مختلفة = لفّة' : 'استعمل الأسهم أو الأزرار للقيادة';
      } else if (mode === 'avoid') {
        // ray index: 0 right-far, 1 right, 2 front, 3 left, 4 left-far (angles measured clockwise on screen)
        const near = (d: number) => 1 - Math.min(1, d / (RANGE - R));
        const right = Math.max(near(rays[0]) * 0.7, near(rays[1]));
        const left = Math.max(near(rays[4]) * 0.7, near(rays[3]));
        const front = near(rays[2]);
        const base = 0.85 - front * 0.9;
        const turn = (left - right) * 1.1 + (front > 0.55 ? (left > right ? 1 : -1) * front : 0);
        b.vl = Math.max(-1, Math.min(1, base + turn)) * MAX_V;
        b.vr = Math.max(-1, Math.min(1, base - turn)) * MAX_V;
        rule = front > 0.55 ? 'الحساس الأمامي قريب ← خفّف واستدر للجهة الأوسع'
          : right > left + 0.15 ? 'في عائق عاليمين ← العجل اليسار أبطأ، فبيلف لليسار'
          : left > right + 0.15 ? 'في عائق عاليسار ← العجل اليسار أسرع، فبيلف لليمين'
          : 'الطريق فاضي ← العجلين بنفس السرعة';
      } else {
        const [l, r] = ir;
        const base = 0.7;
        if (l && r) { b.vl = base * MAX_V; b.vr = base * MAX_V; rule = 'الحساسين على الخط ← امشِ دغري'; }
        else if (l && !r) { b.vl = 0.15 * MAX_V; b.vr = base * MAX_V; rule = 'بس اليسار على الخط ← لفّ لليسار'; }
        else if (!l && r) { b.vl = base * MAX_V; b.vr = 0.15 * MAX_V; rule = 'بس اليمين على الخط ← لفّ لليمين'; }
        else { b.vl = 0.35 * MAX_V; b.vr = -0.05 * MAX_V; rule = 'ضاع الخط ← دوّر عليه'; }
      }

      // differential drive kinematics (screen y points down; th clockwise). "l"/"r" are the robot's own sides.
      const v = (b.vl + b.vr) / 2;
      const w = (b.vl - b.vr) / AXLE;
      const nx = b.x + Math.cos(b.th) * v * dt;
      const ny = b.y + Math.sin(b.th) * v * dt;
      b.th += w * dt;
      const hit = mode !== 'line' && OBSTACLES.some((o) => inside(o, nx, ny, R - 2));
      if (!hit) { b.x = nx; b.y = ny; } else if (frame % 20 === 0) setBumps((n) => n + 1);
      if (mode === 'line') { b.x = Math.max(R, Math.min(AW - R, b.x)); b.y = Math.max(R, Math.min(AH - R, b.y)); }

      botRef.current = b;
      if (frame % 4 === 0) {
        trailRef.current = [...trailRef.current.slice(-160), [b.x, b.y]];
        setTrail(trailRef.current);
      }
      setBot(b);
      if (frame % 3 === 0) setReadout({ rays, ir, rule });
      frame++;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode]);

  const hold = (f: number, t: number) => ({
    onPointerDown: () => { manualCmd.current = { f, t }; },
    onPointerUp: () => { manualCmd.current = { f: 0, t: 0 }; },
    onPointerLeave: () => { manualCmd.current = { f: 0, t: 0 }; },
  });

  const deg = (r: number) => (r * 180) / Math.PI;
  const modes: { id: Mode; label: string; text: string }[] = [
    { id: 'avoid', label: 'تجنّب العوائق', text: 'الروبوت بيقرر لحاله من حساسات المسافة' },
    { id: 'line', label: 'تتبّع الخط', text: 'حساسين تحت الروبوت بيشوفوا الخط الأسود' },
    { id: 'manual', label: 'قيادة يدوية', text: 'سوق إنت وشوف قراءات الحساسات' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="وضع الروبوت">
        {modes.map((m) => (
          <button
            key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}
            className={cn('rounded-2xl border p-3 text-start transition', mode === m.id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40')}
          >
            <span className="block text-sm font-black text-foreground">{m.label}</span>
            <span className="block text-xs text-muted-foreground">{m.text}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-3xl border border-border bg-card p-3 shadow-sm sm:p-4">
          <svg viewBox={`0 0 ${AW} ${AH}`} className="block w-full rounded-2xl bg-secondary/60" role="img" aria-label="ساحة الروبوت">
            <defs>
              <pattern id="rl-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="hsl(var(--border))" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={AW} height={AH} fill="url(#rl-grid)" />
            {mode === 'line' ? (
              <path d={TRACK_PATH} fill="none" stroke="hsl(var(--foreground))" strokeWidth={LINE_W} strokeLinejoin="round" />
            ) : (
              OBSTACLES.map((o, i) => o.kind === 'rect'
                ? <rect key={i} x={o.x} y={o.y} width={o.w} height={o.h} rx={i < 4 ? 0 : 8} fill="hsl(var(--foreground) / 0.72)" />
                : <circle key={i} cx={o.x} cy={o.y} r={o.r} fill="hsl(var(--foreground) / 0.72)" />)
            )}
            <polyline points={trail.map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`).join(' ')} fill="none" stroke="hsl(var(--brand-to) / 0.5)" strokeWidth={3} strokeLinecap="round" />
            {/* rays */}
            {mode !== 'line' && RAY_ANGLES.map((a, i) => {
              const ang = bot.th - (a * Math.PI) / 180;
              const d = readout.rays[i] + R;
              const close = readout.rays[i] < 45;
              return (
                <g key={a}>
                  <line x1={bot.x} y1={bot.y} x2={bot.x + Math.cos(ang) * d} y2={bot.y + Math.sin(ang) * d}
                    stroke={close ? 'hsl(var(--destructive))' : 'hsl(var(--chart-5))'} strokeWidth={2} strokeDasharray="5 4" opacity={0.9} />
                  <circle cx={bot.x + Math.cos(ang) * d} cy={bot.y + Math.sin(ang) * d} r={3.5} fill={close ? 'hsl(var(--destructive))' : 'hsl(var(--chart-5))'} />
                </g>
              );
            })}
            {/* robot */}
            <g transform={`translate(${bot.x} ${bot.y}) rotate(${deg(bot.th)})`}>
              <circle r={R} fill="hsl(var(--primary))" />
              <rect x={-9} y={-R - 3} width={18} height={6} rx={2} fill="hsl(var(--foreground) / 0.75)" />
              <rect x={-9} y={R - 3} width={18} height={6} rx={2} fill="hsl(var(--foreground) / 0.75)" />
              <path d={`M${R - 2} 0 L${R - 10} -6 L${R - 10} 6 Z`} fill="hsl(var(--primary-foreground))" />
              {mode === 'line' && [-1, 1].map((side, i) => (
                <circle key={side} cx={18} cy={side * 9} r={4} fill={readout.ir[i] ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} stroke="hsl(var(--card))" strokeWidth={1.5} />
              ))}
            </g>
          </svg>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex items-center gap-1.5 rounded-2xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90">
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{running ? 'إيقاف مؤقت' : 'تشغيل'}
            </button>
            <button type="button" onClick={() => reset()} className="inline-flex items-center gap-1.5 rounded-2xl border border-border px-4 py-2 text-sm font-bold hover:border-primary/40">
              <RotateCcw className="h-4 w-4" /> من جديد
            </button>
            {mode !== 'line' && <span className="text-xs font-bold text-muted-foreground">اصطدامات: {bumps}</span>}
            {mode === 'manual' && (
              <div className="ms-auto grid grid-cols-3 gap-1" dir="ltr" aria-label="أزرار القيادة">
                <span />
                <button type="button" {...hold(1, 0)} className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card active:bg-primary/15" aria-label="لقدّام"><ArrowUp className="h-4 w-4" /></button>
                <span />
                <button type="button" {...hold(0, -1)} className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card active:bg-primary/15" aria-label="لف يسار"><ArrowLeft className="h-4 w-4" /></button>
                <button type="button" {...hold(-1, 0)} className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card active:bg-primary/15" aria-label="لورا"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" {...hold(0, 1)} className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card active:bg-primary/15" aria-label="لف يمين"><ArrowRight className="h-4 w-4" /></button>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5" aria-live="polite">
          <div>
            <p className="text-xs font-bold text-muted-foreground">القاعدة اللي شغّالة هلأ</p>
            <p className="mt-1 rounded-2xl bg-primary/10 px-3 py-2 text-sm font-bold leading-relaxed text-foreground">{readout.rule || '…'}</p>
          </div>
          {mode !== 'line' ? (
            <div>
              <p className="mb-2 text-xs font-bold text-muted-foreground">حساسات المسافة (فوق صوتية)</p>
              <ul className="space-y-1.5">
                {[4, 3, 2, 1, 0].map((i) => {
                  const d = readout.rays[i];
                  const pct = Math.round((1 - d / (RANGE - R)) * 100);
                  return (
                    <li key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-16 shrink-0 font-semibold text-muted-foreground">{RAY_LABEL[i]}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                        <span className="block h-full rounded-full transition-[width]" style={{ width: `${pct}%`, background: d < 45 ? 'hsl(var(--destructive))' : 'hsl(var(--chart-5))' }} />
                      </span>
                      <span className="w-12 text-end font-mono" dir="ltr">{Math.round(d / 4)} cm</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-xs font-bold text-muted-foreground">حساسات الأشعة تحت الحمراء</p>
              <div className="grid grid-cols-2 gap-2">
                {['يسار', 'يمين'].map((s, i) => (
                  <span key={s} className={cn('rounded-2xl px-3 py-2 text-center text-sm font-bold', readout.ir[i] ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive')}>
                    {s}: {readout.ir[i] ? 'على الخط' : 'برّا الخط'}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="mb-2 text-xs font-bold text-muted-foreground">سرعة العجلات (المحركات)</p>
            {[['العجل اليسار', bot.vl], ['العجل اليمين', bot.vr]].map(([label, v]) => {
              const val = Number(v) / MAX_V;
              return (
                <div key={label as string} className="mb-1.5 flex items-center gap-2 text-xs">
                  <span className="w-20 shrink-0 font-semibold text-muted-foreground">{label}</span>
                  <span className="relative h-2 flex-1 rounded-full bg-secondary" dir="ltr">
                    <span className="absolute top-0 h-full rounded-full bg-primary" style={{ left: val >= 0 ? '50%' : `${50 + val * 50}%`, width: `${Math.abs(val) * 50}%` }} />
                    <span className="absolute left-1/2 top-[-2px] h-3 w-px bg-border" />
                  </span>
                  <span className="w-10 text-end font-mono" dir="ltr">{Math.round(val * 100)}%</span>
                </div>
              );
            })}
          </div>
          <p className="rounded-2xl bg-secondary/70 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            الروبوت بيلف لما يكون عجل أسرع من الثاني (قيادة تفاضلية). هيك بتشتغل روبوتات المكانس الذكية وروبوتات المسابقات.
          </p>
        </aside>
      </div>
    </div>
  );
};
