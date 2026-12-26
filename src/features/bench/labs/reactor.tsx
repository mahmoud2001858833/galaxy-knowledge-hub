import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Meter, Swarm, Tag } from '../kit/props';
import { glow, membrane, metal } from '../kit/materials';
import { ask, cam, dice, N, rd, rng, say, task } from '../kit/short';
import { burn, cold, kEff, type Core } from '../models/cosmos';

const NN = 90, G = 7, D = 0.42;
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; hot: number; life: number }
interface S extends Core { n: P[]; r: () => number; flash: { x: number; y: number; z: number; k: number }[]; steady: number; peak: number; t: number }
const ROD = (i: number, j: number) => (i % 3 === 1 && j % 3 === 1) || (i === 3 && j === 3);
const spots = Array.from({ length: G * G }, (_, q) => [q % G, Math.floor(q / G)]).filter(([i, j]) => Math.hypot(i - 3, j - 3) < 3.7);
const at = (i: number) => (i - (G - 1) / 2) * D;
const born = (s: S, p: P) => { const q = spots[Math.floor(s.r() * spots.length)]; p.x = at(q[0]); p.z = at(q[1]); p.y = (s.r() - 0.5) * 2.2; const a = s.r() * 6.283, u = s.r() * 2 - 1, w = Math.sqrt(1 - u * u); p.vx = Math.cos(a) * w * 3; p.vy = u * 3; p.vz = Math.sin(a) * w * 3; p.hot = 1; p.life = 0.8 + s.r() * 1.6; };

function Scene({ sim }: { sim: Sim<S> }) {
  const rods = useRef<THREE.Group>(null), light = useRef<THREE.PointLight>(null), water = useRef<THREE.Mesh>(null), fuel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8b9a94', metalness: 0.6, roughness: 0.35, emissive: '#2b8cff' }), []);
  const blue = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1f7dff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), []);
  useFrame((_, dt) => { const g = Math.max(0, Math.min(1, Math.log10(Math.max(1, sim.s.P)) / 3.5)), inn = sim.s.tripped ? 1 : N(sim.v, 'rods'); if (rods.current) rods.current.position.y += ((1 - inn) * 2.5 - rods.current.position.y) * Math.min(1, dt * 5); fuel.emissiveIntensity = g * 1.5; blue.opacity = g * 0.22 * N(sim.v, 'water'); if (light.current) light.current.intensity = g * 50; if (water.current) { const h = 0.02 + N(sim.v, 'water') * 3.4; water.current.scale.y = h; water.current.position.y = -1.7 + h / 2; } });
  const steel = metal('#8f9ba1', 0.35);
  return (
    <group>
      <mesh position={[0, -1.85, 0]} receiveShadow castShadow material={steel}><cylinderGeometry args={[1.95, 1.95, 0.25, 72]} /></mesh>
      <mesh material={membrane('#9fc6d8', 0.09, 0.5)} renderOrder={6}><cylinderGeometry args={[1.88, 1.88, 3.5, 72, 1, true]} /></mesh>
      <mesh position={[0, 1.8, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={steel}><torusGeometry args={[1.88, 0.09, 14, 90]} /></mesh>
      <mesh ref={water} material={membrane('#3f9fe0', 0.13, 0.35)} renderOrder={4}><cylinderGeometry args={[1.84, 1.84, 1, 72]} /></mesh>
      <mesh material={blue} renderOrder={5}><cylinderGeometry args={[1.6, 1.6, 2.5, 48]} /></mesh><pointLight ref={light} color="#3d9bff" distance={9} />
      {spots.map(([i, j]) => ROD(i, j) ? null : <mesh key={`${i}${j}`} position={[at(i), 0, at(j)]} castShadow material={fuel}><cylinderGeometry args={[0.1, 0.1, 2.5, 20]} /></mesh>)}
      <group ref={rods}>{spots.filter(([i, j]) => ROD(i, j)).map(([i, j]) => <mesh key={`${i}${j}`} position={[at(i), 0.02, at(j)]} castShadow material={metal('#33383b', 0.45)}><cylinderGeometry args={[0.13, 0.13, 2.5, 20]} /></mesh>)}{spots.filter(([i, j]) => ROD(i, j)).map(([i, j]) => <mesh key={`s${i}${j}`} position={[at(i), 1.9, at(j)]} material={steel}><cylinderGeometry args={[0.035, 0.035, 1.4, 10]} /></mesh>)}<mesh position={[0, 2.6, 0]} castShadow material={metal('#c8742f', 0.4)}><cylinderGeometry args={[1.0, 1.0, 0.12, 48]} /></mesh></group>
      <Swarm count={NN} r={0.045} detail={8} material={glow('#ffffff', 1.8)} place={(i, o, c) => { const p = sim.s.n[i]; if (p.life <= 0) { o.scale.setScalar(0); return; } o.position.set(p.x, p.y, p.z); c.set(p.hot > 0.4 ? '#ffd76a' : '#7fe0ff'); }} />
      <Swarm count={20} r={0.17} detail={12} material={glow('#ffb347', 3.5)} place={(i, o) => { const f = sim.s.flash[i]; o.position.set(f.x, f.y, f.z); o.scale.setScalar(Math.max(0, f.k)); }} />
      <Meter position={[-3.2, -1.95, 1.2]} rotation={[0, 0.35, 0]} w={1.8} color="#c8322b" lines={() => [sim.s.P < 10 ? sim.s.P.toFixed(2) : sim.s.P.toFixed(0), 'MW  القدرة الحرارية']} />
      <Meter position={[3.2, -1.95, 1.2]} rotation={[0, -0.35, 0]} w={1.8} color="#2f7f78" lines={() => [sim.s.k.toFixed(4), 'k  معامل التضاعف']} />
      <Tag at={[1.5, 2.75, 0]} tone="gold">أعمدة التحكم</Tag>{sim.s.tripped && <Tag at={[0, 0.4, 2]} tone="red">أوقف نظام الأمان المفاعل</Tag>}
    </group>
  );
}
export default defineLab<S>({
  id: 'nuclear-reactions', subject: 'physics', stage: 'dark', reach: 5, wide: true, timed: true, speeds: [0.5, 1, 4, 10],
  title: 'المفاعل النووي', aim: 'شغّل مفاعلاً وثبّت قدرته بأعمدة التحكم من غير أن تفلت منك السلسلة.',
  params: [
    rng('rods', 'إدخال أعمدة التحكم', 0, 1, 0.002, 0.6, '', { digits: 3, hint: '1 داخل القلب كلياً، و0 خارجه. اسحبها قليلاً قليلاً بزر الناقص.' }), rng('enrich', 'تخصيب اليورانيوم', 0.7, 5, 0.1, 3.5, '%', { hint: 'اليورانيوم الطبيعي 0.7%.' }), rng('water', 'مستوى الماء', 0, 1, 0.05, 1, ''),
  ],
  readings: [rd('k', 'معامل التضاعف k', '', 4), rd('P', 'القدرة الحرارية', 'MW', 1), rd('T', 'حرارة الوقود', 'K', 0), rd('U', 'يورانيوم-235 مستهلك', 'kg/يوم'), rd('state', 'الحالة')],
  init: () => { const r = dice(5); return { ...cold(), n: Array.from({ length: NN }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hot: 0, life: 0 })), r, flash: Array.from({ length: 20 }, () => ({ x: 0, y: 0, z: 0, k: 0 })), steady: 0, peak: 1, t: 0 }; },
  step: (s, v, dt) => {
    s.t += dt; const P0 = s.P; burn(s, N(v, 'enrich'), N(v, 'rods'), N(v, 'water'), dt); s.peak = Math.max(s.peak, s.P); s.steady = Math.abs(s.k - 1) < 0.0006 && Math.abs(s.P - P0) / P0 < 0.012 * dt * 4 ? s.steady + dt : 0;
    const want = Math.min(NN, Math.round(3 + (Math.log10(Math.max(1, s.P)) / 3.6) * NN)), h = Math.min(dt, 0.05); let live = 0; for (const p of s.n) if (p.life > 0) live++;
    for (const p of s.n) {
      if (p.life <= 0) { if (live < want) { born(s, p); live++; const f = s.flash.reduce((a, b) => (a.k < b.k ? a : b)); f.x = p.x; f.y = p.y; f.z = p.z; f.k = 1; } continue; }
      p.life -= h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (s.r() < h * 9 * N(v, 'water')) { const sp = Math.max(0.8, Math.hypot(p.vx, p.vy, p.vz) * 0.72), a = s.r() * 6.283, u = s.r() * 2 - 1, w = Math.sqrt(1 - u * u); p.vx = Math.cos(a) * w * sp; p.vy = u * sp; p.vz = Math.sin(a) * w * sp; p.hot *= 0.6; } if (Math.hypot(p.x, p.z) > 1.8 || Math.abs(p.y) > 1.6) p.life = 0;
    }
    for (const f of s.flash) f.k = Math.max(0, f.k - dt * 4);
  },
  read: (s, v) => ({ k: s.k, P: s.P, T: s.T, U: s.P * 0.00105, state: s.tripped ? 'إيقاف طارئ' : s.k > 1.0006 ? 'تتسارع' : s.k < 0.9994 ? 'تخمد' : 'حرجة مستقرة', rods: N(v, 'rods') }),
  action: { label: (s) => (s.tripped ? 'أعد التجهيز' : 'إيقاف طارئ'), run: (s) => { s.tripped = !s.tripped; } },
  trace: [{ id: 'P', label: 'القدرة', unit: 'MW', tone: 'destructive' }, { id: 'T', label: 'حرارة الوقود', unit: 'K', tone: 'gold' }],
  Scene,
  views: [cam('المفاعل كامل', [0.4, 3.2, 8.6], [0, 0.2, 0]), cam('داخل القلب', [1.2, 0.8, 3.6], [0, 0, 0]), cam('من أعلى', [0.2, 6.6, 2.0], [0, 0, 0])],
  record: ['rods', 'enrich', 'k', 'P', 'T'],
  graphs: [{ title: 'أثر أعمدة التحكم (وقود بارد)', x: 'rods', y: 'k', xLabel: 'مقدار الإدخال', yLabel: 'k', xRange: [0, 1], theory: (x, v) => kEff(N(v, 'enrich'), x, N(v, 'water'), 300) }, { title: 'القدرة وحرارة الوقود', x: 'P', y: 'T', xLabel: 'القدرة (MW)', yLabel: 'الحرارة (K)' }],
  missions: [
    task('power', 'ثبّت القدرة', 'أوصل المفاعل إلى قدرة بين 800 و3500 MW وأبقها مستقرة عشر ثوانٍ.', 'عند الاستقرار k = 1 تماماً: كل انشطار يؤدي إلى انشطار واحد بعده. لاحظ أن سخونة الوقود نفسها ساعدتك على كبح التفاعل.', ({ s }) => s.P > 800 && s.P < 3500 && s.steady > 10),
    task('dry', 'بلا ماء لا تفاعل', 'شغّل المفاعل فوق 100 MW ثم أنزل الماء وراقب k.', 'الماء يبطّئ النيوترونات، والبطيئة وحدها تشطر اليورانيوم-235 بكفاءة. فقدان الماء يوقف السلسلة هنا من تلقاء نفسه.', ({ s, v }) => s.peak > 100 && N(v, 'water') < 0.5 && s.k < 0.95),
    task('natural', 'اليورانيوم الطبيعي', 'اضبط التخصيب على 0.7% وأخرج الأعمدة كلها. هل يعمل؟', 'لا يصل إلى الحالة الحرجة مع الماء العادي، ولذلك يُخصَّب الوقود إلى نحو 3–5%.', ({ s, v }) => N(v, 'enrich') < 0.75 && N(v, 'rods') < 0.02 && s.k < 1),
  ],
  learn: [
    say('الانشطار', 'نيوترون بطيء يصيب نواة يورانيوم-235 فتنقسم وتطلق طاقة ونيوترونين أو ثلاثة.', '²³⁵U + n → ¹⁴¹Ba + ⁹²Kr + 3n + 200 MeV'),
    say('معامل التضاعف', 'كم انشطاراً ينتج عن كل انشطار؟ أقل من 1 تخمد السلسلة، وأكثر من 1 تتسارع، و1 تستقر.'),
    say('من أين الطاقة؟', 'مجموع كتل النواتج أقل من كتلة النواة الأصلية، والفرق يصير طاقة.', 'E = Δm c²'),
    say('النيوترونات المتأخرة', '0.65% من النيوترونات تصدر بعد ثوانٍ لا فوراً. لولاها لتغيّرت القدرة أسرع من أي نظام تحكم.'),
    say('التوهج الأزرق', 'جسيمات سريعة تسبق الضوء داخل الماء فتصدر إشعاع تشيرنكوف. لا يسبق شيء الضوء في الفراغ.'),
  ],
  quiz: [
    ask('ما دور أعمدة التحكم؟', 'امتصاص النيوترونات', ['إنتاج النيوترونات', 'تبريد الوقود', 'تخصيب اليورانيوم'], 'تُصنع من البورون أو الكادميوم أو الهافنيوم.'),
    ask('ما دور الماء إلى جانب التبريد؟', 'إبطاء النيوترونات', ['تسريعها', 'امتصاص الطاقة النووية كلها', 'تنظيف الوقود'], 'يسمى مهدّئاً.'),
    ask('k = 1.0 تماماً. ماذا يعني؟', 'القدرة ثابتة', ['المفاعل متوقف', 'القدرة تتضاعف', 'الوقود انتهى'], 'كل جيل من النيوترونات يساوي الذي قبله.'),
    ask('هل يمكن أن ينفجر مفاعل كهذا كالقنبلة النووية؟', 'لا، تخصيبه منخفض جداً', ['نعم دائماً', 'نعم إذا سخن', 'نعم إذا جف الماء'], 'الخطر الحقيقي حرارة الانحلال بعد الإيقاف، ولذلك يجب أن يستمر التبريد.'),
    ask('كم إلكترون فولت تقريباً يطلق انشطار واحد؟', '200 مليون', ['200', '4', '200 ألف'], 'احتراق ذرة كربون يطلق نحو 4 eV فقط.'),
  ],
  note: 'نموذج تعليمي مبسّط للحركية النووية، والأرقام تقريبية ولا تمثّل مفاعلاً بعينه.',
});
