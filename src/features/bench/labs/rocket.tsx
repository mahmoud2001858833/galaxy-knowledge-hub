import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, lathe, useGeo } from '../kit/props';
import { matte, metal, plastic } from '../kit/materials';
import { earth, halo } from '../kit/planets';
import { ask, cam, dice, N, rd, rng, say, task } from '../kit/short';
import { ascend, ideal, massOf, newShip, STAGES, type Ship } from '../models/cosmos';

interface S extends Ship { path: number[]; drop: number; best: number; done: '' | 'orbit' | 'fall' }
const speed = (s: Ship) => Math.hypot(s.vx, s.vy), NP = 170;
const tilt = (s: Ship) => (speed(s) < 0.05 ? 0 : Math.atan2(s.vx, Math.max(0.0001, s.vy)));

function Scene({ sim }: { sim: Sim<S> }) {
  const ship = useRef<THREE.Group>(null), first = useRef<THREE.Group>(null), fire = useRef<THREE.Mesh>(null), ground = useRef<THREE.Group>(null), globe = useRef<THREE.Mesh>(null), sky = useMemo(() => new THREE.MeshBasicMaterial({ color: '#86b7dc', transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }), []), puff = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f3f1ec', transparent: true, opacity: 0.34, depthWrite: false, roughness: 1 }), []);
  const seeds = useMemo(() => { const r = dice(5); return Array.from({ length: NP }, () => [r(), r() * 6.283, r()]); }, []), map = useMemo(() => earth(), []), hl = useMemo(() => halo(), []), light = useRef<THREE.PointLight>(null);
  const body = useGeo(() => lathe([[0, 0], [0.3, 0], [0.3, 2.75], [0, 2.75]], 40), []), nose = useGeo(() => lathe([[0, 1.05], [0.1, 0.98], [0.22, 0.75], [0.31, 0.4], [0.32, 0], [0, 0]], 40), []), bell = useGeo(() => lathe([[0.05, 0.22], [0.07, 0.12], [0.12, 0], [0.115, 0], [0.06, 0.12], [0.04, 0.22]], 24), []);
  useFrame((_, dt) => {
    const s = sim.s, burn = s.on && sim.running && (s.stage ? s.f2 : s.f1) > 0 && !s.done, th = N(sim.v, 'thrust') / 100, up = Math.min(1, s.h / 60);
    if (ship.current) { ship.current.rotation.z += (-tilt(s) - ship.current.rotation.z) * Math.min(1, dt * 3); ship.current.position.x = burn && s.h < 30 ? Math.sin(sim.wall * 60) * 0.006 : 0; }
    if (first.current) { first.current.visible = s.stage === 0 || s.drop < 5; first.current.position.y = s.stage ? -s.drop * 1.3 : 0; first.current.rotation.x = s.stage ? s.drop * 0.25 : 0; }
    if (fire.current) { fire.current.visible = burn; fire.current.position.y = s.stage ? 2.62 : -0.1; fire.current.scale.set(1 + up * 1.8, (0.8 + th * 0.7) * (0.92 + Math.random() * 0.16) * (s.stage ? 0.6 : 1), 1 + up * 1.8); }
    if (light.current) light.current.intensity = burn ? 60 * th : 0;
    if (ground.current) { ground.current.position.y = -Math.min(400, s.h * 42) - 0.62; ground.current.visible = s.h < 9; }
    sky.opacity = 1 - THREE.MathUtils.smoothstep(s.h, 6, 60); sky.color.set('#86b7dc').lerp(new THREE.Color('#1d3a66'), Math.min(1, s.h / 30));
    if (globe.current) { const k = Math.max(0.02, s.h / 6371); globe.current.visible = s.h > 14; globe.current.position.y = -40 - k * 260; globe.current.rotation.z = s.x / 6371 * 3; }
  });
  const plot = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => { const X = (q: number) => W * (0.1 + (0.86 * q) / 2200), Y = (q: number) => H * (0.86 - (0.76 * q) / 260); c.fillStyle = '#0a1218'; c.fillRect(0, 0, W, H); c.strokeStyle = '#26363f'; c.lineWidth = 1; c.beginPath(); for (const h of [100, 200]) { c.moveTo(X(0), Y(h)); c.lineTo(X(2200), Y(h)); } c.stroke(); c.fillStyle = '#8fd8ff'; c.font = `700 ${H * 0.07}px monospace`; c.fillText('100', 4, Y(100) + 5); c.fillText('200', 4, Y(200) + 5); c.fillText('km', 4, H * 0.1); c.strokeStyle = '#4aa3e0'; c.lineWidth = 5; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(2200), Y(0)); c.stroke(); c.strokeStyle = '#ffb347'; c.lineWidth = 4; c.beginPath(); const p = sim.s.path; for (let i = 0; i < p.length; i += 2) { if (i) c.lineTo(X(p[i]), Y(p[i + 1])); else c.moveTo(X(p[i]), Y(p[i + 1])); } c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(sim.s.x), Y(sim.s.h), 7, 0, 7); c.fill(); }, [sim]);
  const white = matte('#f4f3ee', 0.35), dark = plastic('#20282c', 0.45);
  return (
    <group position={[0, -1.6, 0]}>
      <mesh material={sky} renderOrder={-5}><sphereGeometry args={[95, 32, 20]} /></mesh>
      <mesh ref={globe} rotation={[0.5, 0, 0]}><sphereGeometry args={[40, 96, 64]} /><meshStandardMaterial map={map} roughness={0.8} /></mesh>
      <group ref={ground}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={matte('#b59a6b', 1)}><circleGeometry args={[80, 64]} /></mesh>
        <mesh position={[0, 0.12, 0]} receiveShadow castShadow material={matte('#9aa0a0', 0.9)}><cylinderGeometry args={[2.2, 2.5, 0.24, 8]} /></mesh>
        <group position={[-1.35, 0.2, -0.2]}>{[-0.22, 0.22].flatMap((x) => [-0.22, 0.22].map((z) => <mesh key={`${x}${z}`} position={[x, 2.7, z]} castShadow material={metal('#a8432f', 0.55)}><boxGeometry args={[0.06, 5.4, 0.06]} /></mesh>))}{Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[0, 0.3 + i * 0.45, 0]} rotation={[0, 0, i % 2 ? 0.7 : -0.7]} material={metal('#a8432f', 0.55)}><boxGeometry args={[0.6, 0.035, 0.48]} /></mesh>)}<mesh position={[0.55, 4.2, 0.1]} castShadow material={metal('#8f999d', 0.4)}><boxGeometry args={[0.8, 0.1, 0.16]} /></mesh></group>
        {Array.from({ length: 26 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * (13 + (i % 7) * 5), 0, -10 - ((i * 7) % 40)]} material={matte(i % 2 ? '#a08457' : '#c4a877', 1)} receiveShadow><coneGeometry args={[4 + (i % 4) * 2, 1.2 + (i % 5) * 0.9, 7]} /></mesh>)}
      </group>
      <group ref={ship}>
        <group ref={first}><mesh geometry={body} castShadow material={white} /><mesh position={[0, 2.7, 0]} material={dark}><cylinderGeometry args={[0.303, 0.303, 0.28, 40]} /></mesh><mesh position={[0, 0.08, 0]} material={dark}><cylinderGeometry args={[0.31, 0.33, 0.3, 40]} /></mesh>{Array.from({ length: 7 }, (_, i) => <mesh key={i} geometry={bell} position={[i ? Math.cos(i * 1.047) * 0.19 : 0, -0.22, i ? Math.sin(i * 1.047) * 0.19 : 0]} material={metal('#6b5a4a', 0.35)} />)}{[0, 1, 2, 3].map((i) => <group key={i} rotation={[0, (i * Math.PI) / 2 + 0.78, 0]}><mesh position={[0.42, 0.3, 0]} castShadow material={dark}><boxGeometry args={[0.28, 0.42, 0.035]} /></mesh></group>)}</group>
        <group position={[0, 2.84, 0]}><mesh geometry={bell} position={[0, -0.2, 0]} material={metal('#6b5a4a', 0.35)} /><mesh position={[0, 0.5, 0]} castShadow material={white}><cylinderGeometry args={[0.3, 0.3, 1, 40]} /></mesh><mesh position={[0, 0.62, 0]} material={plastic('#1f6f5c', 0.45)}><cylinderGeometry args={[0.302, 0.302, 0.34, 40]} /></mesh><mesh geometry={nose} position={[0, 1, 0]} castShadow material={white} /></group>
        <mesh ref={fire} rotation={[Math.PI, 0, 0]} position={[0, -0.1, 0]}><coneGeometry args={[0.24, 2.6, 28, 1, true]} /><meshBasicMaterial color="#ffb14d" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
        <sprite position={[0, -0.4, 0]} scale={sim.s.on && !sim.s.stage && !sim.s.done ? 2.6 : 0.001}><spriteMaterial map={hl} color="#ff9a3c" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite><pointLight ref={light} position={[0, -0.8, 0.5]} color="#ff9a3c" distance={14} />
      </group>
      <Swarm count={NP} r={0.36} detail={10} material={puff} place={(i, o) => { const s = sim.s, q = seeds[i], low = s.h < 14 && s.on && !s.stage; if (!low) { o.scale.setScalar(0); return; } const k = (q[0] + sim.wall * 0.42) % 1, out = Math.max(0, 1 - s.h * 5); if (s.t < k * 1.2) { o.scale.setScalar(0); return; } o.position.set(Math.cos(q[1]) * (0.2 + k * (0.5 + out * 4.6)), -0.5 - k * (1 - out) * 7 + k * out * 0.9 * q[2], Math.sin(q[1]) * (0.2 + k * (0.5 + out * 4.6))); o.scale.setScalar(0.35 + k * 2.6); }} />
      <Panel position={[3.2, 4.4, -1]} w={2.9} h={1.8} px={560} every={0.15} draw={plot} /><Tag at={[3.2, 5.5, -1]}>المسار: الارتفاع والمسافة</Tag>
      {sim.s.done && <Tag at={[0, 5.4, 0]} tone={sim.s.done === 'orbit' ? 'green' : 'red'}>{sim.s.done === 'orbit' ? 'وصل إلى المدار' : 'لم يصل إلى المدار'}</Tag>}
    </group>
  );
}
export default defineLab<S>({
  id: 'rocket-science', subject: 'physics', stage: 'space', reach: 7, wide: true, timed: true, speeds: [1, 5, 15, 40],
  title: 'علم الصواريخ', aim: 'صمّم رحلة صاروخ من مرحلتين وأوصل قمراً صناعياً إلى مدار الأرض.',
  params: [
    rng('load', 'كتلة الحمولة', 1, 30, 0.5, 20, 't', { restarts: true }), rng('fuel', 'امتلاء الخزانات', 40, 100, 5, 80, '%', { restarts: true }), rng('thrust', 'قوة المحركات', 50, 100, 5, 100, '%'),
    rng('turn', 'ارتفاع اكتمال الانعطاف', 30, 160, 5, 70, 'km', { restarts: true, hint: 'الصاروخ يبدأ عمودياً ثم يميل تدريجياً ليكسب سرعة أفقية.' }),
  ],
  readings: [rd('v', 'السرعة', 'km/s'), rd('h', 'الارتفاع', 'km', 1), rd('m', 'الكتلة الآن', 't', 0), rd('twr', 'الدفع إلى الوزن', '', 2), rd('dv', 'Δv المتاحة', 'km/s'), rd('q', 'ضغط الهواء على المقدمة', 'kPa', 1)],
  init: (v) => ({ ...newShip(N(v, 'fuel') / 100), path: [], drop: 0, best: 0, done: '' }),
  step: (s, v, dt) => {
    if (s.done || !s.on) return; let left = dt; while (left > 0 && !s.done) { const h = Math.min(0.1, left); left -= h; ascend(s, N(v, 'load'), N(v, 'turn'), N(v, 'thrust') / 100, h); if (s.stage) s.drop += h; if (s.h > 150 && Math.hypot(s.vx, s.vy) >= 7.75) { s.done = 'orbit'; s.on = false; } else if (s.t > 5 && s.h <= 0) s.done = 'fall'; else if (s.stage && s.f2 <= 0 && (s.vy < -0.3 || s.t > 1400)) s.done = 'fall'; }
    s.best = Math.max(s.best, s.q); const p = s.path, n = p.length; if (!n || Math.hypot(p[n - 2] - s.x, p[n - 1] - s.h) > 3) p.push(s.x, s.h);
  },
  read: (s, v) => { const m = massOf(s, N(v, 'load')), f = s.stage ? s.f2 : s.f1; return { v: speed(s), h: s.h, m, twr: f > 0 ? (STAGES[s.stage].F * N(v, 'thrust')) / 100 / (m * 9.81) : 0, dv: ideal(N(v, 'load'), N(v, 'fuel') / 100), q: s.q, t: s.t, lnm: Math.log(massOf(newShip(N(v, 'fuel') / 100), N(v, 'load')) / m) }; },
  action: { label: (s) => (s.on ? 'أطفئ المحركات' : s.t ? 'شغّل المحركات' : 'أطلق الصاروخ'), run: (s) => { if (!s.done) s.on = !s.on; } },
  trace: [{ id: 'v', label: 'السرعة', unit: 'km/s', tone: 'primary' }, { id: 'h', label: 'الارتفاع', unit: 'km', tone: 'gold' }],
  Scene,
  views: [cam('الصاروخ', [1.5, 1.2, 12], [0.6, 0.9, 0]), cam('عند المحركات', [2.4, -0.8, 4.6], [0, -0.6, 0]), cam('مشهد واسع', [4, 5, 20], [0, 0.6, 0])],
  record: ['load', 'fuel', 'dv', 'v', 'h'],
  graphs: [{ title: 'Δv مع الحمولة', x: 'load', y: 'dv', xLabel: 'الحمولة (t)', yLabel: 'Δv (km/s)', theory: (x, v) => (x <= 0 ? null : ideal(x, N(v, 'fuel') / 100)) }],
  missions: [
    task('orbit', 'إلى المدار', 'أوصل أي حمولة إلى سرعة 7.75 km/s على ارتفاع يزيد على 150 km.', 'الصعود وحده لا يكفي. لو توقف الصاروخ على ارتفاع 200 km لسقط، فالسرعة الأفقية هي التي تبقيه هناك.', ({ s }) => s.done === 'orbit'),
    task('heavy', 'حمولة ثقيلة', 'أوصل 15 طناً أو أكثر إلى المدار.', 'كل طن إضافي يخفض Δv. معظم كتلة الصاروخ وقود، والحمولة 3% تقريباً.', ({ s, v }) => s.done === 'orbit' && N(v, 'load') >= 15),
    task('stage', 'لماذا المراحل؟', 'راقب انفصال المرحلة الأولى.', 'رمي الخزان الفارغ يجعل الباقي أخف، فيعطي الوقود نفسه سرعة أكبر.', ({ s }) => s.stage === 1),
    task('twr', 'لا يقلع', 'اخفض القوة حتى تصير نسبة الدفع إلى الوزن أقل من 1 قبل الإطلاق.', 'محركاته تعمل والصاروخ مكانه: الدفع يجب أن يزيد على الوزن.', ({ r, s }) => s.t === 0 && Number(r.twr) < 1),
  ],
  learn: [
    say('الفعل ورد الفعل', 'يقذف المحرك الغاز إلى الأسفل بسرعة نحو 3 km/s فيدفعه الغاز إلى الأعلى. لا يحتاج إلى هواء يستند إليه، ولذلك يعمل في الفراغ.'),
    say('معادلة تسيولكوفسكي', 'ما يكسبه الصاروخ من سرعة يعتمد على سرعة العادم وعلى نسبة كتلته قبل الاحتراق وبعده.', 'Δv = u ln(m₀/m)'),
    say('خسائر الطريق', 'نحتاج إلى نحو 9.4 km/s من Δv لنبلغ 7.8 km/s، لأن الجاذبية ومقاومة الهواء تأخذان الباقي.'),
    say('الانعطاف التدريجي', 'يصعد عمودياً ليخرج من الهواء الكثيف ثم يميل. الانعطاف المبكر يزيد السحب، والمتأخر يضيّع الوقود في مقاومة الجاذبية.'),
  ],
  quiz: [
    ask('علامَ يدفع الصاروخ في الفراغ؟', 'على الغاز الذي يقذفه', ['على الهواء', 'على الأرض', 'على ضوء الشمس'], 'قانون نيوتن الثالث وحفظ الزخم.'),
    ask('ما الشرط الأهم للبقاء في المدار؟', 'سرعة أفقية كافية', ['ارتفاع كبير فقط', 'محركات تعمل دائماً', 'كتلة كبيرة'], 'نحو 7.8 km/s على ارتفاع 200 km.'),
    ask('لماذا يزداد تسارع الصاروخ وهو يصعد بالدفع نفسه؟', 'تنقص كتلته باحتراق الوقود', ['تزداد الجاذبية', 'يكبر المحرك', 'يزداد الهواء'], 'a = F/m.'),
    ask('دفع 6000 kN وكتلة 500 t. هل يقلع؟', 'نعم، النسبة نحو 1.2', ['لا', 'لا يمكن المعرفة', 'فقط بلا حمولة'], '6000 ÷ (500×9.81) = 1.22.'),
    ask('ما فائدة تقسيم الصاروخ إلى مراحل؟', 'التخلص من كتلة الخزانات الفارغة', ['زيادة الوقود', 'تقليل الضوضاء', 'سهولة الطلاء'], 'ترتفع نسبة m₀/m للمرحلة التالية.'),
  ],
  note: 'المشهد يقرّب الأرض ويصغّر المسافات. أرقام الصاروخ قريبة من صاروخ تجاري متوسط.',
});
