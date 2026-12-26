import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Arrow, LiveRibbon, Tag } from '../kit/props';
import { metal, plastic } from '../kit/materials';
import { clouds, earth, halo } from '../kit/planets';
import { ask, B, cam, flip, N, rd, rng, say, task } from '../kit/short';
import { circularSpeed, coast, EARTH, orbitOf } from '../models/modern';

const U = 1.6 / EARTH.R; // Earth drawn 1.6 across the radius
interface S { x: number; y: number; vx: number; vy: number; t: number; going: boolean; end: '' | 'سقط على الأرض' | 'أفلت من الأرض'; path: number[]; swept: number; laps: number; ang: number }
const r0 = (v: Values) => EARTH.R + N(v, 'alt');
const start = (v: Values): S => ({ x: r0(v), y: 0, vx: 0, vy: N(v, 'speed'), t: 0, going: true, end: '', path: [], swept: 0, laps: 0, ang: 0 });

function Scene({ sim }: { sim: Sim<S> }) {
  const globe = useRef<THREE.Mesh>(null), sky = useRef<THREE.Mesh>(null), sat = useRef<THREE.Group>(null), map = useMemo(() => earth(), []), cl = useMemo(() => clouds(), []), hl = useMemo(() => halo(), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => { const a = (sim.s.t / 86164) * Math.PI * 2; if (globe.current) globe.current.rotation.y = a; if (sky.current) sky.current.rotation.y = a * 1.04; at.set(sim.s.x * U, 0, -sim.s.y * U); if (sat.current) { sat.current.position.copy(at); sat.current.rotation.y = Math.atan2(sim.s.vy, sim.s.vx); } });
  return (
    <group>
      <group rotation={[0.41, 0, 0]}>
        <mesh ref={globe}><sphereGeometry args={[1.6, 96, 64]} /><meshStandardMaterial map={map} roughness={0.75} /></mesh>
        <mesh ref={sky}><sphereGeometry args={[1.622, 64, 48]} /><meshStandardMaterial map={cl} transparent depthWrite={false} roughness={1} /></mesh>
      </group>
      <sprite scale={4.35} renderOrder={-1}><spriteMaterial map={hl} color="#4f9ddf" transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <LiveRibbon max={1400} width={0.03} opacity={0.95} color="#e8a33a" fill={(a) => { const p = sim.s.path, n = Math.min(1399, p.length / 2); for (let i = 0; i < n; i++) { a[i * 3] = p[i * 2] * U; a[i * 3 + 1] = 0; a[i * 3 + 2] = -p[i * 2 + 1] * U; } a[n * 3] = at.x; a[n * 3 + 1] = 0; a[n * 3 + 2] = at.z; return n + 1; }} />
      {B(sim.v, 'plan') && <LiveRibbon max={240} width={0.014} additive opacity={0.5} color="#7fd0ff" fill={(a) => {
        const s = sim.s, q = orbitOf(s.x, s.y, s.vx, s.vy), mu = EARTH.mu, k = s.x * s.vx + s.y * s.vy, v2 = q.v * q.v, ex = ((v2 - mu / q.r) * s.x - k * s.vx) / mu, ey = ((v2 - mu / q.r) * s.y - k * s.vy) / mu, w = Math.atan2(ey, ex), p = q.peri * (1 + q.e), lim = q.e >= 1 ? Math.acos(-1 / q.e) * 0.93 : Math.PI; let n = 0;
        for (let i = 0; i < 240; i++) { const f = -lim + (i / 239) * 2 * lim, r = p / (1 + q.e * Math.cos(f)); if (r * U > 26) continue; a[n * 3] = r * Math.cos(f + w) * U; a[n * 3 + 1] = 0; a[n * 3 + 2] = -r * Math.sin(f + w) * U; n++; } return n; }} />}
      <group ref={sat} scale={0.75}>
        <mesh castShadow material={metal('#d8b45c', 0.35)}><boxGeometry args={[0.16, 0.13, 0.13]} /></mesh>
        {[-1, 1].map((k) => <mesh key={k} position={[0, 0, k * 0.24]} material={plastic('#24508a', 0.25)}><boxGeometry args={[0.13, 0.01, 0.32]} /></mesh>)}
        <mesh position={[0.1, 0.05, 0]} rotation={[0, 0, -0.9]} material={metal('#e5e9eb', 0.2)}><coneGeometry args={[0.06, 0.05, 20, 1, true]} /></mesh>
      </group>
      {B(sim.v, 'arrows') && <><Arrow from={() => at.clone()} vec={() => new THREE.Vector3(sim.s.vx, 0, -sim.s.vy).multiplyScalar(0.11)} color="#4aa3e0" /><Arrow from={() => at.clone()} vec={() => at.clone().multiplyScalar(-1).normalize().multiplyScalar(0.9 * (EARTH.R / Math.hypot(sim.s.x, sim.s.y)) ** 2)} color="#e0482a" /></>}
      {sim.s.end && <Tag at={[0, 2.3, 0]} tone={sim.s.end === 'سقط على الأرض' ? 'red' : 'gold'}>{sim.s.end}</Tag>}
    </group>
  );
}
export default defineLab<S>({
  id: 'orbital-mechanics', subject: 'physics', stage: 'space', reach: 9, wide: true, timed: true, speeds: [0.5, 1, 4, 16],
  title: 'المدارات', aim: 'أطلق قمراً صناعياً بسرعة تختارها: هل يسقط، أم يدور، أم يفلت من الأرض؟',
  params: [
    rng('alt', 'ارتفاع الإطلاق', 200, 36000, 50, 1000, 'km', { restarts: true }), rng('speed', 'السرعة الأفقية', 1, 12, 0.01, 7.35, 'km/s', { restarts: true }),
    rng('boost', 'قوة دفعة المحرك', -1.5, 3, 0.05, 0.5, 'km/s', { hint: 'الموجبة في اتجاه الحركة والسالبة عكسه.' }), flip('plan', 'المدار المتوقع', true), flip('arrows', 'السرعة والجاذبية', true),
  ],
  readings: [rd('v', 'السرعة', 'km/s'), rd('h', 'الارتفاع', 'km', 0), rd('e', 'التفلطح e', '', 3), rd('peri', 'أدنى ارتفاع', 'km', 0), rd('apo', 'أعلى ارتفاع', 'km', 0), rd('T', 'زمن الدورة', 'h')],
  init: start,
  step: (s, _, dt) => {
    if (!s.going) return; let left = dt * 900;
    while (left > 0) { const r = Math.hypot(s.x, s.y), h = Math.min(left, Math.max(1, Math.min(60, 0.01 * Math.sqrt(r ** 3 / EARTH.mu)))), a0 = Math.atan2(s.y, s.x); left -= h; coast(s, h); s.t += h; let d = Math.atan2(s.y, s.x) - a0; if (d < -Math.PI) d += 2 * Math.PI; s.ang += d; if (Math.hypot(s.x, s.y) < EARTH.R) { s.going = false; s.end = 'سقط على الأرض'; break; } if (Math.hypot(s.x, s.y) > 240000) { s.going = false; s.end = 'أفلت من الأرض'; break; } }
    s.laps = Math.floor(s.ang / (2 * Math.PI)); const p = s.path, n = p.length; if (!n || Math.hypot(p[n - 2] - s.x, p[n - 1] - s.y) > 110) { p.push(s.x, s.y); if (p.length > 2700) p.splice(0, 2); }
  },
  read: (s, v) => { const q = orbitOf(s.x, s.y, s.vx, s.vy), esc = q.e >= 1; return { v: q.v, h: q.r - EARTH.R, e: q.e, peri: q.peri - EARTH.R, apo: esc ? 'لا نهاية' : q.apo - EARTH.R, T: esc ? 'لا يعود' : q.T / 3600, a3: esc ? 0 : (q.a / 10000) ** 3, T2: esc ? 0 : (q.T / 3600) ** 2, circ: circularSpeed(r0(v)), laps: s.laps }; },
  action: { label: (_, v) => `شغّل المحرك (${N(v, 'boost') > 0 ? '+' : ''}${N(v, 'boost').toFixed(2)} km/s)`, run: (s, v) => { const u = Math.hypot(s.vx, s.vy), k = (u + N(v, 'boost')) / u; s.vx *= k; s.vy *= k; } },
  Scene,
  views: [cam('الأرض ومداره', [0, 7.6, 8.8], [0, 0, 0]), cam('من فوق القطب', [0, 13, 0.1], [0, 0, 0]), cam('قريب من الأرض', [2.6, 1.6, 3.6], [0, 0, 0]), cam('مشهد بعيد', [0, 22, 20], [0, 0, 0])],
  record: ['alt', 'speed', 'e', 'peri', 'apo', 'T'],
  graphs: [{ title: 'قانون كبلر الثالث', x: 'a3', y: 'T2', xLabel: 'مكعب نصف المحور (10⁴ km)³', yLabel: 'مربع زمن الدورة (h²)', theory: (x) => (4 * Math.PI ** 2 * x * 1e12) / EARTH.mu / 3600 ** 2 }],
  missions: [
    task('round', 'مدار دائري', 'اجعل المدار دائرياً (e أقل من 0.01) وأكمل دورة واحدة.', 'لكل ارتفاع سرعة واحدة تجعل المدار دائرة، وتقل كلما ارتفعنا.', ({ s, r }) => Number(r.e) < 0.01 && s.laps >= 1),
    task('geo', 'قمر البث التلفزيوني', 'اصنع مداراً دائرياً دورته يوم كامل: 23.9 ساعة تقريباً.', 'على ارتفاع نحو 35,800 km يدور القمر مع الأرض، فيبدو ثابتاً في السماء ولا نحرّك صحن الاستقبال.', ({ r }) => Number(r.e) < 0.02 && Math.abs(Number(r.T) - 23.93) < 0.25),
    task('escape', 'سرعة الإفلات', 'أطلق القمر بأقل سرعة تجعله لا يعود (e بين 1 و1.06).', 'سرعة الإفلات تساوي سرعة المدار الدائري مضروبة في جذر 2.', ({ r }) => Number(r.e) >= 1 && Number(r.e) < 1.06),
    task('burn', 'غيّر المدار بدفعة', 'ابدأ من مدار ثم استعمل المحرك لترفع أعلى نقطة إلى أكثر من 10,000 km مع بقاء أدناها فوق 200 km.', 'الدفعة عند نقطة ترفع الطرف المقابل من المدار. هكذا تنتقل الأقمار إلى مداراتها العليا.', ({ r, v }) => N(v, 'alt') < 5000 && N(v, 'speed') < 8.6 && Number(r.apo) > 10000 && Number(r.peri) > 200),
  ],
  learn: [
    say('الدوران سقوط مستمر', 'القمر الصناعي يسقط نحو الأرض طوال الوقت، لكنه يتحرك جانبياً بسرعة تجعل سطح الأرض ينحني بعيداً عنه بالمقدار نفسه.'),
    say('سرعة المدار', 'الجاذبية هي القوة المركزية.', 'v = √(G M / r)'),
    say('قوانين كبلر', 'المدار قطع ناقص، والقمر يسرع حين يقترب ويبطئ حين يبتعد، ومربع الزمن يتناسب مع مكعب نصف المحور.', 'T² = 4π² a³ / G M'),
    say('سرعة الإفلات', 'السرعة التي تجعل طاقة الحركة تساوي طاقة الجذب. من سطح الأرض 11.2 km/s.', 'v = √(2 G M / r)'),
  ],
  quiz: [
    ask('لماذا يطفو رواد المحطة الفضائية؟', 'لأنهم يسقطون مع المحطة بالتسارع نفسه', ['لعدم وجود جاذبية هناك', 'لأنهم خارج الهواء', 'بسبب دوران الأرض'], 'الجاذبية على ارتفاع 400 km نحو 89% من قيمتها على السطح.'),
    ask('أين يكون القمر أسرع في مداره البيضاوي؟', 'في أقرب نقطة إلى الأرض', ['في أبعد نقطة', 'سرعته ثابتة', 'في المنتصف'], 'قانون كبلر الثاني.'),
    ask('قمر على ارتفاع أعلى. كيف سرعته؟', 'أبطأ', ['أسرع', 'نفسها', 'تعتمد على كتلته'], 'v = √(GM/r).'),
    ask('هل تعتمد سرعة المدار على كتلة القمر؟', 'لا', ['نعم، الأثقل أسرع', 'نعم، الأخف أسرع', 'فقط للأقمار الكبيرة'], 'تختصر الكتلة من طرفي المعادلة.'),
    ask('صار نصف قطر المدار أربعة أمثاله. كم مرة يطول زمن الدورة؟', '8', ['4', '16', '2'], '4 مرفوعة إلى 3/2.'),
  ],
  note: 'الأرض والمدار بالمقياس نفسه. القمر الصناعي مكبّر جداً ليُرى، ومقاومة الهواء غير محسوبة.',
});
