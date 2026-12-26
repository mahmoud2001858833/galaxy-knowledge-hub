import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Fill, Meter, Swarm, Tag, Tube, lathe, useGeo } from '../kit/props';
import { glass, glow, liquid, metal, plastic } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';
import { G, RHO, venturi } from '../models/matter';

interface S { x: Float32Array; y: Float32Array; z: Float32Array }
const Y = 1.15, HALF = 4.2, K = 0.2; // scene units per cm of pipe radius
const shape = (x: number) => 1 - THREE.MathUtils.smoothstep(Math.abs(x), 0.7, 2.1); // 1 in the throat
const rad = (x: number, v: Record<string, unknown>) => THREE.MathUtils.lerp(v.r1 as number, v.r2 as number, shape(x));
const col = { water: ['#4a9fd6', 0.4], oil: ['#d8a93a', 0.45], mercury: ['#aeb4b8', 0.8] } as const;
const go = (v: Record<string, unknown>) => venturi(v.flow as number, v.r1 as number, v.r2 as number, RHO[v.fluid as keyof typeof RHO], v.p as number);
/** Height of the liquid in a gauge tube, in cm. */
const head = (p: number, v: Record<string, unknown>) => (p * 1000 * 100) / (RHO[v.fluid as keyof typeof RHO] * G);
const COLS = [-3, 0, 3];

function Scene({ sim }: { sim: Sim<S> }) {
  const r1 = N(sim.v, 'r1'), r2 = N(sim.v, 'r2'), fl = T(sim.v, 'fluid') as keyof typeof col;
  const prof = (d: number) => lathe(Array.from({ length: 61 }, (_, i) => { const x = -HALF + (i / 60) * 2 * HALF; return [rad(x, sim.v) * K + d, x] as [number, number]; }), 56);
  const wall = useGeo(() => prof(0.04), [r1, r2]), body = useGeo(() => prof(-0.005), [r1, r2]);
  const cold = useMemo(() => new THREE.Color('#2f6fb0'), []), fast = useMemo(() => new THREE.Color('#e0632e'), []);
  const q = go(sim.v), scale = 2.6 / head(sim.v.p as number, sim.v); // gauge drawn so the inlet column is tall and readable
  return (
    <group>
      <Bench w={12} d={5} />
      <group position={[0, Y, 0]} rotation={[0, 0, -Math.PI / 2]}><mesh geometry={wall} material={glass('#eaf4f3', 0.12)} renderOrder={5} castShadow /><mesh geometry={body} material={liquid(col[fl][0], col[fl][1] * 0.55)} renderOrder={2} /></group>
      <Swarm count={260} r={0.045} detail={9} material={glow('#ffffff', 0.15)} place={(i, o, c) => {
        const s = sim.s, r = rad(s.x[i], sim.v) * K * 0.92; o.position.set(s.x[i], Y + s.y[i] * r, s.z[i] * r); c.copy(cold).lerp(fast, Math.min(1, ((sim.v.r1 as number) / rad(s.x[i], sim.v)) ** 2 / 7 - 0.14));
      }} />
      {COLS.map((x, i) => { const p = i === 1 ? q.p2 : q.p1, y = Y + rad(x, sim.v) * K, h = Math.max(0.01, head(Math.max(0, p), sim.v) * scale); return (
        <group key={x} position={[x, y - 0.02, 0]}>
          <Tube r={0.13} h={3.2} round={false} /><Fill r={0.115} h={h} color={col[fl][0]} opacity={0.75} />
          <Tag at={[0.5, h, 0]} tone={i === 1 ? 'red' : 'blue'}><span className="bench-num">{p.toFixed(1)} kPa</span></Tag>
        </group>); })}
      {[-3.4, 3.4].map((x) => <group key={x}><mesh position={[x, (Y - r1 * K) / 2, 0]} castShadow material={plastic('#26333a', 0.5)}><boxGeometry args={[0.24, Y - r1 * K, 0.7]} /></mesh></group>)}
      {[-HALF - 0.12, HALF + 0.12].map((x) => <mesh key={x} position={[x, Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={metal('#aab2b6', 0.3)}><cylinderGeometry args={[r1 * K + 0.12, r1 * K + 0.12, 0.26, 40]} /></mesh>)}
      <Meter position={[0, 0, 1.75]} w={1.6} color="#2f7f78" lines={() => [go(sim.v).v2.toFixed(2), 'm/s  السرعة في الاختناق']} />
    </group>
  );
}

export default defineLab<S>({
  id: 'fluid-mechanics', subject: 'physics', stage: 'bench', reach: 5, wide: true, timed: true, speeds: [0.25, 0.5, 1],
  title: 'جريان السوائل ومبدأ برنولي', aim: 'ضيّق الأنبوب وراقب: أين يسرع السائل، وأين ينخفض ضغطه؟',
  params: [
    pick('fluid', 'السائل', [['water', 'ماء', '#4a9fd6'], ['oil', 'زيت', '#d8a93a'], ['mercury', 'زئبق', '#aeb4b8']], 'water'),
    rng('flow', 'معدّل الجريان', 0.5, 8, 0.1, 4, 'L/s'), rng('r1', 'نصف قطر الجزء الواسع', 3, 5, 0.1, 4, 'cm'), rng('r2', 'نصف قطر الاختناق', 1.4, 5, 0.1, 2.2, 'cm'), rng('p', 'ضغط الدخول', 10, 60, 1, 30, 'kPa'),
  ],
  readings: [rd('v1', 'السرعة في الواسع', 'm/s'), rd('v2', 'السرعة في الاختناق', 'm/s'), rd('p1', 'ضغط الواسع', 'kPa', 1), rd('p2', 'ضغط الاختناق', 'kPa', 1), rd('dp', 'فرق الضغط', 'kPa')],
  init: () => { const r = dice(4), n = 260, s = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n) }; for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()); s.x[i] = (r() * 2 - 1) * HALF; s.y[i] = q * Math.cos(a); s.z[i] = q * Math.sin(a); } return s; },
  step: (s, v, dt) => { const u = go(v).v1 * 1.1; for (let i = 0; i < s.x.length; i++) { s.x[i] += u * ((v.r1 as number) / rad(s.x[i], v)) ** 2 * dt; if (s.x[i] > HALF) s.x[i] -= 2 * HALF; } },
  read: (_, v) => { const q = go(v); return { ...q, dp: q.p1 - q.p2, dv2: q.v2 ** 2 - q.v1 ** 2, ratio: ((v.r1 as number) / (v.r2 as number)) ** 2 }; },
  Scene,
  views: [cam('الجهاز كامل', [0.6, 3.6, 10], [0, 1.75, 0]), cam('الاختناق', [0.4, 2.0, 4.2], [0, 1.3, 0]), cam('مع الجريان', [-6.6, 2.2, 3.2], [-1, 1.3, 0])],
  record: ['flow', 'r2', 'v1', 'v2', 'dp'],
  graphs: [
    { title: 'فرق الضغط مع فرق مربع السرعة', x: 'dv2', y: 'dp', xLabel: 'v₂² − v₁² (m²/s²)', yLabel: 'فرق الضغط (kPa)', theory: (x, v) => (0.5 * RHO[v.fluid as keyof typeof RHO] * x) / 1000 },
    { title: 'السرعة مع ضيق الأنبوب', x: 'r2', y: 'v2', xLabel: 'نصف قطر الاختناق (cm)', yLabel: 'السرعة فيه (m/s)', theory: (x, v) => (x < 0.8 ? null : (v.flow as number) / 1000 / (Math.PI * (x / 100) ** 2)) },
  ],
  missions: [
    task('four', 'أسرع أربع مرات', 'اجعل السرعة في الاختناق أربعة أمثال السرعة في الجزء الواسع.', 'يحدث ذلك حين يصير نصف القطر نصف الأول، لأن المساحة تتناسب مع مربعه.', ({ r }) => Math.abs(Number(r.v2) / Number(r.v1) - 4) < 0.15),
    task('zero', 'تجويف', 'أنزل ضغط الاختناق إلى الصفر أو تحته.', 'في الواقع يبدأ السائل بالغليان قبل أن يصل ضغطه إلى الصفر، فتتكوّن فقاعات تتلف مراوح السفن والمضخات.', ({ r }) => Number(r.p2) <= 0),
    task('law', 'تحقق من برنولي', 'سجّل أربع قراءات بمعدلات جريان مختلفة، ثم قارن ميل الخط بنصف الكثافة.', 'الميل بوحدة kPa يساوي نصف كثافة السائل مقسومة على 1000.', ({ rows }) => new Set(rows.map((q) => q.flow)).size >= 4),
  ],
  learn: [
    say('معادلة الاستمرارية', 'السائل لا يتراكم في الأنبوب، فما يدخل في الثانية يخرج في الثانية. إذا ضاقت المساحة زادت السرعة.', 'A₁ v₁ = A₂ v₂'),
    say('مبدأ برنولي', 'لكي يتسارع السائل وهو يدخل الاختناق يجب أن يدفعه ضغط أعلى من خلفه. لذلك يكون الضغط أقل حيث السرعة أكبر.', 'P + ½ ρ v² + ρ g h = ثابت'),
    say('أين نراه؟', 'في بخّاخ العطر، ومقياس سرعة الطائرة، ومقياس فنتوري لقياس الجريان في أنابيب المياه.'),
  ],
  quiz: [
    ask('ضاق الأنبوب فصارت مساحته ثلث المساحة الأولى. ماذا يحدث للسرعة؟', 'تصير ثلاثة أمثالها', ['تصير ثلثها', 'تصير تسعة أمثالها', 'لا تتغيّر'], 'A₁v₁ = A₂v₂.'),
    ask('أين يكون ضغط السائل أقل في أنبوب أفقي؟', 'في الجزء الضيق', ['في الجزء الواسع', 'عند المدخل', 'متساوٍ في كل مكان'], 'السرعة هناك أكبر، وبرنولي يقتضي ضغطاً أقل.'),
    ask('لماذا يقترب قاربان متوازيان يسيران بسرعة أحدهما من الآخر؟', 'يسرع الماء بينهما فيقل ضغطه', ['يجذب أحدهما الآخر كالمغناطيس', 'يزداد ضغط الماء بينهما', 'بسبب الريح'], 'الضغط الأعلى من الخارج يدفعهما نحو بعضهما.'),
    ask('أي شرط لازم لتطبيق معادلة برنولي البسيطة؟', 'أن يكون السائل غير لزج ولا ينضغط', ['أن يكون السائل ماء', 'أن يكون الأنبوب عمودياً', 'أن تكون السرعة ثابتة في كل مكان'], 'اللزوجة تبدّد طاقة لا تحسبها المعادلة.'),
    ask('نصف قطر أنبوب 4 cm ضاق إلى 2 cm، والسرعة الأولى 1 m/s. كم الثانية؟', '4 m/s', ['2 m/s', '0.5 m/s', '8 m/s'], 'نسبة المساحتين 16 إلى 4.'),
  ],
  note: 'السائل هنا بلا لزوجة. في أنبوب حقيقي يكون الضغط بعد الاختناق أقل قليلاً مما كان قبله.',
});
