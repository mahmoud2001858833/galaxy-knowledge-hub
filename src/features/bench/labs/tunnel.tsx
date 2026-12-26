import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag } from '../kit/props';
import { glow, matte, membrane, metal } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, task } from '../kit/short';
import { evolve, packet, share, transmission, type Wave } from '../models/modern';

const L = 60, M = 900, W = 12, U = W / L, NB = 220; // nm across, grid, scene width, drawn columns
interface S { q: Wave; t: number; hits: number[]; bins: Float64Array; n: number; through: number; r: () => number; seen: number }
const make = (v: Values) => packet(M, L, -11, 2.6, N(v, 'E'), v.kind === 'step' ? 0 : N(v, 'V'), N(v, 'w'));
const start = (v: Values): S => { const q = make(v); if (v.kind === 'step') for (let i = M / 2; i < M; i++) q.V[i] = N(v, 'V'); return { q, t: 0, hits: [], bins: new Float64Array(60), n: 0, through: 0, r: dice(31), seen: 0 }; };
const detect = (s: S) => { let u = s.r() * share(s.q, 0, 1), i = 0; while (i < M - 1 && (u -= (s.q.re[i] ** 2 + s.q.im[i] ** 2) * s.q.dx) > 0) i++; s.hits.push(i / M); if (s.hits.length > 260) s.hits.shift(); s.bins[Math.floor((i / M) * 60)]++; s.n++; if (i > M / 2) s.through++; s.seen = 1; };

function Scene({ sim }: { sim: Sim<S> }) {
  const mesh = useRef<THREE.Mesh>(null), w = N(sim.v, 'w'), V = N(sim.v, 'V'), step = sim.v.kind === 'step';
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(), ix: number[] = [], D = 9; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * D * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NB * D * 3), 3)); for (let i = 0; i < NB - 1; i++) for (let k = 0; k < D - 1; k++) { const a = i * D + k; ix.push(a, a + 1, a + D, a + 1, a + D + 1, a + D); } g.setIndex(ix); return g; }, []);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const p = geo.attributes.position.array as Float32Array, k = geo.attributes.color.array as Float32Array, q = sim.s.q, D = 9;
    for (let i = 0; i < NB; i++) {
      const j = Math.min(M - 1, Math.round((i / (NB - 1)) * (M - 1))), d = q.re[j] ** 2 + q.im[j] ** 2, h = d * 15; c.setHSL((Math.atan2(q.im[j], q.re[j]) / (Math.PI * 2) + 1) % 1, 0.75, 0.32 + Math.min(0.24, d * 1.6));
      for (let m = 0; m < D; m++) { const a = (m / (D - 1)) * Math.PI, o = (i * D + m) * 3; p[o] = ((i / (NB - 1)) - 0.5) * W; p[o + 1] = 0.12 + h * Math.sin(a) + 0.02; p[o + 2] = -Math.cos(a) * (0.12 + Math.min(0.9, h * 0.42)); c.toArray(k, o); }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  });
  const hist = useMemo(() => (g: CanvasRenderingContext2D, w0: number, h0: number) => { g.fillStyle = '#0a1218'; g.fillRect(0, 0, w0, h0); const b = sim.s.bins, m = Math.max(4, ...b); for (let i = 0; i < 60; i++) { g.fillStyle = i >= 30 ? '#e8a33a' : '#4aa3e0'; const h = (b[i] / m) * h0 * 0.8; g.fillRect((i / 60) * w0 + 1, h0 * 0.92 - h, w0 / 60 - 2, h); } g.fillStyle = '#c4d2d6'; g.fillRect(w0 / 2 - 1, 0, 2, h0); }, [sim]);
  const hv = V * 5, wide = step ? W / 2 : w * U;
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow material={matte('#1a2830', 0.5)}><boxGeometry args={[W + 0.6, 0.1, 3]} /></mesh>
      {Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[i - 6, 0.1, 1.2]} material={glow('#4aa3e0', 0.5)}><boxGeometry args={[0.03, 0.02, 0.35]} /></mesh>)}
      <mesh ref={mesh} geometry={geo} frustumCulled={false}><meshStandardMaterial vertexColors roughness={0.35} metalness={0.05} side={THREE.DoubleSide} emissive="#ffffff" emissiveIntensity={0.05} /></mesh>
      {V > 0 && <mesh position={[step ? wide / 2 : 0, 0.1 + hv / 2, 0]} material={membrane('#e8a33a', 0.2, 0.7)} renderOrder={5}><boxGeometry args={[Math.max(0.05, wide), hv, 2.4]} /></mesh>}
      <mesh position={[0, 0.1 + N(sim.v, 'E') * 5, -1.25]} material={glow('#5fe0a0', 1)}><boxGeometry args={[W, 0.025, 0.025]} /></mesh>
      <Tag at={[-4.2, 0.35 + N(sim.v, 'E') * 5, -1.25]} tone="green">طاقة الإلكترون</Tag><Tag at={[step ? 3 : 0, 0.42 + hv, 0]} tone="gold">{step ? 'درجة جهد' : 'الحاجز'}</Tag>
      <Swarm count={260} r={0.055} detail={8} material={glow('#ffffff', 1.4)} place={(i, o, k) => { const h = sim.s.hits[i]; if (h === undefined) { o.scale.setScalar(0); return; } o.position.set((h - 0.5) * W, 0.13, 1.5 + ((i * 37) % 17) * 0.05); k.set(h > 0.5 ? '#e8a33a' : '#4aa3e0'); if (i === sim.s.hits.length - 1) o.scale.setScalar(2.2); }} />
      <Panel position={[0, 4.0, -2]} w={5.2} h={1.6} px={720} every={0.2} draw={hist} /><Tag at={[0, 5.05, -2]}>أين وُجد الإلكترون في كل قياس</Tag>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 2.3, 1.6, -2.1]} material={metal('#6f7b80', 0.4)}><cylinderGeometry args={[0.05, 0.05, 3.2, 12]} /></mesh>)}
    </group>
  );
}
export default defineLab<S>({
  id: 'quantum-mechanics', subject: 'physics', stage: 'dark', reach: 6.4, wide: true, timed: true, speeds: [0.25, 0.5, 1, 2],
  title: 'ميكانيكا الكم: عبور الحاجز', aim: 'أطلق إلكتروناً نحو حاجز أعلى من طاقته، وشاهد كيف يظهر أحياناً في الجهة الأخرى.',
  params: [
    pick('kind', 'شكل العائق', [['wall', 'حاجز'], ['step', 'درجة']], 'wall', { restarts: true }), rng('E', 'طاقة الإلكترون', 0.1, 0.6, 0.01, 0.3, 'eV', { restarts: true }), rng('V', 'ارتفاع الحاجز', 0, 0.7, 0.01, 0.4, 'eV', { restarts: true }),
    rng('w', 'سُمك الحاجز', 0.3, 4, 0.1, 1.6, 'nm', { restarts: true, show: (v) => v.kind === 'wall' }),
  ],
  readings: [rd('T', 'احتمال العبور', '%', 1), rd('R', 'احتمال الارتداد', '%', 1), rd('th', 'المتوقع لطاقة واحدة', '%', 1, (v) => v.kind === 'wall'), rd('lam', 'طول موجة الإلكترون', 'nm'), rd('n', 'عدد القياسات', '', 0)],
  init: start,
  step: (s, _, dt) => { const n = Math.min(24, Math.round(dt * 420)); if (s.t < 95) for (let i = 0; i < n; i++) { evolve(s.q, 0.05); s.t += 0.05; } },
  read: (s, v) => { const e = N(v, 'E'), tr = share(s.q, 0.5, 1) * 100; return { T: tr, R: 100 - tr, th: 100 * transmission(e, N(v, 'V'), N(v, 'w')), lam: 1.2264 / Math.sqrt(e), n: s.n, time: s.t, got: s.n ? (100 * s.through) / s.n : 0 }; },
  action: { label: () => 'قِس موضع 20 إلكتروناً', run: (s) => { for (let i = 0; i < 20; i++) detect(s); } },
  Scene,
  views: [cam('المشهد كامل', [0, 4.2, 11.2], [0, 1.7, 0]), cam('الحاجز', [2.2, 2.2, 4.6], [0, 1.0, 0]), cam('من جهة الإطلاق', [-8.4, 2.6, 4.4], [-0.5, 0.9, 0])],
  record: ['E', 'V', 'w', 'T', 'th'],
  graphs: [
    { title: 'العبور مع سُمك الحاجز', x: 'w', y: 'T', xLabel: 'السُمك (nm)', yLabel: 'احتمال العبور (%)', xRange: [0, 4], yRange: [0, 100], theory: (x, v) => 100 * transmission(N(v, 'E'), N(v, 'V'), x), show: (v) => v.kind === 'wall' },
    { title: 'العبور مع الطاقة', x: 'E', y: 'T', xLabel: 'الطاقة (eV)', yLabel: 'احتمال العبور (%)', yRange: [0, 100], theory: (x, v) => (x <= 0 ? null : 100 * transmission(x, N(v, 'V'), N(v, 'w'))), show: (v) => v.kind === 'wall' },
  ],
  missions: [
    task('tunnel', 'النفق', 'اجعل الحاجز أعلى من طاقة الإلكترون، وانتظر حتى يعبر أكثر من 5% من الموجة.', 'كرة عادية ترتد دائماً. الإلكترون موجة، وموجته لا تنقطع عند الجدار بل تتضاءل داخله.', ({ r, v, s }) => v.kind === 'wall' && N(v, 'V') > N(v, 'E') && s.t > 45 && Number(r.T) > 5),
    task('wall', 'سدّ محكم', 'زد السُمك حتى يصير العبور أقل من 0.5% بعد وصول الموجة.', 'العبور يتناقص أسّياً مع السُمك. مجهر المسح النفقي يستغل هذه الحساسية ليرى ذرات منفردة.', ({ r, v, s }) => v.kind === 'wall' && N(v, 'V') > N(v, 'E') && s.t > 45 && Number(r.T) < 0.5),
    task('above', 'ارتداد غير متوقع', 'اجعل طاقة الإلكترون أكبر من الحاجز، وابحث عن ارتداد يزيد على 3%.', 'حتى مع طاقة كافية قد يرتد الإلكترون، كما ينعكس جزء من الضوء عن زجاج شفاف.', ({ r, v, s }) => N(v, 'V') > 0.05 && N(v, 'E') > N(v, 'V') && s.t > 45 && Number(r.R) > 3),
    task('born', 'الاحتمال يصير نمطاً', 'بعد أن تنقسم الموجة خذ 200 قياس على الأقل.', 'كل قياس يعطي نقطة واحدة لا يمكن توقعها، لكن المجموع يرسم مربع دالة الموجة.', ({ s }) => s.n >= 200 && s.t > 45),
  ],
  learn: [
    say('الإلكترون موجة', 'لكل جسيم موجة طولها يقصر كلما زاد زخمه. لون السطح هنا يمثّل طور الموجة، وارتفاعه احتمال وجود الإلكترون.', 'λ = h / p'),
    say('معادلة شرودنغر', 'تصف كيف تتغيّر الموجة مع الزمن. يحلّها الحاسوب أمامك خطوة خطوة.', 'iħ ∂ψ/∂t = −(ħ²/2m) ∂²ψ/∂x² + Vψ'),
    say('العبور النفقي', 'داخل الحاجز تتضاءل الموجة أسّياً. إن كان رقيقاً بقي منها شيء في الطرف الآخر.', 'T ≈ e^(−2κw)'),
    say('أين يحدث؟', 'في اندماج الهيدروجين داخل الشمس، وفي انحلال ألفا، وفي ذاكرة الفلاش داخل هاتفك.'),
  ],
  quiz: [
    ask('ماذا يمثّل |ψ|²؟', 'كثافة احتمال وجود الجسيم', ['طاقة الجسيم', 'سرعته', 'شحنته'], 'هذا تفسير ماكس بورن.'),
    ask('ضاعفت سُمك الحاجز. كيف يتغيّر العبور؟', 'يقل كثيراً بشكل أسّي', ['ينتصف', 'لا يتغيّر', 'يتضاعف'], 'T تتناسب مع e مرفوعة لسالب السُمك.'),
    ask('لماذا لا تعبر كرة قدم جداراً بهذه الطريقة؟', 'كتلتها كبيرة فالاحتمال يكاد يكون صفراً', ['لأنها ليست مشحونة', 'لأن الجدار ليس كهربائياً', 'لأنها بطيئة'], 'κ تزداد مع الكتلة.'),
    ask('أي جهاز يعتمد على العبور النفقي؟', 'مجهر المسح النفقي', ['المجهر الضوئي', 'التلسكوب', 'ميزان الحرارة'], 'يقيس تياراً يعبر فراغاً بضع ذرات.'),
    ask('ماذا يحدث لطول موجة الإلكترون إذا زادت طاقته أربع مرات؟', 'ينتصف', ['يتضاعف', 'يصير الربع', 'لا يتغيّر'], 'λ تتناسب مع مقلوب جذر الطاقة.'),
  ],
  note: 'الحزمة هنا خليط من طاقات متقاربة، فيختلف العبور قليلاً عن قيمة الطاقة الواحدة المكتوبة بجانبه.',
});
