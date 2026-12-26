import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Beaker, Meter, Panel, Pool, Projector, Ruler, Swarm, Tag, useGeo } from '../kit/props';
import { matte, plastic, tissue } from '../kit/materials';
import { ask, cam, dice, lightHex, N, pick, rd, rng, say, T, task } from '../kit/short';

const LIGHT = { white: ['أبيض', '#fff4dc', 1], red: ['أحمر 660 nm', lightHex(660), 0.95], green: ['أخضر 530 nm', lightHex(530), 0.3], blue: ['أزرق 440 nm', lightHex(440), 0.9] } as const;
type Li = keyof typeof LIGHT;
const heat = (T: number) => { if (T > 48) return 0.02; const up = 2 ** ((T - 25) / 10), dn = 1 / (1 + Math.exp((T - 38) / 2.2)); return up * dn; }, PX = -2.0;
/** Gross photosynthesis: the scarcest of light, CO2 and warmth sets the pace. mL O2 per hour. */
const intensity = (v: Values) => (v.on === 'off' ? 0 : 900 * (20 / N(v, 'd')) ** 2);
export const gross = (I: number, c: number, T: number, k: number) => { const a = (I * k) / 260, b = (c / 0.045) * 1.9 * 1, m = 2.6 * heat(T), co = m * (c / (c + 0.03)), s = a + co; return s ? 3.2 * ((s - Math.sqrt(Math.max(0, s * s - 4 * 0.9 * a * co))) / 1.8) * (b > 0 ? 1 : 0) : 0; };
const resp = (T: number) => 0.42 * 2.1 ** ((T - 25) / 10) * (T > 48 ? 0.1 : 1), G = (v: Values) => gross(intensity(v), N(v, 'co2') / 100, N(v, 'T'), LIGHT[T(v, 'col') as Li][2]);
interface S { o2: number; t: number; n: number; r: () => number; acc: number; b: { x: number; y: number; z: number; k: number }[]; starch: number }

function Scene({ sim }: { sim: Sim<S> }) {
  const lamp = PX + 0.9 + N(sim.v, 'd') * 0.066, li = T(sim.v, 'col') as Li, on = sim.v.on === 'on', sway = useRef<THREE.Group>(null);
  const leaf = useGeo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.13, 0.17, 0, 0.42); s.quadraticCurveTo(-0.13, 0.17, 0, 0); const g = new THREE.ShapeGeometry(s, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, -((a.getY(i) / 0.4) ** 2) * 0.12 + Math.abs(a.getX(i)) * 0.5); g.computeVertexNormals(); return g; }, []);
  const stems = useMemo(() => [[-0.28, 0.12, 0.1], [0.05, -0.2, -0.05], [0.3, 0.18, -0.12]], []), cone = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), []);
  cone.color.set(LIGHT[li][1]); cone.opacity = on ? Math.min(0.1, 0.02 + intensity(sim.v) / 14000) : 0;
  useFrame(() => { if (sway.current) sway.current.rotation.z = Math.sin(sim.wall * 0.8) * 0.03; });
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const I = intensity(sim.v), c = N(sim.v, 'co2') / 100, Tt = N(sim.v, 'T'), k = LIGHT[T(sim.v, 'col') as Li][2], X = (q: number) => W * (0.08 + (0.88 * q) / 2000), Y = (q: number) => H * (0.8 - (0.68 * q) / 7); g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d5cfbf'; g.beginPath(); for (let q = 0; q <= 6; q += 2) { g.moveTo(X(0), Y(q)); g.lineTo(X(2000), Y(q)); } g.stroke(); g.strokeStyle = '#c8322b'; g.setLineDash([7, 6]); g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), Y(resp(Tt))); g.lineTo(X(2000), Y(resp(Tt))); g.stroke(); g.setLineDash([]); g.strokeStyle = '#2f8f4a'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 100; i++) { const q = i * 20, y = Y(gross(q, c, Tt, k)); if (i) g.lineTo(X(q), y); else g.moveTo(X(q), y); } g.stroke(); g.fillStyle = '#16252c'; g.beginPath(); g.arc(X(Math.min(2000, I)), Y(gross(I, c, Tt, k)), 9, 0, 7); g.fill(); g.font = `700 ${H * 0.07}px sans-serif`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('شدة الضوء', W * 0.52, H * 0.94); }, [sim]);
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[PX, 0, 0]}>
        <Beaker r={1.0} h={2.9} level={0} /><Pool r={0.96} h={() => 2.45} tint={(c) => c.set('#a9dbe6')} opacity={0.35} />
        <group ref={sway}>{stems.map((s, k) => <group key={k} position={[s[0], 0.12, s[1]]} rotation={[s[2] * 0.6, k * 2, s[2]]}><mesh position={[0, 0.9, 0]} material={tissue('#5f8f3a', 0.6)}><cylinderGeometry args={[0.022, 0.034, 1.8, 10]} /></mesh>{Array.from({ length: 15 }, (_, i) => [0, 1, 2].map((j) => <mesh key={`${i}${j}`} geometry={leaf} position={[0, 0.16 + i * 0.115, 0]} rotation={[0, (j * 2.094) + i * 0.7, 0]} castShadow><meshStandardMaterial color={i > 11 ? '#7cc04a' : '#3f8a34'} roughness={0.5} side={THREE.DoubleSide} /></mesh>))}</group>)}</group>
        <Swarm count={sim.s.b.length} r={0.035} detail={12} material={plastic('#f2fbff', 0.05)} place={(i, o) => { const b = sim.s.b[i]; if (b.k <= 0) { o.scale.setScalar(0); return; } o.position.set(b.x, b.y, b.z); o.scale.setScalar(b.k); }} />
        <Tag at={[0, 3.2, 0]} tone="gold">نبات الإيلوديا المائي</Tag>
      </group>
      <group position={[lamp, 1.45, 0]}><group rotation={[0, Math.PI, 0]}><Projector len={0.75} r={0.3} foot={1.3} color="#24323a" /></group><Tag at={[0.2, 0.65, 0]}>{on ? `ضوء ${LIGHT[li][0]}` : 'المصباح مطفأ'}</Tag>{on && <pointLight position={[-0.6, 0, 0]} color={LIGHT[li][1]} intensity={16} distance={6} />}</group>
      <mesh position={[(lamp - 0.45 + PX) / 2, 1.35, 0]} rotation={[0, 0, Math.PI / 2]} material={cone} renderOrder={7}><cylinderGeometry args={[1.05, 0.24, Math.max(0.1, lamp - 0.45 - PX), 40, 1, true]} /></mesh>
      <Ruler length={3.7} position={[PX + 0.9, 0.01, 1.35]} per={0.066} step={10} unit="cm" />
      <Panel position={[3.0, 2.8, -1.2]} rotation={[0, -0.24, 0]} w={3.4} h={1.9} px={720} every={0.2} draw={plot} /><Tag at={[3.0, 4.0, -1.2]}>البناء الضوئي (أخضر) والتنفس (أحمر)</Tag>
      <Meter position={[3.1, 0, 1.4]} w={1.6} color="#2f7f78" lines={() => [(G(sim.v) - resp(N(sim.v, 'T'))).toFixed(2), 'mL/h  صافي الأكسجين']} />
    </group>
  );
}
export default defineLab<S>({
  id: 'photosynthesis-respiration', subject: 'biology', stage: 'dark', reach: 5, wide: true, timed: true, autoplay: true, speeds: [1, 5, 20],
  title: 'البناء الضوئي والتنفس', aim: 'عدّ فقاعات الأكسجين من نبتة مائية، واكتشف ما الذي يحدّ من سرعتها.',
  params: [pick('on', 'المصباح', [['on', 'مضاء'], ['off', 'مطفأ']], 'on'), rng('d', 'بُعد المصباح', 10, 50, 1, 20, 'cm', { show: (v) => v.on === 'on' }), pick('col', 'لون الضوء', (Object.keys(LIGHT) as Li[]).map((k) => [k, LIGHT[k][0], LIGHT[k][1]]), 'white', { show: (v) => v.on === 'on' }), rng('co2', 'ثاني أكسيد الكربون', 0, 20, 0.5, 4, '×10⁻² %', { hint: 'الهواء العادي نحو 4.' }), rng('T', 'حرارة الماء', 5, 55, 1, 25, '°C')],
  readings: [rd('bub', 'فقاعات في الدقيقة', '', 0), rd('gross', 'الأكسجين المنتَج', 'mL/h'), rd('resp', 'المستهلك بالتنفس', 'mL/h'), rd('net', 'الصافي', 'mL/h'), rd('limit', 'العامل المحدد'), rd('o2', 'أكسجين تجمّع', 'mL', 3)],
  init: () => ({ o2: 0, t: 0, n: 0, r: dice(12), acc: 0, starch: 0, b: Array.from({ length: 60 }, () => ({ x: 0, y: 0, z: 0, k: 0 })) }),
  step: (s, v, dt) => { s.t += dt; const g = G(v), net = g - resp(N(v, 'T')); s.o2 = Math.max(0, s.o2 + (net * dt) / 3600); s.acc += Math.max(0, net) * 0.45 * dt; while (s.acc > 1) { s.acc--; s.n++; const b = s.b.find((q) => q.k <= 0); if (b) { const k = Math.floor(s.r() * 3); b.x = [-0.28, 0.05, 0.3][k] + (s.r() - 0.5) * 0.3; b.z = [0.12, -0.2, 0.18][k] + (s.r() - 0.5) * 0.3; b.y = 0.7 + s.r() * 1.1; b.k = 0.35; } } const h = Math.min(dt, 0.05); for (const b of s.b) if (b.k > 0) { b.k = Math.min(1.1, b.k + h * 0.5); b.y += h * (0.5 + b.k * 0.5); b.x += Math.sin(s.t * 7 + b.y * 9) * h * 0.1; if (b.y > 2.44) b.k = 0; } },
  read: (s, v) => { const g = G(v), Tt = N(v, 'T'), I = intensity(v), c = N(v, 'co2') / 100, k = LIGHT[T(v, 'col') as Li][2], up = [gross(I * 1.15 + 1, c, Tt, k) - g, gross(I, c * 1.15 + 0.0005, Tt, k) - g, gross(I, c, Tt + 1.5, k) - g], best = up.indexOf(Math.max(...up)); return { bub: Math.max(0, g - resp(Tt)) * 27, gross: g, resp: resp(Tt), net: g - resp(Tt), limit: Math.max(...up) < 0.005 ? '—' : ['الضوء', 'ثاني أكسيد الكربون', 'الحرارة'][best], o2: s.o2, inv: 1000 / N(v, 'd') ** 2, T: Tt, d: N(v, 'd'), col: LIGHT[T(v, 'col') as Li][0], co2: N(v, 'co2') }; },
  Scene,
  views: [cam('المشهد كامل', [0.4, 3.2, 9.2], [0.3, 1.6, 0]), cam('النبتة', [-1.4, 2.0, 4.2], [-2.0, 1.4, 0]), cam('المنحنى', [2.4, 2.8, 4.2], [3.0, 2.7, -1.2])],
  record: ['d', 'inv', 'col', 'co2', 'T', 'net'],
  graphs: [{ title: 'المعدل مع شدة الضوء', x: 'inv', y: 'net', xLabel: '1000 ÷ مربع البعد', yLabel: 'الصافي (mL/h)', theory: (x, v) => gross(360 * x, N(v, 'co2') / 100, N(v, 'T'), LIGHT[T(v, 'col') as Li][2]) - resp(N(v, 'T')) }, { title: 'المعدل مع الحرارة', x: 'T', y: 'net', xLabel: '°C', yLabel: 'الصافي (mL/h)', xRange: [5, 55], theory: (x, v) => gross(intensity(v), N(v, 'co2') / 100, x, LIGHT[T(v, 'col') as Li][2]) - resp(x) }],
  missions: [
    task('dark', 'في الظلام', 'أطفئ المصباح وانظر إلى صافي الأكسجين.', 'صار سالباً. النبات يتنفس ليلاً ونهاراً، لكن البناء الضوئي يغلبه في النهار.', ({ v }) => v.on === 'off'),
    task('green', 'لماذا الورق أخضر؟', 'جرّب الضوء الأخضر ثم الأحمر وسجّل قراءة لكل منهما.', 'الورقة تعكس الأخضر ولا تستفيد منه كثيراً، ولهذا نراها خضراء.', ({ rows }) => rows.some((r) => String(r.col).includes('أخضر')) && rows.some((r) => String(r.col).includes('أحمر'))),
    task('comp', 'نقطة التعادل', 'اجعل الصافي قريباً من الصفر والمصباح مضاء.', 'هنا ينتج النبات من الأكسجين بقدر ما يستهلك. النباتات المظلمة في غرفتك تعيش قرب هذه النقطة.', ({ v, r }) => v.on === 'on' && Math.abs(Number(r.net)) < 0.08),
    task('best', 'أفضل بيت بلاستيكي', 'ارفع الصافي فوق 5 mL/h.', 'لا يكفي عامل واحد: الأبطأ يحدد السرعة. مزارعو الأغوار يضيفون ثاني أكسيد الكربون إلى بعض البيوت لهذا السبب.', ({ r }) => Number(r.net) > 5),
  ],
  learn: [
    say('البناء الضوئي', 'في البلاستيدات الخضراء تتحوّل طاقة الضوء إلى سكر.', '6CO₂ + 6H₂O + ضوء → C₆H₁₂O₆ + 6O₂'),
    say('التنفس', 'في الميتوكندريا يُحرق السكر لتأخذ الخلية طاقته.', 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP'),
    say('العامل المحدد', 'السرعة يقررها العنصر الأقل توفراً. زيادة الضوء لا تفيد إن كان ثاني أكسيد الكربون قليلاً.'),
    say('الحرارة', 'ترتفع السرعة حتى نحو 35 °C ثم تنهار لأن الإنزيمات تفقد شكلها.'),
  ],
  quiz: [
    ask('من أين يأتي الأكسجين الناتج؟', 'من الماء', ['من ثاني أكسيد الكربون', 'من السكر', 'من التربة'], 'ثبت ذلك بتتبع نظير الأكسجين-18.'),
    ask('متى يتنفس النبات؟', 'ليلاً ونهاراً', ['ليلاً فقط', 'نهاراً فقط', 'لا يتنفس'], 'كل خلية حية تحتاج إلى طاقة.'),
    ask('أبعدت المصباح إلى ضعف المسافة. كم تصير شدة الضوء؟', 'الربع', ['النصف', 'الثلث', 'لا تتغيّر'], 'قانون التربيع العكسي.'),
    ask('أي ضوء أقل فائدة للنبات؟', 'الأخضر', ['الأحمر', 'الأزرق', 'الأبيض'], 'يمتصه الكلوروفيل قليلاً.'),
    ask('أين يحدث البناء الضوئي؟', 'في البلاستيدات الخضراء', ['في الميتوكندريا', 'في النواة', 'في الجدار'], 'وفيها الكلوروفيل.'),
  ],
  note: 'عدد الفقاعات تقريبي ويعتمد على حجم النبتة. المنحنيات تتبع نموذج العامل المحدد.',
});
