import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Meter, Panel, Swarm, Tag } from '../kit/props';
import { glow, metal, plastic } from '../kit/materials';
import { ask, cam, N, pick, rd, rng, say, T, task } from '../kit/short';
import { STUFF, stress } from '../models/modern';

const L0 = 1.5, R0 = 0.17, NS = 60; // drawn gauge length and radius
interface S { e: number; pull: boolean; broken: number; top: number; path: number[]; work: number; set: number; back: boolean }
const mat = (v: Values) => STUFF[T(v, 'mat')];
/** Stress now: while unloading it falls along the elastic slope and leaves a permanent set. */
const now = (s: S, v: Values) => (s.broken >= 0 ? 0 : s.back ? Math.max(0, (s.e - s.set) * mat(v).E * 1000) : stress(mat(v), s.e));
const neck = (u: number, s: S, v: Values) => { const m = mat(v), e = s.broken >= 0 ? s.broken : s.e, thin = 1 / Math.sqrt(1 + Math.min(e, m.at)), k = m.end > 0.02 ? Math.max(0, Math.min(1, (e - m.at) / (m.end - m.at || 1))) : 0; return R0 * thin * (1 - 0.55 * k * Math.exp(-(((u - 0.5) / 0.11) ** 2))); };

function Scene({ sim }: { sim: Sim<S> }) {
  const bar = useRef<THREE.Mesh>(null), head = useRef<THREE.Group>(null), D = 28, m = mat(sim.v);
  const g = useMemo(() => { const q = new THREE.BufferGeometry(), ix: number[] = []; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * D * 3), 3)); for (let i = 0; i < NS - 1; i++) { for (let k = 0; k < D; k++) { const a = i * D + k, b = i * D + ((k + 1) % D); ix.push(a, a + D, b, b, a + D, b + D); } } q.setIndex(ix); return q; }, []);
  const skin = useMemo(() => new THREE.MeshPhysicalMaterial({ color: m.color, roughness: m.rough, metalness: ['glass', 'nylon'].includes(T(sim.v, 'mat')) ? 0 : 0.8, transparent: m === STUFF.glass, opacity: m === STUFF.glass ? 0.55 : 1, side: THREE.DoubleSide }), [m]); // eslint-disable-line react-hooks/exhaustive-deps
  const Yb = 1.35, len = () => L0 * (1 + Math.min(sim.s.broken >= 0 ? sim.s.broken : sim.s.e, 1)), gap = () => (sim.s.broken >= 0 ? Math.min(0.35, (sim.s.e - sim.s.broken) * 2 + 0.05) : 0);
  useFrame(() => {
    const p = g.attributes.position.array as Float32Array, L = len(), k = gap(), idx = g.index!.array as Uint16Array;
    for (let i = 0; i < NS; i++) { const u = i / (NS - 1), r = neck(u, sim.s, sim.v), up = i >= NS / 2; for (let j = 0; j < D; j++) { const a = (j / D) * Math.PI * 2, o = (i * D + j) * 3; p[o] = Math.cos(a) * r; p[o + 1] = u * L + (up ? k : 0) + (k ? Math.sin(a * 3 + 1) * 0.02 * (Math.abs(u - 0.5) < 0.02 ? 1 : 0) : 0); p[o + 2] = Math.sin(a) * r; } }
    g.setDrawRange(0, idx.length); if (k) { const mid = (NS / 2 - 1) * D * 6; for (let i = mid; i < mid + D * 6; i++) idx[i] = 0; g.index!.needsUpdate = true; } else if (idx[(NS / 2 - 1) * D * 6] === 0) { let q = 0; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < D; j++) { const a = i * D + j, b = i * D + ((j + 1) % D); idx.set([a, a + D, b, b, a + D, b + D], q); q += 6; } g.index!.needsUpdate = true; }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); if (head.current) head.current.position.y = Yb + L + k;
  });
  const plot = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => {
    const s = sim.s, q = mat(sim.v), X = (e: number) => W * (0.13 + 0.82 * (e / (q.end * 1.12))), Y = (t: number) => H * (0.86 - (0.76 * t) / (q.top * 1.15));
    c.fillStyle = '#f6f3e9'; c.fillRect(0, 0, W, H); c.strokeStyle = '#d5cfbf'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i <= 5; i++) { c.moveTo(X((q.end * i) / 5), Y(0)); c.lineTo(X((q.end * i) / 5), Y(q.top * 1.12)); c.moveTo(X(0), Y((q.top * i) / 5)); c.lineTo(X(q.end * 1.1), Y((q.top * i) / 5)); } c.stroke();
    c.strokeStyle = '#b9b2a0'; c.setLineDash([7, 7]); c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 200; i++) { const e = (q.end * i) / 200.5; if (i) c.lineTo(X(e), Y(stress(q, e))); else c.moveTo(X(e), Y(0)); } c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#16252c'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(0), Y(q.top * 1.13)); c.lineTo(X(0), Y(0)); c.lineTo(X(q.end * 1.1), Y(0)); c.stroke();
    c.strokeStyle = '#c8742f'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < s.path.length; i += 2) { if (i) c.lineTo(X(s.path[i]), Y(s.path[i + 1])); else c.moveTo(X(s.path[i]), Y(s.path[i + 1])); } c.stroke();
    c.fillStyle = '#c8322b'; c.beginPath(); c.arc(X(Math.min(s.e, q.end)), Y(now(s, sim.v)), 9, 0, 7); c.fill(); c.fillStyle = '#16252c'; c.font = `700 ${H * 0.06}px monospace`; c.textAlign = 'center'; c.fillText(`${(q.end * 100).toPrecision(2)}%`, X(q.end), H * 0.95); c.fillText(`${q.top}`, W * 0.065, Y(q.top) + 6); c.fillText('MPa', W * 0.07, H * 0.07);
  }, [sim]);
  const frame = metal('#4c5a62', 0.45), chrome = metal('#d5dadc', 0.15);
  return (
    <group>
      <Bench w={10.5} d={5} />
      <group position={[-1.6, 0, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow material={plastic('#27434c', 0.45)}><boxGeometry args={[2.7, 0.6, 1.5]} /></mesh>
        {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 2.6, 0]} castShadow material={chrome}><cylinderGeometry args={[0.1, 0.1, 4.2, 28]} /></mesh>)}
        <mesh position={[0, 4.75, 0]} castShadow material={plastic('#27434c', 0.45)}><boxGeometry args={[2.7, 0.4, 1.1]} /></mesh>
        <mesh position={[0, 0.95, 0]} castShadow material={frame}><cylinderGeometry args={[0.3, 0.42, 0.72, 6]} /></mesh>
        <mesh ref={bar} geometry={g} position={[0, Yb, 0]} material={skin} castShadow frustumCulled={false} />
        <group ref={head}><mesh position={[0, 0.36, 0]} castShadow material={frame}><cylinderGeometry args={[0.42, 0.3, 0.72, 6]} /></mesh><mesh position={[0, 0.85, 0]} castShadow material={plastic('#c8742f', 0.4)}><boxGeometry args={[2.6, 0.32, 0.85]} /></mesh></group>
        <mesh position={[0, 0.3, 0.77]} material={glow('#5fe0a0', 0.9)}><boxGeometry args={[0.7, 0.06, 0.02]} /></mesh>
      </group>
      <Atoms sim={sim} />
      <Panel position={[2.0, 2.0, -0.4]} rotation={[0, -0.22, 0]} w={3.2} h={2.4} px={680} draw={plot} /><Tag at={[2.0, 3.5, -0.4]}>الإجهاد مع الانفعال</Tag>
      <Meter position={[0.75, 0, 1.7]} lines={() => [now(sim.s, sim.v).toFixed(0), 'MPa  الإجهاد']} />
    </group>
  );
}
/** A few rows of atoms: they stretch while elastic and slip along a plane once the metal flows. */
function Atoms({ sim }: { sim: Sim<S> }) {
  return <group position={[3.2, 0.25, 1.55]} rotation={[0, -0.3, 0]}><Swarm count={48} r={0.1} detail={16} material={metal('#ffffff', 0.35)} place={(i, o, c) => { const x = i % 8, y = Math.floor(i / 8), m = mat(sim.v), s = sim.s, el = Math.min(1, now(s, sim.v) / m.yield), ys = m.yield / (m.E * 1000), slip = m.end > 0.02 ? Math.floor(Math.max(0, s.e - ys) * 14) : 0, cut = x + y * 0.5 > 5; o.position.set((x - 3.5) * 0.19 * (1 + el * 0.13) + (cut ? slip * 0.1 + (s.broken >= 0 ? 0.3 : 0) : 0), 0.1 + y * 0.185 + (cut ? -Math.min(3, slip) * 0.045 : 0), 0); c.set(cut ? m.color : '#8a9aa2'); }} /><Tag at={[0, 1.4, 0]}>ترتيب الذرات (تمثيل)</Tag></group>;
}
export default defineLab<S>({
  id: 'materials-science', subject: 'engineering', stage: 'bench', reach: 4.8, wide: true, timed: true, speeds: [0.25, 0.5, 1, 3],
  title: 'علم المواد: اختبار الشد', aim: 'شدّ قضباناً من مواد مختلفة حتى تنكسر، واقرأ من المنحنى أيها أقوى وأيها أمرن.',
  params: [pick('mat', 'مادة القضيب', Object.entries(STUFF).map(([k, m]) => [k, m.name, m.color]), 'steel', { restarts: true }), rng('d', 'قطر القضيب', 4, 20, 1, 10, 'mm')],
  readings: [rd('sig', 'الإجهاد', 'MPa', 0), rd('eps', 'الانفعال', '%', 3), rd('F', 'قوة الشد', 'kN', 1), rd('W', 'الطاقة الممتصة', 'MJ/m³'), rd('state', 'الحالة')],
  init: () => ({ e: 0, pull: false, broken: -1, top: 0, path: [], work: 0, set: 0, back: false }),
  step: (s, v, dt) => {
    const m = mat(v); if (s.broken >= 0) { s.e += dt * 0.05; return; }
    if (s.pull) { if (s.back) { const y = s.set + stress(m, s.top) / (m.E * 1000); s.e = Math.min(y, s.e + dt * 0.4 * (y - s.set)); if (s.e >= y - 1e-9) { s.back = false; s.e = s.top; } } else { const y = m.yield / (m.E * 1000), u = s.e < y * 1.02 ? y / 2.5 : (m.end - y) / 9, t0 = stress(m, s.e); s.e += u * dt; s.top = s.e; if (s.e >= m.end) { s.broken = m.end; s.pull = false; s.path.push(m.end, 0); return; } s.work += ((t0 + stress(m, s.e)) / 2) * u * dt; } }
    else if (s.e > s.set + 1e-9) { if (!s.back) { s.back = true; s.top = s.e; s.set = Math.max(0, s.e - stress(m, s.e) / (m.E * 1000)); } s.e = Math.max(s.set, s.e - dt * 0.6 * (stress(m, s.top) / (m.E * 1000))); }
    const n = s.path.length, t = now(s, v); if (!n || Math.hypot((s.path[n - 2] - s.e) / m.end, (s.path[n - 1] - t) / m.top) > 0.008) { s.path.push(s.e, t); if (s.path.length > 1600) s.path.splice(0, 2); }
  },
  read: (s, v) => { const m = mat(v), t = now(s, v), y = m.yield / (m.E * 1000); return { sig: t, eps: 100 * Math.min(s.e, m.end), F: (t * Math.PI * N(v, 'd') ** 2) / 4 / 1000, W: s.work, state: s.broken >= 0 ? 'انكسر' : s.set > 1e-4 && !s.pull ? 'تشوّه دائم' : s.e <= y * 1.001 ? 'مرن' : s.e < m.at ? 'لدن' : 'يتخصّر', E: m.E, top: m.top }; },
  action: { label: (s) => (s.pull ? 'أرخِ الشد' : 'ابدأ الشد'), run: (s) => { if (s.broken < 0) s.pull = !s.pull; } },
  Scene,
  views: [cam('الجهاز كامل', [0.6, 3.6, 9.4], [0.2, 2.1, 0]), cam('القضيب', [-0.6, 2.4, 3.2], [-1.6, 2.1, 0]), cam('المنحنى', [1.4, 2.4, 4.6], [2.0, 1.9, -0.4])],
  record: ['mat', 'd', 'eps', 'sig', 'F', 'state'],
  graphs: [{ title: 'الإجهاد مع الانفعال', x: 'eps', y: 'sig', xLabel: 'الانفعال (%)', yLabel: 'الإجهاد (MPa)', theory: (x, v) => (x / 100 >= mat(v).end ? null : stress(mat(v), x / 100)) }],
  missions: [
    task('spring', 'ارجع كما كنت', 'شدّ قضيب الفولاذ شداً خفيفاً ثم أرخه قبل أن يصل إلى 250 MPa.', 'رجع إلى طوله الأول تماماً. في هذه المنطقة ينطبق قانون هوك.', ({ s, v }) => v.mat === 'steel' && !s.pull && s.back && s.set < 1e-6 && s.e < 1e-5),
    task('set', 'تشوّه لا يزول', 'شدّ معدناً إلى ما بعد حد الخضوع ثم أرخه.', 'بقي أطول مما كان. انزلقت طبقات الذرات ولم ترجع، لكن المعدن صار أصلب.', ({ s }) => s.back && s.set > 0.005 && s.e <= s.set + 1e-6),
    task('brittle', 'كسر مفاجئ', 'اكسر مادة لا تتمدد تقريباً قبل كسرها.', 'المواد الهشة لا تنذر قبل انكسارها، لذلك لا تُستعمل وحدها في الجسور.', ({ s, v }) => s.broken >= 0 && mat(v).end < 0.01),
    task('tough', 'أكثر امتصاصاً للطاقة', 'اكسر قضيباً يمتص أكثر من 90 MJ في كل متر مكعب.', 'المساحة تحت المنحنى هي الطاقة. هياكل السيارات تُصنع من فولاذ يمتص طاقة التصادم هكذا.', ({ s }) => s.broken >= 0 && s.work > 90),
  ],
  learn: [
    say('الإجهاد والانفعال', 'نقسم القوة على المساحة والاستطالة على الطول، فيصير المنحنى صفة للمادة لا لحجم القطعة.', 'σ = F/A ،  ε = ΔL/L'),
    say('المنطقة المرنة', 'خط مستقيم ميله معامل يونغ. كلما كان أكبر كانت المادة أصلب.', 'σ = E ε'),
    say('الخضوع والتخصّر', 'بعد حد الخضوع تنزلق طبقات الذرات بعضها على بعض. وبعد أعلى نقطة يضيق القضيب في موضع واحد حتى ينقطع.'),
    say('قوي أم صلب أم متين؟', 'القوة أعلى إجهاد تحتمله المادة، والصلابة ميل البداية، والمتانة المساحة كلها.'),
  ],
  quiz: [
    ask('ماذا يمثّل ميل الجزء المستقيم من المنحنى؟', 'معامل يونغ', ['قوة الشد', 'الطاقة الممتصة', 'الكثافة'], 'σ = Eε.'),
    ask('ضاعفت قطر القضيب. كم تصير القوة اللازمة لكسره؟', 'أربعة أمثال', ['مثلين', 'لا تتغيّر', 'ثمانية أمثال'], 'المساحة تتناسب مع مربع القطر.'),
    ask('أي مادة هشة؟', 'الزجاج', ['النحاس', 'الفولاذ الطري', 'النايلون'], 'ينكسر قبل أن يتشوّه تشوّهاً لدناً.'),
    ask('أين تُخزَّن الطاقة الممتصة على الرسم؟', 'المساحة تحت المنحنى', ['ميل المنحنى', 'أعلى نقطة', 'طول المحور'], 'الإجهاد × الانفعال = طاقة لكل حجم.'),
    ask('سلك تشوّه تشوّهاً لدناً. ماذا حدث لذراته؟', 'انزلقت طبقاتها إلى مواقع جديدة', ['تكسّرت الذرات', 'زاد عددها', 'ذابت'], 'لذلك لا يرجع إلى شكله.'),
  ],
  note: 'القيم نموذجية من كتب المواد، وتختلف قليلاً بين سبيكة وأخرى.',
});
