import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, membrane, plastic, tissue } from '../kit/materials';
import { ask, cam, N, pick, rd, rng, say, task } from '../kit/short';

interface S { p: number; hold: boolean; seen: Set<string>; kinds: Set<string> }
type P3 = [number, number, number];
const MIT = [['الطور البيني', 0.18], ['التمهيدي', 0.36], ['الاستوائي', 0.52], ['الانفصالي', 0.72], ['النهائي وانقسام السيتوبلازم', 1.001]] as const;
const MEI = [['الطور البيني', 0.1], ['التمهيدي الأول: العبور', 0.24], ['الاستوائي الأول', 0.34], ['الانفصالي الأول', 0.46], ['النهائي الأول', 0.54], ['الاستوائي الثاني', 0.68], ['الانفصالي الثاني', 0.82], ['النهائي الثاني', 1.001]] as const;
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mit = (v: Values) => v.kind === 'mitosis', phase = (s: S, v: Values) => (mit(v) ? MIT : MEI).find((q) => s.p < q[1])![0];
/** Four chromosomes: pair 0 long, pair 1 short; `m` 0 from the mother, 1 from the father. Two chromatids each. */
const CHR = [[0, 0], [0, 1], [1, 0], [1, 1]] as const, LONG = [0.62, 0.38], SCAT: P3[] = [[-0.7, 0.45, 0.3], [0.55, -0.5, -0.35], [0.45, 0.6, 0.3], [-0.5, -0.45, -0.2]], LOOK = ['#e2503f', '#3a86e0'];
/** Where chromatid `t` of chromosome `c` is, how far it is turned, and how condensed it is. */
function pose(p: number, c: number, t: number, meiosis: boolean): { at: P3; turn: number; k: number } {
  const s = SCAT[c], sgn = t ? 1 : -1, off = 0.075 * sgn; let k: number, x: number, y: number, z: number, turn = 0;
  if (!meiosis) { k = sm(0.14, 0.32, p) * (1 - sm(0.86, 1, p)); const line = sm(0.36, 0.46, p), pull = sm(0.53, 0.72, p), Y = (c - 1.5) * 0.52; x = mix(s[0], 0, line) + off + sgn * pull * 1.35; y = mix(s[1], Y, line) * mix(1, 0.7, pull); z = s[2] * (1 - line); turn = sgn * 0.75 * pull; }
  else { k = sm(0.06, 0.18, p) * (1 - sm(0.9, 1, p)); const [pair, mum] = CHR[c], side = mum === (pair ? 1 : 0) ? 1 : -1, meet = sm(0.12, 0.2, p), line = sm(0.24, 0.32, p), one = sm(0.35, 0.47, p), l2 = sm(0.56, 0.66, p), two = sm(0.69, 0.82, p), Y = pair ? -0.42 : 0.42; x = mix(mix(s[0], pair ? 0.3 : -0.3, meet), 0, line) + side * mix(0.17, 1.35, one) * Math.max(meet, line) + off * (1 - l2 * 0.4); y = mix(mix(s[1], Y, meet), Y, line) * mix(1, 0.8, one) + 0; z = mix(s[2], 0, meet); const d = sgn * two * 0.95; y = mix(y, d === 0 ? y : 0, two) + d; x += off * -l2 * 0.4 + (pair ? 0.22 : -0.22) * l2 * 0.9; turn = mix(0, Math.PI / 2, l2) * 1 + sgn * 0 * two; }
  return { at: [x, y, z], turn, k };
}
/** Cell bodies as [centre, radius] while the cytoplasm pinches. */
function cells(p: number, meiosis: boolean): [P3, number][] { if (!meiosis) { const d = sm(0.74, 0.96, p); return d <= 0 ? [[[0, 0, 0], 1.75]] : [[[-1.38 * mix(0.35, 1, d), 0, 0], mix(1.68, 1.32, d)], [[1.38 * mix(0.35, 1, d), 0, 0], mix(1.68, 1.32, d)]]; } const a = sm(0.45, 0.56, p), b = sm(0.8, 0.96, p); if (a <= 0) return [[[0, 0, 0], 1.75]]; const X = 1.4 * mix(0.35, 1, a), R = mix(1.68, 1.35, a); if (b <= 0) return [[[-X, 0, 0], R], [[X, 0, 0], R]]; const Y = 0.98 * mix(0.35, 1, b), r = mix(1.32, 0.95, b); return [[[-X, -Y, 0], r], [[-X, Y, 0], r], [[X, -Y, 0], r], [[X, Y, 0], r]]; }

function Chromatid({ sim, c, t }: { sim: Sim<S>; c: number; t: number }) {
  const g = useRef<THREE.Group>(null), arm = useRef<THREE.Group>(null), [pair, mum] = CHR[c], L = LONG[pair], geo = useGeo(() => { const b = 0.07 * (t ? 1 : -1); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(b * 1.8, -L, 0), new THREE.Vector3(b * 0.9, -L * 0.45, 0.03), new THREE.Vector3(-b * 0.35, 0, 0), new THREE.Vector3(b * 0.9, L * 0.45, -0.03), new THREE.Vector3(b * 1.8, L, 0)]), 40, 0.085, 14); }, [L, t]);
  useFrame(() => { const m = !mit(sim.v), q = pose(sim.s.p, c, t, m); if (!g.current) return; g.current.position.set(...q.at); g.current.rotation.z = q.turn; g.current.scale.set(0.35 + 0.65 * q.k, 0.35 + 0.65 * q.k, 0.35 + 0.65 * q.k); g.current.visible = q.k > 0.03 && !(sim.s.p < 0.12 && t === 1 && q.k < 0.02); if (arm.current) arm.current.visible = m && sim.s.p > 0.2 && t === (mum ? 0 : 1); });
  const other = LOOK[1 - mum];
  return <group ref={g}><mesh geometry={geo} castShadow material={tissue(LOOK[mum], 0.35)} /><mesh position={[-0.02 * (t ? 1 : -1), 0, 0]} material={plastic('#f4e6c8', 0.4)}><sphereGeometry args={[0.095, 18, 12]} /></mesh><group ref={arm}><mesh position={[0.125 * (t ? 1 : -1), -L * 0.86, 0]} rotation={[0, 0, 0.22 * (t ? 1 : -1)]} material={tissue(other, 0.35)}><capsuleGeometry args={[0.093, L * 0.22, 8, 16]} /></mesh></group></group>;
}
function Scene({ sim }: { sim: Sim<S> }) {
  const body = useRef<(THREE.Mesh | null)[]>([]), nuc = useRef<(THREE.Mesh | null)[]>([]), dots = useMemo(() => Array.from({ length: 90 }, (_, i) => { const u = 1 - (2 * (i + 0.5)) / 90, a = i * 2.4, w = Math.sqrt(1 - u * u), r = 0.55 + ((i * 7) % 10) / 24; return [Math.cos(a) * w * r, u * r, Math.sin(a) * w * r]; }), []);
  useFrame(() => { const p = sim.s.p, m = !mit(sim.v), cs = cells(p, m); body.current.forEach((b, i) => { if (!b) return; const q = cs[i]; b.visible = !!q; if (q) { b.position.set(...q[0]); const w = 1 + Math.sin(sim.wall * 1.3 + i) * 0.008; b.scale.set(q[1] * w, q[1] / w, q[1]); } }); const open = m ? p < 0.2 || p > 0.93 : p < 0.3 || p > 0.88, fade = m ? 1 - sm(0.12, 0.2, p) + sm(0.92, 1, p) : 1 - sm(0.2, 0.32, p) + sm(0.87, 0.98, p); nuc.current.forEach((b, i) => { if (!b) return; const q = cs[i]; b.visible = !!q && open; if (q) { b.position.set(...q[0]); b.scale.setScalar(q[1] * 0.55 * Math.max(0.01, fade)); } }); });
  const loose = useMemo(() => Array.from({ length: 4 }, (_, i) => { const pts: number[] = []; for (let k = 0; k <= 80; k++) { const a = k * 0.42 + i * 1.7; pts.push(Math.cos(a) * Math.sin(k * 0.19 + i) * 0.72, Math.sin(a * 0.8 + i) * 0.7 * Math.cos(k * 0.13), Math.sin(a) * Math.cos(k * 0.23 + i) * 0.7); } return pts; }), []);
  const dna = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const m = !mit(sim.v), at = (p: number) => (m ? (p < 0.03 ? 2 : p < 0.09 ? 2 + ((p - 0.03) / 0.06) * 2 : p < 0.5 ? 4 : p < 0.88 ? 2 : 1) : p < 0.05 ? 2 : p < 0.15 ? 2 + ((p - 0.05) / 0.1) * 2 : p < 0.9 ? 4 : 2), X = (p: number) => W * (0.08 + 0.89 * p), Y = (q: number) => H * (0.84 - 0.18 * q); g.fillStyle = '#0a1218'; g.fillRect(0, 0, W, H); g.strokeStyle = '#26363f'; g.beginPath(); for (const q of [1, 2, 4]) { g.moveTo(X(0), Y(q)); g.lineTo(X(1), Y(q)); } g.stroke(); g.strokeStyle = '#ffd27a'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 200; i++) { const p = i / 200; if (i) g.lineTo(X(p), Y(at(p))); else g.moveTo(X(p), Y(at(p))); } g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(sim.s.p), Y(at(sim.s.p)), 8, 0, 7); g.fill(); g.fillStyle = '#b9ccd4'; g.font = `700 ${H * 0.1}px monospace`; for (const q of [1, 2, 4]) g.fillText(`${q}C`, 4, Y(q) + 7); }, [sim]);
  const spindle = () => { const p = sim.s.p, m = !mit(sim.v); return m ? sm(0.22, 0.3, p) * (1 - sm(0.46, 0.52, p)) : sm(0.32, 0.42, p) * (1 - sm(0.74, 0.84, p)); };
  return (
    <group>
      {[0, 1, 2, 3].map((i) => <group key={i}><mesh ref={(m) => { body.current[i] = m; }} material={membrane('#7fd0c0', 0.13, 0.75)} renderOrder={6}><sphereGeometry args={[1, 64, 44]} /></mesh><mesh ref={(m) => { nuc.current[i] = m; }} material={membrane('#b79be0', 0.2, 0.6)} renderOrder={4}><sphereGeometry args={[1, 48, 32]} /></mesh></group>)}
      {CHR.flatMap((_, c) => [0, 1].map((t) => <Chromatid key={`${c}${t}`} sim={sim} c={c} t={t} />))}
      {loose.map((q, i) => <LiveRibbon key={i} max={81} width={0.035} color={LOOK[CHR[i][1]]} fill={(a) => { const p = sim.s.p, m = !mit(sim.v), f = m ? 1 - sm(0.06, 0.16, p) : 1 - sm(0.14, 0.28, p); if (f <= 0.02) return 0; for (let k = 0; k < q.length; k++) a[k] = q[k] * (0.75 + f * 0.25); return 81; }} />)}
      {Array.from({ length: 16 }, (_, i) => <LiveRibbon key={i} max={20} width={0.014} additive color="#a8f0c8" opacity={0.7} fill={(a) => { const k = spindle(); if (k < 0.05) return 0; const s = i % 2 ? 1 : -1, c = (i >> 1) % 4, t = i >> 3, q = pose(sim.s.p, c, t, !mit(sim.v)).at; for (let j = 0; j < 20; j++) { const u = (j / 19) * k, bow = Math.sin((j / 19) * Math.PI) * (((i >> 1) % 4) - 1.5) * 0.18; a[j * 3] = mix(s * 1.55, q[0], u); a[j * 3 + 1] = mix(0, q[1], u) + bow; a[j * 3 + 2] = mix(0, q[2], u) + bow * 0.5; } return 20; }} />)}
      <Swarm count={2} r={0.1} detail={16} material={glow('#a8f0c8', 1.4)} place={(i, o) => { o.position.set(i ? 1.55 : -1.55, 0, 0); o.scale.setScalar(spindle()); }} />
      <Swarm count={90} r={0.05} detail={8} material={tissue('#d99a4a', 0.5)} place={(i, o) => { const cs = cells(sim.s.p, !mit(sim.v)), q = cs[i % cs.length], d = dots[i]; o.position.set(q[0][0] + d[0] * q[1] * 1.02, q[0][1] + d[1] * q[1] * 1.02, q[0][2] + d[2] * q[1]); o.scale.set(1.5, 0.8, 0.8); o.rotation.set(i, i * 2, i * 3); }} />
      <Panel position={[0, 3.2, -1.8]} w={5.2} h={1.3} px={820} every={0.08} draw={dna} /><Tag at={[0, 4.05, -1.8]}>كمية الحمض النووي في الخلية</Tag><Tag at={[0, -2.1, 0]} tone="gold">{phase(sim.s, sim.v)}</Tag>
    </group>
  );
}
const count = (s: S, v: Values) => (mit(v) ? (s.p < 0.55 ? 4 : s.p < 0.9 ? 8 : 4) : s.p < 0.5 ? 4 : s.p < 0.7 ? 2 : s.p < 0.88 ? 4 : 2);
export default defineLab<S>({
  id: 'cell-division', subject: 'biology', stage: 'micro', reach: 5, wide: true, timed: true, autoplay: true, speeds: [0.25, 0.5, 1, 2],
  title: 'انقسام الخلية', aim: 'تتبّع أربعة كروموسومات في الانقسام المتساوي والمنصف، واكتشف لماذا تختلف عن إخوتك.',
  params: [pick('kind', 'نوع الانقسام', [['mitosis', 'المتساوي'], ['meiosis', 'المنصف']], 'mitosis', { restarts: true }), rng('go', 'انتقل إلى نسبة من الانقسام', 0, 100, 1, 0, '%', { hint: 'اسحبه لتذهب إلى أي طور، ثم أوقف الزمن.' })],
  readings: [rd('phase', 'الطور'), rd('chr', 'كروموسومات في الخلية', '', 0), rd('cells', 'عدد الخلايا', '', 0), rd('same', 'الخلايا الناتجة'), rd('pct', 'التقدّم', '%', 0)],
  init: () => ({ p: 0, hold: false, seen: new Set(), kinds: new Set() }),
  step: (s, v, dt) => { const g = N(v, 'go') / 100; if ((s as S & { g?: number }).g !== undefined && (s as S & { g?: number }).g !== g) s.p = g; (s as S & { g?: number }).g = g; s.p = Math.min(1, s.p + dt / (mit(v) ? 26 : 38)); s.seen.add(`${v.kind}:${phase(s, v)}`); if (s.p >= 0.999) s.kinds.add(String(v.kind)); },
  read: (s, v) => ({ phase: phase(s, v), chr: count(s, v), cells: cells(s.p, !mit(v)).length, same: mit(v) ? 'مطابقة للأم' : 'مختلفة عن الأم وعن بعضها', pct: s.p * 100, kind: mit(v) ? 'متساوٍ' : 'منصف' }),
  action: { label: () => 'أعد الانقسام من بدايته', run: (s) => { s.p = 0; } },
  Scene,
  views: [cam('الخلية كاملة', [0, 1.0, 9.0], [0, 0.7, 0]), cam('الكروموسومات', [0.4, 0.5, 4.0], [0, 0, 0]), cam('من الجانب', [6.6, 1.4, 4.2], [0, 0.2, 0])],
  record: ['kind', 'phase', 'chr', 'cells'],
  missions: [
    task('meta', 'صف واحد', 'أوقف الزمن في الطور الاستوائي من الانقسام المتساوي.', 'تصطف الكروموسومات في الوسط لتأخذ كل خلية نسخة كاملة. الخطأ هنا قد يسبب خللاً في العدد.', ({ s, v, running }) => mit(v) && !running && phase(s, v) === 'الاستوائي'),
    task('two', 'نسختان', 'أتمّ الانقسام المتساوي حتى تظهر خليتان.', 'أربعة كروموسومات في كل خلية كما في الأم. هكذا يلتئم جرحك وتطول عظامك.', ({ s, v }) => mit(v) && s.p >= 0.999),
    task('cross', 'تبادل القطع', 'أوقف الانقسام المنصف في التمهيدي الأول ولاحظ أطراف الكروموسومات المتبادلة.', 'العبور يخلط صفات الجد والجدة على كروموسوم واحد جديد.', ({ s, v, running }) => !mit(v) && !running && s.p > 0.2 && s.p < 0.24),
    task('four', 'أربع خلايا', 'أتمّ الانقسام المنصف وقارن العدد في كل خلية.', 'اثنان فقط بدل أربعة. حين يلتقي المشيجان يعود العدد كاملاً.', ({ s, v }) => !mit(v) && s.p >= 0.999),
  ],
  learn: [
    say('لماذا تنقسم الخلايا؟', 'للنمو وتعويض التالف. يصنع جسمك ملايين خلايا الدم الحمراء كل ثانية.'),
    say('الانقسام المتساوي', 'خلية واحدة تعطي خليتين مطابقتين.', '2n → 2n + 2n'),
    say('الانقسام المنصف', 'انقسامان متتاليان لإنتاج الأمشاج، كل مشيج بنصف العدد.', '2n → 4 × n'),
    say('مصدر التنوع', 'العبور وتوزيع الأزواج عشوائياً يعطيان في الإنسان أكثر من 8 ملايين توليفة قبل حساب العبور.', '2²³ ≈ 8.4 مليون'),
    say('عندما يختل النظام', 'السرطان انقسام متساوٍ بلا توقف، ومتلازمة داون سببها كروموسوم زائد من خطأ في المنصف.'),
  ],
  quiz: [
    ask('خلية فيها 46 كروموسوماً انقسمت انقساماً منصفاً. كم في كل مشيج؟', '23', ['46', '92', '12'], 'النصف.'),
    ask('في أي طور تصطف الكروموسومات وسط الخلية؟', 'الاستوائي', ['التمهيدي', 'الانفصالي', 'النهائي'], 'على خط الاستواء.'),
    ask('أين يحدث الانقسام المتساوي؟', 'في الجلد', ['في تكوين البويضات فقط', 'في تكوين الحيوانات المنوية فقط', 'لا يحدث في الإنسان'], 'وفي معظم خلايا الجسم.'),
    ask('متى تتضاعف مادة DNA؟', 'في الطور البيني', ['في الطور النهائي', 'في الاستوائي', 'بعد الانقسام'], 'قبل أن يبدأ الانقسام.'),
    ask('ما فائدة العبور؟', 'زيادة التنوع الوراثي', ['إصلاح الجدار', 'تقليل حجم الخلية', 'إنتاج الطاقة'], 'تتبادل الكروموسومات المتماثلة قطعاً.'),
  ],
  note: 'رُسمت أربعة كروموسومات فقط للتوضيح، وفي خلية الإنسان 46. الأحمر من الأم والأزرق من الأب.',
});
