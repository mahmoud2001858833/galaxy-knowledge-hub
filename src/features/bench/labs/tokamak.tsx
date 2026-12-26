import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Meter, Swarm, Tag, useGeo } from '../kit/props';
import { glow, metal, plastic } from '../kit/materials';
import { ask, B, cam, dice, flip, N, rd, rng, say, task } from '../kit/short';
import { fusion, reactivity } from '../models/modern';

const R = 3, A = 1.02, ARC = Math.PI * 1.5, NP = 240;
interface P { r: number; th: number; ph: number; v: number; g: number; e: boolean }
interface S { p: P[]; t: number; flash: { x: number; y: number; z: number; k: number }[]; r: () => number; wait: number }
const f = (v: Values) => fusion(N(v, 'n'), N(v, 'T'), N(v, 'tau'), N(v, 'B'));
const at = (o: THREE.Vector3, r: number, th: number, ph: number) => { const q = R + r * Math.cos(th); return o.set(q * Math.cos(ph), r * 1.35 * Math.sin(th), q * Math.sin(ph)); };
/** A tube round the torus, elongated like the real vessel. */
const ring = (a: number, arc: number, from = 0) => { const nu = 96, nv = 48, pos: number[] = [], ix: number[] = [], o = new THREE.Vector3(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { at(o, a, (j / nv) * Math.PI * 2, from + (i / nu) * arc); pos.push(o.x, o.y, o.z); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; ix.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const tint = (T: number, c: THREE.Color) => c.setHSL(T < 8 ? 0.93 - T * 0.012 : Math.max(0.58, 0.84 - (T - 8) * 0.015), 0.8, 0.6);

function Scene({ sim }: { sim: Sim<S> }) {
  const vessel = useGeo(() => ring(A + 0.28, ARC, -0.25), []), skin = useGeo(() => ring(A * 0.94, Math.PI * 2), []), core = useGeo(() => ring(A * 0.45, Math.PI * 2), []);
  const mat = useMemo(() => [0.16, 0.34].map((o) => new THREE.MeshBasicMaterial({ transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), []);
  const c = useMemo(() => new THREE.Color(), []), v3 = useMemo(() => new THREE.Vector3(), []), light = useRef<THREE.PointLight>(null);
  useFrame(() => { const k = Math.min(1.5, 0.35 + N(sim.v, 'n') * 0.5) * (0.94 + 0.06 * Math.sin(sim.wall * 11)); tint(N(sim.v, 'T'), c); mat[0].color.copy(c).multiplyScalar(k); mat[1].color.copy(c).lerp(new THREE.Color('#ffffff'), Math.min(0.6, N(sim.v, 'T') / 40)).multiplyScalar(k); if (light.current) { light.current.color.copy(c); light.current.intensity = 60 * k; } });
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7f8a90', metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide }), []);
  return (
    <group position={[0, 0.4, 0]} rotation={[0, 4.31, 0]}>
      <mesh geometry={vessel} material={steel} receiveShadow />
      <mesh geometry={skin} material={mat[0]} /><mesh geometry={core} material={mat[1]} /><pointLight ref={light} position={[0, 0.4, 0]} distance={12} />
      <mesh castShadow material={metal('#b06a3c', 0.35)}><cylinderGeometry args={[0.85, 0.85, 4.4, 56]} /></mesh>
      {[-1.1, 0, 1.1].map((y) => <mesh key={y} position={[0, y, 0]} material={plastic('#24323a', 0.5)}><cylinderGeometry args={[0.88, 0.88, 0.12, 56]} /></mesh>)}
      {Array.from({ length: 11 }, (_, i) => -0.1 + (i / 10) * (ARC - 0.3)).map((a) => <group key={a} rotation={[0, -a, 0]}><mesh position={[R, 0, 0]} scale={[1, 1.32, 1]} castShadow material={metal('#c98a4a', 0.32)}><torusGeometry args={[A + 0.62, 0.13, 14, 56]} /></mesh></group>)}
      {[-2.5, 2.5].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={metal('#6d8794', 0.4)}><torusGeometry args={[R + 0.3, 0.15, 14, 120]} /></mesh>)}
      <Swarm count={NP} r={0.045} detail={8} material={glow('#ffffff', 1.3)} place={(i, o, k) => { const q = sim.s.p[i]; at(o.position, q.r + q.g * Math.cos(q.v * 3), q.th, q.ph); k.set(q.e ? '#7fd0ff' : i % 2 ? '#ff8f6a' : '#ffd27a'); o.scale.setScalar(q.e ? 0.6 : 1); }} />
      <Swarm count={14} r={0.16} detail={12} material={glow('#ffffff', 4)} place={(i, o) => { const q = sim.s.flash[i]; o.position.set(q.x, q.y, q.z); o.scale.setScalar(Math.max(0, q.k)); }} />
      {B(sim.v, 'field') && [0, 1, 2, 3].map((k) => <LiveRibbon key={k} max={260} width={0.022} additive opacity={0.75} color="#8fd8ff" fill={(a) => { for (let i = 0; i < 260; i++) { const ph = (i / 259) * Math.PI * 6; at(v3, A * 0.8, ph / 3 + (k * Math.PI) / 2, ph); a[i * 3] = v3.x; a[i * 3 + 1] = v3.y; a[i * 3 + 2] = v3.z; } return 260; }} />)}
      <Tag at={[-1.9, 2.35, 2.2]} tone="gold">ملفات المجال المغناطيسي</Tag><Tag at={[0, 2.75, 0]}>الملف المركزي</Tag>
      <group position={[-4.4, -2.7, 0.9]} rotation={[0, -3.67, 0]}><Meter w={1.9} color="#c8322b" lines={() => { const q = f(sim.v).Q; return [q === Infinity ? 'IGNITION' : q.toFixed(2), 'Q  نسبة كسب الطاقة']; }} /></group>
    </group>
  );
}
export default defineLab<S>({
  id: 'plasma-physics', subject: 'physics', stage: 'dark', reach: 6, wide: true, timed: true, speeds: [0.25, 0.5, 1],
  title: 'البلازما ومفاعل الاندماج', aim: 'سخّن البلازما داخل توكاماك واحبسها بالمغناطيس حتى تنتج طاقة أكثر مما تستهلك.',
  params: [
    rng('T', 'حرارة البلازما', 1, 40, 0.5, 8, 'keV', { hint: 'كل 1 keV تساوي نحو 11.6 مليون درجة.' }), rng('n', 'كثافة البلازما', 0.1, 3, 0.05, 0.6, '10²⁰/m³'), rng('tau', 'زمن حبس الطاقة', 0.1, 6, 0.1, 0.8, 's'), rng('B', 'شدة المجال المغناطيسي', 1, 13, 0.1, 5.3, 'T'), flip('field', 'خطوط المجال', true),
  ],
  readings: [rd('Pf', 'قدرة الاندماج', 'MW', 1), rd('heat', 'التسخين المطلوب', 'MW', 1), rd('Q', 'نسبة الكسب Q'), rd('triple', 'الجداء الثلاثي', '10²¹'), rd('beta', 'ضغط البلازما β', '%', 1), rd('gyro', 'نصف قطر دوران الأيون', 'mm', 1)],
  init: () => { const r = dice(9); return { p: Array.from({ length: NP }, (_, i) => ({ r: Math.sqrt(r()) * A * 0.85, th: r() * 6.283, ph: r() * 6.283, v: r() * 6.283, g: 0, e: i % 3 === 0 })), t: 0, flash: Array.from({ length: 14 }, () => ({ x: 0, y: 0, z: 0, k: 0 })), r, wait: 0 }; },
  step: (s, v, dt) => {
    s.t += dt; const u = Math.sqrt(N(v, 'T') / 8), g = Math.min(0.3, f(v).gyro / 60), o = new THREE.Vector3(), loose = f(v).beta > 6;
    for (const p of s.p) { const w = p.e ? 1.6 : 0.8; p.ph += w * u * dt * (p.e ? -1 : 1); p.th += (w * u * dt * (p.e ? -1 : 1)) / 3; p.v += dt * 5 * (p.e ? 2 : 1); p.g = p.e ? g * 0.2 : g; if (loose) { p.r += dt * 0.6 * s.r(); if (p.r > A * 1.15) p.r = s.r() * 0.4; } else if (p.r > A * 0.86) p.r = A * 0.86; }
    for (const q of s.flash) q.k = Math.max(0, q.k - dt * 3); s.wait -= dt * Math.min(16, f(v).Pf / 40); if (s.wait <= 0) { s.wait = 0.4 + s.r() * 0.5; const q = s.flash.reduce((a, b) => (a.k < b.k ? a : b)); at(o, Math.sqrt(s.r()) * A * 0.5, s.r() * 6.283, s.r() * 6.283); Object.assign(q, { x: o.x, y: o.y, z: o.z, k: 1 }); }
  },
  read: (_, v) => { const q = f(v); return { ...q, Q: q.Q === Infinity ? 'اشتعال ذاتي' : q.Q, triple: q.triple / 1e21, rate: reactivity(N(v, 'T')) / 1e-22 }; },
  Scene,
  views: [cam('المفاعل كامل', [6.4, 4.6, 8.6], [0, 0, 0]), cam('داخل الوعاء', [3.6, 1.7, 4.8], [1.4, 0.3, 1.8]), cam('من أعلى', [0.5, 11, 0.6], [0, 0, 0])],
  record: ['T', 'n', 'tau', 'Pf', 'Q', 'triple'],
  graphs: [
    { title: 'معدل الاندماج مع الحرارة', x: 'T', y: 'rate', xLabel: 'الحرارة (keV)', yLabel: 'التفاعلية (10⁻²² m³/s)', xRange: [0, 40], theory: (x) => (x < 1 ? null : reactivity(x) / 1e-22) },
    { title: 'قدرة الاندماج مع الكثافة', x: 'n', y: 'Pf', xLabel: 'الكثافة (10²⁰/m³)', yLabel: 'القدرة (MW)', theory: (x, v) => fusion(x, N(v, 'T'), N(v, 'tau'), N(v, 'B')).Pf },
  ],
  missions: [
    task('even', 'نقطة التعادل', 'أوصل Q إلى 1 مع إبقاء β أقل من 6%.', 'صار ما ينتجه الاندماج مساوياً لما نضخّه من تسخين. لم يحقق ذلك أي توكاماك حتى الآن، وأقرب رقم 0.67 سجّله مفاعل JET سنة 1997.', ({ v }) => f(v).Q >= 1 && f(v).beta < 6),
    task('iter', 'هدف ITER', 'أوصل Q إلى 10 أو أكثر مع β أقل من 6%.', 'هذا هدف مفاعل ITER في فرنسا: 500 MW من 50 MW تسخين.', ({ v }) => f(v).Q >= 10 && f(v).beta < 6),
    task('lost', 'اختلال الحبس', 'اخفض المجال المغناطيسي أو ارفع الضغط حتى تتجاوز β نسبة 6%.', 'صار ضغط البلازما أكبر مما يحتمله المجال، فتفلت الجسيمات إلى الجدار.', ({ v }) => f(v).beta > 6),
  ],
  learn: [
    say('الحالة الرابعة للمادة', 'في الحرارة الشديدة تنفصل الإلكترونات عن الذرات فتصير المادة غازاً من جسيمات مشحونة. النجوم والبرق ومصابيح النيون كلها بلازما.'),
    say('الاندماج', 'نواتا ديوتيريوم وتريتيوم تندمجان فتنتجان هيليوم ونيوتروناً وطاقة كبيرة.', '²H + ³H → ⁴He + n + 17.6 MeV'),
    say('لماذا المغناطيس؟', 'لا يحتمل أي جدار مئة مليون درجة. الجسيمات المشحونة تدور حول خطوط المجال فلا تلمس الجدار.', 'r = m v / (q B)'),
    say('معيار لوسون', 'الكسب يحتاج إلى كثافة كافية وحرارة كافية وزمن حبس كافٍ، ويجمعها الجداء الثلاثي.', 'n T τ ≳ 3 × 10²¹ keV·s/m³'),
  ],
  quiz: [
    ask('ما البلازما؟', 'غاز متأين من أيونات وإلكترونات', ['سائل شديد السخونة', 'غاز متعادل بارد', 'نوع من المعادن'], 'لذلك توصل الكهرباء وتتأثر بالمغناطيس.'),
    ask('لماذا تلزم حرارة عالية للاندماج؟', 'لتتغلب النوى على تنافرها الكهربائي', ['لإذابة الوقود', 'لتبخير الماء', 'لتقوية المجال'], 'كلتاهما موجبة الشحنة.'),
    ask('ماذا يعني Q = 10؟', 'طاقة الاندماج عشرة أمثال طاقة التسخين', ['حرارة 10 ملايين درجة', '10 مفاعلات', 'زمن الحبس 10 ثوانٍ'], 'هو تعريف نسبة الكسب.'),
    ask('ضاعفت المجال المغناطيسي. ماذا يحدث لنصف قطر دوران الأيون؟', 'ينتصف', ['يتضاعف', 'لا يتغيّر', 'يصير الربع'], 'r = mv/qB.'),
    ask('من أين يأتي الديوتيريوم؟', 'من ماء البحر', ['من اليورانيوم', 'من الهواء', 'من الفحم'], 'نحو ذرة من كل 6400 ذرة هيدروجين في الماء هي ديوتيريوم.'),
  ],
  note: 'حجم البلازما هنا 830 m³ مثل ITER. الحساب لا يشمل الإشعاع والشوائب.',
});
