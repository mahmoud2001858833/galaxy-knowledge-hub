import { useMemo } from 'react';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Panel, Swarm, Tag, useGeo } from '../kit/props';
import { glow, membrane, plastic, tissue } from '../kit/materials';
import { BASE, Helix, PAIR, STEP, type Base } from '../kit/helix';
import { ask, cam, dice, N, pick, rd, rng, say, T, task } from '../kit/short';

/** The genetic code: 64 codons. */
const CODE: Record<string, string> = {}, AA: Record<string, [string, string, string]> = { F: ['Phe', 'فينيل ألانين', '#e2795a'], L: ['Leu', 'ليوسين', '#e2a85a'], I: ['Ile', 'إيزوليوسين', '#d8c45a'], M: ['Met', 'ميثيونين (بداية)', '#8ad85a'], V: ['Val', 'فالين', '#5ad88f'], S: ['Ser', 'سيرين', '#5ad8cf'], P: ['Pro', 'برولين', '#5aaed8'], T: ['Thr', 'ثريونين', '#5a7fd8'], A: ['Ala', 'ألانين', '#7f5ad8'], Y: ['Tyr', 'تيروسين', '#b05ad8'], H: ['His', 'هستيدين', '#d85ab8'], Q: ['Gln', 'جلوتامين', '#d85a7f'], N: ['Asn', 'أسباراجين', '#c98a6a'], K: ['Lys', 'ليسين', '#9ab05a'], D: ['Asp', 'أسبارتيك', '#6ab09a'], E: ['Glu', 'جلوتاميك', '#6a8ab0'], C: ['Cys', 'سيستين', '#b0a06a'], W: ['Trp', 'تربتوفان', '#a06ab0'], R: ['Arg', 'أرجينين', '#b06a6a'], G: ['Gly', 'جلايسين', '#8a8a8a'], '*': ['STOP', 'إشارة التوقف', '#4a5560'] };
((): void => { const b = 'UCAG', t = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'; let i = 0; for (const a of b) for (const c of b) for (const d of b) CODE[a + c + d] = t[i++]; })();
const GENES: Record<string, [string, string, string]> = {
  insulin: ['الإنسولين (مقطع)', 'ATGTTTGTGAACCAACACCTGTGCGGCTCACACCTGGTGGAAGCTTAA', 'هرمون ينظّم سكر الدم. مرضى السكري من النوع الأول يأخذونه لأن البنكرياس لا يصنعه.'],
  hbb: ['الهيموجلوبين بيتا (بداية)', 'ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTTAA', 'يحمل الأكسجين في الدم. تغيير حرف واحد هنا يسبب فقر الدم المنجلي.'],
  gfp: ['البروتين المتألق الأخضر', 'ATGAGTAAAGGAGAAGAACTTTTCACTGGAGTTGTCCCATAA', 'من قنديل البحر، يُستعمل في المختبرات ليضيء ما نريد تتبعه.'],
};
const dnaOf = (v: Values, s: S) => { const g = GENES[T(v, 'gene')][1].split(''); const i = Math.min(g.length - 1, N(v, 'pos') - 1); if (v.mut !== 'none' && s.applied) { if (v.mut === 'sub') g[i] = T(v, 'to'); else if (v.mut === 'del') g.splice(i, 1); else g.splice(i, 0, T(v, 'to')); } return g.join(''); };
const rnaOf = (d: string) => d.replace(/T/g, 'U');
const protOf = (r: string) => { const out: string[] = []; for (let i = 0; i + 2 < r.length; i += 3) { const a = CODE[r.slice(i, i + 3)]; if (!a) break; out.push(a); if (a === '*') break; } return out; };
interface S { p: number; applied: boolean; seen: Set<string>; built: number }
const PHASE = (p: number) => (p < 0.42 ? 'النسخ: صنع RNA من DNA' : p < 0.52 ? 'خروج RNA من النواة' : 'الترجمة: الرايبوسوم يبني البروتين');

function Scene({ sim }: { sim: Sim<S> }) {
  const dna = dnaOf(sim.v, sim.s), rna = rnaOf(dna), prot = protOf(rna), n = dna.length, p = sim.s.p;
  const read = Math.min(n, Math.floor(Math.max(0, (p - 0.04) / 0.36) * n)), made = Math.max(0, Math.min(prot.length, Math.floor(((p - 0.56) / 0.4) * prot.length) + 1)) * (p > 0.56 ? 1 : 0);
  const aaGeo = useGeo(() => new THREE.IcosahedronGeometry(0.17, 2), []), ribo = useGeo(() => { const g = new THREE.SphereGeometry(0.42, 26, 18); g.scale(1.25, 1, 1); return g; }, []);
  const rx = (i: number) => (i - (n - 1) / 2) * STEP, pol = rx(Math.min(n - 1, read)), rb = -1.2 + ((made ? made - 1 : 0) * 3 * STEP);
  const code = useMemo(() => (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); const F = H * 0.2; g.direction = 'ltr'; g.textAlign = 'left'; const row = (y: number, s: string, upto: number, col: (c: string) => string) => { let x = W * 0.03; g.font = `700 ${F}px monospace`; for (let i = 0; i < s.length; i++) { g.globalAlpha = i < upto ? 1 : 0.22; g.fillStyle = col(s[i]); g.fillText(s[i], x, y); x += F * 0.68; } g.globalAlpha = 1; }; row(H * 0.3, dna, n, (c) => BASE[c as Base] ?? '#333'); row(H * 0.58, rna, read, (c) => BASE[c as Base] ?? '#333'); let x = W * 0.03; g.font = `700 ${F * 0.8}px sans-serif`; for (let i = 0; i < prot.length; i++) { g.globalAlpha = i < made ? 1 : 0.18; const a = AA[prot[i]]; g.fillStyle = a[2]; g.fillRect(x, H * 0.68, F * 2.0, H * 0.22); g.fillStyle = '#16252c'; g.fillText(a[0], x + 3, H * 0.86); x += F * 2.04 + 3; } g.globalAlpha = 1; }, [dna, rna, prot, read, made, n]);
  return (
    <group>
      <mesh position={[0, 0.2, -1.2]} material={membrane('#b79be0', 0.08, 0.5)} renderOrder={5} scale={[1.5, 0.95, 1]}><sphereGeometry args={[3.0, 48, 32]} /></mesh>
      <Helix seq={() => dna} open={(i) => Math.max(0, 1 - Math.abs(i - read) / 2.5)} lit={(i) => (i === read ? 1 : 0)} />
      <group position={[pol, 0, 0]} visible={p < 0.44}><mesh material={tissue('#e0b25a', 0.4)} scale={[1.1, 1, 1]}><icosahedronGeometry args={[0.52, 3]} /></mesh><Tag at={[0, 0.85, 0]} tone="gold">إنزيم البلمرة</Tag></group>
      <Swarm count={64} r={1} geometry={useGeo(() => new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), [])} material={plastic('#ffffff', 0.3)} place={(i, o, c) => { if (i >= rna.length || i >= read) { o.scale.setScalar(0); return; } const out = p > 0.44 ? Math.min(1, (p - 0.44) / 0.1) : 0; o.position.set(rx(i) * (1 - out) + (i - (n - 1) / 2) * STEP * 1.0 * out, -0.95 - out * 1.5 + Math.sin(i * 0.9) * 0.08, 0.1 - out * 0.4); o.rotation.set(0, 0, Math.PI / 2 + Math.sin(i * 0.8) * 0.3); c.set(BASE[rna[i] as Base] ?? '#fff'); }} />
      <group position={[rb, -2.45, 0]} visible={p > 0.54}><mesh geometry={ribo} material={tissue('#9ab0c0', 0.55)} /><mesh position={[0, -0.42, 0]} scale={[1.2, 0.6, 1]} material={tissue('#7f93a3', 0.55)}><sphereGeometry args={[0.36, 22, 14]} /></mesh><Tag at={[0, 0.85, 0]} tone="blue">الرايبوسوم</Tag></group>
      <Swarm count={40} r={1} geometry={aaGeo} material={plastic('#ffffff', 0.35)} place={(i, o, c) => { if (i >= made) { o.scale.setScalar(0); return; } const k = i - made + 1, x = rb - 0.2 + k * 0.33 + Math.sin(i * 1.3) * 0.08; o.position.set(x, -2.0 + Math.cos(i * 1.7) * 0.22 + Math.min(0, k) * -0.02, Math.sin(i * 2.1) * 0.2); o.rotation.set(i, i * 2, 0); c.set(AA[prot[i]][2]); }} />
      <Swarm count={39} r={0.025} detail={8} material={glow('#f0e6c8', 0.7)} place={(i, o) => { if (i + 1 >= made) { o.scale.setScalar(0); return; } const a = i - made + 1, b = a + 1, x1 = rb - 0.2 + a * 0.33 + Math.sin(i * 1.3) * 0.08, x2 = rb - 0.2 + b * 0.33 + Math.sin((i + 1) * 1.3) * 0.08, y1 = -2.0 + Math.cos(i * 1.7) * 0.22, y2 = -2.0 + Math.cos((i + 1) * 1.7) * 0.22; o.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); o.rotation.set(0, 0, Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2); o.scale.set(1, Math.hypot(x2 - x1, y2 - y1) / 0.05, 1); }} />
      <Panel position={[0, 2.95, -1.2]} w={6.4} h={1.5} px={1100} every={0.1} draw={code} /><Tag at={[0, 3.85, -1.2]}>{PHASE(p)}</Tag>
    </group>
  );
}
export default defineLab<S>({
  id: 'molecular-biology', subject: 'biology', stage: 'micro', reach: 5, wide: true, timed: true, autoplay: true, speeds: [0.5, 1, 2],
  title: 'من الجين إلى البروتين', aim: 'اقرأ جيناً حقيقياً حرفاً حرفاً: انسخه إلى RNA، وترجمه إلى بروتين، ثم غيّر حرفاً واحداً وانظر ماذا يحدث.',
  params: [pick('gene', 'الجين', Object.entries(GENES).map(([k, g]) => [k, g[0]]), 'hbb', { restarts: true }), pick('mut', 'نوع الطفرة', [['none', 'بلا طفرة'], ['sub', 'استبدال حرف'], ['del', 'حذف حرف'], ['ins', 'إضافة حرف']], 'none', { restarts: true }), rng('pos', 'موقع الحرف', 1, 42, 1, 17, '', { restarts: true, show: (v) => v.mut !== 'none' }), pick('to', 'الحرف الجديد', [['A', 'A', BASE.A], ['T', 'T', BASE.T], ['G', 'G', BASE.G], ['C', 'C', BASE.C]], 'A', { restarts: true, show: (v) => v.mut === 'sub' || v.mut === 'ins' })],
  readings: [rd('phase', 'المرحلة'), rd('codon', 'الكودون الحالي'), rd('aa', 'الحمض الأميني'), rd('len', 'طول البروتين', 'حمض', 0), rd('norm', 'الطول الطبيعي', 'حمض', 0), rd('effect', 'أثر الطفرة')],
  init: () => ({ p: 0, applied: true, seen: new Set(), built: 0 }),
  step: (s, v, dt) => { s.p += dt / 30; if (s.p > 1) s.p = 0; const r = protOf(rnaOf(dnaOf(v, s))); s.seen.add(`${v.mut}:${r.join('')}`); s.built = r.length; },
  read: (s, v) => { const d = dnaOf(v, s), r = rnaOf(d), prot = protOf(r), n = d.length, read = Math.min(n, Math.floor(Math.max(0, (s.p - 0.04) / 0.36) * n)), i = Math.min(prot.length - 1, Math.max(0, Math.floor(read / 3))), base = protOf(rnaOf(GENES[T(v, 'gene')][1])), same = prot.join('') === base.join(''); return { phase: PHASE(s.p), codon: `\u2066${r.slice(i * 3, i * 3 + 3) || '—'}\u2069`, aa: AA[prot[i] ?? '*'][1], len: prot.filter((a) => a !== '*').length, norm: base.filter((a) => a !== '*').length, effect: v.mut === 'none' ? 'لا طفرة' : same ? 'صامتة: البروتين نفسه' : prot.length < base.length - 1 ? 'مبتورة: توقف مبكر' : v.mut === 'sub' ? 'تغيّر حمض أميني واحد' : 'انزياح الإطار: اختلّت القراءة كلها', prot: prot.join(""), mut: String(v.mut) }; },
  action: { label: () => 'ابدأ من أول الجين', run: (s) => { s.p = 0; } },
  Scene,
  views: [cam('الخلية', [0, 0.2, 10.4], [0, 0.1, 0]), cam('على الـ DNA', [0, 0.4, 4.4], [0, 0.2, 0]), cam('الرايبوسوم', [-1.0, -2.1, 4.0], [-1.0, -2.2, 0])],
  record: ['gene', 'mut', 'len', 'effect'],
  missions: [
    task('run', 'دورة كاملة', 'اترك الجين يُنسخ ويُترجم حتى يكتمل البروتين.', 'DNA ← RNA ← بروتين. هذه هي العقيدة المركزية في علم الأحياء الجزيئي.', ({ s }) => s.p > 0.95),
    task('silent', 'طفرة صامتة', 'جرّب استبدالات حتى تحصل على طفرة لا تغيّر البروتين.', 'الشيفرة فيها تكرار: عدة كودونات تعطي الحمض نفسه، فبعض الأخطاء لا تضر.', ({ r }) => String(r.effect).includes('صامتة')),
    task('frame', 'انزياح الإطار', 'احذف حرفاً واحداً قرب بداية الجين.', 'كل ما بعده انزاح، فتغيّر البروتين كله. حذف حرف أخطر من استبداله.', ({ r, v }) => v.mut === 'del' && String(r.effect).includes('انزياح')),
    task('stop', 'توقف مبكر', 'أوجد طفرة تجعل البروتين أقصر من الطبيعي بكثير.', 'ظهر كودون توقف في المنتصف، فخرج بروتين ناقص لا يعمل.', ({ r }) => Number(r.len) > 0 && Number(r.len) < Number(r.norm) - 2),
  ],
  learn: [
    say('العقيدة المركزية', 'المعلومة تنتقل من DNA إلى RNA إلى بروتين.', 'DNA → RNA → بروتين'),
    say('الشيفرة', 'كل ثلاثة حروف كودون يحدد حمضاً أميناً. 64 كودوناً لعشرين حمضاً، فبعضها مكرر.'),
    say('AUG و UAA', 'AUG يبدأ الترجمة، و UAA و UAG و UGA توقفها.'),
    say('فقر الدم المنجلي', 'حرف واحد في جين الهيموجلوبين يبدّل الجلوتاميك بالفالين، فتتشوه كرية الدم. حامل الصفة الواحدة يكون أكثر مقاومة للملاريا، ولهذا بقيت الطفرة.'),
  ],
  quiz: [
    ask('كم حرفاً في الكودون؟', 'ثلاثة', ['واحد', 'اثنان', 'أربعة'], 'ثلاثة قواعد تحدد حمضاً أميناً.'),
    ask('ما الذي يحل محل T في RNA؟', 'U', ['A', 'G', 'C'], 'اليوراسيل.'),
    ask('أي طفرة أشد أثراً غالباً؟', 'حذف حرف واحد', ['استبدال حرف', 'لا فرق', 'إضافة ثلاثة حروف'], 'تزيح إطار القراءة كله.'),
    ask('أين تحدث الترجمة؟', 'على الرايبوسوم', ['في النواة', 'في الجدار', 'في البلاستيدة'], 'في السيتوبلازم.'),
    ask('لماذا توجد طفرات صامتة؟', 'لأن عدة كودونات تعطي الحمض نفسه', ['لأن DNA لا يتغير', 'لأن الخلية تصلحها دائماً', 'لا توجد'], 'تكرار الشيفرة.'),
  ],
  note: 'جينات حقيقية لكنها مقاطع قصيرة من أولها، ومراحل النسخ والترجمة مبسّطة.',
});
