import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Bulb, Cable, Panel, Tag, useGeo } from '../kit/props';
import { metal, plastic } from '../kit/materials';
import { ask, B, cam, flip, N, pick, rd, rng, say, task } from '../kit/short';
import { dflux, flux } from '../models/matter';

const A = 0.05, U = 16, Y = 1.45; // coil radius 5 cm; 16 units to the metre
interface S { x: number; u: number; t: number; peak: number }
const mom = (v: Record<string, unknown>) => (v.mag as number) * 1.0;
const emf = (s: S, v: Record<string, unknown>) => { // averaged over the length of the winding
  let e = 0; for (let i = -2; i <= 2; i++) e += -dflux(s.x - i * 0.012, mom(v), A) * s.u; return ((e / 5) * (v.turns as number) * (v.pole === 'n' ? 1 : -1)) * 1000; };
const link = (s: S, v: Record<string, unknown>) => flux(s.x, mom(v), A) * (v.pole === 'n' ? 1 : -1) * 1e6;

/** Field lines of the bar magnet, traced once and carried along with it. */
function field(): THREE.BufferGeometry {
  const pos: number[] = [], q = [[0.62, 1], [-0.62, -1]];
  const b = (x: number, y: number) => { let bx = 0, by = 0; for (const [p, s] of q) { const d = Math.hypot(x - p, y) ** 3 + 1e-6; bx += (s * (x - p)) / d; by += (s * y) / d; } const l = Math.hypot(bx, by) || 1; return [bx / l, by / l]; };
  for (let k = 1; k <= 7; k++) for (let ang = 0; ang < 6; ang++) {
    const a = (k / 8) * Math.PI * 0.86; let x = 0.62 + 0.2 * Math.cos(a), y = 0.2 * Math.sin(a); const c = Math.cos((ang * Math.PI) / 3), s = Math.sin((ang * Math.PI) / 3);
    for (let i = 0; i < 260; i++) { const [bx, by] = b(x, y), nx = x + bx * 0.05, ny = y + by * 0.05; if (Math.hypot(nx, ny) > 6) break; if (Math.hypot(nx + 0.62, ny) < 0.18) break; pos.push(x, y * c, y * s, nx, ny * c, ny * s); x = nx; y = ny; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
function Scene({ sim }: { sim: Sim<S> }) {
  const mag = useRef<THREE.Group>(null), lines = useGeo(field, []), turns = N(sim.v, 'turns');
  const shown = Math.round(8 + turns / 25);
  const coil = useGeo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: shown * 20 + 1 }, (_, i) => { const a = (i / 20) * Math.PI * 2, x = (i / (shown * 20) - 0.5) * 1.5; return new THREE.Vector3(x, Math.cos(a) * A * U * 1.02, Math.sin(a) * A * U * 1.02); })), shown * 26, Math.min(0.034, 0.62 / shown), 7), [shown]);
  const needle = useRef(0);
  useFrame((_, dt) => { if (mag.current) { mag.current.position.x = sim.s.x * U; mag.current.rotation.y = sim.v.pole === 'n' ? 0 : Math.PI; } const e = emf(sim.s, sim.v); needle.current += (THREE.MathUtils.clamp(e / 400, -1.1, 1.1) - needle.current) * Math.min(1, dt * 14); });
  const dial = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, W, H); g.strokeStyle = '#16252c'; g.fillStyle = '#16252c'; g.lineWidth = 3; g.textAlign = 'center'; g.font = `700 ${H * 0.09}px monospace`;
    const cx = W / 2, cy = H * 0.92, r = H * 0.72;
    for (let i = -10; i <= 10; i++) { const a = -Math.PI / 2 + i * 0.09, k = i % 5 ? 0.93 : 0.86; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k); g.stroke(); if (i % 5 === 0) g.fillText(String(i * 40), cx + Math.cos(a) * r * 1.13, cy + Math.sin(a) * r * 1.13 + 6); }
    g.fillText('mV', cx, H * 0.55); const a = -Math.PI / 2 + needle.current * 0.9; g.strokeStyle = '#c8322b'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98); g.stroke();
    g.fillStyle = '#26333a'; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
  }, []);
  const fm = useMemo(() => new THREE.LineBasicMaterial({ color: '#3c86b8', transparent: true, opacity: 0.4 }), []);
  return (
    <group>
      <Bench w={12} d={5.4} />
      <mesh geometry={coil} position={[0, Y, 0]} castShadow material={metal('#c06c3e', 0.3)} />
      {[-0.86, 0.86].map((x) => <mesh key={x} position={[x, Y, 0]} rotation={[0, Math.PI / 2, 0]} castShadow material={plastic('#26333a', 0.5)}><torusGeometry args={[A * U + 0.08, 0.07, 14, 60]} /></mesh>)}
      <mesh position={[0, 0.25, 0]} castShadow material={plastic('#26333a', 0.5)}><boxGeometry args={[1.9, 0.5, 0.9]} /></mesh>
      <mesh position={[0, Y - 0.24, 0]} material={metal('#d5dadc', 0.2)} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 10, 14]} /></mesh>
      <group ref={mag} position={[0, Y, 0]}>
        <mesh position={[0.36, 0, 0]} castShadow material={plastic('#c8322b', 0.35)}><boxGeometry args={[0.72, 0.42, 0.42]} /></mesh>
        <mesh position={[-0.36, 0, 0]} castShadow material={plastic('#2f66a8', 0.35)}><boxGeometry args={[0.72, 0.42, 0.42]} /></mesh>
        <Tag at={[0.45, 0.42, 0]} tone="red">N</Tag><Tag at={[-0.45, 0.42, 0]} tone="blue">S</Tag>
        {B(sim.v, 'lines') && <lineSegments geometry={lines} material={fm} />}
      </group>
      <Panel position={[-2.3, 1.05, 1.75]} rotation={[-0.12, 0.25, 0]} w={2} h={1.25} px={480} draw={dial} />
      <mesh position={[-2.33, 0.22, 1.6]} rotation={[0, 0.25, 0]} castShadow material={plastic('#dfe1dc', 0.45)}><boxGeometry args={[2.0, 0.44, 0.6]} /></mesh>
      <Bulb position={[2.3, 0, 1.6]} scale={1.35} power={() => (emf(sim.s, sim.v) / 420) ** 2} />
      <Cable color="#1d2427" points={[[-0.75, Y - 0.8, 0.2], [-0.9, 0.1, 0.8], [-1.3, 0.08, 1.5]]} /><Cable color="#c43a33" points={[[0.75, Y - 0.8, 0.2], [1.0, 0.1, 0.8], [2.0, 0.08, 1.5]]} /><Cable color="#1d2427" points={[[-1.4, 0.08, 1.9], [0.4, 0.05, 2.3], [2.0, 0.08, 1.8]]} />
    </group>
  );
}

export default defineLab<S>({
  id: 'electromagnetism', subject: 'physics', stage: 'bench', reach: 5, wide: true, timed: true, speeds: [0.1, 0.25, 0.5, 1],
  title: 'الحث الكهرومغناطيسي', aim: 'ولّد تياراً من حركة مغناطيس فقط، واكتشف ما يزيده وما يعكسه.',
  params: [
    pick('mode', 'تحريك المغناطيس', [['hand', 'بيدك'], ['auto', 'اهتزاز مستمر']], 'auto'),
    rng('pos', 'موضع المغناطيس', -25, 25, 0.5, -15, 'cm', { show: (v) => v.mode === 'hand' }), rng('freq', 'عدد الاهتزازات في الثانية', 0, 3, 0.1, 0.8, 'Hz', { show: (v) => v.mode === 'auto' }),
    rng('turns', 'عدد لفات الملف', 50, 600, 10, 300, 'لفة'), rng('mag', 'قوة المغناطيس', 1, 10, 0.5, 5, 'A·m²'),
    pick('pole', 'القطب المتجه إلى الملف', [['n', 'الشمالي'], ['s', 'الجنوبي']], 'n'), flip('lines', 'خطوط المجال', true),
  ],
  readings: [rd('E', 'القوة الدافعة', 'mV', 0), rd('peak', 'أكبر قيمة', 'mV', 0), rd('phi', 'التدفق في اللفة', 'µWb'), rd('u', 'سرعة المغناطيس', 'm/s'), rd('x', 'بُعده عن مركز الملف', 'cm', 1)],
  init: () => ({ x: -0.15, u: 0, t: 0, peak: 0 }),
  step: (s, v, dt) => {
    s.t += dt * (v.mode === 'auto' ? (v.freq as number) : 0);
    const goal = v.mode === 'hand' ? (v.pos as number) / 100 : -0.15 * Math.cos(2 * Math.PI * s.t), x0 = s.x;
    s.x = v.mode === 'hand' ? s.x + Math.max(-1.6 * dt, Math.min(1.6 * dt, (goal - s.x) * Math.min(1, dt * 9))) : goal;
    s.u = (s.x - x0) / dt; if (Math.abs(s.u) > 4) s.u = 0;
    s.peak = Math.max(s.peak * (1 - dt * 0.12), Math.abs(emf(s, v)));
  },
  read: (s, v) => ({ E: emf(s, v), peak: s.peak, phi: link(s, v), u: Math.abs(s.u) < 1e-4 ? 0 : s.u, x: s.x * 100 }),
  trace: [{ id: 'E', label: 'القوة الدافعة', unit: 'mV', tone: 'destructive' }, { id: 'phi', label: 'التدفق', unit: 'µWb', tone: 'primary' }],
  Scene,
  views: [cam('الجهاز كامل', [0.6, 4.0, 9.4], [0, 1.0, 0.3]), cam('داخل الملف', [-3.4, 2.4, 2.6], [0, 1.4, 0]), cam('المقياس', [-2.0, 1.8, 4.6], [-2.2, 1.0, 1.6])],
  record: ['turns', 'mag', 'freq', 'peak'],
  graphs: [
    { title: 'أكبر جهد مع عدد اللفات', x: 'turns', y: 'peak', xLabel: 'عدد اللفات', yLabel: 'أكبر قوة دافعة (mV)' },
    { title: 'أكبر جهد مع التردد', x: 'freq', y: 'peak', xLabel: 'الاهتزازات في الثانية (Hz)', yLabel: 'أكبر قوة دافعة (mV)' },
  ],
  missions: [
    task('still', 'مغناطيس ساكن', 'ضع المغناطيس داخل الملف وأوقفه، وانظر إلى المقياس.', 'التدفق كبير لكن القوة الدافعة صفر. الذي يولّد التيار هو تغيّر التدفق لا وجوده.', ({ s, r, running }) => running && Math.abs(s.x) < 0.02 && Math.abs(s.u) < 1e-3 && Math.abs(Number(r.E)) < 1 && s.t >= 0 && s.peak > 1),
    task('bright', 'أضئ المصباح', 'اجعل أكبر قوة دافعة أكثر من 600 mV.', 'زادت بسرعة الحركة وعدد اللفات وقوة المغناطيس، وهذه هي عوامل قانون فاراداي.', ({ s }) => s.peak > 600),
    task('double', 'ضعف اللفات', 'سجّل قراءتين عدد اللفات في الثانية ضعف الأولى وبقية القيم ثابتة. انتظر بضع ثوانٍ قبل كل تسجيل.', 'تتضاعف القوة الدافعة لأن كل لفة تضيف جهدها إلى الأخرى.', ({ rows }) => rows.some((a) => rows.some((b) => Number(b.turns) === 2 * Number(a.turns) && a.freq === b.freq && a.mag === b.mag))),
  ],
  learn: [
    say('قانون فاراداي', 'تتولّد قوة دافعة في الملف حين يتغيّر التدفق المغناطيسي عبره. كلما كان التغيّر أسرع كانت أكبر.', 'ε = −N ΔΦ / Δt'),
    say('قانون لنز', 'الإشارة السالبة تعني أن التيار المتولّد يعاكس التغيّر الذي ولّده. عند اقتراب المغناطيس يتنافر معه الملف، وعند ابتعاده يجذبه. لولا ذلك لحصلنا على طاقة من لا شيء.'),
    say('من هنا تأتي كهرباء البيت', 'في محطات التوليد تدور ملفات ضخمة قرب مغانط بفعل البخار أو الماء أو الريح. الفكرة هي نفسها التي أمامك.'),
  ],
  quiz: [
    ask('مغناطيس قوي ساكن داخل ملف. كم القوة الدافعة؟', 'صفر', ['كبيرة وثابتة', 'تعتمد على عدد اللفات', 'تزداد مع الوقت'], 'لا يوجد تغيّر في التدفق.'),
    ask('ماذا يحدث لاتجاه التيار إذا سحبت المغناطيس بدل إدخاله؟', 'ينعكس', ['يبقى كما هو', 'يتضاعف', 'يتوقف'], 'التدفق ينقص بدل أن يزداد، فتنعكس الإشارة.'),
    ask('تغيّر التدفق 0.02 Wb في 0.1 s عبر ملف من 50 لفة. كم القوة الدافعة؟', '10 V', ['0.2 V', '1 V', '100 V'], '50 × 0.02 ÷ 0.1 = 10.'),
    ask('على ماذا يدل قانون لنز؟', 'حفظ الطاقة', ['حفظ الشحنة', 'حفظ الكتلة', 'قانون أوم'], 'لو ساعد التيار الحركة بدل أن يعاكسها لزادت الطاقة من غير مصدر.'),
    ask('أي جهاز يعمل بالحث الكهرومغناطيسي؟', 'المحوّل الكهربائي', ['البطارية', 'المصباح المتوهج', 'المكثّف'], 'تيار متغيّر في ملف يولّد جهداً في ملف مجاور.'),
  ],
  note: 'المغناطيس محسوب كثنائي قطب، والقيم تقريبية قرب مركز الملف.',
});
