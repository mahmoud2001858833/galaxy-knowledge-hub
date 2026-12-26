import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Beaker, Meter, Pool, Swarm, Tag, Thermometer, useGeo } from '../kit/props';
import { glow, matte, metal, plastic } from '../kit/materials';
import { blobby } from '../kit/lump';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';

/** [name, reactant 1, reactant 2, balanced coefficients, text, molar masses, products, heat kJ per mole of "extent", kind] */
const RX = {
  sodium: { name: 'صوديوم + ماء', a: 'Na', b: 'H₂O', k: [2, 2, 2, 1], eq: ['Na', 'H₂O', 'NaOH', 'H₂'], M: [22.99, 18.015, 39.997, 2.016], H: 368, gas: 1, kind: 'إحلال', liquid: ['#e8f3f7', '#f0a8c8'], solid: '#dfe3e6', left: '#dfe3e6' },
  zinc: { name: 'خارصين + حمض', a: 'Zn', b: 'HCl', k: [1, 2, 1, 1], eq: ['Zn', 'HCl', 'ZnCl₂', 'H₂'], M: [65.38, 36.46, 136.3, 2.016], H: 153, gas: 1, kind: 'إحلال', liquid: ['#e8f3f7', '#e4eef2'], solid: '#9aa5ad', left: '#9aa5ad' },
  marble: { name: 'رخام + حمض', a: 'CaCO₃', b: 'HCl', k: [1, 2, 1, 1, 1], eq: ['CaCO₃', 'HCl', 'CaCl₂', 'H₂O', 'CO₂'], M: [100.09, 36.46, 110.98, 18.015, 44.01], H: 15, gas: 1, kind: 'حمض مع كربونات', liquid: ['#e8f3f7', '#e6ecec'], solid: '#f2efe6', left: '#f2efe6' },
  copper: { name: 'حديد + كبريتات النحاس', a: 'Fe', b: 'CuSO₄', k: [1, 1, 1, 1], eq: ['Fe', 'CuSO₄', 'FeSO₄', 'Cu'], M: [55.85, 159.6, 151.9, 63.55], H: 150, gas: 0, kind: 'إحلال', liquid: ['#2f86d8', '#a8cfa0'], solid: '#6d7478', left: '#b5673a' },
  silver: { name: 'نترات الفضة + ملح', a: 'AgNO₃', b: 'NaCl', k: [1, 1, 1, 1], eq: ['AgNO₃', 'NaCl', 'AgCl', 'NaNO₃'], M: [169.87, 58.44, 143.32, 84.99], H: 65, gas: 0, kind: 'ترسيب', liquid: ['#e8f3f7', '#eceff0'], solid: '', left: '#f7f7f4' },
  blue: { name: 'كبريتات النحاس + صودا', a: 'CuSO₄', b: 'NaOH', k: [1, 2, 1, 1], eq: ['CuSO₄', 'NaOH', 'Cu(OH)₂', 'Na₂SO₄'], M: [159.6, 39.997, 97.56, 142.04], H: 60, gas: 0, kind: 'ترسيب', liquid: ['#2f86d8', '#cfe4ee'], solid: '', left: '#3f9fe0' },
} as const;
type Id = keyof typeof RX;
interface S { x: number; on: boolean; T: number; t: number; bub: { x: number; y: number; z: number; k: number }[]; r: () => number; pop: number }
const rx = (v: Values) => RX[T(v, 'rx') as Id], full = (v: Values) => Math.min(N(v, 'a') / rx(v).k[0], N(v, 'b') / rx(v).k[1]) / 1000; // moles of extent
const balanced = (v: Values) => { const k = rx(v).k, c = [N(v, 'c1'), N(v, 'c2'), N(v, 'c3'), N(v, 'c4'), ...(k.length > 4 ? [N(v, 'c5')] : [])], q = c[0] / k[0]; return q > 0 && c.every((x, i) => Math.abs(x - k[i] * q) < 1e-9); };

function Scene({ sim }: { sim: Sim<S> }) {
  const q = rx(sim.v), fr = () => (full(sim.v) ? sim.s.x / full(sim.v) : 0), a = useMemo(() => new THREE.Color(), []), b = useMemo(() => new THREE.Color(), []), lump = useGeo(() => blobby(5, 0.22, 0.32), []), na = T(sim.v, 'rx') === 'sodium', size = () => Math.cbrt(Math.max(0, 1 - (sim.s.x * q.k[0] * 1000) / N(sim.v, 'a'))) * Math.cbrt(N(sim.v, 'a') / 20);
  const bits = useMemo(() => { const r = dice(14); return Array.from({ length: 240 }, () => [Math.sqrt(r()) * 1.0, r() * 6.283, r(), r()]); }, []), swirl = q.left && !q.solid;
  return (
    <group>
      <Bench w={10} d={5} />
      <group position={[-0.6, 0, 0]}>
        <mesh position={[0, 0.04, 0]} receiveShadow material={plastic('#eceae2', 0.5)}><cylinderGeometry args={[1.5, 1.5, 0.08, 64]} /></mesh>
        <Beaker position={[0, 0.08, 0]} r={1.15} h={2.3} level={0} /><Pool position={[0, 0.08, 0]} r={1.1} h={() => 1.35} tint={(c) => c.copy(a.set(q.liquid[0])).lerp(b.set(q.liquid[1]), Math.min(1, fr() * 1.05))} opacity={0.55} />
        {q.solid && <group position={[na ? Math.cos(sim.s.t * 1.7) * 0.6 : 0, na ? 1.5 : 0.32, na ? Math.sin(sim.s.t * 2.3) * 0.5 : 0]} scale={sim.s.on ? size() : 0.001}><mesh geometry={lump} castShadow material={na ? metal('#dfe3e6', 0.25) : T(sim.v, 'rx') === 'marble' ? matte('#f2efe6', 0.8) : metal(new THREE.Color(q.solid).lerp(new THREE.Color(q.left), Math.min(1, fr() * 1.2)).getStyle(), 0.45)} />{na && sim.s.on && fr() < 0.98 && <><mesh position={[0, 0.5, 0]} material={glow('#ff9a24', 1.7)} scale={[1.1, 1.9 + Math.sin(sim.s.t * 31) * 0.4, 1.1]}><coneGeometry args={[0.16, 0.6, 16]} /></mesh><pointLight color="#ffb84a" intensity={14} distance={5} position={[0, 0.5, 0]} /></>}</group>}
        {!sim.s.on && q.solid && <group position={[1.9, 0.3, 0.6]}><mesh geometry={lump} castShadow material={matte(q.solid, 0.6)} scale={Math.cbrt(N(sim.v, 'a') / 20)} /><Tag at={[0, 0.6, 0]}>{q.a}</Tag></group>}
        <Swarm count={sim.s.bub.length} r={0.045} detail={10} material={plastic('#eef7fb', 0.1)} place={(i, o) => { const p = sim.s.bub[i]; if (p.k <= 0) { o.scale.setScalar(0); return; } o.position.set(p.x, p.y, p.z); o.scale.setScalar(p.k); }} />
        <Swarm count={240} r={0.045} detail={7} material={matte('#ffffff', 0.75)} place={(i, o, c) => { const p = bits[i], f = fr(); if ((q.gas || !(swirl || T(sim.v, 'rx') === 'copper')) || i > f * 240) { o.scale.setScalar(0); return; } const age = Math.min(1, Math.max(0, f * 1.6 - p[2] * 0.6)), y = swirl ? 0.15 + (1 - age) * p[3] * 1.2 + age * p[3] * 0.28 : 0.13 + p[3] * 0.1; o.position.set(Math.cos(p[1] + sim.wall * 0.12 * (1 - age)) * p[0], y, Math.sin(p[1] + sim.wall * 0.12 * (1 - age)) * p[0]); o.scale.setScalar(0.6 + p[3] * 0.7); c.set(q.left); }} />
        <Tag at={[0, 2.65, 0]} tone="gold">{q.name}</Tag>{sim.s.on && q.gas > 0 && fr() < 1 && <Tag at={[1.0, 1.9, 0.5]} tone="blue">{`يتصاعد ${q.eq[q.eq.length - 1]}`}</Tag>}
      </group>
      <group position={[0.95, 0, 0.75]}><Thermometer h={2.2} level={() => (sim.s.T - 10) / 90} /></group>
      <Meter position={[2.6, 0, 1.0]} w={1.7} lines={() => [sim.s.T.toFixed(1), '°C  حرارة المحلول']} />
    </group>
  );
}
export default defineLab<S>({
  id: 'chemical-reactions', subject: 'chemistry', stage: 'bench', reach: 4.6, wide: true, timed: true, autoplay: true, speeds: [0.5, 1, 3],
  title: 'التفاعلات الكيميائية', aim: 'وازن المعادلة، ثم امزج المواد وراقب ما يحدث، واحسب كم ينتج قبل أن تجرّب.',
  params: [
    pick('rx', 'التفاعل', Object.entries(RX).map(([k, q]) => [k, q.name]), 'sodium', { restarts: true }), rng('a', 'المادة الأولى', 2, 60, 1, 20, 'mmol', { restarts: true }), rng('b', 'المادة الثانية', 2, 120, 1, 60, 'mmol', { restarts: true }),
    rng('c1', 'معامل المتفاعل الأول', 1, 6, 1, 1), rng('c2', 'معامل المتفاعل الثاني', 1, 6, 1, 1), rng('c3', 'معامل الناتج الأول', 1, 6, 1, 1), rng('c4', 'معامل الناتج الثاني', 1, 6, 1, 1), rng('c5', 'معامل الناتج الثالث', 1, 6, 1, 1, '', { show: (v) => rx(v).k.length > 4 }),
  ],
  readings: [rd('eq', 'المعادلة'), rd('bal', 'الموازنة'), rd('limit', 'المادة المحددة'), rd('done', 'اكتمل', '%', 0), rd('mass', 'كتلة الناتج الأول', 'g', 3), rd('gasV', 'حجم الغاز (25 °C)', 'mL', 0, (v) => rx(v).gas > 0), rd('kind', 'النوع')],
  init: () => ({ x: 0, on: false, T: 25, t: 0, r: dice(9), pop: 0, bub: Array.from({ length: 90 }, () => ({ x: 0, y: 0, z: 0, k: 0 })) }),
  step: (s, v, dt) => {
    s.t += dt; const f = full(v), q = rx(v), na = v.rx === 'sodium'; let going = 0; if (s.on && s.x < f) { const k = v.rx === 'silver' || v.rx === 'blue' ? 0.9 : na ? 0.32 : 0.2, d = Math.min(f - s.x, (f - s.x) * k * dt + f * 0.012 * dt); s.x += d; going = d / dt / f; s.T += (d * q.H * 1000) / (4.18 * 60); if (f - s.x < f * 0.004) s.x = f; } s.T -= (s.T - 25) * 0.006 * dt;
    let make = q.gas ? going * dt * 260 : 0; for (const b of s.bub) { if (b.k > 0) { b.y += dt * (0.7 + b.k); b.x += Math.sin(s.t * 5 + b.y * 6) * dt * 0.12; if (b.y > 1.42) b.k = 0; } else if (make > 0 && s.r() < make) { make -= 1; const a = s.r() * 6.283, R = na ? 0.16 : Math.sqrt(s.r()) * 0.35; b.x = Math.cos(a) * R + (na ? Math.cos(s.t * 1.7) * 0.6 : 0); b.z = Math.sin(a) * R + (na ? Math.sin(s.t * 2.3) * 0.5 : 0); b.y = na ? 1.18 + s.r() * 0.15 : 0.25 + s.r() * 0.35; b.k = 0.4 + s.r() * 0.9; } }
  },
  read: (s, v) => { const q = rx(v), c = [N(v, 'c1'), N(v, 'c2'), N(v, 'c3'), N(v, 'c4'), N(v, 'c5')], w = (i: number) => `${c[i] > 1 ? c[i] : ''}${q.eq[i]}`, na = N(v, 'a') / q.k[0], nb = N(v, 'b') / q.k[1], G = q.k.length - 1; return { eq: `${w(0)} + ${w(1)} → ${q.eq.slice(2).map((_, i) => w(i + 2)).join(' + ')}`, bal: balanced(v) ? 'موزونة' : 'غير موزونة', limit: Math.abs(na - nb) < 1e-9 ? 'متكافئتان' : na < nb ? q.a : q.b, done: full(v) ? (100 * s.x) / full(v) : 0, mass: s.x * q.k[2] * q.M[2], gasV: q.gas ? s.x * q.k[G] * 24465 : 0, kind: q.kind, a: N(v, 'a'), name: q.name, x: s.x * 1000, T: s.T }; },
  action: { label: (s) => (s.on ? 'أعد من البداية' : 'امزج'), run: (s) => { if (s.on) { s.x = 0; s.T = 25; s.on = false; } else s.on = true; } },
  Scene,
  views: [cam('المشهد كامل', [0.6, 3.2, 8.0], [0.2, 1.2, 0]), cam('الكأس', [-0.2, 2.3, 4.2], [-0.6, 0.9, 0]), cam('من فوق', [-0.6, 5.0, 2.0], [-0.6, 0.9, 0])],
  record: ['name', 'a', 'limit', 'mass', 'gasV', 'T'],
  graphs: [{ title: 'كتلة الناتج مع كمية المادة الأولى', x: 'a', y: 'mass', xLabel: 'المادة الأولى (mmol)', yLabel: 'الناتج (g)', theory: (x, v) => { const q = rx(v); return (Math.min(x / q.k[0], N(v, 'b') / q.k[1]) / 1000) * q.k[2] * q.M[2]; } }],
  missions: [
    task('bal', 'وازن المعادلة', 'اضبط المعاملات حتى تتساوى الذرات في الطرفين لثلاثة تفاعلات (سجّل قراءة بعد كل واحد).', 'الذرات لا تفنى ولا تُخلق، بل يعاد ترتيبها. هذا قانون حفظ الكتلة.', ({ rows, v }) => balanced(v) && new Set(rows.map((r) => r.name)).size >= 2 && !rows.some((r) => r.name === rx(v).name && rows.length < 2)),
    task('sodium', 'معدن يشتعل على الماء', 'ضع الصوديوم في الماء وانتظر حتى يختفي.', 'أخف من الماء فيطفو، والهيدروجين الناتج يشتعل. صار المحلول قاعدياً فاحمرّ الفينولفثالين.', ({ v, s }) => v.rx === 'sodium' && full(v) > 0 && s.x >= full(v) * 0.99),
    task('exact', 'لا فائض', 'اختر كميتين تنفدان معاً تماماً، وأتمّ التفاعل.', 'النسبة بين المولات تأتي من المعادلة الموزونة، لا من تساوي الكتل.', ({ v, s }) => { const q = rx(v); return Math.abs(N(v, 'a') / q.k[0] - N(v, 'b') / q.k[1]) < 1e-9 && s.x > 0 && s.x >= full(v) * 0.99; }),
    task('solid', 'صلب من سائلين', 'امزج محلولين صافيين واحصل على راسب.', 'ارتبطت الأيونات في مركب لا يذوب. بالطريقة نفسها تُنزع المعادن من مياه المصانع.', ({ v, s }) => (v.rx === 'silver' || v.rx === 'blue') && s.x > full(v) * 0.9 && s.x > 0),
  ],
  learn: [
    say('الدليل على التفاعل', 'غاز أو راسب أو تغيّر لون أو حرارة أو ضوء. مجرد الذوبان ليس تفاعلاً كيميائياً عادة.'),
    say('حفظ الكتلة', 'مجموع كتل المتفاعلات يساوي مجموع كتل النواتج دائماً.'),
    say('المول', 'عدد ثابت من الجسيمات، نحسب به الذرات بالميزان.', 'n = m / M'),
    say('سلسلة النشاط', 'الحديد أنشط من النحاس فيأخذ مكانه في المحلول، ويترسب النحاس عليه.'),
    say('السلامة', 'لا تجرّب الصوديوم مع الماء في البيت. قطعة كبيرة قد تنفجر، ومحلولها يحرق الجلد.'),
  ],
  quiz: [
    ask('ما معامل H₂O في: 2Na + ? H₂O → 2NaOH + H₂', '2', ['1', '3', '4'], 'أربع ذرات هيدروجين في كل طرف.'),
    ask('0.02 mol خارصين مع 0.02 mol حمض HCl. أيهما ينفد أولاً؟', 'الحمض', ['الخارصين', 'كلاهما', 'لا ينفد شيء'], 'كل مول خارصين يحتاج إلى مولين من الحمض.'),
    ask('ما الغاز الناتج من الرخام والحمض؟', 'ثاني أكسيد الكربون', ['الهيدروجين', 'الأكسجين', 'النيتروجين'], 'يعكّر ماء الجير.'),
    ask('لماذا يبهت لون كبريتات النحاس الزرقاء حين نضع فيها حديداً؟', 'أيونات النحاس تترسب نحاساً', ['يتبخر الماء', 'يذوب الحديد فقط', 'يبرد المحلول'], 'اللون الأزرق سببه أيونات Cu²⁺.'),
    ask('ما نوع تفاعل نترات الفضة مع ملح الطعام؟', 'ترسيب', ['احتراق', 'تفكك', 'اتحاد مباشر'], 'يترسب كلوريد الفضة الأبيض.'),
  ],
});
