import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { downloadCsv, downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  formatValue,
  layout,
  run,
  toPseudocode,
  toPython,
  type RunResult,
  type Stmt,
} from './flow-engine';
import { DEFAULT_FLOW_PROGRAM } from './flow-challenges';
import { FlowchartBlockList } from './FlowchartBlockEditor';
import { FlowchartCanvas } from './FlowchartCanvas';
import { FlowchartPractice } from './FlowchartPractice';

interface StoredFlowState {
  program: Stmt[];
  inputsText: string;
  solvedIds: string[];
}

function isStmtArray(v: unknown): v is Stmt[] {
  return (
    Array.isArray(v) &&
    v.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as Stmt).id === 'string' &&
        typeof (item as Stmt).kind === 'string',
    )
  );
}

function parseStoredFlow(raw: unknown): StoredFlowState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isStmtArray(obj.program)) return null;
  return {
    program: obj.program,
    inputsText: typeof obj.inputsText === 'string' ? obj.inputsText : '75',
    solvedIds: Array.isArray(obj.solvedIds) ? obj.solvedIds.filter((s): s is string => typeof s === 'string') : [],
  };
}

type ViewTab = 'chart' | 'pseudo' | 'python';

const FlowchartLab: React.FC = () => {
  const { attempt, skip } = useToolPractice();

  const [stored, setStored] = useStored<StoredFlowState>(
    'flowchart',
    () => ({ program: DEFAULT_FLOW_PROGRAM, inputsText: '75', solvedIds: [] }),
    parseStoredFlow,
  );

  // Undo / redo history stacks
  const [past, setPast] = useState<Stmt[][]>([]);
  const [future, setFuture] = useState<Stmt[][]>([]);
  const [selectedStmtId, setSelectedStmtId] = useState<string | null>(null);
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<ViewTab>('chart');
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  // Trace execution state
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(650);
  const timerRef = useRef<number | null>(null);

  const program = stored.program;
  const inputsText = stored.inputsText;

  const commitProgram = (next: Stmt[]) => {
    setPast((p) => [...p.slice(-29), program]);
    setFuture([]);
    setStored((prev) => ({ ...prev, program: next }));
    setRunResult(null);
    setStepIndex(-1);
    setIsPlaying(false);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prevProg = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [program, ...f.slice(0, 29)]);
    setStored((s) => ({ ...s, program: prevProg }));
    setRunResult(null);
    setStepIndex(-1);
    setIsPlaying(false);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nextProg = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-29), program]);
    setStored((s) => ({ ...s, program: nextProg }));
    setRunResult(null);
    setStepIndex(-1);
    setIsPlaying(false);
  };

  const parsedInputs = useMemo(
    () =>
      inputsText
        .split(/[\n,،]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    [inputsText],
  );

  const chart = useMemo(() => layout(program), [program]);
  const pseudocode = useMemo(() => toPseudocode(program), [program]);
  const pythonCode = useMemo(() => toPython(program), [program]);

  // Execute full trace
  const executeNow = (autoPlay: boolean, jumpToEnd: boolean) => {
    const res = run(program, parsedInputs);
    setRunResult(res);
    if (res.trace.length === 0) {
      setStepIndex(-1);
      setIsPlaying(false);
      return;
    }
    if (jumpToEnd) {
      setStepIndex(res.trace.length - 1);
      setIsPlaying(false);
    } else {
      setStepIndex(0);
      setIsPlaying(autoPlay);
    }
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    if (!runResult) {
      const res = run(program, parsedInputs);
      setRunResult(res);
      setStepIndex(res.trace.length > 0 ? 0 : -1);
      return;
    }
    setStepIndex((i) => Math.min(runResult.trace.length - 1, i + 1));
  };

  const handleStepBack = () => {
    setIsPlaying(false);
    if (!runResult) return;
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const handleStopTrace = () => {
    setIsPlaying(false);
    setRunResult(null);
    setStepIndex(-1);
  };

  // Auto-stepping timer
  useEffect(() => {
    if (!isPlaying || !runResult) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? Math.max(speedMs, 900) : speedMs;

    timerRef.current = window.setTimeout(() => {
      setStepIndex((idx) => {
        if (idx + 1 >= runResult.trace.length) {
          setIsPlaying(false);
          return idx;
        }
        return idx + 1;
      });
    }, delay);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [isPlaying, stepIndex, runResult, speedMs]);

  const currentStep = runResult && stepIndex >= 0 ? runResult.trace[stepIndex] : null;
  const visibleTrace = useMemo(
    () => (runResult && stepIndex >= 0 ? runResult.trace.slice(0, stepIndex + 1) : []),
    [runResult, stepIndex],
  );

  const allVarNames = useMemo(() => {
    const names = new Set<string>();
    for (const entry of visibleTrace) {
      Object.keys(entry.vars).forEach((k) => names.add(k));
    }
    return Array.from(names);
  }, [visibleTrace]);

  const exportTraceCsv = () => {
    if (!runResult || runResult.trace.length === 0) return;
    const varsSet = new Set<string>();
    runResult.trace.forEach((t) => Object.keys(t.vars).forEach((k) => varsSet.add(k)));
    const cols = Array.from(varsSet);
    const header = ['الخطوة', 'الوصف', ...cols];
    const rows = runResult.trace.map((t, idx) => [
      idx + 1,
      t.note,
      ...cols.map((c) => (Object.prototype.hasOwnProperty.call(t.vars, c) ? formatValue(t.vars[c]) : '')),
    ]);
    downloadCsv([header, ...rows], 'trace-table.csv');
  };

  const handleCopyCode = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTab(tag);
      window.setTimeout(() => setCopiedTab(null), 1800);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const handleResetWorkspace = () => {
    setPast([]);
    setFuture([]);
    setRunResult(null);
    setStepIndex(-1);
    setIsPlaying(false);
    setActiveChallengeId(null);
    setConfirmReset(false);
    setStored({ program: DEFAULT_FLOW_PROGRAM, inputsText: '75', solvedIds: stored.solvedIds });
  };

  return (
    <div className="space-y-5">
      <LabLayout
        controls={
          <>
            {/* Run & Inputs panel */}
            <LabPanel title="التشغيل والتتبع (Run & Trace)">
              <div className="space-y-3">
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-muted-foreground">
                    المدخلات (كل مدخل في سطر أو مفصول بفاصلة)
                  </span>
                  <textarea
                    rows={2}
                    value={inputsText}
                    onChange={(e) => setStored((s) => ({ ...s, inputsText: e.target.value }))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="مثال: 75"
                    dir="ltr"
                  />
                </label>

                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" onClick={() => executeNow(false, true)} className="gap-1.5">
                    <Play className="h-3.5 w-3.5" />
                    شغّل
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (isPlaying) {
                        setIsPlaying(false);
                      } else if (runResult && stepIndex < runResult.trace.length - 1) {
                        setIsPlaying(true);
                      } else {
                        executeNow(true, false);
                      }
                    }}
                    className="gap-1.5"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isPlaying ? 'إيقاف مؤقت' : 'تتبع آلي'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleStepBack}
                    disabled={!runResult || stepIndex <= 0}
                    aria-label="خطوة للخلف"
                    className="gap-1"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    رجوع
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleStepForward}
                    disabled={Boolean(runResult && stepIndex >= runResult.trace.length - 1)}
                    aria-label="خطوة للأمام"
                    className="gap-1"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                    خطوة
                  </Button>
                  {runResult && (
                    <Button type="button" size="sm" variant="ghost" onClick={handleStopTrace} aria-label="إيقاف التتبع">
                      <Square className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                <LabSlider
                  label="سرعة التتبع"
                  value={speedMs}
                  min={150}
                  max={1500}
                  step={50}
                  unit="مللي ثانية"
                  onChange={setSpeedMs}
                />

                {/* Live feedback & outputs */}
                <div aria-live="polite" className="space-y-2">
                  {runResult?.error && (
                    <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-bold text-destructive">
                      خطأ أثناء التشغيل: {runResult.error.message}
                    </div>
                  )}
                  {runResult?.stopped && (
                    <div className="rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-xs font-bold text-warning">
                      توقف التنفيذ عند الحد الأقصى للخطوات (5000 خطوة) لمنع حلقة لا نهائية.
                    </div>
                  )}
                  {currentStep && (
                    <div className="rounded-xl border border-gold/40 bg-accent/50 p-2.5 text-xs text-accent-foreground">
                      <span className="font-black">الخطوة {stepIndex + 1}:</span> {currentStep.note}
                    </div>
                  )}
                  {runResult && (
                    <div className="rounded-xl border border-border bg-background p-2.5">
                      <div className="text-[11px] font-black text-muted-foreground">المخرجات (Outputs)</div>
                      {runResult.outputs.length === 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">لا توجد مخرجات حتى الآن.</p>
                      ) : (
                        <ul className="mt-1 space-y-0.5 font-mono text-xs font-bold text-foreground">
                          {runResult.outputs.map((o, i) => (
                            <li key={i} className="rounded bg-card px-2 py-0.5">
                              {o}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </LabPanel>

            {/* Block Editor Panel */}
            <LabPanel title="محرر الأوامر (Block Editor)">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleUndo}
                      disabled={past.length === 0}
                      aria-label="تراجع"
                      className="h-8 gap-1 px-2 text-xs"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      تراجع
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleRedo}
                      disabled={future.length === 0}
                      aria-label="إعادة"
                      className="h-8 gap-1 px-2 text-xs"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                      إعادة
                    </Button>
                  </div>

                  {!confirmReset ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmReset(true)}
                      className="h-8 gap-1 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      ابدأ من جديد
                    </Button>
                  ) : (
                    <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                      <span className="font-bold text-destructive">استعادة المثال الافتراضي؟</span>
                      <Button type="button" size="sm" variant="destructive" className="h-6 px-2 text-[11px]" onClick={handleResetWorkspace}>
                        نعم
                      </Button>
                      <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={() => setConfirmReset(false)}>
                        إلغاء
                      </Button>
                    </div>
                  )}
                </div>

                <FlowchartBlockList
                  stmts={program}
                  onChange={commitProgram}
                  activeStmtId={currentStep?.stmtId ?? null}
                  errorStmtId={runResult?.error?.stmtId ?? null}
                  selectedStmtId={selectedStmtId}
                  onSelect={setSelectedStmtId}
                />
              </div>
            </LabPanel>
          </>
        }
        stage={
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
              <LabChoice
                label="طريقة العرض"
                value={viewTab}
                onChange={(v) => setViewTab(v as ViewTab)}
                options={[
                  { id: 'chart', label: 'المخطط الانسيابي (Flowchart)' },
                  { id: 'pseudo', label: 'شبه الشيفرة (Pseudocode)' },
                  { id: 'python', label: 'بايثون (Python)' },
                ]}
              />
            </div>

            {viewTab === 'chart' && (
              <FlowchartCanvas
                chart={chart}
                activeStmtId={currentStep?.stmtId ?? null}
                errorStmtId={runResult?.error?.stmtId ?? null}
                selectedStmtId={selectedStmtId}
                onSelectStmt={setSelectedStmtId}
              />
            )}

            {viewTab === 'pseudo' && (
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-muted-foreground">شبه الشيفرة المولّدة تلقائيا من الكتل</span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => handleCopyCode(pseudocode, 'pseudo')}
                    >
                      {copiedTab === 'pseudo' ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      نسخ
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => downloadText(pseudocode, 'pseudocode.txt')}
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل
                    </Button>
                  </div>
                </div>
                <pre className="overflow-x-auto rounded-2xl border border-border bg-card p-4 font-mono text-sm leading-relaxed text-foreground">
                  {pseudocode}
                </pre>
              </div>
            )}

            {viewTab === 'python' && (
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-muted-foreground">
                    شيفرة Python 3 صالحة للتشغيل المباشر
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => handleCopyCode(pythonCode, 'python')}
                    >
                      {copiedTab === 'python' ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      نسخ
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => downloadText(pythonCode, 'algorithm.py')}
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل .py
                    </Button>
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="overflow-x-auto rounded-2xl border border-border bg-card p-4 text-left font-mono text-sm leading-relaxed text-foreground"
                >
                  {pythonCode}
                </pre>
              </div>
            )}
          </div>
        }
        footer={
          <>
            <LabReadouts
              items={[
                { label: 'رموز المخطط', value: String(chart.nodes.length) },
                { label: 'خطوات التنفيذ', value: runResult ? String(runResult.trace.length) : '—', tone: 'gold' },
                { label: 'الخطوة الحالية', value: stepIndex >= 0 ? `${stepIndex + 1}` : '—', tone: 'success' },
                { label: 'المخرجات', value: runResult ? String(runResult.outputs.length) : '0', tone: 'warning' },
              ]}
            />

            {/* Trace Table */}
            <LabPanel title="جدول التتبع والمتغيرات (Trace Table)">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    يُسجّل الجدول قيمة كل متغير بعد كل خطوة، ويمكن تنزيله ملف CSV لإرفاقه دليلا في مهام BTEC.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!runResult || runResult.trace.length === 0}
                    onClick={exportTraceCsv}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    تصدير CSV
                  </Button>
                </div>

                {visibleTrace.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-background p-3 text-xs text-muted-foreground">
                    اضغط «شغّل» أو «خطوة» لملء جدول التتبع ومراقبة تغيّر المتغيرات.
                  </p>
                ) : (
                  <div className="max-h-60 overflow-auto rounded-xl border border-border">
                    <table className="w-full min-w-[360px] text-right text-xs">
                      <thead className="sticky top-0 bg-muted/90 text-muted-foreground">
                        <tr>
                          <th className="px-2.5 py-2 font-black">#</th>
                          <th className="px-2.5 py-2 font-black">الخطوة</th>
                          {allVarNames.map((v) => (
                            <th key={v} className="px-2.5 py-2 font-mono font-black text-foreground">
                              {v}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleTrace.map((entry, idx) => (
                          <tr
                            key={idx}
                            onClick={() => {
                              setIsPlaying(false);
                              setStepIndex(idx);
                            }}
                            className={
                              idx === stepIndex
                                ? 'cursor-pointer border-t border-border bg-accent/60 font-bold'
                                : 'cursor-pointer border-t border-border/50 hover:bg-muted/40'
                            }
                          >
                            <td className="px-2.5 py-1.5 font-mono">{idx + 1}</td>
                            <td className="px-2.5 py-1.5">{entry.note}</td>
                            {allVarNames.map((v) => (
                              <td key={v} className="px-2.5 py-1.5 font-mono">
                                {Object.prototype.hasOwnProperty.call(entry.vars, v)
                                  ? formatValue(entry.vars[v])
                                  : '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </LabPanel>

            <LabLaw
              title="التعبيرات والدوال المدعومة"
              formulas={[
                '+  -  *  /  //  %  **',
                '==  !=  <  <=  >  >=',
                'و (and)  ·  أو (or)  ·  ليس (not)',
                'طول(نص)  ·  صحيح(س)  ·  جذر(س)',
              ]}
              note='استخدم علامتي اقتباس للنصوص مثل "ناجح". أسماء المتغيرات العربية صالحة في المخطط وفي بايثون 3 أيضا.'
            />
          </>
        }
      />

      {/* Challenges & Find-the-Bug */}
      <FlowchartPractice
        program={program}
        solvedIds={stored.solvedIds}
        activeChallengeId={activeChallengeId}
        onLoadProgram={(stmts, chId, sampleInputs) => {
          setPast((p) => [...p.slice(-29), program]);
          setFuture([]);
          setActiveChallengeId(chId);
          setStored((s) => ({ ...s, program: stmts, inputsText: sampleInputs }));
          setRunResult(null);
          setStepIndex(-1);
          setIsPlaying(false);
        }}
        onMarkSolved={(chId) => {
          setStored((s) => (s.solvedIds.includes(chId) ? s : { ...s, solvedIds: [...s.solvedIds, chId] }));
        }}
        onAttempt={attempt}
        onSkip={skip}
      />
    </div>
  );
};

export default FlowchartLab;
