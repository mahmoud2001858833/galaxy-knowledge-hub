import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, membrane, plastic, tissue } from '../kit/materials';
import { BASE, Helix, PAIR, STEP, comp, type Base } from '../kit/helix';
import { ask, cam, dice, flip, N, pick, rd, rng, say, T, task } from '../kit/short';

const TARGETS: Record<string, [string, string, string]> = {
  sickle: ['جين فقر الدم المنجلي', 'CTGACTCCTGTGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTG', 'الحرف الخطأ هو T في الموضع 17 (الصحيح A). تصحيحه يعيد كرية الدم إلى شكلها.'],
  wheat: ['جين حساسية القمح للفطر', 'ATGGCTAGCTTGGATCCAAGTGCCTTAGGCTAATCGGATCCAAGTTAG', 'تعطيله يعطي قمحاً مقاوماً لمرض البياض الدقيقي، وقد جُرّب فعلاً.'],
  mosq: ['جين خصوبة بعوض الملاريا', 'ATGCCGTTAAGCTTGGCATCCGATTGCAGCTTAAGGCCTTAGGCATGA', 'تجارب للحدّ من انتشار الملاريا، وفيها جدل أخلاقي كبير.'],
};
const PAM = 'GG';
interface S { t: number; stage: number; cut: number; guide: string; tries: number; fixed: boolean; hist: string[]; r: () => number; ok: boolean }
/** Where the guide binds: the first exact match followed by a PAM. -1 if none. */
const findSite = (dna: string, g: string) => { if (g.length < 6) return -1; for (let i = 0; i + g.length + 2 <= dna.length; i++) if (dna.startsWith(g, i) && dna.slice(i + g.length, i + g.length + 2).includes(PAM[0])) return i; return -1; };
const guideOf = (v: Values, dna: string) => dna.slice(Math.max(0, N(v, 'start') - 1), Math.max(0, N(v, 'start') - 1) + N(v, 'len'));
const dnaOf = (s: S, v: Values) => { const base = TARGETS[T(v, 'gene')][1]; if (!s.fixed) return base; const i = 16; return v.repair === 'fix' ? base.slice(0, i) + 'A' + base.slice(i + 1) : base.slice(0, i) + base.slice(i + 3); };

function Scene({ sim }: { sim: Sim<S> }) {
  const dna = dnaOf(sim.s, sim.v), g = guideOf(sim.v, TARGETS[T(sim.v, 'gene')][1]), site = findSite(dna, g), n = dna.length, st = sim.s.stage, open = st >= 1 && site >= 0;
  const cas = useGeo(() => { const a = new THREE.SphereGeometry(0.62, 30, 20); a.scale(1, 0.9, 0.85); const b = new THREE.SphereGeometry(0.42, 24, 16); b.translate(0.2, -0.52, 0); const m = new THREE.BufferGeometry(), A = a.toNonIndexed(), B = b.toNonIndexed(), P = new Float32Array(A.attributes.position.count * 3 + B.attributes.position.count * 3), N2 = new Float32Array(P.length); P.set(A.attributes.position.array); P.set(B.attributes.position.array, A.attributes.position.count * 3); N2.set(A.attributes.normal.array); N2.set(B.attributes.normal.array, A.attributes.normal.count * 3); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); return m; }, []);
  const bar = useGeo(() => new THREE.CylinderGeometry(0.045, 0.045, 0.26, 8), []);
  const rx = (i: number) => (i - (n - 1) / 2) * STEP, cx = site >= 0 ? rx(site + g.length / 2) : 0, cut = st >= 2 ? 1 : 0, gap = cut * 0.5;
  const strip = useMemo(() => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, W, H); const F = H * 0.3; c.direction = 'ltr'; c.textAlign = 'left'; let x = W * 0.03; c.font = `700 ${F}px monospace`; for (let i = 0; i < dna.length; i++) { const inSite = site >= 0 && i >= site && i < site + g.length; if (inSite) { c.fillStyle = 'rgba(240,210,120,.55)'; c.fillRect(x - 1, H * 0.12, F * 0.68, F * 1.1); } if (site >= 0 && i >= site + g.length && i < site + g.length + 2) { c.fillStyle = 'rgba(120,200,255,.5)'; c.fillRect(x - 1, H * 0.12, F * 0.68, F * 1.1); } c.fillStyle = BASE[dna[i] as Base] ?? '#333'; c.fillText(dna[i], x, H * 0.42); x += F * 0.68; } c.font = `700 ${H * 0.2}px sans-serif`; c.direction = 'rtl'; c.textAlign = 'right'; c.fillStyle = '#16252c'; c.fillText(site >= 0 ? `الدليل التصق عند الموضع ${site + 1}، وبعده PAM` : 'الدليل لا يجد مكاناً مطابقاً متبوعاً بـ PAM', W * 0.97, H * 0.88); }, [dna, site, g]);
  return (
    <group>
      <mesh position={[0, 0.1, -1.4]} material={membrane('#8fb0e0', 0.07, 0.5)} renderOrder={5} scale={[1.7, 1, 1]}><sphereGeometry args={[3.4, 48, 32]} /></mesh>
      <Helix seq={() => dna} open={(i) => (open && Math.abs(i - (site + g.length / 2)) < g.length / 2 + 1 ? 1 : 0)} lit={(i) => (open && i >= site && i < site + g.length ? 1 : 0)} gone={() => false} dx={(i) => (cut && site >= 0 ? (i < site + g.length - 3 ? -gap : gap) : 0)} />
      {st >= 1 && site >= 0 && <group position={[cx, 1.25 - Math.min(1, st) * 0.55, 0]}><mesh geometry={cas} material={tissue('#6a8fd0', 0.45)} /><Tag at={[0, 1.1, 0]} tone="blue">بروتين Cas9</Tag>
        <Swarm count={g.length} r={1} geometry={bar} material={plastic('#ffffff', 0.3)} place={(i, o, c) => { o.position.set((i - (g.length - 1) / 2) * STEP, -0.5, 0.2); o.rotation.z = Math.PI / 2; c.set(BASE[comp(g)[i] as Base] ?? '#fff'); }} /></group>}
      {st >= 2 && <group position={[cx, 0, 0]}><mesh material={glow('#ffd27a', 1.6)}><boxGeometry args={[0.04, 1.6, 0.04]} /></mesh><Tag at={[0, -1.2, 0]} tone="gold">{sim.s.fixed ? (sim.v.repair === 'fix' ? 'أُصلح بقالب سليم' : 'التحم بخسارة حروف') : 'قُطع الشريطان'}</Tag></group>}
      <Panel position={[0, 2.9, -1.4]} w={6.6} h={1.3} px={1150} every={0.2} draw={strip} /><Tag at={[0, 3.7, -1.4]}>{TARGETS[T(sim.v, 'gene')][0]}</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'crispr-gene-editing', subject: 'biology', stage: 'micro', reach: 5, wide: true, timed: true,
  title: 'تعديل الجينات بتقنية كريسبر', aim: 'صمّم دليلاً يقود مقص Cas9 إلى الحرف الخطأ، واقطع، ثم اختر طريقة الإصلاح.',
  params: [pick('gene', 'الجين الهدف', Object.entries(TARGETS).map(([k, t]) => [k, t[0]]), 'sickle', { restarts: true }), rng('start', 'بداية الدليل على الجين', 1, 40, 1, 9, '', { hint: 'الدليل يجب أن ينتهي قبل PAM، أي حرفا GG.' }), rng('len', 'طول الدليل', 4, 14, 1, 8, 'حرف'), pick('repair', 'طريقة الإصلاح', [['fix', 'بقالب سليم (إصلاح دقيق)'], ['join', 'التحام سريع (قد يخسر حروفاً)']], 'fix')],
  readings: [rd('site', 'موضع الالتصاق', '', 0), rd('pam', 'بعد الدليل'), rd('stage', 'المرحلة'), rd('dist', 'بُعد القطع عن الحرف الخطأ', 'حرف', 0), rd('len', 'طول الجين', 'حرف', 0), rd('res', 'النتيجة')],
  init: () => ({ t: 0, stage: 0, cut: -1, guide: '', tries: 0, fixed: false, hist: [], r: dice(7), ok: false }),
  step: (s, v, dt) => { s.t += dt; const dna = dnaOf(s, v), site = findSite(dna, guideOf(v, TARGETS[T(v, 'gene')][1])); if (site < 0) s.stage = 0; else if (s.stage < 1) s.stage = Math.min(1, s.stage + dt * 1.2); },
  read: (s, v) => { const base = TARGETS[T(v, 'gene')][1], g = guideOf(v, base), dna = dnaOf(s, v), site = findSite(dna, g), cutAt = site >= 0 ? site + g.length - 3 : -1; return { site: site + 1, pam: site >= 0 ? `\u2066${dna.slice(site + g.length, site + g.length + 2)}\u2069` : '—', stage: s.stage < 1 ? 'يبحث' : s.stage < 2 ? 'التصق' : s.fixed ? 'أُصلح' : 'قُطع', dist: cutAt >= 0 ? Math.abs(cutAt - 16) : 0, len: dna.length, res: s.fixed ? (v.repair === 'fix' ? 'الجين سليم' : 'الجين معطّل') : site < 0 ? 'الدليل لا يلتصق' : 'جاهز للقطع', tries: s.tries }; },
  action: { label: (s) => (s.stage < 1 ? 'ابحث عن الموقع' : s.stage < 2 ? 'اقطع الشريطين' : 'أصلح'), run: (s, v) => { const dna = dnaOf(s, v); if (findSite(dna, guideOf(v, TARGETS[T(v, 'gene')][1])) < 0) return; if (s.stage < 2) { s.stage = 2; s.tries++; } else s.fixed = true; }, show: () => true },
  Scene,
  views: [cam('النواة', [0, 0.3, 10.0], [0, 0.2, 0]), cam('موقع القطع', [0, 0.2, 4.2], [0, 0, 0]), cam('من فوق', [0, 5.6, 2.6], [0, 0, 0])],
  record: ['gene', 'start', 'len', 'site', 'dist', 'res'],
  missions: [
    task('bind', 'دليل يلتصق', 'اضبط بداية الدليل وطوله حتى يجد موقعاً متبوعاً بـ PAM.', 'من دون PAM لا يقطع Cas9، وهذا ما يحميه من قطع أي شيء.', ({ r }) => Number(r.site) > 0),
    task('near', 'قطع قريب', 'اجعل القطع على بُعد ثلاثة حروف أو أقل من الحرف الخطأ (الموضع 17) في جين فقر الدم.', 'كلما قرب القطع من الخطأ زاد احتمال نجاح التصحيح.', ({ r, v }) => v.gene === 'sickle' && Number(r.site) > 0 && Number(r.dist) <= 3),
    task('fix', 'تصحيح دقيق', 'اقطع ثم أصلح بقالب سليم في جين فقر الدم.', 'عاد الحرف A مكان T. هذه فكرة العلاج الجيني الذي بدأ يُستعمل فعلاً في المرضى.', ({ s, v }) => s.fixed && v.repair === 'fix' && v.gene === 'sickle'),
    task('off', 'الهدف الخاطئ', 'جرّب دليلاً قصيراً جداً (ستة حروف أو أقل) وانظر أين يلتصق.', 'كلما قصر الدليل كثرت المواضع المشابهة، فيقطع المقص في أماكن غير مقصودة. لهذا يُطال الدليل إلى عشرين حرفاً في الواقع.', ({ v, r }) => N(v, 'len') <= 6 && Number(r.site) > 0),
  ],
  learn: [
    say('من أين جاءت؟', 'كريسبر جهاز مناعة في البكتيريا يحفظ قطعاً من فيروسات هاجمته ليقطعها إذا عادت.'),
    say('كيف تعمل؟', 'دليل RNA يطابق الحرف بالحرف، وبروتين Cas9 يقطع الشريطين عند الموقع، بشرط وجود PAM بعده.'),
    say('بعد القطع', 'الخلية إما تلحم القطع بسرعة فتخسر حروفاً ويتعطل الجين، أو تنسخ من قالب سليم نوفّره فيُصحَّح الجين.'),
    say('في الواقع', 'نالت شربنتييه ودودنا جائزة نوبل للكيمياء 2020، وفي 2023 أُجيز أول علاج بكريسبر لفقر الدم المنجلي والثلاسيميا.'),
    say('السؤال الأخلاقي', 'تعديل خلايا المريض شيء، وتعديل الأجنة شيء آخر ينتقل إلى الأجيال، وهو ممنوع في معظم الدول.'),
  ],
  quiz: [
    ask('ما وظيفة الدليل RNA؟', 'يحدد مكان القطع بالمطابقة', ['يقطع DNA', 'يصنع البروتين', 'يغلق النواة'], 'Cas9 هو المقص.'),
    ask('ماذا يلزم بعد موقع الدليل ليقطع Cas9؟', 'تتابع PAM', ['كودون بداية', 'رايبوسوم', 'إنزيم بلمرة'], 'من دونه لا قطع.'),
    ask('أي إصلاح قد يعطّل الجين؟', 'الالتحام السريع', ['النسخ من قالب', 'لا شيء', 'الترجمة'], 'لأنه يخسر حروفاً.'),
    ask('لماذا يُطال الدليل؟', 'ليقل القطع في مواضع خاطئة', ['ليصبح أسرع', 'ليدخل النواة', 'لتوفير الطاقة'], 'التتابع الطويل أندر.'),
    ask('أصل كريسبر؟', 'مناعة بكتيرية ضد الفيروسات', ['مختبر صناعي بحت', 'فيروس بشري', 'نبات'], 'اكتُشفت في البكتيريا.'),
  ],
  note: 'مقاطع قصيرة للتوضيح، والدليل في الواقع نحو عشرين قاعدة. التعديل الوراثي في البشر محكوم بقوانين وأخلاقيات صارمة.',
});
