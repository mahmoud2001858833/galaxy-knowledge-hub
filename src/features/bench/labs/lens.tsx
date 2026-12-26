import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Panel, Tag, lathe, useGeo } from '../kit/props';
import { glass, glow, matte, metal, plastic } from '../kit/materials';
import { ask, B, cam, flip, line, N, pick, rd, rng, say, T, task } from '../kit/short';
import { imageAt } from '../models/optics';

/* one unit in the scene is 10 cm on the bench; the axis is at y = AX */
const AX = 1.35, H = 0.62;
const foc = (v: Record<string, unknown>) => (v.kind === 'converging' ? 1 : -1) * (v.f as number);
const di = (v: Record<string, unknown>) => imageAt(v.u as number, foc(v));

function LensBody({ sim }: { sim: Sim }) {
  const conv = T(sim.v, 'kind') === 'converging', f = N(sim.v, 'f');
  const g = useGeo(() => {
    const b = 0.05 + 1.5 / f, p: [number, number][] = [], r = 0.85; // fatter glass for a shorter focal length
    for (let i = 0; i <= 18; i++) { const x = (i / 18) * r, k = 1 - (x / r) ** 2; p.push([x, conv ? 0.03 + b * k * 0.6 : 0.05 + b * (1 - k) * 0.6]); }
    for (let i = 18; i >= 0; i--) { const x = (i / 18) * r, k = 1 - (x / r) ** 2; p.push([x, -(conv ? 0.03 + b * k * 0.6 : 0.05 + b * (1 - k) * 0.6)]); }
    return lathe(p, 64);
  }, [conv, f]);
  return (
    <group position={[0, AX, 0]}>
      <mesh geometry={g} rotation={[0, 0, Math.PI / 2]} material={glass('#cfe9f2', 0.22)} renderOrder={4} />
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow material={metal('#3a4549', 0.4)}><torusGeometry args={[0.88, 0.045, 14, 64]} /></mesh>
      <Post h={AX - 0.9} y={-0.9} />
    </group>
  );
}
const Post = ({ h, y }: { h: number; y: number }) => <group><mesh position={[0, y - h / 2 + 0.05, 0]} castShadow material={metal('#c7ccd0', 0.22)}><cylinderGeometry args={[0.045, 0.045, h, 18]} /></mesh><mesh position={[0, y - h + 0.14, 0]} castShadow material={plastic('#26333a', 0.5)}><boxGeometry args={[0.34, 0.16, 0.42]} /></mesh></group>;

function Candle({ sim }: { sim: Sim }) {
  const g = useRef<THREE.Group>(null), fl = useRef<THREE.Mesh>(null);
  const flame = useGeo(() => lathe([[0, 0], [0.05, 0.03], [0.075, 0.1], [0.055, 0.2], [0.02, 0.31], [0, 0.36]], 24), []);
  useFrame(() => { if (g.current) g.current.position.x = -N(sim.v, 'u') / 10; if (fl.current) { const t = sim.wall; fl.current.scale.set(1 + 0.06 * Math.sin(t * 13), 1 + 0.07 * Math.sin(t * 9.3), 1); fl.current.rotation.z = 0.05 * Math.sin(t * 5.1); } });
  return (
    <group ref={g}>
      <mesh position={[0, AX - 0.05, 0]} castShadow material={matte('#f3ead6', 0.6)}><cylinderGeometry args={[0.11, 0.115, 0.62, 28]} /></mesh>
      <mesh position={[0, AX + 0.28, 0]} material={matte('#2a211b', 0.9)}><cylinderGeometry args={[0.01, 0.01, 0.07, 6]} /></mesh>
      <mesh ref={fl} geometry={flame} position={[0, AX + 0.28, 0]} material={glow('#ffb03a', 2.6)} />
      <pointLight position={[0, AX + 0.45, 0]} intensity={1.6} distance={4} color="#ffb765" />
      <Post h={AX - 0.35} y={-0.36 + AX} />
    </group>
  );
}

/** What falls on the card: every point of the candle spread over the blur disc of an out-of-focus lens. */
function card(sim: Sim) {
  const src = document.createElement('canvas'); src.width = 200; src.height = 260;
  const s = src.getContext('2d')!;
  s.fillStyle = '#d9c9a4'; s.fillRect(78, 120, 44, 140);
  const gr = s.createRadialGradient(100, 80, 4, 100, 70, 60); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffb52e'); gr.addColorStop(1, 'rgba(255,120,20,0)');
  s.fillStyle = gr; s.beginPath(); s.ellipse(100, 72, 26, 58, 0, 0, 7); s.fill();
  return (g: CanvasRenderingContext2D, W: number, Hh: number) => {
    g.fillStyle = '#8f8a7e'; g.fillRect(0, 0, W, Hh);
    const d = di(sim.v), x = N(sim.v, 'screen'), px = W / 1.7; // pixels per unit
    if (d <= 0 || !Number.isFinite(d)) { g.fillStyle = 'rgba(255,226,170,.25)'; g.fillRect(0, 0, W, Hh); return; }
    const m = x / N(sim.v, 'u'), blur = 0.7 * Math.abs(1 - x / d) * px, k = 40, w = 1.4 * m * px * 0.77, h = 1.4 * m * px;
    g.save(); g.translate(W / 2, Hh / 2); g.rotate(Math.PI); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, 1.6 / k / Math.max(0.35, m * m * 0.6) + (blur < 2 ? 0.02 : 0));
    for (let i = 0; i < k; i++) { const r = blur * Math.sqrt((i + 0.5) / k), a = i * 2.39996; g.drawImage(src, -w / 2 + Math.cos(a) * r, -h * 0.5 + Math.sin(a) * r, w, h); }
    g.restore();
  };
}

const COL = ['#e2553d', '#2f8f5b', '#2b6fc2'];
function Scene({ sim }: { sim: Sim }) {
  const scr = useRef<THREE.Group>(null), draw = useMemo(() => card(sim), [sim]);
  useFrame(() => { if (scr.current) scr.current.position.x = N(sim.v, 'screen') / 10; });
  const f = foc(sim.v), F = Math.abs(f) / 10;
  /* the three rays drawn in every textbook: parallel, through the centre, through the focus */
  const ray = (i: number) => (a: Float32Array) => {
    if (!B(sim.v, 'rays')) return 0;
    const u = N(sim.v, 'u') / 10, ff = foc(sim.v) / 10, end = N(sim.v, 'screen') / 10;
    const y0 = H, slope0 = i === 0 ? 0 : i === 1 ? -y0 / u : -y0 / (u - ff), yl = y0 + slope0 * u;
    if (Math.abs(yl) > 0.84) return 0; // misses the lens
    const out = slope0 - yl / ff;
    return line(a, [[-u, AX + y0], [0, AX + yl], [end, AX + yl + out * end]]);
  };
  const back = (i: number) => (a: Float32Array) => {
    const d = di(sim.v) / 10; if (!B(sim.v, 'rays') || !(d < 0) || d < -9) return 0;
    const u = N(sim.v, 'u') / 10, ff = foc(sim.v) / 10, y0 = H, s0 = i === 0 ? 0 : i === 1 ? -y0 / u : -y0 / (u - ff), yl = y0 + s0 * u;
    return Math.abs(yl) > 0.84 ? 0 : line(a, [[0, AX + yl], [d, AX + yl - (s0 - yl / ff) * -d]]);
  };
  return (
    <group>
      <Bench w={17} d={4.6} />
      <mesh position={[0.4, 0.06, 0]} receiveShadow castShadow material={metal('#aab2b6', 0.35)}><boxGeometry args={[15, 0.1, 0.26]} /></mesh>
      <Candle sim={sim} /><LensBody sim={sim} />
      <group ref={scr}>
        <Panel position={[0, AX, 0]} rotation={[0, -Math.PI / 2, 0]} w={1.7} h={1.7} px={384} every={0.08} draw={draw} />
        <Post h={AX - 0.95} y={AX - 0.95} />
      </group>
      <mesh position={[0, AX, 0]} rotation={[0, 0, Math.PI / 2]} material={matte('#6a7478', 0.8)}><cylinderGeometry args={[0.006, 0.006, 15, 6]} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[s * F, AX, 0]}><mesh material={glow('#d29a2a', 0.6)}><sphereGeometry args={[0.055, 16, 12]} /></mesh><Tag at={[0, -0.24, 0]} tone="gold">{s < 0 ? 'F' : 'F′'}</Tag></group>)}
      {[0, 1, 2].map((i) => <LiveRibbon key={i} max={3} width={0.028} color={COL[i]} fill={ray(i)} />)}
      {[0, 1, 2].map((i) => <LiveRibbon key={`b${i}`} max={2} width={0.018} opacity={0.4} color={COL[i]} fill={back(i)} />)}
    </group>
  );
}
const inv = (v: Record<string, unknown>) => 1 / di(v);

export default defineLab({
  id: 'optics-lab', subject: 'physics', stage: 'bench', reach: 7, wide: true,
  title: 'العدسات وتكوّن الصور', aim: 'حرّك الشمعة والشاشة حتى تظهر صورة حادّة، واكتشف قانون العدسات من قياساتك.',
  params: [
    pick('kind', 'نوع العدسة', [['converging', 'محدّبة (مجمّعة)'], ['diverging', 'مقعّرة (مفرّقة)']], 'converging'),
    rng('u', 'بُعد الشمعة عن العدسة', 8, 65, 0.5, 40, 'cm'), rng('screen', 'بُعد الشاشة عن العدسة', 10, 70, 0.5, 45, 'cm'),
    rng('f', 'البعد البؤري', 8, 30, 1, 15, 'cm'), flip('rays', 'إظهار الأشعة الرئيسية', true),
  ],
  readings: [rd('u', 'بُعد الجسم', 'cm', 1), rd('image', 'بُعد الصورة', 'cm', 1), rd('m', 'التكبير', '×'), rd('sharp', 'وضوح الصورة', '%', 0), rd('type', 'نوع الصورة')],
  init: () => ({}),
  read: (_, v) => {
    const d = di(v), x = v.screen as number, real = d > 0 && Number.isFinite(d), blur = Math.abs(1 - x / d);
    return { u: v.u as number, image: Number.isFinite(d) ? d : '∞', m: Number.isFinite(d) ? -d / (v.u as number) : '∞', sharp: real ? Math.round(100 * Math.exp(-((blur / 0.05) ** 2))) : 0, type: !Number.isFinite(d) ? 'لا صورة' : real ? 'حقيقية مقلوبة' : 'وهمية معتدلة', iu: 100 / (v.u as number), iv: Number.isFinite(d) ? 100 * inv(v) : 0 };
  },
  Scene,
  views: [cam('الطاولة كاملة', [0.2, 4.6, 12.5], [0.3, 1.1, 0]), cam('الشاشة', [0.8, 2.3, 2.6], [4.2, 1.3, 0]), cam('العدسة', [-2.6, 2.4, 3.6], [0, 1.3, 0])],
  record: ['u', 'screen', 'image', 'm', 'sharp'],
  graphs: [
    { title: 'قانون العدسات', x: 'iu', y: 'iv', xLabel: '100 ÷ بُعد الجسم (cm⁻¹)', yLabel: '100 ÷ بُعد الصورة (cm⁻¹)', theory: (x, v) => 100 / foc(v) - x },
    { title: 'بُعد الصورة', x: 'u', y: 'image', xLabel: 'بُعد الجسم (cm)', yLabel: 'بُعد الصورة (cm)', yRange: [-60, 80], xRange: [0, 65], theory: (x, v) => imageAt(x, foc(v)) },
  ],
  missions: [
    task('focus', 'صورة حادّة', 'بالعدسة المحدّبة حرّك الشاشة وحدها حتى يصير وضوح الصورة أكثر من 95%.', 'الشاشة الآن عند بُعد الصورة تماماً، وهناك تلتقي الأشعة.', ({ r }) => Number(r.sharp) > 95),
    task('same', 'صورة بحجم الجسم', 'اجعل التكبير −1 مع صورة واضحة.', 'يحدث ذلك حين يكون الجسم والصورة كلاهما على بُعد 2f من العدسة.', ({ r }) => Math.abs(Number(r.m) + 1) < 0.04 && Number(r.sharp) > 80),
    task('virtual', 'عدسة مكبّرة', 'بالعدسة المحدّبة احصل على صورة وهمية أكبر من الجسم.', 'حين يقترب الجسم أكثر من البعد البؤري تتباعد الأشعة، فتراها العين كأنها آتية من صورة كبيرة خلف الجسم.', ({ r, v }) => v.kind === 'converging' && Number(r.m) > 1.2),
    task('law', 'اكتشف القانون', 'سجّل أربع قراءات ببعد بؤري ثابت، ثم أظهر أفضل خط في رسم قانون العدسات.', 'الميل −1، ونقطة التقاطع مع المحور تعطي 1/f.', ({ rows }) => rows.length >= 4 && new Set(rows.map((q) => q.u)).size >= 4),
  ],
  learn: [
    say('كيف تتكوّن الصورة؟', 'كل نقطة في الجسم ترسل ضوءاً في كل اتجاه. العدسة المحدّبة تجمع الأشعة الآتية من النقطة نفسها في نقطة واحدة. إذا وضعت الشاشة هناك ترى صورة حادّة، وإذا قدّمتها أو أخّرتها صارت كل نقطة بقعة فتبدو الصورة ضبابية.'),
    say('قانون العدسات', 'u بُعد الجسم، وv بُعد الصورة، وf البعد البؤري. البعد البؤري موجب للمحدّبة وسالب للمقعّرة. إذا خرج v سالباً فالصورة وهمية في جهة الجسم.', '1/f = 1/u + 1/v'),
    say('التكبير', 'الإشارة السالبة تعني صورة مقلوبة. لذلك تُركَّب الشريحة مقلوبة في جهاز العرض.', 'm = −v / u'),
    say('أشعة سهلة الرسم', 'الأحمر يسير موازياً للمحور ثم يمر بالبؤرة. والأخضر يمر بمركز العدسة فلا ينحرف. والأزرق يمر بالبؤرة أولاً ثم يخرج موازياً للمحور.'),
  ],
  quiz: [
    ask('جسم على بُعد 30 cm من عدسة محدّبة بُعدها البؤري 10 cm. أين تتكوّن الصورة؟', 'على بُعد 15 cm', ['على بُعد 10 cm', 'على بُعد 20 cm', 'على بُعد 40 cm'], '1/v = 1/10 − 1/30 = 2/30، إذن v = 15 cm.'),
    ask('أين يوضع الجسم لتعمل العدسة المحدّبة مكبّرة؟', 'بين العدسة وبؤرتها', ['عند ضعف البعد البؤري', 'أبعد من ضعف البعد البؤري', 'عند البؤرة تماماً'], 'أقرب من البؤرة تكون الصورة وهمية معتدلة مكبّرة.'),
    ask('ما صفات الصورة التي تكوّنها العدسة المقعّرة لجسم حقيقي؟', 'وهمية معتدلة مصغّرة دائماً', ['حقيقية مقلوبة', 'وهمية مكبّرة', 'تعتمد على بُعد الجسم'], 'العدسة المقعّرة تفرّق الأشعة، فلا تلتقي فعلاً في الجهة الأخرى.'),
    ask('غطّيت نصف العدسة بورقة. ماذا يحدث للصورة على الشاشة؟', 'تبقى كاملة وتصير أخفت', ['يختفي نصفها', 'تنقلب', 'تصغر إلى النصف'], 'كل جزء من العدسة يكوّن الصورة كاملة. تغطية النصف تقلّل كمية الضوء فقط.'),
    ask('عدسة قوتها +5 ديوبتر. كم بُعدها البؤري؟', '20 cm', ['5 cm', '50 cm', '2 cm'], 'القوة = 1/f بالمتر. إذن f = 1/5 = 0.2 m.'),
  ],
});
