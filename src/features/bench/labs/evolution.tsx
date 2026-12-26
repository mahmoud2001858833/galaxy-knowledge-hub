import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { matte, plastic } from '../kit/materials';
import { blobby } from '../kit/lump';
import { fbm } from '../kit/planets';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';

const LAND = { sand: ['رمال وادي رم', 0.18, '#c98a5a'], basalt: ['صخور البازلت في الصفاوي', 0.88, '#3a3836'], steppe: ['سهل ترابي', 0.5, '#8a7350'] } as const;
type La = keyof typeof LAND;
interface Bug { x: number; z: number; g: number; h: number; hx: number; hz: number; on: boolean; size: number }
interface S { b: Bug[]; r: () => number; gen: number; clock: number; eaten: number; hist: number[]; bird: { x: number; z: number; y: number; to: number; wait: number }; start: number; land0: string; path: string[] }
const MAX = 120, gs = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.283 * r()), GEN = 9;
const mean = (s: S) => { const l = s.b.filter((q) => q.on); return l.reduce((a, q) => a + q.g, 0) / Math.max(1, l.length); }, sd = (s: S) => { const m = mean(s), l = s.b.filter((q) => q.on); return Math.sqrt(l.reduce((a, q) => a + (q.g - m) ** 2, 0) / Math.max(1, l.length)); };
const ground = (x: number, z: number) => fbm(x * 0.35, 3, z * 0.35, 4) * 0.55, shade = (g: number, c: THREE.Color, a: THREE.Color) => c.set('#e6b48a').lerp(a.set('#8a6a48'), Math.min(1, g * 2)).lerp(a.set('#1c1a1a'), Math.max(0, g * 2 - 1));
const mk = (r: () => number, g: number): Bug => ({ x: (r() * 2 - 1) * 4.6, z: (r() * 2 - 1) * 2.7, g: Math.max(0, Math.min(1, g)), h: r() * 6.283, hx: 0, hz: 0, on: true, size: 0.85 + r() * 0.3 });

function Scene({ sim }: { sim: Sim<S> }) {
  const land = LAND[T(sim.v, 'land') as La], a = useMemo(() => new THREE.Color(), []), stones = useMemo(() => { const r = dice(16); return Array.from({ length: 70 }, () => [(r() * 2 - 1) * 5.6, (r() * 2 - 1) * 3.4, r(), r() * 6]); }, []), rock = useGeo(() => blobby(21, 0.2, 0.6), []);
  const floor = useGeo(() => { const g = new THREE.PlaneGeometry(22, 13, 200, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col: number[] = [], c = new THREE.Color(), base = new THREE.Color(land[2]); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z)); const n = fbm(x * 2.3, 9, z * 2.3, 4); c.copy(base).multiplyScalar(0.7 + n * 0.62); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }, [land]);
  const shell = useGeo(() => { const g = new THREE.SphereGeometry(0.13, 22, 14, 0, 6.283, 0, Math.PI / 2); g.scale(1, 0.75, 1.45); return g; }, []);
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const bins = new Array(16).fill(0), c = new THREE.Color(), d = new THREE.Color(); sim.s.b.forEach((q) => { if (q.on) bins[Math.min(15, Math.floor(q.g * 16))]++; }); const top = Math.max(14, ...bins); g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const L = LAND[T(sim.v, 'land') as La]; g.fillStyle = 'rgba(200,116,47,.18)'; g.fillRect(W * (0.03 + 0.94 * (L[1] - 0.08)), 0, W * 0.94 * 0.16, H * 0.84); bins.forEach((n, i) => { shade((i + 0.5) / 16, c, d); g.fillStyle = `#${c.getHexString()}`; const h = (H * 0.74 * n) / top; g.fillRect(W * (0.03 + (0.94 * i) / 16) + 2, H * 0.84 - h, (W * 0.94) / 16 - 4, h); }); g.fillStyle = '#16252c'; g.fillRect(W * 0.03, H * 0.84, W * 0.94, 3); g.font = `700 ${H * 0.085}px sans-serif`; g.direction = 'rtl'; g.textAlign = 'left'; g.fillText('فاتح', W * 0.13, H * 0.96); g.textAlign = 'right'; g.fillText('غامق', W * 0.97, H * 0.96); }, [sim]);
  const legs = (i: number, k: number) => (i % 3) - 1 + (k ? 0 : 0);
  return (
    <group>
      <mesh geometry={floor} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} /></mesh>
      <Swarm count={70} r={1} geometry={rock} shadow material={matte('#ffffff', 0.95)} place={(i, o, c) => { const s = stones[i]; o.position.set(s[0], ground(s[0], s[1]) + 0.02, s[1]); o.rotation.set(s[3], s[3] * 2, 0); o.scale.setScalar(0.4 + s[2] * 1.1); c.set(land[2]).multiplyScalar(0.65 + s[2] * 0.6); }} />
      <Swarm count={MAX} r={1} geometry={shell} shadow material={plastic('#ffffff', 0.35)} place={(i, o, c) => { const q = sim.s.b[i]; if (!q?.on) { o.scale.setScalar(0); return; } o.position.set(q.x, ground(q.x, q.z) + 0.03, q.z); o.rotation.set(0, q.h, 0); o.scale.setScalar(q.size); shade(q.g, c, a); }} />
      <Swarm count={MAX} r={0.065} detail={12} material={matte('#17181a', 0.5)} place={(i, o) => { const q = sim.s.b[i]; if (!q?.on) { o.scale.setScalar(0); return; } o.position.set(q.x + Math.sin(q.h) * 0.2 * q.size, ground(q.x, q.z) + 0.07, q.z + Math.cos(q.h) * 0.2 * q.size); }} />
      <Swarm count={MAX * 6} r={0.012} detail={5} material={matte('#17181a', 0.6)} place={(i, o) => { const q = sim.s.b[Math.floor(i / 6)], j = i % 6; if (!q?.on) { o.scale.setScalar(0); return; } const s = j < 3 ? 1 : -1, f = legs(j, 0) * 0.1 + Math.sin(sim.wall * 14 + i) * 0.015, cx = s * 0.15 * q.size, c = Math.cos(q.h), n = Math.sin(q.h); o.position.set(q.x + cx * c + f * n, ground(q.x, q.z) + 0.03, q.z - cx * n + f * c); o.rotation.set(0, q.h, s * 0.5); o.scale.set(6, 1, 1); }} />
      <group position={[sim.s.bird.x, sim.s.bird.y + ground(sim.s.bird.x, sim.s.bird.z), sim.s.bird.z]}><mesh castShadow material={matte('#b98a5a', 0.7)} scale={[0.8, 0.75, 1.5]}><sphereGeometry args={[0.2, 24, 16]} /></mesh><mesh position={[0, 0.17, 0.26]} castShadow material={matte('#c99a68', 0.7)}><sphereGeometry args={[0.11, 20, 14]} /></mesh><mesh position={[0, 0.15, 0.42]} rotation={[Math.PI / 2 + 0.2, 0, 0]} material={matte('#3a332c', 0.5)}><coneGeometry args={[0.025, 0.2, 10]} /></mesh><mesh position={[0, 0.36, 0.2]} rotation={[-0.5, 0, 0]} material={matte('#c99a68', 0.7)}><coneGeometry args={[0.035, 0.22, 8]} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.26, 0.05, 0]} rotation={[0, 0, s * (0.35 + Math.sin(sim.wall * 13) * 0.6 * Math.min(1, sim.s.bird.y))]} castShadow material={matte('#4a3a30', 0.8)}><boxGeometry args={[0.42, 0.02, 0.24]} /></mesh>)}<Tag at={[0, 0.7, 0]}>هدهد جائع</Tag></group>
      <Panel position={[0, 2.75, -3.6]} w={5.6} h={1.9} px={820} every={0.2} draw={plot} /><Tag at={[0, 3.9, -3.6]} tone="gold">{`الجيل ${sim.s.gen}: عدد الخنافس بحسب لونها`}</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'evolution', subject: 'biology', stage: 'field', reach: 6, wide: true, timed: true, speeds: [1, 4, 15],
  title: 'الانتخاب الطبيعي', aim: 'راقب خنافس تعيش بين صخور البادية، وطائراً يأكل ما يراه منها، وانظر كيف يتغيّر لونها جيلاً بعد جيل.',
  params: [pick('land', 'الأرض', (Object.keys(LAND) as La[]).map((k) => [k, LAND[k][0], LAND[k][2]]), 'basalt'), rng('hunt', 'شدة الافتراس', 0, 100, 5, 60, '%'), rng('mut', 'مقدار الطفرات', 0, 10, 0.5, 3, '%', { hint: 'فرق اللون العشوائي بين الأب وابنه.' }), rng('n', 'عدد الخنافس', 20, 120, 10, 90, '', { restarts: true })],
  readings: [rd('gen', 'الجيل', '', 0), rd('mean', 'متوسط اللون (0 فاتح، 1 غامق)', '', 3), rd('sd', 'التنوع', '', 3), rd('fit', 'مدى التمويه', '%', 0), rd('eaten', 'أُكلت', '', 0), rd('alive', 'الأحياء', '', 0)],
  init: (v) => { const r = dice(91); const b = Array.from({ length: N(v, 'n') }, () => mk(r, 0.35 + gs(r) * 0.16)); const s: S = { b, r, gen: 0, clock: 0, eaten: 0, hist: [], bird: { x: 0, z: 0, y: 1.4, to: -1, wait: 0 }, start: 0, land0: '', path: [] }; s.start = mean(s); return s; },
  step: (s, v, dt) => {
    const L = LAND[T(v, 'land') as La][1], h = Math.min(dt, 0.1); s.clock += dt; if (s.path[s.path.length - 1] !== v.land) s.path.push(String(v.land));
    for (const q of s.b) if (q.on) { q.h += (s.r() - 0.5) * h * 3; q.x += Math.sin(q.h) * h * 0.16; q.z += Math.cos(q.h) * h * 0.16; if (Math.abs(q.x) > 4.8 || Math.abs(q.z) > 2.9) { q.h += Math.PI; q.x = Math.max(-4.8, Math.min(4.8, q.x)); q.z = Math.max(-2.9, Math.min(2.9, q.z)); } }
    const rate = (N(v, 'hunt') / 100) * (s.b.length * 0.62) / GEN; if (s.r() < rate * dt || (rate * dt > 1)) { for (let k = 0; k < Math.max(1, Math.round(rate * dt)); k++) { let best = -1, see = -1; for (let i = 0; i < 7; i++) { const j = Math.floor(s.r() * s.b.length), q = s.b[j]; if (!q.on) continue; const c = Math.abs(q.g - L) + s.r() * 0.16; if (c > see) { see = c; best = j; } } if (best >= 0) { s.b[best].on = false; s.eaten++; s.bird.to = best; s.bird.wait = 0.35; } } }
    const B = s.bird, q = s.b[B.to]; if (q && B.wait > 0) { B.x += (q.x - B.x) * Math.min(1, h * 9); B.z += (q.z - 0.3 - B.z) * Math.min(1, h * 9); B.y += (0.22 - B.y) * Math.min(1, h * 9); B.wait -= h; } else B.y += (1.2 - B.y) * Math.min(1, h * 2);
    if (s.clock > GEN) { s.clock = 0; s.gen++; const par = s.b.filter((z) => z.on); if (par.length) s.b = Array.from({ length: N(v, 'n') }, () => { const p = par[Math.floor(s.r() * par.length)], z = par[Math.floor(s.r() * par.length)]; return mk(s.r, (p.g + z.g) / 2 + gs(s.r) * (N(v, 'mut') / 100) * 1.6 + (s.r() - 0.5) * Math.abs(p.g - z.g)); }); s.hist.push(mean(s)); }
  },
  read: (s, v) => { const m = mean(s), L = LAND[T(v, 'land') as La][1]; return { gen: s.gen, mean: m, sd: sd(s), fit: 100 * (1 - Math.min(1, Math.abs(m - L) / 0.7)), eaten: s.eaten, alive: s.b.filter((q) => q.on).length, land: LAND[T(v, 'land') as La][0], mut: N(v, 'mut') }; },
  trace: [{ id: 'mean', label: 'متوسط اللون', unit: '', tone: 'gold' }],
  Scene,
  views: [cam('البيئة كاملة', [0, 4.6, 8.6], [0, 0.7, -0.6]), cam('بين الخنافس', [0.4, 1.1, 3.6], [0, 0.2, 0]), cam('من فوق', [0, 7.6, 1.2], [0, 0, 0])],
  record: ['land', 'mut', 'gen', 'mean', 'sd'],
  graphs: [{ title: 'متوسط اللون مع الأجيال', x: 'gen', y: 'mean', xLabel: 'الجيل', yLabel: 'متوسط اللون', yRange: [0, 1] }],
  missions: [
    task('hide', 'اختفوا!', 'اترك الأجيال تتوالى حتى يصل التمويه إلى 85%.', 'لم تغيّر خنفساء واحدة لونها. الذي تغيّر هو من بقي حياً ليتكاثر.', ({ r, s }) => s.gen >= 2 && Number(r.fit) >= 85),
    task('move', 'أرض جديدة', 'بعد خمسة أجيال غيّر الأرض، وانتظر حتى يتكيف السكان من جديد.', 'ما كان ميزة صار عيباً. لا يوجد لون أفضل دائماً، بل لون يناسب البيئة.', ({ s, r }) => s.path.length > 1 && s.gen >= 7 && Number(r.fit) >= 80),
    task('none', 'بلا طفرات', 'اجعل الطفرات صفراً عشرة أجيال وانظر إلى التنوع.', 'التنوع يذوب. من دونه لا يجد الانتخاب ما يختار منه إذا تغيّرت البيئة.', ({ s, v }) => N(v, 'mut') === 0 && s.gen >= 10 && sd(s) < 0.06),
  ],
  learn: [
    say('ثلاثة شروط', 'تنوع بين الأفراد، وصفات تُورث، وفرق في فرص البقاء والتكاثر.'),
    say('من يختار؟', 'لا أحد يخطط. الطائر يأكل ما يراه، فتبقى الأصعب رؤية.'),
    say('مثال حقيقي', 'فأر الجيب الصخري الأمريكي: فاتح على الرمل وغامق على الحمم السوداء، والفرق طفرات في جين واحد. وفي بادية الأردن بين الرمل والبازلت تظهر أيضاً أنواع بألوان تشبه أرضها.'),
    say('نراه اليوم', 'البكتيريا المقاومة للمضادات والحشرات المقاومة للمبيدات انتخاب طبيعي يحدث خلال سنوات.'),
  ],
  quiz: [
    ask('ما مصدر التنوع الجديد؟', 'الطفرات وإعادة تركيب الجينات', ['رغبة الكائن', 'المفترس', 'الطقس'], 'الطفرة عشوائية والانتخاب ليس عشوائياً.'),
    ask('خنفساء غامقة على رمل فاتح. ماذا يُرجّح؟', 'تُؤكل قبل غيرها', ['تفتح لونها', 'تعيش أطول', 'لا فرق'], 'الفرد لا يغيّر جيناته.'),
    ask('ما وحدة التطور؟', 'الجماعة عبر الأجيال', ['الفرد خلال حياته', 'الخلية', 'العضو'], 'يتغيّر تكرار الجينات في الجماعة.'),
    ask('لماذا يخشى الأطباء سوء استعمال المضادات الحيوية؟', 'يبقي البكتيريا المقاومة وحدها', ['لأنها غالية', 'لأنها تلوّن الدم', 'لأنها تغذي البكتيريا'], 'انتخاب للأقوى.'),
    ask('جماعة بلا تنوع تتعرض لمرض جديد. ما الخطر؟', 'قد تنقرض كلها', ['لا خطر', 'تتحول إلى نوع آخر فوراً', 'تزداد'], 'لا أحد فيها يملك مقاومة.'),
  ],
  note: 'نموذج مبسّط: اللون هنا صفة واحدة، والجيل تسع ثوانٍ.',
});
