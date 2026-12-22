import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CornerDownLeft,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SENSOR_LABELS, type Command, type Sensor } from './robot-engine';

export type CmdKind = Command['kind'];

const CMD_PALETTE: { kind: CmdKind; label: string; badge: string }[] = [
  { kind: 'forward', label: 'تقدّم', badge: 'bg-primary/15 text-primary border-primary/30' },
  { kind: 'left', label: 'يسار', badge: 'bg-primary/15 text-primary border-primary/30' },
  { kind: 'right', label: 'يمين', badge: 'bg-primary/15 text-primary border-primary/30' },
  { kind: 'pick', label: 'التقط', badge: 'bg-accent text-accent-foreground border-gold/40' },
  { kind: 'drop', label: 'ضع', badge: 'bg-accent text-accent-foreground border-gold/40' },
  { kind: 'repeat', label: 'كرّر', badge: 'bg-success/15 text-success border-success/30' },
  { kind: 'while', label: 'طالما', badge: 'bg-success/15 text-success border-success/30' },
  { kind: 'if', label: 'إذا', badge: 'bg-warning/15 text-warning border-warning/30' },
  { kind: 'call', label: 'دالة F1/F2', badge: 'bg-secondary text-secondary-foreground border-border' },
];

let rSeq = 5000;
function createRobotCommand(kind: CmdKind, fn: 'F1' | 'F2' = 'F1'): Command {
  rSeq += 1;
  const id = `rc-${rSeq}`;
  if (kind === 'repeat') return { id, kind: 'repeat', times: 3, body: [] };
  if (kind === 'while') return { id, kind: 'while', sensor: 'path_ahead', negate: false, body: [] };
  if (kind === 'if') return { id, kind: 'if', sensor: 'on_item', negate: false, body: [], elseBody: [] };
  if (kind === 'call') return { id, kind: 'call', fn };
  return { id, kind };
}

const SENSORS: Sensor[] = ['path_ahead', 'wall_ahead', 'on_item', 'at_goal'];

const CMD_LABEL: Record<CmdKind, string> = {
  forward: 'تقدّم خطوة',
  left: 'انعطف يسارا',
  right: 'انعطف يمينا',
  pick: 'التقط عنصرا',
  drop: 'ضع عنصرا',
  repeat: 'كرّر',
  while: 'طالما',
  if: 'إذا',
  call: 'استدعاء دالة',
};

interface RobotCmdListProps {
  commands: Command[];
  onChange: (next: Command[]) => void;
  activeCmdId?: string | null;
  depth?: number;
  emptyLabel?: string;
}

const MiniAddBar: React.FC<{ onAdd: (cmd: Command) => void; compact?: boolean }> = ({ onAdd, compact }) => {
  const [open, setOpen] = useState(!compact);
  if (compact && !open) {
    return (
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
        className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <Plus className="h-3.5 w-3.5" />
        أضف أمرا بالداخل
      </Button>
    );
  }
  return (
    <div className="space-y-1.5 rounded-xl border border-border/80 bg-background/70 p-2">
      {compact && (
        <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
          <span>أضف أمرا:</span>
          <button type="button" onClick={() => setOpen(false)} className="hover:text-foreground">
            إخفاء
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {CMD_PALETTE.map((item) => (
          <button
            key={item.kind}
            type="button"
            onClick={() => {
              onAdd(createRobotCommand(item.kind));
              if (compact) setOpen(false);
            }}
            className={cn(
              'rounded-lg border px-2 py-1 text-xs font-bold transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              item.badge,
            )}
          >
            + {item.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export const RobotCommandList: React.FC<RobotCmdListProps> = ({
  commands,
  onChange,
  activeCmdId,
  depth = 0,
  emptyLabel = 'أضف أوامر من اللوحة أدناه لتحريك الروبوت.',
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const updateAt = (idx: number, cmd: Command) => {
    const copy = [...commands];
    copy[idx] = cmd;
    onChange(copy);
  };

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= commands.length) return;
    const copy = [...commands];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  };

  const removeAt = (idx: number) => {
    const copy = [...commands];
    copy.splice(idx, 1);
    onChange(copy);
  };

  const handleDropOn = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) return;
    const copy = [...commands];
    const [item] = copy.splice(dragIdx, 1);
    copy.splice(targetIdx, 0, item);
    setDragIdx(null);
    onChange(copy);
  };

  return (
    <div className={cn('space-y-1.5', depth > 0 && 'border-r-2 border-border pr-2.5')}>
      {commands.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">
          {emptyLabel}
        </div>
      )}

      {commands.map((cmd, idx) => {
        const isActive = activeCmdId === cmd.id;
        return (
          <div
            key={cmd.id}
            draggable
            onDragStart={(e) => {
              e.stopPropagation();
              setDragIdx(idx);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleDropOn(idx);
            }}
            onDragEnd={() => setDragIdx(null)}
            className={cn(
              'rounded-2xl border bg-card p-2 transition',
              isActive ? 'border-gold bg-accent/40 ring-2 ring-gold/70' : 'border-border',
              dragIdx === idx && 'opacity-50',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-muted-foreground" aria-hidden />
                <span className="text-xs font-black text-foreground">{CMD_LABEL[cmd.kind]}</span>

                {cmd.kind === 'repeat' && (
                  <label className="inline-flex items-center gap-1 text-xs">
                    <span className="sr-only">عدد مرات التكرار</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={cmd.times}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1));
                        updateAt(idx, { ...cmd, times: v });
                      }}
                      className="w-14 rounded-lg border border-border bg-background px-1.5 py-0.5 text-center font-mono text-xs font-bold text-foreground"
                      dir="ltr"
                    />
                    <span className="text-muted-foreground">مرات</span>
                  </label>
                )}

                {(cmd.kind === 'while' || cmd.kind === 'if') && (
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateAt(idx, { ...cmd, negate: !cmd.negate })}
                      className={cn(
                        'rounded-lg border px-2 py-0.5 text-[11px] font-bold',
                        cmd.negate
                          ? 'border-warning bg-warning/15 text-warning'
                          : 'border-border bg-background text-muted-foreground',
                      )}
                      aria-label="تبديل النفي"
                    >
                      {cmd.negate ? 'ليس' : 'يتحقق'}
                    </button>
                    <label>
                      <span className="sr-only">الحسّاس</span>
                      <select
                        value={cmd.sensor}
                        onChange={(e) => updateAt(idx, { ...cmd, sensor: e.target.value as Sensor })}
                        className="rounded-lg border border-border bg-background px-2 py-0.5 text-xs font-bold text-foreground"
                      >
                        {SENSORS.map((s) => (
                          <option key={s} value={s}>
                            {SENSOR_LABELS[s].ar}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                {cmd.kind === 'call' && (
                  <label>
                    <span className="sr-only">اختر الدالة</span>
                    <select
                      value={cmd.fn}
                      onChange={(e) => updateAt(idx, { ...cmd, fn: e.target.value as 'F1' | 'F2' })}
                      className="rounded-lg border border-border bg-background px-2 py-0.5 font-mono text-xs font-black text-primary"
                      dir="ltr"
                    >
                      <option value="F1">F1</option>
                      <option value="F2">F2</option>
                    </select>
                  </label>
                )}
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="تحريك الأمر لأعلى"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="تحريك الأمر لأسفل"
                  disabled={idx === commands.length - 1}
                  onClick={() => move(idx, 1)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="حذف الأمر"
                  onClick={() => removeAt(idx)}
                  className="rounded-lg p-1 text-destructive/80 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {(cmd.kind === 'repeat' || cmd.kind === 'while') && (
              <div className="mt-2">
                <RobotCommandList
                  commands={cmd.body}
                  onChange={(body) => updateAt(idx, { ...cmd, body })}
                  activeCmdId={activeCmdId}
                  depth={depth + 1}
                  emptyLabel="أضف أوامر داخل الحلقة."
                />
              </div>
            )}

            {cmd.kind === 'if' && (
              <div className="mt-2 space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-[11px] font-black text-success">
                    <CornerDownLeft className="h-3 w-3" />
                    عند تحقق الشرط:
                  </div>
                  <RobotCommandList
                    commands={cmd.body}
                    onChange={(body) => updateAt(idx, { ...cmd, body })}
                    activeCmdId={activeCmdId}
                    depth={depth + 1}
                    emptyLabel="أوامر «نعم»."
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-[11px] font-black text-warning">
                    <CornerDownLeft className="h-3 w-3" />
                    وإلا (اختياري):
                  </div>
                  <RobotCommandList
                    commands={cmd.elseBody ?? []}
                    onChange={(elseBody) => updateAt(idx, { ...cmd, elseBody })}
                    activeCmdId={activeCmdId}
                    depth={depth + 1}
                    emptyLabel="أوامر «وإلا» (اختياري)."
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}

      <MiniAddBar compact={depth > 0} onAdd={(c) => onChange([...commands, c])} />
    </div>
  );
};
