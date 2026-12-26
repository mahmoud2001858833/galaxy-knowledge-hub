import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Arrow, LiveRibbon, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte, plastic } from '../kit/materials';
import { grad, surface, type Surf } from '../models/maths';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const SURFS: [Surf, string, string][] = [['bowl', 'قَصعة', 'z = a·x² + b·y²'], ['saddle', 'سَرج', 'z = a·x² − b·y²'], ['ripple', 'تموّج', 'z = a·sin(2b·r) / (1 + r²/4)'], ['hill', 'تلّة', 'z = 3a·e^(−r²/2b)'], ['monkey', 'سَرج القرد', 'z = 0.3ab·(x³ − 3xy²)']];
const K = 2.6, Z = 0.42, G = 44;
interface S { t: number; seen: Set<string>; best: number }
const kind = (v: Values) => T(v, 'f') as Surf;
const at = (v: Values, x: number, y: number) => surface(kind(v), x, y, N(v, 'a'), N(v, 'b'));
const gr = (v: Values, x: number, y: number) => grad(kind(v), x, y, N(v, 'a'), N(v, 'b'));

function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, k = kind(v), a = N(v, 'a'), b = N(v, 'b'), px = N(v, 'x'), py = N(v, 'y');
  const mesh = useRef<THREE.Mesh>(null), geo = useGeo(() => new THREE.PlaneGeometry(2 * K, 2 * K, G, G), []);
  const col = useMemo(() => new THREE.Color(), []), lo = useMemo(() => new THREE.Color('#2f5fa0'), []), hi = useMemo(() => new THREE.Color('#e0a526'), []);
  useFrame(() => {
    const p = geo.attributes.position, n = p.count; let cl = geo.attributes.color as THREE.BufferAttribute | undefined;
    if (!cl) { cl = new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute('color', cl); }
    let top = 0.001; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(surface(k, p.getX(i), p.getY(i), a, b)));
    for (let i = 0; i < n; i++) { const z = surface(k, p.getX(i), p.getY(i), a, b); p.setZ(i, z * Z); col.copy(lo).lerp(hi, 0.5 + z / (2 * top)); cl.setXYZ(i, col.r, col.g, col.b); }
    p.needsUpdate = true; cl.needsUpdate = true; geo.computeVertexNormals();
  });
  const z0 = at(v, px, py), [gx, gy] = gr(v, px, py), gm = Math.hypot(gx, gy);
  const lines = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const n = 60; let top = 0.001;
    const z: number[][] = []; for (let j = 0; j <= n; j++) { z[j] = []; for (let i = 0; i <= n; i++) { const q = surface(k, -K + (2 * K * i) / n, -K + (2 * K * j) / n, a, b); z[j][i] = q; top = Math.max(top, Math.abs(q)); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const t = 0.5 + z[j][i] / (2 * top); col.copy(lo).lerp(hi, t); g.fillStyle = `#${col.getHexString()}`; g.fillRect((i / n) * W, H - ((j + 1) / n) * H, W / n + 1, H / n + 1); }
    g.strokeStyle = 'rgba(20,30,36,.5)'; g.lineWidth = 1.5;
    for (const L of lines) { const lv = -top + ((2 * top) * L) / 8; g.beginPath(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if ((z[j][i] - lv) * (z[j][i + 1] - lv) < 0) { g.moveTo(((i + 0.5) / n) * W, H - (j / n) * H); g.lineTo(((i + 0.5) / n) * W, H - ((j + 1) / n) * H); } } g.stroke(); }
    g.fillStyle = '#c8322b'; g.beginPath(); g.arc(((px + K) / (2 * K)) * W, H - ((py + K) / (2 * K)) * H, 7, 0, 7); g.fill();
  }, [k, a, b, px, py, lines, col, lo, hi]);
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={mesh} geometry={geo} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.55} metalness={0.05} side={THREE.DoubleSide} flatShading={false} /></mesh>
      <group position={[px, py, z0 * Z]}>
        <mesh material={glow('#ffffff', 1.6)}><sphereGeometry args={[0.075, 18, 12]} /></mesh>
        <Arrow from={() => new THREE.Vector3(0, 0, 0)} vec={() => new THREE.Vector3(gx, gy, (gx * gx + gy * gy) * Z).normalize().multiplyScalar(0.45 + Math.min(0.9, gm * 0.25))} color="#c8322b" width={0.05} />
        {sim.v.plane !== false && <mesh quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-gx * Z, -gy * Z, 1).normalize())}><planeGeometry args={[1.2, 1.2]} /><meshBasicMaterial color="#ffd27a" transparent opacity={0.3} side={THREE.DoubleSide} /></mesh>}
      </group>
      {[0, 1].map((d) => <LiveRibbon key={d} max={90} width={0.022} color={d ? '#2f8f4a' : '#c8322b'} fill={(o) => { for (let i = 0; i < 90; i++) { const u = -K + (2 * K * i) / 89, x = d ? px : u, y = d ? u : py; o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = surface(k, x, y, a, b) * Z + 0.012; } return 90; }} />)}
      <Swarm count={4} r={0.02} detail={6} material={matte('#8a9aa6', 0.6)} place={(i, o) => { o.position.set(0, 0, 0); o.scale.setScalar(0); }} />
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, -K - 0.1, 0]}><Tag at={[0, 0.2, 0]} tone="gold">{SURFS.find((q) => q[0] === k)![2]}</Tag></group>
      <group rotation={[Math.PI / 2, 0, 0]} position={[K + 2.1, 0, 1.1]}><Panel position={[0, 0, 0]} w={3.0} h={3.0} px={520} every={0.25} draw={plot} /><Tag at={[0, 1.75, 0]}>خريطة الكنتور من فوق</Tag></group>
    </group>
  );
}
export default defineLab<S>({
  id: '3d-function-visualizer', subject: 'math', stage: 'dark', reach: 8, wide: true,
  title: 'سطوح الدوال بمتغيّرين', aim: 'ارسم z = f(x, y) في الفضاء، وتحسّس الميل عند أي نقطة، واقرأ خريطة الكنتور كما يقرؤها الجغرافي.',
  params: [pick('f', 'الدالة', SURFS.map((q) => [q[0], q[1]]), 'saddle'), rng('a', 'المعامل a', -2, 2, 0.1, 1), rng('b', 'المعامل b', -2, 2, 0.1, 1), rng('x', 'موقع النقطة x', -2.5, 2.5, 0.1, 1), rng('y', 'موقع النقطة y', -2.5, 2.5, 0.1, 1), flip('plane', 'أظهر المستوى المماس', true)],
  readings: [rd('z', 'z عند النقطة', '', 3), rd('zx', '∂z/∂x', '', 3), rd('zy', '∂z/∂y', '', 3), rd('g', 'مقدار الميل |∇z|', '', 3), rd('dir', 'اتجاه أشدّ صعود'), rd('type', 'نوع النقطة')],
  init: () => ({ t: 0, seen: new Set(), best: 0 }),
  step: (s, _v, dt) => { s.t += dt; },
  read: (_s, v) => { const [gx, gy] = gr(v, N(v, 'x'), N(v, 'y')), g = Math.hypot(gx, gy), d = (Math.atan2(gy, gx) * 180) / Math.PI, h = 0.02, k = kind(v), a = N(v, 'a'), b = N(v, 'b'), x = N(v, 'x'), y = N(v, 'y'); const zxx = (surface(k, x + h, y, a, b) - 2 * surface(k, x, y, a, b) + surface(k, x - h, y, a, b)) / (h * h), zyy = (surface(k, x, y + h, a, b) - 2 * surface(k, x, y, a, b) + surface(k, x, y - h, a, b)) / (h * h); return { z: at(v, x, y), zx: gx, zy: gy, g, dir: g < 0.02 ? 'الميل صفر' : `\u2066${d.toFixed(0)}°\u2069`, type: g > 0.05 ? 'على منحدر' : zxx * zyy < 0 ? 'نقطة سَرج' : zxx > 0 ? 'أدنى موضعي' : 'أعلى موضعي', fn: SURFS.find((q) => q[0] === k)![1] }; },
  Scene,
  views: [cam('السطح', [5.0, 4.2, 6.6], [0.8, 0.1, 0]), cam('من فوق', [0.6, 8.6, 0.01], [0.6, 0, 0]), cam('من الجانب', [7.2, 0.8, 0.2], [0.6, 0.2, 0])],
  record: ['fn', 'x', 'y', 'z', 'zx', 'zy', 'g'],
  missions: [
    task('flat', 'أين يستوي السطح؟', 'حرّك النقطة حتى يصير مقدار الميل أقل من 0.02.', 'الميل صفر عند القمم والقيعان ونقاط السرج. هذا شرط النقاط الحرجة.', ({ r }) => Number(r.g) < 0.02),
    task('saddle', 'نقطة السَرج', 'اختر السَرج وضع النقطة في المركز تماماً.', 'ترتفع في اتجاه وتنخفض في الآخر. لا هي قمة ولا قاع، ولهذا لا يكفي أن يكون الميل صفراً.', ({ v, r }) => v.f === 'saddle' && String(r.type) === 'نقطة سَرج'),
    task('steep', 'أشدّ صعود', 'اجعل مقدار الميل أكبر من 3 وسجّل القراءة.', 'سهم المَيل يشير دائماً إلى أسرع صعود، وهو عمودي على خطوط الكنتور. على هذا المبدأ تتعلّم الشبكات العصبية.', ({ r }) => Number(r.g) > 3),
    task('contour', 'اقرأ الكنتور', 'قارن تقارب خطوط الكنتور بمقدار الميل في موضعين مختلفين.', 'تقارب الخطوط يعني انحداراً شديداً، وتباعدها يعني أرضاً شبه مستوية. هكذا تُقرأ خرائط الجبال.', ({ rows }) => rows.length >= 2 && Math.max(...rows.map((q) => Number(q.g))) > 2 * Math.min(...rows.map((q) => Number(q.g))) + 0.5),
  ],
  learn: [
    say('الدالة بمتغيّرين', 'لكل زوج (x, y) ارتفاع z. الرسم سطح في الفضاء بدل منحنى في المستوى.'),
    say('المشتقة الجزئية', '∂z/∂x ميل السطح لو مشيت في اتجاه x وحده، و ∂z/∂y في اتجاه y.'),
    say('المَيل (التدرّج)', 'المتجه (∂z/∂x, ∂z/∂y) يشير إلى أسرع صعود، وطوله مقدار الانحدار.', '|∇z| = √((∂z/∂x)² + (∂z/∂y)²)'),
    say('خطوط الكنتور', 'كل خط يصل نقاطاً بارتفاع واحد، والمَيل عمودي عليها دائماً.'),
    say('أين تُستعمل؟', 'خرائط الارتفاع، وتصميم الأسطح، وخوارزمية الانحدار التدريجي التي تدرّب نماذج الذكاء الاصطناعي.'),
  ],
  quiz: [
    ask('ماذا يعني أن الميل صفر؟', 'نقطة حرجة: قمة أو قاع أو سرج', ['السطح مستوٍ كله', 'الدالة غير معرفة', 'z = 0'], 'الميل يختفي عند النقاط الحرجة.'),
    ask('المَيل بالنسبة لخطوط الكنتور…', 'عمودي عليها', ['موازٍ لها', 'يصنع 45°', 'لا علاقة'], 'أسرع تغيّر عبر الخطوط.'),
    ask('خطوط كنتور متقاربة جداً تعني…', 'انحداراً شديداً', ['أرضاً مستوية', 'قمة', 'خطأ في الرسم'], 'تغيّر كبير في مسافة قصيرة.'),
    ask('في z = x² − y² عند (0,0) النقطة…', 'سرج', ['أعلى', 'أدنى', 'عادية'], 'ترتفع في x وتنخفض في y.'),
    ask('ما معنى ∂z/∂y؟', 'ميل السطح في اتجاه y مع تثبيت x', ['الميل الكلي', 'المساحة', 'التكامل'], 'متغيّر واحد في كل مرة.'),
  ],
  note: 'المشتقات محسوبة عددياً، والمحور الرأسي مضغوط ليظهر السطح كاملاً.',
});
