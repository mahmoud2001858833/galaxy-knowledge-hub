import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Meter, Panel, Pool, Swarm, Tag } from '../kit/props';
import { glass, membrane, metal, plastic } from '../kit/materials';
import { ask, cam, dice, N, rd, rng, say, task } from '../kit/short';
import { Kp, no2 } from '../models/chem';

interface S { x: number; N: number; T: number; V: number; t: number; m: { x: number; y: number; z: number; a: number; b: number; c: number; f: number }[]; r: () => number; hist: number[]; add: number }
const MM = 70, Rr = 0.62, len = (V: number) => 0.55 + V * 1.35; // piston travel for a volume in litres
const parts = (s: S) => ({ a: s.x, d: (s.N - s.x) / 2 }), P = (s: S) => ((parts(s).a + parts(s).d) * 0.083145 * s.T) / s.V, Q = (s: S) => { const q = parts(s), RT = (0.083145 * s.T) / s.V; return (q.a * RT) ** 2 / Math.max(1e-9, q.d * RT); };

function Scene({ sim }: { sim: Sim<S> }) {
  const brown = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#a8420f', transparent: true, opacity: 0.3, roughness: 0.4, depthWrite: false }), []), h = len(sim.s.V), T = N(sim.v, 'T');
  brown.opacity = Math.min(0.88, (sim.s.x / sim.s.V) * 30);
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const X = (i: number) => W * (0.05 + (0.92 * i) / 240), top = 0.12, Y = (q: number) => H * (0.88 - (0.8 * q) / top), p = sim.s.hist; g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d5cfbf'; g.beginPath(); for (let q = 0; q <= 0.12; q += 0.03) { g.moveTo(X(0), Y(q)); g.lineTo(X(240), Y(q)); } g.stroke(); for (const [o, c] of [[0, '#a8420f'], [1, '#3a7cc0']] as const) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < p.length / 2; i++) { const y = Y(p[i * 2 + o]); if (i) g.lineTo(X(i), y); else g.moveTo(X(i), y); } g.stroke(); } g.font = `700 ${H * 0.075}px monospace`; g.fillStyle = '#a8420f'; g.fillText('NO₂', W * 0.07, H * 0.12); g.fillStyle = '#3a7cc0'; g.fillText('N₂O₄', W * 0.24, H * 0.12); }, [sim]);
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[-1.7, 0, 0]}>
        <mesh position={[0, 0.42, 0]} material={membrane('#cfe6f2', 0.12, 0.4)} renderOrder={5}><cylinderGeometry args={[1.25, 1.25, 0.84, 56, 1, true]} /></mesh><Pool position={[0, 0, 0]} r={1.2} h={() => 0.66} tint={(c) => c.set(T < 285 ? '#a9d8f2' : T > 330 ? '#f2b48a' : '#bfe0ee')} opacity={0.4} /><Tag at={[1.35, 0.6, 0.6]}>{T < 285 ? 'حمّام ثلجي' : T > 330 ? 'حمّام ساخن' : 'حمّام مائي'}</Tag>
        <group position={[0, 0.2, 0]}>
          <mesh position={[0, 1.75, 0]} material={glass()} renderOrder={6}><cylinderGeometry args={[Rr + 0.04, Rr + 0.04, 3.5, 56, 1, true]} /></mesh><mesh position={[0, 0.02, 0]} material={metal('#8f999d', 0.35)}><cylinderGeometry args={[Rr + 0.06, Rr + 0.06, 0.06, 48]} /></mesh>
          <mesh position={[0, 0.05 + h / 2, 0]} scale={[1, h, 1]} material={brown} renderOrder={3}><cylinderGeometry args={[Rr, Rr, 1, 56]} /></mesh><mesh position={[0, h + 0.13, 0]} castShadow material={plastic('#24323a', 0.4)}><cylinderGeometry args={[Rr, Rr, 0.16, 48]} /></mesh><mesh position={[0, h + 1.1, 0]} castShadow material={metal('#c9ced1', 0.25)}><cylinderGeometry args={[0.07, 0.07, 1.9, 20]} /></mesh><mesh position={[0, h + 2.05, 0]} castShadow material={plastic('#c8742f', 0.4)}><cylinderGeometry args={[0.42, 0.42, 0.1, 40]} /></mesh>
          {[0, 1].map((e) => <Swarm key={e} count={MM} r={0.075} detail={14} material={plastic('#ffffff', 0.3)} place={(i, o, c) => { const q = sim.s.m[i], nd = Math.round((parts(sim.s).d / 0.12) * MM), pair = i < nd, on = pair || i < nd + Math.round((parts(sim.s).a / 0.12) * MM * 0.5) * (e ? 0 : 1) || (!pair && e === 1 && i >= MM - Math.round((parts(sim.s).a / 0.12) * MM * 0.5)); if (!on) { o.scale.setScalar(0); return; } const y = 0.12 + q.y * (h - 0.2); o.position.set(q.x * Rr * 0.85 + (pair ? (e ? 0.07 : -0.07) * Math.cos(sim.wall * 2 + i) : 0), y + (pair ? (e ? 0.07 : -0.07) * Math.sin(sim.wall * 2 + i) : 0), q.z * Rr * 0.85); c.set(pair ? '#7fb8e8' : '#e0662a'); }} />)}
        </group><Tag at={[0, 4.4, 0]} tone="gold">N₂O₄ عديم اللون ⇌ 2NO₂ بنّي</Tag>
      </group>
      <Panel position={[2.1, 2.0, -0.6]} rotation={[0, -0.24, 0]} w={3.8} h={2.3} px={800} every={0.12} draw={plot} /><Tag at={[2.1, 3.45, -0.6]}>المولات مع الزمن</Tag>
      <Meter position={[0.8, 0, 1.6]} w={1.4} color="#c8742f" lines={() => [Q(sim.s).toFixed(3), 'Q  الآن']} /><Meter position={[2.5, 0, 1.6]} w={1.4} color="#2f7f78" lines={() => [Kp(sim.s.T).toFixed(3), 'K  الثابت']} />
    </group>
  );
}
export default defineLab<S>({
  id: 'chemical-equilibrium', subject: 'chemistry', stage: 'bench', reach: 5, wide: true, timed: true, autoplay: true, speeds: [0.5, 1, 4],
  title: 'الاتزان الكيميائي', aim: 'اضغط الغاز أو سخّنه أو أضف إليه، وراقب لونه وهو يعود إلى الاتزان.',
  params: [rng('T', 'الحرارة', 263, 373, 1, 298, 'K'), rng('V', 'حجم الأسطوانة', 0.4, 2, 0.05, 1.2, 'L')],
  readings: [rd('NO2', 'NO₂', 'mmol', 1), rd('N2O4', 'N₂O₄', 'mmol', 1), rd('P', 'الضغط الكلي', 'bar'), rd('Q', 'خارج القسمة Q', '', 3), rd('K', 'ثابت الاتزان K', '', 3), rd('way', 'الاتجاه')],
  init: (v) => { const r = dice(19), T = N(v, 'T'), V = N(v, 'V'), n = 0.09; return { x: no2(n, V, T).NO2, N: n, T, V, t: 0, r, hist: [], add: 0, m: Array.from({ length: MM }, () => ({ x: (r() * 2 - 1) * 0.7, y: r(), z: (r() * 2 - 1) * 0.7, a: r() - 0.5, b: r() - 0.5, c: r() - 0.5, f: 0 })) }; },
  step: (s, v, dt) => {
    s.t += dt; s.T += (N(v, 'T') - s.T) * Math.min(1, dt * 0.8); s.V += (N(v, 'V') - s.V) * Math.min(1, dt * 5); const eq = no2(s.N, s.V, s.T).NO2; s.x += (eq - s.x) * (1 - Math.exp(-dt * 0.55)); s.x = Math.max(0, Math.min(s.N, s.x));
    const w = 1.6 * Math.sqrt(s.T / 298); for (const m of s.m) { m.x += m.a * w * dt; m.y += (m.b * w * dt) / len(s.V); m.z += m.c * w * dt; if (Math.hypot(m.x, m.z) > 0.95) { const k = 0.95 / Math.hypot(m.x, m.z); m.x *= k; m.z *= k; m.a = -Math.sign(m.x) * (0.2 + s.r() * 0.5); m.c = -Math.sign(m.z) * (0.2 + s.r() * 0.5); } if (m.y < 0 || m.y > 1) { m.b = (m.y < 0 ? 1 : -1) * (0.2 + s.r() * 0.6); m.y = Math.max(0, Math.min(1, m.y)); } }
    s.add += dt; if (s.add > 0.1) { s.add = 0; const q = parts(s); s.hist.push(q.a, q.d); if (s.hist.length > 480) s.hist.splice(0, 2); }
  },
  read: (s) => { const q = parts(s), k = Kp(s.T), z = Q(s); return { NO2: q.a * 1000, N2O4: q.d * 1000, P: P(s), Q: z, K: k, way: z < k * 0.97 ? 'نحو NO₂' : z > k * 1.03 ? 'نحو N₂O₄' : 'اتزان', T: s.T, V: s.V, inv: 1000 / s.T, lnK: Math.log(k) }; },
  action: { label: () => 'أضف NO₂', run: (s) => { if (s.N < 0.15) { s.N += 0.02; s.x += 0.02; } } },
  Scene,
  views: [cam('المشهد كامل', [0, 3.2, 9.6], [0, 2.0, 0]), cam('الأسطوانة', [-1.4, 1.8, 4.6], [-1.7, 1.4, 0]), cam('المنحنى', [1.7, 2.2, 4.6], [2.1, 1.9, -0.6])],
  record: ['T', 'V', 'NO2', 'N2O4', 'Q', 'K'],
  graphs: [{ title: 'ثابت الاتزان مع الحرارة', x: 'inv', y: 'lnK', xLabel: '1000/T (K⁻¹)', yLabel: 'ln K', xRange: [2.65, 3.85], theory: (x) => Math.log(Kp(1000 / x)) }],
  missions: [
    task('cold', 'أخفِ اللون', 'اجعل NO₂ أقل من 6 mmol.', 'التفاعل الماص للحرارة يتراجع بالبرودة، فيبهت اللون البني.', ({ s }) => s.x < 0.006),
    task('press', 'لو شاتيلييه', 'من حجم فوق 1.5 اضغط بسرعة إلى أقل من 0.6 وراقب: يغمق ثم يبهت قليلاً.', 'التركيز زاد أولاً فغمق، ثم مال الاتزان إلى الجانب الأقل جزيئات فخف اللون.', ({ s, v }) => N(v, 'V') < 0.6 && s.hist.length > 60 && Math.abs(Q(s) / Kp(s.T) - 1) < 0.08),
    task('hot', 'أغمق ما يكون', 'اجعل أكثر من 85% من النيتروجين على شكل NO₂.', 'حرارة عالية وحجم كبير: كلاهما يدفع نحو NO₂.', ({ s }) => s.x / s.N > 0.85),
    task('add', 'أضف وراقب', 'أضف NO₂ وانتظر حتى يعود الاتزان.', 'تحوّل جزء من المضاف إلى N₂O₄، لكن K بقي كما هو لأن الحرارة لم تتغيّر.', ({ s }) => s.N > 0.095 && Math.abs(Q(s) / Kp(s.T) - 1) < 0.03),
  ],
  learn: [
    say('اتزان متحرك', 'لا يتوقف التفاعل عند الاتزان، بل يسير في الاتجاهين بالسرعة نفسها.'),
    say('ثابت الاتزان', 'نسبة محددة عند كل حرارة، مهما كانت الكميات التي بدأت بها.', 'K = P(NO₂)² / P(N₂O₄)'),
    say('Q مقابل K', 'إذا كانت Q أصغر من K يتجه التفاعل نحو النواتج، وإذا كانت أكبر يرجع.'),
    say('مبدأ لو شاتيلييه', 'إذا أثّرت في نظام متزن مال إلى الجهة التي تخفف أثرك.'),
    say('في الصناعة', 'ضغط عالٍ وحرارة معتدلة وعامل مساعد لإنتاج الأمونيا، وهي أساس الأسمدة.', 'N₂ + 3H₂ ⇌ 2NH₃'),
  ],
  quiz: [
    ask('ماذا يفعل العامل المساعد بالاتزان؟', 'يوصله أسرع ولا يغيّر موضعه', ['يزيد النواتج', 'يغيّر K', 'يوقف التفاعل العكسي'], 'يسرّع الاتجاهين بالقدر نفسه.'),
    ask('ما الشيء الوحيد الذي يغيّر K؟', 'الحرارة', ['الضغط', 'الحجم', 'إضافة مادة'], 'الباقي يغيّر Q فقط.'),
    ask('ضغطت خليط N₂O₄ ⇌ 2NO₂. إلى أين يميل؟', 'نحو N₂O₄', ['نحو NO₂', 'لا يتغيّر', 'يتوقف'], 'الجهة الأقل عدد جزيئات.'),
    ask('التفاعل ماص للحرارة وسخّنته. ماذا يحدث؟', 'تزداد النواتج', ['تقل النواتج', 'لا شيء', 'تختفي المتفاعلات كلها'], 'K يكبر.'),
    ask('Q = 0.05 وK = 0.15. إلى أين يسير التفاعل؟', 'نحو النواتج', ['نحو المتفاعلات', 'هو متزن', 'لا يمكن المعرفة'], 'Q < K.'),
  ],
  note: 'سرعة العودة إلى الاتزان مبطّأة كثيراً لتُرى. الغاز الحقيقي سام ولا يُحضّر خارج مختبر مجهّز.',
});
