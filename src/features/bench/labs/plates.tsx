import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Arrow, LiveRibbon, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte, plastic } from '../kit/materials';
import { fbm } from '../kit/planets';
import { arcAlive, deepest, moved, mountain, slabTip, trench, type Edge } from '../models/earth';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';

const EDGE: Record<Edge, [string, string]> = { rift: ['متباعد: صفيحتان تفترقان', 'البحر الأحمر يتسع نحو 1 cm كل سنة'], ocean: ['متقارب: محيطية تغوص تحت قارية', 'جبال الأنديز وبراكينها'], collide: ['متقارب: قارتان تصطدمان', 'الهيمالايا، وما زالت ترتفع'], slide: ['تحويلي: صفيحتان تتزحلقان', 'صدع البحر الميت الذي يمرّ في الأردن'] };
const SX = 8 / 1200, TOPO = 15, DY = 0.0030; // 1200 km of ground across the view; surface relief is stretched 15× to be visible
interface S { myr: number; q: { x: number; y: number; k: number }[]; r: () => number; seen: Set<string>; peak: number }
const ed = (v: Values) => T(v, 'edge') as Edge, rate = (v: Values) => N(v, 'rate');
/** Ground height, km above sea level, at x km from the boundary. */
function land(x: number, e: Edge, rt: number, myr: number): number {
  const w = moved(rt, myr), a = Math.abs(x);
  if (e === 'rift') { const open = w / 2; return a < open ? -2.4 - Math.min(2, open / 60) : 0.9 * Math.exp(-(((a - open) / 90) ** 2)) - 1.2 * Math.exp(-(((a - open) / 26) ** 2)); }
  if (e === 'ocean') { const t = trench(rt, myr); return x < -22 ? -4.2 : x < 16 ? -t * Math.exp(-(((x - 2) / 26) ** 2)) - 4.2 * Math.max(0, Math.min(1, (16 - x) / 34)) : Math.min(5.4, (arcAlive(rt, myr) ? 4.6 : 1.2) * Math.exp(-(((x - 150) / 95) ** 2))) + 0.5; }
  if (e === 'collide') { const h = mountain(rt, myr); return h * Math.exp(-((x / (70 + h * 24)) ** 2)) * (0.75 + 0.25 * Math.cos(x / 23)); }
  return 0.6 - 2.0 * Math.exp(-((x / 26) ** 2)) - Math.min(1.6, moved(rt, myr) / 260) * Math.exp(-((x / 34) ** 2));
}
const sea = (e: Edge, rt: number, myr: number) => (e === 'ocean' ? 0 : e === 'rift' ? (moved(rt, myr) > 60 ? 0 : -9) : e === 'slide' ? (moved(rt, myr) > 150 ? -1.1 : -9) : -9);

function Scene({ sim }: { sim: Sim<S> }) {
  const e = ed(sim.v), rt = rate(sim.v), my = sim.s.myr, W = 1200, N2 = 180;
  const surf = useRef<THREE.Mesh>(null), geo = useGeo(() => new THREE.PlaneGeometry(1, 1, N2, 1), []);
  const shape = useMemo(() => new THREE.Shape(), []);
  const crust = useGeo(() => new THREE.BufferGeometry(), []);
  useFrame(() => {
    const pos: number[] = [], idx: number[] = [], col: number[] = [], c = new THREE.Color(), base = -0.3;
    for (let i = 0; i <= N2; i++) { const x = -W / 2 + (i / N2) * W, h = land(x, e, rt, my), X = x * SX, Y = h * SX * TOPO; pos.push(X, Y, 0, X, base, 0); const n = fbm(x * 0.02, 3, 1, 3); c.set(h > 2.2 ? '#cfd6da' : h < -1.5 ? '#6a6054' : '#8f7a58').multiplyScalar(0.75 + n * 0.5); col.push(c.r, c.g, c.b, c.r * 0.55, c.g * 0.5, c.b * 0.45); if (i < N2) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    crust.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); crust.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); crust.setIndex(idx); crust.computeVertexNormals(); crust.attributes.position.needsUpdate = true;
  });
  const lava = useGeo(() => new THREE.ConeGeometry(0.06, 0.22, 10), []);
  const slab = (o: Float32Array) => { if (e !== 'ocean') return 0; const L = Math.min(700, slabTip(rt, my)); let n = 0; for (let i = 0; i <= 28; i++) { const d = (i / 28) * L, x = 40 + d * 1.5; o[n * 3] = x * SX; o[n * 3 + 1] = -d * DY - 0.2; o[n * 3 + 2] = 0; n++; } return n; };
  return (
    <group position={[0, 0.9, 0]}>
      <mesh position={[0, -0.52, -0.12]}><planeGeometry args={[8.2, 0.45]} /><meshBasicMaterial color="#4a4f55" /></mesh><mesh position={[0, -1.6, -0.1]}><planeGeometry args={[8.2, 1.72]} /><meshBasicMaterial color="#c4541e" /></mesh><Tag at={[-3.1, -0.52, 0.1]}>الغلاف الصخري</Tag><Tag at={[-3.1, -1.5, 0.1]}>الوشاح اللَّدِن</Tag>
      <mesh position={[0, -2.9, -0.11]}><planeGeometry args={[8.2, 0.9]} /><meshBasicMaterial color="#8a3c1e" /></mesh>
      <mesh geometry={crust} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, sea(e, rt, my) * SX * TOPO - 0.5, 0.05]} visible={sea(e, rt, my) > -5}><planeGeometry args={[8.2, 1]} /><meshBasicMaterial color="#2f6f9a" transparent opacity={0.5} /></mesh>
      <LiveRibbon max={30} width={0.05} color="#2a3238" fill={slab} />
      {e === 'ocean' && arcAlive(rt, my) && <group position={[150 * SX, land(150, e, rt, my) * SX * TOPO, 0.1]}><mesh material={glow('#ff8a2a', 1.6)}><coneGeometry args={[0.07, 0.3, 12]} /></mesh><Swarm count={26} r={1} geometry={lava} material={glow('#ffb84a', 1.2)} place={(i, o) => { const t = ((sim.wall * 0.5 + i * 0.13) % 1); o.position.set(Math.sin(i * 2.4) * t * 0.5, 0.2 + t * 0.8 - t * t * 0.9, 0); o.scale.setScalar(1 - t * 0.6); }} /><Tag at={[0, 0.75, 0]} tone="red">بركان</Tag></group>}
      <Swarm count={60} r={0.035} detail={8} material={matte('#ffe08a', 0.4)} place={(i, o, c) => { const q = sim.s.q[i]; if (!q || q.k <= 0) { o.scale.setScalar(0); return; } o.position.set(q.x, q.y, 0.12); o.scale.setScalar(q.k * 1.5); c.set('#ffd24a').lerp(new THREE.Color('#c8322b'), 1 - q.k); }} />
      {[-1, 1].map((s) => <group key={s} position={[s * 2.6, 1.15, 0.2]}><Arrow from={() => new THREE.Vector3(0, 0, 0)} vec={() => new THREE.Vector3(e === 'rift' ? s * 0.55 : e === 'slide' ? 0 : -s * 0.55, 0, e === 'slide' ? s * 0.5 : 0)} color="#16252c" width={0.045} /></group>)}
      <Tag at={[0, 2.0, 0]} tone="gold">{`${EDGE[e][0]} — بعد ${my.toFixed(1)} مليون سنة`}</Tag>
      {e === 'slide' && <Tag at={[0, 1.35, 0]}>{`الإزاحة ${moved(rt, my).toFixed(0)} km`}</Tag>}
      <Panel position={[0, -3.85, 0]} w={7.2} h={1.1} px={980} every={0.25} draw={(g, Wd, H) => { g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, Wd, H); g.direction = 'rtl'; g.textAlign = 'right'; g.font = `700 ${H * 0.22}px sans-serif`; g.fillStyle = '#16252c'; g.fillText(EDGE[e][1], Wd * 0.96, H * 0.34); g.font = `500 ${H * 0.18}px sans-serif`; g.fillStyle = '#4a5560'; const d = deepest(e, rt, my); g.fillText(`أعمق زلزال ممكن هنا: ${d.toFixed(0)} km`, Wd * 0.96, H * 0.68); g.fillText(`الحركة الكلية: ${moved(rt, my).toFixed(0)} km`, Wd * 0.96, H * 0.94); }} />
    </group>
  );
}
export default defineLab<S>({
  id: 'plate-tectonics', subject: 'earth', stage: 'dark', reach: 6, wide: true, timed: true, autoplay: true, speeds: [1, 5, 20],
  title: 'الصفائح التكتونية', aim: 'حرّك الزمن ملايين السنين وشاهد كيف يصنع حدّ الصفيحة خندقاً أو بركاناً أو جبلاً أو وادياً كوادي الأردن.',
  params: [pick('edge', 'نوع الحدّ', (Object.keys(EDGE) as Edge[]).map((k) => [k, EDGE[k][0]]), 'ocean', { restarts: true }), rng('rate', 'سرعة الحركة', 0.2, 12, 0.2, 5, 'cm/سنة', { hint: 'أسرع الصفائح اليوم نحو 10، وصدع البحر الميت نحو 0.5.' })],
  readings: [rd('my', 'الزمن', 'مليون سنة', 1), rd('km', 'الحركة الكلية', 'km', 0), rd('feat', 'ما تكوّن'), rd('size', 'المقدار'), rd('deep', 'أعمق زلزال', 'km', 0), rd('vol', 'براكين')],
  init: () => ({ myr: 0, q: Array.from({ length: 60 }, () => ({ x: 0, y: 0, k: 0 })), r: dice(31), seen: new Set(), peak: 0 }),
  step: (s, v, dt) => {
    s.myr += dt * 0.55; if (s.myr > 60) s.myr = 60; const e = ed(v), rt = rate(v); s.seen.add(e); s.peak = Math.max(s.peak, mountain(rt, s.myr));
    const h = Math.min(dt, 0.05); for (const q of s.q) if (q.k > 0) q.k -= h * 0.7;
    if (s.r() < h * (2 + rt * 0.5)) { const q = s.q.find((z) => z.k <= 0); if (q) { const d = deepest(e, rt, s.myr) * s.r(); q.y = -d * DY - 0.15; q.x = (e === 'ocean' ? 40 + d * 1.5 : (s.r() - 0.5) * 420) * SX; q.k = 1; } }
  },
  read: (s, v) => { const e = ed(v), rt = rate(v), w = moved(rt, s.myr); return { my: s.myr, km: w, feat: e === 'rift' ? (w > 60 ? 'بحر جديد' : 'وادٍ انهدامي') : e === 'ocean' ? (arcAlive(rt, s.myr) ? 'خندق وقوس بركاني' : 'خندق محيطي') : e === 'collide' ? 'سلسلة جبال' : 'صدع وحوض انسحابي', size: e === 'rift' ? `عرض ${w.toFixed(0)} km` : e === 'ocean' ? `عمق الخندق ${trench(rt, s.myr).toFixed(1)} km` : e === 'collide' ? `ارتفاع ${mountain(rt, s.myr).toFixed(1)} km` : `إزاحة ${w.toFixed(0)} km`, deep: deepest(e, rt, s.myr), vol: e === 'ocean' && arcAlive(rt, s.myr) ? 'نشطة' : 'لا', edge: EDGE[e][0], mt: mountain(rt, s.myr) }; },
  action: { label: () => 'أعد الزمن إلى الصفر', run: (s) => { s.myr = 0; } },
  Scene,
  views: [cam('المقطع كامل', [0, -0.4, 8.6], [0, -0.5, 0]), cam('سطح الأرض', [0, 1.0, 3.8], [0, 0.85, 0]), cam('الأعماق', [1.4, -1.6, 5.6], [1.4, -1.5, 0])],
  record: ['edge', 'rate', 'my', 'km', 'size', 'deep'],
  graphs: [{ title: 'ارتفاع الجبال مع الزمن', x: 'my', y: 'mt', xLabel: 'مليون سنة', yLabel: 'الارتفاع (km)' }],
  missions: [
    task('arc', 'لماذا تقف البراكين بعيداً عن الخندق؟', 'في الحدّ المتقارب المحيطي، اترك الصفيحة تغوص حتى يظهر البركان.', 'الصخر لا ينصهر عند الخندق بل حين يصل الغائص إلى نحو 100 km، فيطلق ماءً يخفض درجة انصهار الوشاح فوقه. ولهذا يبعد قوس البراكين مئة كيلومتر أو أكثر عن الخندق.', ({ v, s }) => ed(v) === 'ocean' && arcAlive(rate(v), s.myr)),
    task('himal', 'اصنع الهيمالايا', 'اجعل قارتين تصطدمان حتى يتجاوز الارتفاع 5 km.', 'الهند ما زالت تدفع آسيا نحو 5 cm في السنة، وإيفرست يرتفع بضعة مليمترات كل سنة.', ({ r }) => Number(r.mt) > 5),
    task('redsea', 'افتح بحراً', 'في الحدّ المتباعد، اجعل الاتساع يتجاوز 100 km.', 'هكذا وُلد البحر الأحمر: تباعد بدأ قبل نحو 25 مليون سنة ولا يزال يتسع.', ({ v, r }) => ed(v) === 'rift' && Number(r.km) > 100),
    task('dead', 'صدع البحر الميت', 'اختر الحدّ التحويلي بسرعة قريبة من 0.6 cm/سنة واجعل الإزاحة تقارب 105 km.', 'هذه إزاحة صدع البحر الميت الحقيقية: الصفيحة العربية تزحف شمالاً بالنسبة إلى سيناء، والبحر الميت حوض انسحابي بين فرعيه.', ({ v, r }) => ed(v) === 'slide' && Number(r.km) > 95 && Number(r.km) < 125),
  ],
  learn: [
    say('الفكرة', 'الغلاف الصخري ألواح تطفو وتتحرك فوق وشاح لَدِن، بسرعة نمو الأظافر تقريباً.'),
    say('ثلاثة حدود', 'متباعد يصنع قشرة جديدة، ومتقارب يبتلع القديمة، وتحويلي لا يصنع ولا يبتلع لكنه يهزّ الأرض.'),
    say('الدليل', 'فيجنر لاحظ تطابق السواحل والأحافير سنة 1912، ثم كشف قاع المحيط الأطلسي في الخمسينيات أشرطة مغناطيسية متناظرة أثبتت التمدد.'),
    say('الأردن على حدّ', 'صدع البحر الميت التحويلي يمتد من خليج العقبة إلى تركيا، أزاح الجانبين نحو 105 km خلال 18 مليون سنة، وهو سبب زلازل المنطقة وشكل وادي الأردن.'),
  ],
  quiz: [
    ask('أي حدّ يصنع قشرة جديدة؟', 'المتباعد', ['المتقارب', 'التحويلي', 'لا شيء منها'], 'الصهارة تصعد وتتجمد.'),
    ask('أعمق الزلازل تحدث عند…', 'الحدّ المتقارب الغائص', ['الحدّ المتباعد', 'الحدّ التحويلي', 'وسط الصفيحة'], 'على طول الصفيحة الغائصة.'),
    ask('أي حدّ يمثّله صدع البحر الميت؟', 'تحويلي', ['متباعد', 'متقارب', 'لا حدّ'], 'الصفيحتان تتزحلقان.'),
    ask('لماذا ترتفع الهيمالايا؟', 'تصادم قارتين وتثخّن القشرة', ['بركان ضخم', 'تآكل البحر', 'انخفاض الوشاح'], 'الهند مع آسيا.'),
    ask('ما الذي يحرّك الصفائح؟', 'حرارة باطن الأرض وثقل الصفيحة الغائصة', ['دوران الأرض', 'جاذبية القمر', 'الرياح'], 'تيارات الحمل وسحب اللوح.'),
  ],
  note: 'مقطع مبسّط وبمقياس رأسي مبالغ فيه ليظهر التضاريس. المعدلات والأعماق قريبة من القيم الحقيقية.',
});
