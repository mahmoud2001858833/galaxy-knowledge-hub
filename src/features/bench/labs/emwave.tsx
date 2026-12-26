import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveLine, LiveRibbon, Meter, Panel, Swarm, Tag } from '../kit/props';
import { glow, membrane, metal } from '../kit/materials';
import { ask, B, cam, flip, lightHex, N, rd, rng, say, task } from '../kit/short';

const BANDS = [['راديو', 3e9], ['ميكروويف', 3e11], ['تحت الحمراء', 4e14], ['ضوء مرئي', 7.9e14], ['فوق البنفسجية', 3e16], ['أشعة سينية', 3e19], ['أشعة غاما', 1e30]] as const;
const f = (v: Values) => 10 ** N(v, 'logf'), band = (q: number) => BANDS.find((b) => q < b[1])![0], nm = (v: Values) => 2.998e17 / f(v), D = Math.PI / 180;
const tint = (v: Values) => { const l = nm(v); return l >= 380 && l <= 750 ? lightHex(l) : l > 750 ? '#ff7a4d' : '#b99bff'; };
interface S { t: number }
/** Amplitude and direction of E after each filter that is in the beam. */
const chain = (v: Values) => { const out: [number, number, number][] = [[-5.6, 1, N(v, 'pol') * D]]; let [, A, a] = out[0]; if (B(v, 'p1')) { A *= Math.cos(N(v, 'a1') * D - a); a = N(v, 'a1') * D; out.push([-0.9, A, a]); } if (B(v, 'p2')) { A *= Math.cos(N(v, 'a2') * D - a); a = N(v, 'a2') * D; out.push([2.2, A, a]); } return out; };
const wl = (v: Values) => 2.6 - (N(v, 'logf') - 6) * 0.115, NP = 420;

function Filter({ x, a, name }: { x: number; a: () => number; name: string }) {
  const g = useRef<THREE.Group>(null); useFrame(() => { if (g.current) g.current.rotation.x = -a(); });
  return <group position={[x, 0, 0]}><group ref={g}><mesh rotation={[0, Math.PI / 2, 0]} castShadow material={metal('#c9a75a', 0.3)}><torusGeometry args={[1.45, 0.08, 16, 80]} /></mesh><mesh rotation={[0, Math.PI / 2, 0]} material={membrane('#8fa9b8', 0.22, 0.3)}><circleGeometry args={[1.42, 60]} /></mesh>{Array.from({ length: 15 }, (_, i) => (i - 7) * 0.18).map((z) => <mesh key={z} position={[0, 0, z]} material={metal('#d8dde0', 0.3)}><boxGeometry args={[0.015, 2 * Math.sqrt(Math.max(0, 1.42 ** 2 - z * z)), 0.018]} /></mesh>)}<mesh position={[0, 1.62, 0]} material={glow('#ffb347', 2)}><sphereGeometry args={[0.07, 16, 12]} /></mesh></group><Tag at={[0, 1.95, 0]} tone="gold">{name}</Tag></group>;
}
function Scene({ sim }: { sim: Sim<S> }) {
  const E = (x: number): [number, number] => { const c = chain(sim.v); let s = c[0]; for (const q of c) if (x >= q[0]) s = q; return [s[1] * Math.sin((2 * Math.PI * x) / wl(sim.v) - sim.s.t * 3.2) * 1.15, s[2]]; };
  const fill = (mag: boolean) => (p: Float32Array) => { for (let i = 0; i < NP; i++) { const x = -5.6 + (i / (NP - 1)) * 11.2, [e, a] = E(x), b = mag ? a + Math.PI / 2 : a; p[i * 3] = x; p[i * 3 + 1] = e * Math.cos(b) * (mag ? 0.72 : 1); p[i * 3 + 2] = e * Math.sin(b) * (mag ? 0.72 : 1); } return NP; };
  const spec = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = '#0a1218'; g.fillRect(0, 0, W, H); const X = (l: number) => W * (0.03 + (0.94 * (l - 5)) / 16); let last = 5; const cols = ['#5a3a2a', '#7a4a2a', '#a83a2a', '', '#6a4ac0', '#3a6ac0', '#2a9a7a']; BANDS.forEach((b, i) => { const l = Math.min(21, Math.log10(b[1])); if (cols[i]) { g.fillStyle = cols[i]; g.fillRect(X(last), H * 0.42, X(l) - X(last) - 1, H * 0.3); } last = l; }); for (let i = 0; i < 40; i++) { const l = Math.log10(4e14) + (i / 40) * (Math.log10(7.9e14) - Math.log10(4e14)); g.fillStyle = lightHex(2.998e17 / 10 ** l); g.fillRect(X(l), H * 0.36, (X(14.9) - X(14.6)) / 40 + 1, H * 0.42); } g.fillStyle = '#b9ccd4'; g.font = `700 ${H * 0.13}px monospace`; g.textAlign = 'center'; for (let l = 6; l <= 20; l += 2) g.fillText(`10^${l}`, X(l), H * 0.94); const x = X(N(sim.v, 'logf')); g.fillStyle = '#ffd27a'; g.beginPath(); g.moveTo(x, H * 0.36); g.lineTo(x - 12, H * 0.14); g.lineTo(x + 12, H * 0.14); g.fill(); g.fillRect(x - 1.5, H * 0.3, 3, H * 0.44); }, [sim]);
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} material={metal('#8f999d', 0.4)}><cylinderGeometry args={[0.012, 0.012, 11.4, 8]} /></mesh>
      {B(sim.v, 'mag') && <><LiveRibbon max={NP} width={0.045} color="#4aa3ff" additive fill={fill(true)} /><Swarm count={70} r={0.016} detail={6} material={glow('#4aa3ff', 0.7)} place={(i, o) => { const x = -5.5 + i * 0.16, [e, a] = E(x), b = a + Math.PI / 2; o.position.set(x, (e * Math.cos(b) * 0.72) / 2, (e * Math.sin(b) * 0.72) / 2); o.rotation.set(b, 0, 0); o.scale.set(0.5, Math.max(0.01, (Math.abs(e) * 0.72) / 0.032), 0.5); }} /></>}
      <LiveRibbon max={NP} width={0.065} color={() => tint(sim.v)} additive fill={fill(false)} />
      <Swarm count={70} r={0.018} detail={6} material={glow('#ffffff', 0.55)} place={(i, o, c) => { const x = -5.5 + i * 0.16, [e, a] = E(x); c.set(tint(sim.v)); o.position.set(x, (e * Math.cos(a)) / 2, (e * Math.sin(a)) / 2); o.rotation.set(a, 0, 0); o.scale.set(0.5, Math.max(0.01, Math.abs(e) / 0.036), 0.5); }} />
      {B(sim.v, 'p1') && <Filter x={-0.9} a={() => -N(sim.v, 'a1') * D} name="المستقطب الأول" />}{B(sim.v, 'p2') && <Filter x={2.2} a={() => -N(sim.v, 'a2') * D} name="المستقطب الثاني" />}
      <group position={[-6, 0, 0]}><mesh rotation={[0, 0, Math.PI / 2]} castShadow material={metal('#39464d', 0.4)}><cylinderGeometry args={[0.55, 0.7, 0.8, 48]} /></mesh><Tag at={[0, 1.1, 0]}>المصدر</Tag></group>
      <Meter position={[4.6, -2.7, 1.2]} w={1.9} lines={() => { const c = chain(sim.v); return [(100 * c[c.length - 1][1] ** 2).toFixed(1), '%  الشدة عند الكاشف']; }} />
      <Panel position={[0, 3.6, -1.6]} w={7} h={1.2} px={1000} every={0.1} draw={spec} /><Tag at={[0, 4.4, -1.6]}>{`الطيف الكهرومغناطيسي: ${band(f(sim.v))}`}</Tag>
      <LiveLine max={2} color="#33454d" fill={(p) => { p.set([-5.6, 0, 0, 5.6, 0, 0]); return 2; }} />
    </group>
  );
}
const inten = (v: Values) => { const c = chain(v); return c[c.length - 1][1] ** 2; };
export default defineLab<S>({
  id: 'electromagnetic-waves', subject: 'physics', stage: 'dark', reach: 6, wide: true, timed: true, speeds: [0.25, 0.5, 1],
  title: 'الموجات الكهرومغناطيسية', aim: 'تجوّل من موجات الراديو إلى أشعة غاما، ثم تحكّم في الضوء بمستقطبات.',
  params: [
    rng('logf', 'التردد: 10 مرفوعة إلى', 6, 20, 0.02, 14.74, 'Hz', { digits: 2 }), flip('mag', 'أظهر المجال المغناطيسي', true), rng('pol', 'اتجاه اهتزاز المجال الكهربائي', 0, 180, 1, 0, '°'),
    flip('p1', 'المستقطب الأول', false), rng('a1', 'زاوية المستقطب الأول', 0, 180, 1, 0, '°', { show: (v) => B(v, 'p1') }), flip('p2', 'المستقطب الثاني', false), rng('a2', 'زاوية المستقطب الثاني', 0, 180, 1, 90, '°', { show: (v) => B(v, 'p2') }),
  ],
  readings: [rd('band', 'المجال'), rd('wave', 'الطول الموجي'), rd('E', 'طاقة الفوتون', 'eV', 3), rd('I', 'الشدة النافذة', '%', 1), rd('ion', 'مؤيِّن؟')],
  init: () => ({ t: 0 }), step: (s, _, dt) => { s.t += dt; },
  read: (_, v) => { const l = 2.998e8 / f(v), e = 4.1357e-15 * f(v), u: [number, string][] = [[1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm']], q = u.find(([k]) => l >= k) ?? u[5], d = B(v, 'p1') && B(v, 'p2') ? N(v, 'a2') - N(v, 'a1') : 0; return { band: band(f(v)), wave: `${(l / q[0]).toPrecision(3)} ${q[1]}`, E: e < 0.001 ? e.toExponential(1) : e, I: 100 * inten(v), ion: e > 10 ? 'نعم' : 'لا', d, cos2: Math.cos(d * D) ** 2, logf: N(v, 'logf') }; },
  Scene,
  views: [cam('الموجة كاملة', [-2.6, 3.0, 13.4], [-0.2, 0.7, 0]), cam('مع اتجاه الانتشار', [-8.5, 2.2, 4.2], [0, 0, 0]), cam('المستقطبان', [4.6, 1.6, 6.4], [0.8, 0, 0])],
  record: ['band', 'wave', 'E', 'd', 'I'],
  graphs: [{ title: 'قانون مالوس', x: 'cos2', y: 'I', xLabel: 'cos² الزاوية بين المستقطبين', yLabel: 'الشدة (%)', show: (v) => B(v, 'p1') && B(v, 'p2'), xRange: [0, 1], theory: (x, v) => 100 * Math.cos((N(v, 'a1') - N(v, 'pol')) * D) ** 2 * x }],
  missions: [
    task('green', 'ضوء أخضر', 'اضبط التردد حتى تصير الموجة ضوءاً أخضر (520 إلى 560 nm).', 'العين أكثر حساسية لهذا اللون، وهو قريب من ذروة ضوء الشمس.', ({ v, s }) => s.t > 1 && nm(v) > 520 && nm(v) < 560 && N(v, 'logf') !== 14.74),
    task('ion', 'حد الخطر', 'ابحث عن أقل تردد تصير عنده الطاقة أكبر من 10 eV بقليل (أقل من 13).', 'فوق هذا الحد يستطيع الفوتون نزع إلكترون من ذرة. موجات الهاتف أضعف منه بمليون مرة.', ({ v }) => { const e = 4.1357e-15 * f(v); return e > 10 && e < 13; }),
    task('dark', 'ظلام تام', 'أدخل المستقطبين واجعل الشدة النافذة صفراً.', 'حين يتعامد المستقطبان لا يبقى للمجال مركّبة تمر.', ({ v }) => B(v, 'p1') && B(v, 'p2') && inten(v) < 0.001),
    task('trick', 'خدعة الضوء', 'اجعل اهتزاز المصدر 0° والمستقطب الثاني 90°، ثم مرّر 25% من الضوء بضبط الأول.', 'عند 45° يدير المستقطب الأول اتجاه الاهتزاز فيمر جزء من الثاني. أضفنا حاجزاً فزاد الضوء!', ({ v }) => N(v, 'pol') === 0 && B(v, 'p1') && B(v, 'p2') && N(v, 'a2') === 90 && inten(v) > 0.245),
  ],
  learn: [
    say('مجالان يولّد أحدهما الآخر', 'مجال كهربائي متغيّر يولّد مجالاً مغناطيسياً متغيّراً، والعكس. هكذا تنتقل الموجة بلا وسط بسرعة الضوء.', 'c = λ f = 1/√(ε₀μ₀)'),
    say('طيف واحد', 'الراديو والضوء وأشعة غاما ظاهرة واحدة تختلف في التردد فقط.'),
    say('طاقة الفوتون', 'كلما زاد التردد زادت طاقة الحزمة الواحدة.', 'E = h f'),
    say('الاستقطاب', 'المستقطب يمرّر مركّبة المجال التي على محوره فقط.', 'I = I₀ cos²θ'),
    say('حولك', 'النظارات المستقطبة تخفف وهج الطريق والماء، لأن الضوء المنعكس عن سطح أفقي مستقطب أفقياً.'),
  ],
  quiz: [
    ask('أي هذه الموجات أطول؟', 'الراديو', ['الضوء الأزرق', 'الأشعة السينية', 'تحت الحمراء'], 'تصل إلى مئات الأمتار.'),
    ask('أيها أسرع في الفراغ؟', 'كلها بالسرعة نفسها', ['غاما', 'الراديو', 'الضوء المرئي'], '299,792 km/s.'),
    ask('الزاوية بين مستقطبين 60°. كم ينفذ من الضوء الخارج من الأول؟', '25%', ['50%', '60%', '75%'], 'cos²60° = 0.25.'),
    ask('كيف تكون زاوية المجال المغناطيسي مع الكهربائي؟', '90°', ['0°', '45°', '180°'], 'وكلاهما عمودي على اتجاه الانتشار.'),
    ask('محطة ترددها 100 MHz. كم طول موجتها؟', '3 m', ['30 m', '0.3 m', '300 m'], '3×10⁸ ÷ 10⁸.'),
  ],
  note: 'طول الموجة المرسوم يقصر كلما زاد التردد لكنه ليس بمقياس حقيقي، فالمدى الفعلي 14 مرتبة عشرية.',
});
