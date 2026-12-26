import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Bench } from '../kit/Stage';
import { Beaker, Bulb, Cable, Clip, Meter, Swarm, Tag, useGeo } from '../kit/props';
import { glass, glow, liquid, matte, metal } from '../kit/materials';
import { discharge, emf, halfCell, makeCell, METALS, type Cell, type MetalId } from '../models/electro';

interface S extends Cell { i: number; flow: number }
/** One second on screen is ten minutes in the cell, so the change in mass can be seen. */
const WARP = 600;
const T = (v: Record<string, unknown>) => (v.temp as number) + 273.15;
const lamp = (v: Record<string, unknown>) => v.mode === 'lamp';
const XL = -1.35, XR = 1.35;
const SOLUTION: Record<MetalId, [string, number]> = { Mg: ['#dfeaec', 0.35], Al: ['#dfeaec', 0.35], Zn: ['#dfeaec', 0.35], Fe: ['#b9d3b4', 0.5], Ni: ['#5fae7c', 0.6], Pb: ['#dfeaec', 0.35], Cu: ['#2d83cf', 0.66], Ag: ['#e6eaec', 0.35] };

function Strip({ sim, side }: { sim: Sim<S>; side: 'left' | 'right' }) {
  const id = sim.v[side] as MetalId, x = side === 'left' ? XL : XR;
  const wet = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!wet.current) return;
    const dm = side === 'left' ? sim.s.dmL : sim.s.dmR;
    // the wetted part visibly thins or thickens; exaggerated about tenfold
    wet.current.scale.set(THREE.MathUtils.clamp(1 + dm * 0.05, 0.62, 1.5), 1, THREE.MathUtils.clamp(1 + dm * 0.32, 0.2, 3.2));
  });
  const m = id === 'Fe' ? metal('#7b8083', 0.5) : metal(METALS[id].color, 0.34);
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 1.42, 0]} castShadow material={m}><boxGeometry args={[0.46, 0.95, 0.07]} /></mesh>
      <mesh ref={wet} position={[0, 0.55, 0]} castShadow material={m}><boxGeometry args={[0.46, 0.82, 0.07]} /></mesh>
      <Clip position={[0, 1.95, 0]} color={side === 'left' ? '#1d2427' : '#c43a33'} />
    </group>
  );
}

function Bridge() {
  const g = useGeo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.92, 0.42, 0.18], [-0.92, 1.2, 0.18], [-0.82, 1.62, 0.18], [-0.5, 1.8, 0.18], [0.5, 1.8, 0.18], [0.82, 1.62, 0.18], [0.92, 1.2, 0.18], [0.92, 0.42, 0.18]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), false, 'catmullrom', 0.35), 80, 0.1, 18), []);
  return (
    <group>
      <mesh geometry={g} material={glass('#f0f6f5', 0.16)} renderOrder={4} />
      <mesh geometry={g} scale={[1, 1, 1]} material={liquid('#e9e2c8', 0.45)} renderOrder={2} />
      {[-0.92, 0.92].map((x) => <mesh key={x} position={[x, 0.42, 0.18]} material={matte('#f7f4ec', 0.95)}><sphereGeometry args={[0.105, 18, 12]} /></mesh>)}
    </group>
  );
}

const WIRE_L: [number, number, number][] = [[XL, 2.15, 0], [XL, 2.5, 0], [-1.5, 2.7, -0.5], [-2.0, 1.6, -1.15], [-1.5, 0.35, -1.15], [-0.75, 0.12, -0.95], [-0.3, 0.3, -1.05]];
const WIRE_R: [number, number, number][] = [[XR, 2.15, 0], [XR, 2.5, 0], [1.5, 2.7, -0.5], [2.0, 1.6, -1.15], [1.5, 0.35, -1.15], [0.75, 0.12, -0.95], [0.3, 0.3, -1.05]];
function Electrons({ sim }: { sim: Sim<S> }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([...WIRE_L, ...[...WIRE_R].reverse()].map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  return <Swarm count={22} r={0.05} detail={10} material={glow('#ffd34d', 1.4)} place={(i, o) => {
    const f = ((i / 22 + sim.s.flow) % 1 + 1) % 1; curve.getPointAt(f, p); o.position.copy(p);
    o.scale.setScalar(sim.v.ions && Math.abs(sim.s.i) > 1e-4 ? 1 : 0);
  }} />;
}
/** Metal ions in each beaker: they leave the anode and settle on the cathode. */
function Ions({ sim, side }: { sim: Sim<S>; side: 'left' | 'right' }) {
  const id = sim.v[side] as MetalId, x0 = side === 'left' ? XL : XR, n = 34;
  const seeds = useMemo(() => Array.from({ length: n }, (_, i) => { const a = i * 2.399, r = 0.28 + 0.3 * Math.sqrt((i * 0.618) % 1); return [Math.cos(a) * r, 0.14 + ((i * 0.377) % 1) * 0.72, Math.sin(a) * r, (i * 0.733) % 1]; }), []);
  const col = useMemo(() => new THREE.Color(id === 'Cu' ? '#8fd0ff' : id === 'Ni' ? '#9be8b5' : METALS[id].color).lerp(new THREE.Color('#ffffff'), 0.25), [id]);
  return <Swarm count={n} r={0.04} detail={10} material={matte('#ffffff', 0.4)} place={(i, o, c) => {
    const s = seeds[i], t = sim.wall, out = side === 'left' ? sim.s.i > 0 : sim.s.i < 0, k = (s[3] + Math.abs(sim.s.flow) * 1.6) % 1;
    const wob = 0.02 * Math.sin(t * 2 + i), live = Math.abs(sim.s.i) > 1e-4;
    const f = live ? (out ? k : 1 - k) : 1; // 0 at the metal, 1 in the solution
    o.position.set(x0 + s[0] * (0.25 + 0.75 * f) + wob, s[1] + 0.02 * Math.cos(t * 1.7 + i), s[2] * (0.12 + 0.88 * f));
    const share = Math.min(1, (side === 'left' ? sim.s.cL : sim.s.cR) / 1.5);
    o.scale.setScalar(sim.v.ions && i / n < 0.25 + 0.75 * share ? 1 : 0); c.copy(col);
  }} />;
}

function Scene({ sim }: { sim: Sim<S> }) {
  const L = sim.v.left as MetalId, R = sim.v.right as MetalId, e = emf(sim.s, T(sim.v));
  const fade = (id: MetalId, c: number) => SOLUTION[id][1] * (id === 'Cu' || id === 'Ni' || id === 'Fe' ? 0.35 + 0.65 * Math.min(1, Math.round(c * 8) / 8) : 1);
  return (
    <group>
      <Bench w={9} d={5.4} />
      <Beaker position={[XL, 0, 0]} r={0.72} h={1.35} level={0.95} color={SOLUTION[L][0]} opacity={fade(L, sim.s.cL)} />
      <Beaker position={[XR, 0, 0]} r={0.72} h={1.35} level={0.95} color={SOLUTION[R][0]} opacity={fade(R, sim.s.cR)} />
      <Strip sim={sim} side="left" /><Strip sim={sim} side="right" />
      <Bridge />
      <Cable points={WIRE_L} color="#1d2427" /><Cable points={WIRE_R} color="#c43a33" />
      {lamp(sim.v)
        ? <Bulb position={[0, 0, -1.2]} scale={1.5} power={() => Math.min(1.2, Math.abs(sim.s.i) / 0.16)} />
        : <Meter position={[0, 0, -1.42]} scale={1.15} lines={() => [emf(sim.s, T(sim.v)).toFixed(3).replace('-', '−'), 'V  فولت']} />}
      <Electrons sim={sim} />
      <Ions sim={sim} side="left" /><Ions sim={sim} side="right" />
      <Tag at={[XL - 0.15, 2.95, 0]} tone={e >= 0 ? 'red' : 'blue'}>{METALS[L].name}: {e >= 0 ? 'مصعد (تأكسد)' : 'مهبط (اختزال)'}</Tag>
      <Tag at={[XR + 0.15, 2.95, 0]} tone={e >= 0 ? 'blue' : 'red'}>{METALS[R].name}: {e >= 0 ? 'مهبط (اختزال)' : 'مصعد (تأكسد)'}</Tag>
      <Tag at={[0, 2.12, 0.2]}>القنطرة الملحية</Tag>
    </group>
  );
}
const opts = (Object.keys(METALS) as MetalId[]).map((k) => ({ value: k, label: METALS[k].name, swatch: METALS[k].color }));

export default defineLab<S>({
  id: 'electrochemistry', subject: 'chemistry', stage: 'bench', reach: 3.6, timed: true, speeds: [1, 2, 5],
  title: 'الخلية الجلفانية',
  aim: 'ابنِ بطارية من معدنين ومحلولين، وتوقّع جهدها قبل أن تقيسه.',
  params: [
    { kind: 'choice', id: 'left', label: 'المعدن الأيسر', options: opts, initial: 'Zn', restarts: true },
    { kind: 'choice', id: 'right', label: 'المعدن الأيمن', options: opts, initial: 'Cu', restarts: true },
    { kind: 'range', id: 'cL', label: 'تركيز محلول الأيسر', min: 0.01, max: 2, step: 0.01, initial: 1, unit: 'mol/L', restarts: true },
    { kind: 'range', id: 'cR', label: 'تركيز محلول الأيمن', min: 0.01, max: 2, step: 0.01, initial: 1, unit: 'mol/L', restarts: true },
    { kind: 'range', id: 'temp', label: 'درجة الحرارة', min: 5, max: 80, step: 1, initial: 25, unit: '°C' },
    { kind: 'choice', id: 'mode', label: 'صِل بين القطبين', initial: 'meter', options: [{ value: 'meter', label: 'فولتميتر' }, { value: 'lamp', label: 'مصباح' }], hint: 'الفولتميتر يقيس الجهد ولا يكاد يمر فيه تيار. المصباح يسحب تياراً فتستهلك الخلية نفسها.' },
    { kind: 'switch', id: 'ions', label: 'إظهار الأيونات والإلكترونات', initial: true },
  ],
  readings: [
    { id: 'E', label: 'جهد الخلية', unit: 'V', digits: 3 },
    { id: 'I', label: 'شدة التيار', unit: 'mA', digits: 0 },
    { id: 'dmL', label: 'تغيّر كتلة الأيسر', unit: 'g', digits: 3 },
    { id: 'dmR', label: 'تغيّر كتلة الأيمن', unit: 'g', digits: 3 },
    { id: 'hours', label: 'زمن التشغيل', unit: 'h', digits: 1 },
  ],
  init: (v) => ({ ...makeCell(v.left as MetalId, v.right as MetalId, v.cL as number, v.cR as number), i: 0, flow: 0 }),
  step: (s, v, dt) => {
    const e = emf(s, T(v));
    if (lamp(v)) { s.i = Math.abs(e) < 2e-3 ? 0 : discharge(s, T(v), 9, dt * WARP); } else s.i = 0;
    s.flow += dt * Math.sign(s.i) * Math.min(0.25, 0.05 + Math.abs(s.i) * 0.9);
  },
  read: (s, v) => ({ E: emf(s, T(v)), I: Math.abs(s.i) * 1000, dmL: s.dmL, dmR: s.dmR, hours: s.t / 3600, ELeft: halfCell(s.left, s.cL, T(v)), ERight: halfCell(s.right, s.cR, T(v)), lnQ: Math.log10(s.cL / s.cR) }),
  Scene,
  views: [
    { id: 'all', label: 'الخلية كاملة', pos: [0.4, 3.6, 8.6], at: [0, 1.05, -0.2] },
    { id: 'left', label: 'القطب الأيسر', pos: [-2.4, 1.5, 3.4], at: [-1.35, 0.7, 0] },
    { id: 'right', label: 'القطب الأيمن', pos: [2.4, 1.5, 3.4], at: [1.35, 0.7, 0] },
    { id: 'meter', label: 'الجهاز', pos: [0, 2.6, 3], at: [0, 0.7, -1.2] },
  ],
  record: ['left', 'right', 'cL', 'cR', 'E'],
  graphs: [
    { title: 'الجهد مع نسبة التركيز', x: 'lnQ', y: 'E', xLabel: 'log ([أيسر] ÷ [أيمن])', yLabel: 'جهد الخلية (V)', xRange: [-2.5, 2.5], theory: (x, v) => METALS[v.right as MetalId].e0 - METALS[v.left as MetalId].e0 - ((8.314 * T(v) * Math.LN10) / (2 * 96485)) * x, show: (v) => METALS[v.left as MetalId].n === 2 && METALS[v.right as MetalId].n === 2 },
    { title: 'الجهد مع الزمن', x: 'hours', y: 'E', xLabel: 'زمن التشغيل (h)', yLabel: 'جهد الخلية (V)', show: lamp },
  ],
  missions: [
    { id: 'daniell', title: 'خلية دانيال', text: 'اختر الخارصين والنحاس بتركيز 1 mol/L لكليهما ودرجة 25، وسجّل الجهد.', found: 'الجهد 1.10 V، وهو فرق جهدي الاختزال القياسيين: 0.34 − (−0.76).', check: ({ rows }) => rows.some((r) => ['Zn', 'Cu'].every((m) => r.left === m || r.right === m) && Math.abs(Math.abs(Number(r.E)) - 1.1) < 0.005) },
    { id: 'max', title: 'أكبر جهد ممكن', text: 'ابحث بين المعادن عن الزوج الذي يعطي أكبر جهد.', found: 'المغنيسيوم والفضة: أبعد معدنين في سلسلة الجهود يعطيان أكبر جهد.', check: ({ r }) => Math.abs(Number(r.E)) > 3.1 },
    { id: 'flip', title: 'خلية تركيز', text: 'اجعل المعدنين من النوع نفسه، ثم احصل على جهد أكبر من 0.05 V بتغيير التركيزين فقط.', found: 'فرق التركيز وحده يولّد جهداً. القطب في المحلول المخفّف هو المصعد.', check: ({ r, v }) => v.left === v.right && Math.abs(Number(r.E)) > 0.05 },
    { id: 'mass', title: 'قطب ينحف وقطب يسمن', text: 'صِل المصباح وانتظر حتى يزيد أحد القطبين نصف غرام.', found: 'ذرات المصعد تصير أيونات في المحلول، وأيونات المهبط تصير ذرات على سطحه.', check: ({ s }) => Math.max(s.dmL, s.dmR) > 0.5 },
  ],
  learn: [
    { title: 'من أين يأتي التيار؟', text: 'المعدن الأنشط يفقد إلكتروناته بسهولة أكبر فيتأكسد، ويسمّى قطبه المصعد. تنتقل الإلكترونات في السلك الخارجي إلى القطب الآخر، وهناك تأخذها أيونات المحلول فتُختزل وتترسّب. هذا القطب هو المهبط.' },
    { title: 'الجهد القياسي للخلية', formula: 'E°(cell) = E°(cathode) − E°(anode)', text: 'اقرأ جهدي الاختزال القياسيين من الجدول واطرح جهد المصعد من جهد المهبط. إذا كان الناتج موجباً فالتفاعل تلقائي ويعطي طاقة كهربائية.' },
    { title: 'أثر التركيز: معادلة نيرنست', formula: 'E = E° − (RT / nF) ln Q', text: 'Q هي نسبة تركيز الأيونات الناتجة إلى تركيز الأيونات المستهلكة. كلما اشتغلت الخلية زاد تركيز أيونات المصعد وقلّ تركيز أيونات المهبط، فينخفض الجهد شيئاً فشيئاً حتى يصير صفراً عند الاتزان.' },
    { title: 'عمل القنطرة الملحية', text: 'تنقل أيونات سالبة إلى محلول المصعد وأيونات موجبة إلى محلول المهبط، فيبقى المحلولان متعادلين ويستمر التيار. من غيرها يتوقف التيار فوراً.' },
    { title: 'كم غراماً يترسّب؟', formula: 'm = (I · t · M) / (n · F)', text: 'قانون فاراداي: الكتلة المترسبة تتناسب مع الشحنة المارّة. قارن تغيّر كتلة القطبين، ولاحظ أن نقص أحدهما لا يساوي زيادة الآخر لأن الكتلة المولية مختلفة.' },
  ],
  quiz: [
    { q: 'في خلية خارصين ونحاس، أي القطبين تنقص كتلته؟', options: ['الخارصين', 'النحاس', 'كلاهما', 'لا ينقص أي منهما'], answer: 0, why: 'الخارصين أنشط، فتتأكسد ذراته إلى أيونات Zn²⁺ تذوب في المحلول.' },
    { q: 'في أي اتجاه تتحرك الإلكترونات في السلك الخارجي للخلية الجلفانية؟', options: ['من المصعد إلى المهبط', 'من المهبط إلى المصعد', 'عبر القنطرة الملحية', 'في الاتجاهين بالتساوي'], answer: 0, why: 'المصعد مكان التأكسد وفقد الإلكترونات، والمهبط مكان اكتسابها.' },
    { q: 'جهد اختزال النيكل القياسي −0.26 V والفضة +0.80 V. كم جهد الخلية القياسي؟', options: ['1.06 V', '0.54 V', '−1.06 V', '1.34 V'], answer: 0, why: '0.80 − (−0.26) = 1.06 V. ولا نضرب جهد الفضة في 2 لأن الجهد لا يعتمد على كمية المادة.' },
    { q: 'ماذا يحدث إذا رفعت القنطرة الملحية أثناء عمل الخلية؟', options: ['يتوقف التيار', 'يزداد التيار', 'ينعكس التيار', 'لا يتغيّر شيء'], answer: 0, why: 'تتراكم الشحنات في المحلولين فيمتنع انتقال إلكترونات أخرى.' },
    { q: 'خفّفت محلول أيونات النحاس في خلية خارصين ونحاس. ماذا يحدث للجهد؟', options: ['ينخفض قليلاً', 'يرتفع قليلاً', 'يصير صفراً', 'لا يتأثر'], answer: 0, why: 'أيونات النحاس متفاعلات. تقليلها يزيد Q فينخفض الجهد وفق معادلة نيرنست.' },
    { q: 'متى يصير جهد البطارية صفراً؟', options: ['عند وصول التفاعل إلى الاتزان', 'عند تساوي كتلتي القطبين', 'عند توقف المصباح عن السخونة', 'عندما يتساوى التركيزان دائماً'], answer: 0, why: 'عند الاتزان لا توجد قوة تدفع الإلكترونات، فيصير E = 0.' },
  ],
  note: 'الزمن مسرّع: كل ثانية على الشاشة تعادل عشر دقائق في الخلية. تغيّر سماكة القطبين مكبّر ليُرى. المغنيسيوم والألمنيوم يتفاعلان أيضاً مع الماء والأكسجين في الواقع، فجهدهما المقيس أقل من المحسوب هنا.',
});
