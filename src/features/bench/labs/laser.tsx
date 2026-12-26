import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glass, glow, matte, metal, plastic } from '../kit/materials';
import { gain, laserStep, photonEV, threshold, type Laser } from '../models/applied';
import { ask, cam, flip, lightHex, N, pick, rd, rng, say, T, task } from '../kit/short';

const KIND: [string, string, number][] = [['ruby', 'ياقوت (صلب)', 694], ['hene', 'هيليوم نيون (غاز)', 633], ['green', 'ليزر أخضر', 532], ['diode', 'ديود (أشعة تحت حمراء)', 808], ['blue', 'ديود أزرق', 450]];
const L = 3.4, ATOMS = 90;
interface S extends Laser { t: number; peak: number; trail: number[]; fired: boolean }
const nm = (v: Values) => KIND.find((q) => q[0] === T(v, 'kind'))![2];
const hex = (w: number) => lightHex(w);
const loss = (v: Values) => 0.25 + (100 - N(v, 'mirror')) * 0.06;

function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, w = nm(v), col = hex(w), out = sim.s.n, beam = useRef<THREE.Mesh>(null), spot = useRef<THREE.Mesh>(null);
  const rod = useGeo(() => new THREE.CylinderGeometry(0.34, 0.34, L, 40), []);
  const seeds = useMemo(() => Array.from({ length: ATOMS }, (_, i) => [(((i * 37) % 100) / 100 - 0.5) * L * 0.92, (((i * 53) % 100) / 100 - 0.5) * 0.46, (((i * 29) % 100) / 100 - 0.5) * 0.46, (i % 11) / 11] as const), []);
  useFrame(() => {
    const k = Math.min(1, out / 2.2);
    if (beam.current) { const w = 0.4 + 1.5 * k; beam.current.scale.set(w, 1, w); (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.65 * k; beam.current.visible = k > 0.004; }
    if (spot.current) { spot.current.scale.setScalar(0.1 + k * 0.9); (spot.current.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.2 + k); }
  });
  const graph = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const th = threshold(loss(v));
    const P = (x: number) => W * (0.07 + 0.88 * Math.min(1, x / 3)), Y = (y: number) => H * (0.86 - 0.74 * Math.min(1, y / 2.6));
    g.strokeStyle = '#c8322b'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(P(th), Y(0)); g.lineTo(P(th), Y(2.6)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#2f6f9a'; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= 90; i++) { const p = (i / 90) * 3, n = i / 90 < th / 3 ? 0.002 : (p - th) / (loss(v) * 1.08); const x = P(p), y = Y(Math.max(0.002, n)); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    const px = P(N(v, 'pump')), py = Y(out); g.fillStyle = '#16252c'; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill();
    g.font = `700 ${H * 0.12}px sans-serif`; g.direction = 'rtl'; g.textAlign = 'right'; g.fillText('شدة الخرج مع قدرة الضخ — الخط الأحمر: العتبة', W * 0.97, H * 0.95);
  }, [v, out]);
  return (
    <group position={[0, 0.9, 0]}>
      <Bench w={9} d={4} />
      <mesh geometry={rod} rotation={[0, 0, Math.PI / 2]} material={glass(col, 0.22)} />
      <Swarm count={ATOMS} r={0.055} detail={8} material={matte('#ffffff', 0.4)} place={(i, o, c) => { const s = seeds[i], ex = (i / ATOMS) < sim.s.N; o.position.set(s[0], s[1], s[2]); c.set(ex ? col : '#55636b'); o.scale.setScalar(ex ? 1.25 : 0.85); }} />
      {[-1, 1].map((d) => <mesh key={d} position={[(d * L) / 2 + d * 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={metal(d > 0 ? '#cfd6da' : '#e9edf0', d > 0 ? 0.25 : 0.1)}><cylinderGeometry args={[0.46, 0.46, 0.09, 36]} /></mesh>)}
      <Tag at={[-L / 2 - 0.2, 0.75, 0]}>مرآة عاكسة تماماً</Tag><Tag at={[L / 2 + 0.3, 0.75, 0]}>{`مرآة خرج ${N(v, 'mirror')}%`}</Tag>
      {[-1, 1].map((d) => <mesh key={d} position={[0, d * 0.62, 0]} rotation={[0, 0, Math.PI / 2]} material={glow('#ffd27a', 0.15 + N(v, 'pump') * 0.5)}><cylinderGeometry args={[0.1, 0.1, L * 0.95, 14]} /></mesh>)}
      <Tag at={[0, 1.05, 0]} tone="gold">{`مصابيح الضخ ${(N(v, 'pump') * 100).toFixed(0)}%`}</Tag>
      <LiveRibbon max={2} width={0.08} color={col} opacity={0.5} fill={(a) => { a[0] = -L / 2; a[1] = 0; a[2] = 0; a[3] = L / 2; a[4] = 0; a[5] = 0; return 2; }} />
      <mesh ref={beam} position={[L / 2 + 1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 2.6, 20]} /><meshBasicMaterial color={col} transparent opacity={0.8} /></mesh>
      <mesh position={[L / 2 + 2.62, 0.3, 0]} rotation={[0, 1.12, 0]}><planeGeometry args={[1.7, 1.7]} /><meshBasicMaterial color="#cdc6b4" side={THREE.DoubleSide} /></mesh>
      <mesh ref={spot} position={[L / 2 + 2.58, 0.3, 0.04]} rotation={[0, 1.12, 0]}><circleGeometry args={[0.3, 28]} /><meshBasicMaterial color={col} transparent opacity={0.4} /></mesh>
      <Tag at={[L / 2 + 2.6, 1.2, 0]}>{`${w} nm`}</Tag>
      <Panel position={[0, -1.75, -0.6]} w={5.4} h={1.8} px={820} every={0.2} draw={graph} />
    </group>
  );
}
export default defineLab<S>({
  id: 'laser-physics', subject: 'physics', stage: 'dark', reach: 7, wide: true, timed: true, autoplay: true, speeds: [0.25, 1, 3],
  title: 'فيزياء الليزر', aim: 'اضخّ الطاقة في الوسط حتى ينقلب التوزيع السكاني، وابحث عن العتبة التي يولد عندها شعاع الليزر.',
  params: [pick('kind', 'نوع الليزر', KIND.map((q) => [q[0], q[1]]), 'ruby'), rng('pump', 'قدرة الضخ', 0, 3, 0.05, 0.4), rng('mirror', 'انعكاس مرآة الخرج', 80, 100, 1, 96, '%'), flip('pulse', 'نبضي بدل مستمر', false)],
  readings: [rd('inv', 'نسبة الذرات المثارة', '%', 1), rd('n', 'شدة الحزمة', '', 3), rd('th', 'عتبة الضخ', '', 2), rd('gain', 'الكسب لكل مرور', '', 2), rd('lossR', 'الفقد لكل مرور', '', 2), rd('eV', 'طاقة الفوتون', 'eV', 2)],
  init: () => ({ N: 0, n: 0.001, t: 0, peak: 0, trail: [], fired: false }),
  step: (s, v, dt) => {
    s.t += dt; const p = v.pulse ? N(v, 'pump') * 3 * Math.max(0, Math.sin(s.t * 1.6)) ** 6 : N(v, 'pump');
    const h = Math.min(0.02, dt); for (let k = 0; k < 6; k++) { const r = laserStep(s, p, loss(v), h, 1, 2.4, 2e-3); s.N = r.N; s.n = r.n; }
    s.peak = Math.max(s.peak, s.n);
    if (s.n > 0.25) s.fired = true;
  },
  read: (s, v) => ({ inv: s.N * 100, n: s.n, th: threshold(loss(v)), gain: gain(s.N), lossR: loss(v), eV: photonEV(nm(v)), nm: nm(v), pump: N(v, 'pump'), mirror: N(v, 'mirror') }),
  action: { label: () => 'ارفع الضخ فوق العتبة', run: (_s, v, set) => set('pump', Math.min(3, Math.round(threshold(loss(v)) * 3 * 20) / 20)), show: () => true },
  Scene,
  views: [cam('التجويف كامل', [0.4, 1.4, 9.2], [0.4, 0.7, 0]), cam('الوسط الفعّال', [-0.6, 1.1, 4.2], [-0.4, 0.9, 0]), cam('الشاشة', [3.4, 1.3, 4.6], [3.2, 0.9, 0])],
  record: ['nm', 'pump', 'mirror', 'inv', 'n', 'th'],
  graphs: [{ title: 'الخرج مع الضخ', x: 'pump', y: 'n', xLabel: 'قدرة الضخ', yLabel: 'شدة الحزمة' }],
  missions: [
    task('th', 'ابحث عن العتبة', 'ارفع الضخ ببطء وسجّل أول قيمة يظهر عندها شعاع واضح.', 'تحت العتبة لا يوجد ليزر مهما ضخخت: الكسب أقل من الفقد. وفوقها تنفجر الشدة فجأة. هذا ما يميّز الليزر عن المصباح.', ({ s, v, r }) => s.n > 0.25 && N(v, 'pump') < Number(r.th) * 1.8),
    task('clamp', 'الانقلاب يتوقف عند حدّ', 'ضاعف الضخ بعد العتبة وراقب نسبة الذرات المثارة.', 'لا تزيد: كل طاقة إضافية تتحول إلى فوتونات لا إلى إثارة. الكسب يتثبّت مساوياً للفقد.', ({ rows }) => rows.filter((q) => Number(q.n) > 0.3).length >= 2 && (() => { const hi = rows.filter((q) => Number(q.n) > 0.3); return Math.abs(Number(hi[hi.length - 1].inv) - Number(hi[0].inv)) < 3 && Number(hi[hi.length - 1].pump) > Number(hi[0].pump) * 1.4; })()),
    task('mirror', 'المرآة والفقد', 'أنزل انعكاس مرآة الخرج إلى 85% وانظر إلى العتبة.', 'كل ما يتسرب من الضوء فقد يجب أن يعوّضه الكسب، فترتفع العتبة. ولهذا مرايا الليزر من أدق المرايا المصنوعة.', ({ v, r }) => N(v, 'mirror') <= 86 && Number(r.th) > 0.5),
    task('color', 'لون واحد', 'جرّب نوعين مختلفين وقارن طاقة الفوتون.', 'كل وسط يعطي طولاً موجياً واحداً تحدده مستويات طاقة ذراته. ولهذا ضوء الليزر أحادي اللون تماماً.', ({ rows }) => new Set(rows.map((q) => q.nm)).size >= 2),
  ],
  learn: [
    say('الانبعاث المستحث', 'فوتون يمرّ بذرة مثارة فيُسقطها، فيخرج فوتونان متطابقان في الطور والاتجاه. هذه فكرة أينشتاين 1917.'),
    say('انقلاب التوزيع السكاني', 'لا بد أن تفوق الذرات المثارة الذرات في الحالة الأرضية، وهذا لا يحدث بالحرارة وحدها بل بالضخ.'),
    say('التجويف', 'مرآتان تعيدان الضوء خلال الوسط مرات كثيرة، فيكبر عدد الفوتونات أُسّياً حتى يوازن الكسبَ الفقدُ.'),
    say('العتبة', 'يبدأ الليزر حين يساوي الكسب الفقد. تحتها مصباح باهت، فوقها شعاع.', 'الكسب = الفقد'),
    say('أين نستعمله؟', 'جراحة العيون، وقطع المعادن، والألياف البصرية، وقارئ الأقراص، وقياس المسافة إلى القمر.'),
  ],
  quiz: [
    ask('ما الذي يجعل ضوء الليزر متّسقاً؟', 'الانبعاث المستحث ينسخ الفوتون طوراً واتجاهاً', ['شدة المصباح', 'المرايا فقط', 'الحرارة'], 'نسخ مطابق.'),
    ask('ماذا يعني انقلاب التوزيع السكاني؟', 'الذرات المثارة أكثر من غير المثارة', ['كل الذرات أرضية', 'الذرات تتحرك', 'انعكاس المرآة'], 'شرط التضخيم.'),
    ask('إذا قلّ انعكاس مرآة الخرج فإن العتبة…', 'ترتفع', ['تنخفض', 'لا تتغيّر', 'تختفي'], 'الفقد أكبر.'),
    ask('لماذا ضوء الليزر لون واحد؟', 'الفرق بين مستويين محدد', ['بسبب المرايا', 'بسبب العدسة', 'صدفة'], 'طاقة الفوتون ثابتة.'),
    ask('فوق العتبة بكثير، نسبة الذرات المثارة…', 'تبقى ثابتة تقريباً', ['تزيد باستمرار', 'تنعدم', 'تتذبذب دائماً'], 'الكسب مقيّد بالفقد.'),
  ],
  note: 'معادلات المعدّل بوحدات مبسّطة؛ السلوك (العتبة وتثبّت الكسب) مطابق للّيزر الحقيقي.',
});
