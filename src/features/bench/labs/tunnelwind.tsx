import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Arrow, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte, membrane, metal, plastic } from '../kit/materials';
import { ask, B, cam, dice, flip, N, rd, rng, say, task } from '../kit/short';
import { attached, dragCoef, liftCoef, skin, wind, wing } from '../models/cosmos';

const K = 0.72, HZ = 1.5, NP = 420, X = 5.6; // scene units per ζ unit; wing chord is about 4ζ
interface S { p: Float32Array; r: () => number; t: number }
const shapeOf = (v: Values) => wing(N(v, 'thick') / 100, N(v, 'camber') / 100);
/** ζ outside the circle whose image is z. */
const back = (x: number, y: number): [number, number] => { const a = x * x - y * y - 4, b = 2 * x * y, m = Math.hypot(a, b); let r = Math.sqrt((m + a) / 2), i = Math.sqrt((m - a) / 2) * (b < 0 ? -1 : 1); if (r * x + i * y < 0) { r = -r; i = -i; } return [(x + r) / 2, (y + i) / 2]; };
const spawn = (s: S, v: Values, i: number, any: boolean) => { const a = (N(v, 'aoa') * Math.PI) / 180, rake = Math.floor(s.r() * 21) - 10, X0 = any ? (s.r() * 2 - 1) * 7.4 : -7.6, Y0 = rake * 0.32 + (s.r() - 0.5) * 0.04, x = X0 * Math.cos(a) - Y0 * Math.sin(a), y = X0 * Math.sin(a) + Y0 * Math.cos(a), q = back(x, y); s.p.set([q[0], q[1], (s.r() * 2 - 1) * HZ * 0.9, 1], i * 4); };
const paintSpeed = (sp: number, c: THREE.Color) => { if (sp > 1) c.set('#cfdde4').lerp(new THREE.Color('#1f86f0'), Math.min(1, (sp - 1) * 3.2)); else c.set('#cfdde4').lerp(new THREE.Color('#f0642a'), Math.min(1, (1 - sp) * 2.6)); return c; };
/** Smoke lines let in ahead of the wing, coloured by speed: blue is fast and low pressure, orange slow. */
function streams(v: Values) {
  const w = shapeOf(v), a = N(v, 'aoa'), t = (a * Math.PI) / 180, ca = Math.cos(t), sa = Math.sin(t), pos: number[] = [], col: number[] = [], c = new THREE.Color(), sep = 1 - attached(a);
  for (let k = -11; k <= 11; k++) {
    const X0 = -7.7, Y0 = k * 0.29; let [x, y] = back(X0 * ca - Y0 * sa, X0 * sa + Y0 * ca), px = NaN, py = 0;
    for (let i = 0; i < 700; i++) {
      const f = wind(w, a, x, y), sp = Math.hypot(f[0], f[1]), h = 0.035 / Math.max(0.25, Math.hypot(f[2], f[3])); x += f[2] * h; y += f[3] * h; const d = Math.hypot(x - w.cx, y - w.cy); if (d < w.R * 1.003) { x = w.cx + ((x - w.cx) / d) * w.R * 1.003; y = w.cy + ((y - w.cy) / d) * w.R * 1.003; }
      const q = x * x + y * y, zx = x + x / q, zy = y - y / q, wx = zx * ca + zy * sa, wy = -zx * sa + zy * ca, wob = sep > 0.3 && wx > 0 && Math.abs(wy - 0.1) < 0.9 ? Math.sin(wx * 5 + k) * 0.12 * sep * Math.min(1, wx) : 0, X1 = wx * K, Y1 = (wy + wob) * K; if (X1 > X) break;
      if (X1 > -X && !Number.isNaN(px) && Math.abs(Y1) < 2.4) { paintSpeed(sp, c); for (const z of [-0.9, 0, 0.9]) { pos.push(px, py, z * HZ, X1, Y1, z * HZ); col.push(c.r, c.g, c.b, c.r, c.g, c.b); } } px = X1; py = Y1;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const force = (v: Values) => { const w = shapeOf(v), q = 0.5 * 1.225 * (N(v, 'u') / 3.6) ** 2, A = N(v, 'area'); return { q, cl: liftCoef(w, N(v, 'aoa')), cd: dragCoef(w, N(v, 'aoa')), A }; };

function Scene({ sim }: { sim: Sim<S> }) {
  const w = shapeOf(sim.v), grp = useRef<THREE.Group>(null), fan = useRef<THREE.Group>(null);
  const g = useGeo(() => { const sh = new THREE.Shape(), n = 120; for (let i = 0; i < n; i++) { const [x, y] = skin(w, (i / n) * Math.PI * 2 - 0.001); if (i) sh.lineTo(x * K, y * K); else sh.moveTo(x * K, y * K); } sh.closePath(); const q = new THREE.ExtrudeGeometry(sh, { depth: HZ * 2, bevelEnabled: false, steps: 1 }); q.translate(0, 0, -HZ); return q; }, [sim.v.thick, sim.v.camber]);
  const flow = useGeo(() => streams(sim.v), [sim.v.thick, sim.v.camber, sim.v.aoa]);
  useFrame((_, dt) => { if (grp.current) grp.current.rotation.z = (-N(sim.v, 'aoa') * Math.PI) / 180; if (fan.current) fan.current.rotation.x += dt * N(sim.v, 'u') * 0.08; });
  const plot = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => {
    const Xx = (a: number) => W * (0.1 + (0.86 * (a + 8)) / 33), Y = (l: number) => H * (0.66 - 0.27 * l); c.fillStyle = '#0a1218'; c.fillRect(0, 0, W, H); c.strokeStyle = '#26363f'; c.beginPath(); for (let a = -5; a <= 25; a += 5) { c.moveTo(Xx(a), 0); c.lineTo(Xx(a), H); } c.stroke(); c.strokeStyle = '#7b8f99'; c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(W, Y(0)); c.stroke(); const f = shapeOf(sim.v);
    for (const [fn, col] of [[liftCoef, '#5fc8ff'], [dragCoef, '#ff8a5c']] as const) { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); for (let a = -8; a <= 25; a += 0.5) { if (a > -8) c.lineTo(Xx(a), Y(fn(f, a))); else c.moveTo(Xx(a), Y(fn(f, a))); } c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(Xx(N(sim.v, 'aoa')), Y(fn(f, N(sim.v, 'aoa'))), 7, 0, 7); c.fill(); }
    c.font = `700 ${H * 0.075}px monospace`; c.fillStyle = '#5fc8ff'; c.fillText('CL', W * 0.02, H * 0.12); c.fillStyle = '#ff8a5c'; c.fillText('CD', W * 0.02, H * 0.22); c.fillStyle = '#b9ccd4'; c.textAlign = 'center'; for (let a = 0; a <= 20; a += 10) c.fillText(`${a}°`, Xx(a), H * 0.97); c.textAlign = 'left';
  }, [sim]);
  return (
    <group>
      <mesh position={[0, 0, 0]} material={membrane('#a9d6e8', 0.05, 0.35)} renderOrder={8}><boxGeometry args={[X * 2, 4.9, HZ * 2 + 0.2]} /></mesh>
      {[-2.5, 2.5].map((y) => <mesh key={y} position={[0, y, 0]} castShadow receiveShadow material={plastic('#27363d', 0.5)}><boxGeometry args={[X * 2 + 0.3, 0.14, HZ * 2 + 0.5]} /></mesh>)}
      <group position={[X + 0.7, 0, 0]}><mesh rotation={[0, 0, Math.PI / 2]} material={plastic('#33454d', 0.5)}><cylinderGeometry args={[2.3, 2.3, 0.9, 48, 1, true]} /></mesh><group ref={fan}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} rotation={[(i * Math.PI * 2) / 7, 0, 0]} material={metal('#aab4b9', 0.35)}><boxGeometry args={[0.08, 4.1, 0.42]} /></mesh>)}<mesh rotation={[0, 0, Math.PI / 2]} material={metal('#c8742f', 0.4)}><sphereGeometry args={[0.36, 24, 18]} /></mesh></group></group>
      <group ref={grp}><mesh geometry={g} castShadow receiveShadow material={matte('#f1efe8', 0.35)} /></group>
      <mesh position={[0, -1.35, 0]} material={metal('#8f999d', 0.4)}><cylinderGeometry args={[0.07, 0.09, 2.2, 14]} /></mesh>
      <lineSegments geometry={flow}><lineBasicMaterial vertexColors transparent opacity={0.62} toneMapped={false} /></lineSegments>
      <pointLight position={[-2.5, 1.9, 3.2]} intensity={45} distance={12} /><pointLight position={[2.5, 1.8, 3.4]} intensity={30} distance={12} color="#cfe6ff" />
      <Swarm count={NP} r={0.02} detail={6} material={glow('#ffffff', 0.9)} place={(i, o, c) => {
        const p = sim.s.p, x = p[i * 4], y = p[i * 4 + 1], q = x * x + y * y, zx = x + x / q, zy = y - y / q, a = (-N(sim.v, 'aoa') * Math.PI) / 180, X0 = (zx * Math.cos(a) - zy * Math.sin(a)) * K, Y0 = (zx * Math.sin(a) + zy * Math.cos(a)) * K; if (Math.abs(X0) > X || Math.abs(Y0) > 2.4) { o.scale.setScalar(0); return; }
        o.position.set(X0, Y0, p[i * 4 + 2]); const sp = p[i * 4 + 3]; paintSpeed(sp, c); o.scale.set(1 + sp * 2.5, 1, 1); }} />
      {B(sim.v, 'arrows') && <><Arrow from={() => new THREE.Vector3(-0.35, 0.2, HZ + 0.1)} vec={() => new THREE.Vector3(0, force(sim.v).cl * 1.15, 0)} color="#3da0e8" width={0.06} /><Arrow from={() => new THREE.Vector3(-0.35, 0.2, HZ + 0.1)} vec={() => new THREE.Vector3(force(sim.v).cd * 5, 0, 0)} color="#e0562e" width={0.06} /></>}
      <Panel position={[-3.4, 4.0, -1.4]} w={3.6} h={2.1} px={640} every={0.15} draw={plot} /><Tag at={[-3.4, 5.25, -1.4]}>الرفع والسحب مع زاوية الهجوم</Tag>
      {attached(N(sim.v, 'aoa')) < 0.5 && <Tag at={[1.5, 1.7, 0]} tone="red">انفصل الجريان: انهيار الرفع</Tag>}
    </group>
  );
}
export default defineLab<S>({
  id: 'aerodynamics-wind-tunnel', subject: 'physics', stage: 'dark', reach: 6.5, wide: true, timed: true, speeds: [0.25, 0.5, 1],
  title: 'النفق الهوائي', aim: 'غيّر شكل الجناح وزاويته، وشاهد كيف يحمل الهواء طائرة ثم كيف يتخلى عنها.',
  params: [
    rng('aoa', 'زاوية الهجوم', -8, 25, 0.5, 4, '°'), rng('u', 'سرعة الهواء', 50, 400, 5, 200, 'km/h'), rng('thick', 'سُمك الجناح', 6, 24, 1, 12, '%'), rng('camber', 'تقوّس الجناح', 0, 8, 0.5, 3, '%'), rng('area', 'مساحة الجناح', 5, 125, 5, 16, 'm²', { hint: 'طائرة تدريب 16، وطائرة ركاب متوسطة 125.' }), flip('arrows', 'قوتا الرفع والسحب', true),
  ],
  readings: [rd('L', 'قوة الرفع', 'kN', 1), rd('D', 'قوة السحب', 'kN'), rd('cl', 'معامل الرفع', '', 2), rd('cd', 'معامل السحب', '', 4), rd('LD', 'نسبة الرفع إلى السحب', '', 1), rd('m', 'كتلة يحملها', 'kg', 0)],
  init: (v) => { const s: S = { p: new Float32Array(NP * 4), r: dice(8), t: 0 }; for (let i = 0; i < NP; i++) spawn(s, v, i, true); return s; },
  step: (s, v, dt) => {
    s.t += dt; const w = shapeOf(v), a = N(v, 'aoa'), h = Math.min(0.03, dt) * (1 + N(v, 'u') / 130), sep = 1 - attached(a), ca = Math.cos((a * Math.PI) / 180), sa = Math.sin((a * Math.PI) / 180);
    for (let i = 0; i < NP; i++) {
      const o = i * 4; let x = s.p[o], y = s.p[o + 1]; const f = wind(w, a, x, y); let nx = x + f[2] * h, ny = y + f[3] * h; s.p[o + 3] = Math.hypot(f[0], f[1]);
      if (sep > 0.3) { const q = x * x + y * y, zx = x + x / q, zy = y - y / q, X0 = zx * ca + zy * sa, Y0 = -zx * sa + zy * ca; if (X0 > -1 && Y0 > -0.7 && Y0 < 0.9 + X0 * 0.12) { const k = sep * h * 1.5; nx += Math.sin(s.t * 3 + X0 * 2.1 + i) * k; ny += Math.cos(s.t * 3.7 + X0 * 1.7 + i * 0.7) * k; s.p[o + 3] *= 0.5; } }
      const d = Math.hypot(nx - w.cx, ny - w.cy); if (d < w.R * 1.004) { nx = w.cx + ((nx - w.cx) / d) * w.R * 1.004; ny = w.cy + ((ny - w.cy) / d) * w.R * 1.004; } x = nx; y = ny; s.p[o] = x; s.p[o + 1] = y; if (x * ca + y * sa > 8 || !Number.isFinite(x)) spawn(s, v, i, false);
    }
  },
  read: (_, v) => { const f = force(v), L = (f.q * f.A * f.cl) / 1000, D = (f.q * f.A * f.cd) / 1000; return { L, D, cl: f.cl, cd: f.cd, LD: f.cl / f.cd, m: Math.max(0, (L * 1000) / 9.81), u2: (N(v, 'u') / 100) ** 2 }; },
  Scene,
  views: [cam('النفق كامل', [-1.2, 2.6, 13], [0, 1.0, 0]), cam('الجناح', [-1.2, 0.9, 5.6], [0, 0.1, 0]), cam('مع الهواء', [-7.4, 1.6, 4.6], [0, 0, 0])],
  record: ['aoa', 'u', 'cl', 'cd', 'L', 'LD'],
  graphs: [{ title: 'معامل الرفع مع الزاوية', x: 'aoa', y: 'cl', xLabel: 'زاوية الهجوم (°)', yLabel: 'CL', xRange: [-8, 25], theory: (x, v) => liftCoef(shapeOf(v), x) }, { title: 'الرفع مع مربع السرعة', x: 'u2', y: 'L', xLabel: '(السرعة ÷ 100)²', yLabel: 'الرفع (kN)', theory: (x, v) => { const f = force(v); return (0.5 * 1.225 * ((x * 1e4) / 12.96) * f.A * f.cl) / 1000; } }],
  missions: [
    task('fly', 'أقلع', 'احمل طائرة تدريب كتلتها 1100 kg بجناح مساحته 16 m² وبسرعة لا تزيد على 120 km/h.', 'عند السرعة المنخفضة تلزم زاوية أكبر، ولهذا يرفع الطيار مقدمة الطائرة عند الإقلاع والهبوط.', ({ r, v }) => N(v, 'area') <= 16 && N(v, 'u') <= 120 && Number(r.m) >= 1100),
    task('stall', 'انهيار الرفع', 'زد الزاوية حتى ينفصل الهواء عن ظهر الجناح.', 'فوق 16° تقريباً لا يستطيع الهواء أن يتبع السطح، فيهبط الرفع ويقفز السحب.', ({ v }) => N(v, 'aoa') > 17),
    task('best', 'الأكفأ', 'اجعل نسبة الرفع إلى السحب أكبر من 25.', 'الطائرة الشراعية تصل إلى 50 أو أكثر، فتقطع خمسين كيلومتراً من ارتفاع كيلومتر واحد.', ({ r }) => Number(r.LD) > 25),
    task('flat', 'جناح متماثل', 'اجعل التقوّس صفراً وابحث عن زاوية يكون عندها الرفع صفراً.', 'الجناح المتماثل لا يرفع عند زاوية صفر. الذي يرفع هو توجيه الهواء إلى الأسفل، لا شكل الجناح وحده.', ({ v, r }) => N(v, 'camber') === 0 && Math.abs(Number(r.cl)) < 0.02),
  ],
  learn: [
    say('من أين يأتي الرفع؟', 'الجناح يحرف الهواء إلى الأسفل، فيدفعه الهواء إلى الأعلى. يظهر ذلك أيضاً كضغط أقل فوق الجناح حيث الهواء أسرع.', 'L = ½ ρ v² S C(L)'),
    say('خطأ شائع', 'لا يوجد ما يجبر الهواء فوق الجناح وتحته على الوصول معاً. الذي فوقه يصل قبل الآخر.'),
    say('السحب', 'جزء من احتكاك الهواء، وجزء ينشأ عن الرفع نفسه، وجزء كبير حين ينفصل الجريان.', 'D = ½ ρ v² S C(D)'),
    say('الانهيار', 'لا علاقة له بتوقف المحرك. يحدث حين تكبر الزاوية كثيراً مهما كانت السرعة.'),
  ],
  quiz: [
    ask('تضاعفت سرعة الطائرة. كم يصير الرفع عند الزاوية نفسها؟', 'أربعة أمثال', ['مثلين', 'ثمانية أمثال', 'لا يتغيّر'], 'يتناسب مع مربع السرعة.'),
    ask('أين يكون الهواء أسرع حول جناح يولّد رفعاً؟', 'فوقه', ['تحته', 'خلفه', 'متساوٍ'], 'وضغطه هناك أقل.'),
    ask('ما سبب انهيار الرفع؟', 'زاوية هجوم كبيرة', ['توقف المحرك', 'برودة الجو', 'ثقل الوقود'], 'ينفصل الجريان عن السطح العلوي.'),
    ask('لماذا تفتح الطائرة قلابات الجناح عند الهبوط؟', 'لتزيد الرفع عند سرعة منخفضة', ['لتقليل الوزن', 'لتبريد الجناح', 'لتسريع الطائرة'], 'تزيد التقوّس والمساحة.'),
    ask('كيف يكون الرفع على ارتفاع 11 km بالسرعة نفسها؟', 'أقل لأن الهواء أخف', ['أكبر', 'متساوٍ', 'صفر'], 'الكثافة هناك نحو 30% من قيمتها عند سطح البحر.'),
  ],
  note: 'الجريان محسوب بنظرية جوكوفسكي لجناح لا نهاية لطوله. منطقة الانفصال تقريب مرسوم.',
});
