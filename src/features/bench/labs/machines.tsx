import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Arrow, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { matte, metal, plastic, woodMat } from '../kit/materials';
import { effortNeeded, efficiency, gears, lever, machineEff, outSpeed, outTorque, pulley, ramp } from '../models/applied';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const KIND: [string, string][] = [['gears', 'مجموعة تروس'], ['lever', 'رافعة'], ['pulley', 'بكرات'], ['ramp', 'مستوى مائل']];
interface S { a: number; lift: number; t: number; work: number; seen: Set<string> }
const kd = (v: Values) => T(v, 'kind');
/** One gear with `n` teeth, drawn as a hub and its teeth. */
function Gear({ n, r, spin, color }: { n: number; r: number; spin: React.RefObject<THREE.Group | null>; color: string }) {
  const tooth = useGeo(() => new THREE.BoxGeometry(0.1, 0.16, 0.22), []);
  return (
    <group ref={spin}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={metal(color, 0.3)}><cylinderGeometry args={[r, r, 0.2, 40]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={metal('#4a5560', 0.3)}><cylinderGeometry args={[r * 0.22, r * 0.22, 0.26, 18]} /></mesh>
      <Swarm count={n} r={1} geometry={tooth} material={metal(color, 0.3)} place={(i, o) => { const a = (i / n) * 6.283; o.position.set(Math.cos(a) * (r + r * 0.09), Math.sin(a) * (r + r * 0.09), 0); o.rotation.set(0, 0, a); o.scale.set(r * 2.5, r * 0.95, 1); }} />
    </group>
  );
}
function MA(v: Values) {
  switch (kd(v)) {
    case 'gears': return gears([N(v, 't1'), N(v, 't2')]).ratio;
    case 'lever': return lever(N(v, 'arm'), 120 - N(v, 'arm'));
    case 'pulley': return pulley(N(v, 'ropes'));
    default: return ramp(N(v, 'len'), N(v, 'high'));
  }
}
function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, k = kd(v), m = MA(v), load = N(v, 'load'), eff = v.friction === false ? 100 : machineEff(m);
  const need = effortNeeded(load, m, eff / 100), g1 = useRef<THREE.Group>(null), g2 = useRef<THREE.Group>(null), g3 = useRef<THREE.Group>(null), beam = useRef<THREE.Group>(null);
  const r1 = N(v, 't1') * 0.022, r2 = N(v, 't2') * 0.022;
  useFrame(() => {
    const w = sim.running ? sim.wall : sim.s.t;
    if (g1.current) g1.current.rotation.z = w * 1.1;
    if (g2.current) g2.current.rotation.z = -w * 1.1 * (N(v, 't1') / N(v, 't2'));
    if (g3.current) g3.current.rotation.z = w * 1.1 * (N(v, 't1') / N(v, 't3'));
    if (beam.current) beam.current.rotation.z = Math.sin(w * 0.8) * 0.18;
  });
  const bars = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, W, H);
    const rows: [string, number, string][] = [['القوة بلا آلة', load, '#c8322b'], ['القوة مع الآلة', need, '#2f8f4a'], ['الفائدة الآلية', m * 40, '#2f6f9a']];
    const top = Math.max(load, need, m * 40) * 1.15;
    rows.forEach((q, i) => { const y = H * (0.22 + i * 0.26); c.fillStyle = q[2]; c.fillRect(W * 0.06, y - H * 0.075, (W * 0.62 * q[1]) / top, H * 0.15); c.fillStyle = '#16252c'; c.font = `700 ${H * 0.11}px sans-serif`; c.direction = 'rtl'; c.textAlign = 'right'; c.fillText(`${q[0]}: ${i === 2 ? m.toFixed(2) : q[1].toFixed(0) + ' N'}`, W * 0.97, y + H * 0.04); });
  }, [load, need, m]);
  return (
    <group>
      <Bench w={10} d={4.5} />
      {k === 'gears' && <group position={[-0.6, 1.9, 0]}>
        <group position={[-r1 - 0.1, 0, 0]}><Gear n={N(v, 't1')} r={r1} spin={g1} color="#c9a227" /><Tag at={[0, -r1 - 0.35, 0]} tone="gold">{`${N(v, 't1')} سنّاً`}</Tag></group>
        <group position={[r2 + 0.1, 0, 0]}><Gear n={N(v, 't2')} r={r2} spin={g2} color="#9aa6ad" /><Tag at={[0, -r2 - 0.35, 0]}>{`${N(v, 't2')} سنّاً`}</Tag></group>
        <Tag at={[0, Math.max(r1, r2) + 0.6, 0]}>{`النسبة ${m.toFixed(2)} : 1 — الدوران ${gears([N(v, 't1'), N(v, 't2')]).sameWay ? 'بالاتجاه نفسه' : 'بالاتجاه المعاكس'}`}</Tag>
      </group>}
      {k === 'lever' && <group position={[0, 0.9, 0]}>
        <mesh position={[0, 0.2, 0]} material={matte('#8d6b4a', 0.8)}><coneGeometry args={[0.32, 0.5, 4]} /></mesh>
        <group ref={beam} position={[0, 0.44, 0]}>
          <mesh material={woodMat()}><boxGeometry args={[4.4, 0.13, 0.5]} /></mesh>
          <mesh position={[-(N(v, 'arm') / 120) * 2.2, 0.3, 0]} material={plastic('#2f6f9a', 0.4)}><boxGeometry args={[0.3, 0.4, 0.4]} /></mesh>
          <mesh position={[((120 - N(v, 'arm')) / 120) * 2.2, 0.35, 0]} material={metal('#6b7076', 0.3)}><boxGeometry args={[0.55, 0.55, 0.55]} /></mesh>
          <Tag at={[-(N(v, 'arm') / 120) * 2.2, 0.85, 0]} tone="gold">{`قوّتك ${need.toFixed(0)} N`}</Tag>
          <Tag at={[((120 - N(v, 'arm')) / 120) * 2.2, 0.95, 0]}>{`الحمل ${load} N`}</Tag>
        </group>
        <Tag at={[0, -0.4, 0]}>{`ذراع القوة ${N(v, 'arm')} cm — ذراع الحمل ${120 - N(v, 'arm')} cm`}</Tag>
      </group>}
      {k === 'pulley' && (() => { const n = N(v, 'ropes'), top = Math.ceil(n / 2), bot = Math.max(1, n - top), yT = 3.25, yB = 1.35, X = (i: number, c: number) => -0.28 * (c - 1) + i * 0.56;
        return <group position={[0, 0.4, 0]}>
          <mesh position={[0, 3.6, 0]} material={metal('#6b7076', 0.3)}><boxGeometry args={[3.6, 0.18, 0.6]} /></mesh>
          {Array.from({ length: top }, (_, i) => <mesh key={`t${i}`} position={[X(i, top), yT, 0]} rotation={[Math.PI / 2, 0, 0]} material={metal('#c9a227', 0.3)}><cylinderGeometry args={[0.24, 0.24, 0.16, 24]} /></mesh>)}
          {Array.from({ length: top }, (_, i) => <mesh key={`h${i}`} position={[X(i, top), 3.45, 0]} material={metal('#8d949a', 0.3)}><boxGeometry args={[0.07, 0.3, 0.07]} /></mesh>)}
          {Array.from({ length: bot }, (_, i) => <mesh key={`b${i}`} position={[X(i, bot), yB, 0]} rotation={[Math.PI / 2, 0, 0]} material={metal('#c9a227', 0.3)}><cylinderGeometry args={[0.24, 0.24, 0.16, 24]} /></mesh>)}
          {Array.from({ length: n }, (_, i) => <mesh key={`r${i}`} position={[-0.3 * (n - 1) + i * 0.6, (yT + yB) / 2, 0.2]} material={matte('#8d6b4a', 0.8)}><cylinderGeometry args={[0.028, 0.028, yT - yB, 8]} /></mesh>)}
          <mesh position={[-0.3 * (n - 1) - 0.42, (yT + 0.55) / 2 + 0.1, 0.2]} material={matte('#8d6b4a', 0.8)}><cylinderGeometry args={[0.028, 0.028, yT - 0.55, 8]} /></mesh>
          <mesh position={[0, yB - 0.3, 0]} material={metal('#8d949a', 0.3)}><boxGeometry args={[Math.max(0.9, 0.6 * bot), 0.14, 0.6]} /></mesh>
          <mesh position={[0, yB - 0.85, 0]} material={plastic('#b2563f', 0.5)}><boxGeometry args={[1.0, 0.9, 0.8]} /></mesh>
          <Tag at={[0, yB - 1.5, 0]}>{`الحمل ${load} N`}</Tag>
          <Tag at={[-0.3 * (n - 1) - 0.42, 0.45, 0.2]} tone="gold">{`شدّك ${need.toFixed(0)} N`}</Tag>
          <Arrow from={() => new THREE.Vector3(-0.3 * (n - 1) - 0.42, 0.8, 0.2)} vec={() => new THREE.Vector3(0, -Math.min(1.1, 0.35 + need / 500), 0)} color="#c8322b" width={0.05} />
          <Tag at={[1.9, 2.6, 0]}>{`${n} حبال تحمل الكتلة`}</Tag>
        </group>; })()}
      {k === 'ramp' && <group position={[-1.6, 0.3, 0]}>
        <mesh position={[1.6, N(v, 'high') * 0.16, 0]} rotation={[0, 0, -Math.atan2(N(v, 'high'), N(v, 'len'))]} material={woodMat()}><boxGeometry args={[N(v, 'len') * 0.42, 0.12, 1.1]} /></mesh>
        <mesh position={[3.2, (N(v, 'high') * 0.32) / 2, 0]} material={matte('#8d6b4a', 0.8)}><boxGeometry args={[0.3, N(v, 'high') * 0.32, 1.1]} /></mesh>
        <mesh position={[1.1, N(v, 'high') * 0.16 + 0.42, 0]} rotation={[0, 0, -Math.atan2(N(v, 'high'), N(v, 'len'))]} material={plastic('#b2563f', 0.5)}><boxGeometry args={[0.8, 0.62, 0.8]} /></mesh>
        <Tag at={[1.2, N(v, 'high') * 0.16 + 1.1, 0]} tone="gold">{`ادفع بـ ${need.toFixed(0)} N بدل ${load} N`}</Tag>
        <Tag at={[1.6, -0.35, 0]}>{`طول ${N(v, 'len')} m — ارتفاع ${N(v, 'high')} m`}</Tag>
      </group>}
      <Panel position={[3.1, 1.3, -1.2]} w={3.6} h={2.0} px={620} every={0.25} draw={bars} />
    </group>
  );
}
export default defineLab<S>({
  id: 'mechanical-engineering', subject: 'engineering', stage: 'bench', reach: 7, wide: true, timed: true, autoplay: true,
  title: 'الآلات البسيطة والتروس', aim: 'أربع آلات تضاعف قوتك: جرّبها وقِس ما تكسبه في القوة وما تدفعه مسافةً وزمناً.',
  params: [pick('kind', 'الآلة', KIND, 'gears', { restarts: true }),
    rng('t1', 'أسنان الترس القائد', 8, 40, 1, 12, '', { show: (v) => v.kind === 'gears' }), rng('t2', 'أسنان الترس المقود', 8, 60, 1, 36, '', { show: (v) => v.kind === 'gears' }), rng('t3', 'أسنان ترس وسيط', 8, 40, 1, 20, '', { show: () => false }), rng('rpm', 'سرعة المحرّك', 60, 2400, 20, 1200, 'دورة/د', { show: (v) => v.kind === 'gears' }),
    rng('arm', 'ذراع القوة', 10, 110, 5, 90, 'cm', { show: (v) => v.kind === 'lever' }),
    rng('ropes', 'عدد الحبال الحاملة', 1, 6, 1, 3, '', { show: (v) => v.kind === 'pulley' }),
    rng('len', 'طول المستوى', 2, 12, 0.5, 6, 'm', { show: (v) => v.kind === 'ramp' }), rng('high', 'الارتفاع', 0.5, 4, 0.5, 1.5, 'm', { show: (v) => v.kind === 'ramp' }),
    rng('load', 'الحمل', 50, 1200, 10, 600, 'N'), flip('friction', 'احسب الاحتكاك', true)],
  readings: [rd('ma', 'الفائدة الآلية', '', 2), rd('need', 'القوة المطلوبة منك', 'N', 0), rd('gainN', 'ما وفّرته', 'N', 0), rd('dist', 'المسافة التي تقطعها', 'م لكل متر', 2), rd('eff', 'الكفاءة', '%', 0), rd('extra', 'قراءة الآلة')],
  init: () => ({ a: 0, lift: 0, t: 0, work: 0, seen: new Set() }),
  step: (s, _v, dt) => { s.t += dt; },
  read: (_s, v) => {
    const m = MA(v), load = N(v, 'load'), eff = v.friction === false ? 100 : machineEff(m), need = effortNeeded(load, m, eff / 100);
    const extra = kd(v) === 'gears' ? `${outSpeed(N(v, 'rpm'), m).toFixed(0)} دورة/د و ${outTorque(10, m, eff / 100).toFixed(1)} N·m` : kd(v) === 'lever' ? `العزم ${(need * N(v, 'arm')).toFixed(0)} N·cm على الجهتين` : kd(v) === 'pulley' ? `${N(v, 'ropes')} حبال تحمل` : `الزاوية ${((Math.asin(Math.min(1, N(v, 'high') / N(v, 'len'))) * 180) / Math.PI).toFixed(0)}°`;
    return { ma: m, need, gainN: load - need, dist: m, eff, extra, kind: KIND.find((q) => q[0] === kd(v))![1], load };
  },
  Scene,
  views: [cam('المشهد كامل', [0.6, 2.4, 9.8], [0.4, 1.6, 0]), cam('الآلة', [-0.6, 1.9, 5.2], [-0.6, 1.7, 0]), cam('اللوحة', [3.1, 1.6, 4.0], [3.1, 1.3, -1.2])],
  record: ['kind', 'load', 'ma', 'need', 'eff'],
  graphs: [{ title: 'القوة المطلوبة مع الفائدة الآلية', x: 'ma', y: 'need', xLabel: 'الفائدة الآلية', yLabel: 'القوة (N)' }],
  missions: [
    task('third', 'ارفع 600 بثلث القوة', 'اختر البكرات واجعل عدد الحبال ثلاثة.', 'ثلاثة حبال تتقاسم الحمل، فتشدّ ثلثه فقط — لكنك تسحب ثلاثة أمتار من الحبل لكل متر ارتفاع.', ({ v, r }) => kd(v) === 'pulley' && N(v, 'ropes') >= 3 && Number(r.need) < Number(r.load) / 2.4),
    task('torque', 'سرعة مقابل عزم', 'في التروس اجعل المقود ثلاثة أمثال القائد على الأقل.', 'السرعة تقسم على النسبة والعزم يضرب فيها. هذا سرّ علبة التروس في السيارة والدراجة.', ({ v, r }) => kd(v) === 'gears' && Number(r.ma) >= 3),
    task('lever', 'قانون العزوم', 'في الرافعة اجعل القوة المطلوبة أقل من ربع الحمل.', 'العزم = القوة × الذراع، ويتساوى الطرفان عند التوازن. أرخميدس قال: أعطوني نقطة ارتكاز أحرّك الأرض.', ({ v, r }) => kd(v) === 'lever' && Number(r.need) < Number(r.load) / 4),
    task('nofree', 'لا شيء مجاناً', 'سجّل الآلة نفسها بالاحتكاك وبدونه، ولاحظ الكفاءة.', 'الشغل الخارج لا يتجاوز الداخل أبداً. ما تكسبه في القوة تدفعه مسافةً، والاحتكاك يأخذ حصته أيضاً.', ({ rows }) => rows.some((q) => Number(q.eff) > 99) && rows.some((q) => Number(q.eff) < 92)),
    task('ramp', 'المستوى المائل', 'اجعل طول المستوى خمسة أمثال ارتفاعه.', 'الدفع يصير خُمس الوزن على طول خمسة أمثال. هكذا بنى المصريون القدماء بالأهرام، وهكذا يعمل البرغي والإسفين.', ({ v, r }) => kd(v) === 'ramp' && Number(r.ma) >= 4.6),
  ],
  learn: [
    say('الفائدة الآلية', 'نسبة الحمل إلى القوة التي تبذلها. آلة بفائدة 4 تجعلك ترفع 400 نيوتن بمئة.', 'MA = الحمل ÷ القوة'),
    say('قانون حفظ الشغل', 'الشغل الداخل = الشغل الخارج + الفاقد. ما تكسبه في القوة تخسره في المسافة.', 'F₁·d₁ = F₂·d₂'),
    say('التروس', 'نسبة الأسنان تحدد كل شيء: المقود الأكبر أبطأ وأقوى، والترس الوسيط يعكس الاتجاه فقط.', 'ω₂ = ω₁ × (n₁ ÷ n₂)'),
    say('الرافعة', 'عند التوازن تتساوى العزوم حول نقطة الارتكاز.', 'F₁·a₁ = F₂·a₂'),
    say('الكفاءة', 'الاحتكاك يحوّل جزءاً من الشغل إلى حرارة، فلا تبلغ آلة حقيقية 100%.'),
  ],
  quiz: [
    ask('ترس قائد 12 سنّاً يدير مقوداً 36. السرعة؟', 'تصير الثلث', ['ثلاثة أمثال', 'لا تتغيّر', 'النصف'], 'تقسم على النسبة.'),
    ask('وفي المثال نفسه، العزم؟', 'ثلاثة أمثال', ['الثلث', 'لا يتغيّر', 'الضعف'], 'عكس السرعة.'),
    ask('بكرة بأربعة حبال حاملة ترفع 800 N بـ…', '200 N', ['800 N', '400 N', '100 N'], 'الحمل يتوزع.'),
    ask('هل تعطي الآلة البسيطة طاقة مجانية؟', 'لا، تعيد توزيع القوة والمسافة', ['نعم', 'نعم إذا كانت ملساء', 'أحياناً'], 'حفظ الطاقة.'),
    ask('مستوى مائل طوله 6 م وارتفاعه 2 م. الفائدة؟', '3', ['2', '6', '12'], 'الطول ÷ الارتفاع.'),
  ],
  note: 'الكفاءة مقدّرة من نموذج احتكاك بسيط يزيد مع الفائدة الآلية.',
});
