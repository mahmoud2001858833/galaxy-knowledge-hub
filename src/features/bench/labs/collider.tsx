import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Panel, Swarm, Tag } from '../kit/props';
import { glow, membrane, metal } from '../kit/materials';
import { ask, B, cam, dice, flip, N, pick, rd, rng, say, task } from '../kit/short';
import { gamma } from '../models/modern';

interface Tk { th: number; ph: number; pt: number; q: number; kind: 'mu' | 'ga' | 'had' }
interface S { r: () => number; k: number; tk: Tk[]; bins: Float64Array; n: number; mass: number; sig: number; auto: number; fly: number }
const NT = 34, LAYERS = [0.55, 0.95, 1.35, 1.8, 2.3];
const RANGE = { z: [60, 120, 91.19, 2.6], higgs: [105, 145, 125.1, 1.6] } as const;
const span = (v: Values) => RANGE[v.ch as keyof typeof RANGE];
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.283 * r());
/** One collision that passed the filter: the pair's combined mass, drawn from signal or background. */
function collide(s: S, v: Values, show: boolean) {
  const [lo, hi, m0, w] = span(v), E = N(v, 'E'), sig = v.ch === 'z' ? 0.72 : 0.13 * Math.min(1, E / 13), real = s.r() < sig && E * 1000 > m0 * 4; let m: number;
  if (real) m = m0 + gauss(s.r) * w * (0.6 + 0.4 * (4 / N(v, 'B'))); else { const L = v.ch === 'z' ? 0.022 : 0.03, a = Math.exp(-L * lo), b = Math.exp(-L * hi); m = -Math.log(a - s.r() * (a - b)) / L; }
  s.n++; if (real) s.sig++; const i = Math.floor(((m - lo) / (hi - lo)) * 40); if (i >= 0 && i < 40) s.bins[i]++; if (!show) return;
  s.mass = m; const ph = s.r() * 6.283, kind = v.ch === 'z' ? 'mu' : 'ga', n = Math.min(NT - 2, Math.round(8 + 4 * Math.log(E + 1) + s.r() * 6)); s.tk = [{ th: 1.1 + s.r() * 0.9, ph, pt: m / 2, q: 1, kind }, { th: 1.1 + s.r() * 0.9, ph: ph + Math.PI + (s.r() - 0.5) * 0.35, pt: m / 2, q: kind === 'mu' ? -1 : 1, kind }];
  for (let k = 0; k < n; k++) s.tk.push({ th: Math.acos((s.r() * 2 - 1) * 0.86), ph: s.r() * 6.283, pt: 0.5 - 3 * Math.log(s.r() + 1e-3), q: s.r() < 0.5 ? 1 : -1, kind: 'had' }); s.k = 0; s.fly = 1;
}
const COL = { mu: '#ff5a4d', ga: '#ffe066', had: '#5fc8ff' };

function Scene({ sim }: { sim: Sim<S> }) {
  const bunch = useRef<THREE.Group>(null);
  useFrame(() => { if (bunch.current) { const d = sim.s.fly ? 0 : 1; bunch.current.visible = !!d; bunch.current.children.forEach((c, i) => { c.position.x = (i ? 1 : -1) * (6 - ((sim.wall * 7) % 6)); }); } });
  const plot = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => { const [lo, hi, m0] = span(sim.v), b = sim.s.bins, top = Math.max(8, ...b) * 1.15; c.fillStyle = '#0a1218'; c.fillRect(0, 0, W, H); const X = (m: number) => W * (0.08 + (0.88 * (m - lo)) / (hi - lo)), Y = (q: number) => H * (0.86 - (0.76 * q) / top); c.fillStyle = '#3f8fd0'; for (let i = 0; i < 40; i++) c.fillRect(X(lo + (i * (hi - lo)) / 40) + 1, Y(b[i]), (W * 0.88) / 40 - 2, Y(0) - Y(b[i])); c.strokeStyle = '#ffd27a'; c.lineWidth = 2; for (let i = 0; i < 40; i++) if (b[i]) { const x = X(lo + ((i + 0.5) * (hi - lo)) / 40), e = Math.sqrt(b[i]); c.beginPath(); c.moveTo(x, Y(b[i] + e)); c.lineTo(x, Y(b[i] - e)); c.stroke(); } c.fillStyle = '#c4d2d6'; c.font = `700 ${H * 0.065}px monospace`; c.textAlign = 'center'; for (let m = Math.ceil(lo / 10) * 10; m <= hi; m += 10) c.fillText(String(m), X(m), H * 0.95); if (N(sim.v, 'guess') > lo) { c.strokeStyle = '#ff5a4d'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(X(N(sim.v, 'guess')), Y(0)); c.lineTo(X(N(sim.v, 'guess')), H * 0.06); c.stroke(); c.setLineDash([]); } void m0; }, [sim]);
  const cut = B(sim.v, 'cut') ? Math.PI * 1.35 : Math.PI * 2, shells = [['#8fd0e8', 0.6], ['#8fd0e8', 1.0], ['#e8c86a', 1.45], ['#c8742f', 2.0], ['#7f8f98', 2.7]] as const;
  return (
    <group>
      {shells.map(([c, r], i) => <mesh key={`${r}${cut}`} rotation={[0, 0, Math.PI / 2]} material={membrane(c, i > 2 ? 0.13 : 0.07, 0.6)} renderOrder={6 + i}><cylinderGeometry args={[r, r, 3.2 + i * 0.7, 72, 1, true, 0.9, cut]} /></mesh>)}
      {[-1, 1].flatMap((s) => shells.slice(2).map(([c, r], i) => <mesh key={`${s}${r}${cut}`} position={[s * (1.6 + (i + 2) * 0.35), 0, 0]} rotation={[0, Math.PI / 2, 0]} material={metal(c, 0.4)}><ringGeometry args={[r - 0.05, r, 72, 1, s > 0 ? 0.65 : Math.PI - 0.65 - cut, cut]} /></mesh>))}
      <mesh rotation={[0, 0, Math.PI / 2]} material={membrane('#dfe7ea', 0.2, 0.5)}><cylinderGeometry args={[0.09, 0.09, 13, 24, 1, true]} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[s * 5.2, 0, 0]}><mesh rotation={[0, 0, Math.PI / 2]} castShadow material={metal('#2f66a8', 0.45)}><cylinderGeometry args={[0.55, 0.55, 2.2, 40]} /></mesh>{[-0.8, 0, 0.8].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={metal('#d8dde0', 0.25)}><torusGeometry args={[0.56, 0.05, 10, 44]} /></mesh>)}</group>)}
      <group ref={bunch}>{[0, 1].map((i) => <mesh key={i} material={glow(i ? '#ff8a5c' : '#5fc8ff', 4)} scale={[4, 1, 1]}><sphereGeometry args={[0.055, 16, 10]} /></mesh>)}</group>
      {Array.from({ length: NT }, (_, i) => <LiveRibbon key={i} max={40} width={i < 2 ? 0.055 : 0.018} additive color={() => COL[sim.s.tk[i]?.kind ?? 'had']} fill={(a) => { const t = sim.s.tk[i]; if (!t || !sim.s.fly) return 0; const lim = t.kind === 'mu' ? 3.6 : t.kind === 'ga' ? 1.45 : 1.95, R = t.kind === 'ga' ? 1e6 : (t.pt * 3.3) / N(sim.v, 'B') * (t.kind === 'mu' ? 1 : 3), L = Math.min(sim.s.k * 5, 5); let n = 0; for (let j = 0; j < 40; j++) { const s = (j / 39) * L, w = (s / R) * t.q, rx = Math.abs(w) < 1e-5 ? s : (R * Math.sin(w)) * t.q, ry = Math.abs(w) < 1e-5 ? 0 : R * (1 - Math.cos(w)) * t.q, x = s / Math.tan(t.th); if (Math.hypot(rx, ry) > lim || Math.abs(x) > 3.2) break; a[n * 3] = x; a[n * 3 + 1] = rx * Math.cos(t.ph) - ry * Math.sin(t.ph); a[n * 3 + 2] = rx * Math.sin(t.ph) + ry * Math.cos(t.ph); n++; } return n; }} />)}
      <Swarm count={NT * 5} r={0.035} detail={8} material={glow('#ffffff', 2)} place={(i, o, c) => { const t = sim.s.tk[Math.floor(i / 5)], R0 = LAYERS[i % 5]; if (!t || !sim.s.fly || t.kind === 'ga' || sim.s.k * 5 < R0 || (t.kind === 'had' && R0 > 1.9)) { o.scale.setScalar(0); return; } const R = ((t.pt * 3.3) / N(sim.v, 'B')) * (t.kind === 'mu' ? 1 : 3); if (R0 >= 2 * R) { o.scale.setScalar(0); return; } const w = 2 * Math.asin(R0 / (2 * R)), a = t.ph + (t.q * w) / 2, x = (R * w) / Math.tan(t.th); if (Math.abs(x) > 3) { o.scale.setScalar(0); return; } o.position.set(x, R0 * Math.cos(a), R0 * Math.sin(a)); c.set(COL[t.kind]); }} />
      <Panel position={[0, 4.3, -2.4]} w={5} h={2} px={760} every={0.15} draw={plot} /><Tag at={[0, 5.55, -2.4]}>{sim.v.ch === 'z' ? 'كتلة زوج الميونات (GeV)' : 'كتلة زوج الفوتونات (GeV)'}</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'lhc-simulation', subject: 'physics', stage: 'dark', reach: 6.5, wide: true, timed: true, speeds: [0.25, 1, 2],
  title: 'مصادم الجسيمات', aim: 'اصدم بروتونات بسرعة الضوء تقريباً، وابحث في آلاف التصادمات عن جسيم جديد.',
  params: [
    pick('ch', 'ما الذي نبحث عنه؟', [['z', 'بوزون Z ← ميونان'], ['higgs', 'بوزون هيغز ← فوتونان']], 'z', { restarts: true }), rng('E', 'طاقة التصادم', 0.2, 14, 0.1, 13, 'TeV', { restarts: true }), rng('B', 'مجال الكاشف', 1, 4, 0.1, 3.8, 'T', { restarts: true }),
    flip('auto', 'تصادمات متواصلة', false, { hint: 'مئات التصادمات في الثانية، تُجمع في الرسم.' }), rng('guess', 'تقديرك لكتلة الجسيم', 60, 145, 0.5, 60, 'GeV'), flip('cut', 'كاشف مفتوح', true),
  ],
  readings: [rd('n', 'تصادمات مختارة', '', 0), rd('mass', 'كتلة آخر زوج', 'GeV', 1), rd('g', 'معامل لورنتز للبروتون', '', 0), rd('slow', 'أبطأ من الضوء بـ', 'm/s', 1), rd('sigma', 'قوة الإشارة', 'σ', 1)],
  init: () => ({ r: dice(77), k: 0, tk: [], bins: new Float64Array(40), n: 0, mass: 0, sig: 0, auto: 0, fly: 0 }),
  step: (s, v, dt) => { s.k += dt; s.auto += dt; if (s.k > 3.2) s.fly = 0; if (v.auto) { for (let i = 0; i < Math.round(dt * 420); i++) collide(s, v, false); if (s.auto > 1.3) { s.auto = 0; collide(s, v, true); } } },
  read: (s, v) => { const g = (N(v, 'E') * 1000) / 2 / 0.938272, [lo, hi, m0, w] = span(v); let on = 0, off = 0; for (let i = 0; i < 40; i++) { const m = lo + ((i + 0.5) * (hi - lo)) / 40; if (Math.abs(m - m0) < 2 * w) on += s.bins[i]; else if (Math.abs(m - m0) < 6 * w) off += s.bins[i]; } const bg = off / 2; return { n: s.n, mass: s.mass || '—', g, slow: 299792458 / (2 * g * g), sigma: bg > 5 ? Math.max(0, (on - bg) / Math.sqrt(bg)) : 0, chk: gamma(0) }; },
  action: { label: () => 'اصدم الآن', run: (s, v) => collide(s, v, true) },
  Scene,
  views: [cam('الكاشف كامل', [4.2, 3.4, 11], [0, 1.3, 0]), cam('نقطة التصادم', [1.6, 1.2, 4.2], [0, 0, 0]), cam('على طول الأنبوب', [7.6, 0.7, 1.3], [0, 0, 0])],
  record: ['ch', 'E', 'n', 'sigma', 'guess'],
  graphs: [{ title: 'قوة الإشارة مع عدد التصادمات', x: 'n', y: 'sigma', xLabel: 'عدد التصادمات', yLabel: 'σ' }],
  missions: [
    task('first', 'أول تصادم', 'اصدم مرة، وميّز الميونين: خطّان أحمران يعبران الكاشف كله.', 'الميون يمر من كل الطبقات فيُعرف بها. الخطوط الزرقاء بيونات وبروتونات تتوقف قبله.', ({ s, v }) => v.ch === 'z' && s.n >= 1),
    task('z', 'وزن بوزون Z', 'شغّل التصادمات المتواصلة وضع تقديرك عند قمة الرسم بخطأ أقل من 1 GeV.', 'كتلته 91.2 GeV، أي نحو 97 ضعف البروتون.', ({ s, v }) => v.ch === 'z' && s.n > 800 && Math.abs(N(v, 'guess') - 91.19) < 1),
    task('higgs', 'اكتشف هيغز', 'ابحث عن هيغز حتى تتجاوز الإشارة 5σ، وضع تقديرك عند القمة بخطأ أقل من 1.5 GeV.', 'خمسة سيغما تعني أن احتمال الصدفة أقل من واحد في ثلاثة ملايين. أُعلن الاكتشاف في 4 تموز 2012.', ({ s, v, r }) => v.ch === 'higgs' && s.n > 1000 && Number(r.sigma) >= 5 && Math.abs(N(v, 'guess') - 125.1) < 1.5),
  ],
  learn: [
    say('الطاقة تصير مادة', 'في التصادم تتحوّل طاقة الحركة إلى جسيمات جديدة ثقيلة تعيش جزءاً ضئيلاً من الثانية ثم تنحل.', 'E = m c²'),
    say('كيف نرى ما اختفى؟', 'نقيس طاقة وزخم ما خرج منه، فنحسب كتلة الأصل.', 'm²c⁴ = (E₁+E₂)² − (p₁+p₂)²c²'),
    say('المجال المغناطيسي', 'يحني مسار الجسيم المشحون. كلما كان المسار أشد انحناء كان الزخم أقل، واتجاه الانحناء يعطي إشارة الشحنة.', 'p = 0.3 B r'),
    say('المصادم الحقيقي', 'حلقة محيطها 27 km تحت حدود سويسرا وفرنسا. وللأردن مسرّعه: سيسامي في علّان، وهو مصدر ضوء سنكروتروني تعمل عليه دول المنطقة.'),
  ],
  quiz: [
    ask('لماذا نحتاج إلى تصادمات كثيرة؟', 'الجسيمات النادرة تظهر فوق خلفية عشوائية', ['لتسخين الكاشف', 'لأن البروتونات بطيئة', 'لتوليد الكهرباء'], 'الإشارة تنمو مع N والتذبذب مع √N.'),
    ask('أي جسيم لا ينحني في المجال المغناطيسي؟', 'الفوتون', ['الميون', 'الإلكترون', 'البروتون'], 'لا شحنة له.'),
    ask('ما دور بوزون هيغز؟', 'مرتبط بالمجال الذي يعطي الجسيمات الأولية كتلتها', ['يحمل الضوء', 'يربط النواة', 'يسبب الجاذبية'], 'اقتُرح سنة 1964.'),
    ask('كم سيغما يلزم لإعلان اكتشاف في فيزياء الجسيمات؟', '5', ['1', '2', '3'], 'الثلاثة تسمى دليلاً فقط.'),
    ask('ما كتلة هيغز تقريباً؟', '125 GeV', ['91 GeV', '0.938 GeV', '1000 GeV'], 'أثقل من البروتون بنحو 133 مرة.'),
  ],
  note: 'نسبة الإشارة هنا مرفوعة كثيراً ليظهر هيغز خلال دقيقة. في الواقع احتاج إلى مليارات التصادمات.',
});
