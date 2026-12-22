import React, { useMemo, useRef, useState } from 'react';
import { CalendarPlus, Download, Image as ImageIcon, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabPanel, LabReadouts, LabSlider, token } from '@/features/science-lab/LabKit';
import { downloadCsv, svgToPng } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  DEFAULT_WORKDAYS,
  GANTT_TEMPLATES,
  formatDaysAr,
  formatIsoUtc,
  parseIsoUtc,
  schedule,
  toCsvRows,
  whatIfDelay,
  type GanttTaskInput,
  type GanttTemplate,
} from './gantt-schedule';
import { GanttChartSvg, type ZoomMode } from './GanttChartSvg';
import { GanttCriticalQuiz, GanttKanbanBoard } from './GanttKanbanQuiz';
import { GanttTaskTable } from './GanttTaskTable';

type ViewMode = 'gantt' | 'kanban' | 'quiz';

interface StoredGanttState {
  start: string;
  holidays: string[];
  tasks: GanttTaskInput[];
}

function getTodayIsoOnce(): string {
  const now = new Date();
  return formatIsoUtc(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

const DEFAULT_START = '2026-03-01';

const INITIAL_GANTT_STATE: StoredGanttState = {
  start: DEFAULT_START,
  holidays: [],
  tasks: GANTT_TEMPLATES[0].tasks,
};

function parseStoredGantt(raw: unknown): StoredGanttState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.start !== 'string' || parseIsoUtc(r.start) === null) return null;
  if (!Array.isArray(r.tasks) || r.tasks.length === 0) return null;
  const tasks: GanttTaskInput[] = [];
  for (const item of r.tasks) {
    if (!item || typeof item !== 'object') return null;
    const t = item as Record<string, unknown>;
    if (typeof t.id !== 'string' || typeof t.name !== 'string' || typeof t.days !== 'number' || !Array.isArray(t.after)) {
      return null;
    }
    tasks.push({
      id: t.id,
      name: t.name,
      days: Math.max(0, Math.round(t.days)),
      after: t.after.filter((d): d is string => typeof d === 'string'),
      owner: typeof t.owner === 'string' ? t.owner : '',
      done: typeof t.done === 'number' ? Math.max(0, Math.min(100, t.done)) : 0,
    });
  }
  const holidays = Array.isArray(r.holidays)
    ? r.holidays.filter((h): h is string => typeof h === 'string' && parseIsoUtc(h) !== null)
    : [];
  return { start: r.start, holidays, tasks };
}

const GanttLab: React.FC = () => {
  const [state, setState] = useStored<StoredGanttState>('gantt', INITIAL_GANTT_STATE, parseStoredGantt);
  const [todayIso] = useState<string>(() => getTodayIsoOnce());
  const [view, setView] = useState<ViewMode>('gantt');
  const [zoom, setZoom] = useState<ZoomMode>('day');
  const [newHoliday, setNewHoliday] = useState('');
  const [delayTaskId, setDelayTaskId] = useState<string>('');
  const [delayDays, setDelayDays] = useState<number>(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportStatus, setExportStatus] = useState<string>('');

  const svgRef = useRef<SVGSVGElement | null>(null);

  const result = useMemo(
    () => schedule(state.tasks, state.start, DEFAULT_WORKDAYS, state.holidays),
    [state.tasks, state.start, state.holidays],
  );

  const activeDelayTaskId = useMemo(() => {
    if (delayTaskId && state.tasks.some((t) => t.id === delayTaskId)) return delayTaskId;
    return state.tasks[0]?.id ?? '';
  }, [delayTaskId, state.tasks]);

  const whatIf = useMemo(() => {
    if (!activeDelayTaskId || delayDays <= 0 || !result.ok) return null;
    return whatIfDelay(state.tasks, state.start, DEFAULT_WORKDAYS, state.holidays, activeDelayTaskId, delayDays);
  }, [activeDelayTaskId, delayDays, result.ok, state.tasks, state.start, state.holidays]);

  const criticalCount = result.ok ? result.tasks.filter((s) => s.critical).length : 0;
  const avgDone = state.tasks.length > 0
    ? Math.round(state.tasks.reduce((sum, t) => sum + (t.done ?? 0), 0) / state.tasks.length)
    : 0;

  const applyTemplate = (tpl: GanttTemplate) => {
    setState((prev) => ({ ...prev, tasks: tpl.tasks }));
    setDelayDays(0);
    setDelayTaskId(tpl.tasks[0]?.id ?? '');
  };

  const addHoliday = () => {
    if (parseIsoUtc(newHoliday) === null) return;
    if (state.holidays.includes(newHoliday)) return;
    setState((prev) => ({ ...prev, holidays: [...prev.holidays, newHoliday].sort() }));
    setNewHoliday('');
  };

  const removeHoliday = (iso: string) => {
    setState((prev) => ({ ...prev, holidays: prev.holidays.filter((h) => h !== iso) }));
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await svgToPng(svgRef.current, 'gantt-chart.png', 1600, token('--card'));
      setExportStatus('تم تنزيل صورة مخطط جانت بصيغة PNG.');
    } catch {
      setExportStatus('تعذر تصدير الصورة. حاول مرة أخرى.');
    }
  };

  const handleExportCsv = () => {
    if (!result.ok) return;
    downloadCsv(toCsvRows(state.tasks, result.tasks), 'project-schedule.csv');
    setExportStatus('تم تنزيل جدول المشروع بصيغة CSV.');
  };

  const handleReset = () => {
    setState(INITIAL_GANTT_STATE);
    setDelayDays(0);
    setDelayTaskId('');
    setConfirmReset(false);
    setExportStatus('');
  };

  return (
    <div className="space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="اختر طريقة العرض"
          value={view}
          onChange={setView}
          options={[
            { id: 'gantt', label: 'مخطط جانت والجدول' },
            { id: 'kanban', label: 'لوحة كانبان' },
            { id: 'quiz', label: 'اختبار المسار الحرج' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {view === 'gantt' && result.ok && (
            <>
              <Button type="button" variant="outline" size="sm" onClick={handleExportPng} className="gap-1.5">
                <ImageIcon className="h-4 w-4" />
                تصدير PNG
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleExportCsv} className="gap-1.5">
                <Download className="h-4 w-4" />
                تصدير CSV
              </Button>
            </>
          )}

          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs">
              <span className="font-bold text-destructive">هل تريد استعادة المشروع الافتراضي؟</span>
              <Button type="button" size="sm" variant="destructive" onClick={handleReset}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-4 w-4" />
              ابدأ من جديد
            </Button>
          )}
        </div>
      </div>

      {exportStatus && (
        <div aria-live="polite" className="rounded-2xl border border-success/40 bg-success/10 px-3 py-2 text-xs font-bold text-success">
          {exportStatus}
        </div>
      )}

      {view === 'gantt' && (
        <>
          {/* Templates & Settings */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <LabPanel title="قوالب مشاريع جاهزة وإعدادات التقويم">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {GANTT_TEMPLATES.map((tpl) => (
                    <Button key={tpl.id} type="button" size="sm" variant="outline" onClick={() => applyTemplate(tpl)}>
                      {tpl.label}
                    </Button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gantt-start" className="mb-1 block text-xs font-bold text-foreground">
                      تاريخ بداية المشروع
                    </label>
                    <input
                      id="gantt-start"
                      type="date"
                      dir="ltr"
                      value={state.start}
                      onChange={(e) => {
                        if (parseIsoUtc(e.target.value) !== null) {
                          setState((prev) => ({ ...prev, start: e.target.value }));
                        }
                      }}
                      className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-xs font-bold text-foreground">مقياس المخطط</span>
                    <LabChoice
                      label="مقياس العرض الزمني"
                      value={zoom}
                      onChange={setZoom}
                      options={[
                        { id: 'day', label: 'يومي' },
                        { id: 'week', label: 'أسبوعي' },
                      ]}
                    />
                  </div>
                </div>

                {/* Holidays manager */}
                <div className="space-y-2 border-t border-border pt-2.5">
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="flex-1">
                      <label htmlFor="gantt-holiday" className="mb-1 block text-xs font-bold text-foreground">
                        أضف يوم عطلة رسمية (العطلة الأسبوعية: الجمعة والسبت)
                      </label>
                      <input
                        id="gantt-holiday"
                        type="date"
                        dir="ltr"
                        value={newHoliday}
                        onChange={(e) => setNewHoliday(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={addHoliday} disabled={!newHoliday} className="gap-1.5">
                      <CalendarPlus className="h-4 w-4" />
                      أضف عطلة
                    </Button>
                  </div>
                  {state.holidays.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {state.holidays.map((h) => (
                        <span key={h} className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-warning" dir="ltr">
                          {h}
                          <button
                            type="button"
                            onClick={() => removeHoliday(h)}
                            aria-label={`حذف العطلة ${h}`}
                            className="rounded-full hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </LabPanel>

            {/* What-if delay analyzer */}
            <LabPanel title="ماذا لو تأخرت مهمة؟ (What-If)">
              <div className="space-y-3">
                <div>
                  <label htmlFor="whatif-task" className="mb-1 block text-xs font-bold text-foreground">
                    اختر المهمة لاختبار أثر تأخرها
                  </label>
                  <select
                    id="whatif-task"
                    value={activeDelayTaskId}
                    onChange={(e) => setDelayTaskId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {state.tasks.map((t) => {
                      const s = result.tasks.find((x) => x.id === t.id);
                      return (
                        <option key={t.id} value={t.id}>
                          {t.name} ({s?.critical ? 'حرجة' : `فائض ${s?.slack ?? 0}`})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <LabSlider
                  label="مقدار التأخير"
                  value={delayDays}
                  min={0}
                  max={10}
                  step={1}
                  unit="يوم عمل"
                  onChange={setDelayDays}
                />

                <div aria-live="polite">
                  {whatIf && whatIf.ok ? (
                    <div
                      className={
                        whatIf.projectDelayDays > 0
                          ? 'rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold leading-relaxed text-destructive'
                          : 'rounded-2xl border border-success/40 bg-success/10 p-3 text-xs font-bold leading-relaxed text-success'
                      }
                    >
                      {whatIf.explanation}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      حرّك شريط التأخير لترى على المخطط باللون المتقطع أي المهام ستتحرك وهل سيتأخر موعد التسليم النهائي.
                    </p>
                  )}
                </div>
              </div>
            </LabPanel>
          </div>

          {/* Error or Gantt Chart */}
          <div aria-live="polite">
            {!result.ok ? (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm font-black text-destructive">
                {result.error}
              </div>
            ) : (
              <div className="space-y-4">
                <LabReadouts
                  items={[
                    { label: 'مدة المشروع', value: formatDaysAr(result.totalDays), tone: 'primary' },
                    { label: 'تاريخ الانتهاء', value: result.end, tone: 'gold' },
                    { label: 'مهام المسار الحرج', value: `${criticalCount} / ${state.tasks.length}`, tone: 'destructive' },
                    { label: 'متوسط الإنجاز', value: `${avgDone}%`, tone: 'success' },
                  ]}
                />

                <GanttChartSvg
                  svgRef={svgRef}
                  tasks={state.tasks}
                  scheduled={result.tasks}
                  delayedScheduled={whatIf?.ok ? whatIf.delayedSchedule?.tasks : null}
                  projectStart={state.start}
                  projectEnd={result.end}
                  workdays={DEFAULT_WORKDAYS}
                  holidays={state.holidays}
                  todayIso={todayIso}
                  zoom={zoom}
                  highlightTaskId={delayDays > 0 ? activeDelayTaskId : null}
                />
              </div>
            )}
          </div>

          {/* Editable Task Table */}
          <LabPanel title="جدول المهام والاعتماديات">
            <GanttTaskTable
              tasks={state.tasks}
              scheduled={result.tasks}
              onChange={(tasks) => setState((prev) => ({ ...prev, tasks }))}
            />
          </LabPanel>

          <LabLaw
            title="معادلات المسار الحرج (CPM — Critical Path Method)"
            formulas={[
              'ES = max(EF للمهام السابقة)',
              'EF = ES + المدة',
              'LF = min(LS للمهام اللاحقة)',
              'LS = LF − المدة',
              'Slack = LS − ES   (حرج عندما Slack = 0)',
            ]}
            note="تحسب جميع التواريخ بالتوقيت العالمي UTC وفق أيام العمل (الأحد إلى الخميس) مع تخطي العطلة الأسبوعية وأي عطلات تضيفها."
          />
        </>
      )}

      {view === 'kanban' && (
        <GanttKanbanBoard
          tasks={state.tasks}
          scheduled={result.tasks}
          onUpdateDone={(taskId, done) =>
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, done } : t)),
            }))
          }
        />
      )}

      {view === 'quiz' && <GanttCriticalQuiz />}
    </div>
  );
};

export default GanttLab;
