import { useMemo } from 'react';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Bulb, Cable, Meter, Slab, Swarm, Tag } from '../kit/props';
import { glow, metal, plastic } from '../kit/materials';
import { ask, B, cam, flip, N, pick, rd, rng, say, T, task, track } from '../kit/short';
import { circuit, type Wiring } from '../models/modern';

const Y = 0.32;
const p = (...q: [number, number][]) => q.map(([x, z]) => [x, Y, z]);
/** Wire runs of each layout: which current they carry (−1 is the battery's) and where they go. */
const RUNS: Record<Wiring, { i: number; pts: number[][] }[]> = {
  series: [{ i: -1, pts: p([0.7, 1.7], [3.4, 1.7], [3.4, -1.2], [-3.4, -1.2], [-3.4, 1.7], [-0.7, 1.7]) }],
  parallel: [
    { i: -1, pts: p([0.7, 1.7], [3.4, 1.7], [3.4, 0.55]) }, { i: 0, pts: p([3.4, 0.55], [-3.4, 0.55]) }, { i: 1, pts: p([3.4, 0.55], [3.4, -0.65], [-3.4, -0.65], [-3.4, 0.55]) }, { i: 2, pts: p([3.4, 0.55], [3.4, -1.85], [-3.4, -1.85], [-3.4, 0.55]) }, { i: -1, pts: p([-3.4, 0.55], [-3.4, 1.7], [-0.7, 1.7]) }],
  mixed: [{ i: -1, pts: p([0.7, 1.7], [3.4, 1.7], [3.4, -0.9], [0.9, -0.9]) }, { i: 1, pts: p([0.9, -0.9], [0.9, -1.7], [-2.2, -1.7], [-2.2, -0.9]) }, { i: 2, pts: p([0.9, -0.9], [0.9, -0.1], [-2.2, -0.1], [-2.2, -0.9]) }, { i: -1, pts: p([-2.2, -0.9], [-3.4, -0.9], [-3.4, 1.7], [-0.7, 1.7]) }],
};
const LAMPS: Record<Wiring, [number, number][]> = { series: [[2, -1.2], [0, -1.2], [-2, -1.2]], parallel: [[0, 0.55], [0, -0.65], [0, -1.85]], mixed: [[2.1, -0.9], [-0.65, -1.7], [-0.65, -0.1]] };
const solve = (v: Values) => circuit(v.wiring as Wiring, v.on ? N(v, 'E') : 0, N(v, 'r'), [1, 2, 3].map((k) => (v[`in${k}`] ? N(v, `R${k}`) : Infinity)) as [number, number, number]);
interface S { d: number[] }
const PER = 26;

function Scene({ sim }: { sim: Sim<S> }) {
  const w = T(sim.v, 'wiring') as Wiring, runs = useMemo(() => RUNS[w].map((q) => ({ ...q, t: track(q.pts) })), [w]), q = solve(sim.v);
  return (
    <group>
      <Bench w={11} d={6.2} />
      <Slab size={[8.4, 0.2, 4.9]} position={[0, 0.1, -0.1]} wood />
      {runs.map((q, k) => <Cable key={w + k} points={q.pts as [number, number, number][]} color="#8d4a2c" r={0.045} />)}
      {runs.flatMap((q, k) => q.pts.map((c, j) => <mesh key={`${w}${k}-${j}`} position={[c[0], Y, c[2]]} material={metal('#d9b25a', 0.3)}><sphereGeometry args={[0.075, 14, 10]} /></mesh>))}
      <Swarm count={runs.length * PER} r={0.07} detail={10} material={glow('#5cc8ff', 1.6)} place={(i, o) => {
        const k = Math.floor(i / PER), run = runs[k], n = Math.min(PER, Math.round(run.t.len / 0.42)), j = i % PER; if (j >= n || !sim.v.electrons) { o.scale.setScalar(0); return; }
        run.t.at((((j + 0.5) / n + sim.s.d[run.i + 1] / run.t.len) % 1 + 1) % 1 * run.t.len, o.position); o.position.y += 0.06;
      }} />
      <group position={[0, 0.48, 1.7]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow material={plastic('#22343c', 0.35)} position={[0, -0.22, 0]}><cylinderGeometry args={[0.27, 0.27, 0.95, 36]} /></mesh><mesh castShadow material={plastic('#d59a2c', 0.35)} position={[0, 0.4, 0]}><cylinderGeometry args={[0.272, 0.272, 0.3, 36]} /></mesh><mesh material={metal('#d9dee0', 0.2)} position={[0, 0.6, 0]}><cylinderGeometry args={[0.09, 0.09, 0.12, 20]} /></mesh>
      </group>
      <Tag at={[-0.45, 1.0, 1.7]} tone="red">+</Tag><Tag at={[0.6, 1.0, 1.7]} tone="blue">−</Tag>
      {LAMPS[w].map(([x, z], k) => { const on = sim.v[`in${k + 1}`]; return (
        <group key={w + k} position={[x, 0.2, z]}>
          {on ? <Bulb scale={1.15} power={() => { const c = solve(sim.v); return Math.min(2.2, (c.i[k] * c.u[k]) / 3); }} /> : <mesh position={[0, 0.12, 0]} castShadow material={plastic('#2b3437')}><cylinderGeometry args={[0.26, 0.3, 0.22, 32]} /></mesh>}
          <Tag at={[0, on ? 1.35 : 0.6, 0]} tone={on ? 'gold' : 'plain'}>{on ? <span className="bench-num">{q.i[k].toFixed(2)} A · {q.u[k].toFixed(1)} V</span> : 'بلا مصباح'}</Tag>
        </group>); })}
      <Meter position={[-2.2, 0.2, 1.75]} w={1.35} color="#2f7f78" lines={() => [solve(sim.v).I.toFixed(2), 'A  تيار البطارية']} />
      <Meter position={[2.05, 0.2, 1.75]} w={1.35} lines={() => [solve(sim.v).V.toFixed(2), 'V  جهد البطارية']} />
    </group>
  );
}

export default defineLab<S>({
  id: 'circuit-builder', subject: 'physics', stage: 'bench', reach: 4.8, wide: true, timed: true, speeds: [0.25, 0.5, 1, 2],
  title: 'الدارات الكهربائية', aim: 'وصّل ثلاثة مصابيح على التوالي أو التوازي، وقس الجهد والتيار في كل منها.',
  params: [
    pick('wiring', 'طريقة التوصيل', [['series', 'توالٍ'], ['parallel', 'توازٍ'], ['mixed', 'مركّب']], 'series'), flip('on', 'مفتاح الدارة', true),
    rng('E', 'جهد البطارية', 1.5, 24, 0.5, 12, 'V'), rng('r', 'المقاومة الداخلية للبطارية', 0, 4, 0.1, 0, 'Ω'),
    rng('R1', 'مقاومة المصباح الأول', 5, 60, 1, 10, 'Ω'), rng('R2', 'مقاومة المصباح الثاني', 5, 60, 1, 10, 'Ω'), rng('R3', 'مقاومة المصباح الثالث', 5, 60, 1, 10, 'Ω'),
    flip('in1', 'المصباح الأول مركّب', true), flip('in2', 'المصباح الثاني مركّب', true), flip('in3', 'المصباح الثالث مركّب', true), flip('electrons', 'إظهار الإلكترونات', true),
  ],
  readings: [rd('Rt', 'المقاومة المكافئة', 'Ω'), rd('I', 'التيار الكلي', 'A', 3), rd('V', 'جهد البطارية', 'V'), rd('P', 'قدرة البطارية', 'W'), rd('lost', 'ضائع في البطارية', 'W')],
  init: () => ({ d: [0, 0, 0, 0] }),
  step: (s, v, dt) => { const q = solve(v), k = 0.9 * dt; [q.I, ...q.i].forEach((c, j) => { s.d[j] += (c > 0 ? 0.15 + c * 0.9 : 0) * k; }); },
  read: (_, v) => { const q = solve(v); return { Rt: q.Rt === Infinity ? 'دارة مفتوحة' : q.Rt, I: q.I, V: q.V, P: q.P, lost: q.I * q.I * N(v, 'r'), I1: q.i[0], I2: q.i[1], I3: q.i[2], U1: q.u[0], U2: q.u[1], U3: q.u[2] }; },
  Scene,
  views: [cam('الدارة كاملة', [0, 5.6, 6.4], [0, 0.2, 0]), cam('من أعلى', [0, 8.6, 0.6], [0, 0, 0]), cam('مستوى الطاولة', [-3.8, 1.9, 5.0], [0, 0.6, -0.3])],
  record: ['wiring', 'E', 'Rt', 'I', 'V', 'P'],
  graphs: [
    { title: 'قانون أوم: التيار مع الجهد', x: 'E', y: 'I', xLabel: 'جهد البطارية (V)', yLabel: 'التيار (A)', theory: (x, v) => solve({ ...v, E: x, on: true }).I },
    { title: 'جهد البطارية حين تُحمَّل', x: 'I', y: 'V', xLabel: 'التيار (A)', yLabel: 'الجهد بين الطرفين (V)', theory: (x, v) => N(v, 'E') - x * N(v, 'r') },
  ],
  missions: [
    task('bright', 'أضئها أكثر', 'بالبطارية نفسها والمصابيح نفسها اجعل القدرة تسعة أمثال قدرتها على التوالي.', 'على التوازي يأخذ كل مصباح جهد البطارية كاملاً، فيضيء كأنه وحده. هكذا توصل مصابيح البيت.', ({ v, r }) => v.wiring === 'parallel' && Number(r.P) > 0 && [1, 2, 3].every((k) => v[`in${k}`] && v[`R${k}`] === v.R1)),
    task('break', 'مصباح يطفئ الجميع', 'وصّل على التوالي ثم أزل مصباحاً واحداً.', 'انقطع المسار الوحيد فتوقف التيار في الدارة كلها.', ({ v, r }) => v.wiring === 'series' && Number(r.I) === 0 && !!v.on && [v.in1, v.in2, v.in3].filter(Boolean).length === 2),
    task('target', 'مقاومة مطلوبة', 'اجعل المقاومة المكافئة 15 Ω بالتوصيل المركّب.', 'مثال: 10 على التوالي مع 10 توازي 10 تعطي 10 + 5.', ({ v, r }) => v.wiring === 'mixed' && Math.abs(Number(r.Rt) - 15) < 0.05),
    task('ohm', 'ارسم قانون أوم', 'سجّل أربع قراءات بجهود مختلفة من غير أن تغيّر المقاومات.', 'خط مستقيم يمر بالصفر، وميله مقلوب المقاومة.', ({ rows }) => { const g = new Map<string, Set<unknown>>(); rows.forEach((q) => { const k = `${q.wiring}${Number(q.Rt).toFixed(1)}`; g.set(k, (g.get(k) ?? new Set()).add(q.E)); }); return [...g.values()].some((s) => s.size >= 4); }),
  ],
  learn: [
    say('قانون أوم', 'التيار يزداد بزيادة الجهد وينقص بزيادة المقاومة.', 'V = I R'),
    say('التوالي', 'مسار واحد، فالتيار نفسه في الجميع، والجهد يتوزع عليها بنسبة مقاوماتها.', 'R = R₁ + R₂ + R₃'),
    say('التوازي', 'عدة مسارات، فالجهد نفسه على الجميع، والتيار يتفرّع. كل مسار جديد يقلل المقاومة الكلية.', '1/R = 1/R₁ + 1/R₂ + 1/R₃'),
    say('المقاومة الداخلية', 'البطارية نفسها تقاوم التيار. لذلك يهبط جهدها كلما سحبت تياراً أكبر، وتسخن.', 'V = E − I r'),
  ],
  quiz: [
    ask('مقاومتان 6 Ω و3 Ω على التوازي. كم المكافئة؟', '2 Ω', ['9 Ω', '4.5 Ω', '3 Ω'], '6×3 ÷ (6+3) = 2.'),
    ask('أضفت مصباحاً على التوازي مع غيره. ماذا يحدث للتيار الكلي؟', 'يزداد', ['ينقص', 'لا يتغيّر', 'يصير صفراً'], 'المقاومة الكلية نقصت بفتح مسار جديد.'),
    ask('مصباحان 10 Ω و20 Ω على التوالي. أيهما أسطع؟', '20 Ω', ['10 Ω', 'متساويان', 'لا يضيء أي منهما'], 'التيار نفسه، والقدرة I²R أكبر في الأكبر.'),
    ask('لماذا توصل أجهزة البيت على التوازي؟', 'ليأخذ كل جهاز 230 V ويعمل مستقلاً', ['لتقليل التيار', 'لتوفير الأسلاك', 'لأن التوالي أخطر'], 'إطفاء جهاز لا يؤثر في غيره.'),
    ask('بطارية 9 V ومقاومتها الداخلية 1 Ω تعطي 2 A. كم الجهد بين طرفيها؟', '7 V', ['9 V', '11 V', '4.5 V'], '9 − 2×1.'),
  ],
  note: 'النقاط الزرقاء إلكترونات تسير من القطب السالب إلى الموجب، عكس اتجاه التيار الاصطلاحي. سرعتها الحقيقية أجزاء من المليمتر في الثانية.',
});
