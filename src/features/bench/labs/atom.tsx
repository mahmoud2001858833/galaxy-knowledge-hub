import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Panel, Swarm, Tag } from '../kit/props';
import { glow, plastic } from '../kit/materials';
import { ask, B, cam, dice, flip, N, rd, rng, say, task } from '../kit/short';
import { binding, ELEMENTS, shells } from '../models/chem';

interface S { pos: Float32Array; t: number; n: number }
const MAX = 72, R = [1.35, 2.05, 2.7, 3.3], CUP = ['#e2553d', '#e0a526', '#3f9fe0', '#6fbf6a'];
const stable = (v: Values) => N(v, 'p') === 0 ? false : ELEMENTS[N(v, 'p') - 1][3].includes(N(v, 'n')), charge = (v: Values) => N(v, 'p') - N(v, 'e');
const isP = (i: number, p: number, n: number) => { const a = p + n; return Math.floor(((i + 1) * p) / a) > Math.floor((i * p) / a); };

function Scene({ sim }: { sim: Sim<S> }) {
  const cloud = useMemo(() => { const r = dice(6); return Array.from({ length: 900 }, () => { const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u), k = Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()); return [Math.cos(a) * w, u, Math.sin(a) * w, k, r()]; }); }, []);
  const table = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = '#0a1218'; g.fillRect(0, 0, W, H); const cw = W / 18.4, ch = H / 4.5; for (let z = 1; z <= 30; z++) { let r = 0, c = 0; if (z === 1) c = 0; else if (z === 2) c = 17; else if (z <= 10) { r = 1; c = z <= 4 ? z - 3 : z + 7; } else if (z <= 18) { r = 2; c = z <= 12 ? z - 11 : z - 1; } else { r = 3; c = z - 19; } const on = z === N(sim.v, 'p'), noble = [2, 10, 18].includes(z), metal = c < 12 && z > 1; g.fillStyle = on ? '#ffc94a' : noble ? '#3d3a68' : metal ? '#23465a' : '#2f5a48'; g.fillRect(6 + c * cw, 6 + r * ch, cw - 4, ch - 5); g.fillStyle = on ? '#16252c' : '#dfe9ee'; g.textAlign = 'center'; g.font = `700 ${ch * 0.42}px monospace`; g.fillText(ELEMENTS[z - 1][0], 4 + (c + 0.5) * cw, 6 + (r + 0.68) * ch); g.font = `600 ${ch * 0.2}px monospace`; g.fillText(String(z), 4 + (c + 0.5) * cw, 6 + (r + 0.24) * ch); } }, [sim]);
  const p = N(sim.v, 'p'), n = N(sim.v, 'n'), sh = shells(N(sim.v, 'e')), ele = p ? ELEMENTS[p - 1] : null;
  return (
    <group>
      <Swarm count={MAX} r={0.175} detail={22} material={plastic('#ffffff', 0.32)} place={(i, o, c) => { if (i >= p + n) { o.scale.setScalar(0); return; } const j = stable(sim.v) || p + n < 2 ? 0 : 0.03; o.position.set(sim.s.pos[i * 3] + Math.sin(sim.wall * 31 + i) * j, sim.s.pos[i * 3 + 1] + Math.cos(sim.wall * 27 + i * 2) * j, sim.s.pos[i * 3 + 2]); c.set(isP(i, p, n) ? '#e2432f' : '#8fa0aa'); }} />
      {!B(sim.v, 'cloud') && R.map((r, k) => <group key={r} rotation={[0.5 + k * 0.5, k * 0.7, 0.2 * k]} visible={k < sh.length}><LiveRibbon max={97} width={0.014} color={CUP[k]} opacity={0.6} fill={(a) => { if (k >= shells(N(sim.v, 'e')).length) return 0; for (let i = 0; i <= 96; i++) { const q = (i / 96) * 6.2832; a[i * 3] = Math.cos(q) * r; a[i * 3 + 1] = 0; a[i * 3 + 2] = Math.sin(q) * r; } return 97; }} /><Swarm count={18} r={0.085} detail={16} material={glow(CUP[k], 2.2)} place={(i, o) => { const c = shells(N(sim.v, 'e'))[k] ?? 0; if (i >= c) { o.scale.setScalar(0); return; } const q = (i / c) * 6.283 + sim.s.t * (1.5 / (k + 1)); o.position.set(Math.cos(q) * r, 0, Math.sin(q) * r); }} /></group>)}
      {B(sim.v, 'cloud') && <Swarm count={900} r={0.02} detail={5} material={glow('#ffffff', 1.5)} place={(i, o, c) => { const e = N(sim.v, 'e'); if (!e) { o.scale.setScalar(0); return; } const s = shells(e); let q = cloud[i][4] * e, k = 0; while (k < s.length - 1 && q >= s[k]) q -= s[k++]; const r = R[k] * (1 + cloud[i][3] * 0.13); o.position.set(cloud[i][0] * r, cloud[i][1] * r, cloud[i][2] * r); c.set(CUP[k]); }} />}
      <Panel position={[0, 4.55, -2.2]} w={7.6} h={1.9} px={1100} every={0.2} draw={table} />
      <Tag at={[0, -1.15 - Math.cbrt(p + n) * 0.1, 0]} tone={charge(sim.v) ? 'red' : 'gold'}>{ele ? `${ele[1]}-${p + n}${charge(sim.v) ? ` أيون ${Math.abs(charge(sim.v))}${charge(sim.v) > 0 ? '+' : '−'}` : ''}` : 'لا نواة بعد'}</Tag>
      {ele && !stable(sim.v) && <Tag at={[1.3, 1.0, 0]} tone="red">نواة غير مستقرة</Tag>}
    </group>
  );
}
export default defineLab<S>({
  id: 'build-atom', subject: 'chemistry', stage: 'dark', reach: 5.5, wide: true, timed: true, autoplay: true, speeds: [0.5, 1, 3],
  title: 'ابنِ ذرة', aim: 'أضف بروتونات ونيوترونات وإلكترونات، واكتشف ما الذي يحدد العنصر والنظير والأيون.',
  params: [rng('p', 'البروتونات', 0, 30, 1, 6), rng('n', 'النيوترونات', 0, 40, 1, 6), rng('e', 'الإلكترونات', 0, 30, 1, 6), flip('cloud', 'سحابة إلكترونية بدل المدارات', false, { hint: 'أقرب إلى الحقيقة: الإلكترون احتمال موزّع لا كرة تدور.' })],
  readings: [rd('sym', 'الرمز'), rd('A', 'العدد الكتلي', '', 0), rd('q', 'الشحنة'), rd('conf', 'توزيع الأغلفة'), rd('valence', 'إلكترونات الغلاف الأخير', '', 0), rd('ok', 'النواة'), rd('be', 'طاقة الربط للنوية', 'MeV')],
  init: () => { const r = dice(3); return { pos: new Float32Array(MAX * 3).map(() => (r() - 0.5) * 2), t: 0, n: 0 }; },
  step: (s, v, dt) => {
    s.t += dt; const n = N(v, 'p') + N(v, 'n'), x = s.pos; if (n > s.n) for (let i = s.n; i < n; i++) { const a = i * 2.4; x[i * 3] = Math.cos(a) * 2.6; x[i * 3 + 1] = Math.sin(i * 1.7) * 2; x[i * 3 + 2] = Math.sin(a) * 2.6; } s.n = n;
    for (let k = 0; k < 4; k++) { for (let i = 0; i < n * 3; i++) x[i] *= 0.955; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = x[i * 3] - x[j * 3], dy = x[i * 3 + 1] - x[j * 3 + 1], dz = x[i * 3 + 2] - x[j * 3 + 2], d = Math.hypot(dx, dy, dz) || 0.01; if (d < 0.3) { const q = ((0.3 - d) / d) * 0.5; x[i * 3] += dx * q; x[i * 3 + 1] += dy * q; x[i * 3 + 2] += dz * q; x[j * 3] -= dx * q; x[j * 3 + 1] -= dy * q; x[j * 3 + 2] -= dz * q; } } }
  },
  read: (_, v) => { const p = N(v, 'p'), n = N(v, 'n'), q = charge(v), sh = shells(N(v, 'e')), A = p + n; return { sym: p ? ELEMENTS[p - 1][0] : '—', A, q: q > 0 ? `+${q}` : q < 0 ? `−${-q}` : 'متعادلة', conf: sh.length ? `\u2066${sh.join(', ')}\u2069` : '—', valence: sh[sh.length - 1] ?? 0, ok: !p ? '—' : stable(v) ? 'مستقرة' : 'غير مستقرة', be: A > 1 ? binding(p, n) / A : 0, p, n }; },
  Scene,
  views: [cam('الذرة كاملة', [0, 2.2, 10.6], [0, 1.2, 0]), cam('النواة', [0.6, 0.6, 2.8], [0, 0, 0]), cam('الجدول الدوري', [0, 4.4, 5.2], [0, 4.4, -2.2])],
  record: ['sym', 'p', 'n', 'q', 'be'],
  graphs: [{ title: 'طاقة ربط النوية', x: 'A', y: 'be', xLabel: 'العدد الكتلي', yLabel: 'MeV', xRange: [2, 70], yRange: [0, 9.5], theory: (A) => { const Z = Math.round(A / 2.08); return A < 4 ? null : (15.75 * A - 17.8 * A ** (2 / 3) - (0.711 * Z * (Z - 1)) / A ** (1 / 3) - (23.7 * (A - 2 * Z) ** 2) / A) / A; } }],
  missions: [
    task('salt', 'أيون الصوديوم', 'اصنع أيون Na⁺ بنواة مستقرة.', 'فقد إلكترونه الوحيد في الغلاف الأخير فصار توزيعه كالنيون. لهذا يتحد الصوديوم مع الكلور بسهولة.', ({ v }) => N(v, 'p') === 11 && N(v, 'n') === 12 && N(v, 'e') === 10),
    task('c14', 'كربون الآثار', 'اصنع ذرة كربون-14 متعادلة.', 'العنصر نفسه بنيوترونين إضافيين. نواته غير مستقرة، وبها نؤرّخ الآثار.', ({ v }) => N(v, 'p') === 6 && N(v, 'n') === 8 && N(v, 'e') === 6),
    task('noble', 'غاز نبيل', 'اصنع ذرة أرغون متعادلة مستقرة.', 'غلافها الأخير ممتلئ بثمانية، فلا تكاد تتفاعل مع شيء.', ({ v }) => N(v, 'p') === 18 && N(v, 'e') === 18 && stable(v)),
    task('iron', 'الأشد ترابطاً', 'ابحث عن نواة طاقة ربطها للنوية أكبر من 8.75 MeV.', 'الحديد والنيكل في القمة. ما قبلهما يعطي طاقة بالاندماج، وما بعدهما بالانشطار.', ({ v, r }) => Number(r.be) > 8.75 && stable(v)),
  ],
  learn: [
    say('من يحدد العنصر؟', 'عدد البروتونات وحده. أضف بروتوناً إلى الكربون يصير نيتروجيناً.'),
    say('النظائر', 'ذرات العنصر نفسه بأعداد نيوترونات مختلفة. كيمياؤها واحدة وكتلها مختلفة.', 'A = Z + N'),
    say('الأيونات', 'فقد إلكترونات يعطي شحنة موجبة، وكسبها يعطي سالبة.', 'q = Z − e'),
    say('الأغلفة', 'يتسع الأول لاثنين والثاني لثمانية. إلكترونات الغلاف الأخير تقرر كيف يتفاعل العنصر.'),
    say('معظم الذرة فراغ', 'لو كانت النواة كرة زجاجية في وسط ملعب لكانت الإلكترونات عند المدرجات.'),
  ],
  quiz: [
    ask('ذرة فيها 8 بروتونات و10 نيوترونات. ما هي؟', 'أكسجين-18', ['نيون-18', 'أكسجين-10', 'أرغون-18'], 'العنصر من عدد البروتونات، والكتلي مجموعهما.'),
    ask('كم إلكتروناً في أيون O²⁻؟', '10', ['8', '6', '16'], 'كسب إلكترونين.'),
    ask('ما الذي يختلف بين الكربون-12 والكربون-14؟', 'عدد النيوترونات', ['عدد البروتونات', 'عدد الإلكترونات', 'الرمز'], 'نظيران.'),
    ask('ما توزيع إلكترونات المغنيسيوم (12)؟', '2 ، 8 ، 2', ['2 ، 10', '8 ، 4', '2 ، 2 ، 8'], 'يميل إلى فقد الاثنين الأخيرين.'),
    ask('أين تتركز كتلة الذرة؟', 'في النواة', ['في الإلكترونات', 'موزعة بالتساوي', 'في الغلاف الأخير'], 'أكثر من 99.9%.'),
  ],
  note: 'النواة مكبّرة نحو عشرة آلاف مرة بالنسبة إلى الأغلفة.',
});
