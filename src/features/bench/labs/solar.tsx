import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte } from '../kit/materials';
import { earth, clouds, halo, planet, type PlanetName } from '../kit/planets';
import { ask, B, cam, dice, flip, N, pick, rd, rng, say, T, task } from '../kit/short';
import { kepler, PLANETS } from '../models/cosmos';

type Id = (typeof PLANETS)[number][0];
interface S { yr: number; turns: number; ang: number; seen: Id[] }
const row = (id: string) => PLANETS.find((p) => p[0] === id)!, IDX = (id: string) => PLANETS.findIndex((p) => p[0] === id);
const COL: Record<Id, string> = { mercury: '#a99c90', venus: '#e6c07a', earth: '#4aa3e0', mars: '#d8643a', jupiter: '#d9b48a', saturn: '#e6d09a', uranus: '#8fd8dc', neptune: '#4a72e0' };
const DAY: Record<Id, number> = { mercury: 1407.6, venus: 5832.5, earth: 23.93, mars: 24.62, jupiter: 9.93, saturn: 10.66, uranus: 17.24, neptune: 16.11 };
/** Two layouts: distances squeezed so all orbits fit, or true to scale. */
const far = (a: number, real: boolean) => (real ? a * 0.3 : 1.55 * a ** 0.5), big = (R: number) => 0.1 + 0.42 * (R / 69911) ** 0.55;
const where = (v: Values, id: Id, yr: number, o: THREE.Vector3) => { const p = row(id), [x, y] = kepler(p[2], p[6], p[3], yr + IDX(id) * 0.37 * p[3]), k = far(p[2], B(v, 'real')) / p[2], i = (p[8] * Math.PI) / 180; return o.set(x * k, y * k * Math.sin(i), -y * k * Math.cos(i)); };

function Planet({ sim, id }: { sim: Sim<S>; id: Id }) {
  const p = row(id), map = useMemo(() => (id === 'earth' ? earth() : planet(id as PlanetName)), [id]), cl = useMemo(() => (id === 'earth' ? clouds() : null), [id]), g = useRef<THREE.Group>(null), spin = useRef<THREE.Group>(null), picked = T(sim.v, 'who') === id;
  const ring = useGeo(() => { const q = new THREE.RingGeometry(1.35, 2.3, 96, 6), a = q.attributes.position, c: number[] = []; for (let i = 0; i < a.count; i++) { const r = Math.hypot(a.getX(i), a.getY(i)), gap = Math.abs(r - 1.98) < 0.09 ? 0.12 : 1, k = (0.62 + 0.3 * Math.sin(r * 23)) * gap; c.push(0.92 * k, 0.82 * k, 0.62 * k); } q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return q; }, []);
  useFrame((_, dt) => { const r = big(p[4]) * (B(sim.v, 'real') ? 0.55 : 1); if (g.current) { where(sim.v, id, sim.s.yr, g.current.position); g.current.scale.setScalar(r); } if (spin.current) spin.current.rotation.y += ((dt * 9) / Math.max(5, DAY[id])) * (id === 'venus' ? -1 : 1); });
  return (
    <group ref={g}><group rotation={[0, 0, (-p[7] * Math.PI) / 180]}><group ref={spin}><mesh castShadow><sphereGeometry args={[1, 48, 32]} /><meshStandardMaterial map={map} roughness={0.85} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.08} /></mesh>{cl && <mesh scale={1.015}><sphereGeometry args={[1, 48, 32]} /><meshStandardMaterial map={cl} alphaMap={cl} transparent depthWrite={false} opacity={0.8} /></mesh>}</group>{id === 'saturn' && <mesh geometry={ring} rotation={[-Math.PI / 2, 0, 0]}><meshBasicMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.92} /></mesh>}</group>
      <Tag at={[0, 1.9, 0]} tone={picked ? 'gold' : undefined}>{p[1]}</Tag></group>
  );
}
function Scene({ sim }: { sim: Sim<S> }) {
  const sun = useMemo(() => planet('sun'), []), hl = useMemo(() => halo(), []), tmp = useMemo(() => new THREE.Vector3(), []), belt = useMemo(() => { const r = dice(9); return Array.from({ length: 420 }, () => [2.15 + r() * 1.1, r() * 6.283, (r() - 0.5) * 0.12, 0.4 + r()]); }, []), sky = useMemo(() => { const r = dice(4); return Array.from({ length: 500 }, () => { const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u); return [Math.cos(a) * w * 45, u * 45, Math.sin(a) * w * 45, r()]; }); }, []), body = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (body.current) body.current.rotation.y += dt * 0.08; });
  const who = T(sim.v, 'who') as Id, P = row(who)[3];
  return (
    <group>
      <Swarm count={500} r={0.06} detail={6} material={glow('#ffffff', 1)} place={(i, o, c) => { const p = sky[i]; o.position.set(p[0], p[1], p[2]); o.scale.setScalar(0.25 + p[3] ** 4 * 1.1); c.set(p[3] > 0.7 ? '#cfe0ff' : '#ffe6c8'); }} />
      <mesh ref={body} scale={B(sim.v, 'real') ? 0.07 : 0.52}><sphereGeometry args={[1, 64, 40]} /><meshBasicMaterial map={sun} toneMapped={false} /></mesh><sprite scale={B(sim.v, 'real') ? 0.6 : 2.9}><spriteMaterial map={hl} color="#ffb14d" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite><pointLight intensity={26} decay={0.6} color="#fff1dc" />
      {PLANETS.map((p) => <LiveRibbon key={p[0]} max={181} width={p[0] === who ? 0.03 : 0.013} color={p[0] === who ? '#ffd27a' : COL[p[0]]} opacity={p[0] === who ? 0.95 : 0.42} fill={(a) => { for (let i = 0; i <= 180; i++) { where(sim.v, p[0], (i / 180) * p[3], tmp); a[i * 3] = tmp.x; a[i * 3 + 1] = tmp.y; a[i * 3 + 2] = tmp.z; } return 181; }} />)}
      <Swarm count={420} r={0.018} detail={5} material={matte('#9a9088', 0.9)} place={(i, o) => { const b = belt[i], d = far(b[0], B(sim.v, 'real')), a = b[1] + (sim.s.yr * 6.283) / b[0] ** 1.5; o.position.set(Math.cos(a) * d, b[2], -Math.sin(a) * d); o.scale.setScalar(b[3]); }} />
      {B(sim.v, 'areas') && [0, 1, 2].map((k) => <LiveRibbon key={k} max={3} width={0.05} color="#5fe0a0" additive fill={(a) => { const t = P * (k / 3), q = where(sim.v, who, sim.s.yr - t * 0.12, tmp); a.set([0, 0, 0, q.x, q.y, q.z, q.x, q.y, q.z]); return 3; }} />)}
      {PLANETS.map((p) => <Planet key={p[0]} sim={sim} id={p[0]} />)}
    </group>
  );
}
export default defineLab<S>({
  id: 'solar-system', subject: 'earth', stage: 'space', reach: 9, wide: true, timed: true, autoplay: true, speeds: [0.25, 1, 5, 20],
  title: 'المجموعة الشمسية', aim: 'سرّع الزمن، وزِن نفسك على كل كوكب، واكتشف القانون الذي يربط مداراتها.',
  params: [
    pick('who', 'الكوكب', PLANETS.map((p) => [p[0], p[1], COL[p[0]]]), 'earth'), rng('kg', 'كتلتك', 20, 120, 1, 55, 'kg'), flip('real', 'المسافات بمقياسها الحقيقي', false, { hint: 'تتجمع الكواكب الصخرية قرب الشمس ويبتعد نبتون كثيراً.' }), flip('areas', 'خطوط إلى الشمس', false),
  ],
  readings: [rd('yr', 'مرّ من الزمن', 'سنة'), rd('a', 'بُعده عن الشمس', 'AU'), rd('P', 'سنته', 'سنة أرضية', 2), rd('day', 'دورته حول نفسه', 'ساعة', 1), rd('W', 'وزنك عليه', 'N', 0), rd('v', 'سرعته', 'km/s', 1), rd('light', 'ضوء الشمس يصله بعد', 'min', 1)],
  init: () => ({ yr: 0, turns: 0, ang: 0, seen: [] }),
  step: (s, v, dt) => { s.yr += dt * 0.12; const w = T(v, 'who') as Id; if (!s.seen.includes(w)) s.seen.push(w); },
  read: (s, v) => { const p = row(T(v, 'who')), [x, y] = kepler(p[2], p[6], p[3], s.yr + IDX(p[0]) * 0.37 * p[3]), r = Math.hypot(x, y); return { yr: s.yr, a: r, P: p[3], day: DAY[p[0]], W: N(v, 'kg') * p[5], v: 29.785 * Math.sqrt(2 / r - 1 / p[2]), light: r * 8.317, a3: p[2] ** 3, P2: p[3] ** 2, name: p[1], g: p[5], sma: p[2] }; },
  Scene,
  views: [cam('من أعلى مائلة', [0, 7.2, 13.5], [0, 0, 0]), cam('الكواكب الصخرية', [0, 2.4, 4.6], [0, 0, 0]), cam('من فوق تماماً', [0, 17, 0.6], [0, 0, 0])],
  record: ['name', 'sma', 'P', 'g', 'W'],
  graphs: [{ title: 'قانون كبلر الثالث', x: 'a3', y: 'P2', xLabel: 'a³ (AU³)', yLabel: 'P² (سنة²)', theory: (x) => x }],
  missions: [
    task('weigh', 'أين أنت أخف؟', 'سجّل وزنك على ثلاثة كواكب.', 'كتلتك واحدة في كل مكان، والذي يتغيّر هو شد الكوكب لك.', ({ rows }) => new Set(rows.map((r) => r.name)).size >= 3),
    task('kepler', 'قانون كبلر', 'سجّل أربعة كواكب وافتح الرسم: هل تقع على خط واحد؟', 'مربع السنة يساوي مكعب البعد لكل ما يدور حول الشمس. منه نعرف سنة أي كوكب من بُعده.', ({ rows }) => new Set(rows.map((r) => r.name)).size >= 4),
    task('scale', 'الفراغ الهائل', 'شغّل المقياس الحقيقي للمسافات واختر نبتون.', 'يبعد 30 مرة قدر بُعد الأرض، ويحتاج ضوء الشمس إلى أكثر من أربع ساعات ليصله.', ({ v }) => B(v, 'real') && v.who === 'neptune'),
    task('year', 'سنة المريخ', 'اختر المريخ واترك الزمن حتى يتم دورة (1.88 سنة).', 'لو عشت هناك لكان عمرك نصف عمرك تقريباً، بالسنوات المريخية.', ({ s, v }) => v.who === 'mars' && s.yr > 1.88),
  ],
  learn: [
    say('مدارات إهليلجية', 'كل كوكب يدور في قطع ناقص تقع الشمس في إحدى بؤرتيه. معظمها قريب من الدائرة، وعطارد أشدها استطالة.'),
    say('الأقرب أسرع', 'كلما اقترب الكوكب من الشمس زادت سرعته.', 'P² = a³'),
    say('الفصول', 'سببها ميل محور الأرض 23.4°، لا بُعدها عن الشمس. في الحقيقة نكون أقرب إليها في كانون الثاني.'),
    say('عائلتان', 'أربعة كواكب صخرية صغيرة قريبة، وأربعة عملاقة بعيدة من غاز وجليد، وبينهما حزام الكويكبات.'),
    say('غرائب', 'يوم الزهرة أطول من سنتها، وأورانوس يدور مستلقياً على جنبه.'),
  ],
  quiz: [
    ask('ما سبب فصول السنة على الأرض؟', 'ميل محورها', ['تغيّر بُعدها عن الشمس', 'دوران القمر', 'سرعة دورانها حول نفسها'], '23.4 درجة.'),
    ask('كوكب بُعده 4 AU. كم سنته؟', '8 سنوات', ['4 سنوات', '16 سنة', '2 سنة'], '√(4³) = 8.'),
    ask('أي الكواكب أشد حرارة؟', 'الزهرة', ['عطارد', 'المريخ', 'المشتري'], 'غلافها من ثاني أكسيد الكربون يحبس الحرارة عند نحو 465 °C.'),
    ask('كتلتك 60 kg على الأرض. كم تكون على المريخ؟', '60 kg', ['23 kg', '37 kg', '160 kg'], 'الكتلة ثابتة، والوزن هو الذي يصير نحو 223 N.'),
    ask('كم يستغرق ضوء الشمس ليصلنا؟', '8.3 دقيقة', ['ثانية واحدة', 'ساعة', 'يوماً'], '150 مليون كيلومتر.'),
  ],
  note: 'أحجام الكواكب مكبّرة كثيراً ومضغوطة لتظهر كلها. حركتها محسوبة بمعادلة كبلر، ومواقعها الابتدائية ليست مواقع اليوم.',
});
