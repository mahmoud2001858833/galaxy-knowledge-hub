import { useMemo } from 'react';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Meter, Panel, Swarm, Tag } from '../kit/props';
import { glow, matte, membrane, metal } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';

const ISO = {
  c14: ['كربون-14', 5730, 'سنة', 'نيتروجين-14', '#4a5560', '#4aa3e0', 'β'], i131: ['يود-131', 8.02, 'يوم', 'زينون-131', '#8a4fc0', '#c9b6e8', 'β'], tc: ['تكنيشيوم-99m', 6.01, 'ساعة', 'تكنيشيوم-99', '#5fa88a', '#c4d8cf', 'γ'],
  rn: ['رادون-222', 3.82, 'يوم', 'بولونيوم-218', '#c8742f', '#e6cfa8', 'α'], u238: ['يورانيوم-238', 4.468, 'مليار سنة', 'ثوريوم-234', '#6f8f3a', '#cbd3a6', 'α'],
} as const;
type Iso = keyof typeof ISO;
const G = 8, M = G ** 3, SLOW = 6; // seconds of watching per half-life
interface S { alive: Uint8Array; when: Float32Array; n: number; t: number; r: () => number; act: number; hist: number[]; age: number; fly: { x: number; y: number; z: number; a: number; u: number; k: number }[] }
const spot = (i: number) => [((i % G) - 3.5) * 0.27, 0.3 + (Math.floor(i / G) % G) * 0.27, (Math.floor(i / G / G) - 3.5) * 0.27];
const make = (v: Values): S => { const r = dice(41 + Math.round(N(v, 'seed') * 13)), age = v.job === 'date' ? 0.25 + r() * 1.9 : 0, alive = new Uint8Array(M); let n = 0; for (let i = 0; i < M; i++) { alive[i] = v.job === 'date' ? (i / M < 2 ** -age ? 1 : 0) : 1; n += alive[i]; } if (v.job === 'date') for (let i = M - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), q = alive[i]; alive[i] = alive[j]; alive[j] = q; } return { alive, when: new Float32Array(M).fill(-9), n, t: 0, r, act: 0, hist: [n], age, fly: Array.from({ length: 24 }, () => ({ x: 0, y: 0, z: 0, a: 0, u: 0, k: 0 })) }; };
const iso = (v: Values) => ISO[v.job === 'date' ? 'c14' : (T(v, 'iso') as Iso)];

function Scene({ sim }: { sim: Sim<S> }) {
  const q = iso(sim.v), date = sim.v.job === 'date';
  const draw = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    const span = 6, X = (h: number) => W * (0.1 + (0.86 * h) / span), Y = (n: number) => H * (0.88 - (0.78 * n) / M); g.fillStyle = '#f6f3e9'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d5cfbf'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= span; i++) { g.moveTo(X(i), Y(0)); g.lineTo(X(i), Y(M)); } for (const f of [0.125, 0.25, 0.5, 1]) { g.moveTo(X(0), Y(M * f)); g.lineTo(X(span), Y(M * f)); } g.stroke();
    g.strokeStyle = '#bda97a'; g.setLineDash([7, 7]); g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 80; i++) { const h = (i / 80) * span; if (i) g.lineTo(X(h), Y(M * 2 ** -h)); else g.moveTo(X(h), Y(M)); } g.stroke(); g.setLineDash([]); g.strokeStyle = '#c8322b'; g.lineWidth = 4;
    if (sim.v.job === 'date') { const n = sim.s.n; g.beginPath(); g.moveTo(X(0), Y(n)); g.lineTo(X(Math.log2(M / n)), Y(n)); g.stroke(); g.setLineDash([4, 6]); g.beginPath(); g.moveTo(X(N(sim.v, 'guess') / 5730), Y(0)); g.lineTo(X(N(sim.v, 'guess') / 5730), Y(M)); g.strokeStyle = '#2f66a8'; g.stroke(); g.setLineDash([]); }
    else { g.beginPath(); sim.s.hist.forEach((n, i) => { const h = i * 0.05; if (h > span) return; if (i) g.lineTo(X(h), Y(n)); else g.moveTo(X(h), Y(n)); }); g.stroke(); }
    g.fillStyle = '#16252c'; g.font = `700 ${H * 0.06}px monospace`; g.textAlign = 'center'; for (let i = 0; i <= span; i++) g.fillText(String(i), X(i), H * 0.96); g.fillText('½', X(0) - 18, Y(M / 2) + 6); g.fillText('¼', X(0) - 18, Y(M / 4) + 6);
  }, [sim]);
  return (
    <group>
      <Bench w={10} d={5} />
      <group position={[-1.7, 0, 0]}>
        <mesh position={[0, 1.24, 0]} material={membrane('#a9d6e8', 0.07, 0.45)} renderOrder={6}><boxGeometry args={[2.4, 2.4, 2.4]} /></mesh><mesh position={[0, 0.02, 0]} castShadow receiveShadow material={metal('#3a474e', 0.5)}><boxGeometry args={[2.6, 0.08, 2.6]} /></mesh>
        <Swarm count={M} r={0.105} detail={12} material={matte('#ffffff', 0.35)} place={(i, o, c) => { const p = spot(i); o.position.set(p[0], p[1], p[2]); const k = sim.s.t - sim.s.when[i]; c.set(sim.s.alive[i] ? q[4] : q[5]); o.scale.setScalar(sim.s.alive[i] ? 1 : k < 0.12 ? 1.5 : 0.72); }} />
        <Swarm count={24} r={0.05} detail={8} material={glow('#ffd76a', 3)} place={(i, o) => { const f = sim.s.fly[i]; if (f.k <= 0) { o.scale.setScalar(0); return; } const d = (1 - f.k) * 2.6, w = Math.sqrt(1 - f.u * f.u); o.position.set(f.x + Math.cos(f.a) * w * d, f.y + f.u * d, f.z + Math.sin(f.a) * w * d); o.scale.setScalar(f.k); }} />
        <Tag at={[0, 2.75, 0]} tone="gold">{date ? 'قطعة خشب من تنقيب أثري' : `${q[0]} ← ${q[3]} (${q[6]})`}</Tag>
      </group>
      <Panel position={[1.75, 1.75, -0.4]} rotation={[0, -0.22, 0]} w={3.3} h={2.3} px={700} every={0.1} draw={draw} /><Tag at={[1.75, 3.2, -0.4]}>الباقي مع عدد أعمار النصف</Tag>
      <Meter position={[0.6, 0, 1.7]} w={1.6} lines={() => [String(sim.s.n), `نواة باقية من ${M}`]} />
    </group>
  );
}
export default defineLab<S>({
  id: 'advanced-nuclear', subject: 'physics', stage: 'bench', reach: 4.5, wide: true, timed: true, speeds: [0.25, 0.5, 1, 3],
  title: 'الانحلال الإشعاعي وعمر النصف', aim: 'راقب 512 نواة تنحل عشوائياً، ثم استعمل القانون نفسه لتعرف عمر قطعة أثرية.',
  params: [
    pick('job', 'التجربة', [['watch', 'راقب الانحلال'], ['date', 'أرّخ قطعة أثرية']], 'watch', { restarts: true }),
    pick('iso', 'النظير المشع', (Object.keys(ISO) as Iso[]).map((k) => [k, ISO[k][0], ISO[k][4]]), 'i131', { restarts: true, show: (v) => v.job === 'watch' }),
    rng('guess', 'تقديرك لعمر القطعة', 0, 16000, 50, 0, 'سنة', { show: (v) => v.job === 'date' }), rng('seed', 'رقم القطعة', 1, 9, 1, 1, '', { restarts: true, show: (v) => v.job === 'date' }),
  ],
  readings: [rd('n', 'النوى الباقية', '', 0), rd('pct', 'النسبة الباقية', '%', 1), rd('time', 'الزمن المنقضي', '', 1, (v) => v.job === 'watch'), rd('act', 'النشاط', 'انحلال/s', 1, (v) => v.job === 'watch'), rd('half', 'عمر النصف')],
  init: make,
  step: (s, v, dt) => {
    s.t += dt; for (const f of s.fly) f.k = Math.max(0, f.k - dt * 1.3); if (v.job === 'date') return; const p = 1 - 2 ** (-dt / SLOW); let d = 0;
    for (let i = 0; i < M; i++) if (s.alive[i] && s.r() < p) { s.alive[i] = 0; s.when[i] = s.t; s.n--; d++; const f = s.fly.find((q) => q.k <= 0); if (f) { const q = spot(i); f.x = q[0]; f.y = q[1]; f.z = q[2]; f.a = s.r() * 6.283; f.u = s.r() * 2 - 1; f.k = 1; } }
    s.act += (d / dt - s.act) * Math.min(1, dt * 1.2); while (s.hist.length * 0.05 * SLOW < s.t) s.hist.push(s.n);
  },
  read: (s, v) => { const q = iso(v), h = s.t / SLOW; return { n: s.n, pct: (100 * s.n) / M, time: h * q[1], act: s.act, half: `${q[1]} ${q[2]}`, h, ln: s.n ? Math.log(s.n) : 0 }; },
  Scene,
  views: [cam('المشهد كامل', [0, 3.6, 8.4], [0, 1.4, 0]), cam('النوى', [-0.2, 2.6, 4.2], [-1.7, 1.2, 0]), cam('المنحنى', [1.2, 2.1, 4.2], [1.75, 1.7, -0.4])],
  record: ['iso', 'time', 'h', 'n', 'pct'],
  graphs: [{ title: 'منحنى الانحلال', x: 'h', y: 'n', xLabel: 'عدد أعمار النصف', yLabel: 'النوى الباقية', yRange: [0, 520], show: (v) => v.job === 'watch', theory: (x) => M * 2 ** -x }, { title: 'لوغاريتم الباقي خط مستقيم', x: 'h', y: 'ln', xLabel: 'عدد أعمار النصف', yLabel: 'ln N', show: (v) => v.job === 'watch', theory: (x) => Math.log(M) - Math.LN2 * x }],
  missions: [
    task('half', 'أول عمر نصف', 'أوقف الزمن حين يبقى 250 إلى 262 نواة.', 'لا نعرف أي نواة ستنحل، لكن نصف العدد الكبير ينحل دائماً في الزمن نفسه.', ({ s, v, running }) => v.job === 'watch' && !running && s.n >= 250 && s.n <= 262),
    task('three', 'ثلاثة أعمار', 'انتظر حتى يبقى الثُمن (64 نواة أو أقل).', 'النصف ثم الربع ثم الثُمن. الذي ينحل يقل كلما قل الباقي.', ({ s, v }) => v.job === 'watch' && s.n <= 64),
    task('date', 'عالم الآثار', 'في تجربة التأريخ اقرأ النسبة الباقية وقدّر عمر القطعة بخطأ أقل من 3%.', 'هكذا تُؤرَّخ الأخشاب والعظام حتى نحو 50 ألف سنة.', ({ s, v }) => v.job === 'date' && Math.abs(N(v, 'guess') - 5730 * Math.log2(M / s.n)) < 0.03 * 5730 * Math.log2(M / s.n)),
  ],
  learn: [
    say('عشوائي لكنه منتظم', 'لكل نواة احتمال ثابت أن تنحل في الثانية القادمة، مهما كان عمرها. هي لا تشيخ.', 'N = N₀ (½)^(t/T½)'),
    say('النشاط', 'عدد الانحلالات في الثانية، ووحدته البكريل.', 'A = λ N ،  λ = 0.693 / T½'),
    say('التأريخ بالكربون', 'الكائن الحي يجدد كربونه طوال حياته. بعد موته يتوقف التجديد ويتناقص الكربون-14.', 't = T½ × log₂(N₀/N)'),
    say('اختيار النظير', 'في الطب نختار عمراً قصيراً ليختفي سريعاً من جسم المريض، وفي تأريخ الصخور نختار مليارات السنين.'),
  ],
  quiz: [
    ask('بقي ربع الكربون-14 في عظمة. كم عمرها؟', '11,460 سنة', ['5,730 سنة', '22,920 سنة', '2,865 سنة'], 'عمرا نصف: 2 × 5730.'),
    ask('مريض أُعطي تكنيشيوم-99m الساعة 8 صباحاً. كم يبقى بعد 24 ساعة؟', 'نحو 6%', ['25%', '50%', 'صفر'], '4 أعمار نصف: 1/16.'),
    ask('هل يمكن تأريخ صخرة بركانية بالكربون-14؟', 'لا، لم تكن كائناً حياً', ['نعم بدقة', 'نعم إن كانت كبيرة', 'فقط في الشتاء'], 'تُستعمل نظائر أطول عمراً مثل البوتاسيوم-40.'),
    ask('سخّنت المادة المشعة كثيراً. ماذا يحدث لعمر النصف؟', 'لا يتغيّر', ['يقصر', 'يطول', 'ينعدم'], 'الانحلال يحدث في النواة ولا تؤثر فيه الحرارة المعتادة.'),
    ask('ماذا يخرج في انحلال ألفا؟', 'نواة هيليوم', ['إلكترون', 'ضوء فقط', 'نيوترون'], 'ينقص العدد الذري 2 والعدد الكتلي 4.'),
  ],
  note: 'كل عمر نصف مضغوط في ست ثوانٍ مهما كان طوله الحقيقي.',
});
