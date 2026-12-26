import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveRibbon, Meter, Panel, Tag } from '../kit/props';
import { metal, plastic } from '../kit/materials';
import { ask, B, cam, flip, lightCss, lightRGB, N, rd, rng, say, task } from '../kit/short';
import { hotColor, planck, stefan, wien } from '../models/matter';

const tone = (T: number, c: THREE.Color) => { const [r, g, b] = hotColor(T); return c.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); };
/** How bright it looks: iron starts to glow visibly near 800 K. */
const glowOf = (T: number) => (T < 700 ? 0 : Math.min(5, 0.05 + ((T - 700) / 1400) ** 1.6));
function Scene({ sim }: { sim: Sim }) {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#33302e', roughness: 0.6 }), []), halo = useMemo(() => new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, q = g.createRadialGradient(64, 64, 18, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.35, 'rgba(255,255,255,.18)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })() }), []);
  const light = useRef<THREE.PointLight>(null), spr = useRef<THREE.Sprite>(null), c = useMemo(() => new THREE.Color(), []);
  useFrame(() => { const T = N(sim.v, 'T'), k = glowOf(T); tone(T, c); m.emissive.copy(c); m.emissiveIntensity = k * 0.9; halo.color.copy(c); halo.opacity = Math.min(1, k * 0.4); spr.current?.scale.setScalar(3 + k * 0.55); if (light.current) { light.current.color.copy(c); light.current.intensity = k * 14; } });
  const plot = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    const T = N(sim.v, 'T'), lock = B(sim.v, 'lock'), pk = planck(wien(T), T), top = lock ? planck(wien(6000), 6000) : pk, X = (nm: number) => W * (0.05 + 0.92 * (nm / 3000)), Y = (p: number) => H * (0.86 - 0.76 * Math.min(1.2, p / top));
    g.fillStyle = '#0a1114'; g.fillRect(0, 0, W, H);
    for (let nm = 380; nm <= 750; nm += 4) { g.fillStyle = lightCss(nm, 0.8); const y = Y(planck(nm, T)); g.fillRect(X(nm), y, X(nm + 4) - X(nm) + 1, H * 0.86 - y); }
    g.strokeStyle = '#33464e'; g.lineWidth = 1; g.beginPath(); for (let n = 500; n <= 3000; n += 500) { g.moveTo(X(n), H * 0.08); g.lineTo(X(n), H * 0.86); } g.stroke();
    g.strokeStyle = '#ffd27a'; g.lineWidth = 4; g.beginPath(); for (let nm = 60; nm <= 3000; nm += 12) { const y = Y(planck(nm, T)); if (nm === 60) g.moveTo(X(nm), y); else g.lineTo(X(nm), y); } g.stroke();
    if (wien(T) < 3000) { g.setLineDash([7, 6]); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(wien(T)), Y(pk)); g.lineTo(X(wien(T)), H * 0.86); g.stroke(); g.setLineDash([]); }
    g.fillStyle = '#c4d2d6'; g.font = `600 ${H * 0.058}px monospace`; g.textAlign = 'center'; for (let n = 500; n <= 2500; n += 500) g.fillText(`${n}`, X(n), H * 0.95); g.fillText('nm', X(2880), H * 0.95);
  }, [sim]);
  return (
    <group>
      <Bench w={11} d={5.4} />
      <group position={[-2.2, 1.6, 0]}>
        <mesh material={m}><sphereGeometry args={[0.8, 64, 48]} /></mesh><sprite ref={spr} material={halo} /><pointLight ref={light} distance={14} decay={2} />
        {[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + 0.5; return <mesh key={i} position={[Math.cos(a) * 0.55, -1.12, Math.sin(a) * 0.55]} rotation={[Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]} castShadow material={metal('#8f999d', 0.4)}><cylinderGeometry args={[0.035, 0.035, 1.05, 12]} /></mesh>; })}
      </group>
      <group position={[0.35, 1.6, 0]}><mesh castShadow material={plastic('#2b3437', 0.45)}><boxGeometry args={[0.7, 0.7, 0.9]} /></mesh><mesh position={[-0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={metal('#aab2b6', 0.3)}><cylinderGeometry args={[0.17, 0.2, 0.35, 28]} /></mesh><mesh position={[0, -0.95, 0]} castShadow material={metal('#c7ccd0', 0.25)}><cylinderGeometry args={[0.06, 0.06, 1.25, 16]} /></mesh></group>
      {Array.from({ length: 12 }, (_, i) => 400 + i * 28).map((nm, i) => <LiveRibbon key={nm} max={2} width={0.05} additive color={() => { const [r, g, b] = lightRGB(nm), T = N(sim.v, 'T'), k = Math.min(1, glowOf(T)) * Math.min(1, planck(nm, T) / planck(Math.max(380, Math.min(750, wien(T))), T)); return new THREE.Color(r * k, g * k, b * k); }} fill={(a) => { a.set([0.7, 1.6, 0, 1.55, 1.05 + i * 0.075, -0.1]); return 2; }} />)}
      <Panel position={[3.15, 1.75, -0.2]} rotation={[0, -0.28, 0]} w={3.3} h={2.3} px={720} every={0.1} draw={plot} /><Tag at={[3.15, 3.15, -0.2]}>شدة الإشعاع لكل طول موجي</Tag>
      <Meter position={[-0.4, 0, 1.8]} color="#c8322b" lines={() => [N(sim.v, 'T').toFixed(0), 'K  حرارة الجسم']} />
    </group>
  );
}
const seen = (T: number) => (T < 800 ? 'لا يتوهج' : T < 1300 ? 'أحمر قاتم' : T < 2200 ? 'برتقالي' : T < 4000 ? 'أصفر دافئ' : T < 6800 ? 'أبيض' : 'أبيض مزرق');

export default defineLab({
  id: 'blackbody-radiation', subject: 'physics', stage: 'dark', reach: 4.8, wide: true,
  title: 'إشعاع الجسم الأسود', aim: 'سخّن كرة حتى تتوهج، واكتشف كيف يكشف اللون حرارة النجوم.',
  params: [rng('T', 'حرارة الجسم', 300, 10000, 50, 3000, 'K', { hint: 'فتيل المصباح نحو 2800، وسطح الشمس 5770، والشعرى اليمانية 9900.' }), flip('lock', 'تثبيت مقياس الرسم على حرارة 6000 K', false, { hint: 'شغّله لتقارن ارتفاع المنحنيات فعلاً.' })],
  readings: [rd('peak', 'الطول الموجي عند القمة', 'nm', 0), rd('P', 'القدرة من كل متر مربع', 'kW/m²', 1), rd('color', 'اللون المرئي'), rd('band', 'موقع القمة')],
  init: () => ({}),
  read: (_, v) => { const T = v.T as number, w = wien(T); return { peak: w, P: stefan(T) / 1000, color: seen(T), band: w > 750 ? 'تحت الحمراء' : w < 380 ? 'فوق البنفسجية' : 'الضوء المرئي', iT: 10000 / T, T4: (T / 1000) ** 4 }; },
  Scene,
  views: [cam('المختبر', [0.5, 3.4, 9.6], [0.4, 1.5, 0]), cam('الكرة', [-1.4, 2.0, 3.6], [-2.2, 1.6, 0]), cam('الطيف', [2.0, 2.0, 4.6], [3.1, 1.7, -0.2])],
  record: ['T', 'peak', 'P', 'color'],
  graphs: [
    { title: 'قانون فين', x: 'iT', y: 'peak', xLabel: '10000 ÷ الحرارة (K⁻¹)', yLabel: 'طول موجة القمة (nm)', theory: (x) => 289.7772 * x },
    { title: 'قانون ستيفان وبولتزمان', x: 'T4', y: 'P', xLabel: '(الحرارة ÷ 1000)⁴', yLabel: 'القدرة (kW/m²)', theory: (x) => 56.70374 * x },
  ],
  missions: [
    task('sun', 'قلّد الشمس', 'اضبط الحرارة حتى تقع القمة عند 500 nm تقريباً.', 'هذه حرارة سطح الشمس. عيوننا أشدّ حساسية قرب هذه المنطقة نفسها.', ({ r }) => Math.abs(Number(r.peak) - 500) < 8),
    task('ir', 'مصباح يهدر الطاقة', 'اضبط حرارة فتيل مصباح (2800 K) وانظر أين تقع القمة.', 'معظم الإشعاع تحت أحمر نحسّه حرارة ولا نراه. لذلك استُبدلت هذه المصابيح.', ({ v }) => Math.abs((v.T as number) - 2800) < 60),
    task('four', 'ضاعف الحرارة', 'سجّل القدرة عند حرارتين إحداهما ضعف الأخرى.', 'صارت القدرة 16 مثلاً، لأنها تتناسب مع القوة الرابعة للحرارة.', ({ rows }) => rows.some((a) => rows.some((b) => Number(b.T) === 2 * Number(a.T)))),
  ],
  learn: [
    say('كل جسم يشعّ', 'حتى جسمك يشعّ، لكن في منطقة تحت الحمراء. كلما سخن الجسم زاد إشعاعه وانتقلت قمته نحو الأطوال الأقصر: أحمر ثم برتقالي ثم أبيض ثم مزرق.'),
    say('قانون فين', 'بقياس لون القمة نعرف حرارة نجم لا يمكن أن نصل إليه.', 'λ(max) = 2.898 × 10⁻³ / T'),
    say('قانون ستيفان وبولتزمان', 'σ ثابت قيمته 5.67 × 10⁻⁸ W/m²K⁴.', 'P/A = σ T⁴'),
    say('ولادة فيزياء الكم', 'توقعت الفيزياء القديمة طاقة لا نهائية عند الأطوال القصيرة. حلّ بلانك المشكلة سنة 1900 بافتراض أن الطاقة تُبَثّ حزماً، E = hf.'),
  ],
  quiz: [
    ask('نجم أزرق ونجم أحمر. أيهما أسخن؟', 'الأزرق', ['الأحمر', 'متساويان', 'لا يمكن المعرفة'], 'الطول الموجي الأقصر عند القمة يعني حرارة أعلى.'),
    ask('زادت حرارة جسم إلى ثلاثة أمثالها. كم مرة تزداد قدرة إشعاعه؟', '81', ['3', '9', '27'], '3⁴ = 81.'),
    ask('قمة إشعاع نجم عند 290 nm. كم حرارته تقريباً؟', '10,000 K', ['1,000 K', '5,000 K', '29,000 K'], '2.898×10⁻³ ÷ 290×10⁻⁹ ≈ 10⁴.'),
    ask('أين تقع قمة إشعاع جسم الإنسان؟', 'تحت الحمراء', ['الضوء المرئي', 'فوق البنفسجية', 'أشعة سينية'], 'عند 310 K تكون القمة قرب 9300 nm، وبها تعمل الكاميرات الحرارية.'),
    ask('ماذا افترض بلانك ليفسّر المنحنى؟', 'أن الطاقة تصدر حزماً محددة', ['أن الضوء جسيمات فقط', 'أن الحرارة ثابتة', 'أن الذرة لها نواة'], 'طاقة كل حزمة تتناسب مع التردد.'),
  ],
  note: 'الألوان محسوبة من الطيف. لا يوجد جسم صلب يتحمل أكثر من نحو 4000 K، والقيم الأعلى تمثّل سطوح النجوم.',
});
