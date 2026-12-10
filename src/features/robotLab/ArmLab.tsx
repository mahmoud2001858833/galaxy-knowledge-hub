import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CircleDot, Grip, Hand, ListPlus, MousePointerClick, Play, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';

/**
 * «الذراع الآلية»: a planar two-link arm.
 *  - تحكم بالمفاصل (forward kinematics): sliders move each joint; the tip position is computed live.
 *  - انقر على الهدف (inverse kinematics): click anywhere and the arm works out both angles itself.
 *  - المهمة: pick each cube up with the gripper and drop it in the bin. Waypoints can be recorded and replayed,
 *    the way factory robots are taught.
 */

const VW = 480;
const VH = 320;
const BASE = { x: 240, y: 290 };
const L1 = 130;
const L2 = 100;
const FLOOR = BASE.y;
const CUBE = 22;
const BIN = { x: 40, w: 70, h: 46 };
const SPEED = 150; // deg / s
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const PX_PER_CM = 5;

function fk(t1: number, t2: number) {
  const ex = BASE.x + L1 * Math.cos(rad(t1));
  const ey = BASE.y - L1 * Math.sin(rad(t1));
  const tx = ex + L2 * Math.cos(rad(t1 + t2));
  const ty = ey - L2 * Math.sin(rad(t1 + t2));
  return { ex, ey, tx, ty };
}

/** Solves for the preferred elbow; falls back to the other elbow when the preferred one breaks a joint limit. */
function ik(px: number, py: number, elbowUp: boolean): { t1: number; t2: number } | null {
  return ikOne(px, py, elbowUp) ?? ikOne(px, py, !elbowUp);
}

function ikOne(px: number, py: number, elbowUp: boolean): { t1: number; t2: number } | null {
  const x = px - BASE.x;
  const y = BASE.y - py;
  const d2 = x * x + y * y;
  const c2 = (d2 - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c2 < -1 || c2 > 1) return null;
  const s = Math.acos(c2) * (elbowUp ? -1 : 1);
  const t1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(s), L1 + L2 * Math.cos(s));
  let a1 = deg(t1);
  if (a1 < -90) a1 += 360;
  const a2 = deg(s);
  if (a1 < -5 || a1 > 185) return null;
  return { t1: Math.max(0, Math.min(180, a1)), t2: a2 };
}

const randomCube = () => {
  const right = Math.random() < 0.6;
  const x = right ? 300 + Math.random() * 130 : 150 + Math.random() * 50;
  return { x, y: FLOOR - CUBE / 2 };
};

type Mode = 'joints' | 'click';
interface Waypoint { t1: number; t2: number; grip: boolean }

export const ArmLab: React.FC = () => {
  const [mode, setMode] = useState<Mode>('click');
  const [elbowUp, setElbowUp] = useState(true);
  const [angles, setAngles] = useState({ t1: 90, t2: -60 });
  const [goal, setGoal] = useState<{ t1: number; t2: number } | null>(null);
  const [marker, setMarker] = useState<{ x: number; y: number; ok: boolean } | null>(null);
  const [grip, setGrip] = useState(false);
  const [cube, setCube] = useState(randomCube);
  const [held, setHeld] = useState(false);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('انقر على المكعب، سكّر القابض، وبعدين انقر فوق السلة وافتحه.');
  const [path, setPath] = useState<Waypoint[]>([]);
  const [playing, setPlaying] = useState(false);
  const anglesRef = useRef(angles);
  anglesRef.current = angles;
  const cubeRef = useRef(cube);
  cubeRef.current = cube;
  const svgRef = useRef<SVGSVGElement>(null);

  const { ex, ey, tx, ty } = fk(angles.t1, angles.t2);

  // animate towards the goal angles
  useEffect(() => {
    if (!goal) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const cur = anglesRef.current;
      const max = SPEED * dt;
      const d1 = goal.t1 - cur.t1;
      const d2 = goal.t2 - cur.t2;
      const n = { t1: cur.t1 + Math.sign(d1) * Math.min(Math.abs(d1), max), t2: cur.t2 + Math.sign(d2) * Math.min(Math.abs(d2), max) };
      setAngles(n);
      if (Math.abs(d1) < 0.2 && Math.abs(d2) < 0.2) { setGoal(null); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [goal]);

  // a held cube follows the gripper
  useEffect(() => {
    if (held) setCube({ x: tx, y: ty + CUBE / 2 + 4 });
  }, [held, tx, ty]);

  const toggleGrip = useCallback((next?: boolean) => {
    const closing = next ?? !grip;
    setGrip(closing);
    const p = fk(anglesRef.current.t1, anglesRef.current.t2);
    if (closing) {
      const c = cubeRef.current;
      if (Math.hypot(c.x - p.tx, c.y - (p.ty + CUBE / 2 + 4)) < 22) {
        setHeld(true);
        setMsg('مسكته! هلأ وديه فوق السلة وافتح القابض.');
      } else {
        setMsg('القابض سكّر على الفاضي. قرّب رأس الذراع من المكعب أكثر.');
      }
    } else if (held) {
      setHeld(false);
      const inBin = p.tx > BIN.x && p.tx < BIN.x + BIN.w && p.ty < FLOOR - BIN.h + 10;
      if (inBin) {
        setScore((s) => s + 1);
        setMsg('برافو! المكعب بالسلة. في مكعب جديد.');
        setCube(randomCube());
      } else {
        setCube({ x: p.tx, y: FLOOR - CUBE / 2 });
        setMsg('وقع المكعب برّا السلة. جرّب مرة ثانية.');
      }
    }
  }, [grip, held]);

  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'click' || playing) return;
    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = pt.matrixTransform(m.inverse());
    // clicking the cube itself aims the gripper just above it
    const onCube = !held && Math.hypot(p.x - cube.x, p.y - cube.y) < 18;
    const x = onCube ? cube.x : p.x;
    const y = onCube ? cube.y - CUBE / 2 - 4 : Math.min(p.y, FLOOR - 26);
    const sol = ik(x, y, elbowUp);
    setMarker({ x, y, ok: !!sol });
    if (sol) setGoal(sol);
    else setMsg('النقطة برّا مدى الذراع (المنطقة المنقطة). اختر نقطة أقرب.');
  };

  const play = async () => {
    if (!path.length) return;
    setPlaying(true);
    for (const w of path) {
      setGoal({ t1: w.t1, t2: w.t2 });
      await new Promise<void>((resolve) => {
        const check = () => {
          const c = anglesRef.current;
          if (Math.abs(c.t1 - w.t1) < 0.3 && Math.abs(c.t2 - w.t2) < 0.3) resolve();
          else setTimeout(check, 60);
        };
        check();
      });
      toggleGripRef.current(w.grip);
      await new Promise((r) => setTimeout(r, 250));
    }
    setPlaying(false);
  };
  const toggleGripRef = useRef(toggleGrip);
  toggleGripRef.current = toggleGrip;

  const reach = L1 + L2;
  const inner = Math.abs(L1 - L2);
  const cm = (v: number) => (v / PX_PER_CM).toFixed(1);

  return (
    <div className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="طريقة التحكم">
        {([
          { id: 'click', icon: MousePointerClick, label: 'انقر على الهدف', text: 'الحركة العكسية: الذراع بيحسب الزوايا لحاله' },
          { id: 'joints', icon: SlidersHorizontal, label: 'تحكم بالمفاصل', text: 'الحركة الأمامية: إنت بتحدد كل زاوية' },
        ] as const).map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}
            className={cn('flex items-start gap-3 rounded-2xl border p-3 text-start transition', mode === m.id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40')}>
            <m.icon className="mt-0.5 h-5 w-5 text-primary" aria-hidden />
            <span><span className="block text-sm font-black text-foreground">{m.label}</span><span className="block text-xs text-muted-foreground">{m.text}</span></span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-3xl border border-border bg-card p-3 shadow-sm sm:p-4">
          <svg ref={svgRef} viewBox={`0 0 ${VW} ${VH}`} onClick={onClick}
            className={cn('block w-full rounded-2xl bg-secondary/60', mode === 'click' && !playing && 'cursor-crosshair')} role="img" aria-label="الذراع الآلية">
            {/* workspace */}
            <path d={`M${BASE.x - reach} ${BASE.y} A${reach} ${reach} 0 0 1 ${BASE.x + reach} ${BASE.y}`} fill="hsl(var(--brand-to) / 0.06)" stroke="hsl(var(--brand-to) / 0.45)" strokeDasharray="6 6" />
            <path d={`M${BASE.x - inner} ${BASE.y} A${inner} ${inner} 0 0 1 ${BASE.x + inner} ${BASE.y}`} fill="hsl(var(--secondary))" stroke="hsl(var(--brand-to) / 0.3)" strokeDasharray="4 6" />
            <line x1={0} y1={FLOOR} x2={VW} y2={FLOOR} stroke="hsl(var(--foreground) / 0.4)" strokeWidth={2} />
            {/* bin */}
            <path d={`M${BIN.x} ${FLOOR - BIN.h} L${BIN.x + 6} ${FLOOR} H${BIN.x + BIN.w - 6} L${BIN.x + BIN.w} ${FLOOR - BIN.h}`} fill="hsl(var(--gold) / 0.2)" stroke="hsl(var(--gold))" strokeWidth={3} strokeLinejoin="round" />
            <text x={BIN.x + BIN.w / 2} y={FLOOR - 14} textAnchor="middle" fontSize="12" fontWeight="700" fill="hsl(var(--gold-foreground))">السلة</text>
            {/* cube */}
            <rect x={cube.x - CUBE / 2} y={cube.y - CUBE / 2} width={CUBE} height={CUBE} rx={4} fill="hsl(var(--chart-5))" stroke="hsl(var(--foreground) / 0.35)" />
            {/* target marker */}
            {marker && (
              <g transform={`translate(${marker.x} ${marker.y})`} opacity={0.85}>
                <circle r={9} fill="none" stroke={marker.ok ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} strokeWidth={2} />
                <path d="M-13 0H-5M5 0H13M0 -13V-5M0 5V13" stroke={marker.ok ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} strokeWidth={2} />
              </g>
            )}
            {/* arm */}
            <rect x={BASE.x - 34} y={BASE.y - 16} width={68} height={22} rx={8} fill="hsl(var(--foreground) / 0.75)" />
            <line x1={BASE.x} y1={BASE.y} x2={ex} y2={ey} stroke="hsl(var(--primary))" strokeWidth={16} strokeLinecap="round" />
            <line x1={ex} y1={ey} x2={tx} y2={ty} stroke="hsl(var(--brand-to))" strokeWidth={12} strokeLinecap="round" />
            <circle cx={BASE.x} cy={BASE.y} r={11} fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth={4} />
            <circle cx={ex} cy={ey} r={9} fill="hsl(var(--card))" stroke="hsl(var(--brand-to))" strokeWidth={4} />
            {/* gripper */}
            <g transform={`translate(${tx} ${ty})`}>
              <rect x={-14} y={-4} width={28} height={8} rx={3} fill="hsl(var(--foreground) / 0.8)" />
              <rect x={grip ? -12 : -16} y={2} width={5} height={16} rx={2} fill="hsl(var(--foreground) / 0.8)" />
              <rect x={grip ? 7 : 11} y={2} width={5} height={16} rx={2} fill="hsl(var(--foreground) / 0.8)" />
            </g>
            {/* angle labels */}
            <text x={BASE.x + 18} y={BASE.y - 22} fontSize="12" fontWeight="700" fill="hsl(var(--primary))" direction="ltr">θ1 {angles.t1.toFixed(0)}°</text>
            <text x={ex + 14} y={ey - 10} fontSize="12" fontWeight="700" fill="hsl(var(--brand-to))" direction="ltr">θ2 {angles.t2.toFixed(0)}°</text>
          </svg>
          <p aria-live="polite" className="mt-3 rounded-2xl bg-secondary/70 px-3 py-2 text-sm font-semibold text-foreground">{msg}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => toggleGrip()} disabled={playing}
              className={cn('inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-bold transition disabled:opacity-50', grip ? 'bg-gold text-gold-foreground' : 'bg-primary text-primary-foreground hover:bg-primary/90')}>
              {grip ? <Hand className="h-4 w-4" /> : <Grip className="h-4 w-4" />}{grip ? 'افتح القابض' : 'سكّر القابض'}
            </button>
            {mode === 'click' && (
              <button type="button" onClick={() => setElbowUp((v) => !v)} className="inline-flex items-center gap-1.5 rounded-2xl border border-border px-4 py-2 text-sm font-bold hover:border-primary/40">
                <CircleDot className="h-4 w-4" /> الكوع: {elbowUp ? 'لفوق' : 'لتحت'}
              </button>
            )}
            <button type="button" onClick={() => { setGoal({ t1: 90, t2: -60 }); setGrip(false); setHeld(false); setCube(randomCube()); setMarker(null); }} disabled={playing}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-border px-4 py-2 text-sm font-bold hover:border-primary/40 disabled:opacity-50">
              <RotateCcw className="h-4 w-4" /> من جديد
            </button>
            <span className="ms-auto self-center rounded-full bg-gold/15 px-3 py-1 text-sm font-black text-foreground">بالسلة: {score}</span>
          </div>
        </div>

        <aside className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
          {mode === 'joints' && (
            <div className="space-y-4">
              <label className="block">
                <span className="mb-2 flex justify-between text-xs font-bold text-muted-foreground"><span>زاوية الكتف θ1</span><span dir="ltr">{angles.t1.toFixed(0)}°</span></span>
                <Slider min={0} max={180} step={1} value={[angles.t1]} onValueChange={([v]) => { setGoal(null); setAngles((a) => ({ ...a, t1: v })); }} />
              </label>
              <label className="block">
                <span className="mb-2 flex justify-between text-xs font-bold text-muted-foreground"><span>زاوية الكوع θ2</span><span dir="ltr">{angles.t2.toFixed(0)}°</span></span>
                <Slider min={-160} max={160} step={1} value={[angles.t2]} onValueChange={([v]) => { setGoal(null); setAngles((a) => ({ ...a, t2: v })); }} />
              </label>
            </div>
          )}
          <div>
            <p className="mb-2 text-xs font-bold text-muted-foreground">موقع رأس الذراع (الحركة الأمامية)</p>
            <div className="space-y-1 rounded-2xl bg-secondary/70 p-3 font-mono text-xs leading-relaxed text-foreground" dir="ltr">
              <p>x = L1·cos θ1 + L2·cos(θ1+θ2)</p>
              <p className="text-muted-foreground">= {cm(L1)}·cos {angles.t1.toFixed(0)}° + {cm(L2)}·cos {(angles.t1 + angles.t2).toFixed(0)}°</p>
              <p className="font-bold">= {cm(tx - BASE.x)} cm</p>
              <p className="pt-1">y = L1·sin θ1 + L2·sin(θ1+θ2)</p>
              <p className="font-bold">= {cm(BASE.y - ty)} cm</p>
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-bold text-muted-foreground">علّم الروبوت حركة ({path.length} نقاط)</p>
              {path.length > 0 && <button type="button" onClick={() => setPath([])} className="text-muted-foreground hover:text-destructive" aria-label="امسح النقاط"><Trash2 className="h-4 w-4" /></button>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPath((p) => [...p, { ...anglesRef.current, grip }])} disabled={playing || path.length >= 12}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border px-3 py-2 text-xs font-bold hover:border-primary/40 disabled:opacity-50">
                <ListPlus className="h-4 w-4" /> سجّل النقطة
              </button>
              <button type="button" onClick={play} disabled={playing || !path.length}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50">
                <Play className="h-4 w-4" /> {playing ? 'بيشتغل…' : 'شغّل التسلسل'}
              </button>
            </div>
            {path.length > 0 && (
              <ol className="mt-2 flex flex-wrap gap-1 text-[11px] font-semibold text-muted-foreground" dir="ltr">
                {path.map((w, i) => <li key={i} className="rounded-full bg-secondary px-2 py-0.5">{i + 1}: {w.t1.toFixed(0)}°/{w.t2.toFixed(0)}° {w.grip ? '✊' : '✋'}</li>)}
              </ol>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">هيك بتتبرمج روبوتات المصانع: بتحرّك الذراع لنقاط، بتسجّلها مع حالة القابض، وبتعيدها آلاف المرات بنفس الدقة.</p>
          </div>
        </aside>
      </div>
    </div>
  );
};
