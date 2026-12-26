import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { matte, plastic, tissue, woodMat } from '../kit/materials';
import { blobby } from '../kit/lump';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';

const MAX = 240, G2: [string, string, string][] = [['RR', 'أملس نقي RR', ''], ['Rr', 'أملس هجين Rr', ''], ['rr', 'مجعد rr', '']], G1: [string, string, string][] = [['YY', 'أصفر نقي YY', '#e8c33a'], ['Yy', 'أصفر هجين Yy', '#d9c85a'], ['yy', 'أخضر yy', '#6faa3a']];
interface Pea { y: number; r: number; born: number; x: number; z: number; slot: number }
interface S { p: Pea[]; r: () => number; t: number; left: number; n: [number, number, number, number]; key: string }
const kind = (p: { y: number; r: number }) => (p.y ? 0 : 1) + (p.r ? 0 : 2); // yellow round, green round, yellow wrinkled, green wrinkled
const NAME = ['أصفر أملس', 'أخضر أملس', 'أصفر مجعد', 'أخضر مجعد'], big = (g: string) => Number(g[0] === g[0].toUpperCase()) + Number(g[1] === g[1].toUpperCase());
const cross = (a: string, b: string) => { const o: Record<string, number> = {}; for (const x of a) for (const y of b) { const g = x < y ? x + y : y + x; o[g] = (o[g] ?? 0) + 0.25; } return o; };
const pYel = (v: Values) => Object.entries(cross(T(v, 'aY'), T(v, 'bY'))).reduce((s, [g, p]) => s + (g.includes('Y') ? p : 0), 0), pRnd = (v: Values) => (v.two === 'one' ? 1 : Object.entries(cross(T(v, 'aR'), T(v, 'bR'))).reduce((s, [g, p]) => s + (g.includes('R') ? p : 0), 0));
const expect = (v: Values) => { const y = pYel(v), r = pRnd(v); return [y * r, (1 - y) * r, y * (1 - r), (1 - y) * (1 - r)]; };
const chi = (s: S, v: Values) => { const n = s.p.length; if (!n) return 0; return expect(v).reduce((q, e, i) => (e > 0 ? q + (s.n[i] - e * n) ** 2 / (e * n) : q + (s.n[i] ? 99 : 0)), 0); };

function Plant({ x, col, name, wrinkled, wall }: { x: number; col: string; name: string; wrinkled: boolean; wall: number }) {
  const leaf = useGeo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.2, 0.08, 0.18, 0.34, 0, 0.42); s.bezierCurveTo(-0.18, 0.34, -0.2, 0.08, 0, 0); const g = new THREE.ShapeGeometry(s, 12), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.abs(a.getX(i)) * 0.5 - a.getY(i) ** 2 * 0.4); g.computeVertexNormals(); return g; }, []), stem = useGeo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.4) * 0.09, i * 0.26, Math.cos(i * 1.4) * 0.09))), 60, 0.028, 8), []);
  return (
    <group position={[x, 0, -0.6]}>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow material={matte('#b5673a', 0.8)}><cylinderGeometry args={[0.44, 0.32, 0.6, 40]} /></mesh><mesh position={[0, 0.6, 0]} material={matte('#4a3524', 1)}><cylinderGeometry args={[0.4, 0.4, 0.04, 40]} /></mesh><mesh position={[0, 1.6, 0]} material={woodMat()}><cylinderGeometry args={[0.025, 0.025, 2.2, 8]} /></mesh>
      <group position={[0, 0.6, 0]} rotation={[0, 0, Math.sin(wall * 0.9 + x) * 0.015]}><mesh geometry={stem} castShadow material={tissue('#5f8f3a', 0.6)} />{Array.from({ length: 16 }, (_, i) => <mesh key={i} geometry={leaf} position={[Math.sin(i * 0.7) * 0.08, 0.2 + i * 0.115, Math.cos(i * 0.7) * 0.08]} rotation={[0.9, i * 2.2, 0]} scale={0.95 - i * 0.02} castShadow><meshStandardMaterial color="#4f9a3a" roughness={0.55} side={THREE.DoubleSide} /></mesh>)}{[0.9, 1.35, 1.75].map((y, i) => <group key={y} position={[Math.cos(i * 2.2) * 0.24, y, Math.sin(i * 2.2) * 0.24 + 0.1]} rotation={[0, 0, 0.5 - i * 0.5]}><mesh castShadow material={tissue('#7cb84a', 0.45)} scale={[0.35, 1, 0.5]}><capsuleGeometry args={[0.12, 0.34, 8, 18]} /></mesh>{[-0.14, 0, 0.14].map((q) => <mesh key={q} position={[0, q, 0.05]} material={plastic(col, 0.4)}><icosahedronGeometry args={[0.058, wrinkled ? 0 : 3]} /></mesh>)}</group>)}</group>
      <Tag at={[0, 3.15, 0]} tone="gold">{name}</Tag>
    </group>
  );
}
function Scene({ sim }: { sim: Sim<S> }) {
  const wr = useGeo(() => blobby(5, 0.095, 1.5), []), two = sim.v.two === 'two', cols = ['#e8c33a', '#6faa3a'], bx = [-2.4, -0.8, 0.8, 2.4];
  const place = (w: boolean) => (i: number, o: THREE.Object3D, c: THREE.Color) => { const p = sim.s.p[i]; if (!p || (p.r === 0) !== w) { o.scale.setScalar(0); return; } const k = kind(p), t = Math.min(1, (sim.s.t - p.born) * 1.6), n = p.slot, lay = Math.floor(n / 21), q = n % 21, a = q * 2.4, R = Math.sqrt(q) * 0.115; o.position.set(p.x + (bx[k] + Math.cos(a) * R - p.x) * t, 0.13 + lay * 0.13 + Math.sin(t * Math.PI) * 1.4 + (1 - t) * 1.4, -0.4 + (1.35 + Math.sin(a) * R + 0.4) * t); o.rotation.set(i, i * 2, 0); c.set(cols[p.y ? 0 : 1]); };
  const punnett = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const v = sim.v, t2 = v.two === 'two', gam = (Y: string, R: string) => (t2 ? [Y[0] + R[0], Y[0] + R[1], Y[1] + R[0], Y[1] + R[1]] : [Y[0], Y[1]]), A = gam(T(v, 'aY'), T(v, 'aR')), Bb = gam(T(v, 'bY'), T(v, 'bR')), n = A.length, c = Math.min(W, H) / (n + 1), ox = (W - c * (n + 1)) / 2; g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.font = `700 ${c * (t2 ? 0.3 : 0.42)}px monospace`; g.fillStyle = '#16252c'; A.forEach((a, i) => g.fillText(a, ox + (i + 1.5) * c, c * 0.62)); Bb.forEach((b, j) => g.fillText(b, ox + c * 0.5, (j + 1.62) * c)); Bb.forEach((b, j) => A.forEach((a, i) => { const all = a + b, y = all.includes('Y'), r = !t2 || all.includes('R'); g.fillStyle = y ? '#f0d878' : '#a8cf7a'; g.fillRect(ox + (i + 1) * c + 3, (j + 1) * c + 3, c - 6, c - 6); g.fillStyle = y ? '#d8ae1e' : '#5f9a2a'; g.beginPath(); const X = ox + (i + 1.5) * c, Yy = (j + 1.38) * c, R = c * 0.17; for (let q = 0; q <= 24; q++) { const k = (q / 24) * 6.283, d = R * (r ? 1 : 1 + 0.16 * Math.sin(k * 7)); if (q) g.lineTo(X + Math.cos(k) * d, Yy + Math.sin(k) * d); else g.moveTo(X + d, Yy); } g.fill(); g.fillStyle = '#16252c'; const sort = (s: string) => s.split('').sort().join(''), gy = sort(a[0] + b[0]), gr = t2 ? sort(a[1] + b[1]) : ''; g.font = `700 ${c * (t2 ? 0.2 : 0.24)}px monospace`; g.fillText(gy + gr, X, (j + 1.86) * c); g.font = `700 ${c * (t2 ? 0.3 : 0.42)}px monospace`; })); }, [sim]);
  return (
    <group>
      <Bench w={10} d={5.4} />
      <Plant x={-3.5} wall={sim.wall} col={T(sim.v, 'aY').includes('Y') ? cols[0] : cols[1]} wrinkled={two && T(sim.v, 'aR') === 'rr'} name={`الأب الأول ${T(sim.v, 'aY')}${two ? T(sim.v, 'aR') : ''}`} /><Plant x={3.5} wall={sim.wall} col={T(sim.v, 'bY').includes('Y') ? cols[0] : cols[1]} wrinkled={two && T(sim.v, 'bR') === 'rr'} name={`الأب الثاني ${T(sim.v, 'bY')}${two ? T(sim.v, 'bR') : ''}`} />
      <Panel position={[0, 2.35, -1.2]} w={3.4} h={2.7} px={680} every={0.3} draw={punnett} /><Tag at={[0, 3.95, -1.2]}>مربع بانيت</Tag>
      {bx.map((x, k) => (two || k < 2) && <group key={x} position={[x, 0, 1.35]}><mesh castShadow receiveShadow material={plastic('#e9e6dc', 0.3)} position={[0, 0.03, 0]}><cylinderGeometry args={[0.62, 0.55, 0.06, 48]} /></mesh><mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={plastic('#e9e6dc', 0.3)}><torusGeometry args={[0.62, 0.035, 10, 56]} /></mesh><Tag at={[0, 0.0, 0.95]}>{`${NAME[k]}: ${sim.s.n[k]}`}</Tag></group>)}
      <Swarm count={MAX} r={0.09} detail={14} shadow material={plastic('#ffffff', 0.35)} place={place(false)} /><Swarm count={MAX} r={1} geometry={wr} shadow material={matte('#ffffff', 0.6)} place={place(true)} />
    </group>
  );
}
export default defineLab<S>({
  id: 'genetics-lab', subject: 'biology', stage: 'bench', reach: 5, wide: true, timed: true, autoplay: true, speeds: [1, 3],
  title: 'مختبر الوراثة', aim: 'لقّح نباتات البازلاء كما فعل مندل، وقارن ما يتوقعه مربع بانيت بما يخرج فعلاً.',
  params: [pick('two', 'عدد الصفات', [['one', 'اللون فقط'], ['two', 'اللون والشكل']], 'one', { restarts: true }), pick('aY', 'الأب الأول: اللون', G1, 'Yy', { restarts: true }), pick('aR', 'الأب الأول: الشكل', G2.map((g) => [g[0], g[1]]), 'Rr', { restarts: true, show: (v) => v.two === 'two' }), pick('bY', 'الأب الثاني: اللون', G1, 'YY', { restarts: true }), pick('bR', 'الأب الثاني: الشكل', G2.map((g) => [g[0], g[1]]), 'Rr', { restarts: true, show: (v) => v.two === 'two' }), rng('k', 'بذور في كل مرة', 1, 40, 1, 16)],
  readings: [rd('n', 'مجموع البذور', '', 0), rd('yel', 'الأصفر', '%', 1), rd('ex', 'المتوقع أصفر', '%', 0), rd('ratio', 'النسبة الناتجة'), rd('exr', 'النسبة المتوقعة'), rd('chi', 'مقدار الاختلاف χ²', '', 2)],
  init: () => ({ p: [], r: dice(Date.now() % 100003), t: 0, left: 0, n: [0, 0, 0, 0], key: '' }),
  step: (s, v, dt) => { s.t += dt; if (s.left > 0 && s.p.length < MAX) { s.left -= dt * 22; const last = s.p[s.p.length - 1]; if (!last || s.t - last.born > 0.045) { const g = (a: string) => a[s.r() < 0.5 ? 0 : 1], y = g(T(v, 'aY')) + g(T(v, 'bY')), r = v.two === 'two' ? g(T(v, 'aR')) + g(T(v, 'bR')) : 'RR', p = { y: y.includes('Y') ? 1 : 0, r: r.includes('R') ? 1 : 0, born: s.t, x: s.p.length % 2 ? 3.3 : -3.3, z: 0, slot: 0 }, k = kind(p); p.slot = s.n[k]++; s.p.push(p); } } },
  read: (s, v) => { const n = s.p.length, e = expect(v), low = Math.min(...e.filter((q) => q > 0)), f = (l: number[]) => `\u2066${l.map((q) => (Number.isInteger(q) ? q : q.toFixed(1))).join(' : ')}\u2069`, idx = v.two === 'two' ? [0, 2, 1, 3] : [0, 1], sm = Math.min(...idx.map((i) => s.n[i]).filter((q) => q > 0)); return { n, yel: n ? (100 * (s.n[0] + s.n[2])) / n : 0, ex: 100 * pYel(v), ratio: n ? f(idx.map((i) => Math.round((10 * s.n[i]) / sm) / 10)) : '—', exr: f(idx.map((i) => Math.round((10 * e[i]) / low) / 10)), chi: chi(s, v), dev: n ? Math.abs((100 * (s.n[0] + s.n[2])) / n - 100 * pYel(v)) : 0, cross: `${v.aY} × ${v.bY}` }; },
  action: { label: () => 'لقّح واجمع البذور', run: (s, v) => { s.left = Math.max(0, s.left) + N(v, 'k') * 1.05; const want = N(v, 'k'); s.left = want * 22 * 0.05; } },
  Scene,
  views: [cam('المشهد كامل', [0, 4.0, 9.0], [0, 1.4, 0]), cam('الأطباق', [0, 3.0, 4.6], [0, 0.1, 1.2]), cam('مربع بانيت', [0, 2.5, 3.6], [0, 2.3, -1.2])],
  record: ['cross', 'n', 'yel', 'ex', 'chi'],
  graphs: [{ title: 'كلما زاد العدد اقتربنا من المتوقع', x: 'n', y: 'dev', xLabel: 'عدد البذور', yLabel: 'البعد عن المتوقع (%)' }],
  missions: [
    task('three', '3 إلى 1', 'لقّح أبوين هجينين Yy واجمع 100 بذرة على الأقل.', 'ربع البذور أخضر مع أن الأبوين أصفران. الصفة المتنحية كانت مختبئة ولم تضع.', ({ s, v }) => v.aY === 'Yy' && v.bY === 'Yy' && s.p.length >= 100),
    task('test', 'اكشف الهجين', 'لقّح نباتاً أصفر هجيناً مع أخضر، واجمع 40 بذرة.', 'نصف أصفر ونصف أخضر: دليل أن الأصفر يحمل جيناً أخضر. يسمى التلقيح الاختباري.', ({ s, v }) => ((v.aY === 'Yy' && v.bY === 'yy') || (v.aY === 'yy' && v.bY === 'Yy')) && s.p.length >= 40),
    task('nine', '9 : 3 : 3 : 1', 'بصفتين معاً، لقّح هجينين في الصفتين واجمع 160 بذرة.', 'توزعت الصفتان كل على حدة. هذا قانون التوزيع المستقل.', ({ s, v }) => v.two === 'two' && v.aY === 'Yy' && v.bY === 'Yy' && v.aR === 'Rr' && v.bR === 'Rr' && s.p.length >= 160),
  ],
  learn: [
    say('جينان لكل صفة', 'واحد من كل أب. السائد يظهر ولو كان وحده، والمتنحي يظهر إذا اجتمع اثنان.'),
    say('الطراز الجيني والشكلي', 'Yy وYY كلاهما أصفر، لكنهما مختلفان فيما يورثانه.'),
    say('مربع بانيت', 'يعطي الاحتمالات، والطبيعة ترمي النرد في كل بذرة.', 'P = عدد المربعات ÷ الكل'),
    say('مندل', 'عدّ نحو 7300 بذرة ليصل إلى نسبة 6022 أصفر إلى 2001 أخضر. الأعداد الكبيرة هي سر اكتشافه.'),
    say('في حياتنا', 'فحص ما قبل الزواج في الأردن إلزامي، ويكشف حاملي الثلاسيميا. إذا حمل الأبوان الجين كان احتمال إصابة كل طفل 25%.'),
  ],
  quiz: [
    ask('Yy × Yy. ما احتمال بذرة خضراء؟', '25%', ['50%', '75%', 'صفر'], 'yy مربع واحد من أربعة.'),
    ask('أبوان أخضران yy. ماذا يكون الأبناء؟', 'كلهم خضر', ['كلهم صفر', 'نصفهم أصفر', 'ربعهم أصفر'], 'لا يوجد جين Y.'),
    ask('أبوان حاملان للثلاسيميا أنجبا طفلاً سليماً. ما احتمال إصابة الطفل التالي؟', '25%', ['0%', '50%', '100%'], 'كل حمل مستقل عن الذي قبله.'),
    ask('كيف نعرف أن نباتاً أصفر هجين؟', 'نلقّحه مع أخضر', ['نزن بذوره', 'ننظر إلى زهرته', 'لا يمكن'], 'التلقيح الاختباري.'),
    ask('زرعت 4 بذور من هجينين فخرجت كلها صفراء. هل أخطأ القانون؟', 'لا، العينة صغيرة', ['نعم', 'الجين اختفى', 'البذور فاسدة'], 'احتمال ذلك نحو 32%.'),
  ],
});
