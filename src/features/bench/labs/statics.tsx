import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Arrow, LiveLine, LiveRibbon, Stand, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte, metal, plastic, woodMat } from '../kit/materials';
import { coulomb, field, leaves, rub, SERIES, sparks } from '../models/applied';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const ROD: [string, string][] = [['مطاط', 'قضيب مطاط'], ['زجاج', 'قضيب زجاج'], ['بوليستر', 'قضيب بلاستيك']];
const CLOTH: [string, string][] = [['صوف', 'قطعة صوف'], ['حرير', 'قطعة حرير'], ['فرو القطة', 'فرو'], ['ورق', 'ورق']];
const SCALE = 0.11; // scene units per cm
interface S { q: number; rubs: number; t: number; phase: number; sparked: boolean; seen: Set<string> }
const pair = (v: Values) => rub(T(v, 'rod'), T(v, 'cloth'));
const qA = (s: S) => s.q, qB = (v: Values) => N(v, 'q2');
const dCm = (v: Values) => N(v, 'd');
const force = (s: S, v: Values) => coulomb(qA(s), qB(v), dCm(v));

function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, s = sim.s, d = dCm(v) * SCALE, q1 = qA(s), q2 = qB(v), F = force(s, v), rod = useRef<THREE.Group>(null);
  const ball = useGeo(() => new THREE.SphereGeometry(0.22, 24, 16), []), bit = useGeo(() => new THREE.BoxGeometry(0.07, 0.015, 0.05), []);
  useFrame(() => { if (rod.current) { const k = Math.max(0, 1 - (s.t - s.phase) * 1.4); rod.current.position.x = -2.9 + Math.sin((s.t - s.phase) * 22) * 0.22 * k; } });
  const lines = useMemo(() => Array.from({ length: 16 }, (_, i) => i), []);
  const trace = (i: number, o: Float32Array) => {
    const a = (i / 16) * 6.283, p = new THREE.Vector2(-d / 2 + Math.cos(a) * 0.26, Math.sin(a) * 0.26), A = new THREE.Vector2(-d / 2, 0), B = new THREE.Vector2(d / 2, 0);
    const sgn = q1 >= 0 ? 1 : -1; let k = 0;
    for (let n = 0; n < 150; n++) {
      const ra = p.clone().sub(A), rb = p.clone().sub(B), la = Math.max(0.12, ra.length()), lb = Math.max(0.12, rb.length());
      const ex = (q1 * ra.x) / la ** 3 + (q2 * rb.x) / lb ** 3, ey = (q1 * ra.y) / la ** 3 + (q2 * rb.y) / lb ** 3;
      const m = Math.hypot(ex, ey) || 1; p.x += (sgn * ex * 0.07) / m; p.y += (sgn * ey * 0.07) / m;
      o[k * 3] = p.x; o[k * 3 + 1] = p.y + 1.25; o[k * 3 + 2] = 0; k++;
      if (Math.abs(p.x) > 4 || Math.abs(p.y) > 2.6 || p.distanceTo(B) < 0.2) break;
    }
    for (let j = k; j < 150; j++) { o[j * 3] = o[(k - 1) * 3]; o[j * 3 + 1] = o[(k - 1) * 3 + 1]; o[j * 3 + 2] = 0; }
    return Math.max(2, k);
  };
  const ang = leaves(q1);
  return (
    <group>
      <Bench w={10} d={4.5} />
      <group ref={rod} position={[-2.9, 1.5, 0.9]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={plastic(T(v, 'rod') === 'زجاج' ? '#cfe6ee' : T(v, 'rod') === 'مطاط' ? '#2d2f33' : '#d8cdb6', 0.4)}><cylinderGeometry args={[0.1, 0.1, 1.5, 20]} /></mesh>
        <mesh position={[0, -0.3, 0]} material={matte('#b2563f', 0.9)}><boxGeometry args={[0.6, 0.12, 0.45]} /></mesh>
        <Tag at={[0, 0.5, 0]} tone="gold">{`${ROD.find((q) => q[0] === T(v, 'rod'))![1]} ${q1 > 0.5 ? '+' : q1 < -0.5 ? '−' : ''}${Math.abs(q1).toFixed(0)} nC`}</Tag>
      </group>
      <Swarm count={14} r={1} geometry={bit} material={matte('#efe7d4', 0.8)} place={(i, o) => { const pull = Math.min(1, Math.abs(q1) / 12), x = -3.3 + (i % 7) * 0.16, z = 0.6 + Math.floor(i / 7) * 0.2; o.position.set(x + (sim.wall * 0 + i) * 0, 0.02 + pull * (0.9 + Math.sin(sim.wall * 3 + i) * 0.1), z); o.rotation.set(i, sim.wall * pull * 2 + i, 0.3 * i); }} />
      <group position={[0, 0, -0.6]}>
        {[-1, 1].map((k) => { const q = k < 0 ? q1 : q2; return <group key={k} position={[(k * d) / 2, 1.25, 0]}><mesh geometry={ball} material={metal(q > 0 ? '#c8322b' : q < 0 ? '#2f6f9a' : '#9aa6ad', 0.3)} /><Tag at={[0, 0.42, 0]}>{`${q > 0 ? '+' : ''}${q.toFixed(0)} nC`}</Tag><Stand h={1.25} arm={0} position={[0, -1.25, 0]} /></group>; })}
        {v.lines !== false && Math.abs(q1) > 0.4 && lines.map((i) => <LiveRibbon key={i} max={150} width={0.014} color="#8fb6cc" opacity={0.75} fill={(o) => trace(i, o)} />)}
        {Math.abs(F) > 1e-7 && [-1, 1].map((k) => <Arrow key={k} from={() => new THREE.Vector3((k * d) / 2, 1.25, 0.3)} vec={() => new THREE.Vector3(k * Math.sign(F) * Math.min(1.1, 0.25 + Math.abs(F) * 90), 0, 0)} color={F > 0 ? '#c8322b' : '#2f8f4a'} width={0.05} />)}
        <Tag at={[0, 2.15, 0]} tone="gold">{Math.abs(q1) < 0.4 ? 'افرك القضيب أولاً' : F > 0 ? 'تنافر' : 'تجاذب'}</Tag>
        {s.sparked && <LiveLine max={9} width={4} color="#ffd27a" fill={(o) => { for (let i = 0; i < 9; i++) { o[i * 3] = -d / 2 + (d * i) / 8; o[i * 3 + 1] = 1.25 + (i % 2 ? 0.1 : -0.1) * (i && i < 8 ? 1 : 0); o[i * 3 + 2] = 0; } return 9; }} />}
      </group>
      <group position={[3.4, 0, 0.4]}>
        <mesh position={[0, 1.95, 0]} material={metal('#d7c27a', 0.25)}><sphereGeometry args={[0.2, 20, 14]} /></mesh>
        <mesh position={[0, 1.4, 0]} material={metal('#cfd6da', 0.3)}><cylinderGeometry args={[0.035, 0.035, 1.1, 10]} /></mesh>
        <mesh position={[0, 0.95, 0]}><cylinderGeometry args={[0.46, 0.5, 1.0, 28, 1, true]} /><meshPhysicalMaterial color="#dfe6ea" transparent opacity={0.22} roughness={0.08} transmission={0.7} side={THREE.DoubleSide} /></mesh>
        {[-1, 1].map((k) => <mesh key={k} position={[k * 0.02, 0.86, 0]} rotation={[0, 0, (-k * ang * Math.PI) / 180]} material={metal('#e5c76b', 0.2)}><boxGeometry args={[0.055, 0.5, 0.012]} /></mesh>)}
        <mesh position={[0, 0.42, 0]} material={woodMat()}><cylinderGeometry args={[0.52, 0.58, 0.14, 24]} /></mesh>
        <Tag at={[0, 2.35, 0]}>{`مكشاف كهربائي — انفراج ${ang.toFixed(0)}°`}</Tag>
      </group>
    </group>
  );
}
export default defineLab<S>({
  id: 'static-electricity', subject: 'physics', stage: 'bench', reach: 6.5, wide: true, timed: true, autoplay: true,
  title: 'الكهرباء الساكنة', aim: 'افرك، اشحن، وقِس: من يأخذ الإلكترونات؟ وكيف تتغيّر القوة مع المسافة حتى تقفز الشرارة؟',
  params: [pick('rod', 'القضيب', ROD, 'مطاط'), pick('cloth', 'القماش', CLOTH, 'صوف'), rng('q2', 'شحنة الكرة الثانية', -18, 18, 1, 8, 'nC'), rng('d', 'المسافة بين الكرتين', 4, 30, 1, 14, 'cm'), flip('lines', 'أظهر خطوط المجال', true)],
  readings: [rd('q', 'شحنة القضيب', 'nC', 1), rd('F', 'القوة بين الكرتين', 'N', 5), rd('kind', 'نوع القوة'), rd('E', 'المجال عند الكرة الثانية', 'N/C', 0), rd('ang', 'انفراج المكشاف', '°', 0), rd('spark', 'شرارة')],
  init: () => ({ q: 0, rubs: 0, t: 0, phase: -9, sparked: false, seen: new Set() }),
  step: (s, v, dt) => { s.t += dt; if (s.t - s.phase < 1.2) { const g = pair(v); s.q += (g.aCharge * 0.9 - s.q) * Math.min(1, dt * 2.2); } s.sparked = sparks(Math.abs(s.q) + Math.abs(qB(v)), dCm(v)); if (s.sparked) s.seen.add('spark'); },
  read: (s, v) => { const F = force(s, v); return { q: s.q, F: Math.abs(F), kind: Math.abs(s.q) < 0.4 ? 'لا شحنة' : F > 0 ? 'تنافر' : 'تجاذب', E: field(s.q, dCm(v)), ang: leaves(s.q), spark: s.sparked ? 'نعم' : 'لا', d: dCm(v), rod: T(v, 'rod'), cloth: T(v, 'cloth'), rubs: s.rubs }; },
  action: { label: (s) => (s.rubs ? `افرك مرة أخرى (${s.rubs})` : 'افرك القضيب بالقماش'), run: (s, v) => { s.rubs++; s.phase = s.t; const g = pair(v); s.q = Math.max(-18, Math.min(18, s.q * 0.4 + g.aCharge * 0.9 + Math.sign(g.aCharge) * s.rubs * 0.8)); } },
  Scene,
  views: [cam('الطاولة كاملة', [0, 2.6, 9.6], [0, 1.3, 0]), cam('الكرتان', [0, 1.8, 4.6], [0, 1.3, -0.6]), cam('المكشاف', [3.4, 1.9, 3.4], [3.4, 1.4, 0.4])],
  record: ['rod', 'cloth', 'q', 'd', 'F', 'E'],
  graphs: [{ title: 'القوة مع المسافة', x: 'd', y: 'F', xLabel: 'المسافة (cm)', yLabel: 'القوة (N)' }],
  missions: [
    task('glass', 'الزجاج يفقد إلكتروناته', 'افرك قضيب الزجاج بالحرير.', 'الزجاج أعلى في السلسلة الكهروسكونية فيعطي إلكترونات ويصير موجباً، والحرير يأخذها فيصير سالباً. الشحنة لا تُخلق، تنتقل.', ({ s, v }) => T(v, 'rod') === 'زجاج' && s.q > 3),
    task('rubber', 'المطاط يكسب إلكترونات', 'افرك قضيب المطاط بالصوف.', 'العكس تماماً: المطاط يأخذ الإلكترونات فيشحن سالباً. هذه أول تجربة في كل كتاب فيزياء.', ({ s, v }) => T(v, 'rod') === 'مطاط' && s.q < -3),
    task('square', 'التربيع العكسي', 'سجّل القوة عند مسافتين إحداهما ضعف الأخرى.', 'عند مضاعفة المسافة تصير القوة الربع. هذا قانون كولوم، وهو يشبه قانون الجذب العام في شكله.', ({ rows }) => rows.some((a) => rows.some((b) => Math.abs(Number(b.d) - 2 * Number(a.d)) < 0.6 && Number(a.q) === Number(b.q) && Number(a.F) > 0 && Math.abs(Number(a.F) / Number(b.F) - 4) < 0.8))),
    task('leaf', 'المكشاف', 'اشحن القضيب حتى ينفرج المكشاف أكثر من 30°.', 'الورقتان تحملان الشحنة نفسها فتتنافران. انفراجهما مقياس بدائي لكنه حقيقي لمقدار الشحنة.', ({ r }) => Number(r.ang) > 30),
    task('spark', 'الشرارة', 'قرّب الكرتين بشحنة كبيرة حتى يتأين الهواء.', 'ينهار الهواء عند نحو 30 kV لكل سنتيمتر فيصير موصلاً وتقفز الشرارة. البرق هو هذه الظاهرة نفسها بمقياس هائل.', ({ s }) => s.sparked),
  ],
  learn: [
    say('الشحن بالدلك', 'الفرك ينقل إلكترونات من مادة إلى أخرى. السلسلة الكهروسكونية ترتّب المواد حسب ميلها لفقد الإلكترونات.'),
    say('قانون كولوم', 'القوة تتناسب طردياً مع حاصل ضرب الشحنتين وعكسياً مع مربع المسافة.', 'F = k·q₁·q₂ / r²'),
    say('المجال الكهربائي', 'القوة على شحنة اختبار مقدارها واحد. خطوطه تخرج من الموجب وتدخل في السالب.', 'E = k·q / r²'),
    say('الحثّ', 'جسم مشحون يقرّب من موصل متعادل فيزيح شحناته، فينجذب إليه رغم تعادله. ولهذا تلتصق الورقة بالمسطرة.'),
    say('الشرارة والبرق', 'حين يبلغ المجال نحو 3 × 10⁶ فولط لكل متر يتأين الهواء فيوصل فجأة. هذه هي الشرارة، وهذا هو البرق.'),
  ],
  quiz: [
    ask('قضيب مطاط فُرك بالصوف يصبح…', 'سالباً', ['موجباً', 'متعادلاً', 'يعتمد على الحرارة'], 'المطاط يكسب إلكترونات.'),
    ask('إذا ضاعفنا المسافة بين شحنتين، القوة…', 'تصير الربع', ['تصير النصف', 'تتضاعف', 'لا تتغيّر'], 'تربيع عكسي.'),
    ask('إذا ضاعفنا إحدى الشحنتين، القوة…', 'تتضاعف', ['تصير أربعة أمثال', 'تصير النصف', 'لا تتغيّر'], 'علاقة طردية.'),
    ask('لماذا تنفرج ورقتا المكشاف؟', 'لأنهما تحملان شحنة متشابهة فتتنافران', ['بسبب الهواء', 'بسبب الوزن', 'بسبب الحرارة'], 'تنافر متشابه.'),
    ask('ما سبب البرق؟', 'انهيار عزل الهواء تحت مجال هائل', ['احتراق الغيوم', 'انعكاس الشمس', 'الرياح'], 'تفريغ كهربائي.'),
  ],
  note: 'الشحنات بالنانوكولوم والمسافات بالسنتيمتر، والقوة محسوبة بقانون كولوم بدقة.',
});
