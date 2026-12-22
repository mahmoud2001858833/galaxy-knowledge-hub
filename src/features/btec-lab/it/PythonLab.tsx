import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { downloadText } from '../shared/download';
import { isPythonLoaded, runPython, type PyResult } from '../shared/python';
import { useStored } from '../shared/useStored';
import { PythonCodeEditor } from './python-editor';
import { explainError, type ExplainedError } from './python-errors';
import {
  buildCheck,
  FREE_SAMPLES,
  LESSONS,
  parseCheck,
  type CheckReport,
} from './python-lessons';
import {
  PythonLessonAndTaskCards,
  PythonLessonNav,
  PythonOutputSection,
} from './python-panels';

type LabMode = 'lessons' | 'free';

interface StoredPythonState {
  mode: LabMode;
  lessonIdx: number;
  taskIdx: number;
  codeByTask: Record<string, string>;
  completed: string[];
  freeCode: string;
  freeStdin: string;
}

const DEFAULT_STATE: StoredPythonState = {
  mode: 'lessons',
  lessonIdx: 0,
  taskIdx: 0,
  codeByTask: {},
  completed: [],
  freeCode: FREE_SAMPLES[0].code,
  freeStdin: FREE_SAMPLES[0].stdin,
};

function parseStoredState(raw: unknown): StoredPythonState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode: LabMode = r.mode === 'free' ? 'free' : 'lessons';
  const lessonIdx =
    typeof r.lessonIdx === 'number' && r.lessonIdx >= 0 && r.lessonIdx < LESSONS.length
      ? Math.floor(r.lessonIdx)
      : 0;
  const maxTasks = LESSONS[lessonIdx].tasks.length;
  const taskIdx =
    typeof r.taskIdx === 'number' && r.taskIdx >= 0 && r.taskIdx < maxTasks
      ? Math.floor(r.taskIdx)
      : 0;
  const codeByTask: Record<string, string> = {};
  if (r.codeByTask && typeof r.codeByTask === 'object') {
    for (const [k, v] of Object.entries(r.codeByTask as Record<string, unknown>)) {
      if (typeof v === 'string' && v.length <= 20_000) codeByTask[k] = v;
    }
  }
  const completed = Array.isArray(r.completed)
    ? r.completed.filter((id): id is string => typeof id === 'string')
    : [];
  const freeCode =
    typeof r.freeCode === 'string' && r.freeCode.length <= 30_000
      ? r.freeCode
      : DEFAULT_STATE.freeCode;
  const freeStdin =
    typeof r.freeStdin === 'string' && r.freeStdin.length <= 5_000
      ? r.freeStdin
      : '';
  return { mode, lessonIdx, taskIdx, codeByTask, completed, freeCode, freeStdin };
}

const TOTAL_TASKS = LESSONS.reduce((sum, l) => sum + l.tasks.length, 0);

const PythonLab: React.FC = () => {
  const practice = useToolPractice();
  const [state, setState] = useStored<StoredPythonState>('python', DEFAULT_STATE, parseStoredState);

  const [stdinText, setStdinText] = useState<string>(() => {
    const t = LESSONS[state.lessonIdx]?.tasks[state.taskIdx];
    return t?.stdin ?? '';
  });
  const [running, setRunning] = useState(false);
  const [loadingFirstTime, setLoadingFirstTime] = useState(false);
  const [runResult, setRunResult] = useState<PyResult | null>(null);
  const [checkReport, setCheckReport] = useState<CheckReport | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const editorId = useId();
  const stdinId = useId();
  const lessonSelectId = useId();

  const lesson = LESSONS[state.lessonIdx] ?? LESSONS[0];
  const task = lesson.tasks[state.taskIdx] ?? lesson.tasks[0];
  const completedSet = useMemo(() => new Set(state.completed), [state.completed]);
  const completedLessonsCount = useMemo(
    () => LESSONS.filter((l) => l.tasks.every((t) => completedSet.has(t.id))).length,
    [completedSet],
  );

  const currentCode =
    state.mode === 'lessons'
      ? (state.codeByTask[task.id] ?? task.starter)
      : state.freeCode;

  const activeStdin = state.mode === 'lessons' ? stdinText : state.freeStdin;

  const setCurrentCode = (next: string) => {
    if (state.mode === 'lessons') {
      setState((prev) => ({
        ...prev,
        codeByTask: { ...prev.codeByTask, [task.id]: next },
      }));
    } else {
      setState((prev) => ({ ...prev, freeCode: next }));
    }
  };

  const selectLessonAndTask = (lIdx: number, tIdx = 0) => {
    const safeL = Math.max(0, Math.min(LESSONS.length - 1, lIdx));
    const safeT = Math.max(0, Math.min(LESSONS[safeL].tasks.length - 1, tIdx));
    setState((prev) => ({ ...prev, mode: 'lessons', lessonIdx: safeL, taskIdx: safeT }));
    setStdinText(LESSONS[safeL].tasks[safeT].stdin ?? '');
    setRunResult(null);
    setCheckReport(null);
    setShowHint(false);
    setShowSolution(false);
  };

  const explainedError: ExplainedError | null = useMemo(() => {
    if (!runResult) return null;
    if (runResult.timedOut) return explainError('TimeoutError: timed out');
    if (runResult.error) return explainError(runResult.error);
    return null;
  }, [runResult]);

  const handleRun = async () => {
    if (running) return;
    setRunning(true);
    setCheckReport(null);
    if (!isPythonLoaded()) setLoadingFirstTime(true);

    const stdinLines = activeStdin.length > 0 ? activeStdin.split(/\r?\n/) : [];
    const res = await runPython(currentCode, { stdin: stdinLines });
    if (!mountedRef.current) return;
    setLoadingFirstTime(false);
    setRunning(false);
    setRunResult(res);
  };

  const handleCheck = async () => {
    if (running || state.mode !== 'lessons') return;
    setRunning(true);
    if (!isPythonLoaded()) setLoadingFirstTime(true);

    const script = buildCheck(task, currentCode);
    const res = await runPython(script, { limitMs: 10_000 });
    if (!mountedRef.current) return;
    setLoadingFirstTime(false);
    setRunning(false);

    if (res.unavailable || res.timedOut) {
      setRunResult(res);
      setCheckReport(null);
      return;
    }

    const report = parseCheck(res.out);
    setCheckReport(report);
    setRunResult(res.error ? res : null);
    practice.attempt(task.id, report.passed);

    if (report.passed && !completedSet.has(task.id)) {
      setState((prev) => ({
        ...prev,
        completed: prev.completed.includes(task.id) ? prev.completed : [...prev.completed, task.id],
      }));
    }
  };

  const handleResetAll = () => {
    setState(DEFAULT_STATE);
    setStdinText(LESSONS[0].tasks[0].stdin ?? '');
    setRunResult(null);
    setCheckReport(null);
    setShowHint(false);
    setShowSolution(false);
    setConfirmReset(false);
  };

  const goToNextTask = () => {
    if (state.taskIdx + 1 < lesson.tasks.length) {
      selectLessonAndTask(state.lessonIdx, state.taskIdx + 1);
    } else if (state.lessonIdx + 1 < LESSONS.length) {
      selectLessonAndTask(state.lessonIdx + 1, 0);
    }
  };

  const hasNextTask =
    state.taskIdx + 1 < lesson.tasks.length || state.lessonIdx + 1 < LESSONS.length;
  const pct = Math.round((state.completed.length / TOTAL_TASKS) * 100);

  return (
    <div className="space-y-4">
      <LabPanel className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LabChoice
            label="وضع مختبر بايثون"
            value={state.mode}
            onChange={(m) => {
              setState((prev) => ({ ...prev, mode: m }));
              setRunResult(null);
              setCheckReport(null);
            }}
            options={[
              { id: 'lessons', label: `الدروس الموجهة (${LESSONS.length} درسا)` },
              { id: 'free', label: 'مساحة حرة' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-bold text-foreground">
              الإنجاز: {state.completed.length} / {TOTAL_TASKS} ({pct}%)
            </span>
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              ابدأ من جديد
            </Button>
          </div>
        </div>

        {confirmReset && (
          <div
            role="alertdialog"
            aria-label="تأكيد إعادة الضبط"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-sm"
          >
            <p className="font-bold text-foreground">
              هل تريد مسح جميع الشيفرات المحفوظة وإعادة التقدم إلى الصفر؟
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="destructive" onClick={handleResetAll}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          </div>
        )}
      </LabPanel>

      {state.mode === 'lessons' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
          <PythonLessonNav
            selectId={lessonSelectId}
            lessonIdx={state.lessonIdx}
            completedSet={completedSet}
            onSelect={(idx) => selectLessonAndTask(idx, 0)}
          />

          <div className="space-y-4">
            <PythonLessonAndTaskCards
              lesson={lesson}
              task={task}
              taskIdx={state.taskIdx}
              completedSet={completedSet}
              showHint={showHint}
              showSolution={showSolution}
              onSelectTask={(idx) => selectLessonAndTask(state.lessonIdx, idx)}
              onLoadExample={() => {
                setCurrentCode(lesson.example);
                setRunResult(null);
                setCheckReport(null);
              }}
              onToggleHint={() => {
                if (!showHint) practice.skip(task.id);
                setShowHint((v) => !v);
              }}
              onToggleSolution={() => {
                if (!showSolution) practice.skip(task.id);
                setShowSolution((v) => !v);
              }}
              onRestoreStarter={() => {
                setCurrentCode(task.starter);
                setStdinText(task.stdin ?? '');
                setRunResult(null);
                setCheckReport(null);
              }}
              onCopySolution={() => setCurrentCode(task.solution)}
            />

            <LabPanel>
              <div className="space-y-4">
                <PythonCodeEditor
                  id={editorId}
                  label="محرر شيفرة بايثون (Python Editor)"
                  value={currentCode}
                  onChange={setCurrentCode}
                  errorLine={explainedError?.line ?? null}
                />

                <div className="space-y-1.5">
                  <label htmlFor={stdinId} className="block text-xs font-bold text-muted-foreground">
                    المدخلات — قيمة واحدة في كل سطر لدالة <code dir="ltr">input()</code>
                  </label>
                  <textarea
                    id={stdinId}
                    dir="ltr"
                    rows={2}
                    value={stdinText}
                    onChange={(e) => setStdinText(e.target.value)}
                    placeholder="اكتب كل قيمة في سطر مستقل عند استخدام input()"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" onClick={handleRun} disabled={running} className="gap-1.5">
                    {running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
                    شغّل
                  </Button>
                  <Button type="button" variant="secondary" onClick={handleCheck} disabled={running} className="gap-1.5 border border-primary/30">
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    تحقّق
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => downloadText(currentCode, `${task.id}.py`, 'text/x-python')}
                    className="gap-1.5"
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    تنزيل .py
                  </Button>
                </div>
              </div>
            </LabPanel>

            <PythonOutputSection
              loadingFirstTime={loadingFirstTime}
              runResult={runResult}
              explainedError={explainedError}
              checkReport={checkReport}
              hasNextTask={hasNextTask}
              onNextTask={goToNextTask}
            />

            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={state.lessonIdx === 0}
                onClick={() => selectLessonAndTask(state.lessonIdx - 1, 0)}
                className="gap-1"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
                الدرس السابق
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={state.lessonIdx >= LESSONS.length - 1}
                onClick={() => selectLessonAndTask(state.lessonIdx + 1, 0)}
                className="gap-1"
              >
                الدرس التالي
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <LabPanel title="برامج نموذجية للتجربة">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {FREE_SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setState((prev) => ({ ...prev, freeCode: s.code, freeStdin: s.stdin }));
                    setRunResult(null);
                  }}
                  className="rounded-2xl border border-border bg-background p-3 text-start transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="text-xs font-black text-foreground">{s.title}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{s.description}</p>
                </button>
              ))}
            </div>
          </LabPanel>

          <LabPanel>
            <div className="space-y-4">
              <PythonCodeEditor
                id={editorId}
                label="المساحة الحرة (تُحفظ شيفرتك تلقائيا في المتصفح)"
                value={state.freeCode}
                onChange={setCurrentCode}
                errorLine={explainedError?.line ?? null}
                minRows={13}
              />

              <div className="space-y-1.5">
                <label htmlFor={stdinId} className="block text-xs font-bold text-muted-foreground">
                  المدخلات — قيمة واحدة في كل سطر لدالة <code dir="ltr">input()</code>
                </label>
                <textarea
                  id={stdinId}
                  dir="ltr"
                  rows={2}
                  value={state.freeStdin}
                  onChange={(e) => setState((prev) => ({ ...prev, freeStdin: e.target.value }))}
                  placeholder="أدخل القيم المطلوبة لـ input() هنا"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={handleRun} disabled={running} className="gap-1.5">
                  {running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
                  شغّل
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => downloadText(state.freeCode, 'program.py', 'text/x-python')}
                  className="gap-1.5"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  تنزيل ملف .py
                </Button>
              </div>
            </div>
          </LabPanel>

          <PythonOutputSection
            loadingFirstTime={loadingFirstTime}
            runResult={runResult}
            explainedError={explainedError}
            checkReport={null}
            hasNextTask={false}
            onNextTask={goToNextTask}
          />
        </div>
      )}

      <LabReadouts
        items={[
          { label: 'عدد الدروس', value: String(LESSONS.length), tone: 'primary' },
          { label: 'المهام المنجزة', value: `${state.completed.length}/${TOTAL_TASKS}`, tone: 'success' },
          { label: 'نسبة الإنجاز', value: `${pct}%`, tone: 'gold' },
          { label: 'الدروس المكتملة', value: `${completedLessonsCount}/${LESSONS.length}`, tone: 'warning' },
        ]}
      />
    </div>
  );
};

export default PythonLab;
