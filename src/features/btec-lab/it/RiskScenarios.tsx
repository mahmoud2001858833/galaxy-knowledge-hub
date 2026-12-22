import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, HelpCircle, Shield, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  annualLoss,
  CIA_INCIDENTS,
  CIA_LABELS,
  CiaPillar,
  CONTROL_TYPES,
  RESPONSE_LABELS,
  RISK_SCENARIOS,
} from './risk-model';

const RiskScenarios: React.FC = () => {
  const practice = useToolPractice();
  const [sub, setSub] = useState<'scenarios' | 'cia' | 'controls'>('scenarios');

  // Scenarios state
  const [scId, setScId] = useState<string>(RISK_SCENARIOS[0].id);
  const [pickedRisks, setPickedRisks] = useState<Record<string, string[]>>({});
  const [studentNotes, setStudentNotes] = useState<Record<string, string>>({});
  const [committed, setCommitted] = useState<Record<string, boolean>>({});

  // CIA Trainer state
  const [ciaIdx, setCiaIdx] = useState(0);
  const [ciaResults, setCiaResults] = useState<Record<string, { choice: CiaPillar; correct: boolean }>>({});
  const [ciaHints, setCiaHints] = useState<Record<string, boolean>>({});

  // Quantitative ALE calculator state
  const [assetValue, setAssetValue] = useState(5000);
  const [exposurePct, setExposurePct] = useState(40);
  const [yearlyRate, setYearlyRate] = useState(0.5);

  const scenario = RISK_SCENARIOS.find((s) => s.id === scId) ?? RISK_SCENARIOS[0];
  const scPicked = pickedRisks[scenario.id] ?? [];
  const scCommitted = Boolean(committed[scenario.id]);

  const toggleCandidate = (cid: string) => {
    if (scCommitted) return;
    setPickedRisks((prev) => {
      const list = prev[scenario.id] ?? [];
      return {
        ...prev,
        [scenario.id]: list.includes(cid) ? list.filter((x) => x !== cid) : [...list, cid],
      };
    });
  };

  const commitScenario = () => {
    if (scCommitted) return;
    const expectedIds = scenario.candidateRisks.filter((c) => c.keyRisk).map((c) => c.id);
    const exact =
      expectedIds.length === scPicked.length && expectedIds.every((id) => scPicked.includes(id));
    setCommitted((prev) => ({ ...prev, [scenario.id]: true }));
    practice.attempt(`risk-scenario-${scenario.id}`, exact);
  };

  const ciaItem = CIA_INCIDENTS[ciaIdx];
  const ciaRes = ciaResults[ciaItem.id];
  const ciaDone = Object.keys(ciaResults).length;
  const ciaCorrect = Object.values(ciaResults).filter((r) => r.correct).length;

  const answerCia = (pillar: CiaPillar) => {
    if (ciaRes) return;
    const correct = pillar === ciaItem.pillar;
    setCiaResults((prev) => ({ ...prev, [ciaItem.id]: { choice: pillar, correct } }));
    practice.attempt(`risk-cia-${ciaItem.id}`, correct);
  };

  const showCiaHint = () => {
    if (!ciaHints[ciaItem.id] && !ciaRes) {
      setCiaHints((prev) => ({ ...prev, [ciaItem.id]: true }));
      practice.skip(`risk-cia-${ciaItem.id}`);
    }
  };

  const ale = useMemo(
    () => annualLoss({ assetValue, exposure: exposurePct / 100, yearlyRate }),
    [assetValue, exposurePct, yearlyRate],
  );

  return (
    <div className="space-y-5">
      <LabChoice
        label="اختر قسم التدريب والتحليل"
        value={sub}
        onChange={setSub}
        options={[
          { id: 'scenarios', label: 'تحليل 3 سيناريوهات' },
          { id: 'cia', label: `مدرّب مثلث CIA (${ciaDone}/${CIA_INCIDENTS.length})` },
          { id: 'controls', label: 'الضوابط وحاسبة الخسارة ALE' },
        ]}
      />

      {sub === 'scenarios' && (
        <div className="space-y-4">
          <LabChoice
            label="اختر السيناريو للتحليل"
            value={scId}
            onChange={setScId}
            options={RISK_SCENARIOS.map((s) => ({
              id: s.id,
              label: committed[s.id] ? `${s.title} ✓` : s.title,
            }))}
          />

          <LabPanel title={`السيناريو: ${scenario.title}`}>
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-foreground">{scenario.context}</p>

              <div className="rounded-2xl border border-border bg-background p-3.5">
                <div className="mb-1.5 text-xs font-black text-primary">الأصول الرئيسة (Assets)</div>
                <div className="flex flex-wrap gap-1.5">
                  {scenario.assets.map((asset) => (
                    <span key={asset} className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground">
                      {asset}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-black text-foreground">
                  1. اختر المخاطر الجوهرية التي يجب إدراجها أولا في السجل:
                </div>
                {scenario.candidateRisks.map((c) => {
                  const checked = scPicked.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                        scCommitted
                          ? c.keyRisk
                            ? 'border-success/50 bg-success/10'
                            : checked
                              ? 'border-destructive/50 bg-destructive/10'
                              : 'border-border bg-background opacity-75'
                          : checked
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background hover:border-primary/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={scCommitted}
                        onChange={() => toggleCandidate(c.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                      />
                      <span className="flex-1 font-bold text-foreground">{c.text}</span>
                      {scCommitted && (
                        <span className={`font-black ${c.keyRisk ? 'text-success' : 'text-muted-foreground'}`}>
                          {c.keyRisk ? 'خطر رئيسي' : 'ثانوي'}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor={`sc-note-${scenario.id}`} className="text-xs font-black text-foreground">
                  2. اكتب أهم ضابطين تقترحهما لهذا السيناريو قبل رؤية التحليل النموذجي:
                </label>
                <textarea
                  id={`sc-note-${scenario.id}`}
                  rows={3}
                  disabled={scCommitted}
                  value={studentNotes[scenario.id] ?? ''}
                  onChange={(e) => setStudentNotes((prev) => ({ ...prev, [scenario.id]: e.target.value }))}
                  placeholder="مثال: تفعيل التحقق بخطوتين + نسخ احتياطي يومي معزول..."
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              {!scCommitted ? (
                <Button
                  type="button"
                  disabled={scPicked.length === 0 || (studentNotes[scenario.id] ?? '').trim().length < 8}
                  onClick={commitScenario}
                >
                  اعتماد تحليلي ومقارنته بالنموذج
                </Button>
              ) : (
                <div aria-live="polite" className="grid gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <div className="text-xs font-black text-primary">تحليلك المعتمد</div>
                    <p className="text-xs text-foreground">
                      اخترت {scPicked.filter((id) => scenario.candidateRisks.find((c) => c.id === id)?.keyRisk).length} من{' '}
                      {scenario.candidateRisks.filter((c) => c.keyRisk).length} مخاطر رئيسية.
                    </p>
                    <div className="rounded-xl border border-border bg-card p-3 text-xs text-foreground">
                      <strong>ضوابطك المقترحة:</strong> {studentNotes[scenario.id]}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-black text-success">التحليل النموذجي للمقارنة</div>
                    <ul className="list-disc space-y-1 ps-4 text-xs text-foreground">
                      {scenario.modelAnalysis.topRisks.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <div className="text-xs font-bold text-foreground pt-1">الضوابط الموصى بها:</div>
                    <ul className="list-disc space-y-1 ps-4 text-xs text-muted-foreground">
                      {scenario.modelAnalysis.recommendedControls.map((rc) => (
                        <li key={rc}>{rc}</li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted-foreground">{scenario.modelAnalysis.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          </LabPanel>
        </div>
      )}

      {sub === 'cia' && (
        <div className="space-y-4">
          <LabReadouts
            items={[
              { label: 'حوادث محلولة', value: `${ciaDone} / ${CIA_INCIDENTS.length}`, tone: 'primary' },
              { label: 'إجابات صحيحة', value: String(ciaCorrect), tone: 'success' },
              { label: 'الدقة', value: ciaDone ? `${Math.round((ciaCorrect / ciaDone) * 100)}%` : '—', tone: 'gold' },
              { label: 'الحادث الحالي', value: `${ciaIdx + 1} / ${CIA_INCIDENTS.length}`, tone: 'warning' },
            ]}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            {(['confidentiality', 'integrity', 'availability'] as const).map((p) => (
              <div key={p} className="rounded-2xl border border-border bg-card p-3.5 text-xs">
                <div className="font-black text-foreground">
                  {CIA_LABELS[p].ar} <span className="font-mono text-primary" dir="ltr">({CIA_LABELS[p].en})</span>
                </div>
                <p className="mt-1 text-muted-foreground">{CIA_LABELS[p].short}</p>
              </div>
            ))}
          </div>

          <LabPanel title="مدرّب مثلث أمن المعلومات (CIA Triad)">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {CIA_INCIDENTS.map((item, idx) => {
                  const res = ciaResults[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCiaIdx(idx)}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        idx === ciaIdx
                          ? 'border-transparent bg-primary text-primary-foreground'
                          : res?.correct
                            ? 'border-success/50 bg-success/10 text-success'
                            : res
                              ? 'border-destructive/50 bg-destructive/10 text-destructive'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-border bg-background p-4 space-y-4">
                <div className="flex items-start gap-2 text-sm font-black text-foreground">
                  <Shield className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                  <span>{ciaItem.scenario}</span>
                </div>

                <p className="text-xs text-muted-foreground">أي ركن من أركان مثلث CIA تضرر بالدرجة الأولى في هذا الحادث؟</p>

                <div className="flex flex-wrap gap-2">
                  {(['confidentiality', 'integrity', 'availability'] as const).map((pillar) => (
                    <Button
                      key={pillar}
                      type="button"
                      variant={ciaRes?.choice === pillar ? 'default' : 'outline'}
                      disabled={Boolean(ciaRes)}
                      onClick={() => answerCia(pillar)}
                    >
                      {CIA_LABELS[pillar].ar} ({CIA_LABELS[pillar].en})
                    </Button>
                  ))}
                  {!ciaRes && (
                    <Button type="button" size="sm" variant="ghost" onClick={showCiaHint} className="gap-1 ms-auto">
                      <HelpCircle className="h-4 w-4" />
                      تلميح
                    </Button>
                  )}
                </div>

                {ciaHints[ciaItem.id] && !ciaRes && (
                  <div className="rounded-xl border border-gold/40 bg-accent/50 p-3 text-xs text-accent-foreground">
                    <strong>تلميح:</strong> اسأل نفسك: هل اطّلع غريب على سر؟ أم تغيرت دقة البيانات؟ أم توقفت الخدمة عن العمل؟
                  </div>
                )}

                {ciaRes && (
                  <div
                    aria-live="polite"
                    className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                      ciaRes.correct
                        ? 'border-success/40 bg-success/10 text-success'
                        : 'border-destructive/40 bg-destructive/10 text-destructive'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-black">
                      {ciaRes.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {ciaRes.correct
                        ? `صحيح! الركن المتضرر هو ${CIA_LABELS[ciaItem.pillar].ar}.`
                        : `الإجابة الأدق هي ${CIA_LABELS[ciaItem.pillar].ar} (${CIA_LABELS[ciaItem.pillar].en}).`}
                    </div>
                    <p className="text-foreground">{ciaItem.explanation}</p>
                  </div>
                )}

                <div className="flex justify-between pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={ciaIdx === 0}
                    onClick={() => setCiaIdx((i) => Math.max(0, i - 1))}
                  >
                    السابق
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={ciaIdx === CIA_INCIDENTS.length - 1}
                    onClick={() => setCiaIdx((i) => Math.min(CIA_INCIDENTS.length - 1, i + 1))}
                  >
                    التالي
                  </Button>
                </div>
              </div>
            </div>
          </LabPanel>
        </div>
      )}

      {sub === 'controls' && (
        <div className="space-y-5">
          <LabPanel title="أنواع الضوابط الأمنية (Control Types)">
            <div className="grid gap-3 md:grid-cols-3">
              {(['preventive', 'detective', 'corrective'] as const).map((ct) => (
                <div key={ct} className="rounded-2xl border border-border bg-background p-4 space-y-1.5 text-xs">
                  <div className="font-black text-primary">
                    ضوابط {CONTROL_TYPES[ct].ar}{' '}
                    <span className="font-mono text-muted-foreground" dir="ltr">({CONTROL_TYPES[ct].en})</span>
                  </div>
                  <p className="text-foreground">{CONTROL_TYPES[ct].desc}</p>
                  <p className="text-muted-foreground"><strong>أمثلة:</strong> {CONTROL_TYPES[ct].example}</p>
                </div>
              ))}
            </div>
          </LabPanel>

          <LabPanel title="استراتيجيات الاستجابة للمخاطر (Risk Responses)">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(['avoid', 'reduce', 'transfer', 'accept'] as const).map((res) => (
                <div key={res} className="rounded-2xl border border-border bg-background p-3.5 text-xs space-y-1">
                  <div className="font-black text-foreground">
                    {RESPONSE_LABELS[res].ar} <span className="font-mono text-primary" dir="ltr">({RESPONSE_LABELS[res].en})</span>
                  </div>
                  <p className="text-muted-foreground">{RESPONSE_LABELS[res].desc}</p>
                </div>
              ))}
            </div>
          </LabPanel>

          <LabPanel title="حاسبة الخسارة السنوية المتوقعة (Quantitative Risk: SLE & ALE)">
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                يُستخدم التحليل الكمي لمقارنة كلفة الضابط الأمني مع الخسارة السنوية المتوقعة (Annualised Loss Expectancy). إذا كانت كلفة الضابط أقل من <code dir="ltr">ALE</code> كان الاستثمار مبررا اقتصاديا.
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <LabSlider
                  label="قيمة الأصل (AV)"
                  value={assetValue}
                  min={100}
                  max={50000}
                  step={100}
                  unit="دينار"
                  onChange={setAssetValue}
                />
                <LabSlider
                  label="نسبة التعرض للضرر (EF)"
                  value={exposurePct}
                  min={5}
                  max={100}
                  step={5}
                  unit="%"
                  onChange={setExposurePct}
                />
                <LabSlider
                  label="معدل الحدوث السنوي (ARO)"
                  value={yearlyRate}
                  min={0.1}
                  max={5}
                  step={0.1}
                  unit="مرة/سنة"
                  onChange={setYearlyRate}
                />
              </div>

              <LabReadouts
                items={[
                  { label: 'قيمة الأصل AV', value: assetValue.toLocaleString('en-US'), unit: 'دينار', tone: 'primary' },
                  { label: 'معامل التعرض EF', value: `${exposurePct}%`, tone: 'gold' },
                  { label: 'خسارة الحادث الواحد SLE', value: ale.single.toLocaleString('en-US'), unit: 'دينار', tone: 'warning' },
                  { label: 'الخسارة السنوية ALE', value: ale.annual.toLocaleString('en-US'), unit: 'دينار/سنة', tone: 'destructive' },
                ]}
              />

              <div className="flex items-center gap-2 rounded-2xl border border-border bg-background p-3 text-xs text-muted-foreground">
                <Calculator className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>
                  الخلاصة: أي ضابط أمني يمنع هذا الخطر وتكلفته السنوية أقل من{' '}
                  <strong className="text-foreground">{ale.annual.toLocaleString('en-US')} دينار</strong> يُعد مجديا ماليا.
                </span>
              </div>
            </div>
          </LabPanel>

          <LabLaw
            title="معادلات تقييم المخاطر الكمي والنوعي"
            formulas={['Risk Score = Likelihood × Impact', 'SLE = AV × EF', 'ALE = SLE × ARO']}
            note="التقييم النوعي (مصفوفة 5×5) يرتّب الأولويات بسرعة، بينما التقييم الكمي (ALE) يبرّر ميزانية الضوابط الأمنية بالأرقام."
          />
        </div>
      )}
    </div>
  );
};

export default RiskScenarios;
