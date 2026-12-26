import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Arrow, LiveRibbon, Tag, lathe, useGeo } from '../kit/props';
import { matte, metal, woodMat } from '../kit/materials';
import { BALLS, G, fly, idealRange, launch, type Ball, type Shot } from '../models/projectile';

interface S extends Shot { armed: boolean; path: number[]; old: { p: number[]; color: string }[]; last: number }
const PIVOT = 0;
const COLORS = ['#7a8f99', '#a08a5a', '#6f8f7a', '#8d7a94'];

function Ground() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!;
    g.fillStyle = '#5f7a40'; g.fillRect(0, 0, 512, 512);
    let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { g.strokeStyle = ['#4f6a36', '#6f8a4a', '#44602f', '#7d9156'][Math.floor(r() * 4)]; g.globalAlpha = 0.5; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 3 - r() * 5); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(84, 48); t.anisotropy = 8; return t;
  }, []);
  const line = matte('#f5f3ea', 0.9);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[42, -0.01, 0]} receiveShadow><planeGeometry args={[420, 240]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>
      <Hills />
      {Array.from({ length: 21 }, (_, i) => i * 5).map((x) => (
        <mesh key={x} position={[x, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={line} receiveShadow><planeGeometry args={[x % 10 ? 0.07 : 0.14, x % 10 ? 5 : 9]} /></mesh>
      ))}
      {Array.from({ length: 10 }, (_, i) => (i + 1) * 10).map((x) => <Tag key={x} at={[x, 0.1, 5.4]}><span className="bench-num">{x} m</span></Tag>)}
    </group>
  );
}

/** Low hills around the field, fading into the haze with distance. */
function Hills() {
  const g = useMemo(() => {
    const pos: number[] = [], col: number[] = [], idx: number[] = [], n = 160, a = new THREE.Color(), haze = new THREE.Color('#c3d4d6');
    for (let ring = 0; ring < 3; ring++) {
      const R = 105 + ring * 42, base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2, h = (5 + ring * 5) * (0.55 + 0.3 * Math.sin(t * 5 + ring * 2) + 0.22 * Math.sin(t * 11 + ring) + 0.1 * Math.sin(t * 23));
        for (let k = 0; k < 2; k++) { pos.push(40 + Math.cos(t) * (R + k * 14), k ? Math.max(1, h) : -1, Math.sin(t) * (R + k * 14)); a.set(k ? '#7f9a63' : '#6b8850').lerp(haze, 0.3 + ring * 0.26); col.push(a.r, a.g, a.b); }
        if (i < n) { const o = base + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); return q;
  }, []);
  return <mesh geometry={g}><meshBasicMaterial vertexColors side={THREE.DoubleSide} toneMapped={false} /></mesh>;
}

function Launcher({ sim }: { sim: Sim<S> }) {
  const tube = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null);
  useFrame(() => {
    if (tube.current) tube.current.rotation.z = (sim.num('angle') * Math.PI) / 180;
    if (body.current) body.current.position.y = sim.num('h0');
  });
  const barrel = useGeo(() => lathe([[0, -1.75], [0.12, -1.72], [0.16, -1.6], [0.1, -1.5], [0.3, -1.42], [0.36, -1.25], [0.36, -0.7], [0.4, -0.66], [0.4, -0.58], [0.33, -0.54], [0.29, 0.75], [0.36, 0.86], [0.37, 1.0], [0.26, 1.0], [0.24, 0.7]]), []);
  const bronze = metal('#b98a4a', 0.34), iron = metal('#53595c', 0.5), wood = woodMat();
  return (
    <group>
      <group ref={body}>
        <group ref={tube}>
          <mesh geometry={barrel} rotation={[0, 0, -Math.PI / 2]} castShadow material={bronze} />
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[-0.25, 0, 0]} castShadow material={bronze}><cylinderGeometry args={[0.1, 0.1, 1.1, 18]} /></mesh>
        </group>
        {[-0.48, 0.48].map((z) => (
          <group key={z}>
            <mesh position={[-0.95, -0.34, z]} rotation={[0, 0, 0.32]} castShadow material={wood}><boxGeometry args={[2.3, 0.36, 0.12]} /></mesh>
            <group position={[-0.25, -0.2, z * 1.5]}>
              <mesh castShadow material={wood}><torusGeometry args={[0.72, 0.065, 12, 48]} /></mesh>
              <mesh material={iron}><torusGeometry args={[0.785, 0.025, 8, 48]} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={iron}><cylinderGeometry args={[0.12, 0.12, 0.2, 18]} /></mesh>
              {Array.from({ length: 10 }, (_, i) => <mesh key={i} rotation={[0, 0, (i * Math.PI) / 5]} material={wood}><boxGeometry args={[0.05, 1.4, 0.05]} /></mesh>).slice(0, 5)}
            </group>
          </group>
        ))}
      </group>
      <Tower sim={sim} />
    </group>
  );
}
function Tower({ sim }: { sim: Sim<S> }) {
  const m = useRef<THREE.Group>(null);
  useFrame(() => { if (m.current) { const h = Math.max(0.02, sim.num('h0') - 0.95); m.current.visible = h > 0.05; m.current.scale.y = h; } });
  return <group ref={m}>{[[-1.3, -0.7], [0.2, -0.7], [-1.3, 0.7], [0.2, 0.7]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.5, z]} castShadow material={woodMat()}><boxGeometry args={[0.16, 1, 0.16]} /></mesh>)}<mesh position={[-0.55, 0.96, 0]} castShadow material={woodMat()}><boxGeometry args={[1.9, 0.08, 1.7]} /></mesh></group>;
}

function Target({ sim }: { sim: Sim<S> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => { if (g.current) g.current.position.x = sim.num('target'); });
  return (
    <group ref={g}>
      {[[1.5, '#f4efe2'], [1.0, '#c8322b'], [0.5, '#f4efe2'], [0.18, '#c8322b']].map(([r, c], i) => <mesh key={i} position={[0, 0.02 + i * 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={matte(c as string, 0.8)}><circleGeometry args={[r as number, 48]} /></mesh>)}
      <mesh position={[0, 1.1, -1.7]} castShadow material={metal('#c7ccd0', 0.3)}><cylinderGeometry args={[0.04, 0.04, 2.2, 10]} /></mesh>
      <mesh position={[0.5, 1.9, -1.7]} castShadow><planeGeometry args={[1, 0.6]} /><meshStandardMaterial color="#c8322b" side={THREE.DoubleSide} roughness={0.8} /></mesh>
    </group>
  );
}

const put = (p: number[]) => (a: Float32Array) => { const n = p.length / 2; for (let i = 0; i < n; i++) { a[i * 3] = p[i * 2]; a[i * 3 + 1] = p[i * 2 + 1] + 0.02; a[i * 3 + 2] = 0; } return n; };
const MAX = 420;

function Scene({ sim }: { sim: Sim<S> }) {
  const ball = useRef<THREE.Group>(null);
  const vx = useMemo(() => new THREE.Vector3(), []), vy = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const b = ball.current, s = sim.s; if (!b) return;
    const r = Math.max(0.24, BALLS[sim.v.ball as Ball].d * 1.1);
    b.scale.setScalar(r);
    if (s.armed) b.position.set(PIVOT, sim.num('h0'), 0); else b.position.set(s.x, s.y + (s.landed ? r : 0), 0);
    b.rotation.z = -s.x * 1.5;
  });
  const look: Record<Ball, string> = { iron: '#4a5054', football: '#f2f0ea', tennis: '#cfe04a', beach: '#e9743c' };
  return (
    <group>
      <Ground /><Launcher sim={sim} /><Target sim={sim} />
      <group ref={ball}>
        <mesh castShadow material={sim.v.ball === 'iron' ? metal('#565d61', 0.42) : matte(look[sim.v.ball as Ball], 0.55)}><sphereGeometry args={[1, 32, 22]} /></mesh>
        <mesh rotation={[0.5, 0, 0]} material={matte('#26333a', 0.6)}><torusGeometry args={[1.0, 0.045, 8, 40]} /></mesh>
      </group>
      <LiveRibbon max={MAX} width={0.13} color="#d97b1f" fill={(a) => put(sim.s.path)(a)} />
      {[0, 1, 2, 3].map((i) => <LiveRibbon key={i} max={MAX} width={0.08} opacity={0.65} color={COLORS[i]} fill={(a) => (sim.s.old[i] ? put(sim.s.old[i].p)(a) : 0)} />)}
      {sim.v.arrows && !sim.s.armed && <>
        <Arrow color="#1f6fb0" width={0.09} from={() => ball.current?.position ?? vx} vec={() => (sim.s.flying ? vx.set(sim.s.vx * 0.3, 0, 0) : vx.set(0, 0, 0))} />
        <Arrow color="#c8322b" width={0.09} from={() => ball.current?.position ?? vy} vec={() => (sim.s.flying ? vy.set(0, sim.s.vy * 0.3, 0) : vy.set(0, 0, 0))} />
      </>}
    </group>
  );
}

const g = (v: Record<string, unknown>) => G[v.planet as keyof typeof G];
const history: { p: number[]; color: string }[] = [];

export default defineLab<S>({
  id: 'projectile-motion', subject: 'physics', stage: 'field', reach: 24, timed: true, autoplay: false, speeds: [0.25, 0.5, 1],
  title: 'حركة المقذوفات',
  aim: 'اكتشف الزاوية التي تعطي أبعد مدى، ولماذا تختلف حين يوجد هواء.',
  params: [
    { kind: 'range', id: 'angle', label: 'زاوية الإطلاق', min: 5, max: 85, step: 1, initial: 35, unit: '°', restarts: true },
    { kind: 'range', id: 'v0', label: 'السرعة الابتدائية', min: 5, max: 20, step: 0.5, initial: 16, unit: 'm/s', restarts: true },
    { kind: 'range', id: 'h0', label: 'ارتفاع نقطة الإطلاق', min: 0, max: 8, step: 0.5, initial: 1, unit: 'm', restarts: true },
    { kind: 'range', id: 'target', label: 'بُعد الهدف', min: 8, max: 60, step: 1, initial: 24, unit: 'm' },
    { kind: 'choice', id: 'ball', label: 'الكرة', initial: 'iron', restarts: true, options: [{ value: 'iron', label: 'كرة حديد' }, { value: 'football', label: 'كرة قدم' }, { value: 'tennis', label: 'كرة تنس' }, { value: 'beach', label: 'كرة شاطئ' }] },
    { kind: 'switch', id: 'air', label: 'مقاومة الهواء', hint: 'أطفئها لترى الحالة المثالية التي في الكتاب.', initial: false, restarts: true },
    { kind: 'choice', id: 'planet', label: 'المكان', initial: 'earth', restarts: true, options: [{ value: 'earth', label: 'الأرض 9.81' }, { value: 'mars', label: 'المريخ 3.71' }, { value: 'jupiter', label: 'المشتري 24.79' }] },
    { kind: 'switch', id: 'arrows', label: 'إظهار مركّبتي السرعة', initial: true },
  ],
  readings: [
    { id: 'range', label: 'المسافة الأفقية', unit: 'm' },
    { id: 'y', label: 'الارتفاع', unit: 'm' },
    { id: 'top', label: 'أقصى ارتفاع', unit: 'm' },
    { id: 'time', label: 'زمن الطيران', unit: 's' },
    { id: 'speed', label: 'السرعة', unit: 'm/s' },
  ],
  init: (v) => ({ ...launch(v.v0 as number, v.angle as number, v.h0 as number), armed: true, flying: false, path: [], old: history, last: 0 }),
  step: (s, v, dt) => {
    if (s.armed || !s.flying) return;
    fly(s, dt, g(v), v.ball as Ball, v.air as boolean);
    if ((s.t - s.last > 0.02 || s.landed) && s.path.length < MAX * 2 - 2) { s.path.push(s.x, s.y); s.last = s.t; }
  },
  read: (s) => ({ range: s.x, y: s.y, top: s.top, time: s.t, speed: Math.hypot(s.vx, s.vy), landed: s.landed ? 1 : 0 }),
  action: {
    label: (s) => (s.landed ? 'أطلق من جديد' : s.armed ? 'أطلق' : 'في الهواء…'),
    run: (s, v) => {
      if (s.path.length > 4) { history.unshift({ p: s.path, color: '' }); history.length = Math.min(4, history.length); }
      Object.assign(s, launch(v.v0 as number, v.angle as number, v.h0 as number), { armed: false, path: [0, v.h0 as number], old: history, last: 0 });
    },
  },
  Scene,
  views: [
    { id: 'side', label: 'كامل المسار', pos: [17, 11, 50], at: [17, 4.5, 0] },
    { id: 'gun', label: 'خلف القاذف', pos: [-9, 4.2, 6], at: [8, 2, 0] },
    { id: 'target', label: 'عند الهدف', pos: [36, 4.5, 12], at: [22, 2.5, 0] },
    { id: 'far', label: 'من بعيد', pos: [44, 24, 92], at: [44, 6, 0] },
  ],
  record: ['angle', 'v0', 'range', 'top', 'time'],
  graphs: [
    { title: 'المدى مع الزاوية', x: 'angle', y: 'range', xLabel: 'زاوية الإطلاق (°)', yLabel: 'المدى (m)', xRange: [0, 90], theory: (x, v) => idealRange(v.v0 as number, x, v.h0 as number, g(v)) },
    { title: 'المدى مع السرعة', x: 'v0', y: 'range', xLabel: 'السرعة الابتدائية (m/s)', yLabel: 'المدى (m)', theory: (x, v) => (x > 0 ? idealRange(x, v.angle as number, v.h0 as number, g(v)) : 0) },
  ],
  missions: [
    { id: 'hit', title: 'أصب الهدف', text: 'غيّر الزاوية أو السرعة حتى تسقط الكرة داخل دائرة الهدف.', found: 'أصبت الهدف. الزاوية والسرعة معاً تحددان المدى.', check: ({ s, v }) => s.landed && Math.abs(s.x - (v.target as number)) < 1 },
    { id: 'pair', title: 'زاويتان ومدى واحد', text: 'اجعل ارتفاع الإطلاق صفراً والهواء مطفأً، ثم سجّل قراءتين بزاويتين مختلفتين ولهما المدى نفسه تقريباً.', found: 'الزاويتان مجموعهما 90°. لذلك نسمّيهما متتامّتين.', check: ({ rows, v }) => v.h0 === 0 && !v.air && rows.some((a, i) => rows.some((b, j) => j > i && a.landed && b.landed && a.v0 === b.v0 && Math.abs(Number(a.angle) - Number(b.angle)) >= 10 && Math.abs(Number(a.range) - Number(b.range)) < 0.4)) },
    { id: 'best', title: 'أبعد مدى', text: 'سجّل خمس قراءات على الأقل بزوايا مختلفة والسرعة ثابتة، وابحث عن الزاوية التي تعطي أكبر مدى من مستوى الأرض.', found: 'من مستوى الأرض وبلا هواء يكون أكبر مدى عند 45°.', check: ({ rows, v }) => { const q = rows.filter((a) => a.landed && a.v0 === v.v0); if (v.h0 !== 0 || v.air || q.length < 5) return false; const m = q.reduce((a, b) => (Number(b.range) > Number(a.range) ? b : a)); return Math.abs(Number(m.angle) - 45) <= 2; } },
    { id: 'air', title: 'أثر الهواء', text: 'شغّل مقاومة الهواء وأطلق كرة الشاطئ، وقارن مسارها بكرة الحديد عند الضبط نفسه.', found: 'الكرة الخفيفة الكبيرة تتباطأ بسرعة، فيصير نزولها أشدّ انحداراً من صعودها.', check: ({ s, v }) => s.landed && !!v.air && v.ball === 'beach' },
  ],
  learn: [
    { title: 'حركتان في وقت واحد', formula: 'x = v₀ cosθ · t      y = h + v₀ sinθ · t − ½ g t²', text: 'أفقياً لا تؤثر قوة في الكرة فتبقى سرعتها الأفقية ثابتة. رأسياً تسحبها الجاذبية إلى الأسفل فتتناقص سرعتها صعوداً ثم تزداد نزولاً. راقب السهم الأزرق فهو ثابت، والسهم الأحمر فهو يتغيّر وينعكس.' },
    { title: 'المدى من مستوى الأرض', formula: 'R = v₀² sin(2θ) / g', text: 'أكبر قيمة لـ sin(2θ) تكون عندما 2θ = 90°، أي عند زاوية 45°. وإذا ضاعفت السرعة صار المدى أربعة أمثاله لأن السرعة مربّعة.' },
    { title: 'عندما يوجد هواء', formula: 'F = ½ ρ C A v²', text: 'قوة الهواء تعاكس الحركة وتزداد مع مربّع السرعة ومع مساحة الكرة. أثرها كبير في الأجسام الخفيفة الكبيرة، وقليل في كرة الحديد، وهي تجعل زاوية أبعد مدى أقل من 45°.' },
    { title: 'لا تتأثر بالكتلة بلا هواء', text: 'من غير هواء تسلك الكرة الخفيفة والثقيلة المسار نفسه، لأن الجاذبية تعطي كل الأجسام التسارع ذاته.' },
  ],
  quiz: [
    { q: 'عند أعلى نقطة في مسار مقذوف أُطلق بزاوية 40° بلا هواء، كم تكون مركّبة سرعته الرأسية؟', options: ['صفراً', 'تساوي المركّبة الأفقية', 'أكبر ما يمكن', 'تساوي g'], answer: 0, why: 'عند القمة يتوقف الصعود لحظة، فتصير المركّبة الرأسية صفراً، بينما تبقى الأفقية كما هي.' },
    { q: 'أُطلقت كرتان بالسرعة نفسها من مستوى الأرض، الأولى بزاوية 25° والثانية بزاوية 65°. ما العلاقة بين مدييهما بلا هواء؟', options: ['متساويان', 'مدى الأولى أكبر', 'مدى الثانية أكبر', 'مدى الثانية ضعف الأولى'], answer: 0, why: '25 + 65 = 90، والزاويتان المتتامّتان لهما المدى نفسه لأن sin(50°) = sin(130°).' },
    { q: 'ضاعفت السرعة الابتدائية وأبقيت الزاوية ثابتة. ماذا يحدث للمدى من مستوى الأرض؟', options: ['يصير أربعة أمثاله', 'يتضاعف', 'لا يتغيّر', 'يصير ثمانية أمثاله'], answer: 0, why: 'المدى يتناسب مع مربّع السرعة، و2² = 4.' },
    { q: 'ما اتجاه تسارع المقذوف أثناء صعوده بلا هواء؟', options: ['رأسياً إلى الأسفل', 'في اتجاه السرعة', 'رأسياً إلى الأعلى', 'لا تسارع له'], answer: 0, why: 'القوة الوحيدة هي الوزن، وهي إلى الأسفل دائماً في الصعود والنزول وعند القمة.' },
    { q: 'أيهما يصل إلى الأرض أولاً: كرة أُفلتت من سطح، أم كرة قُذفت أفقياً من السطح نفسه في اللحظة ذاتها؟ أهمل الهواء.', options: ['تصلان معاً', 'التي أُفلتت', 'التي قُذفت', 'يعتمد على كتلتيهما'], answer: 0, why: 'الحركة الرأسية للكرتين واحدة، والحركة الأفقية لا تؤثر فيها.' },
    { q: 'مع مقاومة الهواء، كيف تصير زاوية أبعد مدى؟', options: ['أقل من 45°', 'تبقى 45°', 'أكبر من 45°', 'تصير 90°'], answer: 0, why: 'الزاوية الأصغر تقلّل زمن بقاء الكرة في الهواء فتخسر سرعة أقل.' },
  ],
  note: 'الكرة والقاذف مرسومان أكبر من حجمهما ليظهرا بوضوح. المسافات والأزمنة بمقياسها الحقيقي.',
});
