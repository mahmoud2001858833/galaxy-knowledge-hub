import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Eye,
  Lightbulb,
  Loader2,
  RotateCcw,
  Terminal,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import type { PyResult } from '../shared/python';
import type { ExplainedError } from './python-errors';
import { LESSONS, type CheckReport, type PythonLesson, type PythonTask } from './python-lessons';

interface LessonNavProps {
  selectId: string;
  lessonIdx: number;
  completedSet: Set<string>;
  onSelect: (lessonIdx: number) => void;
}

export const PythonLessonNav: React.FC<LessonNavProps> = ({
  selectId,
  lessonIdx,
  completedSet,
  onSelect,
}) => (
  <LabPanel title="قائمة الدروس" className="h-fit">
    <div className="mb-3 lg:hidden">
      <label htmlFor={selectId} className="mb-1 block text-xs font-bold text-muted-foreground">
        اختر الدرس
      </label>
      <select
        id={selectId}
        value={lessonIdx}
        onChange={(e) => onSelect(Number(e.target.value))}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {LESSONS.map((l, idx) => {
          const done = l.tasks.filter((t) => completedSet.has(t.id)).length;
          return (
            <option key={l.id} value={idx}>
              {l.title} ({done}/{l.tasks.length})
            </option>
          );
        })}
      </select>
    </div>

    <nav aria-label="دروس بايثون" className="hidden max-h-[680px] space-y-1 overflow-y-auto pe-1 lg:block">
      {LESSONS.map((l, idx) => {
        const done = l.tasks.filter((t) => completedSet.has(t.id)).length;
        const allDone = done === l.tasks.length;
        const active = idx === lessonIdx;
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onSelect(idx)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-transparent bg-transparent text-foreground hover:bg-muted/60',
            )}
          >
            <span className="truncate">{l.title}</span>
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px]',
                allDone ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground',
              )}
            >
              {allDone && <CheckCircle2 className="h-3 w-3" aria-hidden />}
              {done}/{l.tasks.length}
            </span>
          </button>
        );
      })}
    </nav>
  </LabPanel>
);

interface LessonAndTaskCardsProps {
  lesson: PythonLesson;
  task: PythonTask;
  taskIdx: number;
  completedSet: Set<string>;
  showHint: boolean;
  showSolution: boolean;
  onSelectTask: (idx: number) => void;
  onLoadExample: () => void;
  onToggleHint: () => void;
  onToggleSolution: () => void;
  onRestoreStarter: () => void;
  onCopySolution: () => void;
}

export const PythonLessonAndTaskCards: React.FC<LessonAndTaskCardsProps> = ({
  lesson,
  task,
  taskIdx,
  completedSet,
  showHint,
  showSolution,
  onSelectTask,
  onLoadExample,
  onToggleHint,
  onToggleSolution,
  onRestoreStarter,
  onCopySolution,
}) => (
  <>
    <LabPanel title={lesson.title}>
      <div className="space-y-3">
        <p className="text-sm font-bold text-primary">
          <BookOpen className="me-1.5 inline h-4 w-4" aria-hidden />
          الهدف: {lesson.goal}
        </p>
        <div className="space-y-1.5 text-sm leading-relaxed text-foreground">
          {lesson.explain.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <div className="rounded-2xl border border-border bg-muted/40 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-muted-foreground">مثال تطبيقي</span>
            <Button type="button" size="sm" variant="outline" onClick={onLoadExample} className="h-7 gap-1 text-xs">
              <Code2 className="h-3.5 w-3.5" aria-hidden />
              حمّل المثال إلى المحرر
            </Button>
          </div>
          <pre dir="ltr" className="overflow-x-auto font-mono text-xs leading-6 text-foreground">
            {lesson.example}
          </pre>
        </div>
      </div>
    </LabPanel>

    <LabPanel title="المهمة التطبيقية">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="مهام الدرس">
          {lesson.tasks.map((t, idx) => {
            const done = completedSet.has(t.id);
            const active = idx === taskIdx;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTask(idx)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
                مهمة {idx + 1}
              </button>
            );
          })}
        </div>

        <p className="rounded-2xl border border-primary/25 bg-primary/5 p-3.5 text-sm font-bold leading-relaxed text-foreground">
          {task.prompt}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onToggleHint} className="gap-1.5">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden />
            {showHint ? 'إخفاء التلميح' : 'تلميح'}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onToggleSolution} className="gap-1.5">
            <Eye className="h-3.5 w-3.5" aria-hidden />
            {showSolution ? 'إخفاء الحل' : 'إظهار الحل'}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onRestoreStarter} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            استعادة شيفرة البداية
          </Button>
        </div>

        {showHint && (
          <div className="rounded-2xl border border-gold/40 bg-accent/50 p-3 text-xs leading-relaxed text-foreground">
            <span className="font-black text-accent-foreground">تلميح: </span>
            {task.hint}
          </div>
        )}

        {showSolution && (
          <div className="rounded-2xl border border-border bg-muted/50 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-black text-foreground">حل مقترح (توجد حلول صحيحة أخرى)</span>
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={onCopySolution}>
                نسخ إلى المحرر
              </Button>
            </div>
            <pre dir="ltr" className="overflow-x-auto font-mono text-xs leading-6 text-foreground">
              {task.solution}
            </pre>
          </div>
        )}
      </div>
    </LabPanel>
  </>
);

interface OutputSectionProps {
  loadingFirstTime: boolean;
  runResult: PyResult | null;
  explainedError: ExplainedError | null;
  checkReport: CheckReport | null;
  hasNextTask: boolean;
  onNextTask: () => void;
}

export const PythonOutputSection: React.FC<OutputSectionProps> = ({
  loadingFirstTime,
  runResult,
  explainedError,
  checkReport,
  hasNextTask,
  onNextTask,
}) => (
  <LabPanel title="المخرجات ونتائج التحقق">
    <div aria-live="polite" className="space-y-3">
      {loadingFirstTime && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-primary/30 bg-primary/5 p-3 text-xs font-bold text-foreground">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
          <span>جار تحميل بيئة بايثون للمرة الأولى (حوالي 10 ميغابايت). سيتم حفظها مؤقتا في المتصفح لتكون سريعة بعد ذلك.</span>
        </div>
      )}

      {runResult?.unavailable && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-foreground">
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
          <div>
            <div className="font-black text-destructive">تعذّر تحميل بيئة بايثون</div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              تحتاج هذه الأداة إلى اتصال بالإنترنت في المرة الأولى لتحميل مفسّر بايثون (حوالي 10 ميغابايت). تحقّق من الاتصال ثم أعد المحاولة.
            </p>
          </div>
        </div>
      )}

      {checkReport && (
        <div
          className={cn(
            'rounded-2xl border p-3.5',
            checkReport.passed ? 'border-success/40 bg-success/10' : 'border-warning/40 bg-warning/10',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-foreground">
              {checkReport.passed ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
                  <span>أحسنت! اجتازت شيفرتك جميع الاختبارات.</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-destructive" aria-hidden />
                  <span>لم تكتمل جميع الاختبارات بعد. راجع التفاصيل أدناه.</span>
                </>
              )}
            </div>
            {checkReport.passed && hasNextTask && (
              <Button type="button" size="sm" onClick={onNextTask} className="gap-1">
                المهمة التالية
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </Button>
            )}
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            {checkReport.details.map((d, idx) => (
              <li key={idx} className="flex items-start gap-2 text-foreground">
                {d.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                )}
                <span>{d.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {explainedError && !runResult?.unavailable && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-black text-destructive">
                <span>{explainedError.title}</span>
                {explainedError.line !== null && (
                  <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs">
                    السطر {explainedError.line}
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-foreground">{explainedError.text}</p>
              {runResult?.error && (
                <details className="pt-1">
                  <summary className="cursor-pointer text-xs font-bold text-muted-foreground hover:text-foreground">
                    عرض رسالة الخطأ الأصلية
                  </summary>
                  <pre
                    dir="ltr"
                    className="mt-2 overflow-x-auto rounded-xl border border-border bg-background p-2.5 font-mono text-[11px] leading-5 text-destructive"
                  >
                    {runResult.error}
                  </pre>
                </details>
              )}
            </div>
          </div>
        </div>
      )}

      {runResult && !runResult.unavailable && (
        <div className="rounded-2xl border border-border bg-background p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Terminal className="h-3.5 w-3.5" aria-hidden />
            <span>وحدة الإخراج (Console)</span>
          </div>
          {runResult.out.trim().length > 0 ? (
            <pre dir="ltr" className="max-h-60 overflow-auto whitespace-pre-wrap font-mono text-xs leading-6 text-foreground">
              {runResult.out}
            </pre>
          ) : (
            <p className="text-xs text-muted-foreground">
              {runResult.error || runResult.timedOut ? 'توقف التنفيذ قبل طباعة مخرجات.' : 'انتهى التشغيل دون مخرجات.'}
            </p>
          )}
          {runResult.cut && (
            <p className="mt-2 text-xs font-bold text-warning">
              تم اختصار المخرجات لأنها تجاوزت الحد الأقصى المسموح به للعرض.
            </p>
          )}
        </div>
      )}

      {!loadingFirstTime && !runResult && !checkReport && (
        <p className="text-xs text-muted-foreground">
          اضغط «شغّل» لمعاينة مخرجات شيفرتك، أو اضغط «تحقّق» لفحص الحل تلقائيا.
        </p>
      )}
    </div>
  </LabPanel>
);
