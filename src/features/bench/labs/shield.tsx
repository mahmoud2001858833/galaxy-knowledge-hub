import { useMemo } from 'react';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Cable, Meter, Ruler, Slab, Swarm, Tag } from '../kit/props';
import { glow, matte, metal, plastic } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';
import { pass, rate, WALLS, type Ray, type Wall } from '../models/cosmos';

const X0 = -3.6, NP = 70, SRC = { alpha: ['أمريسيوم-241', '#e2553d'], beta: ['سترونتيوم-90', '#4aa3e0'], gamma: ['سيزيوم-137', '#5fe0a0'] } as const;
const LOOK: Record<Wall, string> = { air: '#ffffff', paper: '#f4efe0', alu: '#cfd6da', concrete: '#9c978c', lead: '#565c63' };
const sizeX = (d: number) => X0 + 0.35 + d * 0.115;
interface P { x: number; y: number; z: number; vy: number; vz: number; w: number; die: number; on: boolean }
interface S { p: P[]; r: () => number; n: number; t: number; cps: number; win: number[]; acc: number; clock: number }
const thick = (v: Values) => (v.wall === 'air' ? 0 : v.wall === 'paper' ? N(v, 'x') / 100 : N(v, 'x') / 10); // cm; paper is 10 µm… per step of 0.1 mm
const real = (v: Values) => rate(T(v, 'src') as Ray, T(v, 'wall') as Wall, thick(v), N(v, 'd'));

function Scene({ sim }: { sim: Sim<S> }) {
  const w = T(sim.v, 'wall') as Wall, src = SRC[T(sim.v, 'src') as Ray], xd = sizeX(N(sim.v, 'd')), xw = X0 + 1.05, tw = w === 'air' ? 0 : w === 'paper' ? 0.02 + thick(sim.v) * 0.4 : 0.03 + thick(sim.v) * 0.115;
  const sign = useMemo(() => [0, 1, 2].map((i) => (i * Math.PI * 2) / 3 + Math.PI / 2), []);
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[X0, 0, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow material={metal('#6b7278', 0.45)}><cylinderGeometry args={[0.5, 0.56, 1.1, 48]} /></mesh>
        <mesh position={[0.46, 0.75, 0]} rotation={[0, 0, Math.PI / 2]} material={glow(src[1], 1.6)}><cylinderGeometry args={[0.1, 0.1, 0.16, 24]} /></mesh>
        <group position={[0, 0.62, 0.55]}><mesh material={matte('#f2c230', 0.6)}><circleGeometry args={[0.26, 36]} /></mesh>{sign.map((a) => <mesh key={a} position={[0, 0, 0.006]} rotation={[0, 0, a - 0.52]} material={matte('#1d2427')}><ringGeometry args={[0.07, 0.22, 16, 1, 0, 1.05]} /></mesh>)}<mesh position={[0, 0, 0.007]} material={matte('#1d2427')}><circleGeometry args={[0.045, 20]} /></mesh></group>
        <Tag at={[0, 1.45, 0]} tone="red">{src[0]}</Tag>
      </group>
      {w !== 'air' && <Slab size={[tw, 1.7, 1.7]} position={[xw + tw / 2, 0.88, 0]} color={LOOK[w]} radius={0.008} />}
      {w !== 'air' && <Tag at={[xw + tw / 2, 2.0, 0]} tone="gold">{WALLS[w][0]}</Tag>}
      <group position={[xd, 0.75, 0]}>
        <mesh position={[0.62, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={metal('#c7ccd0', 0.2)}><cylinderGeometry args={[0.24, 0.24, 1.2, 40]} /></mesh><mesh position={[0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={matte('#d9c9a0', 0.4)}><cylinderGeometry args={[0.2, 0.2, 0.03, 40]} /></mesh>
        <mesh position={[0.65, -0.48, 0]} castShadow material={plastic('#24323a')}><boxGeometry args={[0.35, 0.54, 0.6]} /></mesh><Tag at={[0.6, 0.55, 0]}>عدّاد غايغر</Tag>
      </group>
      <Cable color="#1d2427" points={[[xd + 1.2, 0.75, 0], [xd + 1.6, 0.3, 0.6], [2.9, 0.08, 1.4]]} />
      <Meter position={[2.2, 0, 1.6]} w={1.8} color="#e0a526" lines={() => [sim.s.cps < 100 ? sim.s.cps.toFixed(1) : sim.s.cps.toFixed(0), 'عدّة في الثانية']} />
      <Ruler length={6.3} position={[X0 + 0.35, 0.01, 1.05]} per={0.115} step={10} unit="cm" />
      <Swarm count={NP} r={T(sim.v, 'src') === 'alpha' ? 0.075 : 0.045} detail={10} material={glow(src[1], 2.4)} place={(i, o) => { const p = sim.s.p[i]; if (!p.on) { o.scale.setScalar(0); return; } o.position.set(p.x, 0.75 + p.y + (T(sim.v, 'src') === 'gamma' ? Math.sin(p.x * 16) * 0.04 : 0), p.z); }} />
    </group>
  );
}
export default defineLab<S>({
  id: 'nuclear-applications', subject: 'physics', stage: 'bench', reach: 4.8, wide: true, timed: true, speeds: [0.5, 1, 3],
  title: 'الإشعاع والوقاية منه', aim: 'ضع حواجز مختلفة بين مصدر مشع وعدّاد غايغر، واكتشف ما الذي يوقف كل نوع من الإشعاع.',
  params: [
    pick('src', 'المصدر المشع', [['alpha', 'ألفا α', '#e2553d'], ['beta', 'بيتا β', '#4aa3e0'], ['gamma', 'غاما γ', '#5fe0a0']], 'gamma', { restarts: true }),
    pick('wall', 'الحاجز', (Object.keys(WALLS) as Wall[]).map((k) => [k, WALLS[k][0], k === 'air' ? undefined : LOOK[k]]), 'air', { restarts: true }),
    rng('x', 'سُمك الحاجز', 1, 100, 1, 10, 'mm', { show: (v) => v.wall !== 'air', restarts: true, hint: 'الورق أرقّ بعشر مرات من الرقم المكتوب.' }), rng('d', 'بُعد العدّاد عن المصدر', 2, 50, 1, 20, 'cm', { restarts: true }),
  ],
  readings: [rd('cps', 'معدل العد', '/s', 1), rd('n', 'مجموع العدّات', '', 0), rd('mean', 'المعدل من بداية القياس', '/s', 1), rd('err', 'الخطأ العشوائي', '%', 1), rd('through', 'نافذ من الحاجز', '%', 1)],
  init: () => ({ p: Array.from({ length: NP }, () => ({ x: 0, y: 0, z: 0, vy: 0, vz: 0, w: 0, die: 0, on: false })), r: dice(17), n: 0, t: 0, cps: 0, win: [], acc: 0, clock: 0 }),
  step: (s, v, dt) => {
    const m = real(v) * dt, r = s.r; let c = 0; if (m > 30) c = Math.max(0, Math.round(m + Math.sqrt(m) * Math.sqrt(-2 * Math.log(r())) * Math.cos(6.283 * r()))); else { let q = Math.exp(-m), u = r(); while (u > q) { u -= q; c++; q *= m / c; } }
    s.n += c; s.t += dt; s.acc += c; s.clock += dt; if (s.clock > 0.5) { s.win.push(s.acc / s.clock); if (s.win.length > 6) s.win.shift(); s.acc = 0; s.clock = 0; s.cps = s.win.reduce((a, b) => a + b, 0) / s.win.length; }
    const far = pass(T(v, 'src') as Ray, T(v, 'wall') as Wall, thick(v)), end = sizeX(N(v, 'd')), xw = X0 + 1.05, tw = v.wall === 'air' ? 0 : 0.03 + thick(v) * 0.115, sp = v.src === 'gamma' ? 5 : v.src === 'beta' ? 4 : 2, air = v.src === 'alpha' ? X0 + 0.35 + 4 * 0.115 + 0.35 : 99;
    for (const p of s.p) { if (!p.on) { if (r() < dt * 1.4) { p.on = true; p.x = X0 + 0.5; p.y = p.z = 0; p.vy = (r() - 0.5) * 0.45; p.vz = (r() - 0.5) * 0.45; p.die = r() < far ? 99 : xw + r() * tw; if (v.wall === 'air') p.die = 99; p.die = Math.min(p.die, air); } continue; } p.x += sp * dt; p.y += p.vy * dt * sp * 0.4; p.z += p.vz * dt * sp * 0.4; if (p.x > p.die || p.x > 5 || (p.x > end && Math.hypot(p.y, p.z) < 0.22)) p.on = false; }
  },
  read: (s, v) => ({ cps: s.cps, n: s.n, mean: s.t ? s.n / s.t : 0, err: s.n ? 100 / Math.sqrt(s.n) : 100, through: 100 * pass(T(v, 'src') as Ray, T(v, 'wall') as Wall, thick(v)), id2: 1000 / N(v, 'd') ** 2 }),
  Scene,
  views: [cam('الجهاز كامل', [0, 3.6, 8.6], [-0.1, 0.8, 0]), cam('المصدر والحاجز', [-3.4, 1.8, 3.8], [-2.8, 0.8, 0]), cam('العدّاد', [1.6, 1.9, 4.6], [0.4, 0.8, 0.4])],
  record: ['src', 'wall', 'x', 'd', 'mean'],
  graphs: [
    { title: 'قانون التربيع العكسي', x: 'id2', y: 'mean', xLabel: '1000 ÷ مربع البعد (cm⁻²)', yLabel: 'معدل العد (/s)', show: (v) => v.src === 'gamma', theory: (x, v) => (x * 40000 * pass('gamma', T(v, 'wall') as Wall, thick(v))) / 1000 + 0.4 },
    { title: 'امتصاص غاما في الحاجز', x: 'x', y: 'mean', xLabel: 'السُمك (mm)', yLabel: 'معدل العد (/s)', show: (v) => v.src === 'gamma' && v.wall !== 'air', theory: (x, v) => rate('gamma', T(v, 'wall') as Wall, x / 10, N(v, 'd')) },
  ],
  missions: [
    task('paper', 'ورقة تكفي', 'أوقف جسيمات ألفا بورقة والعدّاد على بعد أقل من 4 cm.', 'ألفا ثقيلة ومزدوجة الشحنة فتفقد طاقتها سريعاً. خطرها حين تدخل الجسم بالهواء أو الطعام.', ({ v, s }) => v.src === 'alpha' && v.wall === 'paper' && N(v, 'd') < 4 && s.t > 2),
    task('beta', 'صفيحة ألمنيوم', 'أوقف بيتا كلياً بأقل سُمك ألمنيوم (5 mm أو أقل).', 'إلكترونات سريعة، توقفها بضعة مليمترات من الألمنيوم.', ({ v, r }) => v.src === 'beta' && v.wall === 'alu' && N(v, 'x') <= 5 && Number(r.through) < 0.1),
    task('half', 'سُمك النصف', 'مع غاما والرصاص، جد السُمك الذي ينفذ منه نصف الإشعاع تقريباً (45–55%).', 'نحو 5.5 mm. كل 5.5 mm أخرى تقسم الباقي على اثنين، فلا يصل إلى الصفر أبداً.', ({ v, r }) => v.src === 'gamma' && v.wall === 'lead' && Number(r.through) > 45 && Number(r.through) < 58),
    task('square', 'ابتعد مرتين', 'مع غاما وبلا حاجز، سجّل قراءتين البعد في الثانية ضعف الأولى، كل منهما بعد 500 عدّة.', 'هبط المعدل إلى الربع. الابتعاد أرخص وسيلة وقاية.', ({ rows }) => { const g = rows.filter((q) => q.src === 'gamma' && q.wall === 'air'); return g.some((a) => g.some((b) => Number(b.d) === 2 * Number(a.d))); }),
  ],
  learn: [
    say('ثلاثة أنواع', 'ألفا نواة هيليوم، وبيتا إلكترون سريع، وغاما ضوء عالي الطاقة. كلما كان الإشعاع أشد تفاعلاً مع المادة قصرت مسافته.'),
    say('الامتصاص', 'كل طبقة تمتص النسبة نفسها مما يصلها.', 'I = I₀ e^(−μx)'),
    say('ثلاث قواعد للوقاية', 'أقل وقت ممكن، وأبعد مسافة ممكنة، وحاجز مناسب.'),
    say('استعمالات نافعة', 'أمريسيوم-241 في كاشف الدخان، وتكنيشيوم-99m في تصوير القلب والعظام، وغاما في تعقيم الأدوات الطبية وعلاج السرطان.'),
    say('العد عشوائي', 'لا نعرف متى تنحل نواة بعينها. لذلك تتذبذب القراءة، ويقل الخطأ كلما طال القياس.', 'الخطأ النسبي = 1/√N'),
  ],
  quiz: [
    ask('أي إشعاع هو الأكثر نفاذاً؟', 'غاما', ['ألفا', 'بيتا', 'كلها متساوية'], 'لا كتلة له ولا شحنة.'),
    ask('ابتعدت عن مصدر غاما ثلاثة أمثال المسافة. كم يصير المعدل؟', 'التسع', ['الثلث', 'السدس', 'النصف'], 'قانون التربيع العكسي.'),
    ask('سُمك النصف 5 mm. كم ينفذ من 15 mm؟', '12.5%', ['33%', '25%', 'صفر'], '½ × ½ × ½.'),
    ask('لماذا يرتدي فني الأشعة رداء رصاص؟', 'الرصاص كثيف ويمتص الأشعة جيداً', ['لأنه خفيف', 'لأنه موصل', 'ليبقى دافئاً'], 'العدد الذري الكبير يزيد الامتصاص.'),
    ask('عددت 10,000 عدّة. كم الخطأ العشوائي؟', '1%', ['10%', '0.01%', '100%'], '1/√10000.'),
  ],
  note: 'عدد الجسيمات المرسوم رمزي. المعدلات محسوبة من معاملات الامتصاص الحقيقية عند 662 keV لغاما.',
});
