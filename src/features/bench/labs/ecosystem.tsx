import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { matte } from '../kit/materials';
import { fbm } from '../kit/planets';
import { ask, cam, dice, N, rd, rng, say, task } from '../kit/short';

const NG = 110, NW = 14, NP = 1500, GR = (x: number, z: number) => fbm(x * 0.22, 5, z * 0.22, 4) * 1.1 - 0.4;
interface An { x: number; z: number; h: number; v: number; seed: number }
interface S { g: number; w: number; p: number; t: number; hist: number[]; clock: number; an: An[]; wo: An[]; r: () => number; minW: number; maxG: number; out: boolean }
/** Months: grass (0–100 %), gazelles, wolves. */
const flow = (s: S, v: Values) => { const rain = N(v, 'rain') / 120, eat = (0.1 * s.g * s.p) / (25 + s.p), q = s.g * s.g, f = q / (3025 + q), k = N(v, 'skill') / 50; return { p: 0.62 * rain * s.p * (1 - s.p / Math.min(100, 100 * rain ** 0.5)) + 0.35 * rain - eat, g: s.g * ((0.13 * s.p) / (25 + s.p) - 0.045) - q * 0.00012 - k * 0.95 * s.w * f - (s.g > 1 ? N(v, 'hunt') / 12 : 0), w: s.w * (0.15 * f * (0.6 + 0.4 * k) - 0.04 - 0.0012 * s.w) }; };

function quad(kind: 'g' | 'w') { const parts: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) => { g.rotateX(rx); g.translate(x, y, z); parts.push(g.toNonIndexed()); }, d = kind === 'g'; const body = new THREE.SphereGeometry(0.1, 14, 10); body.scale(0.8, 0.95, d ? 1.9 : 2.1); add(body, 0, d ? 0.3 : 0.24, 0); for (const x of [-0.045, 0.045]) for (const z of [-0.12, 0.13]) add(new THREE.CylinderGeometry(0.014, 0.01, d ? 0.25 : 0.19, 6), x, d ? 0.125 : 0.095, z); if (d) { add(new THREE.CylinderGeometry(0.03, 0.045, 0.2, 8), 0, 0.43, 0.2, 0.5); const hd = new THREE.SphereGeometry(0.045, 10, 8); hd.scale(0.8, 0.85, 1.6); add(hd, 0, 0.53, 0.28); for (const x of [-0.022, 0.022]) add(new THREE.ConeGeometry(0.009, 0.17, 6), x, 0.64, 0.23, -0.35); } else { const hd = new THREE.SphereGeometry(0.06, 10, 8); hd.scale(0.85, 0.85, 1.4); add(hd, 0, 0.32, 0.24); add(new THREE.ConeGeometry(0.03, 0.1, 8), 0, 0.3, 0.34, Math.PI / 2); for (const x of [-0.035, 0.035]) add(new THREE.ConeGeometry(0.02, 0.06, 6), x, 0.39, 0.21); add(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), 0, 0.2, -0.26, 0.9); } const n = parts.reduce((s, p) => s + p.attributes.position.count, 0), P = new Float32Array(n * 3), M = new Float32Array(n * 3); let o = 0; for (const p of parts) { P.set(p.attributes.position.array, o); M.set(p.attributes.normal.array, o); o += p.attributes.position.count * 3; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M, 3)); return g; }

function Scene({ sim }: { sim: Sim<S> }) {
  const land = useGeo(() => { const g = new THREE.PlaneGeometry(26, 17, 170, 110); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, GR(x, z) + Math.max(0, -z - 6) * 0.35 * (0.5 + fbm(x * 0.3, 1, z * 0.2, 3))); } g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3), 3)); g.computeVertexNormals(); return g; }, []);
  const dry = useMemo(() => new THREE.Color('#c8a878'), []), wet = useMemo(() => new THREE.Color('#7f9a4a'), []), c0 = useMemo(() => new THREE.Color(), []), G1 = useGeo(() => quad('g'), []), W1 = useGeo(() => quad('w'), []), tuft = useGeo(() => { const g = new THREE.BufferGeometry(), a: number[] = []; for (let i = 0; i < 7; i++) { const q = i * 0.9, x = Math.cos(q) * 0.03, z = Math.sin(q) * 0.03, w = 0.012; a.push(x - w * Math.sin(q), 0, z + w * Math.cos(q), x + w * Math.sin(q), 0, z - w * Math.cos(q), x * 3.4, 0.17 + (i % 3) * 0.05, z * 3.4); } g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; }, []), spots = useMemo(() => { const r = dice(5); return Array.from({ length: NP }, () => { const x = (r() * 2 - 1) * 9, z = (r() * 2 - 1) * 6 - 0.6; return [x, GR(x, z), z, r(), r() * 6.28]; }); }, []), last = useMemo(() => ({ v: -1 }), []);
  if (Math.abs(last.v - sim.s.p) > 2) { last.v = sim.s.p; const a = land.attributes.color, p = land.attributes.position; for (let i = 0; i < a.count; i++) { const n = fbm(p.getX(i) * 1.4, 2, p.getZ(i) * 1.4, 3); c0.copy(dry).lerp(wet, Math.min(1, (sim.s.p / 100) * (0.4 + n * 1.0))).multiplyScalar(0.72 + n * 0.5); a.setXYZ(i, c0.r, c0.g, c0.b); } a.needsUpdate = true; }
  const grass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), []);
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const h = sim.s.hist, n = Math.max(120, h.length / 3), X = (i: number) => W * (0.02 + (0.96 * i) / n); g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); for (const [o, c, m] of [[0, '#6f9a3a', 110], [1, '#c8802f', 270], [2, '#4a5560', 24]] as const) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < h.length / 3; i++) { const y = H * (0.94 - 0.76 * Math.min(1.05, h[i * 3 + o] / m)); if (i) g.lineTo(X(i), y); else g.moveTo(X(i), y); } g.stroke(); } g.font = `700 ${H * 0.085}px sans-serif`; g.direction = 'rtl'; g.textAlign = 'right'; [['العشب', '#6f9a3a'], ['الغزلان', '#c8802f'], ['الذئاب', '#4a5560']].forEach(([a, c], i) => { g.fillStyle = c; g.fillText(a, W * (0.97 - i * 0.16), H * 0.11); }); }, [sim]);
  const put = (l: An[], n: () => number, k: number) => (i: number, o: THREE.Object3D) => { const q = l[i]; if (!q || i >= n()) { o.scale.setScalar(0); return; } o.position.set(q.x, GR(q.x, q.z) + Math.abs(Math.sin(sim.wall * 9 * q.v + q.seed)) * 0.05 * q.v, q.z); o.rotation.set(Math.sin(sim.wall * 9 * q.v + q.seed) * 0.08 * q.v, q.h, 0); o.scale.setScalar(k * (0.9 + (q.seed % 1) * 0.25)); };
  return (
    <group>
      <mesh geometry={land} receiveShadow><meshStandardMaterial vertexColors roughness={1} /></mesh>
      <Swarm count={NP} r={1} geometry={tuft} material={grass} place={(i, o, c) => { const p = spots[i]; if (p[3] * 100 > sim.s.p) { o.scale.setScalar(0); return; } o.position.set(p[0], p[1] - 0.01, p[2]); o.rotation.set(Math.sin(sim.wall * 1.6 + p[0]) * 0.12, p[4], 0); o.scale.setScalar(0.7 + p[3] * 0.8); c.set('#8fae4a').lerp(c0.set('#c9b25a'), p[3]); }} />
      <Swarm count={NG} r={1} geometry={G1} shadow material={matte('#c9935a', 0.75)} place={put(sim.s.an, () => sim.s.g / 2.5, 1.5)} /><Swarm count={NW} r={1} geometry={W1} shadow material={matte('#8a7a68', 0.85)} place={put(sim.s.wo, () => Math.ceil(sim.s.w / 2.2), 1.7)} />
      <Panel position={[0, 4.6, -5]} w={8.6} h={2.4} px={1000} every={0.2} draw={plot} />
      {sim.s.w >= 0.8 && <Tag at={[sim.s.wo[0].x, GR(sim.s.wo[0].x, sim.s.wo[0].z) + 1.0, sim.s.wo[0].z]}>ذئب عربي</Tag>}{sim.s.g > 1 && <Tag at={[sim.s.an[0].x, GR(sim.s.an[0].x, sim.s.an[0].z) + 1.3, sim.s.an[0].z]} tone="gold">غزال</Tag>}
    </group>
  );
}
export default defineLab<S>({
  id: 'ecosystem', subject: 'biology', stage: 'field', reach: 8, wide: true, timed: true, speeds: [1, 4, 12],
  title: 'النظام البيئي في البادية', aim: 'أدِر محمية في بادية الأردن: عشب وغزلان وذئاب ومطر، وحافظ على توازنها.',
  params: [rng('rain', 'المطر السنوي', 30, 250, 5, 120, 'mm', { hint: 'البادية الشرقية تستقبل نحو 50 إلى 150.' }), rng('g0', 'الغزلان في البداية', 0, 150, 5, 60, '', { restarts: true }), rng('w0', 'الذئاب في البداية', 0, 30, 1, 8, '', { restarts: true }), rng('skill', 'مهارة صيد الذئاب', 20, 100, 5, 50, '%'), rng('hunt', 'صيد البشر للغزلان', 0, 60, 2, 0, 'في السنة')],
  readings: [rd('yr', 'السنة', '', 1), rd('p', 'غطاء العشب', '%', 0), rd('g', 'الغزلان', '', 0), rd('w', 'الذئاب', '', 0), rd('state', 'حالة المحمية')],
  init: (v) => { const r = dice(45), A = (n: number) => Array.from({ length: n }, () => ({ x: (r() * 2 - 1) * 6, z: (r() * 2 - 1) * 3.4, h: r() * 6.28, v: 0, seed: r() * 100 })); return { g: N(v, 'g0'), w: N(v, 'w0'), p: 60, t: 0, hist: [], clock: 0, an: A(NG), wo: A(NW), r, minW: 99, maxG: 0, out: false }; },
  step: (s, v, dt) => {
    const M = dt * 2; let left = M; while (left > 0) { const h = Math.min(0.1, left); left -= h; const f = flow(s, v); s.p = Math.max(0.5, Math.min(100, s.p + f.p * h)); s.g = Math.max(0, s.g + f.g * h); s.w = Math.max(0, s.w + f.w * h); if (s.g < 1) s.g = 0; if (s.w < 0.6) s.w = 0; } s.t += M / 12; s.minW = Math.min(s.minW, s.w); s.maxG = Math.max(s.maxG, s.g);
    const h = Math.min(0.05, dt); for (const [l, w] of [[s.an, 0], [s.wo, 1]] as const) for (const q of l) { let go = 0.25; if (w) { const t = s.an[Math.floor(q.seed) % Math.max(1, Math.floor(s.g / 2.5))]; if (t && s.g > 2) { const d = Math.atan2(t.x - q.x, t.z - q.z); q.h += Math.atan2(Math.sin(d - q.h), Math.cos(d - q.h)) * h * 1.8; go = 0.75; } } else for (const z of s.wo.slice(0, Math.ceil(s.w / 2.2))) { const dx = q.x - z.x, dz = q.z - z.z; if (dx * dx + dz * dz < 2.2) { const d = Math.atan2(dx, dz); q.h += Math.atan2(Math.sin(d - q.h), Math.cos(d - q.h)) * h * 6; go = 1; } } q.h += (s.r() - 0.5) * h * 2.4; q.v += (go * (Math.sin(s.t * 40 + q.seed) > -0.3 || go > 0.5 ? 1 : 0) - q.v) * h * 4; q.x += Math.sin(q.h) * q.v * h * 1.5; q.z += Math.cos(q.h) * q.v * h * 1.5; if (Math.abs(q.x) > 6.6 || q.z > 4 || q.z < -4.6) { q.h = Math.atan2(-q.x, -q.z - 0.3); q.x = Math.max(-6.6, Math.min(6.6, q.x)); q.z = Math.max(-4.6, Math.min(4, q.z)); } }
    s.clock += dt; if (s.clock > 0.2) { s.clock = 0; s.hist.push(s.p, s.g, s.w); if (s.hist.length > 1800) s.hist.splice(0, 3); }
  },
  read: (s) => ({ yr: s.t, p: s.p, g: s.g, w: s.w, state: s.g === 0 ? 'انقرضت الغزلان' : s.w === 0 ? 'بلا مفترس' : s.p < 12 ? 'رعي جائر' : 'متوازنة' }),
  trace: [{ id: 'g', label: 'الغزلان', unit: '', tone: 'gold' }, { id: 'w', label: 'الذئاب', unit: '', tone: 'primary' }],
  Scene,
  views: [cam('المحمية كاملة', [0, 4.4, 11.5], [0, 1.4, 0]), cam('بين القطيع', [2.6, 1.3, 5.2], [0, 0.4, 0]), cam('من الجو', [0, 11, 6], [0, 0, 0])],
  record: ['rain', 'yr', 'p', 'g', 'w'],
  graphs: [{ title: 'الذئاب مقابل الغزلان', x: 'g', y: 'w', xLabel: 'الغزلان', yLabel: 'الذئاب' }],
  missions: [
    task('ten', 'عشر سنوات', 'حافظ على العشب والغزلان والذئاب معاً عشر سنوات.', 'الأعداد تتأرجح قبل أن تستقر: تكثر الغزلان فتكثر الذئاب، ثم تقل فتقل.', ({ s }) => s.t >= 10 && s.g > 5 && s.w > 0.5),
    task('no', 'بلا ذئاب', 'ابدأ بلا ذئاب وانظر إلى العشب بعد ثلاث سنوات.', 'يبدو غياب المفترس خيراً، ثم تأكل الغزلان المرعى حتى تجوع.', ({ s, v }) => N(v, 'w0') === 0 && s.t >= 3 && s.maxG > 200),
    task('dry', 'سنوات الجفاف', 'اخفض المطر إلى 50 أو أقل ثلاث سنوات بلا أن تنقرض الغزلان.', 'النظام يبدأ من المطر: عشب أقل يعني غزلاناً أقل ثم ذئاباً أقل.', ({ s, v }) => N(v, 'rain') <= 50 && s.t >= 3 && s.g > 3),
  ],
  learn: [
    say('السلسلة الغذائية', 'العشب منتج، والغزال مستهلك أول، والذئب مستهلك ثانٍ، والمحللات تعيد المواد إلى التربة.'),
    say('قاعدة العُشر', 'ينتقل نحو 10% من الطاقة فقط إلى المستوى التالي، ولهذا الذئاب دائماً أقل من الغزلان.'),
    say('المفترس ضروري', 'يمنع الرعي الجائر ويبقي القطيع قوياً.'),
    say('من الأردن', 'محمية الشومري قرب الأزرق أُنشئت سنة 1975، وفيها عاد المها العربي بعد أن اختفى من البرية. ومحمية ضانا تجمع أربعة أقاليم حيوية نباتية.'),
  ],
  quiz: [
    ask('ماذا يحدث غالباً إذا اختفى المفترس؟', 'تكثر العواشب ثم ينهار المرعى', ['يزداد العشب', 'لا شيء', 'تختفي العواشب فوراً'], 'ثم تموت العواشب جوعاً.'),
    ask('100 kg عشب تصنع تقريباً كم من لحم الغزال؟', '10 kg', ['100 kg', '50 kg', '1 kg'], 'قاعدة العُشر.'),
    ask('أيهما يبلغ ذروته أولاً؟', 'الغزلان ثم الذئاب', ['الذئاب ثم الغزلان', 'معاً', 'لا ذروة'], 'المفترس يتبع فريسته بتأخير.'),
    ask('ما أصل الطاقة في السلسلة كلها؟', 'الشمس', ['التربة', 'الماء', 'المفترس'], 'تدخل بالبناء الضوئي.'),
    ask('أي محمية أردنية ارتبطت بعودة المها العربي؟', 'الشومري', ['عجلون', 'اليرموك', 'فيفا'], 'في منطقة الأزرق.'),
  ],
  note: 'النموذج مبسّط. كل حيوان مرسوم يمثل نحو اثنين.',
});
