import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { LiveRibbon, Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, matte } from '../kit/materials';
import { CORE, INNER, R, arrival, fan, shadow, shaking, type Ray } from '../models/earth';
import { ask, B, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const U = 3.3 / R, SH = [[R, '#8a6f52', 'الوشاح'], [CORE, '#d8a23a', 'اللب الخارجي'], [INNER, '#f0dca0', 'اللب الداخلي']] as const;
const STATIONS = [12, 28, 45, 62, 80, 97, 115, 135, 160];
interface S { t: number; on: boolean; got: Record<number, [number | null, number | null]>; r: number }
const key = (v: Values) => `${v.wave}:${B(v, 'solid') ? 'solid' : 'liquid'}`;
/** Rays are traced once per setting, not every frame. */
const CACHE = new Map<string, Ray[]>();
const rays = (v: Values) => { const k = key(v); let q = CACHE.get(k); if (!q) { q = fan(T(v, 'wave') === 'S' ? 'S' : 'P', !B(v, 'solid'), 2.2).filter((x) => x.pts.length > 3); CACHE.set(k, q); } return q; };
const AT = new Map<string, number | null>();
/** Travel times are traced once per (wave, core, distance) and kept: the scene asks for them every frame. */
const when = (deg: number, w: 'P' | 'S', liquid: boolean): number | null => { const k = `${w}${liquid}${Math.round(deg)}`; if (!AT.has(k)) AT.set(k, arrival(Math.round(deg), w, liquid)); return AT.get(k)!; };
const SHADOW = new Map<string, [number, number] | null>();
const shad = (v: Values) => { const k = key(v); if (!SHADOW.has(k)) SHADOW.set(k, shadow(T(v, 'wave') === 'S' ? 'S' : 'P', !B(v, 'solid'))); return SHADOW.get(k)!; };
const at = (r: number, th: number, o: Float32Array, i: number) => { o[i] = Math.sin(th) * r * U; o[i + 1] = Math.cos(th) * r * U; o[i + 2] = 0; };
const km = (deg: number) => (deg / 180) * Math.PI * R;

function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, qs = rays(v), now = sim.s.t, sel = N(v, 'st'), sg = shad(v), wave = T(v, 'wave') as 'P' | 'S';
  const rings = useMemo(() => SH.map(([r], i) => ({ r: r * U, inner: (SH[i + 1]?.[0] ?? 0) * U })), []);
  const dot = useGeo(() => new THREE.CircleGeometry(0.055, 14), []);
  const trace = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const T0 = 1500, X = (s: number) => W * (0.06 + (0.92 * s) / T0);
    g.strokeStyle = '#d5cfbf'; g.beginPath(); for (let s = 0; s <= T0; s += 300) { g.moveTo(X(s), 0); g.lineTo(X(s), H * 0.82); } g.stroke();
    g.fillStyle = '#16252c'; g.font = `700 ${H * 0.11}px sans-serif`; g.textAlign = 'center'; g.direction = 'rtl';
    for (let s = 0; s <= T0; s += 300) g.fillText(`${s / 60} د`, X(s), H * 0.96);
    const tp = when(sel, 'P', !B(v, 'solid')), tsS = when(sel, 'S', !B(v, 'solid')), mid = H * 0.44, amp = (m: number) => H * 0.3 * Math.min(1, Math.max(0.05, shaking(N(v, 'mag'), km(sel)) / 6)) * m;
    g.strokeStyle = '#16252c'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), mid);
    for (let s = 0; s <= Math.min(now, T0); s += 2) { const dP = tp !== null ? s - tp : -1, dS = tsS !== null ? s - tsS : -1; let y = mid + Math.sin(s * 4.1) * H * 0.012; if (dP > 0) y += Math.sin(dP * 2.6) * amp(0.45) * Math.exp(-dP / 70); if (dS > 0) y += Math.sin(dS * 1.6) * amp(1) * Math.exp(-dS / 110); g.lineTo(X(s), y); }
    g.stroke(); g.textAlign = 'right';
    for (const [t2, lb, c] of [[tp, 'P', '#2f6fb0'], [tsS, 'S', '#c8322b']] as const) if (t2 !== null && now > t2) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(X(t2), H * 0.08); g.lineTo(X(t2), H * 0.82); g.stroke(); g.fillStyle = c; g.fillText(lb, X(t2) - 4, H * 0.14); }
    g.fillStyle = '#16252c'; g.fillText(`المحطة على بُعد ${sel}°`, W * 0.97, H * 0.14);
  }, [sim, sel, now, v]);
  return (
    <group>
      {rings.map((q, i) => <mesh key={i} position={[0, 0, -0.04 + i * 0.012]}><circleGeometry args={[q.r, 96]} /><meshBasicMaterial color={SH[i][1]} /></mesh>)}
      <mesh position={[0, 0, 0.001]}><ringGeometry args={[3.3 - 0.035, 3.3, 96]} /><meshBasicMaterial color="#4a5560" /></mesh>
      {SH.map(([r, , name], i) => <Tag key={i} at={[(i ? 0 : -1.0), ((r + (SH[i + 1]?.[0] ?? 0)) / 2) * U * -1, 0.1]}>{name}</Tag>)}
      {qs.map((q, i) => <LiveRibbon key={i} max={80} width={0.018} additive color={wave === 'P' ? '#7fd8ff' : '#ffb06a'} opacity={0.85} fill={(o) => { if (q.stopped) return 0; let n = 0; for (let j = 0; j < q.pts.length && j < 80; j++) { if (q.ts[j] > now) { if (j === 0) return 0; const a = q.pts[j - 1], b = q.pts[j], f = (now - q.ts[j - 1]) / Math.max(1, q.ts[j] - q.ts[j - 1]); at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, o, n * 3); n++; break; } at(q.pts[j][0], q.pts[j][1], o, n * 3); n++; } return n > 1 ? n : 0; }} />)}
      {sg && <mesh position={[0, 0, 0.002]} rotation={[0, 0, -((sg[0] + sg[1]) / 2 / 180) * Math.PI]}><ringGeometry args={[3.3, 3.62, 64, 1, -(((sg[1] - sg[0]) / 180) * Math.PI) / 2, ((sg[1] - sg[0]) / 180) * Math.PI]} /><meshBasicMaterial color="#c8322b" transparent opacity={0.5} /></mesh>}
      {sg && <Tag at={[Math.sin((((sg[0] + sg[1]) / 2) * Math.PI) / 180) * 4.1, Math.cos((((sg[0] + sg[1]) / 2) * Math.PI) / 180) * 4.1, 0]} tone="red">{`منطقة الظل ${sg[0].toFixed(0)}° – ${sg[1].toFixed(0)}°`}</Tag>}
      <Swarm count={STATIONS.length * 2} r={1} geometry={dot} material={matte('#ffffff', 0.5)} place={(i, o, c) => { const s = STATIONS[i % STATIONS.length], side = i < STATIONS.length ? 1 : -1, a = (s * Math.PI) / 180; o.position.set(Math.sin(a) * 3.38 * side, Math.cos(a) * 3.38, 0.02); const t2 = when(s, wave, !B(v, 'solid')); c.set(t2 !== null && now > t2 ? (wave === 'P' ? '#7fd8ff' : '#ffb06a') : '#8a9aa6'); o.scale.setScalar(s === sel && side === 1 ? 1.6 : 1); }} />
      <group position={[0, 3.3, 0.05]}><mesh material={glow('#ffd27a', 2)}><circleGeometry args={[0.1 + (now < 40 ? 0.1 - now / 400 : 0), 18]} /></mesh><Tag at={[0, 0.35, 0]} tone="gold">{`بؤرة الزلزال ${N(v, 'mag').toFixed(1)}`}</Tag></group>
      <Panel position={[0, -4.35, 0]} w={7.2} h={1.75} px={1000} every={0.08} draw={trace} />
    </group>
  );
}
export default defineLab<S>({
  id: 'earth-sciences', subject: 'earth', stage: 'dark', reach: 7, wide: true, timed: true, autoplay: true, speeds: [4, 12, 40],
  title: 'باطن الأرض والموجات الزلزالية', aim: 'لم ينزل أحد إلى مركز الأرض. اقرأ باطنها كما يقرؤه الجيولوجيون: من طريق الموجات الزلزالية.',
  params: [pick('wave', 'الموجة المرسومة', [['P', 'الأولية P (ضغط)'], ['S', 'الثانوية S (قص)']], 'P'), rng('mag', 'قوة الزلزال', 4, 8.5, 0.1, 6.2, 'درجة'), rng('st', 'المحطة المختارة', 10, 170, 5, 45, '°'), flip('solid', 'افترض أن اللب الخارجي صلب', false, { hint: 'تجربة فكرية: ماذا كنا سنرى لو كان صلباً؟' })],
  readings: [rd('t', 'الزمن منذ الزلزال', 'ث', 0), rd('tp', 'وصلت P بعد', 'ث', 0), rd('ts', 'وصلت S بعد', 'ث', 0), rd('gap', 'فرق S−P', 'ث', 0), rd('dist', 'المسافة من الفرق', 'km', 0), rd('shake', 'شدة الهزّة عند المحطة'), rd('shadow', 'منطقة الظل')],
  init: () => ({ t: 0, on: true, got: {}, r: 0 }),
  step: (s, _v, dt) => { s.t += dt * 26; if (s.t > 1500) s.t = 0; },
  read: (s, v) => { const liquid = !B(v, 'solid'), d = N(v, 'st'), tp = when(d, 'P', liquid), ts = when(d, 'S', liquid), sg = shad(v), sk = shaking(N(v, 'mag'), km(d)); return { t: s.t, tp: tp ?? 0, ts: ts ?? 0, gap: tp !== null && ts !== null ? ts - tp : 0, dist: tp !== null && ts !== null ? (ts - tp) * 8.4 : 0, real: km(d), shake: sk > 5 ? 'شديدة' : sk > 3.5 ? 'محسوسة بقوة' : sk > 2 ? 'محسوسة' : 'بالأجهزة فقط', shadow: sg ? `\u2066${sg[0].toFixed(0)}° – ${sg[1].toFixed(0)}°\u2069` : 'لا ظل', mag: N(v, 'mag'), deg: d, core: liquid ? 'سائل' : 'صلب (افتراض)' }; },
  action: { label: () => 'زلزال جديد', run: (s) => { s.t = 0; } },
  Scene,
  views: [cam('مقطع الأرض', [0, -0.5, 12.6], [0, -0.5, 0]), cam('اللب', [0, 0, 5.2], [0, 0.2, 0]), cam('السجل الزلزالي', [0, -4.3, 4.6], [0, -4.5, 0])],
  record: ['deg', 'tp', 'ts', 'gap', 'real'],
  graphs: [{ title: 'زمن وصول P مع المسافة', x: 'deg', y: 'tp', xLabel: 'البعد (°)', yLabel: 'الزمن (ث)' }],
  missions: [
    task('shadow', 'الظل الذي كشف اللب', 'شغّل موجة P ولاحظ القوس الذي لا تصله أي موجة.', 'بين 103° و142° في الواقع لا تصل P مباشرة: اللب يكسر الموجات بعيداً عن هذا القوس. هكذا اكتشف جوتنبرج اللب سنة 1913.', ({ v, r }) => v.wave === 'P' && String(r.shadow) !== 'لا ظل'),
    task('sshadow', 'لماذا نعرف أن اللب سائل؟', 'اختر موجة S وجرّب محطة على بُعد أكثر من 120°.', 'موجة S لا تمر في السوائل أبداً، فنصف الكرة البعيد لا يستقبلها. هذا أقوى دليل على أن اللب الخارجي منصهر.', ({ v, r }) => v.wave === 'S' && !B(v, 'solid') && N(v, 'st') > 120 && Number(r.ts) === 0),
    task('what-if', 'ماذا لو كان صلباً؟', 'فعّل افتراض اللب الصلب مع موجة S وقارن.', 'لو كان صلباً لوصلت S إلى كل مكان تقريباً كما تفعل P. الواقع يقول غير ذلك.', ({ v }) => v.wave === 'S' && B(v, 'solid')),
    task('locate', 'حدّد بُعد الزلزال', 'سجّل فرق S−P عند ثلاث محطات مختلفة.', 'كل ثانية في الفرق تعني نحو 8 km. ثلاث محطات تكفي لتحديد مكان البؤرة بالتقاطع، وهذا ما تفعله مراصد الزلازل فعلاً.', ({ rows }) => new Set(rows.filter((q) => Number(q.gap) > 0).map((q) => q.deg)).size >= 3),
  ],
  learn: [
    say('موجتان', 'P موجة ضغط تمرّ في الصلب والسائل والغاز وهي الأسرع، و S موجة قص لا تمرّ إلا في الصلب.'),
    say('كيف نقرأ الباطن؟', 'سرعة الموجة تتغيّر مع المادة، فتنكسر كما ينكسر الضوء في الماء. من زوايا وصولها رسمنا طبقات الأرض.'),
    say('اللب', 'جوتنبرج حدّد حدّ اللب سنة 1913 من منطقة الظل، وإنجه ليمان اكتشفت اللب الداخلي الصلب سنة 1936 من موجات ضعيفة وصلت إلى الظل.'),
    say('تحديد المكان', 'الفرق بين وصول S و P يعطي البعد، وثلاث محطات تعطي الموقع.', 'd ≈ 8.4 × (t_S − t_P)'),
    say('من الأردن', 'الأردن على صدع البحر الميت التحويلي. زلزال أريحا 1927 بلغت قوته نحو 6.2 وتضرّرت منه عمّان ونابلس، ومرصد الزلازل الأردني يراقب المنطقة اليوم.'),
  ],
  quiz: [
    ask('لماذا لا تمرّ موجة S في اللب الخارجي؟', 'لأنه سائل ولا يقاوم القص', ['لأنه بارد', 'لأنه بعيد', 'لأنها بطيئة'], 'السوائل لا تنقل موجات القص.'),
    ask('أي الموجتين تصل أولاً؟', 'P', ['S', 'تصلان معاً', 'يختلف كل مرة'], 'ولهذا سُمّيت الأولية.'),
    ask('فرق S−P عند محطة 60 ثانية. البعد تقريباً؟', 'نحو 500 km', ['نحو 60 km', 'نحو 5000 km', 'لا يمكن معرفته'], '8.4 × 60 ≈ 500 km.'),
    ask('ماذا تعني منطقة الظل؟', 'قوس لا تصله الموجة المباشرة', ['مكان مظلم', 'مركز الزلزال', 'منطقة بلا محطات'], 'سببها انكسار الموجات عند اللب.'),
    ask('زيادة درجة واحدة على مقياس الزلازل تعني طاقة أكبر بنحو…', '32 مرة', ['مرتين', '10 مرات', '100 مرة'], 'الطاقة ترتفع بأس 1.5.'),
  ],
  note: 'نموذج مبسّط لسرعات PREM في مقطع واحد من الأرض. زمن وصول P عند 90° هنا نحو 13.3 دقيقة مقابل 13.0 في الواقع، ومنطقة ظل P تبدأ عند 105° مقابل 103°.',
});
