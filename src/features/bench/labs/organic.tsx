import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Panel, Swarm, Tag } from '../kit/props';
import { matte, plastic } from '../kit/materials';
import { ask, B, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';
import { atomsOf, boil, FAMILY, molar, type Family } from '../models/chem';

type V = [number, number, number];
interface Atom { e: string; p: V } interface Mol { at: Atom[]; bo: [number, number, number][] }
const COL: Record<string, string> = { C: '#343c41', H: '#f2f2ee', O: '#e2402f', N: '#3a62d8', Cl: '#4fbf5a' }, RAD: Record<string, number> = { C: 0.17, H: 0.11, O: 0.16, N: 0.16, Cl: 0.2 }, VDW: Record<string, number> = { C: 1.7, H: 1.2, O: 1.52, N: 1.55, Cl: 1.75 }, U = 0.42;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The missing bond directions around an atom that already has some (tetrahedral geometry). */
function rest(have: V[], n: number): V[] { if (!have.length) return ([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]] as V[]).map(unit).slice(0, n); if (have.length === 1) { const a = unit(have[0]), u = unit(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(a, u); return [0, 1, 2].slice(0, n).map((k) => { const q = (k * 2 * Math.PI) / 3 + Math.PI / 6; return add(add([-a[0] / 3, -a[1] / 3, -a[2] / 3], u, 0.943 * Math.cos(q)), w, 0.943 * Math.sin(q)); }); } const m = unit(add(unit(have[0]), unit(have[1]))), k = unit(cross(have[0], have[1])); return ([add([-m[0] * 0.577, -m[1] * 0.577, -m[2] * 0.577], k, 0.816), add([-m[0] * 0.577, -m[1] * 0.577, -m[2] * 0.577], k, -0.816)] as V[]).slice(0, n); }
function build(f: Family, n: number): Mol {
  const at: Atom[] = [], bo: Mol['bo'] = [], put = (e: string, p: V, to: number, order = 1) => { at.push({ e, p }); if (to >= 0) bo.push([to, at.length - 1, order]); return at.length - 1; }, dx = 1.54 * Math.sin((112 * Math.PI) / 360), dy = 1.54 * Math.cos((112 * Math.PI) / 360);
  for (let i = 0; i < n; i++) put('C', [i * dx, i % 2 ? dy : 0, 0], i - 1, f === 'alkene' && i === 1 ? 2 : 1);
  const end = n - 1, nb = (i: number) => bo.filter((b) => b[0] === i || b[1] === i).map((b) => sub(at[b[0] === i ? b[1] : b[0]].p, at[i].p));
  if (f === 'acid') { const a = nb(end)[0], back = a ? unit(a) : ([-1, 0, 0] as V), side: V = Math.abs(back[1]) > 0.1 ? unit([0.3, back[1] > 0 ? -1 : 1, 0]) : [0.5, 0.866, 0]; const o1 = unit(add([-back[0] * 0.5, -back[1] * 0.5, 0], [side[0], side[1], 0], 0.866)), o2 = unit([-(back[0] + o1[0]), -(back[1] + o1[1]), 0]); put('O', add(at[end].p, o1, 1.21), end, 2); const O = put('O', add(at[end].p, o2, 1.34), end); put('H', add(at[O].p, unit(add(o2, [o1[0], o1[1], 0], 1.1)), 0.97), O); }
  else if (f !== 'alkane' && f !== 'alkene') { const d = rest(nb(end), 1)[0] ?? ([1, 0, 0] as V), e = f === 'alcohol' ? 'O' : f === 'amine' ? 'N' : 'Cl', x = put(e, add(at[end].p, d, e === 'Cl' ? 1.78 : 1.45), end); if (e !== 'Cl') rest([sub(at[end].p, at[x].p)], e === 'O' ? 1 : 2).forEach((q) => put('H', add(at[x].p, q, 0.98), x)); }
  for (let i = 0; i < n; i++) { const used = bo.filter((b) => b[0] === i || b[1] === i).reduce((s, b) => s + b[2], 0), need = 4 - used, have = nb(i); if (need <= 0) continue; const flat = f === 'alkene' && i < 2; let d: V[]; if (flat) { const D = unit(have[i ? 0 : 0]), pd: V = [-D[1], D[0], 0]; d = have.length === 1 ? [unit(add([-D[0] * 0.5, -D[1] * 0.5, 0], pd, 0.866)), unit(add([-D[0] * 0.5, -D[1] * 0.5, 0], pd, -0.866))] : [unit([-(unit(have[0])[0] + unit(have[1])[0]), -(unit(have[0])[1] + unit(have[1])[1]), 0])]; } else d = rest(have, need); d.slice(0, need).forEach((q) => put('H', add(at[i].p, q, 1.09), i)); }
  const c = at.reduce((s, a) => add(s, a.p), [0, 0, 0] as V); at.forEach((a) => (a.p = add(a.p, c, -1 / at.length))); return { at, bo };
}
const nOf = (v: Values) => Math.max(FAMILY[T(v, 'f') as Family][1], N(v, 'n'));
const ROOT = ['ميث', 'إيث', 'بروب', 'بيوت', 'بنت', 'هكس', 'هبت', 'أوكت'], nameOf = (f: Family, n: number) => { const r = ROOT[n - 1]; return f === 'alkane' ? `${r}ان` : f === 'alkene' ? `${r}ين` : f === 'alcohol' ? `${r}انول` : f === 'acid' ? `حمض ${r}انويك` : f === 'amine' ? `${r}يل أمين` : `كلورو${r}ان`; };
const COMMON: Record<string, string> = { alkane1: 'الغاز الطبيعي', alkane3: 'أسطوانة الغاز مع البيوتان', alkane4: 'ولاعة', alkane8: 'مكوّن في البنزين', alkene2: 'ينضج الثمار ويُصنع منه البولي إيثيلين', alcohol1: 'سام، لا يُشرب', alcohol2: 'معقّم اليدين', acid1: 'لسعة النمل', acid2: 'الخل', acid4: 'رائحة الزبدة الفاسدة', chloride1: 'صناعة السيليكون' };
const SUB = '₀₁₂₃₄₅₆₇₈₉', sb = (n: number) => (n < 2 ? '' : String(n).split('').map((c) => SUB[Number(c)]).join('')), formula = (f: Family, n: number) => { const a = atomsOf(f, n); return `C${sb(a.C)}H${sb(a.H)}${a.N ? 'N' : ''}${a.O ? `O${sb(a.O)}` : ''}${a.Cl ? 'Cl' : ''}`; };
interface S { t: number }

function Scene({ sim }: { sim: Sim<S> }) {
  const f = T(sim.v, 'f') as Family, n = nOf(sim.v), m = useMemo(() => build(f, n), [f, n]), full = B(sim.v, 'space'), spin = sim.wall * 0.25;
  const sticks = useMemo(() => m.bo.flatMap(([i, j, o]) => (o === 1 ? [0] : [-0.13, 0.13]).map((s) => [i, j, s] as V)), [m]), a = useMemo(() => new THREE.Vector3(), []), b = useMemo(() => new THREE.Vector3(), []), up = useMemo(() => new THREE.Vector3(0, 1, 0), []), scale = Math.min(1, 4.6 / (n + 1.6)) * 1.1;
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { const X = (q: number) => W * (0.12 + (0.84 * (q - 1)) / 7), Y = (t: number) => H * (0.86 - (0.78 * (t + 170)) / 420); g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d5cfbf'; g.lineWidth = 1; g.beginPath(); for (let t = -100; t <= 200; t += 100) { g.moveTo(X(1), Y(t)); g.lineTo(X(8), Y(t)); } g.stroke(); g.fillStyle = 'rgba(63,143,224,.16)'; g.fillRect(X(1), Y(37), X(8) - X(1), Y(10) - Y(37)); const c: Record<Family, string> = { alkane: '#6b7b84', alkene: '#2f9a6a', alcohol: '#e2553d', acid: '#a8324a', amine: '#3a62d8', chloride: '#4fae5a' }; (Object.keys(FAMILY) as Family[]).forEach((k) => { g.strokeStyle = c[k]; g.lineWidth = k === T(sim.v, 'f') ? 6 : 2; g.globalAlpha = k === T(sim.v, 'f') ? 1 : 0.5; g.beginPath(); let on = false; for (let q = 1; q <= 8; q++) { const t = boil(k, q); if (t === null) continue; if (on) g.lineTo(X(q), Y(t)); else g.moveTo(X(q), Y(t)); on = true; } g.stroke(); }); g.globalAlpha = 1; const t = boil(T(sim.v, 'f') as Family, nOf(sim.v)); if (t !== null) { g.fillStyle = '#16252c'; g.beginPath(); g.arc(X(nOf(sim.v)), Y(t), 9, 0, 7); g.fill(); } g.fillStyle = '#16252c'; g.font = `700 ${H * 0.058}px monospace`; g.textAlign = 'center'; for (let q = 1; q <= 8; q++) g.fillText(String(q), X(q), H * 0.95); g.textAlign = 'left'; for (let q = -100; q <= 200; q += 100) g.fillText(`${q}°`, 4, Y(q) + 6); }, [sim]);
  const place = (i: number, o: THREE.Object3D, c: THREE.Color, big: boolean) => { const q = m.at[i]; if (!q) { o.scale.setScalar(0); return; } a.set(q.p[0], q.p[1], q.p[2]).multiplyScalar(U * 1.35 * scale).applyAxisAngle(up, spin); o.position.copy(a); o.scale.setScalar((big ? VDW[q.e] * U * 1.35 : RAD[q.e] * 1.5) * scale); c.set(COL[q.e]); };
  return (
    <group>
      <Bench w={11} d={5} />
      <group position={[-1.75, 2.1, 0.3]}>
        <Swarm count={34} r={1} detail={26} material={plastic('#ffffff', 0.28)} place={(i, o, c) => place(i, o, c, full)} />
        <Swarm count={42} r={1} detail={10} geometry={useMemo(() => new THREE.CylinderGeometry(0.055, 0.055, 1, 14), [])} material={matte('#c9c6bb', 0.45)} place={(i, o) => { const q = sticks[i]; if (!q || full) { o.scale.setScalar(0); return; } const k = U * 1.35 * scale; a.set(...m.at[q[0]].p).multiplyScalar(k); b.set(...m.at[q[1]].p).multiplyScalar(k); const d = b.clone().sub(a), w = new THREE.Vector3(-d.y, d.x, 0).normalize().multiplyScalar(q[2] * k * 1.1); o.position.copy(a).add(b).multiplyScalar(0.5).add(w).applyAxisAngle(up, spin); const L = d.length(); o.quaternion.setFromUnitVectors(up, d.normalize().applyAxisAngle(up, spin)); o.scale.set(scale, L, scale); }} />
        <Tag at={[0, 1.55, 0]} tone="gold">{`${nameOf(f, n)}  ${formula(f, n)}`}</Tag>{COMMON[`${f}${n}`] && <Tag at={[0, -1.35, 0]}>{COMMON[`${f}${n}`]}</Tag>}
      </group>
      <Panel position={[2.4, 1.95, -0.6]} rotation={[0, -0.24, 0]} w={3.7} h={2.5} px={780} every={0.2} draw={plot} /><Tag at={[2.4, 3.5, -0.6]}>درجة الغليان مع عدد ذرات الكربون</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'organic-chemistry', subject: 'chemistry', stage: 'bench', reach: 5, wide: true, timed: true, autoplay: true, speeds: [1],
  title: 'الكيمياء العضوية', aim: 'ركّب جزيئات من سلسلة كربون ومجموعة وظيفية، وشاهد كيف تغيّر المجموعة كل شيء.',
  params: [pick('f', 'العائلة', (Object.keys(FAMILY) as Family[]).map((k) => [k, FAMILY[k][0]]), 'alkane'), rng('n', 'عدد ذرات الكربون', 1, 8, 1, 3), flip('space', 'الحجم الحقيقي للذرات', false), rng('T', 'حرارة الغرفة', -100, 200, 5, 25, '°C')],
  readings: [rd('name', 'الاسم'), rd('form', 'الصيغة'), rd('M', 'الكتلة المولية', 'g/mol', 2), rd('bp', 'درجة الغليان', '°C', 1), rd('state', 'حالته عند هذه الحرارة'), rd('group', 'المجموعة الوظيفية'), rd('water', 'الذوبان في الماء')],
  init: () => ({ t: 0 }), step: (s, _, dt) => { s.t += dt; },
  read: (_, v) => { const f = T(v, 'f') as Family, n = nOf(v), b = boil(f, n); return { name: nameOf(f, n), form: formula(f, n), M: molar(atomsOf(f, n)), bp: b ?? '—', state: b !== null && N(v, 'T') > b ? 'غاز' : 'سائل أو صلب', group: FAMILY[f][3], water: f === 'alkane' || f === 'alkene' || f === 'chloride' ? 'ضعيف' : n <= 3 ? 'تام' : n <= 5 ? 'جزئي' : 'ضعيف', n, fam: FAMILY[f][0] }; },
  Scene,
  views: [cam('المشهد كامل', [0.2, 3.0, 9.2], [0.2, 1.8, 0]), cam('الجزيء', [-1.7, 2.5, 4.6], [-1.75, 2.1, 0.3]), cam('المنحنى', [2.0, 2.2, 4.4], [2.4, 1.95, -0.6])],
  record: ['fam', 'name', 'n', 'M', 'bp'],
  graphs: [{ title: 'درجة الغليان مع طول السلسلة', x: 'n', y: 'bp', xLabel: 'عدد ذرات الكربون', yLabel: '°C' }],
  missions: [
    task('gas', 'غاز المطبخ', 'ابنِ البروبان.', 'ثلاث ذرات كربون وثماني هيدروجين. يغلي عند −42 °C، ولهذا يبقى في الأسطوانة سائلاً تحت الضغط.', ({ v, rows }) => v.f === 'alkane' && nOf(v) === 3 && rows.length > 0),
    task('gel', 'معقّم اليدين', 'ابنِ الإيثانول.', 'مجموعة OH واحدة رفعت درجة الغليان من −89 إلى 78 °C لأنها تكوّن روابط هيدروجينية.', ({ v }) => v.f === 'alcohol' && nOf(v) === 2),
    task('same', 'كتلة واحدة وغليان مختلف', 'سجّل البروبان (44) والإيثانول (46): كتلتان متقاربتان وفرق كبير في الغليان.', 'الكتلة ليست كل شيء. الترابط بين الجزيئات هو الحاسم.', ({ rows }) => rows.some((r) => r.name === 'بروبان') && rows.some((r) => r.name === 'إيثانول')),
    task('acid', 'حمض المطبخ', 'ابنِ حمض الخل.', 'اسمه النظامي حمض الإيثانويك، ومجموعته −COOH تعطي الحموضة.', ({ v }) => v.f === 'acid' && nOf(v) === 2),
  ],
  learn: [
    say('لماذا الكربون؟', 'يكوّن أربع روابط قوية ويرتبط بنفسه في سلاسل وحلقات بلا حد. نعرف منه ملايين المركبات.'),
    say('الألكانات', 'روابط أحادية فقط، ولا تتفاعل بسهولة إلا بالاحتراق.', 'CₙH₂ₙ₊₂'),
    say('المجموعة الوظيفية', 'ذرات قليلة على السلسلة تحدد سلوك الجزيء: يذوب في الماء أم لا، حمضي أم لا، ماذا تكون رائحته.'),
    say('السلسلة الأطول', 'تماس أكثر بين الجزيئات يعني تجاذباً أكبر ودرجة غليان أعلى. هكذا تُفصل مكونات النفط في برج التقطير.'),
  ],
  quiz: [
    ask('ما صيغة البيوتان؟', 'C₄H₁₀', ['C₄H₈', 'C₃H₈', 'C₄H₄'], '2×4 + 2 = 10.'),
    ask('أي مركب يذوب تماماً في الماء؟', 'الإيثانول', ['الأوكتان', 'الهكسان', 'البيوتان'], 'مجموعة OH تكوّن روابط هيدروجينية مع الماء.'),
    ask('ما الذي يميّز الألكين؟', 'رابطة ثنائية بين ذرتي كربون', ['مجموعة OH', 'ذرة كلور', 'حلقة'], 'لذلك يتفاعل بالإضافة.'),
    ask('أي هذه درجة غليانه أعلى؟', 'الأوكتان', ['الميثان', 'البروبان', 'البنتان'], 'أطول سلسلة.'),
    ask('كم رابطة يكوّن الكربون؟', '4', ['2', '3', '6'], 'له أربعة إلكترونات تكافؤ.'),
  ],
});
