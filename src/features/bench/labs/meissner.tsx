import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Cable, Meter, Panel, Swarm, Tag, Thermometer, useGeo } from '../kit/props';
import { matte, metal, plastic } from '../kit/materials';
import { ask, B, cam, dice, flip, N, rd, rng, say, task } from '../kit/short';
import { hover, resist, TC } from '../models/cosmos';

interface S { T: number; h: number; vh: number; spin: number; path: number[] }
const goal = (s: S, v: Values) => (s.T < TC ? hover(N(v, 'B'), N(v, 'm')) * Math.min(1, Math.sqrt(1 - (s.T / TC) ** 2) * 1.6) : 0);
/** Field lines of a small magnet; `out` keeps them from entering the disc below it. */
function lines(out: boolean, h: number) {
  const pos: number[] = [], b = (x: number, y: number) => { const f = (Y: number, s: number) => { const r2 = x * x + (y - Y) ** 2 + 0.02, r5 = r2 ** 2.5; return [(3 * x * (y - Y) * s) / r5, ((3 * (y - Y) ** 2 - r2) * s) / r5]; }; const a = f(h, 1), c = out ? f(-h, -1) : [0, 0], q = [a[0] + c[0], a[1] + c[1]], l = Math.hypot(q[0], q[1]) || 1; return [q[0] / l, q[1] / l]; };
  for (let k = 0; k < 8; k++) for (const dir of [1, -1]) { let x = 0.06 + k * 0.045, y = h; for (let i = 0; i < 170; i++) { const [u, v] = b(x, y), nx = x + u * 0.03 * dir, ny = y + v * 0.03 * dir; if (Math.hypot(nx, ny) > 2.6 || nx < 0 || ny < -0.9 || (out && ny < 0.0)) break; for (let j = 0; j < 8; j++) { const a = (j * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a); pos.push(x * c, y, x * s, nx * c, ny, nx * s); } x = nx; y = ny; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
const U = 0.032, TOP = 0.95; // scene units per mm, top of the disc

function Scene({ sim }: { sim: Sim<S> }) {
  const mag = useRef<THREE.Group>(null), out = sim.s.T < TC, hq = Math.max(0.12, Math.round((goal(sim.s, sim.v) * U + 0.12) * 20) / 20), g = useGeo(() => lines(out, out ? hq : 0.14), [out, out ? hq : 0]);
  const fog = useMemo(() => { const r = dice(3); return Array.from({ length: 46 }, () => [r() * 6.283, 0.7 + r() * 0.9, r(), 0.5 + r()]); }, []);
  const puff = useMemo(() => new THREE.MeshBasicMaterial({ color: '#eef6fa', transparent: true, opacity: 0.09, depthWrite: false }), []);
  useFrame(() => { if (mag.current) { mag.current.position.y = TOP + 0.11 + sim.s.h * U; mag.current.rotation.y = sim.s.spin; mag.current.rotation.z = sim.s.h > 1 ? Math.sin(sim.wall * 2.1) * 0.03 : 0; } });
  const draw = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => {
    const X = (T: number) => W * (0.13 + (0.83 * (T - 70)) / 230), Y = (R: number) => H * (0.86 - 0.8 * R); c.fillStyle = '#f6f3e9'; c.fillRect(0, 0, W, H); c.strokeStyle = '#d5cfbf'; c.beginPath(); for (let T = 100; T <= 300; T += 50) { c.moveTo(X(T), Y(0)); c.lineTo(X(T), Y(1)); } c.stroke(); c.strokeStyle = '#16252c'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(70), Y(1)); c.lineTo(X(70), Y(0)); c.lineTo(X(300), Y(0)); c.stroke();
    c.strokeStyle = '#c8742f'; c.lineWidth = 5; c.beginPath(); const p = sim.s.path; for (let i = 0; i < p.length; i++) { const x = X(p[i]), y = Y(resist(p[i])); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.fillStyle = '#c8322b'; c.beginPath(); c.arc(X(sim.s.T), Y(resist(sim.s.T)), 9, 0, 7); c.fill(); c.fillStyle = '#16252c'; c.font = `700 ${H * 0.065}px monospace`; c.textAlign = 'center'; for (let T = 100; T <= 300; T += 50) c.fillText(String(T), X(T), H * 0.96); c.fillText('R', W * 0.06, H * 0.12); c.fillText('K', W * 0.96, H * 0.96);
  }, [sim]);
  const cold = sim.s.T < 120;
  return (
    <group>
      <Bench w={10} d={5} />
      <group position={[-1.5, 0, 0]}>
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow material={matte('#f3f3ee', 0.9)}><cylinderGeometry args={[1.45, 1.3, 0.72, 64, 1, true]} /></mesh><mesh position={[0, 0.05, 0]} receiveShadow material={matte('#f3f3ee', 0.9)}><cylinderGeometry args={[1.3, 1.3, 0.1, 64]} /></mesh><mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} material={matte('#ffffff', 0.9)}><torusGeometry args={[1.45, 0.06, 12, 72]} /></mesh>
        {cold && <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.4, 60]} /><meshPhysicalMaterial color="#cfe6f2" roughness={0.08} transparent opacity={0.55} /></mesh>}
        <mesh position={[0, TOP - 0.2, 0]} castShadow receiveShadow material={matte('#1c1f21', 0.55)}><cylinderGeometry args={[0.78, 0.78, 0.4, 64]} /></mesh>
        <group ref={mag}><mesh castShadow material={metal('#dfe4e6', 0.12)}><cylinderGeometry args={[0.36, 0.36, 0.2, 48]} /></mesh><mesh position={[0.2, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]} material={plastic('#c8322b')}><circleGeometry args={[0.07, 20]} /></mesh></group>
        {B(sim.v, 'lines') && <lineSegments geometry={g} position={[0, TOP, 0]}><lineBasicMaterial color="#2f7fb8" transparent opacity={0.35} /></lineSegments>}
        {cold && <Swarm count={46} r={0.32} detail={12} material={puff} place={(i, o) => { const f = fog[i], t = (sim.wall * 0.12 * f[3] + f[2]) % 1, d = f[1] + t * 1.3; o.position.set(Math.cos(f[0] + t * 0.4) * d, 0.75 - t * 0.62, Math.sin(f[0] + t * 0.4) * d); o.scale.setScalar(0.5 + t * 1.3); }} />}
        <Tag at={[0, TOP + 0.55 + sim.s.h * U, 0]} tone="gold">{sim.s.h > 0.5 ? `المغناطيس يطفو: ${sim.s.h.toFixed(1)} mm` : 'مغناطيس على القرص'}</Tag><Tag at={[1.05, 0.98, 0.7]}>قرص YBCO</Tag>
      </group>
      <group position={[0.55, 0, 0.9]}><Thermometer h={2} level={() => (sim.s.T - 60) / 250} /></group>
      <Panel position={[2.1, 1.7, -0.5]} rotation={[0, -0.25, 0]} w={3} h={2.1} px={620} every={0.1} draw={draw} /><Tag at={[2.1, 3.05, -0.5]}>مقاومة القرص مع الحرارة</Tag>
      <Meter position={[2.0, 0, 1.7]} w={1.6} lines={() => [resist(sim.s.T).toFixed(4), 'mΩ  المقاومة']} /><Cable color="#c43a33" points={[[-0.75, 0.8, 0.3], [-0.1, 1.05, 0.7], [0.7, 0.1, 1.6], [1.6, 0.2, 2.0]]} />
    </group>
  );
}
export default defineLab<S>({
  id: 'superconductivity', subject: 'physics', stage: 'bench', reach: 4.4, wide: true, timed: true, speeds: [0.5, 1, 3],
  title: 'الموصلية الفائقة', aim: 'برّد قرصاً خزفياً بالنيتروجين السائل، وشاهد المقاومة تختفي والمغناطيس يطفو.',
  params: [rng('T', 'حرارة القرص المطلوبة', 77, 300, 1, 300, 'K', { hint: 'النيتروجين السائل يغلي عند 77 K.' }), rng('B', 'قوة المغناطيس', 0.2, 1.4, 0.05, 1.2, 'T'), rng('m', 'كتلة المغناطيس', 2, 40, 1, 5, 'g'), flip('lines', 'خطوط المجال', true)],
  readings: [rd('T', 'حرارة القرص', 'K', 1), rd('C', 'بالسيلسيوس', '°C', 0), rd('R', 'المقاومة', 'mΩ', 4), rd('h', 'ارتفاع المغناطيس', 'mm', 1), rd('state', 'الحالة')],
  init: () => ({ T: 300, h: 0, vh: 0, spin: 0, path: [300] }),
  step: (s, v, dt) => { const d = N(v, 'T') - s.T; s.T += Math.sign(d) * Math.min(Math.abs(d), 26 * dt * (Math.abs(s.T - TC) < 6 ? 0.25 : 1)); const g = goal(s, v), h = Math.min(dt, 0.03); s.vh += ((g - s.h) * 60 - s.vh * 6) * h; s.h += s.vh * h; if (s.h < 0) { s.h = 0; s.vh = 0; } if (s.h > 1) s.spin += dt * 0.7; if (Math.abs(s.path[s.path.length - 1] - s.T) > 1) s.path.push(s.T); if (s.path.length > 700) s.path.shift(); },
  read: (s) => ({ T: s.T, C: s.T - 273.15, R: resist(s.T), h: s.h, state: s.T < TC ? 'فائق التوصيل' : 'موصل عادي' }),
  Scene,
  views: [cam('المشهد كامل', [0, 3.4, 8.2], [0, 1.1, 0]), cam('المغناطيس الطافي', [-0.6, 1.9, 3.2], [-1.5, 1.1, 0]), cam('المنحنى', [1.7, 2.0, 4.0], [2.1, 1.6, -0.5])],
  record: ['T', 'R', 'B', 'm', 'h'],
  graphs: [{ title: 'المقاومة مع الحرارة', x: 'T', y: 'R', xLabel: 'الحرارة (K)', yLabel: 'المقاومة (mΩ)', xRange: [70, 300], theory: (x) => resist(x) }, { title: 'الارتفاع مع كتلة المغناطيس', x: 'm', y: 'h', xLabel: 'الكتلة (g)', yLabel: 'الارتفاع (mm)' }],
  missions: [
    task('zero', 'مقاومة صفر', 'برّد القرص حتى تختفي مقاومته تماماً.', 'ليست صغيرة، بل صفر. تيار في حلقة فائقة التوصيل يستمر سنوات بلا بطارية.', ({ s }) => resist(s.T) === 0),
    task('float', 'أعلى طفو', 'اجعل المغناطيس يطفو على ارتفاع يزيد على 20 mm.', 'القرص يولّد تيارات سطحية تطرد المجال من داخله وتدفع المغناطيس إلى أعلى.', ({ s }) => s.h > 20),
    task('edge', 'على الحافة', 'سجّل ثلاث قراءات للمقاومة بين 85 و100 K.', 'التحول يحدث خلال درجات قليلة حول 92 K، لا تدريجياً.', ({ rows }) => new Set(rows.filter((q) => Number(q.T) >= 85 && Number(q.T) <= 100).map((q) => Math.round(Number(q.T)))).size >= 3),
  ],
  learn: [
    say('الحرارة الحرجة', 'تحت حرارة معينة تفقد بعض المواد مقاومتها كلها. الزئبق عند 4.2 K اكتُشف سنة 1911، وYBCO عند 92 K فيكفيه النيتروجين السائل الرخيص.'),
    say('أثر مايسنر', 'الموصل الفائق يطرد المجال المغناطيسي من داخله. هذا يميّزه عن موصل مثالي عادي.'),
    say('أزواج كوبر', 'في الموصلات الفائقة التقليدية ترتبط الإلكترونات أزواجاً بمساعدة اهتزاز الذرات، فتتحرك معاً بلا تصادم. أما YBCO فتفسيره الكامل ما زال سؤالاً مفتوحاً.'),
    say('الاستعمالات', 'مغانط أجهزة الرنين المغناطيسي، ومسرّع الجسيمات في سيرن، وقطار ياباني تجريبي بلغ 603 km/h.'),
  ],
  quiz: [
    ask('ماذا يحدث للمقاومة تحت الحرارة الحرجة؟', 'تصير صفراً', ['تنتصف', 'تتضاعف', 'تبقى ثابتة'], 'تختفي فجأة.'),
    ask('لماذا يطفو المغناطيس؟', 'القرص يطرد مجاله المغناطيسي', ['بخار النيتروجين يرفعه', 'القرص صار مغناطيساً دائماً', 'خفّت كتلته'], 'أثر مايسنر.'),
    ask('كم 77 K بالسيلسيوس؟', '−196', ['77', '−77', '−273'], '77 − 273.'),
    ask('ما ميزة YBCO على الزئبق؟', 'يكفيه تبريد بالنيتروجين السائل', ['أنه فلز', 'أنه سائل', 'أنه أرخص من الماء'], 'الزئبق يحتاج إلى هيليوم سائل.'),
    ask('أين تُستعمل المغانط فائقة التوصيل في المستشفى؟', 'جهاز الرنين المغناطيسي', ['ميزان الحرارة', 'السمّاعة', 'جهاز الضغط'], 'تعطي مجالاً قوياً ثابتاً من غير فقد طاقة.'),
  ],
  note: 'الارتفاع محسوب لقرص واسع مثالي، وهو في التجربة الحقيقية أقل عادة.',
});
