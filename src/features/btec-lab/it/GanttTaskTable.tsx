import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { GanttTaskInput, ScheduledTask } from './gantt-schedule';

interface GanttTaskTableProps {
  tasks: GanttTaskInput[];
  scheduled: ScheduledTask[];
  onChange: (next: GanttTaskInput[]) => void;
}

export const GanttTaskTable: React.FC<GanttTaskTableProps> = ({ tasks, scheduled, onChange }) => {
  const [depEditorId, setDepEditorId] = useState<string | null>(null);
  const schedById = new Map(scheduled.map((s) => [s.id, s]));

  const updateTask = (id: string, patch: Partial<GanttTaskInput>) => {
    onChange(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const addTask = () => {
    let idx = tasks.length + 1;
    while (tasks.some((t) => t.id === `t${idx}`)) idx += 1;
    const prevId = tasks.length > 0 ? tasks[tasks.length - 1].id : null;
    onChange([
      ...tasks,
      {
        id: `t${idx}`,
        name: `مهمة جديدة ${idx}`,
        days: 2,
        after: prevId ? [prevId] : [],
        owner: '',
        done: 0,
      },
    ]);
  };

  const removeTask = (id: string) => {
    onChange(
      tasks
        .filter((t) => t.id !== id)
        .map((t) => ({ ...t, after: t.after.filter((d) => d !== id) })),
    );
    if (depEditorId === id) setDepEditorId(null);
  };

  const moveTask = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= tasks.length) return;
    const next = [...tasks];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const toggleDep = (taskId: string, depId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const exists = task.after.includes(depId);
    const nextAfter = exists ? task.after.filter((d) => d !== depId) : [...task.after, depId];
    updateTask(taskId, { after: nextAfter });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-muted-foreground">
          ضع المدة 0 لإنشاء معلم زمني (Milestone). استخدم الأسهم لإعادة الترتيب.
        </div>
        <Button type="button" size="sm" onClick={addTask} className="gap-1.5">
          <Plus className="h-4 w-4" />
          أضف مهمة
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[760px] border-collapse text-right text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-muted-foreground">
              <th className="py-2 ps-2 pe-1 font-black">ترتيب</th>
              <th className="py-2 px-2 font-black">المهمة</th>
              <th className="py-2 px-2 font-black">المدة (أيام)</th>
              <th className="py-2 px-2 font-black">المسؤول</th>
              <th className="py-2 px-2 font-black">الإنجاز %</th>
              <th className="py-2 px-2 font-black">تعتمد على</th>
              <th className="py-2 px-2 font-black">البداية ← النهاية</th>
              <th className="py-2 px-2 font-black">الفائض</th>
              <th className="py-2 ps-1 pe-2 font-black">حذف</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t, i) => {
              const s = schedById.get(t.id);
              const isOpen = depEditorId === t.id;
              return (
                <React.Fragment key={t.id}>
                  <tr className="border-b border-border/60 align-middle">
                    <td className="py-1.5 ps-2 pe-1">
                      <div className="flex items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={i === 0}
                          onClick={() => moveTask(i, -1)}
                          aria-label={`رفع مهمة ${t.name} للأعلى`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={i === tasks.length - 1}
                          onClick={() => moveTask(i, 1)}
                          aria-label={`خفض مهمة ${t.name} للأسفل`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        aria-label={`اسم المهمة ${i + 1}`}
                        value={t.name}
                        onChange={(e) => updateTask(t.id, { name: e.target.value })}
                        className="w-full min-w-[160px] rounded-lg border border-border bg-background px-2 py-1 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        max={120}
                        dir="ltr"
                        aria-label={`مدة مهمة ${t.name} بالأيام`}
                        value={t.days}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (Number.isFinite(v) && v >= 0) updateTask(t.id, { days: Math.min(120, v) });
                        }}
                        className="w-16 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        aria-label={`مسؤول مهمة ${t.name}`}
                        value={t.owner ?? ''}
                        onChange={(e) => updateTask(t.id, { owner: e.target.value })}
                        placeholder="الاسم"
                        className="w-24 rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={10}
                        dir="ltr"
                        aria-label={`نسبة إنجاز مهمة ${t.name}`}
                        value={t.done ?? 0}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (Number.isFinite(v)) updateTask(t.id, { done: Math.max(0, Math.min(100, v)) });
                        }}
                        className="w-16 rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={isOpen ? 'default' : 'outline'}
                        onClick={() => setDepEditorId(isOpen ? null : t.id)}
                        className="h-7 px-2 text-[11px]"
                      >
                        {t.after.length === 0 ? 'بلا اعتماد' : `${t.after.length} اعتماد`}
                      </Button>
                    </td>
                    <td className="py-1.5 px-2 font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {s ? `${s.start} → ${s.end}` : '—'}
                    </td>
                    <td className="py-1.5 px-2">
                      {s ? (
                        s.critical ? (
                          <span className="inline-flex rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[10px] font-black text-destructive">
                            حرج (0)
                          </span>
                        ) : (
                          <span className="font-mono font-bold text-success" dir="ltr">+{s.slack}</span>
                        )
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-1.5 ps-1 pe-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={tasks.length <= 1}
                        onClick={() => removeTask(t.id)}
                        aria-label={`حذف مهمة ${t.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="border-b border-border bg-muted/30">
                      <td colSpan={9} className="p-3">
                        <div className="mb-1.5 text-[11px] font-black text-foreground">
                          اختر المهام التي يجب أن تنتهي قبل بدء «{t.name}»:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {tasks
                            .filter((other) => other.id !== t.id)
                            .map((other) => {
                              const checked = t.after.includes(other.id);
                              return (
                                <label
                                  key={other.id}
                                  className={
                                    checked
                                      ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary'
                                      : 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground'
                                  }
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleDep(t.id, other.id)}
                                    className="accent-primary"
                                  />
                                  <span>{other.name}</span>
                                </label>
                              );
                            })}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
