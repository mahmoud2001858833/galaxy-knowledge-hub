import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveLine, LiveRibbon, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte } from '../kit/materials';
import { exact, harmonic, partial, type Shape } from '../models/maths';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const SHAPES: [Shape, string][] = [['square', 'موجة مربّعة'], ['saw', 'موجة منشارية'], ['triangle', 'موجة مثلثية'], ['pulse', 'نبضة']];
const X0 = -3.4, SY = 1.25, SX = 0.62; // the circles live at X0; the wave is drawn to the right
interface S { t: number; trail: number[]; seen: Set<string> }
const sh = (v: Values) => T(v, 'shape') as Shape, nH = (v: Values) => N(v, 'n');
/** Where the chain of turning circles ends: that point's height is the wave. */
function tip(s: Shape, n: number, t: number): [number, number, { x: number; y: number; r: number }[]] {
  let x = 0, y = 0; const o: { x: number; y: number; r: number }[] = [];
  for (let k = 1; k <= n; k++) { const { amp, phase } = harmonic(s, k); if (!amp) continue; o.push({ x, y, r: Math.abs(amp) }); x += amp * Math.cos(k * t + phase); y += amp * Math.sin(k * t + phase); }
  return [x, y, o];
}
const meanErr = (s: Shape, n: number) => { let e = 0, k = 0; for (let t = 0.12; t < 6.1; t += 0.02) { e += Math.abs(partial(s, n, t) - exact(s, t)); k++; } return e / k; };
const over = (s: Shape, n: number) => { let m = 0; for (let t = 0.002; t < 1.2; t += 0.002) m = Math.max(m, partial(s, n, t)); return m; };

function Scene({ sim }: { sim: Sim<S> }) {
  const s = sh(sim.v), n = nH(sim.v), t = sim.s.t, [, , rings] = useMemo(() => tip(s, n, t), [s, n, t]);
  const ring = useGeo(() => new THREE.RingGeometry(0.975, 1, 64), []);
  const spec = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const top = Math.abs(harmonic(s, 1).amp) * 1.08 || 1;
    for (let k = 1; k <= 24; k++) { const a = Math.abs(harmonic(s, k).amp), x = W * (0.05 + (0.92 * (k - 0.5)) / 24), h = (H * 0.72 * a) / top; g.fillStyle = k <= n ? '#2f6f9a' : '#d5cfbf'; g.fillRect(x - W * 0.013, H * 0.82 - h, W * 0.026, h); }
    g.fillStyle = '#16252c'; g.font = `700 ${H * 0.12}px sans-serif`; g.textAlign = 'center'; g.direction = 'rtl';
    g.fillText('شدة كل توافقية: 1، 2، 3 … 24', W / 2, H * 0.97);
  }, [s, n]);
  return (
    <group>
      <Swarm count={40} r={1} geometry={ring} material={matte('#cfe0ea', 0.6)} place={(i, o) => { const q = rings[i]; if (!q) { o.scale.setScalar(0); return; } o.position.set(X0 + q.x * SY, q.y * SY, 0); o.scale.setScalar(q.r * SY); }} />
      <LiveLine max={42} width={3} color="#e0533f" fill={(a) => { let k = 0; const [, , r2] = tip(s, n, t); for (const q of r2) { a[k * 3] = X0 + q.x * SY; a[k * 3 + 1] = q.y * SY; a[k * 3 + 2] = 0.02; k++; } const [x, y] = tip(s, n, t); a[k * 3] = X0 + x * SY; a[k * 3 + 1] = y * SY; a[k * 3 + 2] = 0.02; return k + 1; }} />
      <LiveRibbon max={240} width={0.035} color="#eef3f6" fill={(a) => { let k = 0; for (let i = 0; i < 240; i++) { const u = (i / 239) * 6.283 * 1.5; a[k * 3] = 0.25 + u * SX; a[k * 3 + 1] = partial(s, n, t - u) * SY; a[k * 3 + 2] = 0; k++; } return k; }} />
      {sim.v.exact !== false && <LiveRibbon max={240} width={0.02} color="#2f8f4a" opacity={0.75} fill={(a) => { let k = 0; for (let i = 0; i < 240; i++) { const u = (i / 239) * 6.283 * 1.5; a[k * 3] = 0.25 + u * SX; a[k * 3 + 1] = exact(s, t - u) * SY; a[k * 3 + 2] = -0.02; k++; } return k; }} />}
      <LiveLine max={2} color="#8a9aa6" dashed fill={(a) => { const [x, y] = tip(s, n, t); a[0] = X0 + x * SY; a[1] = y * SY; a[2] = 0; a[3] = 0.25; a[4] = y * SY; a[5] = 0; return 2; }} />
      <mesh position={[0.25, tip(s, n, t)[1] * SY, 0.05]} material={glow('#ffd27a', 2)}><circleGeometry args={[0.07, 16]} /></mesh>
      <Tag at={[X0, -2.1, 0]} tone="gold">{`${rings.length} دائرة تدور`}</Tag><Tag at={[3.2, 2.0, 0]}>الأبيض: المجموع — الأخضر: الموجة الحقيقية</Tag>
      <Panel position={[0, -3.1, 0]} w={6.6} h={1.5} px={900} every={0.3} draw={spec} />
    </group>
  );
}
export default defineLab<S>({
  id: 'fourier-series', subject: 'math', stage: 'dark', reach: 6, wide: true, timed: true, autoplay: true, speeds: [0.25, 1, 3],
  title: 'متسلسلة فورييه', aim: 'اجمع دوائر تدور بسرعات مضاعفة، وشاهد كيف تبني موجة مربّعة من جيوب خالصة.',
  params: [pick('shape', 'الموجة المطلوبة', SHAPES, 'square'), rng('n', 'عدد التوافقيات', 1, 60, 1, 5), flip('exact', 'أظهر الموجة الحقيقية', true)],
  readings: [rd('n', 'التوافقيات المستعملة', '', 0), rd('terms', 'الحدود غير الصفرية', '', 0), rd('err', 'متوسط الخطأ', '', 4), rd('over', 'أعلى قيمة قرب القفزة', '', 3), rd('gibbs', 'تجاوز جِبس من ارتفاع القفزة', '%', 1), rd('first', 'شدة الأساسية', '', 3)],
  init: () => ({ t: 0, trail: [], seen: new Set() }),
  step: (s, v, dt) => { s.t += dt * 0.9; s.seen.add(`${v.shape}:${nH(v) >= 25 ? 'many' : 'few'}`); },
  read: (_s, v) => { const s2 = sh(v), n = nH(v); let terms = 0; for (let k = 1; k <= n; k++) if (harmonic(s2, k).amp) terms++; const o = over(s2, n); return { n, terms, err: meanErr(s2, n), over: o, gibbs: s2 === 'triangle' ? 0 : Math.max(0, ((o - 1) / 2) * 100), first: Math.abs(harmonic(s2, 1).amp), shape: SHAPES.find((q) => q[0] === s2)![1] }; },
  action: { label: () => 'أضف خمس توافقيات', run: (_s, v, set) => set('n', Math.min(60, nH(v) + 5)), show: () => true },
  Scene,
  views: [cam('المشهد كامل', [0, -0.3, 9.4], [0, -0.3, 0]), cam('الدوائر', [-3.3, 0, 4.2], [-3.4, 0, 0]), cam('الموجة', [2.4, 0, 4.6], [2.4, 0, 0])],
  record: ['shape', 'n', 'err', 'gibbs'],
  graphs: [{ title: 'الخطأ مع عدد التوافقيات', x: 'n', y: 'err', xLabel: 'التوافقيات', yLabel: 'متوسط الخطأ' }],
  missions: [
    task('build', 'ابنِ المربّعة', 'اختر الموجة المربّعة وارفع التوافقيات حتى ينزل متوسط الخطأ تحت 0.05.', 'جيوب خالصة تصنع زوايا قائمة. هذه فكرة فورييه: أي موجة دورية مجموع جيوب.', ({ v, r }) => v.shape === 'square' && Number(r.err) < 0.05),
    task('gibbs', 'الأذنان الصغيرتان', 'ارفع التوافقيات فوق 30 في المربّعة وانظر إلى القفزة عن قرب.', 'التجاوز لا يختفي مهما أضفت: يبقى نحو 9% من ارتفاع القفزة ويضيق فقط. يسمى ظاهرة جِبس، وتظهر في ضغط الصور والصوت.', ({ v, r }) => v.shape === 'square' && Number(r.n) > 30 && Number(r.gibbs) > 7.5),
    task('fast', 'أيّها أسرع؟', 'سجّل خطأ المثلثية والمربّعة عند العدد نفسه من التوافقيات.', 'المثلثية تتقارب أسرع كثيراً لأن شدة توافقياتها تنخفض كمربع العدد لا كالعدد.', ({ rows }) => { const q = (s: string, n: number) => rows.find((x) => String(x.shape).includes(s) && Number(x.n) === n); return [5, 9, 15, 21, 31].some((n) => q('مثلث', n) && q('مربّع', n)); }),
    task('one', 'توافقية واحدة', 'اجعل العدد 1 وقارن بالموجة الحقيقية.', 'جيب واحد لا يكفي أبداً. القفزات هي التي تحتاج إلى ترددات عالية.', ({ v }) => nH(v) === 1),
  ],
  learn: [
    say('الفكرة', 'أي موجة دورية يمكن كتابتها مجموع جيوب تردداتها مضاعفات التردد الأساسي.', 'f(t) = Σ aₙ sin(nt + φₙ)'),
    say('الدوائر', 'كل حدّ دائرة تدور: نصف قطرها شدة التوافقية وسرعتها n مرّة الأساسية. اجمعها طرفاً لطرف تحصل على الموجة.'),
    say('لماذا تهمّنا؟', 'ضغط الصوت MP3 والصور JPEG يحذف التوافقيات التي لا تسمعها أو تراها. وأجهزة التصوير بالرنين وتحليل الزلازل كلها فورييه.'),
    say('جِبس', 'عند القفزة المفاجئة يتجاوز المجموع الهدف بنحو 9% مهما زدت الحدود.'),
  ],
  quiz: [
    ask('ما تردد التوافقية الثالثة إذا كان الأساسي 100 Hz؟', '300 Hz', ['103 Hz', '33 Hz', '100 Hz'], 'مضاعفات صحيحة.'),
    ask('أي الموجات لا تحتوي توافقيات زوجية؟', 'المربّعة', ['المنشارية', 'كلها تحتوي', 'لا شيء'], 'الفردية فقط.'),
    ask('ماذا يحدث لتجاوز جِبس كلما أضفنا حدوداً؟', 'يضيق ولا يقلّ ارتفاعه', ['يختفي', 'يكبر', 'ينقلب'], 'يبقى نحو 9%.'),
    ask('لماذا تحتاج القفزة الحادة إلى ترددات عالية؟', 'لأن التغير السريع يحتاج جيوباً سريعة', ['لأنها عالية الصوت', 'لأنها قصيرة', 'لا تحتاج'], 'سرعة التغير تحدد الطيف.'),
    ask('أين تُستعمل متسلسلة فورييه عملياً؟', 'ضغط الصوت والصورة', ['قياس الكتلة', 'تحديد اللون فقط', 'لا تُستعمل'], 'وفي الاتصالات والطب.'),
  ],
});
