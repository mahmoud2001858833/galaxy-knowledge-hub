import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { LiveLine, Panel, Tag, useGeo } from '../kit/props';
import { glow, matte, metal, plastic } from '../kit/materials';
import { add4, dff, gate, GATES, type Gate, nandAnd, nandOr, segments, table, unary } from '../models/logic';
import { ask, cam, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const MODE: [string, string][] = [['gate', 'بوابة منطقية'], ['adder', 'جامع ثنائي 4 بت'], ['latch', 'قلّاب D (ذاكرة)'], ['nand', 'كل شيء من NAND']];
const SEGP: [number, number, number, number][] = [[0, 0.52, 0.34, 0.07], [0.19, 0.27, 0.07, 0.4], [0.19, -0.27, 0.07, 0.4], [0, -0.52, 0.34, 0.07], [-0.19, -0.27, 0.07, 0.4], [-0.19, 0.27, 0.07, 0.4], [0, 0, 0.34, 0.07]];
interface S { q: boolean; clk: boolean; prev: boolean; t: number; tried: Set<string>; seen: Set<string> }
const md = (v: Values) => T(v, 'mode'), gk = (v: Values) => T(v, 'gate') as Gate;
const A = (v: Values) => v.a === true, B = (v: Values) => v.b === true;
const out = (s: S, v: Values) => (md(v) === 'gate' ? gate(gk(v), A(v), B(v)) : md(v) === 'latch' ? s.q : md(v) === 'nand' ? (v.which === true ? nandOr(A(v), B(v)) : nandAnd(A(v), B(v))) : add4(N(v, 'x'), N(v, 'y')).carry);

function Lamp({ on, at, label }: { on: boolean; at: [number, number, number]; label: string }) {
  return <group position={at}><mesh material={on ? glow('#ffd27a', 2.2) : matte('#55636b', 0.5)}><sphereGeometry args={[0.17, 20, 14]} /></mesh><Tag at={[0, 0.38, 0]} tone={on ? 'gold' : undefined}>{`${label} ${on ? '1' : '0'}`}</Tag></group>;
}
function Digit({ d, at }: { d: number; at: [number, number, number] }) {
  const on = segments(d);
  return <group position={at}><mesh position={[0, 0, -0.06]} material={plastic('#1a2128', 0.4)}><boxGeometry args={[0.95, 1.5, 0.08]} /></mesh>
    {SEGP.map((p, i) => <mesh key={i} position={[p[0] * 1.25, p[1] * 1.25, 0]} material={on[i] ? glow('#e2503f', 2) : matte('#2c3740', 0.6)}><boxGeometry args={[p[2] * 1.3, p[3] * 1.3, 0.06]} /></mesh>)}</group>;
}
function Scene({ sim }: { sim: Sim<S> }) {
  const v = sim.v, mode = md(v), k = gk(v), y = out(sim.s, v), wire = useGeo(() => new THREE.CylinderGeometry(0.03, 0.03, 1, 8), []);
  const tbl = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, W, H); const rows = table(k), n = rows.length + 1, rh = H / n;
    c.font = `700 ${rh * 0.5}px monospace`; c.textAlign = 'center'; c.fillStyle = '#16252c';
    const cols = unary(k) ? ['A', 'Y'] : ['A', 'B', 'Y'];
    cols.forEach((t, i) => c.fillText(t, W * ((i + 0.5) / cols.length), rh * 0.68));
    rows.forEach((r, j) => { const vals = unary(k) ? [r.a, r.y] : [r.a, r.b, r.y]; const live = r.a === A(v) && (unary(k) || r.b === B(v));
      if (live) { c.fillStyle = '#ffeab0'; c.fillRect(0, rh * (j + 1), W, rh); }
      c.fillStyle = '#16252c'; vals.forEach((q, i) => { c.fillStyle = i === vals.length - 1 ? (q ? '#c8322b' : '#5b6670') : '#16252c'; c.fillText(q ? '1' : '0', W * ((i + 0.5) / cols.length), rh * (j + 1.68)); }); });
    c.strokeStyle = '#d8d0bd'; for (let j = 0; j <= n; j++) { c.beginPath(); c.moveTo(0, rh * j); c.lineTo(W, rh * j); c.stroke(); }
  }, [k, v]);
  const adder = useMemo(() => add4(N(v, 'x'), N(v, 'y')), [v]);
  return (
    <group position={[0, 0.7, 0]}>
      <Bench w={10} d={4.5} />
      <mesh position={[0, 0.9, -0.4]} material={plastic('#1f6b4a', 0.5)}><boxGeometry args={[6.4, 2.6, 0.18]} /></mesh>
      {mode !== 'adder' && <>
        {[A(v), B(v)].slice(0, unary(k) && mode === 'gate' ? 1 : 2).map((on, i) => <group key={i} position={[-2.5, 1.5 - i * 1.1, -0.2]}>
          <mesh material={metal('#8d949a', 0.3)}><boxGeometry args={[0.5, 0.3, 0.2]} /></mesh>
          <mesh position={[on ? 0.1 : -0.1, 0.12, 0.06]} rotation={[0, 0, on ? -0.4 : 0.4]} material={plastic(on ? '#c8322b' : '#43505a', 0.4)}><boxGeometry args={[0.22, 0.2, 0.14]} /></mesh>
          <Tag at={[0, 0.45, 0]} tone={on ? 'gold' : undefined}>{`${i ? 'B' : 'A'} = ${on ? '1' : '0'}`}</Tag>
        </group>)}
        <mesh position={[-0.4, 1.0, -0.2]} material={metal('#cfd6da', 0.25)}><boxGeometry args={[1.5, 1.1, 0.26]} /></mesh>
        <Tag at={[-0.4, 1.0, 0.1]} tone="gold">{mode === 'gate' ? k : mode === 'latch' ? 'D' : v.which === true ? 'OR من NAND' : 'AND من NAND'}</Tag>
        {[0, 1].map((i) => <mesh key={i} geometry={wire} position={[-1.6, 1.5 - i * 1.1, -0.2]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1.6, 1]} material={matte(i ? (B(v) ? '#c8322b' : '#43505a') : A(v) ? '#c8322b' : '#43505a', 0.5)} />)}
        <mesh geometry={wire} position={[0.9, 1.0, -0.2]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1.4, 1]} material={matte(y ? '#c8322b' : '#43505a', 0.5)} />
        <Lamp on={y} at={[1.9, 1.0, -0.1]} label="الخرج" />
      </>}
      {mode === 'latch' && <group position={[-0.4, -0.15, -0.2]}><Tag at={[0, 0, 0]}>{`الساعة ${sim.s.clk ? '↑ 1' : '0'} — المخزون ${sim.s.q ? '1' : '0'}`}</Tag></group>}
      {mode === 'adder' && <group position={[0, 1.1, -0.1]}>
        <Digit d={N(v, 'x')} at={[-2.4, 0.2, 0]} /><Tag at={[-2.4, -0.85, 0]}>{`A = ${N(v, 'x')}`}</Tag>
        <Tag at={[-1.5, 0.2, 0]} tone="gold">+</Tag>
        <Digit d={N(v, 'y')} at={[-0.6, 0.2, 0]} /><Tag at={[-0.6, -0.85, 0]}>{`B = ${N(v, 'y')}`}</Tag>
        <Tag at={[0.35, 0.2, 0]}>=</Tag>
        <Digit d={adder.sum} at={[1.3, 0.2, 0]} /><Tag at={[1.3, -0.85, 0]} tone="gold">{`المجموع ${adder.sum}`}</Tag>
        <Lamp on={adder.carry} at={[2.5, 0.2, 0]} label="المحمول" />
        <Tag at={[0, 1.3, 0]}>{`${adder.bits.map((b) => (b ? 1 : 0)).reverse().join('')} ← أربعة بتات`}</Tag>
      </group>}
      {mode === 'gate' && <Panel position={[3.1, 1.0, -0.3]} w={2.1} h={2.1} px={420} every={0.2} draw={tbl} />}
      <LiveLine max={2} color="#2f6f9a" fill={(o) => { o[0] = 0; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = 0; o[5] = 0; return 0; }} />
    </group>
  );
}
export default defineLab<S>({
  id: 'digital-electronics', subject: 'engineering', stage: 'dark', reach: 6.5, wide: true, timed: true, autoplay: true,
  title: 'الإلكترونيات الرقمية', aim: 'صفر وواحد فقط: ركّب البوابات، اقرأ جدول الصدق، اجمع عددين ثنائيين، واصنع ذاكرة من سلكين.',
  params: [pick('mode', 'الدائرة', MODE, 'gate', { restarts: true }),
    pick('gate', 'البوابة', GATES, 'AND', { show: (v) => v.mode === 'gate' }),
    flip('a', 'المفتاح A', false, { show: (v) => v.mode !== 'adder' }), flip('b', 'المفتاح B', false, { show: (v) => v.mode !== 'adder' }),
    flip('which', 'ابنِ OR بدل AND', false, { show: (v) => v.mode === 'nand' }),
    rng('x', 'العدد الأول', 0, 15, 1, 7, '', { show: (v) => v.mode === 'adder' }), rng('y', 'العدد الثاني', 0, 15, 1, 6, '', { show: (v) => v.mode === 'adder' })],
  readings: [rd('y', 'الخرج Y'), rd('expr', 'العبارة'), rd('lines', 'سطور الجدول', '', 0), rd('sum', 'ناتج الجمع'), rd('bits', 'بالثنائي'), rd('store', 'المخزون في القلّاب')],
  init: () => ({ q: false, clk: false, prev: false, t: 0, tried: new Set(), seen: new Set() }),
  step: (s, v, dt) => {
    s.t += dt; const c = Math.sin(s.t * 1.8) > 0; s.q = dff(s.q, A(v), c, s.prev); s.prev = s.clk; s.clk = c;
    if (md(v) === 'gate') s.tried.add(`${v.gate}:${A(v) ? 1 : 0}${B(v) ? 1 : 0}`);
    s.seen.add(String(v.mode));
  },
  read: (s, v) => {
    const k = gk(v), ad = add4(N(v, 'x'), N(v, 'y')), y = out(s, v);
    const expr = md(v) === 'gate' ? (unary(k) ? `Y = NOT A` : `Y = A ${k} B`) : md(v) === 'adder' ? `${N(v, 'x')} + ${N(v, 'y')}` : md(v) === 'latch' ? 'Y = D عند حافة الساعة' : v.which === true ? 'OR = NAND(NOT A, NOT B)' : 'AND = NOT(NAND(A,B))';
    return { y: y ? '1' : '0', expr: `\u2066${expr}\u2069`, lines: table(k).length, sum: md(v) === 'adder' ? `${N(v, 'x') + N(v, 'y')}${ad.carry ? ' (محمول)' : ''}` : '—', bits: md(v) === 'adder' ? `\u2066${ad.bits.map((b) => (b ? 1 : 0)).reverse().join('')}\u2069` : '—', store: s.q ? '1' : '0', gate: k, mode: md(v) };
  },
  action: { label: (_s, v) => (md(v) === 'adder' ? 'أعداد عشوائية' : 'اقلب المفتاح A'), run: (_s, v, set) => { if (md(v) === 'adder') { set('x', Math.floor(Math.random() * 16)); set('y', Math.floor(Math.random() * 16)); } else set('a', !(v.a === true)); }, show: () => true },
  Scene,
  views: [cam('اللوحة', [0.2, 1.6, 8.2], [0.2, 1.4, 0]), cam('البوابة', [-0.4, 1.5, 4.0], [-0.4, 1.6, 0]), cam('الجدول', [3.1, 1.5, 3.6], [3.1, 1.6, -0.3])],
  record: ['mode', 'gate', 'y', 'sum'],
  missions: [
    task('and', 'جدول صدق كامل', 'جرّب كل تركيبات A و B على بوابة AND.', 'بوابة AND لا تعطي 1 إلا إذا كان الطرفان 1. أربعة سطور تصف البوابة وصفاً كاملاً.', ({ s, v }) => md(v) === 'gate' && v.gate === 'AND' && ['00', '01', '10', '11'].every((q) => s.tried.has(`AND:${q}`))),
    task('xor', 'الفرق بين OR و XOR', 'قارن خرج OR و XOR حين يكون الطرفان 1.', 'OR تقول «واحد منهما على الأقل»، و XOR تقول «أحدهما لا كلاهما». XOR هي خانة الجمع في الحاسوب.', ({ s }) => s.tried.has('OR:11') && s.tried.has('XOR:11')),
    task('add', 'الحاسوب يجمع', 'اجعل الناتج يتجاوز 15 حتى يضيء المحمول.', 'أربع خانات تكفي حتى 15 فقط؛ بعدها يضيء المحمول. وبالضبط هكذا يعمل المعالج، بخانات أكثر.', ({ v }) => md(v) === 'adder' && N(v, 'x') + N(v, 'y') > 15),
    task('mem', 'بت من الذاكرة', 'افتح القلّاب D واقلب المفتاح A وانتظر حافة الساعة.', 'القلّاب يلتقط الدخل عند صعود الساعة ويحفظه حتى الحافة التالية. هذا هو البت الواحد في ذاكرة حاسوبك.', ({ s, v }) => md(v) === 'latch' && s.q === true && A(v)),
    task('nand', 'بوابة واحدة تكفي', 'افتح وضع NAND وابنِ AND ثم OR.', 'من NAND وحدها تُبنى كل البوابات، ولهذا تُصنع المعالجات من نوع واحد من الترانزستورات مكرّر مليارات المرات.', ({ s, v }) => md(v) === 'nand' && s.seen.has('nand') && A(v) && B(v)),
  ],
  learn: [
    say('المنطق الثنائي', 'كل شيء في الحاسوب جهد مرتفع أو منخفض: 1 أو 0. والبوابة قاعدة تحوّل مداخل إلى خرج.'),
    say('جدول الصدق', 'يسرد كل الحالات الممكنة وخرجها. بوابتان بمدخلين لهما أربعة سطور.'),
    say('قوانين دي مورغان', 'نفي (A و B) = (نفي A) أو (نفي B)، والعكس. تُبسَّط بها الدوائر.', 'NOT(A·B) = NOT A + NOT B'),
    say('الجامع', 'XOR تعطي خانة المجموع و AND تعطي المحمول: هذا نصف الجامع، وأربعة منه يجمعان أربع خانات.'),
    say('الذاكرة', 'بوابتان متقابلتان تحفظان حالتهما، وهذا أساس الـ RAM والمسجلات.'),
  ],
  quiz: [
    ask('بوابة AND خرجها 1 عندما…', 'يكون المدخلان 1', ['أحدهما 1', 'كلاهما 0', 'دائماً'], 'الاثنان معاً.'),
    ask('كم سطراً في جدول صدق بوابة بثلاثة مداخل؟', '8', ['3', '6', '4'], '2³.'),
    ask('أي بوابة تعطي 0 عندما يتساوى المدخلان؟', 'XOR', ['AND', 'OR', 'NAND'], 'الحصرية.'),
    ask('في نصف الجامع، من يعطي المحمول؟', 'AND', ['XOR', 'NOT', 'OR'], 'عند 1 + 1.'),
    ask('لماذا تُصنع الدوائر من NAND؟', 'لأنها كافية لبناء كل البوابات', ['لأنها أسرع دائماً', 'لأنها أرخص الألوان', 'بلا سبب'], 'بوابة شاملة.'),
  ],
  note: 'الساعة في القلّاب تعمل تلقائياً كل ثانية تقريباً لترى الالتقاط عند الحافة.',
});
