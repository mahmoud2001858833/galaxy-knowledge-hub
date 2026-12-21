import React, { useId, useMemo, useState } from 'react';
import { ArrowDown, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import { canSpeak, speak } from './speak';
import {
  PASSIVE_SCENARIOS,
  PASSIVE_TENSES,
  toPassive,
  type PassiveResult,
  type PassiveTense,
} from './passive';

/** مختبر المبني للمجهول: تحويل الجملة من المعلوم إلى المجهول خطوة بخطوة في 10 أزمنة وأفعال ناقصة مع تلوين الأجزاء. */

const PassiveDiagramSvg: React.FC<{ res: PassiveResult; includeAgent: boolean }> = ({ res, includeAgent }) => {
  const W = 680;
  const H = 205;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`مخطط تحويل الجملة من المبني للمعلوم (${res.active}) إلى المبني للمجهول (${includeAgent ? res.passive : res.passiveWithoutAgent})`}
    >
      <defs>
        <marker id="arrow-obj" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'hsl(var(--success))' }} />
        </marker>
        <marker id="arrow-verb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'hsl(var(--primary))' }} />
        </marker>
        <marker id="arrow-subj" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'hsl(var(--chart-5))' }} />
        </marker>
      </defs>

      {/* Row labels */}
      <text x={340} y={18} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
        المبني للمعلوم (Active)
      </text>
      <text x={340} y={197} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
        المبني للمجهول (Passive)
      </text>

      {/* Active row boxes (LTR order: Subject | Verb | Object) */}
      <g>
        <rect x={28} y={26} width={180} height={38} rx={12} style={{ fill: 'hsl(var(--chart-5) / 0.14)', stroke: 'hsl(var(--chart-5))' }} strokeWidth={1.6} />
        <text x={118} y={49} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
          {res.activeParts.subject}
        </text>

        <rect x={238} y={26} width={196} height={38} rx={12} style={{ fill: 'hsl(var(--primary) / 0.14)', stroke: 'hsl(var(--primary))' }} strokeWidth={1.6} />
        <text x={336} y={49} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
          {res.activeParts.verbPhrase}
        </text>

        <rect x={464} y={26} width={188} height={38} rx={12} style={{ fill: 'hsl(var(--success) / 0.14)', stroke: 'hsl(var(--success))' }} strokeWidth={1.6} />
        <text x={558} y={49} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
          {res.activeParts.object}
        </text>
      </g>

      {/* Crossing transformation arrows */}
      {/* Object -> New Subject */}
      <path
        d="M 558 66 C 558 106, 118 96, 118 134"
        fill="none"
        strokeWidth={2.5}
        style={{ stroke: 'hsl(var(--success))' }}
        markerEnd="url(#arrow-obj)"
      />
      {/* Verb -> be + V3 */}
      <path
        d="M 336 66 L 336 134"
        fill="none"
        strokeWidth={2.5}
        style={{ stroke: 'hsl(var(--primary))' }}
        markerEnd="url(#arrow-verb)"
      />
      {/* Subject -> by + Agent */}
      <path
        d="M 118 66 C 118 106, 558 96, 558 134"
        fill="none"
        strokeWidth={2.2}
        strokeDasharray={includeAgent ? undefined : '5 5'}
        opacity={includeAgent ? 0.9 : 0.45}
        style={{ stroke: 'hsl(var(--chart-5))' }}
        markerEnd="url(#arrow-subj)"
      />

      {/* Passive row boxes (LTR order: New Subject | be + V3 | by Agent) */}
      <g>
        <rect x={28} y={140} width={180} height={38} rx={12} style={{ fill: 'hsl(var(--success) / 0.18)', stroke: 'hsl(var(--success))' }} strokeWidth={2} />
        <text x={118} y={163} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
          {res.passiveParts.newSubject}
        </text>

        <rect x={224} y={140} width={224} height={38} rx={12} style={{ fill: 'hsl(var(--primary) / 0.18)', stroke: 'hsl(var(--primary))' }} strokeWidth={2} />
        <text x={336} y={163} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
          {`${res.passiveParts.beAux} ${res.passiveParts.pastParticiple}`}
        </text>

        <rect
          x={464}
          y={140}
          width={188}
          height={38}
          rx={12}
          strokeDasharray={includeAgent ? undefined : '5 5'}
          opacity={includeAgent ? 1 : 0.45}
          style={{ fill: 'hsl(var(--chart-5) / 0.14)', stroke: 'hsl(var(--chart-5))' }}
          strokeWidth={1.6}
        />
        <text x={558} y={163} textAnchor="middle" opacity={includeAgent ? 1 : 0.55} className="fill-foreground font-mono text-[13px] font-bold">
          {includeAgent ? res.passiveParts.agent : '(اختياري)'}
        </text>
      </g>
    </svg>
  );
};

const PassiveLab: React.FC = () => {
  const [verbIdx, setVerbIdx] = useState(0);
  const [subjIdx, setSubjIdx] = useState(0);
  const [objIdx, setObjIdx] = useState(0);
  const [tense, setTense] = useState<PassiveTense>('present-simple');
  const [includeAgent, setIncludeAgent] = useState<'yes' | 'no'>('yes');
  const [activeStep, setActiveStep] = useState<number>(4);

  const verbSelectId = useId();
  const audioAvailable = useMemo(() => canSpeak(), []);

  const scenario = PASSIVE_SCENARIOS[verbIdx] ?? PASSIVE_SCENARIOS[0];
  const safeSubj = scenario.subjects[subjIdx] ?? scenario.subjects[0];
  const safeObj = scenario.objects[objIdx] ?? scenario.objects[0];
  const tenseMeta = useMemo(() => PASSIVE_TENSES.find((t) => t.id === tense) ?? PASSIVE_TENSES[0], [tense]);

  const result = useMemo(
    () =>
      toPassive({
        subject: safeSubj.en,
        verb: scenario.verb,
        object: safeObj.en,
        tense,
      }),
    [safeSubj.en, scenario.verb, safeObj.en, tense],
  );

  const handleVerbChange = (idx: number) => {
    setVerbIdx(idx);
    setSubjIdx(0);
    setObjIdx(0);
  };

  const passiveText = includeAgent === 'yes' ? result.passive : result.passiveWithoutAgent;

  const stepToneStyle = (highlight: 'object' | 'be' | 'pp' | 'agent') => {
    switch (highlight) {
      case 'object':
        return { borderColor: 'hsl(var(--success) / 0.55)', backgroundColor: 'hsl(var(--success) / 0.1)' };
      case 'be':
        return { borderColor: 'hsl(var(--primary) / 0.55)', backgroundColor: 'hsl(var(--primary) / 0.1)' };
      case 'pp':
        return { borderColor: 'hsl(var(--chart-4) / 0.55)', backgroundColor: 'hsl(var(--chart-4) / 0.1)' };
      case 'agent':
        return { borderColor: 'hsl(var(--chart-5) / 0.55)', backgroundColor: 'hsl(var(--chart-5) / 0.1)' };
    }
  };

  const badgeToneStyle = (highlight: 'object' | 'be' | 'pp' | 'agent') => {
    switch (highlight) {
      case 'object':
        return { backgroundColor: 'hsl(var(--success))', color: 'hsl(var(--primary-foreground))' };
      case 'be':
        return { backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' };
      case 'pp':
        return { backgroundColor: 'hsl(var(--chart-4))', color: 'hsl(var(--primary-foreground))' };
      case 'agent':
        return { backgroundColor: 'hsl(var(--chart-5))', color: 'hsl(var(--primary-foreground))' };
    }
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="مكوّنات الجملة">
            <div className="space-y-3.5">
              <div>
                <label htmlFor={verbSelectId} className="mb-1.5 block text-xs font-bold text-muted-foreground">
                  اختر الفعل (Verb)
                </label>
                <select
                  id={verbSelectId}
                  value={verbIdx}
                  onChange={(e) => handleVerbChange(Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {PASSIVE_SCENARIOS.map((sc, i) => (
                    <option key={sc.verb} value={i}>
                      {sc.verb} — {sc.verbAr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">الفاعل (Subject)</div>
                <LabChoice
                  label="اختر الفاعل"
                  value={String(subjIdx)}
                  onChange={(v) => setSubjIdx(Number(v))}
                  options={scenario.subjects.map((s, i) => ({ id: String(i), label: `${s.en} (${s.ar})` }))}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">المفعول به (Object) — جرّب المفرد والجمع!</div>
                <LabChoice
                  label="اختر المفعول به"
                  value={String(objIdx)}
                  onChange={(v) => setObjIdx(Number(v))}
                  options={scenario.objects.map((o, i) => ({ id: String(i), label: `${o.en} (${o.ar})` }))}
                />
              </div>
            </div>
          </LabPanel>

          <LabPanel title="الزمن أو الفعل الناقص">
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
                {PASSIVE_TENSES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={tense === t.id}
                    onClick={() => setTense(t.id)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      tense === t.id
                        ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-background text-foreground hover:border-primary/50',
                    )}
                  >
                    <span>{t.ar}</span>
                    <span
                      dir="ltr"
                      lang="en"
                      className={cn(
                        'font-mono text-[11px]',
                        tense === t.id ? 'text-primary-foreground/85' : 'text-muted-foreground',
                      )}
                    >
                      {t.en}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-border pt-3">
                <div className="text-xs font-bold text-muted-foreground">ذكر الفاعل بـ (by + agent)</div>
                <LabChoice
                  label="إظهار أو حذف عبارة by مع الفاعل"
                  value={includeAgent}
                  onChange={setIncludeAgent}
                  options={[
                    { id: 'yes', label: 'إظهار by + الفاعل' },
                    { id: 'no', label: 'حذف الفاعل (مجهول)' },
                  ]}
                />
              </div>
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {/* Active vs Passive highlighted cards */}
          <div className="space-y-3">
            {/* Active Card */}
            <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-muted-foreground">جملة المبني للمعلوم (Active Voice)</span>
                {audioAvailable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => speak(result.active, 0.95)}
                    className="h-7 gap-1 px-2.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    استمع
                  </Button>
                ) : (
                  <span className="text-[11px] text-muted-foreground">النطق الصوتي غير متاح</span>
                )}
              </div>
              <div dir="ltr" lang="en" className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-lg font-black sm:text-xl">
                <span
                  className="rounded-xl border px-2.5 py-1"
                  style={{ borderColor: 'hsl(var(--chart-5) / 0.5)', backgroundColor: 'hsl(var(--chart-5) / 0.14)', color: 'hsl(var(--chart-5))' }}
                >
                  {result.activeParts.subject}
                </span>
                <span className="rounded-xl border border-primary/40 bg-primary/15 px-2.5 py-1 text-primary">
                  {result.activeParts.verbPhrase}
                </span>
                <span className="rounded-xl border border-success/40 bg-success/15 px-2.5 py-1 text-success">
                  {result.activeParts.object}
                </span>
                <span className="-ms-1.5 text-foreground">.</span>
              </div>
            </div>

            <div className="flex justify-center" aria-hidden>
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-primary shadow-sm">
                <ArrowDown className="h-4 w-4" />
              </div>
            </div>

            {/* Passive Card */}
            <div className="rounded-3xl border-2 border-primary/40 bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-primary">جملة المبني للمجهول (Passive Voice)</span>
                {audioAvailable && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => speak(passiveText, 0.95)}
                    className="h-7 gap-1 px-2.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    استمع
                  </Button>
                )}
              </div>
              <div dir="ltr" lang="en" className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-lg font-black sm:text-xl">
                <span className="rounded-xl border border-success/40 bg-success/15 px-2.5 py-1 text-success">
                  {result.passiveParts.newSubject}
                </span>
                <span className="rounded-xl border border-primary/40 bg-primary/15 px-2.5 py-1 text-primary">
                  {result.passiveParts.beAux}
                </span>
                <span
                  className="rounded-xl border px-2.5 py-1"
                  style={{ borderColor: 'hsl(var(--chart-4) / 0.5)', backgroundColor: 'hsl(var(--chart-4) / 0.14)', color: 'hsl(var(--chart-4))' }}
                >
                  {result.passiveParts.pastParticiple}
                </span>
                {includeAgent === 'yes' && (
                  <span
                    className="rounded-xl border px-2.5 py-1"
                    style={{ borderColor: 'hsl(var(--chart-5) / 0.5)', backgroundColor: 'hsl(var(--chart-5) / 0.14)', color: 'hsl(var(--chart-5))' }}
                  >
                    {result.passiveParts.agent}
                  </span>
                )}
                <span className="-ms-1.5 text-foreground">.</span>
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden />
                  المفعول به ← الفاعل الجديد
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
                  فعل الكينونة (be)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-4))' }} aria-hidden />
                  التصريف الثالث (V3)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-5))' }} aria-hidden />
                  الفاعل الأصلي (by ...)
                </span>
              </div>
            </div>
          </div>

          {/* Visual SVG crossing diagram */}
          <div className="rounded-2xl border border-border bg-card p-3">
            <PassiveDiagramSvg res={result} includeAgent={includeAgent === 'yes'} />
          </div>

          {/* Numbered Transformation Steps */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-black text-foreground">خطوات التحويل المرقّمة (اضغط على أي خطوة للتركيز عليها)</h4>
              <span className="text-[11px] text-muted-foreground">الخطوة {activeStep} من 4</span>
            </div>
            <ol className="space-y-2">
              {result.steps.map((st) => {
                const selected = activeStep === st.step;
                const dimmed = st.step > activeStep;
                return (
                  <li key={st.step}>
                    <button
                      type="button"
                      onClick={() => setActiveStep(st.step)}
                      aria-pressed={selected}
                      style={selected ? stepToneStyle(st.highlight) : undefined}
                      className={cn(
                        'w-full rounded-2xl border p-3.5 text-right transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        !selected && 'border-border bg-card hover:border-primary/40',
                        dimmed && 'opacity-70',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          style={badgeToneStyle(st.highlight)}
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black"
                        >
                          {st.step}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-black text-foreground">{st.titleAr}</div>
                          <p className="text-xs leading-relaxed text-muted-foreground">{st.detailAr}</p>
                          <div
                            dir="ltr"
                            lang="en"
                            className="inline-block rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-xs font-bold text-foreground"
                          >
                            {st.preview}
                          </div>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الفاعل الجديد', value: result.passiveParts.newSubject, tone: 'success' },
              { label: 'فعل الكينونة (be)', value: result.passiveParts.beAux, tone: 'primary' },
              { label: 'التصريف الثالث (V3)', value: result.passiveParts.pastParticiple, tone: 'gold' },
              { label: 'الفاعل الأصلي', value: includeAgent === 'yes' ? result.passiveParts.agent : 'محذوف', tone: 'warning' },
            ]}
          />
          <LabLaw
            title={`قاعدة المبني للمجهول في ${tenseMeta.ar} (${tenseMeta.en})`}
            formulas={[`Active: ${result.formulaActive}`, `Passive: ${result.formulaPassive}`]}
            note="قاعدة ذهبية: في كل الأزمنة والأفعال الناقصة يتكوّن المبني للمجهول دائماً من (be في زمن الجملة + التصريف الثالث V3)، ويتبع فعل be الفاعل الجديد من حيث الإفراد والجمع."
          />
        </>
      }
    />
  );
};

export default PassiveLab;
