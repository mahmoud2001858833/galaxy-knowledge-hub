import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Meter, Panel, Swarm, Tag, Thermometer } from '../kit/props';
import { glass, matte, metal, plastic } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';
import { pressure, squeeze, warm, GAMMA, R, type Gas, type Process } from '../models/matter';

const MAX = 170, RAD = 0.95, TALL = 0.062; // cylinder radius, height in units per litre
interface S extends Gas { p: Float32Array; q: Float32Array; path: number[]; r: () => number }
const byVolume = (v: Record<string, unknown>) => v.proc === 'isothermal' || v.proc === 'adiabatic';
const make = (v: Record<string, unknown>): S => {
  const r = dice(6), p = new Float32Array(MAX * 3), q = new Float32Array(MAX * 3), H = 24 * TALL;
  for (let i = 0; i < MAX; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * RAD * 0.9; p.set([Math.cos(a) * d, r() * H, Math.sin(a) * d], i * 3); const u = r() * 2 - 1, b = r() * 6.283, w = Math.sqrt(1 - u * u), s = 0.6 + r() * 0.8; q.set([w * Math.cos(b) * s, u * s, w * Math.sin(b) * s], i * 3); }
  return { n: v.n as number, V: 24, T: 300, W: 0, Q: 0, p, q, path: [], r };
};
function Scene({ sim }: { sim: Sim<S> }) {
  const lid = useRef<THREE.Group>(null), fire = useRef<THREE.Mesh>(null);
  const cold = useMemo(() => new THREE.Color('#4f8fd0'), []), hot = useMemo(() => new THREE.Color('#e0482a'), []);
  useFrame(() => { if (lid.current) lid.current.position.y = 0.2 + sim.s.V * TALL; if (fire.current) (fire.current.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.max(0, (sim.s.T - 280) / 260); });
  const pv = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    const X = (V: number) => W * (0.12 + (0.84 * V) / 52), Y = (P: number) => H * (0.88 - (0.8 * P) / 420);
    g.fillStyle = '#f6f3e9'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d5cfbf'; g.lineWidth = 1; g.beginPath();
    for (let V = 10; V <= 50; V += 10) { g.moveTo(X(V), Y(0)); g.lineTo(X(V), Y(420)); } for (let P = 100; P <= 400; P += 100) { g.moveTo(X(0), Y(P)); g.lineTo(X(52), Y(P)); } g.stroke();
    g.strokeStyle = '#bda97a'; g.setLineDash([6, 6]); for (const t of [200, 300, 450, 600]) { g.beginPath(); for (let V = 6; V <= 52; V++) { const y = Y((sim.s.n * R * t) / V); if (V === 6) g.moveTo(X(V), y); else g.lineTo(X(V), y); } g.stroke(); } g.setLineDash([]);
    g.strokeStyle = '#16252c'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), Y(420)); g.lineTo(X(0), Y(0)); g.lineTo(X(52), Y(0)); g.stroke();
    const t = sim.s.path; g.fillStyle = 'rgba(200,116,47,.18)'; if (t.length > 3) { g.beginPath(); g.moveTo(X(t[0]), Y(0)); for (let i = 0; i < t.length; i += 2) g.lineTo(X(t[i]), Y(t[i + 1])); g.lineTo(X(t[t.length - 2]), Y(0)); g.fill(); }
    g.strokeStyle = '#c8742f'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < t.length; i += 2) { if (i) g.lineTo(X(t[i]), Y(t[i + 1])); else g.moveTo(X(t[i]), Y(t[i + 1])); } g.stroke();
    g.fillStyle = '#c8322b'; g.beginPath(); g.arc(X(sim.s.V), Y(pressure(sim.s)), 9, 0, 7); g.fill();
    g.fillStyle = '#16252c'; g.font = `700 ${H * 0.075}px monospace`; g.fillText('P', W * 0.03, H * 0.13); g.fillText('V', W * 0.94, H * 0.98);
  }, [sim]);
  const steel = metal('#c7ccd0', 0.25);
  return (
    <group>
      <Bench w={10} d={5} />
      <mesh ref={fire} position={[0, 0.1, 0]} castShadow><cylinderGeometry args={[1.12, 1.2, 0.2, 56]} /><meshStandardMaterial color="#3a3d3f" emissive="#ff5a1f" emissiveIntensity={0} roughness={0.5} metalness={0.5} /></mesh>
      <mesh position={[0, 0.2 + 1.7, 0]} material={glass('#eaf4f3', 0.1)} renderOrder={5} castShadow><cylinderGeometry args={[RAD + 0.05, RAD + 0.05, 3.4, 64, 1, true]} /></mesh>
      <mesh position={[0, 3.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}><torusGeometry args={[RAD + 0.05, 0.05, 12, 64]} /></mesh>
      <group ref={lid}>
        <mesh position={[0, 0.1, 0]} castShadow material={steel}><cylinderGeometry args={[RAD, RAD, 0.18, 56]} /></mesh>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={matte('#1d2427', 0.7)}><torusGeometry args={[RAD, 0.03, 8, 56]} /></mesh>
        <mesh position={[0, 1.0, 0]} castShadow material={steel}><cylinderGeometry args={[0.1, 0.1, 1.7, 24]} /></mesh>
        <mesh position={[0, 1.88, 0]} castShadow material={plastic('#1f7a63', 0.4)}><cylinderGeometry args={[0.42, 0.42, 0.12, 40]} /></mesh>
      </group>
      <Swarm count={Math.round(MAX * N(sim.v, 'n'))} r={0.045} detail={10} material={matte('#ffffff', 0.35)} place={(i, o, c) => { const p = sim.s.p; o.position.set(p[i * 3], 0.22 + p[i * 3 + 1], p[i * 3 + 2]); const q = sim.s.q, e = Math.hypot(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]); c.copy(cold).lerp(hot, THREE.MathUtils.clamp((sim.s.T * e * e - 120) / 620, 0, 1)); }} />
      <group position={[1.45, 0, 0.5]}><Thermometer h={2.3} level={() => sim.s.T / 750} /></group>
      <Panel position={[3.15, 1.55, 0]} rotation={[0, -0.32, 0]} w={2.7} h={2.1} px={620} draw={pv} />
      <Meter position={[-2.6, 0, 0.6]} rotation={[0, 0.35, 0]} color="#2f7f78" lines={() => [pressure(sim.s).toFixed(1), 'kPa  الضغط']} />
      <Tag at={[3.15, 2.95, 0]}>منحنى الضغط والحجم</Tag>
    </group>
  );
}
const NAMES: Record<Process, string> = { isothermal: 'حرارة ثابتة', adiabatic: 'معزول حرارياً', isobaric: 'ضغط ثابت', isochoric: 'حجم ثابت' };

export default defineLab<S>({
  id: 'thermodynamics', subject: 'physics', stage: 'bench', reach: 4.4, wide: true, timed: true, speeds: [0.25, 0.5, 1, 2],
  title: 'الغازات والديناميكا الحرارية', aim: 'اضغط الغاز وسخّنه بأربع طرق، وقارن الشغل والحرارة في كل طريقة.',
  params: [
    pick('proc', 'نوع العملية', (Object.keys(NAMES) as Process[]).map((k) => [k, NAMES[k]]), 'isothermal'),
    rng('V', 'اسحب المكبس إلى حجم', 8, 50, 0.5, 24, 'L', { show: byVolume }), rng('T', 'سخّن أو برّد إلى', 150, 700, 5, 300, 'K', { show: (v) => !byVolume(v) }),
    rng('n', 'كمية الغاز', 0.3, 1, 0.1, 1, 'mol', { restarts: true }),
  ],
  readings: [rd('P', 'الضغط', 'kPa', 1), rd('Vol', 'الحجم', 'L', 1), rd('Temp', 'الحرارة', 'K', 0), rd('W', 'شغل الغاز', 'J', 0), rd('Q', 'الحرارة الداخلة', 'J', 0), rd('dU', 'تغيّر الطاقة الداخلية', 'J', 0)],
  init: make,
  step: (s, v, dt) => {
    const old = [s.V, s.T];
    if (byVolume(v)) { const d = (v.V as number) - s.V; if (Math.abs(d) > 1e-4) squeeze(s, Math.sign(d) * Math.min(Math.abs(d), 9 * dt), v.proc as 'isothermal'); }
    else { const d = (v.T as number) - s.T; if (Math.abs(d) > 1e-3) { const q = Math.sign(d) * Math.min(Math.abs(d), 130 * dt), V1 = v.proc === 'isobaric' ? (s.V * (s.T + q)) / s.T : s.V; if (V1 <= 52 && V1 >= 6) warm(s, q, v.proc as 'isobaric'); } }
    if (old[0] !== s.V || old[1] !== s.T) { const n = s.path.length, P = pressure(s); if (!n || Math.hypot((s.path[n - 2] - s.V) / 50, (s.path[n - 1] - P) / 400) > 0.006) { s.path.push(s.V, P); if (s.path.length > 1600) s.path.splice(0, 2); } }
    const H = s.V * TALL - 0.06, k = 2.1 * Math.sqrt(s.T / 300) * dt, p = s.p, q = s.q;
    for (let i = 0; i < MAX; i++) {
      const a = i * 3; for (let j = 0; j < 3; j++) p[a + j] += q[a + j] * k;
      if (p[a + 1] < 0.04) { p[a + 1] = 0.04; q[a + 1] = Math.abs(q[a + 1]); } if (p[a + 1] > H) { p[a + 1] = H; q[a + 1] = -Math.abs(q[a + 1]); }
      const d = Math.hypot(p[a], p[a + 2]), M = RAD - 0.06; if (d > M) { const x = p[a] / d, z = p[a + 2] / d, w = q[a] * x + q[a + 2] * z; if (w > 0) { q[a] -= 2 * w * x; q[a + 2] -= 2 * w * z; } p[a] = x * M; p[a + 2] = z * M; }
    }
  },
  read: (s) => ({ P: pressure(s), Vol: s.V, Temp: s.T, W: s.W, Q: s.Q, dU: s.Q - s.W, iV: 100 / s.V }),
  action: { label: () => 'صفّر الشغل والحرارة', run: (s) => { s.W = 0; s.Q = 0; s.path = []; } },
  trace: [{ id: 'P', label: 'الضغط', unit: 'kPa', tone: 'primary' }, { id: 'Temp', label: 'الحرارة', unit: 'K', tone: 'destructive' }],
  Scene,
  views: [cam('الجهاز كامل', [0.4, 3.9, 9.2], [0.3, 1.6, 0]), cam('داخل الأسطوانة', [0.2, 1.8, 3.9], [0, 1.2, 0]), cam('المنحنى', [2.0, 2.0, 4.2], [3.1, 1.5, 0])],
  record: ['proc', 'Vol', 'P', 'Temp', 'W', 'Q'],
  graphs: [
    { title: 'الضغط مع الحجم', x: 'Vol', y: 'P', xLabel: 'الحجم (L)', yLabel: 'الضغط (kPa)', xRange: [0, 52], theory: (x, v) => (x < 5 ? null : v.proc === 'adiabatic' ? ((v.n as number) * R * 300 * 24 ** (GAMMA - 1)) / x ** GAMMA : ((v.n as number) * R * 300) / x), show: byVolume },
    { title: 'بويل: الضغط مع مقلوب الحجم', x: 'iV', y: 'P', xLabel: '100 ÷ الحجم (L⁻¹)', yLabel: 'الضغط (kPa)', show: (v) => v.proc === 'isothermal', theory: (x, v) => ((v.n as number) * R * 300 * x) / 100 },
    { title: 'الحجم مع الحرارة', x: 'Temp', y: 'Vol', xLabel: 'الحرارة (K)', yLabel: 'الحجم (L)', show: (v) => v.proc === 'isobaric' },
    { title: 'الضغط مع الحرارة', x: 'Temp', y: 'P', xLabel: 'الحرارة (K)', yLabel: 'الضغط (kPa)', show: (v) => v.proc === 'isochoric' },
  ],
  missions: [
    task('half', 'نصف الحجم وضعف الضغط', 'بحرارة ثابتة اضغط الغاز حتى يصير ضغطه ضعف ضغطه الأول.', 'صار الحجم نصفه. هذا قانون بويل، والحرارة خرجت من الغاز بقدر الشغل المبذول عليه.', ({ s, v }) => v.proc === 'isothermal' && Math.abs(s.T - 300) < 1 && Math.abs(s.V - 12) < 0.3),
    task('diesel', 'أشعل بلا شرارة', 'اختر عملية معزولة واضغط الغاز حتى تتجاوز حرارته 600 K.', 'لم تدخل حرارة، بل تحوّل الشغل كله إلى طاقة داخلية. محرك الديزل يشعل الوقود بهذه الطريقة.', ({ s, v }) => v.proc === 'adiabatic' && s.T > 600),
    task('nowork', 'حرارة بلا شغل', 'صفّر العدّاد ثم سخّن الغاز 200 K من غير أن يبذل أي شغل.', 'عند ثبات الحجم تذهب الحرارة كلها إلى الطاقة الداخلية.', ({ s }) => Math.abs(s.W) < 1 && s.Q > 700),
    task('cycle', 'دورة محرك', 'ارجع إلى الحجم والحرارة الأوليين (24 L و300 K) بعد أن يكون الغاز قد أنجز شغلاً صافياً أكثر من 100 J.', 'المساحة داخل المسار المغلق هي الشغل الصافي. كل محرك حراري يعمل بدورة كهذه.', ({ s }) => Math.abs(s.V - 24) < 0.4 && Math.abs(s.T - 300) < 5 && s.W > 100),
  ],
  learn: [
    say('ما الضغط؟', 'ملايين التصادمات للجزيئات مع الجدران في كل لحظة. إذا صغر الحجم زاد عدد التصادمات، وإذا ارتفعت الحرارة صار كل تصادم أقوى.', 'P V = n R T'),
    say('القانون الأول', 'الطاقة لا تفنى. الحرارة الداخلة تتوزع بين زيادة الطاقة الداخلية وشغل يبذله الغاز على المكبس.', 'ΔU = Q − W'),
    say('أربع طرق', 'حرارة ثابتة: ΔU = 0. حجم ثابت: W = 0. معزول: Q = 0. ضغط ثابت: W = P ΔV.'),
    say('الشغل مساحة', 'مساحة ما تحت المنحنى في مخطط الضغط والحجم تساوي الشغل. تراها ملوّنة على الشاشة.'),
  ],
  quiz: [
    ask('امتص غاز 500 J حرارة وبذل شغلاً 200 J. كم تغيّرت طاقته الداخلية؟', '+300 J', ['+700 J', '−300 J', '+200 J'], 'ΔU = 500 − 200.'),
    ask('ضُغط غاز بسرعة في مضخة دراجة معزولة تقريباً. ماذا يحدث لحرارته؟', 'ترتفع', ['تنخفض', 'تبقى ثابتة', 'تصير صفراً'], 'الشغل المبذول عليه يتحوّل إلى طاقة داخلية.'),
    ask('تضاعفت الحرارة المطلقة لغاز في وعاء صلب مغلق. ماذا يحدث لضغطه؟', 'يتضاعف', ['ينتصف', 'لا يتغيّر', 'يصير أربعة أمثاله'], 'الحجم ثابت، فالضغط يتناسب مع الحرارة بالكلفن.'),
    ask('ما الذي يبقى ثابتاً لغاز مثالي في عملية حرارتها ثابتة؟', 'طاقته الداخلية', ['ضغطه', 'حجمه', 'الحرارة الداخلة'], 'الطاقة الداخلية للغاز المثالي تعتمد على حرارته فقط.'),
    ask('سخّنت غازاً من 27°C إلى 54°C. هل تضاعفت طاقته الداخلية؟', 'لا، زادت 9% فقط', ['نعم', 'زادت 50%', 'نقصت'], 'المقارنة بالكلفن: من 300 إلى 327.'),
  ],
  note: 'الغاز هنا مثالي أحادي الذرة مثل الهيليوم. عدد الجزيئات المرسوم رمزي، وسرعتها مبطّأة.',
});
