import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Ruler, Tag, useGeo } from '../kit/props';
import { glass, matte, metal, plastic } from '../kit/materials';
import { conic, slice, solid, type Solid } from '../models/maths';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const SOLIDS: [Solid, string][] = [['cylinder', 'أسطوانة'], ['cone', 'مخروط'], ['sphere', 'كرة'], ['prism', 'منشور ثلاثي'], ['pyramid', 'هرم رباعي']];
const U = 0.42; // scene units per cm
interface S { fill: number; pours: number; seen: Set<string>; t: number }
const kd = (v: Values) => T(v, 'k') as Solid, rr = (v: Values) => N(v, 'r'), hh = (v: Values) => (kd(v) === 'sphere' ? 2 * N(v, 'r') : N(v, 'h'));

function Body({ k, r, h, mat }: { k: Solid; r: number; h: number; mat: THREE.Material }) {
  const geo = useGeo(() => { switch (k) { case 'cylinder': return new THREE.CylinderGeometry(r * U, r * U, h * U, 64); case 'cone': return new THREE.ConeGeometry(r * U, h * U, 64); case 'sphere': return new THREE.SphereGeometry(r * U, 48, 32); case 'prism': return new THREE.CylinderGeometry(r * U, r * U, h * U, 3); default: return new THREE.ConeGeometry(r * U * Math.SQRT2, h * U, 4); } }, [k, r, h]);
  return <mesh geometry={geo} position={[0, (h * U) / 2, 0]} castShadow material={mat} />;
}
/** Water that takes the shape of the vessel it is in, up to height f. */
function Fill({ k, r, h, f }: { k: Solid; r: number; h: number; f: number }) {
  const g = useGeo(() => {
    const y = Math.max(0.0001, Math.min(h, f)) * U, R = r * U, H = h * U;
    switch (k) {
      case 'cone': return new THREE.CylinderGeometry(R * (1 - y / H), R, y, 64);
      case 'pyramid': return new THREE.CylinderGeometry(R * Math.SQRT2 * (1 - y / H), R * Math.SQRT2, y, 4);
      case 'prism': return new THREE.CylinderGeometry(R, R, y, 3);
      case 'sphere': { const n = 26, p: THREE.Vector2[] = []; for (let i = 0; i <= n; i++) { const t = (y * i) / n; p.push(new THREE.Vector2(Math.sqrt(Math.max(0, R * R - (t - R) ** 2)), t)); } return new THREE.LatheGeometry(p, 48); }
      default: return new THREE.CylinderGeometry(R, R, y, 64);
    }
  }, [k, r, h, Math.round(f * 40)]);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#3f9fd0', transparent: true, opacity: 0.62, roughness: 0.18, transmission: 0.25, ior: 1.33 }), []);
  return <mesh geometry={g} material={mat} position={[0, k === 'cone' || k === 'pyramid' || k === 'sphere' ? Math.min(h, f) * U / 2 : Math.min(h, f) * U / 2, 0]} />;
}
function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, k = kd(v), r = rr(v), h = hh(v), cut = (N(v, 'cut') / 100) * h, tilt = N(v, 'tilt');
  const sh = solid(k, r, h), cyl = solid('cylinder', r, h), glassM = useMemo(() => glass('#bfe3ea', 0.16), []);
  const area = slice(k, r, h, cut), rad = Math.sqrt(Math.max(0, area / Math.PI));
  const ring = (o: Float32Array) => { const n = 72; for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * 6.283; let R = rad; if (k === 'prism' || k === 'pyramid') R = Math.sqrt(area) * 0.5 * (1 + 0.25 * Math.cos((k === 'prism' ? 3 : 4) * a)); const t = (tilt * Math.PI) / 180; o[i * 3] = Math.cos(a) * R * U; o[i * 3 + 1] = cut * U + Math.sin(a) * R * U * Math.tan(t); o[i * 3 + 2] = Math.sin(a) * R * U; } return n; };
  return (
    <group>
      <Bench w={9} d={5} />
      <group position={[-1.5, 0, 0]}><Body k={k} r={r} h={h} mat={glassM} /><Fill k={k} r={r * 0.985} h={h} f={sim.s.fill} />
        <LiveRibbon max={72} width={0.03} color="#e0a526" fill={ring} />
        <Tag at={[0, h * U + 0.45, 0]} tone="gold">{SOLIDS.find((q) => q[0] === k)![1]}</Tag>
        {v.compare !== false && <Tag at={[0, -0.35, 0]}>{`الحجم ${sh.v.toFixed(0)} cm³`}</Tag>}
      </group>
      {v.compare !== false && <group position={[1.9, 0, 0]}><mesh position={[0, (h * U) / 2, 0]} material={glass('#e6dcc4', 0.12)}><cylinderGeometry args={[r * U, r * U, h * U, 64]} /></mesh>
        <Fill k="cylinder" r={r * 0.985} h={h} f={Math.min(h, sim.s.pours * (solid(k, r, h).v / (Math.PI * r * r)))} />
        <Tag at={[0, h * U + 0.45, 0]}>أسطوانة بالقياسات نفسها</Tag><Tag at={[0, -0.35, 0]}>{`الحجم ${cyl.v.toFixed(0)} cm³`}</Tag>
        <Tag at={[0, (h * U) / 2, 0]} tone="blue">{`صُبّ ${sim.s.pours} مرة`}</Tag></group>}
      <Ruler length={h * U} position={[-1.5 - r * U - 0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]} per={U} step={2} unit="cm" />
    </group>
  );
}
export default defineLab<S>({
  id: 'spatial-geometry', subject: 'math', stage: 'bench', reach: 5, wide: true, timed: true, autoplay: true,
  title: 'الهندسة الفراغية', aim: 'قِس المجسمات واقطعها: لماذا المخروط ثلث الأسطوانة؟ وما الشكل الذي يظهر حين تقطع مخروطاً بشكل مائل؟',
  params: [pick('k', 'المجسم', SOLIDS, 'cone', { restarts: true }), rng('r', 'نصف القطر r', 1, 6, 0.5, 3, 'cm'), rng('h', 'الارتفاع h', 1, 12, 0.5, 6, 'cm', { show: (v) => v.k !== 'sphere' }), rng('cut', 'موضع القطع', 0, 100, 1, 50, '%'), rng('tilt', 'ميل مستوى القطع', 0, 85, 1, 0, '°'), flip('compare', 'قارن بأسطوانة', true)],
  readings: [rd('v', 'الحجم', 'cm³', 1), rd('a', 'المساحة الكلية', 'cm²', 1), rd('ratio', 'نسبته إلى الأسطوانة', '', 3), rd('cut', 'مساحة المقطع', 'cm²', 2), rd('shape', 'شكل المقطع'), rd('ecc', 'الاختلاف المركزي e', '', 2)],
  init: () => ({ fill: 0, pours: 0, seen: new Set(), t: 0 }),
  step: (s, v, dt) => { s.t += dt; const h = hh(v); if (s.fill < h) s.fill = Math.min(h, s.fill + dt * h * 0.6); s.seen.add(String(v.k)); },
  read: (s, v) => { const k = kd(v), r = rr(v), h = hh(v), sh = solid(k, r, h), c = conic(Math.atan2(r, h) * 57.2958, N(v, 'tilt')), cutA = slice(k, r, h, (N(v, 'cut') / 100) * h); return { v: sh.v, a: sh.a, ratio: sh.v / solid('cylinder', r, h).v, cut: cutA, shape: k === 'cone' && N(v, 'tilt') > 0 ? c.name : k === 'sphere' || k === 'cylinder' || k === 'cone' ? 'دائرة' : k === 'prism' ? 'مثلث' : 'مربّع', ecc: k === 'cone' ? c.e : 0, k: SOLIDS.find((q) => q[0] === k)![1], pours: s.pours, r, h }; },
  action: { label: (s) => (s.pours ? `صُبّ مرة أخرى (${s.pours})` : 'املأ المجسم ثم صُبّه في الأسطوانة'), run: (s, v) => { const h = hh(v); if (s.fill >= h - 0.01) { s.pours++; s.fill = 0; } else s.fill = h; } },
  Scene,
  views: [cam('المجسمان', [0.4, 3.0, 7.6], [0.2, 1.2, 0]), cam('المجسم', [-1.5, 2.2, 4.2], [-1.5, 1.2, 0]), cam('من فوق', [-1.5, 6.4, 0.3], [-1.5, 0, 0])],
  record: ['k', 'r', 'h', 'v', 'a', 'ratio'],
  graphs: [{ title: 'الحجم مع نصف القطر', x: 'r', y: 'v', xLabel: 'r (cm)', yLabel: 'الحجم (cm³)' }],
  missions: [
    task('third', 'المخروط ثلث الأسطوانة', 'املأ المخروط وصُبّه في الأسطوانة ثلاث مرات.', 'امتلأت تماماً. ولهذا في القانون ثلث: V = ⅓πr²h. وجدها أرخميدس قبل التكامل بألفي سنة.', ({ s, v }) => kd(v) === 'cone' && s.pours >= 3),
    task('sphere', 'كرة أرخميدس', 'اختر الكرة وانظر إلى نسبة حجمها إلى الأسطوانة التي تحيط بها.', 'النسبة ⅔ بالضبط للحجم وللمساحة معاً. طلب أرخميدس أن تُنقش هذه العلاقة على قبره.', ({ v, r }) => kd(v) === 'sphere' && Math.abs(Number(r.ratio) - 2 / 3) < 0.01),
    task('ellipse', 'قطع ناقص', 'اقطع المخروط بمستوى مائل حتى يصير الشكل قطعاً ناقصاً.', 'المقطع المخروطي: دائرة ثم قطع ناقص ثم مكافئ ثم زائد كلما زاد الميل. مدارات الكواكب قطوع ناقصة.', ({ v, r }) => kd(v) === 'cone' && String(r.shape) === 'قطع ناقص'),
    task('parab', 'قطع مكافئ', 'زد الميل حتى يبلغ الاختلاف المركزي 1 تقريباً.', 'عند e = 1 بالضبط يصير المقطع مكافئاً، وهو شكل طبق الأقمار الصناعية ومسار المقذوف.', ({ r, v }) => kd(v) === 'cone' && Math.abs(Number(r.ecc) - 1) < 0.02),
  ],
  learn: [
    say('حجوم', 'الأسطوانة πr²h، والمخروط ثلثها، والكرة ⁴⁄₃πr³.', 'V_كرة = ⁴⁄₃πr³'),
    say('لماذا ثلث؟', 'لأن مساحة المقطع تتناقص كمربع المسافة من القمة، وتكامل المربع يعطي الثلث.'),
    say('المقاطع المخروطية', 'قطع المخروط بمستوى يعطي دائرة أو قطعاً ناقصاً أو مكافئاً أو زائداً بحسب الميل.'),
    say('في حياتنا', 'قباب المساجد أنصاف كرات، وأطباق البث مكافئة لأنها تجمع كل الأشعة في بؤرة واحدة.'),
  ],
  quiz: [
    ask('مخروط وأسطوانة بنفس r و h. نسبة الحجمين؟', '1 : 3', ['1 : 2', '2 : 3', '1 : 1'], 'المخروط ثلث.'),
    ask('إذا ضاعفت نصف قطر كرة، كم يصير حجمها؟', '8 أضعاف', ['ضعفين', '4 أضعاف', '6 أضعاف'], 'الحجم يتناسب مع r³.'),
    ask('قطعت مخروطاً موازياً للقاعدة. ما الشكل؟', 'دائرة', ['قطع ناقص', 'مكافئ', 'مثلث'], 'الميل صفر.'),
    ask('ما شكل مدار الأرض حول الشمس؟', 'قطع ناقص قريب من الدائرة', ['دائرة تامة', 'قطع مكافئ', 'قطع زائد'], 'اختلافه المركزي نحو 0.017.'),
    ask('مساحة سطح الكرة؟', '4πr²', ['2πr²', 'πr²', '⁴⁄₃πr²'], 'أربعة أمثال مساحة دائرتها الكبرى.'),
  ],
  note: 'المقطع المائل مرسوم تقريبياً للتوضيح، والقيم العددية دقيقة.',
});
