import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Meter, Panel, Swarm, Tag } from '../kit/props';
import { glass, metal, plastic } from '../kit/materials';
import { ask, cam, dice, lightHex, N, pick, rd, rng, say, T, task } from '../kit/short';
import { FLAMES, type Flame } from '../models/chem';

const IDS = Object.keys(FLAMES) as Flame[], MIXES: Flame[][] = [['na', 'li'], ['cu', 'na'], ['sr', 'k'], ['ba', 'na']];
/** Permanganate-like dye: absorbs green, looks violet. */
const eps = (l: number) => 2350 * Math.exp(-(((l - 525) / 34) ** 2)) + 700 * Math.exp(-(((l - 310) / 45) ** 2)) + 30, CONC = [0.12, 0.21, 0.33, 0.27, 0.16];
interface S { t: number; dip: number }
const mix = (v: Values): Flame[] => (v.salt === 'mystery' ? MIXES[N(v, 'no') - 1] : [T(v, 'salt') as Flame]), lines = (v: Values) => mix(v).flatMap((k) => FLAMES[k][1] as unknown as [number, number][]), cOf = (v: Values) => (v.known === 'no' ? CONC[N(v, 'no') - 1] : N(v, 'c')), Abs = (v: Values) => eps(N(v, 'lam')) * cOf(v) * 1e-3 * N(v, 'path');
const fl = (v: Values) => v.mode === 'flame';

function Scene({ sim }: { sim: Sim<S> }) {
  const f = fl(sim.v), seeds = useMemo(() => { const r = dice(9); return Array.from({ length: 170 }, () => [r(), r() * 6.283, r(), r()]); }, []), c0 = useMemo(() => new THREE.Color(), []);
  const flame = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), []);
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    const X = (l: number) => W * (0.04 + (0.92 * (l - 380)) / 400); g.fillStyle = '#06090d'; g.fillRect(0, 0, W, H);
    if (fl(sim.v)) { const top = H * 0.1, bot = H * 0.8; for (let l = 380; l <= 780; l += 2) { g.fillStyle = lightHex(l); g.globalAlpha = 0.1; g.fillRect(X(l), top, W * 0.005 + 1, bot - top); } g.globalAlpha = 1; for (const [l, I] of lines(sim.v)) { g.fillStyle = lightHex(l); g.shadowColor = lightHex(l); g.shadowBlur = 16; g.globalAlpha = 0.35 + 0.65 * I; g.fillRect(X(l) - 2.5, top, 5, bot - top); } g.shadowBlur = 0; g.globalAlpha = 1; const m = X(N(sim.v, 'mark')); g.strokeStyle = '#ffffff'; g.setLineDash([5, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(m, H * 0.03); g.lineTo(m, bot + 8); g.stroke(); g.setLineDash([]); }
    else { const Y = (a: number) => H * (0.8 - 0.7 * Math.min(1.2, a / 2)); for (let l = 380; l <= 780; l += 2) { g.fillStyle = lightHex(l); g.globalAlpha = 0.55; const y = Y(eps(l) * cOf(sim.v) * 1e-3 * N(sim.v, 'path')); g.fillRect(X(l), y, W * 0.005 + 1, H * 0.8 - y); } g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); for (let l = 380; l <= 780; l += 4) { const y = Y(eps(l) * cOf(sim.v) * 1e-3 * N(sim.v, 'path')); if (l > 380) g.lineTo(X(l), y); else g.moveTo(X(l), y); } g.stroke(); const m = X(N(sim.v, 'lam')); g.strokeStyle = '#ffd27a'; g.beginPath(); g.moveTo(m, H * 0.05); g.lineTo(m, H * 0.82); g.stroke(); }
    g.fillStyle = '#c4d2d6'; g.font = `700 ${H * 0.07}px monospace`; g.textAlign = 'center'; for (let l = 400; l <= 750; l += 50) g.fillText(String(l), X(l), H * 0.94);
  }, [sim]);
  const beam = (x0: number, x1: number, k: () => number) => <LiveRibbon max={2} width={0.13} additive color={() => c0.set(lightHex(N(sim.v, 'lam'))).multiplyScalar(k()).clone()} fill={(p) => { p.set([x0, 1.2, 0, x1, 1.2, 0]); return 2; }} />;
  const cup = () => { const w = Math.min(1, cOf(sim.v) * 2.4); return c0.set('#eef4f8').lerp(new THREE.Color('#8a1f9a'), w); };
  return (
    <group>
      <Bench w={11} d={5} />
      {f ? <group position={[-1.9, 0, 0.2]}>
        <mesh position={[0, 0.08, 0]} castShadow material={metal('#6b7278', 0.4)}><cylinderGeometry args={[0.55, 0.62, 0.16, 48]} /></mesh><mesh position={[0, 0.62, 0]} castShadow material={metal('#b9a05a', 0.3)}><cylinderGeometry args={[0.14, 0.14, 1.0, 32]} /></mesh><mesh position={[0, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={metal('#b9a05a', 0.3)}><cylinderGeometry args={[0.05, 0.05, 0.7, 16]} /></mesh>
        <Swarm count={170} r={0.2} detail={9} material={flame} place={(i, o, c) => { const p = seeds[i], a = (p[0] + sim.wall * (0.7 + p[2] * 0.5)) % 1, w = 0.15 * (1 - a * 0.75); o.position.set(Math.cos(p[1]) * w * p[3] + Math.sin(sim.wall * 6 + a * 5) * 0.03 * a, 1.14 + a * 1.7, Math.sin(p[1]) * w * p[3]); o.scale.set(0.75 - a * 0.45, 1.5 - a * 0.6, 0.75 - a * 0.45); const m = mix(sim.v), on = sim.s.dip > 0.5 && a > 0.14; c.set(on ? FLAMES[m[Math.floor(p[2] * m.length * 0.999)]][2] : '#3a7cff').multiplyScalar(on ? 1.3 : 0.75); }} />
        <pointLight position={[0, 1.8, 0]} color={sim.s.dip > 0.5 ? FLAMES[mix(sim.v)[0]][2] : '#5a8cff'} intensity={sim.s.dip > 0.5 ? 26 : 7} distance={8} />
        <group position={[0.15 + (1 - sim.s.dip) * 1.3, 1.55, 0.1]} rotation={[0, 0, Math.PI / 2 - 0.1]}><mesh position={[0, -0.75, 0]} material={metal('#d8dde0', 0.2)}><cylinderGeometry args={[0.012, 0.012, 1.5, 8]} /></mesh><mesh position={[0, -1.7, 0]} material={plastic('#24323a')}><cylinderGeometry args={[0.05, 0.05, 0.6, 16]} /></mesh><mesh material={metal('#d8dde0', 0.2)}><torusGeometry args={[0.07, 0.012, 8, 24]} /></mesh></group>
        <Tag at={[0, 3.15, 0]} tone="gold">{sim.v.salt === 'mystery' ? `عيّنة مجهولة ${N(sim.v, 'no')}` : FLAMES[T(sim.v, 'salt') as Flame][0]}</Tag>
      </group> : <group position={[-1.7, 0, 0.2]}>
        <mesh position={[-1.5, 1.2, 0]} castShadow material={plastic('#24323a', 0.4)}><boxGeometry args={[0.9, 0.8, 0.8]} /></mesh><mesh position={[1.6, 1.2, 0]} castShadow material={plastic('#2f7f78', 0.4)}><boxGeometry args={[0.6, 0.8, 0.8]} /></mesh><mesh position={[0, 0.3, 0]} castShadow receiveShadow material={plastic('#eceae2', 0.5)}><boxGeometry args={[4, 0.6, 1.3]} /></mesh>
        <group position={[0, 0.6, 0]}><mesh position={[0, 0.62, 0]} material={glass()} renderOrder={5}><boxGeometry args={[0.2 + N(sim.v, 'path') * 0.35, 1.24, 0.62]} /></mesh><mesh position={[0, 0.52, 0]} renderOrder={3}><boxGeometry args={[0.14 + N(sim.v, 'path') * 0.35, 1.0, 0.54]} /><meshPhysicalMaterial color={cup().clone()} transparent opacity={0.62} roughness={0.1} /></mesh></group>
        {beam(-1.05, -0.1, () => 1.3)}{beam(0.1, 1.32, () => 0.04 + 1.3 * 10 ** -Abs(sim.v))}<Tag at={[-1.5, 1.95, 0]}>مصدر الضوء</Tag><Tag at={[1.6, 1.95, 0]}>الكاشف</Tag><Tag at={[0, 2.2, 0]} tone="gold">{sim.v.known === 'no' ? `عيّنة ماء ${N(sim.v, 'no')}` : 'محلول معلوم'}</Tag>
      </group>}
      <Panel position={[2.3, 1.95, -0.6]} rotation={[0, -0.24, 0]} w={4.1} h={2.2} px={900} every={0.1} draw={plot} /><Tag at={[2.3, 3.35, -0.6]}>{f ? 'الطيف في المطياف (nm)' : 'امتصاص المحلول (nm)'}</Tag>
      {!f && <Meter position={[1.6, 0, 1.6]} lines={() => [Abs(sim.v).toFixed(3), 'الامتصاصية']} />}
    </group>
  );
}
export default defineLab<S>({
  id: 'analytical-chemistry', subject: 'chemistry', stage: 'dark', reach: 5, wide: true, timed: true, autoplay: true, speeds: [1],
  title: 'الكيمياء التحليلية', aim: 'اعرف ما في عيّنة مجهولة من لون لهبها، وكم فيها من مقدار ما تمتصه من الضوء.',
  params: [
    pick('mode', 'الطريقة', [['flame', 'اختبار اللهب: ماذا فيها؟'], ['photo', 'قياس الضوء: كم فيها؟']], 'flame'),
    pick('salt', 'الملح', [...IDS.map((k): [string, string, string] => [k, FLAMES[k][0], FLAMES[k][2]]), ['mystery', 'خليط مجهول']], 'li', { show: fl }), rng('mark', 'مؤشر المطياف', 380, 780, 0.5, 580, 'nm', { show: fl }),
    pick('known', 'المحلول', [['yes', 'معلوم التركيز'], ['no', 'عيّنة ماء']], 'yes', { show: (v) => !fl(v) }), rng('c', 'التركيز', 0, 0.5, 0.01, 0.2, 'mM', { show: (v) => !fl(v) && v.known === 'yes' }), rng('lam', 'لون الضوء', 380, 780, 5, 600, 'nm', { show: (v) => !fl(v) }), rng('path', 'عرض الخلية', 0.5, 2, 0.5, 1, 'cm', { show: (v) => !fl(v) }),
    rng('no', 'رقم العيّنة', 1, 4, 1, 1, '', { show: (v) => (fl(v) ? v.salt === 'mystery' : v.known === 'no') }), pick('say1', 'أول أيون في الخليط', IDS.map((k) => [k, FLAMES[k][0].split(' ')[0]]), 'ca', { show: (v) => fl(v) && v.salt === 'mystery' }), pick('say2', 'ثاني أيون', IDS.map((k) => [k, FLAMES[k][0].split(' ')[0]]), 'ca', { show: (v) => fl(v) && v.salt === 'mystery' }), rng('guess', 'تركيز العيّنة برأيك', 0, 0.5, 0.005, 0, 'mM', { digits: 3, show: (v) => !fl(v) && v.known === 'no' }),
  ],
  readings: [rd('lines', 'خطوط الطيف (nm)', '', 1, fl), rd('mark', 'موضع المؤشر', 'nm', 1, fl), rd('A', 'الامتصاصية', '', 3, (v) => !fl(v)), rd('Tr', 'النافذية', '%', 1, (v) => !fl(v)), rd('c', 'التركيز', 'mM', 3, (v) => !fl(v))],
  init: () => ({ t: 0, dip: 0 }), step: (s, _, dt) => { s.t += dt; s.dip = Math.min(1, s.dip + dt * 0.8); },
  read: (_, v) => ({ lines: v.salt === 'mystery' ? 'اقرأها بالمؤشر' : lines(v).map((l) => l[0]).join('، '), mark: N(v, 'mark'), A: Abs(v), Tr: 100 * 10 ** -Abs(v), c: v.known === 'no' ? '؟' : N(v, 'c'), lam: N(v, 'lam') }),
  action: { label: () => 'أدخل السلك في اللهب', run: (s) => { s.dip = 0; }, show: fl },
  Scene,
  views: [cam('المشهد كامل', [0.2, 3.0, 9.4], [0.2, 1.7, 0]), cam('العيّنة', [-1.5, 2.1, 4.8], [-1.8, 1.5, 0]), cam('المطياف', [2.0, 2.0, 4.4], [2.3, 1.9, -0.6])],
  record: ['mode', 'salt', 'lam', 'c', 'A'],
  graphs: [{ title: 'منحنى المعايرة (قانون بير–لامبرت)', x: 'c', y: 'A', xLabel: 'التركيز (mM)', yLabel: 'الامتصاصية', show: (v) => !fl(v), xRange: [0, 0.5], theory: (x, v) => eps(N(v, 'lam')) * x * 1e-3 * N(v, 'path') }],
  missions: [
    task('sodium', 'خط الصوديوم', 'ضع مؤشر المطياف على خط الصوديوم الأصفر.', '589 nm. هو نفسه لون مصابيح الشوارع القديمة، ويظهر في طيف الشمس خطاً معتماً.', ({ v }) => fl(v) && v.salt === 'na' && Math.abs(N(v, 'mark') - 589.3) < 1.5),
    task('mix', 'المحقق', 'حلّل خليطاً مجهولاً وسمِّ الأيونين.', 'العين ترى لوناً واحداً، والمطياف يفصله إلى بصمات. هكذا عرفنا مم تتكون النجوم.', ({ v }) => { const m = mix(v); return fl(v) && v.salt === 'mystery' && v.say1 !== v.say2 && m.includes(v.say1 as Flame) && m.includes(v.say2 as Flame); }),
    task('best', 'اللون المناسب', 'اختر لون الضوء الذي يمتصه المحلول أشد امتصاص.', 'المحلول البنفسجي يمتص الأخضر. القياس عند القمة أدق.', ({ v }) => !fl(v) && Math.abs(N(v, 'lam') - 525) <= 5),
    task('water', 'افحص الماء', 'ارسم منحنى المعايرة بثلاثة محاليل معلومة، ثم جد تركيز عيّنة ماء بخطأ أقل من 4%.', 'بهذه الطريقة تُقاس النترات والحديد في مياه الشرب.', ({ v, rows }) => !fl(v) && v.known === 'no' && new Set(rows.map((r) => r.c).filter((c) => typeof c === 'number')).size >= 3 && Math.abs(N(v, 'guess') - cOf(v)) < 0.04 * cOf(v)),
  ],
  learn: [
    say('سؤالان', 'التحليل النوعي يسأل: ماذا يوجد؟ والكمي يسأل: كم يوجد؟'),
    say('لون اللهب', 'الحرارة ترفع إلكترونات الأيون إلى مستوى أعلى، وحين تعود تطلق ضوءاً بلون محدد لكل عنصر.', 'ΔE = h c / λ'),
    say('قانون بير–لامبرت', 'الامتصاصية تتناسب مع التركيز ومع عرض الخلية.', 'A = ε c l'),
    say('منحنى المعايرة', 'نقيس محاليل معلومة أولاً، ثم نقرأ المجهول من الخط.'),
    say('حولنا', 'الألعاب النارية تستعمل الأملاح نفسها: السترونشيوم للأحمر، والباريوم للأخضر، والنحاس للأزرق.'),
  ],
  quiz: [
    ask('ما لون لهب الصوديوم؟', 'أصفر', ['أخضر', 'أزرق', 'بنفسجي'], 'خط عند 589 nm.'),
    ask('محلول أحمر يمتص غالباً:', 'الأخضر والأزرق', ['الأحمر', 'لا شيء', 'كل الألوان'], 'نرى ما لا يُمتص.'),
    ask('تضاعف التركيز. ماذا يحدث للامتصاصية؟', 'تتضاعف', ['تنتصف', 'تبقى', 'تصير أربعة أمثال'], 'علاقة خطية.'),
    ask('الامتصاصية 1. كم ينفذ من الضوء؟', '10%', ['1%', '50%', '90%'], 'T = 10⁻ᴬ.'),
    ask('لماذا لكل عنصر خطوط مختلفة؟', 'مستويات طاقته مختلفة', ['كتلته مختلفة فقط', 'حرارته مختلفة', 'لونه في الصلب مختلف'], 'هي بصمة العنصر.'),
  ],
});
