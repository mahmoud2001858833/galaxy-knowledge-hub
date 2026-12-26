import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, membrane, tissue } from '../kit/materials';
import { ask, B, cam, dice, flip, N, pick, rd, rng, say, task } from '../kit/short';

const NG = 160, NM = 9, NB = 7, NA = 220, RX = 3.6, RY = 1.55, RZ = 1.9;
interface Cell { x: number; y: number; z: number; a: number; b: number; c: number; on: number; tag: number }
interface S { g: Cell[]; m: Cell[]; bc: Cell[]; ab: Cell[]; r: () => number; t: number; virus: number; anti: number; plasma: number; memory: number; eaten: number; hist: number[]; clock: number; peak: number; dose: number; fever: number; won: boolean; sick: boolean; cleared: number }
const near = (a: Cell, b: Cell, d: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 < d * d;
const born = (r: () => number, on = 1): Cell => ({ x: (r() * 2 - 1) * RX, y: (r() * 2 - 1) * RY, z: (r() * 2 - 1) * RZ, a: r() - 0.5, b: r() - 0.5, c: r() - 0.5, on, tag: 0 });
const wander = (q: Cell, r: () => number, sp: number, h: number) => { q.a += (r() - 0.5) * h * 6; q.b += (r() - 0.5) * h * 6; q.c += (r() - 0.5) * h * 6; const l = Math.hypot(q.a, q.b, q.c) || 1; q.a /= l; q.b /= l; q.c /= l; q.x += q.a * sp * h; q.y += q.b * sp * h; q.z += q.c * sp * h; if (Math.abs(q.x) > RX) { q.a *= -1; q.x = Math.sign(q.x) * RX; } if (Math.abs(q.y) > RY) { q.b *= -1; q.y = Math.sign(q.y) * RY; } if (Math.abs(q.z) > RZ) { q.c *= -1; q.z = Math.sign(q.z) * RZ; } };
const put = (s: S, n: number) => { for (const g of s.g) { if (n <= 0) break; if (g.on) continue; Object.assign(g, born(s.r)); g.x = -RX + s.r() * 0.6; n--; } };

function Scene({ sim }: { sim: Sim<S> }) {
  const ig = useGeo(() => { const g = new THREE.BufferGeometry(), parts = [[0, -0.05, 0, 0.1], [-0.05, 0.045, 0.6, 0.1], [0.05, 0.045, -0.6, 0.1]].map(([x, y, a, l]) => { const c = new THREE.CapsuleGeometry(0.014, l, 4, 8); c.rotateZ(a); c.translate(x, y, 0); return c.toNonIndexed(); }); const pos: number[] = [], nor: number[] = []; parts.forEach((p) => { pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); }); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }, []);
  const germ = useGeo(() => { const vir = sim.v.germ === 'virus'; if (!vir) return new THREE.CapsuleGeometry(0.075, 0.17, 8, 16); const g = new THREE.IcosahedronGeometry(0.105, 4), a = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); const k = Math.max(0, Math.sin(v.x * 11) * Math.sin(v.y * 11) * Math.sin(v.z * 11 + 1)); v.multiplyScalar(0.105 * (1 + k * 1.1)); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }, [sim.v.germ]);
  const macro = useRef<(THREE.Mesh | null)[]>([]), geo = useMemo(() => Array.from({ length: 3 }, (_, j) => { const g = new THREE.IcosahedronGeometry(0.42, 6), a = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); const k = Math.sin(v.x * 5 + j) * Math.sin(v.y * 6 + j * 2) * Math.sin(v.z * 5 - j) + 0.4 * Math.sin(v.x * 11 + j * 3) * Math.sin(v.z * 9); v.multiplyScalar(0.42 * (1 + 0.28 * k)); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }), []);
  useFrame(() => { macro.current.forEach((m, i) => { const q = sim.s.m[i]; if (!m || !q) return; m.position.set(q.x, q.y, q.z); m.rotation.set(sim.wall * 0.3 + i, sim.wall * 0.2 + i * 2, 0); const w = Math.sin(sim.wall * 2.4 + i) * 0.07; m.scale.set(1 + w, 1 - w, 1 + w * 0.5); }); });
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const h = sim.s.hist, n = Math.max(120, h.length / 3), X = (i: number) => W * (0.03 + (0.95 * i) / n); g.fillStyle = '#0a1218'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1f2f38'; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(0, (H * i) / 4); g.lineTo(W, (H * i) / 4); } g.stroke(); for (const [o, c, m] of [[0, '#ff6a5a', NG], [1, '#7fd0ff', 100], [2, '#ffd27a', 8]] as const) { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < h.length / 3; i++) { const y = H * (0.92 - 0.82 * Math.min(1, h[i * 3 + o] / m)); if (i) g.lineTo(X(i), y); else g.moveTo(X(i), y); } g.stroke(); } g.font = `700 ${H * 0.085}px sans-serif`; g.direction = 'rtl'; g.textAlign = 'right'; [['الجراثيم', '#ff6a5a'], ['الأجسام المضادة', '#7fd0ff'], ['خلايا الذاكرة', '#ffd27a']].forEach(([a, c], i) => { g.fillStyle = c; g.fillText(a, W * (0.97 - i * 0.24), H * 0.11); }); }, [sim]);
  const red = useMemo(() => { const r = dice(77); return Array.from({ length: 70 }, () => [r() * 9 - 4.5, (r() * 2 - 1) * 1.7, (r() * 2 - 1) * 2.1, r() * 6, r() * 6]); }, []), disc = useGeo(() => new THREE.LatheGeometry([[0, 0.03], [0.07, 0.035], [0.14, 0.07], [0.2, 0.06], [0.22, 0], [0.2, -0.06], [0.14, -0.07], [0.07, -0.035], [0, -0.03]].map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 28), []);
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} material={membrane('#e08a7a', 0.12, 0.6)} renderOrder={8}><cylinderGeometry args={[2.35, 2.35, 9.4, 64, 1, true]} /></mesh>
      <Swarm count={70} r={1} geometry={disc} material={tissue('#c23a34', 0.45)} place={(i, o) => { const p = red[i], x = ((p[0] + 4.5 + sim.wall * 0.35) % 9) - 4.5; o.position.set(x, p[1], p[2]); o.rotation.set(p[3] + sim.wall * 0.3, p[4], 0); o.scale.setScalar(0.8); }} />
      <Swarm count={NG} r={1} geometry={germ} material={tissue('#ffffff', 0.4)} place={(i, o, c) => { const q = sim.s.g[i]; if (!q.on) { o.scale.setScalar(0); return; } o.position.set(q.x, q.y, q.z); o.rotation.set(q.a * 3, q.b * 3, q.c * 3 + 1); c.set(q.tag > 1 ? '#8fb8d8' : sim.v.germ === 'virus' ? '#b04ae0' : '#6fc23a'); }} />
      {Array.from({ length: NM }, (_, i) => <mesh key={i} ref={(m) => { macro.current[i] = m; }} geometry={geo[i % 3]} castShadow material={tissue('#f0dcc8', 0.5)} />)}
      <Swarm count={NB} r={0.26} detail={22} material={tissue('#ffffff', 0.4)} place={(i, o, c) => { const q = sim.s.bc[i], act = i < sim.s.plasma + sim.s.memory; o.position.set(q.x, q.y, q.z); o.scale.setScalar(act ? 1.15 + Math.sin(sim.wall * 4 + i) * 0.05 : 0.85); c.set(i < sim.s.memory ? '#ffc94a' : act ? '#3a8fe0' : '#a9bccb'); }} />
      <Swarm count={NA} r={1} geometry={ig} material={glow('#8fdcff', 1.2)} place={(i, o) => { const q = sim.s.ab[i]; if (i >= sim.s.anti * 2.2) { o.scale.setScalar(0); return; } o.position.set(q.x, q.y, q.z); o.rotation.set(sim.wall + i, i * 2, sim.wall * 0.7 + i); o.scale.setScalar(1.15); }} />
      <Panel position={[0, 3.6, -1.6]} w={6} h={1.7} px={900} every={0.15} draw={plot} />
      <Tag at={[sim.s.m[0].x, sim.s.m[0].y + 0.6, sim.s.m[0].z]} tone="gold">خلية بلعمية</Tag><Tag at={[sim.s.bc[0].x, sim.s.bc[0].y + 0.45, sim.s.bc[0].z]} tone="blue">{sim.s.memory ? 'خلية ذاكرة' : sim.s.plasma ? 'خلية بائية تصنع أجساماً مضادة' : 'خلية بائية'}</Tag>
    </group>
  );
}
const count = (s: S) => s.g.reduce((n, q) => n + (q.on ? 1 : 0), 0);
export default defineLab<S>({
  id: 'immune-system', subject: 'biology', stage: 'micro', reach: 5, wide: true, timed: true, speeds: [0.5, 1, 3],
  title: 'الجهاز المناعي', aim: 'أدخل جرثومة إلى الدم وراقب المعركة، ثم أدخلها مرة ثانية لترى معنى الذاكرة المناعية.',
  params: [pick('germ', 'الجرثومة', [['bact', 'بكتيريا', '#6fc23a'], ['virus', 'فيروس', '#b04ae0']], 'bact', { restarts: true }), rng('dose', 'عدد ما يدخل', 5, 40, 5, 15), rng('grow', 'سرعة تكاثرها', 0.05, 0.5, 0.01, 0.22, '/s', { hint: 'الأسرع يتطلب استجابة أسرع.' }), rng('strong', 'قوة المناعة', 30, 100, 5, 80, '%', { hint: 'النوم والتغذية يؤثران فيها.' }), flip('drug', 'مضاد حيوي', false)],
  readings: [rd('germs', 'الجراثيم', '', 0), rd('anti', 'الأجسام المضادة', '%', 0), rd('mem', 'خلايا الذاكرة', '', 0), rd('T', 'حرارة الجسم', '°C', 1), rd('eaten', 'جراثيم ابتُلعت', '', 0), rd('state', 'الحالة')],
  init: () => { const r = dice(58); return { g: Array.from({ length: NG }, () => born(r, 0)), m: Array.from({ length: NM }, () => born(r)), bc: Array.from({ length: NB }, () => born(r)), ab: Array.from({ length: NA }, () => born(r)), r, t: 0, virus: 0, anti: 0, plasma: 0, memory: 0, eaten: 0, hist: [], clock: 0, peak: 0, dose: 0, fever: 37, won: false, sick: false, cleared: 0 }; },
  step: (s, v, dt) => {
    s.t += dt; const h = Math.min(dt, 0.05), st = N(v, 'strong') / 100, n0 = count(s); s.peak = Math.max(s.peak, n0);
    for (const q of s.g) { if (!q.on) continue; wander(q, s.r, q.tag > 1 ? 0.18 : 0.55, h); const drug = B(v, 'drug') && v.germ === 'bact'; if (s.r() < h * N(v, 'grow') * (q.tag > 1 ? 0.15 : 1) * (drug ? 0.1 : 1) * (1 - n0 / (NG * 1.02))) { const e = s.g.find((z) => !z.on); if (e) { Object.assign(e, q, { a: -q.a, b: -q.b, tag: 0 }); e.x += 0.12; } } if (drug && s.r() < h * 0.22) q.on = 0; if (s.r() < h * s.anti * 0.02) q.tag++; }
    for (const m of s.m) { let best: Cell | null = null, bd = 1.4 + s.anti * 0.02; for (const q of s.g) { if (!q.on) continue; const d = Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z) / (q.tag > 1 ? 1.8 : 1); if (d < bd) { bd = d; best = q; } } if (best) { const l = Math.hypot(best.x - m.x, best.y - m.y, best.z - m.z) || 1, sp = (0.75 + 0.6 * st) * h; m.x += ((best.x - m.x) / l) * sp; m.y += ((best.y - m.y) / l) * sp; m.z += ((best.z - m.z) / l) * sp; if (near(m, best, 0.46) && s.r() < h * (best.tag > 1 ? 9 : 2.2) * st) { best.on = 0; s.eaten++; } } else wander(m, s.r, 0.35, h); }
    for (const q of s.bc) wander(q, s.r, 0.22, h); for (const q of s.ab) wander(q, s.r, 0.9, h);
    const want = n0 > 0 ? Math.min(NB - s.memory, s.memory ? 4 : (n0 / 12) * st) : 0; s.plasma += (want - s.plasma) * h * (s.memory ? 1.2 : 0.09); s.anti = Math.max(0, Math.min(100, s.anti + (s.plasma * (s.memory ? 7 : 3.2) * st - s.anti * 0.045) * h));
    if (n0 > 0) s.sick = true; if (s.sick && n0 === 0) { s.sick = false; s.cleared++; if (s.anti > 8) s.memory = Math.min(3, s.memory + 2); s.won = true; } s.fever += (37 + Math.min(3.4, n0 / 34) - s.fever) * h * 0.4;
    s.clock += dt; if (s.clock > 0.25) { s.clock = 0; s.hist.push(n0, s.anti, s.memory); if (s.hist.length > 1500) s.hist.splice(0, 3); }
  },
  read: (s) => { const n = count(s); return { germs: n, anti: s.anti, mem: s.memory, T: s.fever, eaten: s.eaten, state: n > NG * 0.8 ? 'عدوى شديدة' : n ? 'معركة جارية' : s.cleared ? 'تعافٍ' : 'سليم', peak: s.peak, round: s.dose }; },
  action: { label: (s) => (s.memory ? 'عدوى ثانية بالجرثومة نفسها' : 'أدخل الجراثيم'), run: (s, v) => { s.dose++; s.peak = 0; put(s, N(v, 'dose')); } },
  trace: [{ id: 'germs', label: 'الجراثيم', unit: '', tone: 'destructive' }, { id: 'anti', label: 'الأجسام المضادة', unit: '%', tone: 'primary' }],
  Scene,
  views: [cam('داخل الوريد', [0.6, 1.6, 9.8], [0, 1.0, 0]), cam('وسط المعركة', [0.6, 0.6, 4.6], [0, 0, 0]), cam('مع مجرى الدم', [-6.2, 0.6, 1.6], [0, 0, 0])],
  record: ['round', 'peak', 'anti', 'mem', 'eaten'],
  graphs: [{ title: 'ذروة العدوى في كل مرة', x: 'round', y: 'peak', xLabel: 'رقم العدوى', yLabel: 'أكبر عدد جراثيم' }],
  missions: [
    task('win', 'النصر الأول', 'أدخل الجراثيم وانتظر حتى يتخلص الجسم منها كلها.', 'استغرق الأمر وقتاً لأن الجسم كان يتعلم شكل الجرثومة.', ({ s }) => s.cleared >= 1),
    task('memory', 'الذاكرة', 'بعد التعافي أدخل الجرثومة نفسها مرة ثانية وتخلّص منها.', 'خلايا الذاكرة صنعت الأجسام المضادة فوراً. اللقاح يفعل هذا من غير أن تمرض أولاً.', ({ s }) => s.cleared >= 2 && s.memory > 0),
    task('drug', 'الدواء المناسب', 'جرّب المضاد الحيوي على الفيروس والجراثيم في الدم.', 'لم يؤثر! المضاد الحيوي يقتل البكتيريا فقط، واستعماله للزكام لا يفيد ويصنع بكتيريا مقاومة.', ({ s, v }) => v.germ === 'virus' && B(v, 'drug') && count(s) > 5),
  ],
  learn: [
    say('خطوط الدفاع', 'الجلد والمخاط أولاً، ثم الخلايا البلعمية التي تبتلع أي غريب، ثم المناعة المتخصصة.'),
    say('الأجسام المضادة', 'بروتينات على شكل Y تلتصق بجرثومة بعينها، فتعطلها وتدل البلعميات عليها.'),
    say('الذاكرة المناعية', 'بعد المعركة تبقى خلايا تعرف الجرثومة سنوات، ولهذا لا نصاب بالحصبة مرتين عادة.'),
    say('اللقاح', 'يعرض على الجسم جرثومة ضعيفة أو جزءاً منها ليتعلم بلا مرض.'),
    say('الحمى', 'ارتفاع الحرارة رد من الجسم نفسه يبطئ بعض الجراثيم. ارتفاعها الشديد خطر ويحتاج إلى طبيب.'),
  ],
  quiz: [
    ask('ما شكل الجسم المضاد؟', 'حرف Y', ['كرة', 'حلقة', 'لولب'], 'طرفاه يلتصقان بالجرثومة.'),
    ask('لماذا لا يفيد المضاد الحيوي في الزكام؟', 'لأن سببه فيروس', ['لأنه ضعيف', 'لأن الزكام ليس عدوى', 'لأنه يحتاج إلى شهر'], 'المضاد الحيوي يستهدف تراكيب في البكتيريا.'),
    ask('أي خلايا تصنع الأجسام المضادة؟', 'البائية', ['الحمراء', 'الصفائح', 'العصبية'], 'حين تتحول إلى خلايا بلازمية.'),
    ask('ماذا يفعل اللقاح؟', 'يكوّن خلايا ذاكرة', ['يقتل الجراثيم الموجودة', 'يرفع الحرارة فقط', 'ينظف الدم'], 'فتكون الاستجابة سريعة عند العدوى الحقيقية.'),
    ask('لماذا يجب إكمال جرعات المضاد الحيوي؟', 'حتى لا تبقى البكتيريا الأقوى وتتكاثر', ['لأنه غالٍ', 'ليرتاح المريض', 'لا يجب'], 'هكذا تنشأ المقاومة.'),
  ],
  note: 'الزمن مضغوط جداً: الاستجابة الأولى في الواقع تحتاج إلى نحو أسبوع أو أسبوعين. الأحجام ليست بمقياس واحد.',
});
