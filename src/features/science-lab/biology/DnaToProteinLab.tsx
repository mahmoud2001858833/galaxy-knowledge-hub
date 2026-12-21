import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Pause, Play, RotateCcw, Shuffle, StepForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '../LabKit';

/** من DNA إلى البروتين: النسخ والترجمة بجدول الـ 64 كودون الكامل، محاكاة الطفرات، ورايبوسوم متحرك. */

type StrandMode = 'coding' | 'template';

interface AminoAcid {
  abbr: string;
  ar: string;
  isStop?: boolean;
  isStart?: boolean;
}

const AA = {
  Phe: { abbr: 'Phe', ar: 'فينيل ألانين' },
  Leu: { abbr: 'Leu', ar: 'ليوسين' },
  Ile: { abbr: 'Ile', ar: 'أيزوليوسين' },
  Met: { abbr: 'Met', ar: 'ميثيونين', isStart: true },
  Val: { abbr: 'Val', ar: 'فالين' },
  Ser: { abbr: 'Ser', ar: 'سيرين' },
  Pro: { abbr: 'Pro', ar: 'برولين' },
  Thr: { abbr: 'Thr', ar: 'ثريونين' },
  Ala: { abbr: 'Ala', ar: 'ألانين' },
  Tyr: { abbr: 'Tyr', ar: 'تيروسين' },
  His: { abbr: 'His', ar: 'هستيدين' },
  Gln: { abbr: 'Gln', ar: 'غلوتامين' },
  Asn: { abbr: 'Asn', ar: 'أسباراجين' },
  Lys: { abbr: 'Lys', ar: 'لايسين' },
  Asp: { abbr: 'Asp', ar: 'أسبارتات' },
  Glu: { abbr: 'Glu', ar: 'غلوتامات' },
  Cys: { abbr: 'Cys', ar: 'سيستئين' },
  Trp: { abbr: 'Trp', ar: 'تريبتوفان' },
  Arg: { abbr: 'Arg', ar: 'أرجينين' },
  Gly: { abbr: 'Gly', ar: 'غلايسين' },
  STOP: { abbr: 'STOP', ar: 'توقّف', isStop: true },
} as const satisfies Record<string, AminoAcid>;

/** Complete standard 64-codon genetic code table. */
const CODON_TABLE: Record<string, AminoAcid> = {
  UUU: AA.Phe, UUC: AA.Phe, UUA: AA.Leu, UUG: AA.Leu,
  UCU: AA.Ser, UCC: AA.Ser, UCA: AA.Ser, UCG: AA.Ser,
  UAU: AA.Tyr, UAC: AA.Tyr, UAA: AA.STOP, UAG: AA.STOP,
  UGU: AA.Cys, UGC: AA.Cys, UGA: AA.STOP, UGG: AA.Trp,

  CUU: AA.Leu, CUC: AA.Leu, CUA: AA.Leu, CUG: AA.Leu,
  CCU: AA.Pro, CCC: AA.Pro, CCA: AA.Pro, CCG: AA.Pro,
  CAU: AA.His, CAC: AA.His, CAA: AA.Gln, CAG: AA.Gln,
  CGU: AA.Arg, CGC: AA.Arg, CGA: AA.Arg, CGG: AA.Arg,

  AUU: AA.Ile, AUC: AA.Ile, AUA: AA.Ile, AUG: AA.Met,
  ACU: AA.Thr, ACC: AA.Thr, ACA: AA.Thr, ACG: AA.Thr,
  AAU: AA.Asn, AAC: AA.Asn, AAA: AA.Lys, AAG: AA.Lys,
  AGU: AA.Ser, AGC: AA.Ser, AGA: AA.Arg, AGG: AA.Arg,

  GUU: AA.Val, GUC: AA.Val, GUA: AA.Val, GUG: AA.Val,
  GCU: AA.Ala, GCC: AA.Ala, GCA: AA.Ala, GCG: AA.Ala,
  GAU: AA.Asp, GAC: AA.Asp, GAA: AA.Glu, GAG: AA.Glu,
  GGU: AA.Gly, GGC: AA.Gly, GGA: AA.Gly, GGG: AA.Gly,
};

const DNA_COMP: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };
const TEMPLATE_TO_MRNA: Record<string, string> = { A: 'U', T: 'A', C: 'G', G: 'C' };
const BASES = ['A', 'C', 'G', 'T'] as const;

const DEFAULT_CODING = 'ATGGCTTTCGGCAAGTACTGA';
const DEFAULT_TEMPLATE = 'TACCGAAAGCCGTTCATGACT';

interface TranslationResult {
  valid: boolean;
  error?: string;
  clean: string;
  compDna: string;
  mrna: string;
  startIndex: number; // index of first AUG in mrna, -1 if not found
  codons: { codon: string; aa: AminoAcid; mrnaStart: number }[];
  stoppedEarly: boolean;
}

function translateDna(raw: string, mode: StrandMode): TranslationResult {
  const clean = raw.replace(/\s+/g, '').toUpperCase();
  if (!clean) {
    return { valid: false, error: 'أدخل تسلسل DNA مكوّناً من القواعد A و C و G و T.', clean: '', compDna: '', mrna: '', startIndex: -1, codons: [], stoppedEarly: false };
  }
  const bad = clean.match(/[^ACGT]/);
  if (bad) {
    return { valid: false, error: `قاعدة غير صالحة "${bad[0]}": يُسمح فقط بالقواعد A و C و G و T.`, clean, compDna: '', mrna: '', startIndex: -1, codons: [], stoppedEarly: false };
  }

  const compDna = clean.split('').map((b) => DNA_COMP[b]).join('');
  const mrna =
    mode === 'coding'
      ? clean.replace(/T/g, 'U')
      : clean.split('').map((b) => TEMPLATE_TO_MRNA[b]).join('');

  const startIndex = mrna.indexOf('AUG');
  const codons: { codon: string; aa: AminoAcid; mrnaStart: number }[] = [];
  let stoppedEarly = false;

  if (startIndex !== -1) {
    for (let i = startIndex; i + 3 <= mrna.length; i += 3) {
      const codon = mrna.slice(i, i + 3);
      const aa = CODON_TABLE[codon];
      codons.push({ codon, aa, mrnaStart: i });
      if (aa.isStop) {
        stoppedEarly = true;
        break;
      }
    }
  }

  return { valid: true, clean, compDna, mrna, startIndex, codons, stoppedEarly };
}

interface MutationInfo {
  baseIndex: number;
  fromBase: string;
  toBase: string;
  kind: 'silent' | 'missense' | 'nonsense' | 'outside';
  summary: string;
}

const DnaToProteinLab: React.FC = () => {
  const [strandMode, setStrandMode] = useState<StrandMode>('coding');
  const [seq, setSeq] = useState(DEFAULT_CODING);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [mutation, setMutation] = useState<MutationInfo | null>(null);
  const [step, setStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const reducedMotion = useMemo(
    () => (typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false),
    [],
  );

  const result = useMemo(() => translateDna(seq, strandMode), [seq, strandMode]);

  // Clamp step when codon count changes
  useEffect(() => {
    setStep((s) => (result.codons.length === 0 ? 0 : Math.min(s, result.codons.length - 1)));
  }, [result.codons.length]);

  useEffect(() => {
    if (!autoPlay || reducedMotion || result.codons.length <= 1) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= result.codons.length - 1) {
          setAutoPlay(false);
          return s;
        }
        return s + 1;
      });
    }, 950);
    return () => window.clearInterval(id);
  }, [autoPlay, reducedMotion, result.codons.length]);

  const handleModeChange = (next: StrandMode) => {
    setStrandMode(next);
    setMutation(null);
    setBaseline(null);
    setStep(0);
    setAutoPlay(false);
    // Keep default sequence meaningful when toggling modes if untouched
    if (seq === DEFAULT_CODING && next === 'template') setSeq(DEFAULT_TEMPLATE);
    else if (seq === DEFAULT_TEMPLATE && next === 'coding') setSeq(DEFAULT_CODING);
  };

  const handleManualInput = (val: string) => {
    setSeq(val);
    setMutation(null);
    setBaseline(null);
    setStep(0);
    setAutoPlay(false);
  };

  const triggerMutation = () => {
    if (!result.valid || result.clean.length < 3) return;
    const origSeq = baseline ?? result.clean;
    const origRes = translateDna(origSeq, strandMode);
    if (!origRes.valid) return;

    // Prefer mutating inside the translated coding region (after AUG start codon) when available
    let minIdx = 0;
    let maxIdx = origRes.clean.length - 1;
    if (origRes.startIndex !== -1 && origRes.codons.length > 1) {
      minIdx = origRes.startIndex + 3; // keep start codon intact most of the time so students see silent/missense/nonsense clearly
      maxIdx = Math.min(origRes.clean.length - 1, origRes.startIndex + origRes.codons.length * 3 - 1);
      if (minIdx > maxIdx) minIdx = origRes.startIndex;
    }

    const pos = minIdx + Math.floor(Math.random() * (maxIdx - minIdx + 1));
    const fromBase = origRes.clean[pos];
    const choices = BASES.filter((b) => b !== fromBase);
    const toBase = choices[Math.floor(Math.random() * choices.length)];
    const mutated = origRes.clean.slice(0, pos) + toBase + origRes.clean.slice(pos + 1);
    const mutRes = translateDna(mutated, strandMode);

    let kind: MutationInfo['kind'] = 'outside';
    let summary = `تغيّرت القاعدة في الموقع ${pos + 1} من ${fromBase} إلى ${toBase} (خارج إطار الترجمة).`;

    if (origRes.startIndex !== -1 && pos >= origRes.startIndex) {
      const codonPos = Math.floor((pos - origRes.startIndex) / 3);
      const origCodon = origRes.codons[codonPos];
      const newMrnaCodon = mutRes.mrna.slice(origRes.startIndex + codonPos * 3, origRes.startIndex + codonPos * 3 + 3);
      const newAA = newMrnaCodon.length === 3 ? CODON_TABLE[newMrnaCodon] : undefined;

      if (origCodon && newAA) {
        if (origCodon.aa.abbr === newAA.abbr) {
          kind = 'silent';
          summary = `طفرة صامتة (Silent): تغيّر الكودون #${codonPos + 1} من ${origCodon.codon} إلى ${newMrnaCodon} وبقي الحمض الأميني نفسه (${newAA.ar} ${newAA.abbr}).`;
        } else if (newAA.isStop && !origCodon.aa.isStop) {
          kind = 'nonsense';
          summary = `طفرة هرائية / توقف مبكر (Nonsense): تحوّل الكودون #${codonPos + 1} (${origCodon.codon} ← ${origCodon.aa.ar}) إلى كودون توقف ${newMrnaCodon} فانقطعت السلسلة!`;
        } else {
          kind = 'missense';
          summary = `طفرة مخطئة التعبير (Missense): تحوّل الكودون #${codonPos + 1} من ${origCodon.codon} (${origCodon.aa.ar} ${origCodon.aa.abbr}) إلى ${newMrnaCodon} (${newAA.ar} ${newAA.abbr}).`;
        }
      }
    }

    setBaseline(origSeq);
    setSeq(mutated);
    setMutation({ baseIndex: pos, fromBase, toBase, kind, summary });
    setStep(0);
    setAutoPlay(false);
  };

  const restoreOriginal = () => {
    if (!baseline) return;
    setSeq(baseline);
    setBaseline(null);
    setMutation(null);
    setStep(0);
    setAutoPlay(false);
  };

  const proteinChain = useMemo(
    () => result.codons.filter((c) => !c.aa.isStop),
    [result.codons],
  );

  const visibleChain = useMemo(() => {
    if (result.codons.length === 0) return [];
    return result.codons.slice(0, step + 1).filter((c) => !c.aa.isStop);
  }, [result.codons, step]);

  // Ribosome SVG layout
  const codonW = 86;
  const svgW = Math.max(660, result.codons.length * codonW + 80);
  const riboX = 40 + step * codonW + codonW / 2;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="تسلسل الحمض النووي (DNA)">
            <div className="space-y-3">
              <LabChoice
                label="نوع السلسلة المُدخلة"
                value={strandMode}
                onChange={handleModeChange}
                options={[
                  { id: 'coding', label: 'السلسلة المرمّزة (5′→3′)' },
                  { id: 'template', label: 'السلسلة القالب (3′→5′)' },
                ]}
              />

              <div className="space-y-1.5">
                <label htmlFor="dna-seq-input" className="block text-xs font-bold text-muted-foreground">
                  أدخل قواعد A و C و G و T فقط (تبدأ الترجمة من أول كودون AUG)
                </label>
                <Input
                  id="dna-seq-input"
                  value={seq}
                  onChange={(e) => handleManualInput(e.target.value)}
                  placeholder="ATGGCTTTCGGCAAGTACTGA"
                  dir="ltr"
                  className="font-mono uppercase tracking-wider"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleManualInput(strandMode === 'coding' ? DEFAULT_CODING : DEFAULT_TEMPLATE)}
                >
                  مثال قياسي
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleManualInput(
                      strandMode === 'coding' ? 'CCATGCCAGGTCTGTGGTAA' : 'GGTACGGTCCAGACACCATT',
                    )
                  }
                >
                  مع مقدّمة قبل AUG
                </Button>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="محاكاة الطفرة النقطية">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={triggerMutation} disabled={!result.valid} className="gap-2">
                  <Shuffle className="h-4 w-4" />
                  أحدث طفرة عشوائية
                </Button>
                {baseline && (
                  <Button type="button" variant="outline" onClick={restoreOriginal} className="gap-1.5">
                    <RotateCcw className="h-4 w-4" />
                    استعادة الأصل
                  </Button>
                )}
              </div>

              {mutation && (
                <div
                  className={`rounded-2xl border p-3 text-xs leading-relaxed ${
                    mutation.kind === 'silent'
                      ? 'border-success/40 bg-success/10 text-foreground'
                      : mutation.kind === 'nonsense'
                        ? 'border-destructive/40 bg-destructive/10 text-foreground'
                        : 'border-warning/40 bg-accent/50 text-foreground'
                  }`}
                >
                  <div className="font-black">
                    {mutation.kind === 'silent'
                      ? 'طفرة صامتة (Silent)'
                      : mutation.kind === 'nonsense'
                        ? 'طفرة هرائية (Nonsense)'
                        : mutation.kind === 'missense'
                          ? 'طفرة مخطئة التعبير (Missense)'
                          : 'طفرة خارج إطار الترجمة'}
                  </div>
                  <p className="mt-1">{mutation.summary}</p>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="تحريك الرايبوسوم">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={result.codons.length === 0}
                onClick={() => {
                  setAutoPlay(false);
                  setStep((s) => (s + 1) % Math.max(1, result.codons.length));
                }}
                className="gap-1.5"
              >
                <StepForward className="h-4 w-4" />
                خطوة ({result.codons.length > 0 ? `${step + 1}/${result.codons.length}` : '0'})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={autoPlay ? 'default' : 'outline'}
                disabled={result.codons.length <= 1 || reducedMotion}
                onClick={() => {
                  if (step >= result.codons.length - 1) setStep(0);
                  setAutoPlay((p) => !p);
                }}
                className="gap-1.5"
              >
                {autoPlay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {autoPlay ? 'إيقاف' : 'ترجمة تلقائية'}
              </Button>
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-4 p-4 sm:p-6">
          {!result.valid ? (
            <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-black">خطأ في التسلسل</div>
                <p className="mt-1 text-xs text-foreground">{result.error}</p>
              </div>
            </div>
          ) : (
            <>
              {/* Strands comparison */}
              <div className="space-y-2 rounded-2xl border border-border bg-card p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-muted-foreground">
                    {strandMode === 'coding' ? 'DNA المرمّزة (5′→3′)' : 'DNA القالب (3′→5′)'}
                  </span>
                  <div className="flex flex-wrap gap-0.5 font-mono text-sm font-black tracking-widest" dir="ltr">
                    {result.clean.split('').map((b, i) => (
                      <span
                        key={i}
                        className={`rounded px-0.5 ${
                          mutation?.baseIndex === i ? 'bg-destructive text-destructive-foreground' : 'text-foreground'
                        }`}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                  <span className="font-bold text-muted-foreground">
                    {strandMode === 'coding' ? 'DNA المكمّلة / القالب (3′→5′)' : 'DNA المكمّلة / المرمّزة (5′→3′)'}
                  </span>
                  <code className="font-mono text-sm font-bold tracking-widest text-muted-foreground" dir="ltr">
                    {result.compDna}
                  </code>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                  <span className="font-bold text-primary">mRNA المنسوخ (5′→3′)</span>
                  <code className="font-mono text-sm font-black tracking-widest text-primary" dir="ltr">
                    {result.mrna}
                  </code>
                </div>
              </div>

              {result.startIndex === -1 ? (
                <div className="rounded-2xl border border-warning/40 bg-accent/40 p-4 text-xs font-bold text-foreground">
                  لم يُعثر على كودون البدء <code dir="ltr">AUG</code> في شريط mRNA الناتج، لذلك لا تبدأ الترجمة. جرّب إدخال تسلسل يحتوي على <code dir="ltr">ATG</code> (في السلسلة المرمّزة) أو <code dir="ltr">TAC</code> (في السلسلة القالب).
                </div>
              ) : (
                <>
                  {/* Animated Ribosome SVG */}
                  <div className="overflow-x-auto rounded-2xl border border-border bg-card p-2">
                    <svg
                      viewBox={`0 0 ${svgW} 225`}
                      className="block h-auto min-w-[540px] w-full"
                      role="img"
                      aria-label={`محاكاة الرايبوسوم يترجم ${result.codons.length} كودونات بدءاً من AUG`}
                    >
                      {/* Growing polypeptide chain emerging from ribosome */}
                      {visibleChain.map((item, idx) => {
                        const cx = riboX - (visibleChain.length - 1 - idx) * 44;
                        const cy = 36 + (idx % 2 === 0 ? 0 : 8);
                        return (
                          <g key={`pep-${idx}`}>
                            {idx > 0 && (
                              <line
                                x1={cx - 44}
                                y1={36 + ((idx - 1) % 2 === 0 ? 0 : 8)}
                                x2={cx}
                                y2={cy}
                                className="stroke-gold"
                                strokeWidth={3}
                              />
                            )}
                            <circle cx={cx} cy={cy} r={18} className="fill-gold stroke-card" strokeWidth={2} />
                            <text x={cx} y={cy + 4} textAnchor="middle" className="fill-gold-foreground font-mono text-[10px] font-black">
                              {item.aa.abbr}
                            </text>
                          </g>
                        );
                      })}

                      {/* Ribosome large + small subunits positioned over current codon */}
                      <g style={{ transition: reducedMotion ? 'none' : 'transform 350ms ease' }} transform={`translate(${riboX}, 0)`}>
                        <rect x={-44} y={66} width={88} height={58} rx={26} className="fill-primary/20 stroke-primary" strokeWidth={2.5} />
                        <rect x={-36} y={148} width={72} height={32} rx={16} className="fill-primary/25 stroke-primary" strokeWidth={2.5} />
                        <text x={0} y={87} textAnchor="middle" className="fill-primary text-[10px] font-black">
                          الرايبوسوم
                        </text>
                        <text x={0} y={108} textAnchor="middle" className="fill-foreground font-mono text-[11px] font-black">
                          {result.codons[step]?.aa.abbr}
                        </text>
                      </g>

                      {/* mRNA backbone line */}
                      <line x1={20} y1={138} x2={svgW - 20} y2={138} className="stroke-primary" strokeWidth={4} strokeLinecap="round" />

                      {/* Codons along mRNA */}
                      {result.codons.map((c, idx) => {
                        const x = 40 + idx * codonW;
                        const isCur = idx === step;
                        return (
                          <g key={`cod-${idx}`} onClick={() => setStep(idx)} className="cursor-pointer">
                            <rect
                              x={x + 6}
                              y={122}
                              width={codonW - 12}
                              height={32}
                              rx={10}
                              className={
                                c.aa.isStop
                                  ? 'fill-destructive/20 stroke-destructive'
                                  : c.aa.isStart && idx === 0
                                    ? 'fill-success/20 stroke-success'
                                    : isCur
                                      ? 'fill-accent stroke-primary'
                                      : 'fill-card stroke-border'
                              }
                              strokeWidth={isCur ? 2.5 : 1.5}
                            />
                            <text x={x + codonW / 2} y={142} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-black">
                              {c.codon}
                            </text>
                            <text x={x + codonW / 2} y={206} textAnchor="middle" className="fill-muted-foreground text-[10px] font-bold">
                              {c.aa.ar}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Codon & Amino acid chips */}
                  <div className="flex flex-wrap gap-2" dir="ltr">
                    {result.codons.map((c, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setStep(idx)}
                        className={`rounded-2xl border px-3 py-2 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          idx === step
                            ? 'border-primary bg-primary/10 shadow-sm'
                            : c.aa.isStop
                              ? 'border-destructive/40 bg-destructive/10'
                              : 'border-border bg-card hover:border-primary/40'
                        }`}
                      >
                        <div className="font-mono text-xs font-black text-primary">{c.codon}</div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-foreground">{c.aa.abbr}</div>
                        <div className="text-[10px] text-muted-foreground" dir="rtl">{c.aa.ar}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'طول DNA', value: result.valid ? String(result.clean.length) : '—', unit: 'قاعدة' },
              { label: 'عدد الكودونات المترجمة', value: String(result.codons.length), tone: 'gold' },
              { label: 'عدد الأحماض الأمينية', value: String(proteinChain.length), tone: 'success' },
              { label: 'كودون التوقّف', value: result.stoppedEarly ? result.codons[result.codons.length - 1].codon : 'غير موجود', tone: result.stoppedEarly ? 'destructive' : 'warning' },
            ]}
          />
          <LabLaw
            title="العقيدة المركزية في علم الأحياء الجزيئي"
            formulas={['DNA (3′→5′ القالب) —نسخ→ mRNA (5′→3′) —ترجمة→ سلسلة عديد الببتيد', 'كودون البدء: AUG (Met)', 'كودونات التوقف: UAA · UAG · UGA']}
            note="تبدأ الترجمة دائماً من أول كودون AUG وتقرأ القواعد ثلاثيات (كودونات) حتى الوصول إلى أحد كودونات التوقف الثلاثة."
          />
        </>
      }
    />
  );
};

export default DnaToProteinLab;
