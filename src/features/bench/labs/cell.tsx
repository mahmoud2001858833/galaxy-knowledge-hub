import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, membrane, plastic, tissue } from '../kit/materials';
import { carrier, fick, osmose, pump, respire, tonic } from '../models/life';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

interface S { V: number; n: number; atp: number; t: number; burst: boolean; wilt: boolean; hist: number[]; seen: Set<string> }
const plant = (v: Values) => T(v, 'kind') === 'plant';
const cIn = (s: S) => s.n / Math.max(0.05, s.V);
const RAD = (V: number) => 1.45 * Math.cbrt(V);
const MITO: [number, number, number][] = [[0.75, 0.5, 0.35], [-0.8, 0.3, -0.4], [0.2, -0.78, 0.4], [-0.35, -0.5, 0.6], [0.55, 0.1, -0.75], [-0.15, 0.85, -0.2]];

function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, pl = plant(v), wrap = useRef<THREE.Group>(null), skin = useRef<THREE.Mesh>(null);
  const cap = useGeo(() => new THREE.CapsuleGeometry(0.11, 0.22, 8, 16), []), dot = useGeo(() => new THREE.SphereGeometry(0.045, 8, 6), []);
  const seeds = useMemo(() => Array.from({ length: 150 }, (_, i) => { const u = 1 - (2 * (i + 0.5)) / 150, a = i * 2.399, w = Math.sqrt(Math.max(0, 1 - u * u)); return [Math.cos(a) * w, u, Math.sin(a) * w, 0.35 + ((i * 13) % 17) / 22, (i % 7) / 7] as const; }), []);
  useFrame(() => {
    const R = RAD(sim.s.V), beat = 1 + Math.sin(sim.wall * 1.1) * 0.006;
    if (wrap.current) wrap.current.scale.set(R * beat, R / beat, R);
    if (skin.current) (skin.current.material as THREE.MeshPhysicalMaterial).opacity = sim.s.burst ? 0.12 : 0.34;
  });
  const chart = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const h = sim.s.hist, n = Math.max(2, h.length);
    g.strokeStyle = '#c9c0ab'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, H * (1 - 1 / 2.2)); g.lineTo(W, H * (1 - 1 / 2.2)); g.stroke();
    g.strokeStyle = '#2f6f9a'; g.lineWidth = 3; g.beginPath(); h.forEach((q, i) => { const x = (i / (n - 1)) * W, y = H * (1 - Math.min(2.2, q) / 2.2); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    g.fillStyle = '#16252c'; g.font = `700 ${H * 0.13}px sans-serif`; g.direction = 'rtl'; g.textAlign = 'right';
    g.fillText('حجم الخلية مع الزمن — الخط: الحجم الطبيعي', W * 0.97, H * 0.16);
  }, [sim]);
  return (
    <group>
      {pl && <mesh><boxGeometry args={[3.6, 3.6, 3.6]} /><meshPhysicalMaterial color="#cdbf96" transparent opacity={0.17} roughness={0.5} side={THREE.DoubleSide} /></mesh>}
      {pl && <lineSegments><edgesGeometry args={[new THREE.BoxGeometry(3.6, 3.6, 3.6)]} /><lineBasicMaterial color="#b6a67e" /></lineSegments>}
      {pl && <Tag at={[0, 2.1, 0]}>الجدار الخلوي</Tag>}
      <group ref={wrap}>
        <mesh ref={skin} castShadow><sphereGeometry args={[1, 56, 36]} /><meshPhysicalMaterial color={pl ? '#8fd9a8' : '#f0b9b2'} transparent opacity={0.34} roughness={0.3} transmission={0.5} thickness={0.6} ior={1.35} /></mesh>
        <mesh material={membrane('#2f6f9a', 0.35)}><sphereGeometry args={[1.012, 56, 36]} /></mesh>
        <mesh position={[0, 0, 0]} material={tissue('#7a5fd0', 0.4)}><sphereGeometry args={[0.42, 32, 24]} /></mesh>
        <Tag at={[0, 0.52, 0]}>النواة</Tag>
        {MITO.map((p, i) => <mesh key={i} geometry={cap} position={p} rotation={[i * 1.1, i * 0.7, i * 0.4]} material={glow('#e0a526', Math.min(2.4, 0.25 + sim.s.atp * 0.06))} />)}
        {pl && [[-0.7, -0.3, 0.5], [0.6, -0.55, -0.3], [0.1, 0.7, 0.55]].map((p, i) => <mesh key={i} position={p as [number, number, number]} scale={[1, 0.6, 1]} material={tissue('#2f8f4a', 0.35)}><sphereGeometry args={[0.26, 20, 14]} /></mesh>)}
        {pl && <mesh position={[-0.1, -0.1, -0.1]} material={tissue('#bfe3ea', 0.2)}><sphereGeometry args={[0.55, 24, 18]} /></mesh>}
        <Swarm count={60} r={0.045} detail={6} material={plastic('#ffffff', 0.3)} place={(i, o) => { const s = seeds[i]; const w = (sim.wall * 0.5 + s[4]) % 1; o.position.set(s[0] * s[3] * (0.3 + w * 0.6), s[1] * s[3] * (0.3 + w * 0.6), s[2] * s[3] * (0.3 + w * 0.6)); }} />
        {[0, 1, 2, 3].map((i) => { const a = (i / 4) * 6.283, p: [number, number, number] = [Math.cos(a) * 0.99, Math.sin(a * 1.7) * 0.3, Math.sin(a) * 0.99]; return <mesh key={i} position={p} material={plastic(v.pumpOn === false ? '#9aa6ad' : '#c8322b', 0.4)}><cylinderGeometry args={[0.11, 0.11, 0.22, 10]} /></mesh>; })}
      </group>
      <Swarm count={120} r={0.05} detail={6} geometry={dot} material={plastic('#5fb0d8', 0.3)} place={(i, o) => { const s = seeds[i % 150], out = N(v, 'out') / 600, R = RAD(sim.s.V), far = R + 0.25 + ((i * 11) % 19) / 10 * (1 - out * 0.5); const sp = (sim.wall * 0.18 + s[4]) % 1; o.position.set(s[0] * far, s[1] * far * 0.9 + (sp - 0.5) * 0.3, s[2] * far); o.scale.setScalar(i / 120 < Math.max(0.08, out) ? 1 : 0); }} />
      <Tag at={[0, -1.95, 0]} tone="gold">{sim.s.burst ? 'انفجرت الخلية (تحلّل)' : sim.s.wilt ? 'انكمشت: بلزمة' : tonic(300, N(v, 'out'))}</Tag>
      <Tag at={[2.5, 1.9, 0]}>{`ATP ${sim.s.atp.toFixed(0)}`}</Tag>
      <Panel position={[0, -2.88, 0]} w={6.2} h={1.3} px={880} every={0.2} draw={chart} />
    </group>
  );
}
export default defineLab<S>({
  id: 'living-cell', subject: 'biology', stage: 'dark', reach: 7, wide: true, timed: true, autoplay: true, speeds: [0.5, 1, 4],
  title: 'الخلية الحية', aim: 'اغمر الخلية في محاليل مختلفة وراقب الماء يدخل ويخرج، وشغّل التنفّس الخلوي واقرأ الطاقة الناتجة.',
  params: [pick('kind', 'نوع الخلية', [['animal', 'حيوانية'], ['plant', 'نباتية (لها جدار)']], 'animal', { restarts: true }), rng('out', 'تركيز المحلول خارج الخلية', 0, 600, 10, 300, 'mmol/L'), rng('o2', 'الأكسجين المتاح', 0, 100, 5, 100, '%'), rng('glu', 'الغلوكوز المتاح', 0, 100, 5, 60, '%'), flip('pumpOn', 'مضخات الغشاء تعمل', true)],
  readings: [rd('V', 'حجم الخلية', 'نسبة', 2), rd('cin', 'التركيز داخل الخلية', 'mmol/L', 0), rd('state', 'حالة المحلول'), rd('atp', 'إنتاج ATP', '/ث', 1), rd('mode', 'نوع التنفّس'), rd('co2', 'ثاني أكسيد الكربون', '/ث', 1)],
  init: () => ({ V: 1, n: 300, atp: 0, t: 0, burst: false, wilt: false, hist: [1], seen: new Set() }),
  step: (s, v, dt) => {
    s.t += dt; const out = N(v, 'out'), pl = plant(v);
    const r = respire(N(v, 'glu') / 100, N(v, 'o2') / 100 * 6, 100); s.atp = s.atp + (r.atp - s.atp) * Math.min(1, dt * 2);
    if (!s.burst) { const want = osmose(s.V, s.n, out, dt * 1.6); s.V = pl ? Math.min(1.35, want) : want; }
    if (v.pumpOn !== false && s.atp > 1) s.n += (fick(out, cIn(s), 1, 0.004) + carrier(Math.max(0, out - cIn(s)) / 40, 0.9) * Math.sign(out - cIn(s)) * (pump(s.atp, 1) / 9)) * dt * 12;
    else s.n += fick(out, cIn(s), 1, 0.012) * dt * 12;
    if (!pl && s.V > 1.9) s.burst = true; s.wilt = s.V < 0.62;
    if (s.t > s.hist.length * 0.25) s.hist = [...s.hist, s.V].slice(-120);
    s.seen.add(`${v.kind}:${out < 60 ? 'low' : out > 480 ? 'high' : 'mid'}`);
  },
  read: (s, v) => { const r = respire(N(v, 'glu') / 100, (N(v, 'o2') / 100) * 6, 100); return { V: s.V, cin: cIn(s), state: s.burst ? 'انفجرت' : tonic(300, N(v, 'out')), atp: s.atp, mode: N(v, 'glu') < 2 ? 'لا وقود' : r.mode, co2: r.co2 * 10, out: N(v, 'out'), kind: plant(v) ? 'نباتية' : 'حيوانية' }; },
  action: { label: () => 'اغمرها في ماء مقطّر', run: (_s, _v, set) => set('out', 0), show: () => true },
  Scene,
  views: [cam('الخلية', [0, 0.5, 9.2], [0, -0.3, 0]), cam('الغشاء عن قرب', [2.2, 0.4, 3.6], [0.8, 0.2, 0]), cam('المنحنى', [0, -2.7, 3.8], [0, -2.88, 0])],
  record: ['kind', 'out', 'V', 'cin', 'atp', 'mode'],
  graphs: [{ title: 'الحجم مع تركيز المحلول', x: 'out', y: 'V', xLabel: 'التركيز خارجها (mmol/L)', yLabel: 'الحجم (نسبة)' }],
  missions: [
    task('burst', 'ماء مقطّر', 'ضع خلية حيوانية في ماء مقطّر وانتظر.', 'الماء يدخل حتى ينفجر الغشاء. ولهذا تُحفظ المحاليل الطبية بتركيز الدم نفسه، لا بماء نقي.', ({ s, v }) => !plant(v) && s.burst),
    task('wall', 'الجدار ينقذ النبات', 'كرّر التجربة بخلية نباتية في ماء مقطّر.', 'الجدار السليلوزي يقاوم الضغط فتصير الخلية ممتلئة لا منفجرة، وهذا ما يجعل الساق منتصبة.', ({ s, v }) => plant(v) && N(v, 'out') < 60 && s.V > 1.3 && !s.burst),
    task('plasmo', 'البلزمة', 'ارفع التركيز خارج الخلية فوق 500 حتى تنكمش.', 'خرج الماء فانكمشت. هذا ما يحدث للنبات حين تُملّح تربته، ولهذا يذبل رغم وجود ماء.', ({ s }) => s.wilt),
    task('iso', 'التعادل', 'اضبط التركيز حتى تتوقف حركة الماء ويثبت الحجم قرب 1.', 'عند تساوي التركيزين يتساوى دخول الماء وخروجه. هذا تركيز المحلول الملحي الطبي.', ({ s }) => Math.abs(s.V - 1) < 0.05 && Math.abs(cIn(s) - 300) < 40),
    task('ferment', 'بلا أكسجين', 'أنزل الأكسجين إلى الصفر مع بقاء الغلوكوز.', 'بلا أكسجين تنتج الخلية جزيئي ATP بدل ثلاثين، ويتراكم حمض اللاكتيك. هذا سبب ألم العضلات بعد الجهد.', ({ r, v }) => N(v, 'o2') < 3 && N(v, 'glu') > 10 && String(r.mode).includes('تخمّر')),
  ],
  learn: [
    say('الغشاء', 'طبقتان دهنيتان تسمحان للماء والغازات الصغيرة بالمرور، وتمنعان الأيونات إلا عبر بروتينات.'),
    say('الخاصية الأسموزية', 'الماء ينتقل من المحلول الأقل تركيزاً إلى الأعلى عبر غشاء شبه منفذ.', 'Π = c·R·T'),
    say('النقل النشط', 'المضخات تدفع الأيونات عكس فرق التركيز، وتدفع ثمن ذلك من ATP.'),
    say('التنفّس الخلوي', 'غلوكوز + أكسجين ← طاقة + ماء + ثاني أكسيد الكربون، نحو ثلاثين ATP. وبلا أكسجين اثنان فقط.', 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O'),
    say('لماذا الخلايا صغيرة؟', 'المساحة تزيد كمربع نصف القطر والحجم كمكعبه، فالخلية الكبيرة لا يكفيها سطحها للتغذية.'),
  ],
  quiz: [
    ask('خلية دم حمراء في ماء مقطّر…', 'تنتفخ ثم تنفجر', ['تنكمش', 'لا تتغيّر', 'تنقسم'], 'الماء يدخل نحو التركيز الأعلى.'),
    ask('ما الذي يمنع الخلية النباتية من الانفجار؟', 'الجدار الخلوي', ['الغشاء', 'النواة', 'الفجوة'], 'يقاوم الضغط.'),
    ask('كم ATP تقريباً من جزيء غلوكوز بوجود الأكسجين؟', 'نحو 30', ['2', '100', '6'], 'والتخمّر يعطي 2.'),
    ask('النقل النشط يحتاج…', 'طاقة من ATP', ['فرق تركيز فقط', 'حرارة', 'ضوء'], 'لأنه عكس الانحدار.'),
    ask('أين يحدث معظم إنتاج ATP؟', 'الميتوكندريا', ['النواة', 'الرايبوسوم', 'الغشاء'], 'بيت الطاقة.'),
  ],
  note: 'النموذج مبسّط: الحجم والتركيز بوحدات نسبية، والاتجاهات مطابقة للسلوك الحقيقي.',
});
