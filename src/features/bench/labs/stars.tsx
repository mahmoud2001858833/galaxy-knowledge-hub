import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag } from '../kit/props';
import { glow } from '../kit/materials';
import { halo, planet } from '../kit/planets';
import { ask, cam, dice, N, rd, rng, say, task } from '../kit/short';
import { radius, star, starLife } from '../models/cosmos';
import { hotColor } from '../models/matter';

interface S { age: number; path: number[]; boom: number; last: string; seen: string[] }
const NAMES: Record<string, string> = { main: 'نجم مستقر يحرق الهيدروجين', giant: 'عملاق أحمر', super: 'فوق عملاق', dwarf: 'قزم أبيض', neutron: 'نجم نيوتروني', hole: 'ثقب أسود' };
const at = (s: S, v: Values) => star(N(v, 'M'), s.age), hue = (T: number) => { const [r, g, b] = hotColor(Math.max(1000, Math.min(30000, T))), k = 1 / Math.max(r, g, b, 1e-6); return `#${[r, g, b].map((q) => Math.round(Math.pow(q * k, 0.75) * 255).toString(16).padStart(2, '0')).join('')}`; };
const show = (R: number) => Math.max(0.16, 0.95 * R ** 0.24); // sizes are squeezed: real ones differ a million-fold

function Scene({ sim }: { sim: Sim<S> }) {
  const map = useMemo(() => planet('sun'), []), hl = useMemo(() => halo(), []), ball = useRef<THREE.Mesh>(null), glowRef = useRef<THREE.Sprite>(null), shell = useRef<THREE.Mesh>(null), lightRef = useRef<THREE.PointLight>(null), size = useRef(1);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map, toneMapped: false }), [map]), seeds = useMemo(() => { const r = dice(12); return Array.from({ length: 260 }, () => { const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u); return [Math.cos(a) * w, u, Math.sin(a) * w, 0.55 + r() * 0.6, r()]; }); }, []);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => { const q = at(sim.s, sim.v), R = q.stage === 'hole' ? 0.3 : q.stage === 'neutron' ? 0.16 : show(radius(q.L, q.T)); size.current += (R - size.current) * Math.min(1, dt * 4); c.set(hue(q.T)); mat.color.copy(q.stage === 'hole' ? c.set('#000000') : c).multiplyScalar(q.stage === 'hole' ? 0 : 1.35); if (ball.current) { ball.current.scale.setScalar(size.current * (q.stage === 'super' || q.stage === 'giant' ? 1 + Math.sin(sim.wall * 1.4) * 0.012 : 1)); ball.current.rotation.y += dt * 0.12; } if (glowRef.current) { glowRef.current.scale.setScalar(size.current * (q.stage === 'neutron' ? 9 : 4.6)); (glowRef.current.material as THREE.SpriteMaterial).color.set(q.stage === 'hole' ? '#ff9a4a' : hue(q.T)); } if (lightRef.current) lightRef.current.color.set(hue(q.T)); if (shell.current) shell.current.visible = q.stage === 'hole'; });
  const hr = useMemo(() => { const r = dice(31), dots = Array.from({ length: 330 }, () => { const m = 10 ** (-0.9 + 2.3 * r() ** 1.7); const s = star(Math.min(m, 40), r() * starLife(Math.min(m, 40)) * 0.98); return [s.T * (1 + (r() - 0.5) * 0.07), s.L * (1 + (r() - 0.5) * 0.5)]; }); for (let i = 0; i < 46; i++) dots.push([3600 + r() * 1500, 30 * 10 ** (r() * 1.5)]); for (let i = 0; i < 34; i++) dots.push([7000 + r() * 16000, 10 ** (-2.2 - r() * 1.4)]); for (let i = 0; i < 9; i++) dots.push([3400 + r() * 12000, 10 ** (4.6 + r() * 0.8)]);
    return (g: CanvasRenderingContext2D, W: number, H: number) => { const X = (T: number) => W * (0.95 - (0.84 * (Math.log10(T) - 3.4)) / 1.25), Y = (L: number) => H * (0.86 - (0.8 * (Math.log10(Math.max(1e-5, L)) + 4.5)) / 11); g.fillStyle = '#080d14'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1b2a34'; g.beginPath(); for (let l = -4; l <= 6; l += 2) { g.moveTo(X(40000), Y(10 ** l)); g.lineTo(X(2600), Y(10 ** l)); } g.stroke(); for (const [T, L] of dots) { g.fillStyle = hue(T); g.globalAlpha = 0.75; g.beginPath(); g.arc(X(T), Y(L), 2.6 + Math.max(0, Math.log10(L)) * 0.5, 0, 7); g.fill(); } g.globalAlpha = 1; const p = sim.s.path; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < p.length; i += 2) { if (i) g.lineTo(X(p[i]), Y(p[i + 1])); else g.moveTo(X(p[i]), Y(p[i + 1])); } g.stroke(); const q = at(sim.s, sim.v); if (q.T && q.stage !== 'neutron') { g.strokeStyle = '#ffd27a'; g.lineWidth = 4; g.beginPath(); g.arc(X(q.T), Y(q.L), 11, 0, 7); g.stroke(); } g.fillStyle = '#9fb3bd'; g.font = `700 ${H * 0.042}px monospace`; g.textAlign = 'center'; for (const T of [30000, 10000, 6000, 3000]) g.fillText(`${T / 1000}k`, X(T), H * 0.95); g.textAlign = 'left'; for (const l of [-4, 0, 4]) g.fillText(`10^${l}`, 3, Y(10 ** l) + 5); }; }, [sim]);
  const q = at(sim.s, sim.v);
  return (
    <group>
      <Swarm count={260} r={0.05} detail={6} material={glow('#ffffff', 1.1)} place={(i, o) => { const p = seeds[i], d = 14 + p[4] * 16; o.position.set(p[0] * d, p[1] * d, p[2] * d); o.scale.setScalar(0.3 + p[3] * 0.7); }} />
      <group position={[-1.6, 0, 0]}>
        <mesh ref={ball} material={mat}><sphereGeometry args={[1, 72, 48]} /></mesh><sprite ref={glowRef} renderOrder={-1}><spriteMaterial map={hl} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite><pointLight ref={lightRef} intensity={40} distance={20} />
        <mesh ref={shell} rotation={[Math.PI / 2.5, 0, 0]} material={glow('#ffa45a', 2.2)}><ringGeometry args={[0.42, 0.95, 72]} /></mesh>
        <Swarm count={260} r={0.07} detail={8} material={glow('#ffffff', 1.6)} place={(i, o, col) => { const k = sim.s.boom, p = seeds[i], stage = q.stage, neb = stage === 'dwarf'; if (k <= 0 || (!neb && stage !== 'neutron' && stage !== 'hole')) { o.scale.setScalar(0); return; } const d = (neb ? 0.5 + k * 0.42 : 0.4 + k * 1.1) * p[3]; if (k > 9) { o.scale.setScalar(0); return; } o.position.set(p[0] * d, p[1] * d * (neb ? 0.7 : 1), p[2] * d); o.scale.setScalar((neb ? 1.5 : 1) * (1 - k / 9)); col.set(neb ? (p[4] > 0.5 ? '#5fe0c0' : '#ff7a9a') : p[4] > 0.6 ? '#9fd0ff' : '#ffb35a'); }} />
        <Tag at={[0, Math.max(1.1, show(radius(q.L, q.T)) + 0.5), 0]} tone="gold">{NAMES[q.stage]}</Tag>
      </group>
      <Panel position={[3.4, 0.4, 0]} rotation={[0, -0.3, 0]} w={3.6} h={3.9} px={760} every={0.12} draw={hr} /><Tag at={[3.4, 2.65, 0]}>مخطط هرتزبرونغ–رَسل: السطوع مع الحرارة</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'advanced-astronomy', subject: 'physics', stage: 'space', reach: 5, wide: true, timed: true, speeds: [0.25, 1, 4],
  title: 'حياة النجوم', aim: 'اختر كتلة نجم وراقبه من ولادته إلى نهايته، وتتبّع مساره على أشهر مخطط في الفلك.',
  params: [rng('M', 'كتلة النجم', 0.2, 40, 0.1, 1, 'شمس', { restarts: true, digits: 1, hint: 'الكتلة وحدها تقرّر المصير تقريباً.' })],
  readings: [rd('age', 'العمر'), rd('L', 'السطوع', 'شمس'), rd('T', 'حرارة السطح', 'K', 0), rd('R', 'نصف القطر', 'شمس'), rd('life', 'عمر الاستقرار'), rd('stage', 'المرحلة')],
  init: () => ({ age: 0, path: [], boom: 0, last: 'main', seen: [] }),
  step: (s, v, dt) => { const life = starLife(N(v, 'M')), q0 = at(s, v), rate = q0.stage === 'main' ? 1 / 12 : q0.stage === 'giant' || q0.stage === 'super' ? 1 / 75 : 1 / 60; s.age += dt * rate * life; const q = at(s, v); if (q.stage !== s.last) { s.last = q.stage; s.boom = 0.01; if (!s.seen.includes(q.stage)) s.seen.push(q.stage); } if (s.boom) s.boom += dt; if (q.T && q.stage !== 'neutron') { const n = s.path.length; if (!n || Math.abs(Math.log(s.path[n - 2] / q.T)) + Math.abs(Math.log(s.path[n - 1] / q.L)) > 0.02) s.path.push(q.T, q.L); } },
  read: (s, v) => { const q = at(s, v), life = starLife(N(v, 'M')), yr = (b: number) => (b >= 1 ? `${b.toFixed(2)} مليار سنة` : `${(b * 1000).toFixed(1)} مليون سنة`), R = q.stage === 'neutron' ? '12 km' : q.stage === 'hole' ? '—' : radius(q.L, q.T); return { age: yr(s.age), L: q.L > 1000 ? q.L.toExponential(1) : q.L, T: q.T || '—', R: typeof R === 'number' && R < 0.05 ? R.toFixed(3) : R, life: yr(life), stage: NAMES[q.stage], M: N(v, 'M'), logM: Math.log10(N(v, 'M')), logLife: Math.log10(life * 1000) }; },
  Scene,
  views: [cam('النجم والمخطط', [0.6, 1.2, 9.6], [0.8, 0.1, 0]), cam('النجم', [-1.6, 0.8, 6], [-1.6, 0, 0]), cam('المخطط', [2.3, 0.5, 5.4], [3.4, 0.4, 0])],
  record: ['M', 'life', 'stage', 'L', 'T'],
  graphs: [{ title: 'الكتلة الأكبر تعيش أقل', x: 'logM', y: 'logLife', xLabel: 'log الكتلة (شمس)', yLabel: 'log العمر (مليون سنة)', xRange: [-0.7, 1.6], theory: (x) => Math.log10(starLife(10 ** x) * 1000) }],
  missions: [
    task('sun', 'مصير الشمس', 'أبقِ الكتلة 1 وراقب حتى يظهر القزم الأبيض.', 'بعد خمسة مليارات سنة تقريباً تنتفخ الشمس فتبتلع عطارد والزهرة، ثم تترك قزماً بحجم الأرض.', ({ s, v }) => N(v, 'M') === 1 && s.seen.includes('dwarf')),
    task('nova', 'انفجار عظيم', 'اختر كتلة تنتهي بنجم نيوتروني وانتظر الانفجار.', 'بين 8 و20 كتلة شمسية تقريباً. الحديد في دمك والأكسجين الذي تتنفسه صُنعا في نجوم كهذه.', ({ s }) => s.seen.includes('neutron')),
    task('hole', 'النهاية المظلمة', 'اصنع ثقباً أسود.', 'لا قوة معروفة توقف انهيار قلب ثقيل إلى هذا الحد.', ({ s }) => s.seen.includes('hole')),
    task('life', 'من يعيش أطول؟', 'سجّل ثلاث كتل مختلفة وقارن أعمارها.', 'النجم الثقيل يملك وقوداً أكثر لكنه يحرقه بسرعة هائلة.', ({ rows }) => new Set(rows.map((r) => r.M)).size >= 3),
  ],
  learn: [
    say('الاندماج', 'في قلب النجم يتحوّل الهيدروجين إلى هيليوم، وضغط الطاقة الخارجة يوازن الجاذبية.', '4 ¹H → ⁴He + 26.7 MeV'),
    say('اللون والحرارة', 'النجم الأزرق أسخن من الأحمر، بعكس ما توحي به حنفية الماء.'),
    say('السطوع', 'يعتمد على الحجم والحرارة معاً، ولهذا قد يكون نجم أحمر بارد أسطع من الشمس بعشرات آلاف المرات.', 'L = 4πR² σ T⁴'),
    say('المخطط', 'رتّب عليه الفلكيون آلاف النجوم فوجدوا أكثرها على شريط واحد: التتابع الرئيس.'),
    say('أسماء عربية', 'الدبران ومنكب الجوزاء والطائر والواقع: مئات النجوم ما زالت تحمل أسماء وضعها فلكيون عرب.'),
  ],
  quiz: [
    ask('أي نجم أسخن سطحاً؟', 'الأزرق', ['الأحمر', 'الأصفر', 'البرتقالي'], 'فوق 10,000 K.'),
    ask('نجم كتلته 10 شموس يعيش مقارنة بالشمس:', 'أقل بكثير', ['أكثر بعشر مرات', 'مثلها', 'أكثر بقليل'], 'عشرات الملايين من السنين.'),
    ask('ما نهاية الشمس؟', 'قزم أبيض', ['ثقب أسود', 'نجم نيوتروني', 'انفجار سوبرنوفا'], 'كتلتها أقل من 8 شموس.'),
    ask('ما الذي يوازن الجاذبية في النجم المستقر؟', 'ضغط الغاز الساخن الناتج عن الاندماج', ['دورانه', 'مجاله المغناطيسي', 'كواكبه'], 'يسمى التوازن الهيدروستاتيكي.'),
    ask('من أين جاء معظم الأكسجين في الكون؟', 'من نجوم ثقيلة', ['من الأرض', 'من المذنبات', 'من الانفجار العظيم'], 'نُثر في الفضاء حين انفجرت.'),
  ],
  note: 'مراحل النجم مبسّطة، والأحجام مضغوطة لتظهر كلها. مرحلة العملاق مبطّأة بالنسبة إلى ما قبلها.',
});
