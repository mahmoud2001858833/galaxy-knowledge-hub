import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { matte, metal, plastic } from '../kit/materials';
import { binom, dice as diceDist, normal } from '../models/maths';
import { ask, cam, dice as rnd, N, pick, rd, rng, say, T, task } from '../kit/short';

const MAXB = 420, W = 5.2;
interface Ball { x: number; y: number; row: number; bin: number; live: boolean }
interface S { b: Ball[]; bins: number[]; n: number; r: () => number; t: number; wait: number; sum: number; sum2: number; rolls: number[] }
const mode = (v: Values) => T(v, 'mode'), rows = (v: Values) => N(v, 'rows'), nd = (v: Values) => N(v, 'nd');
const binsOf = (v: Values) => (mode(v) === 'galton' ? rows(v) + 1 : 5 * nd(v) + 1);
const theory = (v: Values) => (mode(v) === 'galton' ? Array.from({ length: rows(v) + 1 }, (_, k) => binom(rows(v), k, N(v, 'p') / 100)) : diceDist(nd(v)));

function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, g = mode(v) === 'galton', R = rows(v), nb = binsOf(v), gap = W / Math.max(6, nb);
  const peg = useGeo(() => new THREE.SphereGeometry(0.045, 12, 8), []), die = useGeo(() => new THREE.BoxGeometry(0.34, 0.34, 0.34), []);
  const pegs = useMemo(() => { const o: [number, number][] = []; if (!g) return o; for (let r = 0; r < R; r++) for (let i = 0; i <= r; i++) o.push([(i - r / 2) * gap, 3.5 - r * (3.0 / Math.max(1, R))]); return o; }, [g, R, gap]);
  const plot = useMemo(() => (c: CanvasRenderingContext2D, Wd: number, H: number) => {
    c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, Wd, H); const th = theory(v), n = sim.s.n, top = Math.max(1, Math.max(...sim.s.bins), Math.max(...th) * Math.max(1, n));
    for (let i = 0; i < th.length; i++) { const x = Wd * (0.04 + (0.92 * i) / th.length), w = (Wd * 0.92) / th.length;
      c.fillStyle = '#2f6f9a'; const hh = (H * 0.76 * (sim.s.bins[i] ?? 0)) / top; c.fillRect(x + w * 0.12, H * 0.84 - hh, w * 0.76, hh);
      c.strokeStyle = '#c8322b'; c.lineWidth = 2.5; const ht = (H * 0.76 * th[i] * Math.max(1, n)) / top; c.beginPath(); c.moveTo(x, H * 0.84 - ht); c.lineTo(x + w, H * 0.84 - ht); c.stroke(); }
    c.fillStyle = '#16252c'; c.font = `700 ${H * 0.1}px sans-serif`; c.direction = 'rtl'; c.textAlign = 'right';
    c.fillText(`${n} محاولة — الأزرق ما حدث، الأحمر ما يتوقعه الحساب`, Wd * 0.97, H * 0.97);
  }, [sim, v]);
  return (
    <group>
      <Bench w={9} d={4} />
      {g && <>
        <Swarm count={pegs.length} r={1} geometry={peg} material={metal('#c9ced1', 0.3)} place={(i, o) => { o.position.set(pegs[i][0], pegs[i][1], 0); }} />
        <Swarm count={MAXB} r={0.055} detail={10} material={plastic('#e0a526', 0.3)} place={(i, o, c) => { const b = sim.s.b[i]; if (!b?.live) { o.scale.setScalar(0); return; } o.position.set(b.x, b.y, 0.08); c.set('#e0a526'); }} />
        <Swarm count={nb * 26} r={0.055} detail={8} material={plastic('#2f6f9a', 0.3)} place={(i, o) => { const k = i % nb, lvl = Math.floor(i / nb), cnt = sim.s.bins[k] ?? 0; if (lvl >= Math.min(26, cnt)) { o.scale.setScalar(0); return; } o.position.set((k - (nb - 1) / 2) * gap, 0.1 + lvl * 0.1, ((i * 7) % 3) * 0.07 - 0.07); }} />
        {Array.from({ length: nb + 1 }, (_, i) => <mesh key={i} position={[(i - nb / 2) * gap, 1.1, 0]} material={matte('#b9a98a', 0.8)}><boxGeometry args={[0.03, 2.2, 0.5]} /></mesh>)}
        <Tag at={[0, 4.0, 0]} tone="gold">{`${R} صفاً من المسامير`}</Tag></>}
      {!g && <Swarm count={nd(v)} r={1} geometry={die} shadow material={plastic('#f4efe4', 0.35)} place={(i, o) => { const n2 = nd(v), x = (i - (n2 - 1) / 2) * 0.5, spin = Math.max(0, 1 - (sim.s.t - sim.s.wait) * 2); o.position.set(x, 0.22 + Math.abs(Math.sin(sim.s.t * 9 + i)) * spin * 0.6, 0.4); o.rotation.set(sim.s.t * 6 * spin + i, sim.s.t * 5 * spin + i * 2, i); }} />}
      {!g && <Tag at={[0, 1.5, 0.4]} tone="gold">{`${nd(v)} حجر نرد — آخر مجموع ${sim.s.rolls[sim.s.rolls.length - 1] ?? '—'}`}</Tag>}
      <Panel position={[4.8, 2.3, -0.4]} w={4.6} h={3.2} px={820} every={0.12} draw={plot} /><Tag at={[4.8, 4.1, -0.4]}>مدرّج التكرار</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'probability', subject: 'math', stage: 'bench', reach: 7, wide: true, timed: true, autoplay: true, speeds: [1, 4, 20],
  title: 'الاحتمال والصدفة', aim: 'أسقط آلاف الكرات على لوح جالتون أو ارمِ النرد، وشاهد الفوضى تصنع منحنى الجرس.',
  params: [pick('mode', 'التجربة', [['galton', 'لوح جالتون'], ['dice', 'رمي النرد']], 'galton', { restarts: true }), rng('rows', 'صفوف المسامير', 3, 16, 1, 10, '', { restarts: true, show: (v) => v.mode === 'galton' }), rng('p', 'ميل الكرة يميناً', 10, 90, 5, 50, '%', { show: (v) => v.mode === 'galton' }), rng('nd', 'عدد أحجار النرد', 1, 5, 1, 2, '', { restarts: true, show: (v) => v.mode === 'dice' }), rng('rate', 'سرعة التجارب', 1, 60, 1, 12, '/ث')],
  readings: [rd('n', 'عدد المحاولات', '', 0), rd('mean', 'المتوسط', '', 2), rd('emean', 'المتوسط المتوقع', '', 2), rd('sd', 'الانحراف المعياري', '', 2), rd('top', 'الأكثر تكراراً', '', 0), rd('fit', 'قرب النتيجة من الحساب', '%', 1)],
  init: () => ({ b: Array.from({ length: MAXB }, () => ({ x: 0, y: 0, row: 0, bin: 0, live: false })), bins: [], n: 0, r: rnd(Date.now() % 90001), t: 0, wait: 0, sum: 0, sum2: 0, rolls: [] }),
  step: (s, v, dt) => {
    s.t += dt; const g = mode(v) === 'galton', nb = binsOf(v); if (s.bins.length !== nb) { s.bins = new Array(nb).fill(0); s.n = 0; s.sum = 0; s.sum2 = 0; }
    if (s.t - s.wait > 1 / N(v, 'rate')) {
      s.wait = s.t;
      if (g) { const b = s.b.find((q) => !q.live); if (b) { b.live = true; b.row = 0; b.bin = 0; b.x = 0; b.y = 3.9; } }
      else { let total = 0; for (let i = 0; i < nd(v); i++) total += 1 + Math.floor(s.r() * 6); s.rolls.push(total); const k = total - nd(v); s.bins[k] = (s.bins[k] ?? 0) + 1; s.n++; s.sum += total; s.sum2 += total * total; }
    }
    if (g) { const R = rows(v), step = 3.0 / Math.max(1, R), gap = W / Math.max(6, nb); for (const b of s.b) if (b.live) { b.y -= dt * 4.2; const want = 3.5 - b.row * step; if (b.y < want && b.row < R) { b.row++; if (s.r() < N(v, 'p') / 100) b.bin++; b.x = (b.bin - b.row / 2) * gap; } if (b.y < 0.2) { b.live = false; s.bins[b.bin] = (s.bins[b.bin] ?? 0) + 1; s.n++; s.sum += b.bin; s.sum2 += b.bin * b.bin; } } }
  },
  read: (s, v) => { const g = mode(v) === 'galton', th = theory(v), m = s.n ? s.sum / s.n : 0, sd = s.n > 1 ? Math.sqrt(Math.max(0, s.sum2 / s.n - m * m)) : 0, em = g ? (rows(v) * N(v, 'p')) / 100 : nd(v) * 3.5; let d = 0; for (let i = 0; i < th.length; i++) d += Math.abs((s.bins[i] ?? 0) / Math.max(1, s.n) - th[i]); const top = s.bins.indexOf(Math.max(...s.bins, 0)); return { n: s.n, mean: m, emean: em, sd, top: g ? Math.max(0, top) : top + nd(v), fit: Math.max(0, 100 - d * 100), mode: g ? 'جالتون' : 'نرد', rows: g ? rows(v) : nd(v) }; },
  action: { label: () => 'ابدأ من جديد', run: (s) => { s.bins = s.bins.map(() => 0); s.n = 0; s.sum = 0; s.sum2 = 0; s.rolls = []; for (const b of s.b) b.live = false; } },
  Scene,
  views: [cam("المشهد كامل", [1.9, 2.3, 11.0], [1.9, 2.0, 0]), cam('اللوح', [0, 2.6, 6.2], [0, 2.3, 0]), cam("المدرّج", [4.8, 2.4, 5.4], [4.8, 2.3, 0])],
  record: ['mode', 'rows', 'n', 'mean', 'sd', 'fit'],
  graphs: [{ title: 'اقتراب النتيجة من الحساب مع العدد', x: 'n', y: 'fit', xLabel: 'المحاولات', yLabel: 'التطابق (%)' }],
  missions: [
    task('bell', 'منحنى الجرس', 'أسقط 300 كرة على عشرة صفوف أو أكثر.', 'كل كرة تختار يميناً أو شمالاً بالصدفة، ومع ذلك يخرج الشكل نفسه كل مرة. هذه نظرية النهاية المركزية.', ({ s, v }) => mode(v) === 'galton' && rows(v) >= 10 && s.n >= 300),
    task('seven', 'لماذا السبعة؟', 'ارمِ حجري نرد 200 مرة وانظر إلى الأكثر تكراراً.', 'للسبعة ست طرق من 36، وللاثنين طريقة واحدة. الاحتمال عدد الطرق لا عدد النواتج.', ({ s, v, r }) => mode(v) === 'dice' && nd(v) === 2 && s.n >= 200 && Number(r.top) === 7),
    task('bias', 'لوح مائل', 'اجعل ميل الكرة 30% وأسقط 200 كرة.', 'انزاح المنحنى ولم يتغيّر شكله. المتوسط n×p وهذا توزيع ذي الحدّين.', ({ s, v, r }) => mode(v) === 'galton' && N(v, 'p') <= 35 && s.n >= 200 && Math.abs(Number(r.mean) - Number(r.emean)) < 0.6),
    task('law', 'قانون الأعداد الكبيرة', 'سجّل التطابق عند 50 محاولة ثم عند 500.', 'الصدفة لا تُلغى، لكن متوسط آلاف المحاولات يقترب من الحساب. هذا أساس التأمين وأبحاث الدواء.', ({ rows: rw }) => rw.some((q) => Number(q.n) <= 80) && rw.some((q) => Number(q.n) >= 500 && Number(q.fit) > 85)),
  ],
  learn: [
    say('الاحتمال', 'عدد الحالات المواتية على عدد الحالات الممكنة، إذا كانت كلها متساوية.', 'P = المواتية ÷ الممكنة'),
    say('توزيع ذي الحدّين', 'n محاولة مستقلة، لكل منها احتمال p للنجاح.', 'P(k) = C(n,k)·pᵏ·(1−p)ⁿ⁻ᵏ'),
    say('نظرية النهاية المركزية', 'مجموع كثير من الصدف الصغيرة يقترب من منحنى الجرس مهما كان أصلها.'),
    say('قانون الأعداد الكبيرة', 'كلما كثرت المحاولات اقترب المتوسط الفعلي من المتوقع. الصدفة لا تُنسى، لكنها تُغرق في العدد.'),
    say('خطأ شائع', 'النرد لا يتذكر. بعد خمس مرات ظهر فيها 6 يبقى احتمال 6 سُدساً.'),
  ],
  quiz: [
    ask('حجرا نرد. ما احتمال مجموع 7؟', '6/36', ['1/36', '1/6 من 11', '5/36'], 'ست طرق من 36.'),
    ask('عملة عادلة ظهرت صورة 5 مرات. احتمال الصورة الآن؟', '1/2', ['أقل من 1/2', 'أكثر من 1/2', 'صفر'], 'المحاولات مستقلة.'),
    ask('لوح جالتون بعشرة صفوف وميل 50%. أين تتكدس الكرات؟', 'في الوسط', ['على اليمين', 'بالتساوي', 'على الحافتين'], 'أكثر المسارات تنتهي في الوسط.'),
    ask('ما معنى قانون الأعداد الكبيرة؟', 'المتوسط يقترب من المتوقع كلما زادت المحاولات', ['كل نتيجة ستتكرر بالتساوي', 'الحظ يتعادل في كل عشر محاولات', 'الاحتمال يتغيّر'], 'للمتوسط لا للنتيجة الواحدة.'),
    ask('C(5,2) تساوي…', '10', ['20', '7', '25'], '5×4÷2.'),
  ],
  note: 'مولّد أرقام شبه عشوائي، والنتائج تختلف في كل تشغيل كما في التجربة الحقيقية.',
});
