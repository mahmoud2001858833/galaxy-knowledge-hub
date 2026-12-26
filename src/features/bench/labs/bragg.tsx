import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Meter, Panel, Projector, Swarm, Tag } from '../kit/props';
import { matte, metal, plastic } from '../kit/materials';
import { ask, cam, N, pick, rd, rng, say, T, task } from '../kit/short';
import { CRYSTALS, peaks, scan, type Crystal } from '../models/cosmos';

interface S { ps: ReturnType<typeof peaks>; got: Float32Array; go: boolean; key: string }
const RD = 2.5, Y = 1.15, key = (v: Values) => `${v.x}${v.lam}`;
const near = (s: S, two: number) => s.ps.find((p) => Math.abs(p.two - two) < 0.45 && p.I > 1.5);

function Scene({ sim }: { sim: Sim<S> }) {
  const arm = useRef<THREE.Group>(null), src = useRef<THREE.Group>(null), xtal = useRef<THREE.Group>(null), type = CRYSTALS[T(sim.v, 'x') as Crystal][2];
  const atoms = useMemo(() => { const out: number[][] = [], base = type === 'bcc' ? [[0, 0, 0], [0.5, 0.5, 0.5]] : [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]; for (let i = -1; i < 2; i++) for (let j = -1; j < 1; j++) for (let k = -1; k < 2; k++) for (const [n, b] of base.entries()) { out.push([i + b[0], j + b[1], k + b[2], n && type === 'bcc' ? 0 : 0]); if (type === 'dia') out.push([i + b[0] + 0.25, j + b[1] + 0.25, k + b[2] + 0.25, 0]); if (sim.v.x === 'nacl') out.push([i + b[0] + 0.5, j + b[1], k + b[2], 1]); } return out; }, [type, sim.v.x]);
  const col = { nacl: '#5fae6a', si: '#8d9aa8', cu: '#c87a4a', fe: '#9aa3a8', unknown: '#c4ccd2' }[T(sim.v, 'x') as Crystal];
  useFrame(() => { const t = (N(sim.v, 'two') / 2) * (Math.PI / 180); if (arm.current) arm.current.rotation.z = t; if (src.current) src.current.rotation.z = -t; if (xtal.current) xtal.current.rotation.y = Math.sin(sim.wall * 0.2) * 0.15; });
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    const X = (t: number) => W * (0.06 + (0.9 * (t - 10)) / 130), Yy = (q: number) => H * (0.86 - (0.74 * q) / 110); g.fillStyle = '#0a1218'; g.fillRect(0, 0, W, H); g.strokeStyle = '#22333c'; g.beginPath(); for (let t = 20; t <= 140; t += 20) { g.moveTo(X(t), Yy(0)); g.lineTo(X(t), Yy(108)); } g.stroke();
    g.strokeStyle = '#7fe0ff'; g.lineWidth = 3; g.beginPath(); let on = false; sim.s.got.forEach((q, i) => { if (q < 0) { on = false; return; } const x = X(10 + i * 0.25), y = Yy(q); if (on) g.lineTo(x, y); else g.moveTo(x, y); on = true; }); g.stroke(); g.fillStyle = '#ffd27a'; g.font = `700 ${H * 0.055}px monospace`; g.textAlign = 'center'; for (const p of sim.s.ps) if (p.two < 140 && p.I > 8 && sim.s.got[Math.round((p.two - 10) / 0.25)] >= 0) g.fillText(p.hkl, X(p.two), Yy(p.I) - 10);
    g.fillStyle = '#b9ccd4'; for (let t = 20; t <= 140; t += 20) g.fillText(`${t}°`, X(t), H * 0.95); const two = N(sim.v, 'two'); g.strokeStyle = '#e0482a'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(two), Yy(0)); g.lineTo(X(two), Yy(106)); g.stroke();
  }, [sim]);
  const beam = (a: number, k: () => number, c: string, off: number) => <LiveRibbon key={`${a}${off}`} max={60} width={0.022} additive color={() => new THREE.Color(c).multiplyScalar(k())} fill={(p) => { const t = (N(sim.v, 'two') / 2) * (Math.PI / 180), s = a, dy = off * 0.09, lam = N(sim.v, 'lam') * 0.13; for (let i = 0; i < 60; i++) { const r = 0.12 + (i / 59) * (RD - 0.5), w = Math.sin(((s < 0 ? -r : r) / lam) * 6.283 * 0.5 - sim.wall * 9) * 0.035, c0 = Math.cos(t), s0 = Math.sin(t); p[i * 3] = s * r * c0 - s * w * s0 * -1; p[i * 3 + 1] = Y + dy + r * s0 + w * c0; p[i * 3 + 2] = 0; } return 60; }} />;
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[-1.6, 0, 0]}>
        <mesh position={[0, Y, -0.55]} rotation={[Math.PI / 2, 0, 0]} castShadow material={metal('#39464d', 0.45)}><cylinderGeometry args={[0.55, 0.55, 0.25, 48]} /></mesh><mesh position={[0, 0.5, -0.65]} castShadow material={plastic('#24323a')}><boxGeometry args={[1, 1, 0.5]} /></mesh>
        <mesh position={[0, Y, -0.5]} material={metal('#c9a75a', 0.35)}><torusGeometry args={[RD, 0.03, 10, 120, Math.PI]} /></mesh>
        {Array.from({ length: 19 }, (_, i) => (i * Math.PI) / 18).map((a) => <mesh key={a} position={[Math.cos(a) * (RD + 0.08), Y + Math.sin(a) * (RD + 0.08), -0.5]} rotation={[0, 0, a]} material={matte('#e9e4d4')}><boxGeometry args={[0.12, 0.018, 0.03]} /></mesh>)}
        <group ref={xtal} position={[0, Y - 0.17, 0]}><Swarm count={atoms.length} r={0.075} detail={14} material={matte('#ffffff', 0.3)} place={(i, o, c) => { const p = atoms[i]; if (!p) { o.scale.setScalar(0); return; } const k = 0.055 * CRYSTALS[T(sim.v, 'x') as Crystal][1]; o.position.set(p[0] * k, p[1] * k + 0.1, p[2] * k); c.set(p[3] ? '#c9b6e8' : col); if (p[3]) o.scale.setScalar(0.7); }} /></group>
        <group ref={src} position={[0, Y, 0]}><group position={[-RD + 0.1, 0, 0]}><Projector len={0.9} r={0.2} foot={0} color="#3d2a2a" /></group><mesh position={[-RD / 2, 0, -0.4]} material={metal('#8f999d', 0.4)}><boxGeometry args={[RD, 0.09, 0.06]} /></mesh></group>
        <group ref={arm} position={[0, Y, 0]}><mesh position={[RD / 2, 0, -0.4]} material={metal('#8f999d', 0.4)}><boxGeometry args={[RD, 0.09, 0.06]} /></mesh><mesh position={[RD + 0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={plastic('#2f7f78', 0.4)}><cylinderGeometry args={[0.2, 0.2, 0.6, 32]} /></mesh></group>
        {[0, -1].map((o) => beam(-1, () => 0.9, '#9fd0ff', o))}{[0, -1].map((o) => beam(1, () => 0.06 + Math.min(1, scan(sim.s.ps, N(sim.v, 'two')) / 60), '#9fd0ff', o))}
        <Tag at={[-1.0, 3.0, 0]}>أنبوب الأشعة السينية</Tag><Tag at={[0, 0.72, 0.6]} tone="gold">{CRYSTALS[T(sim.v, 'x') as Crystal][0]}</Tag>
      </group>
      <Panel position={[2.75, 1.85, -0.5]} rotation={[0, -0.28, 0]} w={3.2} h={2.2} px={720} every={0.1} draw={plot} /><Tag at={[2.75, 3.25, -0.5]}>شدة الأشعة مع الزاوية 2θ</Tag>
      <Meter position={[1.35, 0, 1.6]} lines={() => [scan(sim.s.ps, N(sim.v, 'two')).toFixed(1), 'شدة الكاشف']} />
    </group>
  );
}
export default defineLab<S>({
  id: 'xray-diffraction', subject: 'physics', stage: 'dark', reach: 5, wide: true, timed: true, speeds: [0.5, 1, 3],
  title: 'حيود الأشعة السينية', aim: 'أسقط أشعة سينية على بلورة، ومن زوايا القمم احسب المسافة بين ذراتها.',
  params: [
    pick('x', 'العيّنة (مسحوق بلوري)', (Object.keys(CRYSTALS) as Crystal[]).map((k) => [k, CRYSTALS[k][0]]), 'nacl', { restarts: true }), rng('two', 'زاوية الكاشف 2θ', 10, 140, 0.25, 20, '°', { digits: 2 }),
    rng('lam', 'الطول الموجي', 0.7, 2.3, 0.01, 1.54, 'Å', { restarts: true, hint: 'مصدر النحاس المعتاد 1.54 Å.' }),
  ],
  readings: [rd('I', 'الشدة', '%', 1), rd('th', 'زاوية السقوط θ', '°', 2), rd('d', 'المسافة d من قانون براغ', 'Å', 3), rd('hkl', 'المستويات'), rd('a', 'طول الخلية المحسوب', 'Å', 3)],
  init: (v) => ({ ps: peaks(T(v, 'x') as Crystal, N(v, 'lam')), got: new Float32Array(521).fill(-1), go: false, key: key(v) }),
  step: (s, v, dt) => { if (s.go) { const to = Math.min(140, N(v, 'two') + dt * 9), from = N(v, 'two'); for (let t = from; t <= to; t += 0.25) s.got[Math.round((t - 10) / 0.25)] = scan(s.ps, t) + (Math.sin(t * 91.7) + 1) * 0.7; (v as Record<string, number>).two = Math.round(to * 100) / 100; if (to >= 140) s.go = false; } else s.got[Math.round((N(v, 'two') - 10) / 0.25)] = scan(s.ps, N(v, 'two')); },
  read: (s, v) => { const two = N(v, 'two'), th = two / 2, d = N(v, 'lam') / (2 * Math.sin((th * Math.PI) / 180)), p = near(s, two), q = p ? Math.sqrt([...p.hkl].reduce((m, c) => m + Number(c) ** 2, 0)) : 0; return { I: scan(s.ps, two), th, d, hkl: p ? p.hkl : '—', a: p ? d * q : '—', s2: Math.sin((th * Math.PI) / 180) ** 2, sum: q * q }; },
  action: { label: (s) => (s.go ? 'أوقف المسح' : 'امسح الزوايا تلقائياً'), run: (s) => { s.go = !s.go; } },
  Scene,
  views: [cam('الجهاز كامل', [0.2, 3.4, 9.2], [0.3, 1.6, 0]), cam('البلورة', [-1.3, 1.9, 2.8], [-1.6, 1.15, 0]), cam('المخطط', [2.2, 2.2, 4.2], [2.75, 1.8, -0.5])],
  record: ['x', 'two', 'I', 'd', 'hkl', 'a'],
  graphs: [{ title: 'مربع جيب الزاوية مع h²+k²+l²', x: 'sum', y: 's2', xLabel: 'h² + k² + l²', yLabel: 'sin²θ', theory: (x, v) => (N(v, 'lam') ** 2 * x) / (4 * CRYSTALS[T(v, 'x') as Crystal][1] ** 2) }],
  missions: [
    task('peak', 'أقوى قمة', 'مع ملح الطعام ضع الكاشف على أقوى قمة (شدة فوق 90%).', 'عند 31.7° تتفق الموجات المنعكسة من المستويات المتتالية فيقوّي بعضها بعضاً.', ({ r, v, s }) => v.x === 'nacl' && !s.go && Number(r.I) > 90),
    task('three', 'ثلاث قمم', 'سجّل ثلاث قمم للبلورة نفسها وقارن طول الخلية المحسوب.', 'خرج الرقم نفسه من قمم مختلفة، وهذا ما يؤكد التركيب.', ({ rows }) => { const m = new Map<string, Set<unknown>>(); rows.forEach((q) => { if (q.hkl !== '—') m.set(String(q.x), (m.get(String(q.x)) ?? new Set()).add(q.hkl)); }); return [...m.values()].some((q) => q.size >= 3); }),
    task('who', 'المجهول', 'امسح العيّنة المجهولة وسجّل قمة منها. طول خليتها يدلّك على اسمها: الألمنيوم 4.05، والذهب 4.08، والرصاص 4.95.', 'الألمنيوم. بهذه الطريقة تعرّفت مركبة على سطح المريخ إلى معادن تربته.', ({ rows }) => rows.some((q) => q.x === 'unknown' && typeof q.a === 'number' && Math.abs(q.a - 4.05) < 0.02)),
  ],
  learn: [
    say('لماذا الأشعة السينية؟', 'طول موجتها قريب من المسافة بين الذرات، نحو 0.1 نانومتر، فتعمل البلورة كمحزوز حيود طبيعي.'),
    say('قانون براغ', 'الشعاع المنعكس من المستوى الأعمق يقطع مسافة إضافية. إذا ساوت عدداً صحيحاً من الأطوال الموجية ظهرت قمة.', 'n λ = 2 d sin θ'),
    say('بصمة كل مادة', 'مواقع القمم تعطي أبعاد الخلية، وشدتها تعطي مواقع الذرات داخلها.', 'd = a / √(h² + k² + l²)'),
    say('صورة غيّرت العلم', 'صورة حيود التقطها ريموند غوسلينغ في مختبر روزالند فرانكلين سنة 1952 كانت دليلاً حاسماً على أن الحمض النووي لولب مزدوج.'),
  ],
  quiz: [
    ask('ماذا يحدث للزاوية إذا قلّت المسافة بين المستويات؟', 'تزداد', ['تنقص', 'لا تتغيّر', 'تصير صفراً'], 'sin θ = λ/2d.'),
    ask('لماذا لا نستعمل الضوء المرئي؟', 'طوله الموجي أكبر من المسافة بين الذرات بآلاف المرات', ['لأنه خطر', 'لأنه بطيء', 'لأنه لا ينعكس'], 'لا يمكن أن يتحقق شرط براغ.'),
    ask('λ = 1.54 Å وθ = 30°. كم d؟', '1.54 Å', ['0.77 Å', '3.08 Å', '2.67 Å'], 'd = 1.54 ÷ (2 × 0.5).'),
    ask('ماذا يعطي الزجاج بدل القمم الحادة؟', 'حدبة عريضة', ['قمماً أكثر', 'لا يعطي شيئاً أبداً', 'خطوطاً ملوّنة'], 'ذراته غير منتظمة على مدى بعيد.'),
    ask('أي اكتشاف ساعد فيه حيود الأشعة السينية؟', 'تركيب الحمض النووي', ['الجاذبية', 'الكهرباء', 'البنسلين'], 'صورة غوسلينغ وفرانكلين.'),
  ],
  note: 'الذرات مكبّرة نحو مليار مرة. الشدات محسوبة بمعادلات مبسطة تكفي لترتيب القمم.',
});
