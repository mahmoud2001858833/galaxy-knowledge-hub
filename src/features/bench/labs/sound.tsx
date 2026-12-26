import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Cable, LiveRibbon, Panel, Swarm, Tag, lathe, useGeo } from '../kit/props';
import { matte, metal, plastic } from '../kit/materials';
import { ask, B, cam, dice, flip, N, pick, rd, rng, say, T, task } from '../kit/short';
import { soundSpeed } from '../models/optics';

interface S { ph: number }
const X0 = -4.4, U = 2.6; // units per metre
/** On screen a 340 Hz tone shakes once in two seconds. */
const SLOW = 1 / 680;
const c0 = (v: Record<string, unknown>) => soundSpeed(v.temp as number);
const kk = (f: number, v: Record<string, unknown>) => (2 * Math.PI * f) / c0(v);
/** Pressure at distance x (m) from the left speaker; ph counts periods of a 1 Hz tone. */
function pressure(v: Record<string, unknown>, x: number, ph: number): number {
  const f = v.f as number, A = (v.amp as number) / 100; let p = A * Math.sin(2 * Math.PI * f * ph - kk(f, v) * x);
  if (v.mode === 'beats') p += A * Math.sin(2 * Math.PI * (v.f2 as number) * ph - kk(v.f2 as number, v) * x);
  if (v.mode === 'echo') p += A * Math.sin(2 * Math.PI * f * ph + kk(f, v) * (x - 2 * LEN));
  return p;
}
const LEN = 3.2;

function Speaker({ sim, x, turn, on = 1 }: { sim: Sim<S>; x: number; turn?: boolean; on?: number }) {
  const cone = useRef<THREE.Group>(null), g = useGeo(() => lathe([[0.1, -0.16], [0.3, -0.04], [0.52, 0.06], [0.6, 0.07]], 48), []);
  useFrame(() => { if (cone.current) cone.current.position.x = 0.05 + 0.07 * on * pressure(sim.v, 0, sim.s.ph); });
  return (
    <group position={[x, 0.95, 0]} rotation={[0, turn ? Math.PI : 0, 0]}>
      <mesh position={[-0.42, 0, 0]} castShadow material={plastic('#2b3437', 0.45)}><boxGeometry args={[0.8, 1.7, 1.5]} /></mesh>
      <group ref={cone}><mesh geometry={g} rotation={[0, 0, -Math.PI / 2]} material={matte('#4b5559', 0.75)} castShadow /><mesh position={[-0.06, 0, 0]} material={plastic('#d5b265', 0.3)}><sphereGeometry args={[0.17, 28, 18]} /></mesh></group>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0.02, 0, 0]} material={metal('#aab2b6', 0.3)}><torusGeometry args={[0.63, 0.045, 14, 56]} /></mesh>
    </group>
  );
}
function Scene({ sim }: { sim: Sim<S> }) {
  const n = 1500, seeds = useMemo(() => { const r = dice(5); return Array.from({ length: n }, () => [r() * LEN, 0.25 + r() * 1.45, (r() - 0.5) * 1.5]); }, []);
  const cool = useMemo(() => new THREE.Color('#7fb2cc'), []), hot = useMemo(() => new THREE.Color('#d2553a'), []);
  const mic = N(sim.v, 'mic'), mode = T(sim.v, 'mode');
  const scope = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#0a1a16'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1f4a3d'; g.lineWidth = 1; g.beginPath();
    for (let i = 1; i < 10; i++) { g.moveTo((W * i) / 10, 0); g.lineTo((W * i) / 10, H); } for (let i = 1; i < 6; i++) { g.moveTo(0, (H * i) / 6); g.lineTo(W, (H * i) / 6); } g.stroke();
    const span = sim.v.mode === 'beats' ? 0.1 : 0.01; // seconds across the screen
    g.strokeStyle = '#66f0a8'; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= W; i += 2) { const p = pressure(sim.v, N(sim.v, 'mic'), sim.s.ph - span * (1 - i / W) + 1000); const y = H / 2 - p * H * 0.22; if (i) g.lineTo(i, y); else g.moveTo(i, y); } g.stroke();
    g.fillStyle = '#a8d8c2'; g.font = `600 ${H * 0.075}px monospace`; g.textAlign = 'right'; g.fillText(sim.v.mode === 'beats' ? '10 ms / div' : '1 ms / div', W * 0.98, H * 0.96);
  }, [sim]);
  return (
    <group>
      <Bench w={12.5} d={5.4} />
      <Speaker sim={sim} x={X0} />
      {mode === 'echo' && <mesh position={[X0 + LEN * U + 0.08, 1.0, 0]} castShadow receiveShadow material={plastic('#d9d5c8', 0.6)}><boxGeometry args={[0.16, 2.0, 2.0]} /></mesh>}
      <Swarm count={n} r={0.027} detail={7} material={matte('#ffffff', 0.6)} place={(i, o, c) => {
        // air layers slide back and forth along the direction of travel; they bunch where pressure is high
        const [x, y, z] = seeds[i], f = N(sim.v, 'f'), A = 0.0155 * (N(sim.v, 'amp') / 100) * (340 / f) ** 0.5, ph = sim.s.ph;
        let d = A * Math.cos(2 * Math.PI * f * ph - kk(f, sim.v) * x);
        if (mode === 'beats') d += A * Math.cos(2 * Math.PI * N(sim.v, 'f2') * ph - kk(N(sim.v, 'f2'), sim.v) * x);
        if (mode === 'echo') d -= A * Math.cos(2 * Math.PI * f * ph + kk(f, sim.v) * (x - 2 * LEN));
        o.position.set(X0 + 0.15 + (x + d * 3.2) * U, y, z); c.copy(cool).lerp(hot, THREE.MathUtils.clamp(0.5 + pressure(sim.v, x, ph) * 0.45, 0, 1));
      }} />
      {B(sim.v, 'wave') && <LiveRibbon max={260} width={0.035} color="#c8742f" fill={(a) => { for (let i = 0; i < 260; i++) { const x = (i / 259) * LEN; a[i * 3] = X0 + 0.15 + x * U; a[i * 3 + 1] = 2.45 + pressure(sim.v, x, sim.s.ph) * 0.26; a[i * 3 + 2] = 0; } return 260; }} />}
      <group position={[X0 + 0.15 + mic * U, 0, 0.95]}>
        <mesh position={[0, 0.5, 0]} castShadow material={metal('#c7ccd0', 0.25)}><cylinderGeometry args={[0.025, 0.025, 1.0, 12]} /></mesh>
        <mesh position={[0, 1.08, 0]} castShadow material={metal('#8f999d', 0.5)}><sphereGeometry args={[0.13, 24, 18]} /></mesh>
        <mesh position={[0, 0.03, 0]} material={plastic('#26333a', 0.5)}><cylinderGeometry args={[0.2, 0.24, 0.06, 28]} /></mesh>
      </group>
      <Cable color="#1d2427" points={[[X0 + 0.15 + mic * U, 0.1, 1.0], [X0 + 0.4 + mic * U, 0.05, 1.7], [2.2, 0.05, 2.2], [3.6, 0.12, 1.2]]} />
      <Panel position={[4.85, 1.35, 0.9]} rotation={[0, -0.42, 0]} w={2.3} h={1.5} px={620} draw={scope} />
      <mesh position={[4.9, 0.28, 0.75]} rotation={[0, -0.42, 0]} castShadow material={plastic('#dfe1dc', 0.45)}><boxGeometry args={[1.6, 0.56, 0.7]} /></mesh>
      <Tag at={[X0 + 0.15 + mic * U, 0.62, 1.25]}>الميكروفون</Tag>
      {B(sim.v, 'wave') && <Tag at={[X0 + 0.6, 3.0, 0]} tone="gold">الضغط على طول المسار</Tag>}
    </group>
  );
}
const lam = (v: Record<string, unknown>) => c0(v) / (v.f as number);

export default defineLab<S>({
  id: 'waves-sound', subject: 'physics', stage: 'bench', reach: 5.5, wide: true, timed: true, speeds: [0.25, 0.5, 1],
  title: 'الصوت والموجات', aim: 'شاهد كيف تتحرك طبقات الهواء حين يعبرها الصوت، وقِس سرعته بنفسك.',
  params: [
    pick('mode', 'التجربة', [['one', 'موجة منتشرة'], ['echo', 'موجة موقوفة'], ['beats', 'خفقان']], 'one', { hint: 'الموقوفة: جدار يردّ الصوت. الخفقان: نغمتان متقاربتان معاً.' }),
    rng('f', 'التردد', 170, 1700, 10, 440, 'Hz'), rng('f2', 'تردد النغمة الثانية', 170, 1700, 10, 480, 'Hz', { show: (v) => v.mode === 'beats' }),
    rng('amp', 'السعة', 10, 100, 5, 70, '%'), rng('temp', 'حرارة الهواء', -20, 45, 1, 20, '°C'), rng('mic', 'موضع الميكروفون', 0.1, 3.1, 0.01, 1.2, 'm'), flip('wave', 'رسم الضغط فوق المسار', true),
  ],
  readings: [rd('lam', 'الطول الموجي', 'm', 3), rd('c', 'سرعة الصوت', 'm/s', 1), rd('period', 'الزمن الدوري', 'ms', 3), rd('mic', 'سعة الضغط عند الميكروفون', '%', 0), rd('beat', 'تردد الخفقان', 'Hz', 0, (v) => v.mode === 'beats')],
  init: () => ({ ph: 0 }),
  step: (s, _v, dt) => { s.ph += dt * SLOW; },
  read: (_, v) => ({ lam: lam(v), c: c0(v), period: 1000 / (v.f as number), T: 1000 / (v.f as number), mic: v.mode === 'echo' ? 2 * (v.amp as number) * Math.abs(Math.cos(kk(v.f as number, v) * (LEN - (v.mic as number)))) : (v.amp as number) * (v.mode === 'beats' ? 2 : 1), beat: Math.abs((v.f as number) - (v.f2 as number)) }),
  trace: undefined,
  Scene,
  views: [cam('المختبر', [0.6, 4.4, 9.4], [0.3, 1.1, 0]), cam('الهواء', [-0.8, 1.6, 4.4], [-0.6, 1, 0]), cam('الشاشة', [3.4, 2.0, 4.8], [4.8, 1.2, 0.8])],
  record: ['f', 'temp', 'lam', 'c', 'mic'],
  graphs: [
    { title: 'الطول الموجي مع الزمن الدوري', x: 'T', y: 'lam', xLabel: 'الزمن الدوري (ms)', yLabel: 'الطول الموجي (m)', theory: (x, v) => (c0(v) * x) / 1000 },
    { title: 'السرعة مع الحرارة', x: 'temp', y: 'c', xLabel: 'الحرارة (°C)', yLabel: 'سرعة الصوت (m/s)', xRange: [-20, 45], yRange: [310, 365], theory: (x) => soundSpeed(x) },
  ],
  missions: [
    task('meter', 'موجة طولها متر', 'اضبط التردد حتى يصير الطول الموجي 1.00 m تقريباً.', 'السرعة هي حاصل ضرب التردد في الطول الموجي، فعند متر واحد يساوي التردد قيمة السرعة.', ({ r }) => Math.abs(Number(r.lam) - 1) < 0.02),
    task('node', 'نقطة صمت', 'في الموجة الموقوفة حرّك الميكروفون حتى تصير سعة الضغط أقل من 6%.', 'عند العُقد تلغي الموجة المنعكسة الموجة الساقطة دائماً. المسافة بين عقدتين نصف طول موجي.', ({ r, v }) => v.mode === 'echo' && Number(r.mic) < 6),
    task('beat', 'اضبط الوتر', 'في وضع الخفقان اجعل النغمتين تخفقان 10 مرات في الثانية.', 'تردد الخفقان هو الفرق بين الترددين، وبه يضبط العازفون آلاتهم حتى يختفي.', ({ r, v }) => v.mode === 'beats' && r.beat === 10),
    task('temp', 'الهواء الحار', 'سجّل سرعة الصوت عند ثلاث درجات حرارة مختلفة.', 'تزداد السرعة نحو 0.6 m/s لكل درجة.', ({ rows }) => new Set(rows.map((q) => q.temp)).size >= 3),
  ],
  learn: [
    say('الصوت موجة طولية', 'جزيئات الهواء تهتز في مكانها ذهاباً وإياباً باتجاه انتشار الموجة نفسه، فتتكوّن مناطق تضاغط (بالأحمر) ومناطق تخلخل (بالأزرق). الذي ينتقل هو الاضطراب والطاقة لا الهواء.'),
    say('علاقة الموجة', 'إذا ثبتت السرعة فإن زيادة التردد تقصّر الموجة.', 'v = f λ'),
    say('الموجة الموقوفة', 'تتكوّن من موجتين متساويتين متعاكستين. فيها عُقد لا يتغيّر الضغط عندها وبطون يتغيّر عندها أكثر ما يمكن. هكذا تصدر أنابيب الناي نغماتها.'),
    say('السعة والتردد', 'السعة نسمعها علوّاً، والتردد نسمعه حدّة. أذن الإنسان تسمع من 20 إلى 20,000 هرتز تقريباً.'),
  ],
  quiz: [
    ask('سرعة الصوت 340 m/s وتردده 170 Hz. كم طول موجته؟', '2 m', ['0.5 m', '510 m', '57,800 m'], 'λ = v/f = 340/170.'),
    ask('زدت تردد مكبّر الصوت في الغرفة نفسها. ماذا يحدث لسرعة الصوت؟', 'لا تتغيّر', ['تزداد', 'تنقص', 'تتضاعف'], 'السرعة تعتمد على الوسط وحرارته، والذي يقصر هو الطول الموجي.'),
    ask('لماذا لا ينتقل الصوت في الفضاء؟', 'لا توجد مادة تهتز', ['لأن الحرارة منخفضة', 'لأن الجاذبية ضعيفة', 'لأن الضوء يمنعه'], 'الصوت موجة ميكانيكية تحتاج وسطاً.'),
    ask('ما المسافة بين عقدتين متتاليتين في موجة موقوفة؟', 'نصف طول موجي', ['طول موجي', 'ربع طول موجي', 'ضعف طول موجي'], 'وبين العقدة والبطن المجاور ربع طول موجي.'),
    ask('شوكتان ترددهما 256 و260 هرتز. كم خفقة تسمع في الثانية؟', '4', ['516', '258', '2'], 'تردد الخفقان = |f₁ − f₂|.'),
  ],
  note: 'اهتزاز الهواء مبطّأ مئات المرات وإزاحته مكبّرة كثيراً. في الواقع تتحرك الجزيئات أجزاء من الألف من المليمتر.',
});
