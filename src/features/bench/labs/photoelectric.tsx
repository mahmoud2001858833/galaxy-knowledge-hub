import { useMemo } from 'react';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Cable, LiveRibbon, Meter, Projector, Swarm, Tag, useGeo } from '../kit/props';
import * as THREE from 'three';
import { glass, glow, metal, plastic } from '../kit/materials';
import { ask, cam, dice, lightHex, N, pick, rd, rng, say, T, task } from '../kit/short';
import { collected, HC, kmax, WORK } from '../models/optics';

type M = keyof typeof WORK;
interface E { x: number; y: number; z: number; vx: number; vy: number; vz: number; on: boolean }
interface S { e: E[]; next: number; r: () => number; photon: number }
const X0 = -1.75, X1 = 1.75, Y = 1.75, K = 1.5; // K: scene speed of a 1 eV electron
const k = (v: Record<string, unknown>) => kmax(v.nm as number, v.metal as M);
/** Photocurrent in nA: one electron per few photons, more photons for the same power at longer wavelengths. */
const current = (v: Record<string, unknown>) => (k(v) > 0 ? (v.power as number) * ((v.nm as number) / 400) * 0.42 * collected(k(v), v.V as number) : 0);
const ray = (nm: number) => (nm < 400 ? '#a06bff' : lightHex(nm));

function Scene({ sim }: { sim: Sim<S> }) {
  const tube = useGeo(() => new THREE.CapsuleGeometry(0.95, 3.4, 16, 48), []), nm = N(sim.v, 'nm');
  const cup = useGeo(() => new THREE.SphereGeometry(0.75, 40, 24, 0, Math.PI, Math.PI * 0.16, Math.PI * 0.68), []);
  const seeds = useMemo(() => { const r = dice(3); return Array.from({ length: 26 }, () => [r(), r() - 0.5, r() - 0.5]); }, []);
  const lamp: [number, number, number] = [1.0, 4.1, 1.5];
  const tint = METAL[T(sim.v, 'metal') as M];
  return (
    <group>
      <Bench w={11} d={6} />
      <group position={[0, Y, 0]}>
        <mesh geometry={tube} rotation={[0, 0, Math.PI / 2]} material={glass('#eaf4f3', 0.07)} renderOrder={5} castShadow />
        <mesh geometry={cup} position={[X0 + 0.45, 0, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow material={tint} />
        <mesh position={[X1, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow material={metal('#c7ccd0', 0.25)}><torusGeometry args={[0.42, 0.045, 14, 44]} /></mesh>
        {[X0 - 1.0, X1 + 0.8].map((x) => <mesh key={x} position={[x + 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={plastic('#26333a', 0.45)} castShadow><cylinderGeometry args={[0.36, 0.36, 0.5, 32]} /></mesh>)}
        {[-1.9, 1.9].map((x) => <mesh key={x} position={[x, -1.32, 0]} material={plastic('#26333a', 0.5)} castShadow><boxGeometry args={[0.3, 0.86, 0.7]} /></mesh>)}
      </group>
      <group position={lamp} rotation={[0, 0, 0]}><group rotation={[0, 0.62, -2.42]}><Projector len={1.2} r={0.26} foot={0} /></group></group>
      {seeds.slice(0, Math.round(4 + N(sim.v, 'power') * 0.22)).map((q, i) => (
        <LiveRibbon key={i} max={26} width={0.035} additive color={ray(nm)} fill={(a) => {
          // a photon drawn as a short wave train; shorter waves for shorter wavelengths
          const f = (q[0] + sim.s.photon) % 1, tx = X0 - 0.2, ty = Y + q[1] * 0.9, tz = q[2] * 0.9;
          for (let j = 0; j < 26; j++) { const u = Math.max(0, Math.min(1, f + (j - 13) * 0.0055)), w = 0.055 * Math.sin((j / 26) * Math.PI) * Math.sin((j * 0.09 * 420) / nm * 6); a[j * 3] = lamp[0] - 0.3 + (tx - lamp[0]) * u + w * 0.7; a[j * 3 + 1] = lamp[1] - 0.25 + (ty - lamp[1] + 0.25) * u + w; a[j * 3 + 2] = lamp[2] - 0.2 + (tz - lamp[2]) * u; }
          return 26;
        }} />
      ))}
      <Swarm count={90} r={0.045} detail={10} material={glow('#ffd34d', 1.2)} place={(i, o) => { const e = sim.s.e[i]; if (!e?.on) { o.scale.setScalar(0); return; } o.position.set(e.x, Y + e.y, e.z); }} />
      <Meter position={[-1.1, 0, 2.0]} w={1.5} color="#2f7f78" lines={() => [current(sim.v).toFixed(2), 'nA  نانوأمبير']} />
      <Meter position={[1.1, 0, 2.0]} w={1.5} color="#e0a526" lines={() => [N(sim.v, 'V').toFixed(2).replace('-', '−'), 'V  فولت']} />
      <Cable color="#1d2427" points={[[-2.85, Y - 0.1, 0], [-3.2, 1.2, 0.7], [-2.7, 0.15, 1.8], [-1.9, 0.08, 2.5], [-1.4, 0.2, 2.42]]} />
      <Cable color="#c43a33" points={[[2.75, Y - 0.1, 0], [3.2, 1.2, 0.7], [2.7, 0.15, 1.8], [1.9, 0.08, 2.5], [1.4, 0.2, 2.42]]} />
      <Cable color="#1d2427" points={[[-0.8, 0.2, 2.42], [-0.3, 0.06, 2.7], [0.3, 0.06, 2.7], [0.8, 0.2, 2.42]]} />
      <Tag at={[X0 - 0.2, Y + 1.25, 0]} tone="gold">{WORK[T(sim.v, 'metal') as M][1]}</Tag><Tag at={[X1 + 0.2, Y + 0.75, 0]}>المصعد الجامع</Tag>
    </group>
  );
}
const METAL: Record<M, THREE.Material> = { Cs: metal('#d9c07a', 0.4), Na: metal('#cfd2d4', 0.4), Ca: metal('#c6c3b8', 0.45), Zn: metal('#9fa9ae', 0.4), Pt: metal('#e3e2dd', 0.3) };

export default defineLab<S>({
  id: 'photoelectric-effect', subject: 'physics', stage: 'dark', reach: 5, wide: true, timed: true, speeds: [0.25, 0.5, 1],
  title: 'التأثير الكهروضوئي', aim: 'اكتشف لماذا يحرّر الضوء البنفسجي الخافت إلكترونات يعجز عنها الأحمر الساطع.',
  params: [
    rng('nm', 'الطول الموجي للضوء', 200, 700, 5, 400, 'nm', { hint: 'أقل من 400 nm أشعة فوق بنفسجية لا تراها العين، ورسمناها بنفسجية.' }),
    rng('power', 'شدة الضوء', 0, 100, 1, 50, '%'), pick('metal', 'فلز المهبط', (Object.keys(WORK) as M[]).map((m) => [m, WORK[m][1]]), 'Na'),
    rng('V', 'الجهد بين القطبين', -5, 5, 0.05, 1, 'V', { hint: 'الجهد السالب يردّ الإلكترونات إلى المهبط.' }),
  ],
  readings: [rd('photon', 'طاقة الفوتون', 'eV'), rd('work', 'دالة الشغل', 'eV'), rd('kmax', 'أكبر طاقة حركية', 'eV'), rd('I', 'التيار', 'nA'), rd('freq', 'التردد', '10¹⁴ Hz', 2)],
  init: () => ({ e: Array.from({ length: 90 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: false })), next: 0, r: dice(9), photon: 0 }),
  step: (s, v, dt) => {
    s.photon += dt * 0.5;
    const km = k(v), acc = ((v.V as number) * K * K) / (2 * (X1 - X0 + 0.2));
    if (km > 0 && (v.power as number) > 0) {
      s.next -= dt;
      if (s.next <= 0) {
        s.next = 0.9 / (v.power as number); const e = s.e.find((q) => !q.on);
        if (e) { const en = km * (1 - s.r() ** 1.5), sp = K * Math.sqrt(en), a = (s.r() - 0.5) * 0.7, b = (s.r() - 0.5) * 0.7; Object.assign(e, { on: true, x: X0 - 0.2, y: (s.r() - 0.5) * 0.8, z: (s.r() - 0.5) * 0.8, vx: sp * Math.cos(a), vy: sp * Math.sin(a) * 0.4, vz: sp * Math.sin(b) * 0.4 }); }
      }
    }
    for (const e of s.e) { if (!e.on) continue; e.vx += acc * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (e.x > X1 || e.x < X0 - 0.3 || Math.hypot(e.y, e.z) > 0.9) e.on = false; }
  },
  read: (_, v) => ({ photon: HC / (v.nm as number), work: WORK[v.metal as M][0], kmax: k(v) > 0 ? k(v) : 0, I: current(v), freq: 2997.92 / (v.nm as number), Vs: Math.max(0, k(v)) }),
  Scene,
  views: [cam('الجهاز كامل', [0.4, 4.2, 9.2], [0, 1.6, 0.2]), cam('داخل الأنبوب', [0.2, 2.5, 4.6], [0, 1.75, 0]), cam('سطح الفلز', [0.9, 2.4, 2.2], [-1.6, 1.75, 0])],
  record: ['metal', 'nm', 'freq', 'power', 'V', 'I', 'Vs'],
  graphs: [
    { title: 'التيار مع الجهد', x: 'V', y: 'I', xLabel: 'الجهد (V)', yLabel: 'التيار (nA)', xRange: [-5, 5], theory: (x, v) => current({ ...v, V: x }) },
    { title: 'جهد الإيقاف مع التردد', x: 'freq', y: 'Vs', xLabel: 'التردد (10¹⁴ Hz)', yLabel: 'جهد الإيقاف (V)', xRange: [0, 16], theory: (x, v) => Math.max(0, x * 0.41357 - WORK[v.metal as M][0]) },
  ],
  missions: [
    task('none', 'ساطع ولا يكفي', 'بفلز الصوديوم اجعل الشدة 100% والتيار صفراً من غير جهد سالب.', 'طاقة كل فوتون أقل من دالة الشغل. زيادة عدد الفوتونات لا تعوّض ضعف الواحد منها.', ({ r, v }) => v.metal === 'Na' && v.power === 100 && Number(r.I) === 0 && (v.V as number) >= 0),
    task('stop', 'أوقف الإلكترونات', 'اضبط جهداً سالباً يوقف التيار بالضبط: أقرب جهد إلى الصفر يجعله معدوماً.', 'هذا جهد الإيقاف، وقيمته بالفولت تساوي أكبر طاقة حركية بالإلكترون فولت.', ({ r, v }) => Number(r.kmax) > 0.2 && Number(r.I) < 0.02 && (v.V as number) < 0 && Math.abs((v.V as number) + Number(r.kmax)) < 0.12),
    task('uv', 'حرّر إلكترونات البلاتين', 'اختر البلاتين واحصل على تيار.', 'البلاتين يمسك إلكتروناته بقوة، فيلزمه ضوء فوق بنفسجي أقصر من 220 nm تقريباً.', ({ r, v }) => v.metal === 'Pt' && Number(r.I) > 0),
    task('planck', 'قِس ثابت بلانك', 'سجّل أربع قراءات بأطوال موجية مختلفة لفلز واحد يتحرر منه إلكترونات، وانظر إلى رسم جهد الإيقاف.', 'ميل الخط h/e، وهو نفسه لكل الفلزات. هكذا قاس ميليكان ثابت بلانك.', ({ rows }) => new Set(rows.filter((q) => Number(q.Vs) > 0).map((q) => q.nm)).size >= 4),
  ],
  learn: [
    say('الضوء حزم من الطاقة', 'اقترح أينشتاين سنة 1905 أن الضوء يصل حزماً تسمى فوتونات، وطاقة الواحد منها تعتمد على التردد فقط. عن هذا التفسير نال جائزة نوبل.', 'E = h f = hc / λ'),
    say('دالة الشغل', 'هي أقل طاقة تلزم لإخراج إلكترون من سطح الفلز. إن زادت طاقة الفوتون عنها صار الباقي طاقة حركية.', 'KE(max) = h f − φ'),
    say('ماذا تفعل الشدة؟', 'زيادة الشدة تعني فوتونات أكثر في الثانية، فتخرج إلكترونات أكثر ويزداد التيار. لكنها لا تزيد طاقة الإلكترون الواحد.'),
    say('جهد الإيقاف', 'الجهد العكسي الذي يمنع حتى أسرع الإلكترونات من الوصول.', 'e V(stop) = KE(max)'),
  ],
  quiz: [
    ask('زدت شدة ضوء يحرّر إلكترونات من فلز، والتردد ثابت. ماذا يزداد؟', 'عدد الإلكترونات المتحررة', ['أكبر طاقة حركية لها', 'دالة الشغل', 'جهد الإيقاف'], 'الشدة تزيد عدد الفوتونات لا طاقة كل فوتون.'),
    ask('دالة شغل فلز 2 eV وسقط عليه فوتون طاقته 5 eV. كم أكبر طاقة حركية؟', '3 eV', ['7 eV', '2.5 eV', '10 eV'], 'KE = 5 − 2.'),
    ask('أي ضوء طاقة فوتونه أكبر؟', 'البنفسجي', ['الأحمر', 'الأخضر', 'كلها متساوية'], 'طاقة الفوتون تتناسب عكسياً مع الطول الموجي.'),
    ask('لم يخرج أي إلكترون من سطح فلز رغم ضوء ساطع. ما الحل؟', 'استخدام ضوء تردده أكبر', ['زيادة الشدة أكثر', 'الانتظار وقتاً أطول', 'تقريب المصباح'], 'التردد أقل من تردد العتبة، ولا يعوّضه لا الوقت ولا الشدة.'),
    ask('ما الذي يمثله ميل خط جهد الإيقاف مع التردد؟', 'h/e', ['دالة الشغل', 'شحنة الإلكترون', 'سرعة الضوء'], 'من eV = hf − φ يكون الميل h/e.'),
  ],
  note: 'سرعة الإلكترونات مبطّأة كثيراً، وعدد الفوتونات المرسوم رمزي. الجهود والطاقات محسوبة بقيمها الحقيقية.',
});
