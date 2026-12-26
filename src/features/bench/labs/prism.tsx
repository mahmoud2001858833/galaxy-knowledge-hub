import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Panel, Projector, Tag, useGeo } from '../kit/props';
import { glass, matte, plastic } from '../kit/materials';
import { ask, cam, lightCss, lightHex, N, pick, rd, rng, say, T, task } from '../kit/short';
import { GLASS, index, prism, type GlassId } from '../models/optics';

const S = 2.4, Y = 1.9, WALL = 6.2;
const WHITE = Array.from({ length: 22 }, (_, i) => 400 + i * 14.5);
const LINES: Record<string, number> = { red: 656, yellow: 589, green: 530, blue: 470, violet: 410 };
const g0 = (v: Record<string, unknown>) => T(v as never, 'glass') as GlassId;
/** Path of one colour, cut where it meets the wall. */
const track = (v: Record<string, unknown>, nm: number) => {
  const q = prism(index(g0(v), nm), v.inc as number, S, 9), p = q.path.map((w) => [...w]);
  const a = p[p.length - 2], b = p[p.length - 1];
  if (b[0] > WALL) { const f = (WALL - a[0]) / (b[0] - a[0]); b[1] = a[1] + (b[1] - a[1]) * f; b[0] = WALL; }
  if (b[1] + Y < 0.02) { const f = (0.02 - Y - a[1]) / (b[1] - a[1]); b[0] = a[0] + (b[0] - a[0]) * f; b[1] = 0.02 - Y; }
  return { ...q, p };
};
function Beam({ sim, nm, i, n }: { sim: Sim; nm: number; i: number; n: number }) {
  const col = useMemo(() => new THREE.Color(lightHex(nm)), [nm]);
  const fill = (from: number, to?: number) => (a: Float32Array) => { const p = track(sim.v, nm).p.slice(from, to); p.forEach((q, k) => { a[k * 3] = q[0]; a[k * 3 + 1] = q[1] + Y; a[k * 3 + 2] = i * 0.0006; }); return p.length; };
  return <LiveRibbon max={6} width={n > 1 ? 0.05 : 0.045} opacity={n > 1 ? 0.6 : 1} additive color={() => col} fill={fill(1)} />;
}
function Scene({ sim }: { sim: Sim }) {
  const tri = useGeo(() => { const h = (S * Math.sqrt(3)) / 2, s = new THREE.Shape(); s.moveTo(0, (2 * h) / 3); s.lineTo(-S / 2, -h / 3); s.lineTo(S / 2, -h / 3); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); }, []);
  const white = T(sim.v, 'light') === 'white', list = white ? WHITE : [LINES[T(sim.v, 'light')]];
  const start = track(sim.v, 550).p, a = Math.atan2(start[1][1] - start[0][1], start[1][0] - start[0][0]);
  const L = 4.6, sx = start[1][0] - Math.cos(a) * L, sy = start[1][1] - Math.sin(a) * L + Y;
  const wall = (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#0d1113'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (const nm of list) { const p = track(sim.v, nm).p, b = p[p.length - 1]; if (b[0] < WALL - 0.01) continue; const y = H * (1 - (b[1] + Y) / 4.4), k = white ? 9 : 5; const gr = g.createLinearGradient(0, y - k * 2, 0, y + k * 2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, lightCss(nm, white ? 0.6 : 1)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(W * 0.28, y - k * 2, W * 0.44, k * 4); }
    g.globalCompositeOperation = 'source-over';
  };
  return (
    <group>
      <Bench w={18} d={6} />
      <mesh geometry={tri} position={[0, Y, -0.75]} material={glass('#dff2f7', 0.17)} renderOrder={4} />
      <mesh position={[0, (Y - S * 0.29) / 2, 0]} castShadow material={plastic('#20292d', 0.5)}><boxGeometry args={[S * 0.7, Y - S * 0.29, 0.9]} /></mesh>
      <group position={[sx, sy, 0]} rotation={[0, 0, a]}><Projector len={1.3} r={0.24} foot={0} /></group>
      <mesh position={[sx - Math.cos(a) * 0.7, sy / 2 - 0.2, 0]} material={matte('#39454a', 0.6)}><cylinderGeometry args={[0.05, 0.05, Math.max(0.1, sy), 14]} /></mesh>
      <LiveRibbon max={2} width={0.05} additive color={white ? '#ffffff' : lightHex(list[0])} fill={(q) => { q.set([sx, sy, 0, start[1][0], start[1][1] + Y, 0]); return 2; }} />
      {list.map((nm, i) => <Beam key={nm} sim={sim} nm={nm} i={i} n={list.length} />)}
      <Panel position={[WALL + 0.02, 2.2, 0]} rotation={[0, -Math.PI / 2, 0]} w={3.2} h={4.4} px={384} every={0.1} draw={wall} />
      <Tag at={[0, Y + 1.75, 0]}>{GLASS[g0(sim.v)].name}</Tag>
    </group>
  );
}
const nmOf = (v: Record<string, unknown>) => (v.light === 'white' ? 589 : LINES[v.light as string]);

export default defineLab({
  id: 'advanced-optics', subject: 'physics', stage: 'dark', reach: 7, wide: true,
  title: 'المنشور وتحليل الضوء', aim: 'حلّل الضوء الأبيض إلى ألوانه، وقِس انحراف كل لون، واعثر على زاوية أقل انحراف.',
  params: [
    pick('light', 'الضوء الداخل', [['white', 'أبيض', '#ffffff'], ['red', 'أحمر 656', '#ff2a00'], ['yellow', 'أصفر 589', '#ffd400'], ['green', 'أخضر 530', '#4dff00'], ['blue', 'أزرق 470', '#00a2ff'], ['violet', 'بنفسجي 410', '#7a00db']], 'white', { hint: 'الأرقام أطوال موجية بالنانومتر.' }),
    rng('inc', 'زاوية السقوط', 20, 85, 0.5, 52, '°'),
    pick('glass', 'مادة المنشور', (Object.keys(GLASS) as GlassId[]).map((k) => [k, GLASS[k].name]), 'flint'),
  ],
  readings: [rd('n', 'معامل الانكسار', '', 4), rd('r1', 'زاوية الانكسار داخله', '°', 1), rd('out', 'زاوية الخروج', '°', 1), rd('dev', 'زاوية الانحراف', '°'), rd('spread', 'اتساع الطيف', '°')],
  init: () => ({}),
  read: (_, v) => { const nm = nmOf(v), q = prism(index(g0(v), nm), v.inc as number, S, 9), a = prism(index(g0(v), 400), v.inc as number, S, 9), b = prism(index(g0(v), 700), v.inc as number, S, 9); return { n: index(g0(v), nm), nm, r1: q.r1, out: q.out ?? 'انعكاس كلي', dev: q.out === null ? '—' : q.dev, spread: a.out === null || b.out === null ? '—' : a.dev - b.dev }; },
  Scene,
  views: [cam('المشهد كامل', [0.4, 3.4, 13.5], [0.4, 1.9, 0]), cam('داخل المنشور', [0.2, 2.6, 5.4], [0, 1.8, 0]), cam('الطيف على الحائط', [2.2, 2.8, 2.6], [6.2, 1.9, 0])],
  record: ['light', 'glass', 'inc', 'n', 'dev'],
  graphs: [
    { title: 'الانحراف مع زاوية السقوط', x: 'inc', y: 'dev', xLabel: 'زاوية السقوط (°)', yLabel: 'زاوية الانحراف (°)', xRange: [20, 90], yRange: [20, 80], theory: (x, v) => { const q = prism(index(g0(v), nmOf(v)), x, S, 9); return q.out === null ? null : q.dev; } },
    { title: 'معامل الانكسار مع اللون', x: 'nm', y: 'n', xLabel: 'الطول الموجي (nm)', yLabel: 'معامل الانكسار', xRange: [380, 720], yRange: [1.3, 1.8], theory: (x, v) => index(g0(v), x) },
  ],
  missions: [
    task('spectrum', 'اصنع طيفاً عريضاً', 'بالضوء الأبيض اجعل اتساع الطيف أكثر من 4°.', 'الزجاج الصوّاني أشدّ تفريقاً للألوان، ويتسع الطيف حين تقترب من زاوية الانعكاس الكلي.', ({ r, v }) => v.light === 'white' && Number(r.spread) > 4),
    task('min', 'أقل انحراف', 'اختر الضوء الأصفر والزجاج التاجي، وابحث عن زاوية السقوط التي تعطي أقل انحراف.', 'عند أقل انحراف يمر الشعاع متماثلاً داخل المنشور، فتتساوى زاويتا السقوط والخروج.', ({ r, v }) => v.light === 'yellow' && v.glass === 'crown' && Math.abs(Number(r.out) - (v.inc as number)) < 1.2),
    task('tir', 'انعكاس كلي', 'اجعل الضوء لا يخرج من الوجه المقابل أبداً.', 'زاوية السقوط من الداخل صارت أكبر من الزاوية الحرجة، فعاد الضوء كله إلى الزجاج. الألماس يلمع لهذا السبب.', ({ r }) => r.out === 'انعكاس كلي'),
  ],
  learn: [
    say('قانون سنل', 'عندما يدخل الضوء مادة أكثف بصرياً يبطؤ فينكسر مقترباً من العمود المقام على السطح.', 'n₁ sin θ₁ = n₂ sin θ₂'),
    say('لماذا تنفصل الألوان؟', 'سرعة الضوء في الزجاج تختلف قليلاً من لون إلى آخر. البنفسجي أبطأ من الأحمر فمعامل انكساره أكبر، فينحرف أكثر. قوس المطر يتكوّن بالفكرة نفسها داخل قطرات الماء.'),
    say('زاوية أقل انحراف', 'A زاوية رأس المنشور (60° هنا) وδ أقل انحراف. بهذه الطريقة تُقاس معاملات الانكسار بدقة في المختبر.', 'n = sin((A + δ)/2) / sin(A/2)'),
  ],
  quiz: [
    ask('أي لون ينحرف أكثر عند مروره في منشور زجاجي؟', 'البنفسجي', ['الأحمر', 'الأصفر', 'كلها بالتساوي'], 'معامل انكسار الزجاج أكبر للأطوال الموجية القصيرة.'),
    ask('شعاع أحمر خرج من المنشور الأول ومرّ في منشور ثانٍ. ماذا نرى؟', 'أحمر فقط', ['طيفاً كاملاً', 'ضوءاً أبيض', 'لا يخرج شيء'], 'المنشور لا يصنع الألوان بل يفصل الموجود منها. هذه تجربة نيوتن الشهيرة.'),
    ask('ما الذي لا يتغيّر للضوء عند دخوله الزجاج؟', 'تردده', ['سرعته', 'طوله الموجي', 'اتجاهه'], 'التردد يحدده المصدر. السرعة والطول الموجي ينقصان معاً.'),
    ask('معامل انكسار مادة 1.5. كم سرعة الضوء فيها؟', '2 × 10⁸ m/s', ['3 × 10⁸ m/s', '4.5 × 10⁸ m/s', '1.5 × 10⁸ m/s'], 'v = c/n = 3×10⁸ ÷ 1.5.'),
    ask('متى يحدث الانعكاس الكلي الداخلي؟', 'عند الانتقال من مادة أكثف إلى أقل كثافة بزاوية أكبر من الحرجة', ['عند أي زاوية في الزجاج', 'عند الانتقال من الهواء إلى الزجاج', 'عندما يكون الضوء أبيض'], 'هذا الشرطان معاً، وعليهما تعمل الألياف الضوئية.'),
  ],
});
