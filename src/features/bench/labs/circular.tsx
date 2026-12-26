import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Arrow, LiveRibbon, Meter, Tag } from '../kit/props';
import { matte, metal, plastic } from '../kit/materials';
import { ask, B, cam, flip, N, rd, rng, say, task } from '../kit/short';

interface S { a: number; cut: boolean; snapped: boolean; x: number; z: number; vx: number; vz: number; trail: number[]; turns: number }
const Y = 0.62, SC = 2; // two units to the metre
const MAXT = 60; // the string breaks above 60 N
const force = (v: Record<string, unknown>) => ((v.m as number) * (v.speed as number) ** 2) / (v.r as number);

function Scene({ sim }: { sim: Sim<S> }) {
  const ball = useRef<THREE.Group>(null), p = useMemo(() => new THREE.Vector3(), []), q = useMemo(() => new THREE.Vector3(), []);
  const R = 0.12 + 0.09 * Math.cbrt(N(sim.v, 'm'));
  useFrame(() => { ball.current?.position.set(sim.s.x * SC, Y + R, sim.s.z * SC); });
  const steel = metal('#c7ccd0', 0.22), free = () => sim.s.cut;
  return (
    <group>
      <Bench w={12} d={9} />
      <mesh position={[0, Y / 2 - 0.02, 0]} receiveShadow castShadow material={plastic('#e8e9e4', 0.25)}><cylinderGeometry args={[4.1, 4.2, Y, 96]} /></mesh>
      <mesh position={[0, Y - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={matte('#26333a', 0.6)}><ringGeometry args={[4.02, 4.1, 96]} /></mesh>
      {[0.5, 1, 1.5, 2].map((r) => <mesh key={r} position={[0, Y + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r * SC - 0.008, r * SC + 0.008, 96]} /><meshBasicMaterial color="#9aa8ab" /></mesh>)}
      <mesh position={[0, Y + 0.12, 0]} castShadow material={steel}><cylinderGeometry args={[0.07, 0.09, 0.24, 28]} /></mesh>
      <group ref={ball}><mesh castShadow material={metal('#b0532f', 0.3)}><sphereGeometry args={[R, 36, 24]} /></mesh></group>
      <LiveRibbon max={2} width={0.03} color="#c9a24a" fill={(a) => { if (free()) return 0; a.set([0, Y + R, 0, sim.s.x * SC, Y + R, sim.s.z * SC]); return 2; }} />
      <LiveRibbon max={240} width={0.05} opacity={0.5} color="#c8742f" fill={(a) => { const t = sim.s.trail, n = t.length / 2; for (let i = 0; i < n; i++) { a[i * 3] = t[i * 2] * SC; a[i * 3 + 1] = Y + 0.015; a[i * 3 + 2] = t[i * 2 + 1] * SC; } return n; }} />
      {B(sim.v, 'arrows') && <>
        <Arrow color="#1f6fb0" width={0.035} from={() => p.set(sim.s.x * SC, Y + R, sim.s.z * SC)} vec={() => q.set(sim.s.vx, 0, sim.s.vz).multiplyScalar(0.28)} />
        <Arrow color="#c8322b" width={0.035} from={() => p.set(sim.s.x * SC, Y + R, sim.s.z * SC)} vec={() => (free() ? q.set(0, 0, 0) : q.set(-Math.cos(sim.s.a), 0, -Math.sin(sim.s.a)).multiplyScalar(0.35 + Math.min(1.4, force(sim.v) * 0.05)))} />
      </>}
      <Meter position={[-4.9, 0, 2.9]} rotation={[0, 0.5, 0]} lines={() => [free() ? '0.0' : force(sim.v).toFixed(1), 'N  الشد في الخيط']} />
      {sim.s.snapped && <Tag at={[0, 1.5, 0]} tone="red">انقطع الخيط: يتحمّل 60 N</Tag>}
    </group>
  );
}

export default defineLab<S>({
  id: 'circular-motion', subject: 'physics', stage: 'bench', reach: 6, timed: true, speeds: [0.1, 0.25, 0.5, 1],
  title: 'الحركة الدائرية', aim: 'قِس القوة التي تُبقي الكرة على دائرة، ثم اقطع الخيط وتوقّع أين تذهب.',
  params: [
    rng('m', 'كتلة الكرة', 0.2, 3, 0.1, 1, 'kg'), rng('r', 'نصف القطر', 0.5, 1.9, 0.1, 1.2, 'm', { restarts: true }), rng('speed', 'السرعة', 1, 9, 0.1, 4, 'm/s', { restarts: true }),
    flip('arrows', 'إظهار السرعة والقوة', true, { hint: 'الأزرق سرعة والأحمر قوة مركزية.' }),
  ],
  readings: [rd('F', 'القوة المركزية', 'N', 1), rd('acc', 'التسارع المركزي', 'm/s²', 1), rd('period', 'الزمن الدوري', 's'), rd('omega', 'السرعة الزاوية', 'rad/s'), rd('turns', 'عدد الدورات', '', 0)],
  init: (v) => ({ a: 0, cut: false, snapped: false, x: v.r as number, z: 0, vx: 0, vz: v.speed as number, trail: [], turns: 0 }),
  step: (s, v, dt) => {
    const w = (v.speed as number) / (v.r as number), r = v.r as number;
    if (!s.cut && force(v) > MAXT) { s.cut = true; s.snapped = true; }
    if (s.cut) { if (Math.hypot(s.x, s.z) < 9) { s.x += s.vx * dt; s.z += s.vz * dt; } }
    else { s.a += w * dt; s.turns += (w * dt) / (Math.PI * 2); s.x = r * Math.cos(s.a); s.z = r * Math.sin(s.a); s.vx = -(v.speed as number) * Math.sin(s.a); s.vz = (v.speed as number) * Math.cos(s.a); }
    const t = s.trail, n = t.length; if (n < 2 || Math.hypot(t[n - 2] - s.x, t[n - 1] - s.z) > 0.05) { t.push(s.x, s.z); if (t.length > 470) t.splice(0, 2); }
  },
  read: (s, v) => ({ F: s.cut ? 0 : force(v), acc: s.cut ? 0 : (v.speed as number) ** 2 / (v.r as number), period: (2 * Math.PI * (v.r as number)) / (v.speed as number), omega: (v.speed as number) / (v.r as number), turns: Math.floor(s.turns), v2: (v.speed as number) ** 2 }),
  action: { label: (s) => (s.cut ? 'اربط الخيط من جديد' : 'اقطع الخيط'), run: (s, v) => { if (s.cut) Object.assign(s, { a: 0, cut: false, snapped: false, trail: [], turns: 0, x: v.r as number, z: 0 }); else s.cut = true; } },
  Scene,
  views: [cam('الطاولة', [1.7, 7.0, 11.2], [0, 0.4, 0]), cam('من أعلى', [0, 13, 0.1], [0, 0, 0]), cam('مستوى الكرة', [0, 1.7, 7.4], [0, 0.7, 0])],
  record: ['m', 'r', 'speed', 'v2', 'F', 'period'],
  graphs: [
    { title: 'القوة مع مربع السرعة', x: 'v2', y: 'F', xLabel: 'مربع السرعة (m²/s²)', yLabel: 'القوة المركزية (N)', theory: (x, v) => ((v.m as number) * x) / (v.r as number) },
    { title: 'القوة مع السرعة', x: 'speed', y: 'F', xLabel: 'السرعة (m/s)', yLabel: 'القوة المركزية (N)', theory: (x, v) => ((v.m as number) * x * x) / (v.r as number) },
  ],
  missions: [
    task('cut', 'أين تذهب الكرة؟', 'توقّع اتجاه الكرة أولاً، ثم اقطع الخيط وانظر من أعلى.', 'انطلقت على المماس بخط مستقيم. لا توجد قوة تدفعها إلى الخارج، بل زالت القوة التي كانت تسحبها إلى الداخل.', ({ s }) => s.cut && !s.snapped),
    task('snap', 'اقطعه بالسرعة', 'اجعل الخيط ينقطع وحده بزيادة السرعة أو الكتلة.', 'القوة تتناسب مع مربع السرعة، فمضاعفة السرعة تحتاج أربعة أمثال القوة.', ({ s }) => s.snapped),
    task('four', 'ضاعف السرعة', 'سجّل قراءتين بالكتلة ونصف القطر نفسيهما، وسرعة الثانية ضعف الأولى.', 'صارت القوة أربعة أمثالها. لذلك تكون المنعطفات خطرة عند السرعة العالية.', ({ rows }) => rows.some((a) => rows.some((b) => a.m === b.m && a.r === b.r && Math.abs(Number(b.speed) - 2 * Number(a.speed)) < 0.05))),
  ],
  learn: [
    say('سرعة ثابتة المقدار وتسارع!', 'مقدار السرعة ثابت لكن اتجاهها يتغيّر في كل لحظة، وتغيّر الاتجاه تسارع. اتجاه هذا التسارع نحو المركز دائماً.', 'a = v² / r = ω² r'),
    say('من أين تأتي القوة المركزية؟', 'ليست نوعاً جديداً من القوى. هنا هي شد الخيط، وللقمر هي الجاذبية، وللسيارة في المنعطف هي احتكاك العجلات بالطريق.', 'F = m v² / r'),
    say('القوة الطاردة؟', 'حين تشعر أنك تُدفع إلى باب السيارة في المنعطف فجسمك يحاول أن يكمل على خط مستقيم والباب هو الذي يدفعك إلى الداخل.'),
  ],
  quiz: [
    ask('ما اتجاه القوة المؤثرة في جسم يتحرك على دائرة بسرعة ثابتة المقدار؟', 'نحو المركز', ['بعيداً عن المركز', 'باتجاه السرعة', 'لا توجد قوة'], 'القوة المحصّلة نحو المركز هي التي تغيّر اتجاه السرعة.'),
    ask('ضاعفت نصف القطر والسرعة ثابتة. ماذا يحدث للقوة المركزية؟', 'تصير نصفها', ['تتضاعف', 'تصير أربعة أمثالها', 'لا تتغيّر'], 'F = mv²/r تتناسب عكسياً مع r.'),
    ask('كرة كتلتها 2 kg تدور بسرعة 3 m/s على دائرة نصف قطرها 1.5 m. كم القوة؟', '12 N', ['4 N', '9 N', '6 N'], '2 × 9 ÷ 1.5 = 12.'),
    ask('كم تبذل القوة المركزية من شغل في دورة كاملة؟', 'صفراً', ['F × محيط الدائرة', 'F × r', 'mv²'], 'القوة عمودية على الإزاحة في كل لحظة.'),
    ask('لماذا يُمال الطريق عند المنعطفات السريعة؟', 'ليعطي جزء من قوة الطريق القوة المركزية اللازمة', ['ليزيد وزن السيارة', 'لتصريف المطر فقط', 'ليلغي الاحتكاك'], 'المركّبة الأفقية للقوة العمودية تتجه نحو المركز فيقل الاعتماد على الاحتكاك.'),
  ],
  note: 'سطح الطاولة وسادة هوائية بلا احتكاك تقريباً، فسرعة الكرة لا تتناقص.',
});
