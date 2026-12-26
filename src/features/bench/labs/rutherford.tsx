import { useMemo } from 'react';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Panel, Projector, Swarm, Tag } from '../kit/props';
import { glow, matte, membrane, metal } from '../kit/materials';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';
import { closest, KE2 } from '../models/matter';

const EL = { Al: [13, 'ألمنيوم', 27], Cu: [29, 'نحاس', 64], Ag: [47, 'فضة', 108], Au: [79, 'ذهب', 197] } as const;
const U = 1 / 42, NA = 26, RING = 4.6; // units per fm, alphas in flight, detector radius
interface A { x: number; y: number; z: number; vx: number; vy: number; vz: number; b: number; ca: number; sa: number; on: boolean; tr: number[] }
interface S { a: A[]; bins: Float64Array; total: number; back: number; r: () => number; wait: number; flash: { x: number; y: number; z: number; t: number }[]; near: number }
const Z = (v: Record<string, unknown>) => EL[v.el as keyof typeof EL][0];
const fire = (s: S, a: A, v: Record<string, unknown>) => {
  const b = Math.sqrt(s.r()) * (v.b as number), g = s.r() * Math.PI * 2;
  Object.assign(a, { x: -RING / U * 0.92, y: b, z: 0, vx: 1, vy: 0, b, ca: Math.cos(g), sa: Math.sin(g), on: true, tr: [] });
};
function Scene({ sim }: { sim: Sim<S> }) {
  const n = EL[T(sim.v, 'el') as keyof typeof EL], thom = sim.v.model === 'thomson';
  const nuc = useMemo(() => { const r = dice(2); return Array.from({ length: n[2] }, () => { const u = r() * 2 - 1, a = r() * 6.283, q = Math.cbrt(r()), w = Math.sqrt(1 - u * u); return [w * Math.cos(a) * q, u * q, w * Math.sin(a) * q]; }); }, [n]);
  const R0 = 1.2 * Math.cbrt(n[2]) * U * 1.5; // drawn half as big again
  const hist = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#08130f'; g.fillRect(0, 0, W, H); const b = sim.s.bins, m = Math.log10(Math.max(10, ...b) * 1.3);
    g.fillStyle = '#5fe0a0'; for (let i = 0; i < 18; i++) { const h = b[i] > 0 ? (Math.log10(b[i]) + 0.35) / (m + 0.35) : 0; g.fillRect(W * (0.07 + i * 0.05) + 1, H * 0.86 - h * H * 0.72, W * 0.05 - 3, h * H * 0.72); }
    g.fillStyle = '#b9d9ca'; g.font = `600 ${H * 0.075}px monospace`; g.textAlign = 'center'; for (const d of [0, 60, 120, 180]) g.fillText(`${d}°`, W * (0.07 + (d / 180) * 0.9), H * 0.96);
  }, [sim]);
  return (
    <group>
      <group position={[-RING - 0.5, 0, 0]}><Projector len={1.4} r={0.42} foot={0} color="#39454a" /><Tag at={[-0.7, 0.75, 0]}>مصدر جسيمات ألفا</Tag></group>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={metal('#6f7b80', 0.35)}><torusGeometry args={[RING, 0.05, 14, 160]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[RING - 0.02, 0.14, 4, 160, Math.PI * 1.9]} /><meshStandardMaterial color="#203b34" emissive="#2ec27e" emissiveIntensity={0.1} transparent opacity={0.5} /></mesh>
      {thom
        ? <mesh material={membrane('#e08a6a', 0.16, 0.6)}><sphereGeometry args={[2.1, 48, 32]} /></mesh>
        : <Swarm count={n[2]} r={R0 * 0.3} detail={12} material={matte('#ffffff', 0.4)} place={(i, o, c) => { const q = nuc[i], w = 0.03 * R0; o.position.set(q[0] * R0 + w * Math.sin(sim.wall * 9 + i), q[1] * R0 + w * Math.cos(sim.wall * 8 + i * 2), q[2] * R0); c.set(i < n[0] ? '#e2553d' : '#8b97a0'); }} />}
      <Swarm count={NA} r={0.06} detail={12} material={glow('#ffd76a', 1.4)} place={(i, o) => { const a = sim.s.a[i]; if (!a.on) { o.scale.setScalar(0); return; } o.position.set(a.x * U, a.y * a.ca * U, a.y * a.sa * U); }} />
      {sim.s.a.slice(0, NA).map((_, i) => <LiveRibbon key={i} max={150} width={0.022} additive opacity={0.55} color="#e6a93c" fill={(out) => { const a = sim.s.a[i]; if (!a.on) return 0; const m = Math.min(150, a.tr.length / 2); for (let k = 0; k < m; k++) { const y = a.tr[k * 2 + 1]; out[k * 3] = a.tr[k * 2] * U; out[k * 3 + 1] = y * a.ca * U; out[k * 3 + 2] = y * a.sa * U; } return m; }} />)}
      <Swarm count={24} r={0.12} detail={10} material={glow('#7dffb8', 3)} place={(i, o) => { const f = sim.s.flash[i]; if (!f || f.t <= 0) { o.scale.setScalar(0); return; } o.position.set(f.x, f.y, f.z); o.scale.setScalar(f.t); }} />
      <Panel position={[2.6, 3.4, -3.4]} w={3.6} h={2} px={620} every={0.2} draw={hist} /><Tag at={[2.6, 4.75, -3.4]}>عدد الجسيمات في كل زاوية (مقياس لوغاريتمي)</Tag>
      <Tag at={[0, thom ? 2.45 : R0 + 0.45, 0]} tone="gold">{thom ? 'ذرة طومسون' : `نواة ${n[1]}، Z = ${n[0]}`}</Tag>
    </group>
  );
}

export default defineLab<S>({
  id: 'rutherford-scattering', subject: 'physics', stage: 'dark', reach: 5.5, wide: true, timed: true, speeds: [0.25, 1, 3],
  title: 'تجربة رذرفورد', aim: 'أطلق جسيمات ألفا على ذرة، واستنتج من ارتدادها أن الذرة فراغ في وسطه نواة صغيرة.',
  params: [
    pick('model', 'نموذج الذرة', [['rutherford', 'رذرفورد: نواة'], ['thomson', 'طومسون: شحنة موزعة']], 'rutherford', { restarts: true }),
    pick('el', 'الهدف', (Object.keys(EL) as (keyof typeof EL)[]).map((k) => [k, EL[k][1]]), 'Au', { restarts: true }), rng('E', 'طاقة جسيمات ألفا', 3, 9, 0.1, 5.5, 'MeV', { restarts: true }),
    rng('b', 'اتساع الحزمة حول النواة', 10, 120, 5, 70, 'fm', { restarts: true, hint: 'الحزمة الحقيقية أوسع من هذا بملايين المرات، ولذلك يندر أن يقترب جسيم من النواة.' }),
  ],
  readings: [rd('total', 'جسيمات وصلت', '', 0), rd('back', 'ارتدت أكثر من 90°', '', 0), rd('pct', 'نسبة المرتدة', '%', 1), rd('d', 'أقرب مسافة ممكنة', 'fm', 1), rd('near', 'أقرب مسافة حدثت', 'fm', 1)],
  init: () => ({ a: Array.from({ length: NA }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, b: 0, ca: 1, sa: 0, on: false, tr: [] })), bins: new Float64Array(18), total: 0, back: 0, r: dice(12), wait: 0, flash: Array.from({ length: 24 }, () => ({ x: 0, y: 0, z: 0, t: 0 })), near: Infinity }),
  step: (s, v, dt) => {
    s.wait -= dt; if (s.wait <= 0) { s.wait = 0.075; const a = s.a.find((q) => !q.on); if (a) fire(s, a, v); }
    for (const f of s.flash) f.t = Math.max(0, f.t - dt * 2.4);
    const k = (Z(v) * 2 * KE2) / (2 * (v.E as number)), sp = 210, big = v.model === 'thomson' ? 88 : 0; // k: with v∞ = 1, a = k/r²
    for (const a of s.a) {
      if (!a.on) continue; let left = dt * sp;
      for (let q = 0; q < 40 && left > 0; q++) {
        const r = Math.hypot(a.x, a.y), h = Math.min(left, Math.max(0.25, r * 0.06)); left -= h;
        const f = r > big ? k / (r * r * r) : k / big ** 3; // inside a spread-out charge the push fades to zero
        a.vx += a.x * f * h; a.vy += a.y * f * h; a.x += a.vx * h; a.y += a.vy * h; s.near = Math.min(s.near, r);
      }
      const t = a.tr, n = t.length; if (!n || Math.hypot(t[n - 2] - a.x, t[n - 1] - a.y) > 3) { if (n < 300) t.push(a.x, a.y); }
      if (Math.hypot(a.x, a.y) * U > RING && a.x * a.vx + a.y * a.vy > 0) {
        const th = (Math.acos(a.vx / Math.hypot(a.vx, a.vy)) * 180) / Math.PI; a.on = false; s.total++; s.bins[Math.min(17, Math.floor(th / 10))]++; if (th > 90) s.back++;
        const f = s.flash.reduce((m, w) => (w.t < m.t ? w : m)); f.x = a.x * U; f.y = a.y * a.ca * U; f.z = a.y * a.sa * U; f.t = 1;
      }
    }
  },
  read: (s, v) => ({ total: s.total, back: s.back, pct: s.total ? (100 * s.back) / s.total : 0, d: closest(v.E as number, Z(v)), near: Number.isFinite(s.near) ? s.near : '—', iE: 10 / (v.E as number) }),
  Scene,
  views: [cam('المشهد كامل', [-1.5, 6.0, 10.5], [0, 0.6, 0]), cam('قرب النواة', [0.6, 1.0, 3.2], [0, 0, 0]), cam('من جهة المصدر', [-8.5, 1.8, 1.6], [1, 0, 0])],
  record: ['el', 'E', 'b', 'total', 'pct', 'd'],
  graphs: [{ title: 'أقرب مسافة مع مقلوب الطاقة', x: 'iE', y: 'd', xLabel: '10 ÷ الطاقة (MeV⁻¹)', yLabel: 'أقرب مسافة (fm)', theory: (x, v) => (2 * Z(v) * KE2 * x) / 10 }],
  missions: [
    task('thomson', 'لو كان طومسون محقاً', 'اختر نموذج طومسون وانتظر 60 جسيماً.', 'لم يرتد شيء، بل انحرفت الجسيمات انحرافاً صغيراً. هذا ما توقعه رذرفورد قبل التجربة.', ({ s, v }) => v.model === 'thomson' && s.total >= 60 && s.back === 0),
    task('back', 'المفاجأة', 'بنموذج رذرفورد التقط خمسة جسيمات مرتدة إلى الخلف.', 'لا يردّ جسيماً سريعاً ثقيلاً إلا شحنة موجبة مركّزة في مكان صغير جداً: النواة.', ({ s, v }) => v.model === 'rutherford' && s.back >= 5),
    task('light', 'هدف أخف', 'قارن نسبة المرتدة من الذهب ومن الألمنيوم بعد 100 جسيم لكل منهما، وسجّل القراءتين.', 'شحنة نواة الذهب ستة أمثال شحنة الألمنيوم، فتدفع ألفا بقوة أكبر.', ({ rows }) => ['Au', 'Al'].every((e) => rows.some((q) => q.el === e && Number(q.total) >= 100))),
  ],
  learn: [
    say('توقّع خاطئ', 'سنة 1909 أطلق غايغر ومارسدن جسيمات ألفا على صفيحة ذهب رقيقة. مرّ معظمها كأن الصفيحة غير موجودة، لكن نحو واحد من كل ثمانية آلاف ارتد إلى الخلف.'),
    say('الاستنتاج', 'معظم الذرة فراغ، وفي وسطها نواة موجبة تحمل كل كتلتها تقريباً. نصف قطرها أصغر من الذرة بنحو عشرة آلاف مرة.'),
    say('كم يقترب الجسيم؟', 'في التصادم المباشر يتوقف الجسيم لحظة حين تتحوّل طاقته الحركية كلها إلى طاقة وضع كهربائية.', 'd = k (2e)(Ze) / E'),
    say('زاوية الانحراف', 'b هي بُعد خط سير الجسيم عن مركز النواة. كلما صغرت كبرت الزاوية.', 'tan(θ/2) = d / 2b'),
  ],
  quiz: [
    ask('ماذا يدل مرور معظم جسيمات ألفا من غير انحراف؟', 'معظم حجم الذرة فراغ', ['الذرة لا شحنة لها', 'النواة سالبة', 'الذهب مادة لينة'], 'لو كانت الكتلة موزعة لانحرفت كلها قليلاً.'),
    ask('ما شحنة النواة التي استنتجها رذرفورد؟', 'موجبة', ['سالبة', 'متعادلة', 'متغيّرة'], 'جسيمات ألفا موجبة وقد تنافرت معها.'),
    ask('زدت طاقة جسيمات ألفا. ماذا يحدث لأقرب مسافة؟', 'تقل', ['تزداد', 'لا تتغيّر', 'تتضاعف'], 'd تتناسب عكسياً مع الطاقة.'),
    ask('لماذا اختير الذهب؟', 'يمكن طرقه إلى صفيحة رقيقة جداً ونواته كبيرة الشحنة', ['لأنه أغلى', 'لأنه مشع', 'لأنه أخف الفلزات'], 'الصفيحة الرقيقة تجعل الجسيم يلاقي نواة واحدة على الأكثر.'),
    ask('أي الجسيمات ينحرف بزاوية أكبر؟', 'الذي يمر أقرب إلى مركز النواة', ['الأبعد عن النواة', 'الأسرع', 'الأثقل'], 'القوة الكهربائية تزداد بشدة كلما قلّت المسافة.'),
  ],
  note: 'النواة مكبّرة مرة ونصف لتُرى. لو رُسمت الذرة كلها بهذا المقياس لكان قطرها مئات الأمتار.',
});

