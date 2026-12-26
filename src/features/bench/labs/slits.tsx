import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Panel, Projector, Tag } from '../kit/props';
import { metal, plastic } from '../kit/materials';
import { ask, cam, lightHex, lightRGB, N, pick, rd, rng, say, T, task } from '../kit/short';
import { slitPattern } from '../models/optics';

const X0 = -4.6, HALF = 0.04, W = 4.2, Y = 1.5; // the card shows ±40 mm
const lam = (v: Record<string, unknown>) => (v.nm as number) * 1e-9;
const at = (v: Record<string, unknown>, y: number) => slitPattern(Math.atan(y / (v.L as number)), lam(v), Number(v.slits), (v.d as number) * 1e-6, (v.a as number) * 1e-6);
const spacing = (v: Record<string, unknown>) => (lam(v) * (v.L as number)) / ((v.d as number) * 1e-6);

function Scene({ sim }: { sim: Sim }) {
  const n = Number(T(sim.v, 'slits')), X1 = X0 + 1.6 + N(sim.v, 'L') * 2.4, hex = lightHex(N(sim.v, 'nm'));
  const draw = useMemo(() => (g: CanvasRenderingContext2D, w: number, h: number) => {
    const [r, gg, b] = lightRGB(N(sim.v, 'nm')), img = g.createImageData(w, 1), I = new Float32Array(w);
    for (let i = 0; i < w; i++) { let s = 0; for (let k = 0; k < 4; k++) s += at(sim.v, ((i + k / 4) / w - 0.5) * 2 * HALF); I[i] = s / 4; }
    g.fillStyle = '#0b0f11'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) { const k = Math.pow(I[i], 0.55) * 255; img.data.set([r * k + 8, gg * k + 9, b * k + 10, 255], i * 4); }
    for (let y = Math.round(h * 0.1); y < h * 0.42; y++) g.putImageData(img, 0, y);
    g.strokeStyle = hex; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < w; i++) { const y = h * 0.86 - I[i] * h * 0.36; if (i) g.lineTo(i, y); else g.moveTo(i, y); } g.stroke();
    g.strokeStyle = '#8fa1a8'; g.fillStyle = '#c4d2d6'; g.lineWidth = 2; g.font = `600 ${h * 0.06}px monospace`; g.textAlign = 'center';
    for (let mm = -40; mm <= 40; mm += 5) { const x = (mm / 80 + 0.5) * w; g.beginPath(); g.moveTo(x, h * 0.875); g.lineTo(x, h * (mm % 10 ? 0.895 : 0.915)); g.stroke(); if (mm % 20 === 0) g.fillText(`${mm}`, Math.min(w - 26, Math.max(26, x)), h * 0.985); }
  }, [sim, hex]);
  const rays = useMemo(() => Array.from({ length: 41 }, (_, i) => (i / 40 - 0.5) * 2 * HALF), []);
  return (
    <group>
      <Bench w={17} d={6} />
      <group position={[X0 - 1.1, Y, 0]}><Projector len={1.7} r={0.22} foot={Y - 0.22} color="#2b3437" /></group>
      <LiveRibbon max={2} width={0.05} additive color={hex} fill={(a) => { a.set([X0 - 1.05, Y, 0, X0 + 1.6, Y, 0]); return 2; }} />
      <group position={[X0 + 1.6, Y, 0]}>
        <mesh castShadow material={plastic('#1c2427', 0.5)}><boxGeometry args={[0.06, 1.3, 1.3]} /></mesh>
        {Array.from({ length: n }, (_, i) => <mesh key={i} position={[-0.035, 0, (i - (n - 1) / 2) * 0.09]}><boxGeometry args={[0.01, 0.5, 0.022]} /><meshBasicMaterial color={hex} toneMapped={false} /></mesh>)}
        <mesh position={[0, -0.65 - (Y - 0.65) / 2, 0]} material={metal('#c7ccd0', 0.25)}><cylinderGeometry args={[0.05, 0.05, Y - 0.65, 16]} /></mesh>
      </group>
      {rays.map((y, i) => <LiveRibbon key={i} max={2} width={0.045} additive opacity={0.75} color={() => hexScale(hex, Math.pow(at(sim.v, y), 0.8) * 0.5)} fill={(a) => { a.set([X0 + 1.6, Y, 0, X0 + 1.6 + N(sim.v, 'L') * 2.4 - 0.05, Y + 0.45, (y / HALF) * (W / 2)]); return 2; }} />)}
      <Panel position={[X1, 1.75, 0]} rotation={[0, -Math.PI / 2, 0]} w={W} h={2.6} px={1024} every={0.12} draw={draw} />
      <Tag at={[X0 + 1.6, 2.45, 0]}>{n === 1 ? 'شق واحد' : n === 2 ? 'شقّان' : 'محزوز'}</Tag>
    </group>
  );
}
const TMP = new THREE.Color();
const hexScale = (h: string, k: number) => TMP.set(h).multiplyScalar(k);

export default defineLab({
  id: 'interference-diffraction', subject: 'physics', stage: 'dark', reach: 7, wide: true,
  title: 'تداخل الضوء وحيوده', aim: 'مرّر الليزر في شقوق ضيقة، وقِس طول موجته من المسافة بين الأهداب.',
  params: [
    pick('slits', 'عدد الشقوق', [['1', 'شق واحد'], ['2', 'شقّان'], ['6', 'محزوز (6 شقوق)']], '2'),
    rng('nm', 'الطول الموجي', 400, 700, 5, 635, 'nm'), rng('d', 'المسافة بين الشقين', 60, 400, 5, 150, 'µm', { show: (v) => v.slits !== '1' }),
    rng('a', 'عرض الشق', 10, 100, 5, 30, 'µm'), rng('L', 'بُعد الشاشة', 1, 3, 0.1, 2, 'm'),
  ],
  readings: [rd('dy', 'المسافة بين هدبين', 'mm', 2, (v) => v.slits !== '1'), rd('central', 'نصف عرض الهدب المركزي للشق', 'mm', 1), rd('nm', 'الطول الموجي', 'nm', 0), rd('orders', 'أهداب داخل البقعة المركزية', '', 0, (v) => v.slits !== '1')],
  init: () => ({}),
  read: (_, v) => ({ dy: spacing(v) * 1000, central: ((lam(v) * (v.L as number)) / ((v.a as number) * 1e-6)) * 1000, nm: v.nm as number, orders: 2 * Math.ceil((v.d as number) / (v.a as number)) - 1, id: 1000 / (v.d as number) }),
  Scene,
  views: [cam('الطاولة كاملة', [-6.5, 5.6, 9.6], [0.2, 1.1, 0]), cam('أمام الشاشة', [-1.4, 2.4, 0.4], [3.6, 1.7, 0]), cam('الشقوق', [-5.0, 2.3, 2.6], [-3, 1.5, 0]), cam('من أعلى', [0, 11, 0.1], [0, 1, 0])],
  record: ['slits', 'nm', 'd', 'L', 'dy'],
  graphs: [
    { title: 'المسافة بين الأهداب واللون', x: 'nm', y: 'dy', xLabel: 'الطول الموجي (nm)', yLabel: 'المسافة بين هدبين (mm)', xRange: [0, 750], theory: (x, v) => (x * 1e-9 * (v.L as number) * 1000) / ((v.d as number) * 1e-6), show: (v) => v.slits !== '1' },
    { title: 'المسافة بين الأهداب والشقين', x: 'id', y: 'dy', xLabel: '1000 ÷ المسافة بين الشقين (µm⁻¹)', yLabel: 'المسافة بين هدبين (mm)', theory: (x, v) => lam(v) * (v.L as number) * x * 1e6, show: (v) => v.slits !== '1' },
  ],
  missions: [
    task('ten', 'أهداب متباعدة', 'اجعل المسافة بين هدبين 10 mm أو أكثر.', 'تتباعد الأهداب إذا تقارب الشقان أو ابتعدت الشاشة أو طالت الموجة.', ({ r, v }) => v.slits !== '1' && Number(r.dy) >= 10),
    task('single', 'شق واحد وبقعة عريضة', 'بشق واحد اجعل نصف عرض الهدب المركزي أكثر من 60 mm.', 'كلما ضاق الشق اتسعت البقعة. هذا عكس ما نتوقعه من ظل عادي، وهو الدليل على أن الضوء موجة.', ({ r, v }) => v.slits === '1' && Number(r.central) > 60),
    task('grating', 'خطوط أدقّ', 'بدّل بين الشقين والمحزوز عند الضبط نفسه، وسجّل قراءة لكل منهما.', 'المواضع بقيت كما هي، لكن الأهداب صارت أضيق وأشد لمعاناً. لذلك تستخدم المحازيز في تحليل ضوء النجوم.', ({ rows }) => rows.some((a) => a.slits === '2' && rows.some((b) => b.slits === '6' && a.d === b.d && a.nm === b.nm))),
    task('law', 'قِس العلاقة', 'سجّل أربع قراءات بأطوال موجية مختلفة وبقية القيم ثابتة.', 'العلاقة خط مستقيم يمر بالأصل، وميله L/d.', ({ rows }) => new Set(rows.map((q) => q.nm)).size >= 4),
  ],
  learn: [
    say('ضوء + ضوء = ظلام', 'تصل الموجتان من الشقين إلى نقطة على الشاشة بعد أن تقطعا مسافتين مختلفتين. إذا كان الفرق طولاً موجياً كاملاً تقوّي إحداهما الأخرى فنرى هدباً مضيئاً، وإذا كان نصف طول موجي تلغيان بعضهما فنرى هدباً معتماً.'),
    say('المسافة بين الأهداب', 'λ الطول الموجي، وL بُعد الشاشة، وd المسافة بين الشقين. بهذه العلاقة قاس يونغ طول موجة الضوء سنة 1801.', 'Δy = λL / d'),
    say('الحيود يرسم الغلاف', 'لكل شق عرض، فينتشر ضوؤه في بقعة مركزية واسعة. أهداب التداخل تظهر داخل هذا الغلاف، وبعضها يختفي حيث يصل الغلاف إلى الصفر.', 'a sin θ = m λ'),
  ],
  quiz: [
    ask('استبدلت ليزراً أحمر بآخر أزرق. ماذا يحدث للأهداب؟', 'تتقارب', ['تتباعد', 'لا تتغيّر', 'تختفي'], 'الطول الموجي للأزرق أقصر، والمسافة بين الأهداب تتناسب معه.'),
    ask('فرق المسار بين موجتين يساوي 1.5λ عند نقطة. ماذا نرى فيها؟', 'هدباً معتماً', ['هدباً مضيئاً', 'الهدب المركزي', 'لا يمكن التحديد'], 'عدد فردي من أنصاف الطول الموجي يعني تداخلاً هدّاماً.'),
    ask('λ = 600 nm وd = 0.3 mm وL = 2 m. كم المسافة بين هدبين؟', '4 mm', ['2 mm', '0.4 mm', '9 mm'], 'Δy = 600×10⁻⁹ × 2 ÷ 0.3×10⁻³ = 4×10⁻³ m.'),
    ask('كيف تتغيّر البقعة المركزية إذا ضيّقت الشق الواحد؟', 'تتسع', ['تضيق', 'تبقى كما هي', 'تصير نقطة'], 'زاوية أول هدب معتم تتناسب عكسياً مع عرض الشق.'),
    ask('لماذا نستخدم ليزراً في هذه التجربة؟', 'لأن ضوءه بطول موجي واحد وموجاته متزامنة', ['لأنه أسرع من الضوء العادي', 'لأنه لا ينكسر', 'لأن طاقته أكبر دائماً'], 'الضوء المترابط أحادي اللون يعطي أهداباً ثابتة واضحة.'),
  ],
  note: 'المسافات الجانبية على الشاشة مكبّرة لتُقرأ. الشدة مرسومة بمقياس يُظهر الأهداب الخافتة كما تراها العين.',
});
