import { useMemo } from 'react';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Meter, Panel, Swarm, Tag } from '../kit/props';
import { glow, membrane, metal, plastic } from '../kit/materials';
import { ask, B, cam, dice, flip, N, rd, rng, say, task } from '../kit/short';
import { arrhenius } from '../models/chem';

const MAX = 240, BX = 1.9, BY = 1.25, BZ = 1.0, R = 0.085;
interface P { k: 0 | 1 | 2 | 3; x: number; y: number; z: number; a: number; b: number; c: number; f: number }
interface S { p: P[]; r: () => number; t: number; made: number; hits: number; good: number; hist: number[]; n0: number; rate: number; mark: number }
const gs = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.283 * r()), Ea = (v: Values) => N(v, 'Ea') * (B(v, 'cat') ? 0.55 : 1);
const vel = (T: number) => 0.95 * Math.sqrt(T / 300);

function Scene({ sim }: { sim: Sim<S> }) {
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { // left: energy hill, right: how many collisions can climb it
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const mid = W * 0.5, top = H * 0.12, lo = H * 0.8, scale = (lo - top) / 110, hill = (E: number, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60, base = -45 * (1 / (1 + Math.exp(-(q - 0.62) * 22))), y = E * Math.exp(-(((q - 0.45) / 0.13) ** 2)) + base; const X = mid * (0.08 + q * 0.86), Y = lo - 45 * scale - y * scale * 0.9; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); }; if (B(sim.v, 'cat')) hill(N(sim.v, 'Ea'), '#cfc6b0', 3); hill(Ea(sim.v), B(sim.v, 'cat') ? '#2f9a6a' : '#1f4b73', 5);
    g.fillStyle = '#16252c'; g.font = `700 ${H * 0.06}px sans-serif`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('سير التفاعل', mid * 0.5, H * 0.95); g.fillText('طاقة التصادم', mid * 1.5, H * 0.95); const T = N(sim.v, 'T'), kT = 0.0083145 * T, X = (e: number) => mid * (1.08 + (0.84 * e) / 26), Y = (e: number) => lo - (((e / kT) * Math.exp(-e / kT)) / 0.368) * (lo - top) * 0.8 * (2.5 / kT) ** 0.35, E = Ea(sim.v) / 3; g.fillStyle = '#c8322b'; g.beginPath(); g.moveTo(X(E), lo); for (let e = E; e <= 26; e += 0.4) g.lineTo(X(e), Y(e)); g.lineTo(X(26), lo); g.fill(); g.strokeStyle = '#1f4b73'; g.lineWidth = 4; g.beginPath(); for (let e = 0; e <= 26; e += 0.4) { if (e) g.lineTo(X(e), Y(e)); else g.moveTo(X(0), Y(0)); } g.stroke(); g.strokeStyle = '#16252c'; g.lineWidth = 2; g.beginPath(); g.moveTo(mid * 0.06, lo); g.lineTo(mid * 0.95, lo); g.moveTo(X(0), lo); g.lineTo(X(26), lo); g.stroke(); g.setLineDash([6, 5]); g.beginPath(); g.moveTo(X(E), lo); g.lineTo(X(E), top); g.stroke(); g.setLineDash([]);
  }, [sim]);
  const hot = (N(sim.v, 'T') - 250) / 250;
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[-1.7, 1.75, 0]}>
        <mesh material={membrane('#a9d6e8', 0.08, 0.5)} renderOrder={6}><boxGeometry args={[BX * 2, BY * 2, BZ * 2]} /></mesh>
        <mesh position={[0, -BY - 0.09, 0]} castShadow receiveShadow material={metal('#39464d', 0.45)}><boxGeometry args={[BX * 2 + 0.16, 0.18, BZ * 2 + 0.16]} /></mesh><mesh position={[0, -BY - 0.34, 0]} material={glow(hot > 0.2 ? '#ff6a2a' : '#4a5a62', Math.max(0.15, hot * 2.4))}><boxGeometry args={[BX * 1.7, 0.12, BZ * 1.5]} /></mesh>
        {B(sim.v, 'cat') && Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-1.4 + i * 0.7, -BY + 0.05, 0]} castShadow material={metal('#c7ccd0', 0.2)}><boxGeometry args={[0.55, 0.1, 1.5]} /></mesh>)}
        <Swarm count={MAX} r={R} detail={14} material={plastic('#ffffff', 0.3)} place={(i, o, c) => { const q = sim.s.p[i]; if (!q || q.k === 3) { o.scale.setScalar(0); return; } o.position.set(q.x - (q.k === 2 ? R * 0.7 : 0), q.y, q.z); c.set(q.k === 1 ? '#3f8fe0' : '#e2553d'); }} />
        <Swarm count={MAX} r={R} detail={14} material={plastic('#ffffff', 0.3)} place={(i, o, c) => { const q = sim.s.p[i]; if (!q || q.k !== 2) { o.scale.setScalar(0); return; } o.position.set(q.x + R * 0.7, q.y, q.z); c.set('#3f8fe0'); }} />
        <Swarm count={MAX} r={R * 2.6} detail={10} material={glow('#ffd76a', 1.6)} place={(i, o) => { const q = sim.s.p[i]; if (!q || q.f <= 0) { o.scale.setScalar(0); return; } o.position.set(q.x, q.y, q.z); o.scale.setScalar(q.f); }} />
        <Tag at={[0, BY + 0.25, 0]} tone="gold">A + B ← AB</Tag>
      </group>
      <Panel position={[2.45, 2.0, -0.7]} rotation={[0, -0.24, 0]} w={3.9} h={2.3} px={860} every={0.25} draw={plot} /><Tag at={[1.35, 3.45, -0.9]}>جبل الطاقة</Tag><Tag at={[3.45, 3.45, -0.35]}>القادرة عليه</Tag>
      <Meter position={[1.3, 0, 1.6]} w={1.6} lines={() => [String(sim.s.made), 'جزيئات AB']} />
    </group>
  );
}
export default defineLab<S>({
  id: 'chemical-kinetics', subject: 'chemistry', stage: 'bench', reach: 5, wide: true, timed: true, autoplay: true, speeds: [0.5, 1, 3],
  title: 'سرعة التفاعل', aim: 'شاهد الجزيئات تتصادم، واكتشف لماذا تسرّع الحرارة والتركيز والعامل المساعد التفاعل.',
  params: [rng('T', 'الحرارة', 250, 500, 5, 300, 'K'), rng('nA', 'جزيئات A', 10, 120, 5, 60, '', { restarts: true }), rng('nB', 'جزيئات B', 10, 120, 5, 60, '', { restarts: true }), rng('Ea', 'طاقة التنشيط', 10, 60, 1, 24, 'kJ/mol'), flip('cat', 'عامل مساعد', false)],
  readings: [rd('t', 'الزمن', 's', 1), rd('left', 'A الباقي', '', 0), rd('made', 'AB الناتج', '', 0), rd('good', 'تصادمات ناجحة', '%', 1), rd('rate', 'السرعة الابتدائية', '/s', 2), rd('half', 'الزمن حتى النصف', 's', 1)],
  init: (v) => { const r = dice(23), n = N(v, 'nA') + N(v, 'nB'), s = vel(N(v, 'T')), p: P[] = Array.from({ length: n }, (_, i) => ({ k: i < N(v, 'nA') ? 0 : 1, x: (r() * 2 - 1) * (BX - R), y: (r() * 2 - 1) * (BY - R), z: (r() * 2 - 1) * (BZ - R), a: gs(r) * s, b: gs(r) * s, c: gs(r) * s, f: 0 })); return { p, r, t: 0, made: 0, hits: 0, good: 0, hist: [], n0: Math.min(N(v, 'nA'), N(v, 'nB')), rate: 0, mark: 0 }; },
  step: (s, v, dt) => {
    s.t += dt; const h = Math.min(dt, 0.04), w = vel(N(v, 'T')), prob = arrhenius(Ea(v) / 3, N(v, 'T')); // the climb is scaled by 3 so a class can watch it happen
    for (const q of s.p) { if (q.k === 3) continue; q.f = Math.max(0, q.f - h * 3); q.x += q.a * h; q.y += q.b * h; q.z += q.c * h; const hit = (u: number, L: number) => Math.abs(u) > L - R; if (hit(q.x, BX)) { q.a = -Math.sign(q.x) * Math.abs(gs(s.r) * w * 1.1 + 0.05); q.x = Math.sign(q.x) * (BX - R); } if (hit(q.y, BY)) { q.b = -Math.sign(q.y) * Math.abs(gs(s.r) * w * 1.1 + 0.05); q.y = Math.sign(q.y) * (BY - R); } if (hit(q.z, BZ)) { q.c = -Math.sign(q.z) * Math.abs(gs(s.r) * w * 1.1 + 0.05); q.z = Math.sign(q.z) * (BZ - R); } }
    for (let i = 0; i < s.p.length; i++) { const A = s.p[i]; if (A.k !== 0) continue; for (const Q of s.p) { if (Q.k !== 1) continue; const dx = A.x - Q.x, dy = A.y - Q.y, dz = A.z - Q.z; if (dx * dx + dy * dy + dz * dz > (R * 2.1) ** 2) continue; const ap = (A.a - Q.a) * dx + (A.b - Q.b) * dy + (A.c - Q.c) * dz; if (ap >= 0) continue; s.hits++; if (s.r() < prob) { A.k = 2; Q.k = 3; A.f = 1; A.a = (A.a + Q.a) / 2; A.b = (A.b + Q.b) / 2; A.c = (A.c + Q.c) / 2; s.made++; s.good++; if (!s.mark && s.made * 2 >= s.n0) s.mark = s.t; break; } const m = ap / (dx * dx + dy * dy + dz * dz || 1); A.a -= m * dx; A.b -= m * dy; A.c -= m * dz; Q.a += m * dx; Q.b += m * dy; Q.c += m * dz; } }
    if (s.t < 4) s.rate = s.made / Math.max(0.5, s.t);
  },
  read: (s, v) => ({ t: s.t, left: N(v, 'nA') - s.made, made: s.made, good: s.hits ? (100 * s.good) / s.hits : 0, rate: s.rate, half: s.mark || '—', T: N(v, 'T'), prod: (N(v, 'nA') * N(v, 'nB')) / 100, cat: B(v, 'cat') ? 'نعم' : 'لا' }),
  trace: [{ id: 'left', label: 'A الباقي', unit: '', tone: 'destructive' }, { id: 'made', label: 'AB الناتج', unit: '', tone: 'primary' }],
  Scene,
  views: [cam('المشهد كامل', [0.2, 3.2, 9.4], [0.1, 1.7, 0]), cam('داخل الوعاء', [-1.7, 2.0, 4.6], [-1.7, 1.7, 0]), cam('الطاقة', [2.0, 2.2, 4.8], [2.45, 2.0, -0.7])],
  record: ['T', 'nA', 'nB', 'cat', 'rate', 'half'],
  graphs: [{ title: 'السرعة مع الحرارة', x: 'T', y: 'rate', xLabel: 'الحرارة (K)', yLabel: 'السرعة الابتدائية (/s)' }, { title: 'السرعة مع حاصل ضرب التركيزين', x: 'prod', y: 'rate', xLabel: '[A] × [B] ÷ 100', yLabel: 'السرعة الابتدائية (/s)' }],
  missions: [
    task('hot', 'سخّن', 'سجّل زمن النصف عند حرارتين بينهما 80 K أو أكثر.', 'الجزيئات أسرع قليلاً فقط، لكن عدد القادرة على تسلق الجبل يزداد كثيراً.', ({ rows }) => { const q = rows.filter((r) => typeof r.half === 'number').map((r) => Number(r.T)); return q.length > 1 && Math.max(...q) - Math.min(...q) >= 80; }),
    task('cat', 'طريق أقصر', 'أنهِ نصف التفاعل خلال 6 ثوانٍ عند 300 K بلا تغيير طاقة التنشيط.', 'العامل المساعد لا يُستهلك، بل يفتح طريقاً أخفض للطاقة. الإنزيمات في جسمك تفعل ذلك كل لحظة.', ({ v, s }) => N(v, 'T') <= 300 && B(v, 'cat') && s.mark > 0 && s.mark < 6),
    task('limit', 'من ينفد أولاً؟', 'ابدأ بعددين مختلفين واترك التفاعل حتى ينفد أحدهما.', 'المادة المحددة تقرر كمية الناتج، والأخرى يبقى منها فائض.', ({ v, s }) => N(v, 'nA') !== N(v, 'nB') && s.made >= s.n0),
  ],
  learn: [
    say('نظرية التصادم', 'لا بد أن تتصادم الجزيئات، وبطاقة كافية، وباتجاه مناسب. معظم التصادمات تفشل.'),
    say('معادلة أرهينيوس', 'النسبة القادرة على تجاوز الحاجز تتغيّر أسياً مع الحرارة.', 'k = A e^(−Ea/RT)'),
    say('قاعدة تقريبية', 'رفع الحرارة 10 درجات قرب حرارة الغرفة يضاعف سرعة كثير من التفاعلات مرتين إلى ثلاث. لهذا نحفظ الطعام في الثلاجة.'),
    say('العامل المساعد', 'يخفض طاقة التنشيط ولا يغيّر طاقة المتفاعلات ولا النواتج.'),
  ],
  quiz: [
    ask('لماذا يسرّع رفع الحرارة التفاعل كثيراً؟', 'تزداد نسبة الجزيئات التي تملك طاقة كافية', ['يزداد عدد الجزيئات', 'تقل طاقة التنشيط', 'يكبر الوعاء'], 'أثرها أكبر من أثر زيادة عدد التصادمات.'),
    ask('ماذا يفعل العامل المساعد؟', 'يخفض طاقة التنشيط', ['يزيد كمية الناتج النهائية', 'يرفع الحرارة', 'يُستهلك كله'], 'ويخرج كما دخل.'),
    ask('لماذا تحترق نشارة الخشب أسرع من قطعة خشب؟', 'مساحة سطحها أكبر', ['أسخن', 'أخف لوناً', 'فيها أكسجين أكثر'], 'تتاح مواضع أكثر للتصادم.'),
    ask('ضاعفت تركيز A وB معاً. كم تصير سرعة تفاعل من الرتبة الأولى لكل منهما؟', 'أربعة أمثال', ['مثلين', 'ثمانية أمثال', 'كما هي'], '2 × 2.'),
    ask('أين يوجد عامل مساعد في السيارة؟', 'في أنبوب العادم', ['في الإطارات', 'في البطارية', 'في المقود'], 'يحوّل أول أكسيد الكربون إلى ثاني أكسيده.'),
  ],
  note: 'مقياس الطاقة مضغوط ثلاث مرات ليظهر التفاعل خلال ثوانٍ، والاتجاهات العامة صحيحة.',
});
