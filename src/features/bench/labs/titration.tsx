import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Flask, Meter, Panel, Pool, Stand, Swarm, Tag, Tube } from '../kit/props';
import { glow, matte, metal, plastic } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';
import { INDICATORS, pH, tintOf } from '../models/chem';

const ACID = { hcl: ['حمض الهيدروكلوريك HCl', 0], ch3: ['حمض الخليك (الخل)', 1.75e-5], hf: ['حمض الهيدروفلوريك', 6.6e-4] } as const;
type Ind = keyof typeof INDICATORS;
interface S { V: number; open: number; drops: { y: number; on: boolean }[]; curve: number[]; Cu: number; r: () => number; acc: number; stir: number }
const conc = (s: S, v: Values) => (v.unknown === 'yes' ? s.Cu : N(v, 'Ca'));
const now = (s: S, v: Values, V = s.V) => { const Va = N(v, 'Va'), tot = Va + V; return pH({ Ca: (conc(s, v) * Va) / tot, Ka: ACID[T(v, 'acid') as keyof typeof ACID][1], Cb: (N(v, 'Cb') * V) / tot, Kb: 0 }); };
const eq = (s: S, v: Values) => (conc(s, v) * N(v, 'Va')) / N(v, 'Cb');

function Scene({ sim }: { sim: Sim<S> }) {
  const col = useMemo(() => new THREE.Color(), []), tint = () => { const [r, g, b] = tintOf(T(sim.v, 'ind') as Ind, now(sim.s, sim.v)); return col.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const X = (q: number) => W * (0.09 + (0.88 * q) / 50), Y = (p: number) => H * (0.88 - (0.82 * p) / 14); g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const ind = T(sim.v, 'ind') as Ind; if (ind !== 'uni') { const q = INDICATORS[ind]; g.fillStyle = `rgba(${q[4].join(',')},.18)`; g.fillRect(X(0), Y(q[2]), X(50) - X(0), Y(q[1]) - Y(q[2])); } else for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${tintOf('uni', i + 0.5).map(Math.round).join(',')},.28)`; g.fillRect(X(0), Y(i + 1), X(50) - X(0), Y(i) - Y(i + 1) + 1); } g.strokeStyle = '#d5cfbf'; g.lineWidth = 1; g.beginPath(); for (let p = 0; p <= 14; p += 2) { g.moveTo(X(0), Y(p)); g.lineTo(X(50), Y(p)); } for (let q = 0; q <= 50; q += 10) { g.moveTo(X(q), Y(0)); g.lineTo(X(q), Y(14)); } g.stroke(); g.strokeStyle = '#1f4b73'; g.lineWidth = 5; g.beginPath(); const c = sim.s.curve; for (let i = 0; i < c.length; i += 2) { if (i) g.lineTo(X(c[i]), Y(c[i + 1])); else g.moveTo(X(c[i]), Y(c[i + 1])); } g.stroke(); g.fillStyle = '#c8322b'; g.beginPath(); g.arc(X(sim.s.V), Y(now(sim.s, sim.v)), 9, 0, 7); g.fill(); g.fillStyle = '#16252c'; g.font = `700 ${H * 0.055}px monospace`; g.textAlign = 'center'; for (let q = 0; q <= 50; q += 10) g.fillText(String(q), X(q), H * 0.96); for (let p = 0; p <= 14; p += 7) g.fillText(String(p), W * 0.045, Y(p) + 6); }, [sim]);
  return (
    <group>
      <Bench w={10} d={5} />
      <group position={[-1.5, 0, 0]}>
        <Stand h={4.6} arm={0.95} armY={3.4} position={[-1.25, 0, -0.2]} />
        <group position={[-0.05, 2.05, 0]}><Tube r={0.13} h={2.5} round={false} /><Pool r={0.105} h={() => 2.35 * (1 - sim.s.V / 50)} tint={(c) => c.set('#d9ecf5')} opacity={0.75} />{Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, 0.06 + i * 0.235, 0.125]} material={matte('#1f4b73')}><boxGeometry args={[i % 5 ? 0.09 : 0.16, 0.012, 0.008]} /></mesh>)}<mesh position={[0, -0.12, 0]} material={metal('#c9ced1', 0.2)}><cylinderGeometry args={[0.05, 0.03, 0.22, 16]} /></mesh><mesh position={[0.12, -0.1, 0]} rotation={[sim.s.open ? 0 : Math.PI / 2, 0, 0]} castShadow material={plastic('#c8322b', 0.35)}><boxGeometry args={[0.12, 0.06, 0.24]} /></mesh></group>
        <Swarm count={6} r={0.035} detail={14} material={plastic('#cfe6f2', 0.1)} place={(i, o) => { const d = sim.s.drops[i]; if (!d.on) { o.scale.setScalar(0); return; } o.position.set(-0.05, d.y, 0); o.scale.set(1, 1.35, 1); }} />
        <Flask position={[-0.05, 0.12, 0]} r={0.7} h={1.55} level={0.32 + 0.32 * (sim.s.V / 50)} tint={tint} /><mesh position={[-0.05, 0.06, 0]} castShadow receiveShadow material={plastic('#eceae2', 0.5)}><boxGeometry args={[1.5, 0.12, 1.3]} /></mesh>
        <Tag at={[0.55, 4.45, 0]}>NaOH في السحّاحة</Tag><Tag at={[1.0, 0.9, 0.5]} tone="gold">{T(sim.v, 'unknown') === 'yes' ? 'حمض مجهول التركيز' : ACID[T(sim.v, 'acid') as keyof typeof ACID][0]}</Tag>
        {sim.s.open > 0 && <mesh position={[-0.05, 0.2, 0]} rotation={[0, sim.s.stir, 0]} material={glow('#ffffff', 0.6)}><capsuleGeometry args={[0.025, 0.16, 4, 8]} /></mesh>}
      </group>
      <Panel position={[2.0, 1.95, -0.6]} rotation={[0, -0.24, 0]} w={3.5} h={2.6} px={760} every={0.1} draw={plot} /><Tag at={[2.0, 3.55, -0.6]}>الرقم الهيدروجيني مع حجم القاعدة</Tag>
      <Meter position={[1.0, 0, 1.6]} w={1.5} color="#2f7f78" lines={() => [now(sim.s, sim.v).toFixed(2), 'pH']} />
    </group>
  );
}
export default defineLab<S>({
  id: 'acids-bases', subject: 'chemistry', stage: 'bench', reach: 5, wide: true, timed: true, autoplay: true, speeds: [1, 3],
  title: 'معايرة حمض بقاعدة', aim: 'نقّط القاعدة على الحمض حتى يتغيّر لون الكاشف، واحسب تركيز محلول لا تعرفه.',
  params: [
    pick('unknown', 'العيّنة', [['no', 'تركيز معروف'], ['yes', 'مجهولة التركيز']], 'no', { restarts: true }), pick('acid', 'الحمض', Object.entries(ACID).map(([k, q]) => [k, q[0]]), 'hcl', { restarts: true }), pick('ind', 'الكاشف', Object.entries(INDICATORS).map(([k, q]) => [k, q[0]]), 'phph'),
    rng('Ca', 'تركيز الحمض', 0.02, 0.2, 0.01, 0.1, 'M', { restarts: true, show: (v) => v.unknown === 'no' }), rng('Va', 'حجم الحمض', 10, 30, 5, 20, 'mL', { restarts: true }), rng('Cb', 'تركيز القاعدة', 0.05, 0.2, 0.01, 0.1, 'M', { restarts: true }), rng('rate', 'سرعة التنقيط', 0.05, 2, 0.05, 0.8, 'mL/s', { hint: 'أبطئ كثيراً قرب التعادل.' }), rng('guess', 'تركيز الحمض برأيك', 0, 0.2, 0.001, 0, 'M', { digits: 3, show: (v) => v.unknown === 'yes' }),
  ],
  readings: [rd('V', 'حجم القاعدة المضاف', 'mL'), rd('pH', 'الرقم الهيدروجيني'), rd('H', 'تركيز H⁺', 'M', 3), rd('moles', 'مولات القاعدة', 'mmol', 3), rd('state', 'المحلول')],
  init: () => ({ V: 0, open: 0, drops: Array.from({ length: 6 }, () => ({ y: 0, on: false })), curve: [], Cu: 0.04 + Math.round(dice(Date.now() % 9973)() * 120) / 1000, r: dice(5), acc: 0, stir: 0 }),
  step: (s, v, dt) => { if (s.open && s.V < 50) { s.V = Math.min(50, s.V + N(v, 'rate') * dt); s.acc += dt * Math.max(1.5, N(v, 'rate') * 7); s.stir += dt * 14; if (s.acc > 1) { s.acc = 0; const d = s.drops.find((q) => !q.on); if (d) { d.on = true; d.y = 1.82; } } if (s.V >= 50) s.open = 0; } for (const d of s.drops) if (d.on) { d.y -= dt * 3.4; if (d.y < 0.85) d.on = false; } const c = s.curve; if (!c.length || s.V - c[c.length - 2] > 0.04) c.push(s.V, now(s, v)); },
  read: (s, v) => { const p = now(s, v); return { V: s.V, pH: p, H: 10 ** -p, moles: s.V * N(v, 'Cb'), state: p < 6.5 ? 'حمضي' : p > 7.5 ? 'قاعدي' : 'متعادل' }; },
  action: { label: (s) => (s.open ? 'أغلق الصنبور' : 'افتح الصنبور'), run: (s) => { s.open = s.open ? 0 : 1; } },
  Scene,
  views: [cam('المشهد كامل', [0.1, 3.0, 9.0], [0, 1.9, 0]), cam('الدورق', [-1.4, 1.6, 3.8], [-1.55, 0.8, 0]), cam('المنحنى', [1.6, 2.1, 4.4], [2.0, 1.9, -0.6])],
  record: ['V', 'pH', 'Cb', 'moles'],
  graphs: [{ title: 'منحنى المعايرة', x: 'V', y: 'pH', xLabel: 'حجم القاعدة (mL)', yLabel: 'pH', xRange: [0, 50], yRange: [0, 14], show: (v) => v.unknown === 'no', theory: (x, v) => { const Va = N(v, 'Va'), t = Va + x; return pH({ Ca: (N(v, 'Ca') * Va) / t, Ka: ACID[T(v, 'acid') as keyof typeof ACID][1], Cb: (N(v, 'Cb') * x) / t, Kb: 0 }); } }],
  missions: [
    task('end', 'قطرة واحدة تكفي', 'أغلق الصنبور عند نقطة التكافؤ بخطأ أقل من 0.15 mL.', 'قرب التعادل تقفز القيمة عدة درجات بقطرة واحدة، ولذلك يتغيّر اللون فجأة.', ({ s, v }) => !s.open && s.V > 1 && Math.abs(s.V - eq(s, v)) < 0.15),
    task('weak', 'الخل ليس مثله', 'عاير حمض الخليك حتى التكافؤ ولاحظ أن الرقم فوق 7.', 'يبقى أيون الخلات وهو قاعدة ضعيفة. لذلك يناسبه الفينولفثالين ولا يناسبه برتقالي الميثيل.', ({ s, v }) => v.acid === 'ch3' && !s.open && Math.abs(s.V - eq(s, v)) < 0.4 && now(s, v) > 7.5),
    task('unknown', 'المحلل الكيميائي', 'عاير العيّنة المجهولة واكتب تركيزها بخطأ أقل من 2%.', 'هكذا تقاس حموضة الزيت والحليب ومياه الشرب في المختبرات.', ({ s, v }) => v.unknown === 'yes' && s.V > 3 && Math.abs(N(v, 'guess') - s.Cu) < 0.02 * s.Cu),
  ],
  learn: [
    say('التعادل', 'أيون الهيدروجين من الحمض يتحد مع أيون الهيدروكسيد من القاعدة فيعطيان ماء.', 'H⁺ + OH⁻ → H₂O'),
    say('الرقم الهيدروجيني', 'مقياس لوغاريتمي: كل درجة تعني عشرة أضعاف.', 'pH = −log[H⁺]'),
    say('الحساب', 'عند التكافؤ يتساوى عدد مولات الحمض والقاعدة.', 'Ca Va = Cb Vb'),
    say('الحمض الضعيف', 'لا يتأين كله، فيبدأ منحناه أعلى ويرتفع ببطء في الوسط: هذه منطقة المحلول المنظم.'),
    say('السلامة', 'في المختبر الحقيقي ارتدِ نظارة وقفازات. حمض الهيدروفلوريك شديد الخطورة ولا يُستعمل في المدارس أبداً.'),
  ],
  quiz: [
    ask('احتجت 25 mL من NaOH تركيزه 0.1 M لمعايرة 20 mL من HCl. كم تركيز الحمض؟', '0.125 M', ['0.08 M', '0.1 M', '0.25 M'], '0.1 × 25 ÷ 20.'),
    ask('محلول pH = 3 مقارنة بمحلول pH = 5:', 'أشد حموضة 100 مرة', ['أشد مرتين', 'أقل حموضة', 'أشد 20 مرة'], 'درجتان = 10 × 10.'),
    ask('أي كاشف يناسب حمضاً ضعيفاً مع قاعدة قوية؟', 'الفينولفثالين', ['برتقالي الميثيل', 'لا يوجد', 'الماء'], 'التكافؤ في المنطقة القاعدية.'),
    ask('ما اسم الأداة التي نقيس بها حجم القاعدة المضاف؟', 'السحّاحة', ['الدورق', 'الماصة', 'القمع'], 'تقرأ إلى 0.05 mL.'),
    ask('ماذا ينتج من تفاعل HCl مع NaOH؟', 'ملح وماء', ['حمض أقوى', 'هيدروجين', 'أكسجين'], 'NaCl و H₂O.'),
  ],
});
