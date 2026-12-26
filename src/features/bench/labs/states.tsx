import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Beaker, Panel, Pool, Swarm, Tag, Thermometer, useGeo } from '../kit/props';
import { glow, membrane, metal, plastic } from '../kit/materials';
import { blobby } from '../kit/lump';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';
import { heated, STUFFS, type Stuff } from '../models/chem';

const NP = 125, L = 1.15, SG = 0.33; // box half-size and particle spacing
interface S { Q: number; t: number; p: Float32Array; v: Float32Array; f: Float32Array; curve: number[]; r: () => number; seen: Set<string> }
const st = (s: S, v: Values) => heated(T(v, 's') as Stuff, N(v, 'm') / 1000, start(v), s.Q), start = (v: Values) => STUFFS[T(v, 's') as Stuff][1] - 40;
const phase = (h: ReturnType<typeof heated>) => (h.melt <= 0 ? 'صلب' : h.melt < 1 ? 'ينصهر' : h.boil <= 0 ? 'سائل' : h.boil < 1 ? 'يغلي' : 'غاز');
/** Pull and push between neighbours (Lennard-Jones), with a soft wall and weight. */
function forces(s: S) {
  const { p, f } = s; f.fill(0); const s2 = (SG * 0.89) ** 2, cut = (SG * 2.2) ** 2;
  for (let i = 0; i < NP; i++) { for (let j = i + 1; j < NP; j++) { const dx = p[i * 3] - p[j * 3], dy = p[i * 3 + 1] - p[j * 3 + 1], dz = p[i * 3 + 2] - p[j * 3 + 2], r2 = Math.max(0.05, dx * dx + dy * dy + dz * dz); if (r2 > cut) continue; const q = (s2 / r2) ** 3, k = Math.min(300, (24 * (2 * q * q - q)) / r2); f[i * 3] += dx * k; f[i * 3 + 1] += dy * k; f[i * 3 + 2] += dz * k; f[j * 3] -= dx * k; f[j * 3 + 1] -= dy * k; f[j * 3 + 2] -= dz * k; } f[i * 3 + 1] -= 0.35; for (let a = 0; a < 3; a++) { const x = p[i * 3 + a]; if (Math.abs(x) > L - 0.12) f[i * 3 + a] -= Math.sign(x) * (Math.abs(x) - L + 0.12) * 260; } }
}

function Scene({ sim }: { sim: Sim<S> }) {
  const k = T(sim.v, 's') as Stuff, q = STUFFS[k], col = useMemo(() => new THREE.Color(), []), ice = useGeo(() => blobby(8, 0.26, 0.5), []), h = st(sim.s, sim.v), steam = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, depthWrite: false }), []), seeds = useMemo(() => { const r = dice(4); return Array.from({ length: 60 }, () => [r(), r() * 6.283, r()]); }, []);
  const level = () => { const u = st(sim.s, sim.v); return 0.95 * (N(sim.v, 'm') / 500) ** 0.7 * (1 - u.boil) * (0.12 + 0.88 * u.melt); };
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const kk = T(sim.v, 's') as Stuff, u = STUFFS[kk], m = N(sim.v, 'm') / 1000, T0 = start(sim.v), end = m * (u[3] * 40 + u[6] + u[4] * (u[2] - u[1]) + u[7] + u[5] * 60), lo = T0 - 15, hi = u[2] + 75, X = (Q: number) => W * (0.12 + (0.85 * Q) / end), Y = (t: number) => H * (0.86 - (0.8 * (t - lo)) / (hi - lo)); g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d5cfbf'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); for (const t of [u[1], u[2]]) { g.moveTo(X(0), Y(t)); g.lineTo(X(end), Y(t)); } g.stroke(); g.setLineDash([]); g.strokeStyle = '#cbb88c'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 160; i++) { const Q = (i / 160) * end, y = Y(heated(kk, m, T0, Q).T); if (i) g.lineTo(X(Q), y); else g.moveTo(X(Q), y); } g.stroke(); g.strokeStyle = '#c8322b'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 160; i++) { const Q = Math.min(sim.s.Q, end) * (i / 160), y = Y(heated(kk, m, T0, Q).T); if (i) g.lineTo(X(Q), y); else g.moveTo(X(Q), y); } g.stroke(); g.fillStyle = '#16252c'; g.font = `700 ${H * 0.055}px monospace`; for (const t of [u[1], u[2]]) g.fillText(`${t}°`, 4, Y(t) + 6); g.textAlign = 'center'; g.fillText('Q (kJ)', W * 0.55, H * 0.96); g.textAlign = 'left'; }, [sim]);
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[-2.5, 0, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow material={plastic('#e9e6dc', 0.45)}><boxGeometry args={[1.9, 0.4, 1.7]} /></mesh><mesh position={[0, 0.43, 0]} material={glow(N(sim.v, 'P') > 0 ? '#ff5a24' : '#59656b', Math.max(0.2, Math.abs(N(sim.v, 'P')) / 260))}><cylinderGeometry args={[0.72, 0.72, 0.05, 48]} /></mesh>
        <Beaker position={[0, 0.47, 0]} r={0.75} h={1.6} level={0} /><Pool position={[0, 0.47, 0]} r={0.71} h={level} tint={(c) => c.set(q[8])} />
        {h.melt < 1 && [[-0.25, 0.3, 0.1], [0.24, 0.28, -0.14], [0.02, 0.33, 0.33], [-0.05, 0.68, -0.08]].map((p, i) => <mesh key={i} geometry={ice} position={[p[0], 0.47 + p[1] * (1 - h.melt * 0.35) + level() * 0.3, p[2]]} rotation={[i, i * 2, 0]} scale={Math.cbrt(1 - h.melt) * (N(sim.v, 'm') / 500) ** 0.35} castShadow><meshPhysicalMaterial color={k === 'water' ? '#e2f3fb' : q[8]} roughness={0.15} transparent opacity={k === 'water' ? 0.72 : 1} metalness={k === 'lead' ? 0.8 : 0} /></mesh>)}
        <Swarm count={60} r={0.3} detail={10} material={steam} place={(i, o) => { const u = st(sim.s, sim.v), p = seeds[i], a = (p[0] + sim.wall * 0.16) % 1; if (u.boil <= 0 || (u.boil >= 1 && a > 0.99)) { o.scale.setScalar(0); return; } o.position.set(Math.cos(p[1]) * (0.3 + a * 0.5), 1.7 + a * 1.9, Math.sin(p[1]) * (0.3 + a * 0.5)); o.scale.setScalar(0.5 + a * 1.4); }} />
        <Swarm count={40} r={0.05} detail={8} material={plastic('#ffffff', 0.1)} place={(i, o) => { const u = st(sim.s, sim.v), p = seeds[i], a = (p[0] + sim.wall * (0.5 + p[2] * 0.5)) % 1; if (u.boil <= 0 || u.boil >= 1) { o.scale.setScalar(0); return; } o.position.set(Math.cos(p[1]) * p[2] * 0.6, 0.52 + a * level(), Math.sin(p[1]) * p[2] * 0.6); o.scale.setScalar(0.4 + a); }} />
        <Tag at={[0, 2.35, 0.3]} tone="gold">{`${q[0]}: ${phase(h)}`}</Tag><group position={[0.35, 0.55, 0.2]} rotation={[0, 0, -0.12]}><Thermometer h={2.0} level={() => (st(sim.s, sim.v).T - start(sim.v)) / (STUFFS[T(sim.v, 's') as Stuff][2] + 60 - start(sim.v))} /></group>
      </group>
      <group position={[0.35, 1.55, 0.1]}>
        <mesh material={membrane('#a9d6e8', 0.08, 0.55)} renderOrder={6}><boxGeometry args={[L * 2 + 0.2, L * 2 + 0.2, L * 2 + 0.2]} /></mesh><mesh position={[0, -L - 0.2, 0]} castShadow receiveShadow material={metal('#39464d', 0.45)}><boxGeometry args={[2.7, 0.18, 2.7]} /></mesh>
        <Swarm count={NP} r={SG * 0.47} detail={18} material={plastic('#ffffff', 0.3)} place={(i, o, c) => { const p = sim.s.p, w = Math.hypot(sim.s.v[i * 3], sim.s.v[i * 3 + 1], sim.s.v[i * 3 + 2]); o.position.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); c.set('#2f7fc8').lerp(col.set('#ff6a3a'), Math.min(1, w / 2.6)); }} />
        <Tag at={[0, L + 0.38, 0]}>جزيئاته مكبّرة</Tag>
      </group>
      <Panel position={[3.6, 1.85, -0.5]} rotation={[0, -0.32, 0]} w={3.1} h={2.4} px={700} every={0.15} draw={plot} /><Tag at={[3.6, 3.35, -0.5]}>منحنى التسخين</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'states-of-matter', subject: 'chemistry', stage: 'bench', reach: 5.2, wide: true, timed: true, speeds: [1, 3, 10],
  title: 'حالات المادة', aim: 'سخّن مادة من صلب إلى غاز، وشاهد جزيئاتها تتحرر، ولماذا تتوقف الحرارة عن الارتفاع أحياناً.',
  params: [pick('s', 'المادة', (Object.keys(STUFFS) as Stuff[]).map((k) => [k, STUFFS[k][0], STUFFS[k][8]]), 'water', { restarts: true }), rng('m', 'الكتلة', 50, 500, 10, 200, 'g', { restarts: true }), rng('P', 'قدرة السخّان', -500, 1000, 50, 600, 'W', { hint: 'القيمة السالبة تعني تبريداً.' })],
  readings: [rd('T', 'الحرارة', '°C', 1), rd('phase', 'الحالة'), rd('Q', 'الطاقة المضافة', 'kJ', 1), rd('melt', 'المنصهر', '%', 0), rd('boil', 'المتبخر', '%', 0), rd('t', 'الزمن', 's', 0)],
  init: () => { const r = dice(33), p = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { p[i * 3] = ((i % 5) - 2) * SG; p[i * 3 + 1] = -L + 0.22 + (Math.floor(i / 5) % 5) * SG; p[i * 3 + 2] = (Math.floor(i / 25) - 2) * SG; } const s: S = { Q: 0, t: 0, p, v: new Float32Array(NP * 3).map(() => (r() - 0.5) * 0.4), f: new Float32Array(NP * 3), curve: [], r, seen: new Set() }; forces(s); return s; },
  step: (s, v, dt) => {
    s.t += dt; s.Q = Math.max(0, s.Q + (N(v, 'P') / 1000) * dt); const h = st(s, v), u = STUFFS[T(v, 's') as Stuff], cold = Math.max(0, Math.min(1, (h.T - start(v)) / 40)), warm = Math.max(0, Math.min(1, (h.T - u[1]) / (u[2] - u[1]))), Ts = h.boil > 0 ? 0.75 + h.boil * 2.2 : h.melt >= 1 ? 0.52 + warm * 0.22 : h.melt > 0 ? 0.26 + h.melt * 0.26 : 0.06 + cold * 0.2;
    const d = 0.006; for (let k = 0; k < 5; k++) { let e = 0; for (let i = 0; i < NP * 3; i++) { s.v[i] += s.f[i] * d * 0.5; s.p[i] += s.v[i] * d; } forces(s); for (let i = 0; i < NP * 3; i++) { s.v[i] += s.f[i] * d * 0.5; e += s.v[i] ** 2; } const now = e / (3 * NP), g = Math.sqrt(1 + 0.12 * (Ts / Math.max(1e-4, now) - 1)); for (let i = 0; i < NP * 3; i++) s.v[i] = Math.max(-7, Math.min(7, s.v[i] * Math.min(1.25, g))); }
    s.seen.add(phase(h));
  },
  read: (s, v) => { const h = st(s, v); return { T: h.T, phase: phase(h), Q: s.Q, melt: h.melt * 100, boil: h.boil * 100, t: s.t, name: STUFFS[T(v, 's') as Stuff][0] }; },
  trace: [{ id: 'T', label: 'الحرارة', unit: '°C', tone: 'destructive' }],
  Scene,
  views: [cam('المشهد كامل', [0.4, 3.2, 9.6], [0.4, 1.5, 0]), cam('الجزيئات', [0.7, 2.1, 4.8], [0.35, 1.5, 0.1]), cam('الكأس', [-2.2, 2.2, 4.4], [-2.5, 1.2, 0])],
  record: ['name', 'Q', 'T', 'phase'],
  graphs: [{ title: 'منحنى التسخين', x: 'Q', y: 'T', xLabel: 'الطاقة (kJ)', yLabel: '°C', theory: (x, v) => heated(T(v, 's') as Stuff, N(v, 'm') / 1000, start(v), x).T }],
  missions: [
    task('flat', 'حرارة لا ترتفع', 'اذهب إلى الانصهار وسجّل قراءتين بطاقتين مختلفتين والحرارة نفسها.', 'الطاقة تُصرف على فك الجزيئات لا على تسريعها. اسمها الحرارة الكامنة.', ({ rows }) => rows.some((a) => a.phase === 'ينصهر' && rows.some((b) => b.phase === 'ينصهر' && b !== a && Math.abs(Number(a.Q) - Number(b.Q)) > 2))),
    task('gas', 'إلى غاز كامل', 'بخّر العيّنة كلها.', 'تبخير الماء يحتاج إلى طاقة تقارب سبعة أضعاف طاقة صهر الجليد. لهذا يبرّدك العرق.', ({ s }) => s.seen.has('غاز')),
    task('back', 'عد إلى الوراء', 'بعد أن يصير سائلاً، اعكس القدرة وجمّده من جديد.', 'التغيّر الفيزيائي قابل للعكس: الجزيئات هي نفسها لم تتغيّر.', ({ s, v }) => N(v, 'P') < 0 && s.seen.has('سائل') && st(s, v).melt < 0.05),
  ],
  learn: [
    say('ثلاث حالات', 'في الصلب تهتز الجزيئات في أماكنها، وفي السائل تنزلق بعضها فوق بعض، وفي الغاز تتحرر وتملأ المكان.'),
    say('التسخين', 'الطاقة ترفع الحرارة بحسب الحرارة النوعية للمادة.', 'Q = m c ΔT'),
    say('تغيّر الحالة', 'تثبت الحرارة حتى يكتمل التحول.', 'Q = m L'),
    say('الماء استثناء', 'الجليد أخف من الماء السائل فيطفو، ولولا ذلك لتجمدت البحيرات من القاع. وحرارته النوعية العالية تلطّف مناخ السواحل.'),
  ],
  quiz: [
    ask('لماذا تثبت الحرارة أثناء الغليان؟', 'الطاقة تفصل الجزيئات بعضها عن بعض', ['السخان يتوقف', 'الماء يبرد', 'الترمومتر يتعطل'], 'طاقة الوضع تزيد، لا الحركية.'),
    ask('كم طاقة لصهر 0.5 kg جليداً عند 0 °C؟', '167 kJ', ['334 kJ', '1129 kJ', '2.1 kJ'], '0.5 × 334.'),
    ask('أي الحالات أقل كثافة عادة؟', 'الغاز', ['الصلب', 'السائل', 'متساوية'], 'المسافات بين جزيئاته كبيرة.'),
    ask('ما التحول من صلب إلى غاز مباشرة؟', 'التسامي', ['التكاثف', 'الانصهار', 'التجمد'], 'كالثلج الجاف.'),
    ask('لماذا يحرق بخار 100 °C أشد من ماء 100 °C؟', 'يطلق حرارته الكامنة حين يتكاثف', ['لأنه أسخن', 'لأنه أثقل', 'لأنه أسرع فقط'], '2257 kJ لكل كيلوغرام.'),
  ],
  note: 'صندوق الجزيئات محاكاة حقيقية لقوى التجاذب والتنافر بين 125 جسيماً، والعدد الصغير يجعل الحدود بين الحالات أقل حدة.',
});
