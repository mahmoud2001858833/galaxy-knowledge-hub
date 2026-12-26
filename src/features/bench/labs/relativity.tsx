import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Panel, Tag, lathe, useGeo } from '../kit/props';
import { glass, glow, metal, plastic } from '../kit/materials';
import { ask, B, cam, flip, line, N, rd, rng, say, task } from '../kit/short';
import { gamma } from '../models/modern';

const H = 1.7, C = 2.2; // clock height and speed of light in scene units
interface S { t: number }
const beta = (v: Values) => N(v, 'beta') / 100;
/** Height of the light pulse in a clock that has run for `t` of its own time. */
const bounce = (t: number) => { const p = ((t * C) / H) % 2; return p < 1 ? p * H : (2 - p) * H; };
const SPAN = 9.6;

function Clock({ sim, moving }: { sim: Sim<S>; moving?: boolean }) {
  const pulse = useRef<THREE.Mesh>(null);
  useFrame(() => { if (pulse.current) pulse.current.position.y = 0.1 + bounce(moving ? sim.s.t / gamma(beta(sim.v)) : sim.s.t); });
  const tone = moving ? '#e8a33a' : '#4aa3e0';
  return (
    <group>
      {[0, H + 0.2].map((y) => <mesh key={y} position={[0, y, 0]} castShadow material={metal('#d5dde1', 0.12)}><cylinderGeometry args={[0.42, 0.42, 0.08, 40]} /></mesh>)}
      <mesh position={[0, H / 2 + 0.1, 0]} material={glass('#dff1ff', 0.1)} renderOrder={5}><cylinderGeometry args={[0.36, 0.36, H + 0.1, 40, 1, true]} /></mesh>
      <mesh ref={pulse} material={glow(tone, 3)}><sphereGeometry args={[0.09, 20, 14]} /></mesh>
    </group>
  );
}
function Scene({ sim }: { sim: Sim<S> }) {
  const ship = useRef<THREE.Group>(null), flame = useRef<THREE.Mesh>(null), x = () => ((sim.s.t * beta(sim.v) * C) % SPAN) - SPAN / 2;
  const hull = useGeo(() => lathe([[0, 2.35], [0.12, 2.25], [0.42, 1.8], [0.62, 1.2], [0.7, 0.4], [0.7, -0.9], [0.6, -1.5], [0.46, -1.75], [0.5, -1.95], [0, -1.95]], 48), []);
  useFrame(() => { if (ship.current) { ship.current.position.x = x(); ship.current.scale.x = 1 / gamma(beta(sim.v)); } if (flame.current) flame.current.scale.set(1, (0.4 + beta(sim.v)) * (0.9 + 0.1 * Math.sin(sim.wall * 40)), 1); });
  const dials = useMemo(() => (g: CanvasRenderingContext2D, W: number, Hh: number) => {
    g.fillStyle = '#0a1218'; g.fillRect(0, 0, W, Hh); const face = (cx: number, t: number, col: string) => {
      const r = Hh * 0.34, cy = Hh * 0.44; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84); g.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94); g.stroke(); }
      const a = -Math.PI / 2 + (t / 12) * Math.PI * 2; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76); g.stroke(); g.fillStyle = col; g.font = `700 ${Hh * 0.12}px monospace`; g.textAlign = 'center'; g.fillText(`${t.toFixed(1)} s`, cx, Hh * 0.95); };
    face(W * 0.27, sim.s.t, '#4aa3e0'); face(W * 0.73, sim.s.t / gamma(beta(sim.v)), '#e8a33a');
  }, [sim]);
  return (
    <group>
      <group position={[0, -2.2, 0.8]}><Clock sim={sim} /><mesh position={[0, -0.22, 0]} receiveShadow material={plastic('#24323a', 0.5)}><cylinderGeometry args={[4.8, 5.0, 0.3, 72]} /></mesh><Tag at={[1.35, 0.9, 0]} tone="blue">ساعة على المحطة</Tag>
        {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[i - 4, -0.05, 1.6]} material={glow('#4aa3e0', 0.7)}><boxGeometry args={[0.05, 0.03, 0.5]} /></mesh>)}</group>
      <group ref={ship} position={[0, 0.9, 0]}>
        <mesh geometry={hull} rotation={[0, 0, -Math.PI / 2]} material={glass('#e8f2f6', 0.2)} renderOrder={6} position={[0, 0.95, 0]} scale={1.75} />
        <mesh position={[-3.1, 0.95, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow material={metal('#aeb9bf', 0.3)}><cylinderGeometry args={[0.75, 1.05, 0.7, 40]} /></mesh>
        <mesh ref={flame} position={[-3.9, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} material={glow('#6fc4ff', 2.2)}><coneGeometry args={[0.6, 1.6, 28]} /></mesh>
        <Clock sim={sim} moving />
        {[-1, 1].map((s) => <mesh key={s} position={[-2.0, 0.95 + s * 1.35, 0]} rotation={[0, 0, s * 0.35]} castShadow material={plastic('#c8742f', 0.4)}><boxGeometry args={[1.3, 0.9, 0.09]} /></mesh>)}
      </group>
      {B(sim.v, 'path') && <LiveRibbon max={200} width={0.035} additive opacity={0.8} color="#e8a33a" fill={(a) => { const b = beta(sim.v), n = 160, T = 6, now = sim.s.t, w = Math.floor((now * b * C) / SPAN); const pts: number[][] = []; for (let i = 0; i < n; i++) { const t = now - T + (i / (n - 1)) * T; if (t < 0 || Math.floor((t * b * C) / SPAN) !== w) continue; pts.push([((t * b * C) % SPAN) - SPAN / 2, 1.0 + bounce(t / gamma(b)), 0]); } return line(a, pts); }} />}
      <Panel position={[0, 4.3, -2.2]} w={3.8} h={1.8} px={640} draw={dials} /><Tag at={[-0.9, 5.4, -2.2]} tone="blue">زمن المحطة</Tag><Tag at={[0.9, 5.4, -2.2]} tone="gold">زمن المركبة</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'special-relativity', subject: 'physics', stage: 'space', reach: 7, wide: true, timed: true, speeds: [0.1, 0.25, 0.5, 1],
  title: 'النسبية الخاصة', aim: 'قارن ساعة ضوئية على مركبة سريعة بساعة على المحطة، واكتشف لماذا يتباطأ الزمن.',
  params: [rng('beta', 'سرعة المركبة من سرعة الضوء', 0, 99, 0.5, 80, '%'), flip('path', 'أثر النبضة كما تراها المحطة', true)],
  readings: [rd('g', 'معامل لورنتز γ', '', 3), rd('t', 'زمن المحطة', 's', 1), rd('tau', 'زمن المركبة', 's', 1), rd('L', 'طول المركبة المرصود', 'm', 1), rd('E', 'طاقة الحركة لكل kg', '10¹⁶ J', 2)],
  init: () => ({ t: 0 }), step: (s, _, dt) => { s.t += dt; },
  read: (s, v) => { const g = gamma(beta(v)); return { g, t: s.t, tau: s.t / g, L: 100 / g, E: (g - 1) * 8.98755, lag: s.t - s.t / g }; },
  Scene,
  views: [cam('المشهد كامل', [0, 2.4, 12.4], [0, 0.9, 0]), cam('ساعة المحطة', [2.2, -0.4, 5.2], [0, -1.2, 0.8]), cam('الساعتان', [0.4, 5.0, 6.2], [0, 4.0, -2.2])],
  record: ['beta', 'g', 't', 'tau', 'L'],
  graphs: [
    { title: 'معامل لورنتز مع السرعة', x: 'beta', y: 'g', xLabel: 'السرعة (% من سرعة الضوء)', yLabel: 'γ', xRange: [0, 100], theory: (x) => (x > 99.2 ? null : gamma(x / 100)) },
    { title: 'انكماش الطول', x: 'beta', y: 'L', xLabel: 'السرعة (% من سرعة الضوء)', yLabel: 'الطول (m)', xRange: [0, 100], yRange: [0, 105], theory: (x) => 100 * Math.sqrt(Math.max(0, 1 - (x / 100) ** 2)) },
  ],
  missions: [
    task('half', 'نصف الزمن', 'اجعل ساعة المركبة تسير بنصف سرعة ساعة المحطة.', 'يحدث هذا عند 86.6% من سرعة الضوء حيث γ = 2.', ({ r }) => Math.abs(Number(r.g) - 2) < 0.03),
    task('daily', 'السرعات اليومية', 'أنزل السرعة إلى 10% أو أقل ولاحظ γ.', 'حتى عند 30 ألف كيلومتر في الثانية يكون الفرق نصف بالمئة فقط، ولذلك لا نلاحظ النسبية في حياتنا.', ({ v }) => N(v, 'beta') <= 10 && N(v, 'beta') > 0),
    task('twin', 'فرق عشر ثوانٍ', 'دع التجربة تعمل حتى تتأخر ساعة المركبة عشر ثوانٍ عن المحطة.', 'هذا هو أساس مفارقة التوأمين: العائد من السفر أصغر عمراً.', ({ r }) => Number(r.lag) >= 10),
  ],
  learn: [
    say('مبدآن', 'قوانين الفيزياء واحدة لكل المراقبين المتحركين بسرعة ثابتة، وسرعة الضوء واحدة عند الجميع مهما كانت سرعة مصدره.'),
    say('لماذا يتباطأ الزمن؟', 'في الساعة المتحركة تقطع النبضة مساراً مائلاً أطول كما تراها المحطة. وبما أن سرعة الضوء لا تتغيّر، تستغرق كل دقّة وقتاً أطول.', 'Δt = γ Δτ'),
    say('انكماش الطول', 'يقصر الجسم في اتجاه حركته فقط، ولا يلاحظ ركابه شيئاً.', 'L = L₀ / γ ،  γ = 1/√(1 − v²/c²)'),
    say('هل هذا حقيقي؟', 'نعم. تعيش جسيمات الميون السريعة أطول فتصل إلى سطح الأرض، وتصحّح أقمار GPS ساعاتها كل يوم.'),
  ],
  quiz: [
    ask('رائد فضاء يرى مصباح مركبته. بأي سرعة يقيس ضوءه؟', 'c دائماً', ['c + v', 'c − v', 'تعتمد على اتجاه المركبة'], 'سرعة الضوء لا تعتمد على حركة المصدر أو المراقب.'),
    ask('كم γ عند 0.6c؟', '1.25', ['1.6', '0.8', '2'], '1/√(1 − 0.36) = 1/0.8.'),
    ask('مركبة طولها 100 m تمر بسرعة 0.8c. كم طولها عند المحطة؟', '60 m', ['80 m', '100 m', '167 m'], 'γ = 5/3، والطول 100 ÷ 5/3.'),
    ask('ماذا يلاحظ ركاب المركبة على ساعتهم؟', 'تسير سيراً طبيعياً', ['تتباطأ', 'تتسارع', 'تتوقف'], 'كل مراقب يرى ساعته الخاصة طبيعية.'),
    ask('لماذا لا يصل جسم له كتلة إلى سرعة الضوء؟', 'يحتاج إلى طاقة لا نهائية', ['لعدم وجود وقود مناسب', 'لأنه يذوب', 'لأن الفضاء محدود'], 'γ تتزايد بلا حد عند الاقتراب من c.'),
  ],
  note: 'الطول الأصلي للمركبة 100 m. سرعة الضوء هنا مبطّأة كثيراً لترى النبضة بعينك.',
});
