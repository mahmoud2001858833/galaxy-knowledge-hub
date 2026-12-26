import { useMemo } from 'react';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Cable, Meter, Panel, Swarm, Tag } from '../kit/props';
import { glass, glow, metal, plastic } from '../kit/materials';
import { ask, cam, dice, N, rd, rng, say, task } from '../kit/short';
import { drift, dropMass, G, QE } from '../models/matter';

const GAP = 6; // mm between the plates
interface S { r: number; n: number; y: number; no: number; roll: () => number; rest: number }
const fresh = (s: S) => { s.r = 0.55 + s.roll() * 0.5; s.n = 1 + Math.floor(s.roll() * 6); s.y = 4.6; s.no++; s.rest = 0; };
const vel = (s: S, v: Record<string, unknown>) => (v.on ? drift(s.r, s.n, v.V as number, GAP) : drift(s.r, s.n, 0, GAP));
const hold = (s: S) => (dropMass(s.r) * G * GAP) / 1000 / (s.n * QE); // volts that balance it
const measured = (v: Record<string, unknown>, s: S) => (dropMass(s.r) * G * GAP) / 1000 / (v.V as number) / 1e-19;

function Scene({ sim }: { sim: Sim<S> }) {
  const cloud = useMemo(() => { const r = dice(8); return Array.from({ length: 60 }, () => [(r() - 0.5) * 1.9, r(), (r() - 0.5) * 1.4, 0.4 + r()]); }, []);
  const eye = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    const b = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.5); b.addColorStop(0, '#27331f'); b.addColorStop(1, '#070a06'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(210,230,170,.35)'; g.fillStyle = 'rgba(220,240,180,.75)'; g.lineWidth = 1.5; g.font = `600 ${H * 0.045}px monospace`;
    for (let i = 0; i <= 12; i++) { const y = H * (0.06 + (i / 12) * 0.88); g.beginPath(); g.moveTo(W * (i % 2 ? 0.42 : 0.3), y); g.lineTo(W * (i % 2 ? 0.58 : 0.7), y); g.stroke(); if (i % 2 === 0) g.fillText(String(6 - i / 2), W * 0.73, y + 5); }
    const y = H * (0.94 - (sim.s.y / GAP) * 0.88), gl = g.createRadialGradient(W / 2, y, 1, W / 2, y, 20); gl.addColorStop(0, '#ffffff'); gl.addColorStop(0.25, '#fff3b0'); gl.addColorStop(1, 'rgba(255,230,120,0)'); g.fillStyle = gl; g.beginPath(); g.arc(W / 2, y, 20, 0, 7); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(W * 0.985, H / 2); g.arc(W / 2, H / 2, W * 0.485, 0, 7, true); g.fill();
  }, [sim]);
  const brass = metal('#c9a75a', 0.3);
  return (
    <group>
      <Bench w={11} d={5.4} />
      <group position={[-1.6, 0, 0]}>
        {[0.95, 2.35].map((y, i) => <mesh key={y} position={[0, y, 0]} castShadow receiveShadow material={brass}><cylinderGeometry args={[1.25, 1.25, 0.12, 64]} /></mesh>)}
        <mesh position={[0, 1.65, 0]} material={glass('#eaf4f3', 0.1)} renderOrder={5}><cylinderGeometry args={[1.18, 1.18, 1.28, 56, 1, true]} /></mesh>
        <mesh position={[0, 0.45, 0]} castShadow material={plastic('#26333a', 0.5)}><cylinderGeometry args={[0.7, 0.95, 0.88, 48]} /></mesh>
        <mesh position={[0.5, 2.85, 0]} rotation={[0, 0, -0.7]} castShadow material={glass('#dfeef2', 0.3)}><sphereGeometry args={[0.3, 28, 20]} /></mesh>
        <mesh position={[0.18, 2.62, 0]} rotation={[0, 0, -0.9]} material={brass}><cylinderGeometry args={[0.04, 0.05, 0.5, 14]} /></mesh>
        <Swarm count={60} r={0.018} detail={8} material={glow('#ffeeb0', 0.8)} place={(i, o) => { const c = cloud[i], f = ((c[1] - sim.wall * 0.018 * c[3]) % 1 + 1) % 1; o.position.set(c[0] * 0.55, 1.04 + f * 1.22, c[2] * 0.6); }} />
        <Swarm count={1} r={0.055} material={glow('#fff0a0', 3)} place={(_, o) => { o.position.set(0, 1.04 + (sim.s.y / GAP) * 1.22, 0); }} />
        <Tag at={[-1.0, 2.6, 0]} tone="red">+</Tag><Tag at={[-1.0, 0.72, 0]} tone="blue">−</Tag>
      </group>
      <group position={[-0.1, 1.65, 0.1]} rotation={[0, 0, 0]}><mesh rotation={[0, 0, Math.PI / 2]} position={[0.65, 0, 0]} castShadow material={metal('#8f999d', 0.35)}><cylinderGeometry args={[0.13, 0.2, 1.1, 28]} /></mesh><mesh position={[0.65, -0.85, 0]} castShadow material={metal('#c7ccd0', 0.25)}><cylinderGeometry args={[0.05, 0.05, 1.5, 16]} /></mesh></group>
      <Panel position={[2.9, 1.75, -0.2]} rotation={[0, -0.3, 0]} w={2.6} h={2.6} px={440} draw={eye} /><Tag at={[2.9, 3.35, -0.2]}>ما يراه المجهر (mm)</Tag>
      <Meter position={[0.9, 0, 1.75]} lines={() => [sim.v.on ? N(sim.v, 'V').toFixed(0) : '0', 'V  الجهد بين اللوحين']} />
      <Cable color="#c43a33" points={[[-0.4, 2.35, 0.3], [0.3, 2.2, 0.9], [1.7, 0.4, 1.6], [1.6, 0.05, 2.4], [1.2, 0.2, 2.1]]} /><Cable color="#1d2427" points={[[-0.5, 0.95, 0.5], [-0.1, 0.3, 1.2], [0.2, 0.05, 2.2], [0.6, 0.2, 2.1]]} />
    </group>
  );
}
export default defineLab<S>({
  id: 'millikan-oil-drop', subject: 'physics', stage: 'dark', reach: 4.6, wide: true, timed: true, speeds: [0.5, 1, 3, 8],
  title: 'قطرة الزيت لميليكان', aim: 'علّق قطرة زيت في الهواء بالكهرباء، واحسب منها شحنة إلكترون واحد.',
  params: [
    { kind: 'switch', id: 'on', label: 'تشغيل الجهد', initial: true, hint: 'أطفئه لترى سرعة السقوط الحرّة للقطرة.' }, rng('V', 'الجهد بين اللوحين', 20, 1200, 1, 300, 'V'),
  ],
  readings: [rd('speed', 'سرعة القطرة إلى الأسفل', 'mm/s', 4), rd('rad', 'نصف قطر القطرة', 'µm', 3), rd('mass', 'كتلتها', '10⁻¹⁵ kg'), rd('q', 'الشحنة عند هذا الجهد', '10⁻¹⁹ C'), rd('state', 'الحالة')],
  init: () => { const s: S = { r: 1, n: 3, y: 4, no: 0, roll: dice(21), rest: 0 }; fresh(s); return s; },
  step: (s, v, dt) => { const u = vel(s, v); s.y = Math.max(0.05, Math.min(GAP - 0.05, s.y - u * dt)); s.rest = Math.abs(u) < 0.0016 ? s.rest + dt : 0; },
  read: (s, v) => { const u = vel(s, v), ok = !!v.on && Math.abs(u) < 0.0016; return { no: s.no, speed: u, rad: s.r, mass: dropMass(s.r) * 1e15, q: ok ? measured(v, s) : 'وازن القطرة', state: ok ? 'متزنة' : u > 0 ? 'تهبط' : 'تصعد', e: ok ? measured(v, s) / 1.602 : 0 }; },
  action: { label: () => 'قطرة جديدة', run: fresh },
  Scene,
  views: [cam('الجهاز كامل', [0.6, 3.7, 9.2], [0.4, 1.5, 0]), cam('بين اللوحين', [-1.4, 1.9, 3.4], [-1.6, 1.6, 0]), cam('المجهر', [2.0, 2.0, 4.4], [2.9, 1.7, 0])],
  record: ['no', 'V', 'rad', 'q', 'e'],
  graphs: [{ title: 'شحنات القطرات', x: 'no', y: 'q', xLabel: 'رقم القطرة', yLabel: 'الشحنة (10⁻¹⁹ C)', yRange: [0, 11] }],
  missions: [
    task('hold', 'علّق القطرة', 'غيّر الجهد حتى تتزن القطرة وتقف في مكانها ثانيتين.', 'القوة الكهربائية إلى الأعلى ساوت الوزن تماماً، ومنها تُحسب الشحنة.', ({ s }) => s.rest > 2),
    task('fall', 'السقوط الحر', 'أطفئ الجهد وراقب: تهبط القطرة بسرعة ثابتة لا متزايدة.', 'مقاومة الهواء ساوت الوزن. من هذه السرعة حسب ميليكان نصف قطر القطرة.', ({ v, running }) => running && !v.on),
    task('pattern', 'اكتشف النمط', 'وازن أربع قطرات مختلفة وسجّل شحنة كل منها.', 'كل الشحنات مضاعفات صحيحة لرقم واحد هو 1.6 × 10⁻¹⁹ C. لا يوجد نصف إلكترون.', ({ rows }) => new Set(rows.filter((q) => typeof q.q === 'number').map((q) => q.no)).size >= 4),
  ],
  learn: [
    say('الاتزان', 'E = V/d شدة المجال بين اللوحين. حين تقف القطرة تتساوى القوتان.', 'q V / d = m g'),
    say('كيف نعرف كتلة قطرة لا تُرى؟', 'من سرعة سقوطها الثابتة وقانون ستوكس لمقاومة الهواء نحسب نصف قطرها، ومنه كتلتها لأن كثافة الزيت معروفة.', 'm g = 6 π η r v'),
    say('الشحنة مكمّاة', 'وجد ميليكان أن شحنة كل قطرة 1 أو 2 أو 3 … أضعاف قيمة صغرى واحدة هي شحنة الإلكترون. نال عن ذلك جائزة نوبل سنة 1923.', 'q = n e ،  e = 1.602 × 10⁻¹⁹ C'),
  ],
  quiz: [
    ask('أي قيمة لا يمكن أن تكون شحنة قطرة؟', '2.4 × 10⁻¹⁹ C', ['1.6 × 10⁻¹⁹ C', '3.2 × 10⁻¹⁹ C', '4.8 × 10⁻¹⁹ C'], '2.4 ÷ 1.6 = 1.5 وليس عدداً صحيحاً.'),
    ask('قطرة متزنة فقدت إلكتروناً والجهد ثابت. ماذا يحدث؟', 'تبدأ بالهبوط', ['ترتفع', 'تبقى مكانها', 'تتبخر'], 'نقصت القوة الكهربائية والوزن لم يتغيّر.'),
    ask('كم إلكتروناً زائداً على قطرة شحنتها 8.0 × 10⁻¹⁹ C؟', '5', ['8', '4', '2'], '8.0 ÷ 1.6 = 5.'),
    ask('لماذا تهبط القطرة بسرعة ثابتة بلا جهد؟', 'مقاومة الهواء ساوت وزنها', ['لا جاذبية بين اللوحين', 'لأنها مشحونة', 'لأن كتلتها صفر'], 'هذه هي السرعة الحدّية.'),
    ask('لماذا استُخدم الزيت لا الماء؟', 'لأنه يتبخر ببطء فتبقى كتلته ثابتة', ['لأنه موصل', 'لأن لونه أصفر', 'لأنه أثقل من الماء'], 'أول محاولات ميليكان كانت بالماء وكانت القطرات تختفي.'),
  ],
});
