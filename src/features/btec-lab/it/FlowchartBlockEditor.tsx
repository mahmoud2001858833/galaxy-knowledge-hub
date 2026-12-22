import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  CornerDownLeft,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { InputValueType, Stmt } from './flow-engine';

export type StmtKind = Stmt['kind'];

const STMT_KINDS: { kind: StmtKind; label: string; en: string }[] = [
  { kind: 'input', label: 'إدخال', en: 'Input' },
  { kind: 'assign', label: 'حساب / تعيين', en: 'Assign' },
  { kind: 'output', label: 'طباعة', en: 'Output' },
  { kind: 'if', label: 'شرط (إذا)', en: 'If' },
  { kind: 'while', label: 'تكرار (طالما)', en: 'While' },
  { kind: 'for', label: 'تكرار (لكل)', en: 'For' },
  { kind: 'comment', label: 'ملاحظة', en: 'Comment' },
];

let uidSeq = 1000;
function nextStmtId(): string {
  uidSeq += 1;
  return `st-${uidSeq}`;
}

function createStmt(kind: StmtKind): Stmt {
  const id = nextStmtId();
  switch (kind) {
    case 'input':
      return { id, kind: 'input', varName: 'س', inputType: 'number' };
    case 'output':
      return { id, kind: 'output', expr: 'س' };
    case 'assign':
      return { id, kind: 'assign', varName: 'س', expr: '0' };
    case 'if':
      return { id, kind: 'if', condition: 'س > 0', thenBody: [], elseBody: [] };
    case 'while':
      return { id, kind: 'while', condition: 'س > 0', body: [] };
    case 'for':
      return { id, kind: 'for', varName: 'ع', start: '1', end: '5', step: '1', body: [] };
    case 'comment':
      return { id, kind: 'comment', text: 'شرح خطوة الخوارزمية' };
  }
}

function cloneWithFreshIds(st: Stmt): Stmt {
  const id = nextStmtId();
  if (st.kind === 'if') {
    return {
      ...st,
      id,
      thenBody: st.thenBody.map(cloneWithFreshIds),
      elseBody: st.elseBody.map(cloneWithFreshIds),
    };
  }
  if (st.kind === 'while' || st.kind === 'for') {
    return { ...st, id, body: st.body.map(cloneWithFreshIds) };
  }
  return { ...st, id };
}

const KIND_BADGE: Record<StmtKind, string> = {
  input: 'bg-primary/15 text-primary border-primary/30',
  output: 'bg-primary/15 text-primary border-primary/30',
  assign: 'bg-accent text-accent-foreground border-gold/40',
  if: 'bg-warning/15 text-warning border-warning/30',
  while: 'bg-success/15 text-success border-success/30',
  for: 'bg-success/15 text-success border-success/30',
  comment: 'bg-muted text-muted-foreground border-border',
};

const KIND_LABEL: Record<StmtKind, string> = {
  input: 'إدخال',
  output: 'طباعة',
  assign: 'تعيين',
  if: 'إذا',
  while: 'طالما',
  for: 'لكل',
  comment: 'ملاحظة',
};

interface BlockListProps {
  stmts: Stmt[];
  onChange: (next: Stmt[]) => void;
  activeStmtId?: string | null;
  errorStmtId?: string | null;
  selectedStmtId?: string | null;
  onSelect: (id: string) => void;
  depth?: number;
  emptyLabel?: string;
}

const AddPicker: React.FC<{ onPick: (kind: StmtKind) => void; label: string; compact?: boolean }> = ({
  onPick,
  label,
  compact,
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <Button
        type="button"
        size="sm"
        variant={compact ? 'ghost' : 'outline'}
        className={cn('h-7 gap-1 text-xs', compact && 'px-2 text-muted-foreground hover:text-foreground')}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={label}
      >
        <Plus className="h-3.5 w-3.5" />
        {label}
      </Button>
      {open && (
        <div
          role="menu"
          className="mt-1.5 flex flex-wrap gap-1 rounded-2xl border border-border bg-card p-2 shadow-md"
        >
          {STMT_KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              role="menuitem"
              onClick={() => {
                onPick(k.kind);
                setOpen(false);
              }}
              className="rounded-xl border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground transition hover:border-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {k.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const FlowchartBlockList: React.FC<BlockListProps> = ({
  stmts,
  onChange,
  activeStmtId,
  errorStmtId,
  selectedStmtId,
  onSelect,
  depth = 0,
  emptyLabel = 'لا توجد أوامر هنا بعد. أضف أول أمر.',
}) => {
  const [insertAt, setInsertAt] = useState<{ index: number; pos: 'before' | 'after' } | null>(null);

  const updateAt = (index: number, nextStmt: Stmt) => {
    const copy = [...stmts];
    copy[index] = nextStmt;
    onChange(copy);
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= stmts.length) return;
    const copy = [...stmts];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  };

  const duplicateAt = (index: number) => {
    const copy = [...stmts];
    const cloned = cloneWithFreshIds(copy[index]);
    copy.splice(index + 1, 0, cloned);
    onChange(copy);
    onSelect(cloned.id);
  };

  const removeAt = (index: number) => {
    const copy = [...stmts];
    copy.splice(index, 1);
    onChange(copy);
  };

  const insertKind = (index: number, kind: StmtKind) => {
    const item = createStmt(kind);
    const copy = [...stmts];
    copy.splice(index, 0, item);
    onChange(copy);
    onSelect(item.id);
    setInsertAt(null);
  };

  return (
    <div className={cn('space-y-2', depth > 0 && 'border-r-2 border-border pr-2.5 sm:pr-3')}>
      {stmts.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">
          {emptyLabel}
        </div>
      )}

      {stmts.map((st, idx) => {
        const isActive = activeStmtId === st.id;
        const isErr = errorStmtId === st.id;
        const isSelected = selectedStmtId === st.id;
        const showingBefore = insertAt?.index === idx && insertAt.pos === 'before';
        const showingAfter = insertAt?.index === idx && insertAt.pos === 'after';

        return (
          <div key={st.id} className="space-y-1.5">
            {showingBefore && (
              <div className="rounded-xl border border-primary/40 bg-primary/5 p-2">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-primary">
                  <span>إضافة أمر قبل هذه الكتلة:</span>
                  <button
                    type="button"
                    onClick={() => setInsertAt(null)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    إلغاء
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {STMT_KINDS.map((k) => (
                    <button
                      key={k.kind}
                      type="button"
                      onClick={() => insertKind(idx, k.kind)}
                      className="rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground hover:border-primary"
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div
              onClick={(e) => {
                e.stopPropagation();
                onSelect(st.id);
              }}
              className={cn(
                'rounded-2xl border bg-card p-2.5 transition',
                isErr
                  ? 'border-destructive ring-2 ring-destructive/40'
                  : isActive
                    ? 'border-gold bg-accent/35 ring-2 ring-gold/60'
                    : isSelected
                      ? 'border-primary/70'
                      : 'border-border',
              )}
            >
              {/* Header row */}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-black',
                      KIND_BADGE[st.kind],
                    )}
                  >
                    {KIND_LABEL[st.kind]}
                  </span>
                  {isActive && (
                    <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-black text-gold-foreground">
                      الخطوة الحالية
                    </span>
                  )}
                  {isErr && (
                    <span className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-black text-destructive-foreground">
                      خطأ
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label="إضافة أمر قبل"
                    title="إضافة أمر قبل"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInsertAt(showingBefore ? null : { index: idx, pos: 'before' });
                    }}
                    className="rounded-lg px-1.5 py-1 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    +قبل
                  </button>
                  <button
                    type="button"
                    aria-label="إضافة أمر بعد"
                    title="إضافة أمر بعد"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInsertAt(showingAfter ? null : { index: idx, pos: 'after' });
                    }}
                    className="rounded-lg px-1.5 py-1 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    +بعد
                  </button>
                  <button
                    type="button"
                    aria-label="تحريك لأعلى"
                    title="تحريك لأعلى"
                    disabled={idx === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      move(idx, -1);
                    }}
                    className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="تحريك لأسفل"
                    title="تحريك لأسفل"
                    disabled={idx === stmts.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      move(idx, 1);
                    }}
                    className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="تكرار الأمر"
                    title="تكرار الأمر"
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateAt(idx);
                    }}
                    className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="حذف الأمر"
                    title="حذف الأمر"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAt(idx);
                    }}
                    className="rounded-lg p-1 text-destructive/80 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Fields per kind */}
              {st.kind === 'input' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-muted-foreground">اسم المتغير</span>
                    <input
                      type="text"
                      value={st.varName}
                      onChange={(e) => updateAt(idx, { ...st, varName: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="مثل: العلامة"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-muted-foreground">نوع القيمة</span>
                    <select
                      value={st.inputType ?? 'number'}
                      onChange={(e) => updateAt(idx, { ...st, inputType: e.target.value as InputValueType })}
                      className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="number">عدد (float)</option>
                      <option value="int">عدد صحيح (int)</option>
                      <option value="string">نص (str)</option>
                    </select>
                  </label>
                </div>
              )}

              {st.kind === 'assign' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-muted-foreground">المتغير</span>
                    <input
                      type="text"
                      value={st.varName}
                      onChange={(e) => updateAt(idx, { ...st, varName: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-muted-foreground">القيمة أو التعبير</span>
                    <input
                      type="text"
                      value={st.expr}
                      onChange={(e) => updateAt(idx, { ...st, expr: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="مثل: المجموع + ع"
                    />
                  </label>
                </div>
              )}

              {st.kind === 'output' && (
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-muted-foreground">ما يُطبع (تعبير أو نص بين علامتي اقتباس)</span>
                  <input
                    type="text"
                    value={st.expr}
                    onChange={(e) => updateAt(idx, { ...st, expr: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder='مثل: "ناجح" أو المجموع'
                  />
                </label>
              )}

              {st.kind === 'comment' && (
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-muted-foreground">نص الملاحظة</span>
                  <input
                    type="text"
                    value={st.text}
                    onChange={(e) => updateAt(idx, { ...st, text: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-sm text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
              )}

              {st.kind === 'if' && (
                <div className="space-y-3">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-muted-foreground">الشرط</span>
                    <input
                      type="text"
                      value={st.condition}
                      onChange={(e) => updateAt(idx, { ...st, condition: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="مثل: العلامة >= 50"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-black text-success">
                      <CornerDownLeft className="h-3.5 w-3.5" />
                      فرع «نعم» (إذا تحقق الشرط):
                    </div>
                    <FlowchartBlockList
                      stmts={st.thenBody}
                      onChange={(thenBody) => updateAt(idx, { ...st, thenBody })}
                      activeStmtId={activeStmtId}
                      errorStmtId={errorStmtId}
                      selectedStmtId={selectedStmtId}
                      onSelect={onSelect}
                      depth={depth + 1}
                      emptyLabel="فرع «نعم» فارغ."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-black text-warning">
                      <CornerDownLeft className="h-3.5 w-3.5" />
                      فرع «وإلا / لا» (اختياري):
                    </div>
                    <FlowchartBlockList
                      stmts={st.elseBody}
                      onChange={(elseBody) => updateAt(idx, { ...st, elseBody })}
                      activeStmtId={activeStmtId}
                      errorStmtId={errorStmtId}
                      selectedStmtId={selectedStmtId}
                      onSelect={onSelect}
                      depth={depth + 1}
                      emptyLabel="فرع «وإلا» فارغ (اختياري)."
                    />
                  </div>
                </div>
              )}

              {st.kind === 'while' && (
                <div className="space-y-3">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-muted-foreground">شرط الاستمرار (طالما)</span>
                    <input
                      type="text"
                      value={st.condition}
                      onChange={(e) => updateAt(idx, { ...st, condition: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="مثل: ن > 0"
                    />
                  </label>
                  <FlowchartBlockList
                    stmts={st.body}
                    onChange={(body) => updateAt(idx, { ...st, body })}
                    activeStmtId={activeStmtId}
                    errorStmtId={errorStmtId}
                    selectedStmtId={selectedStmtId}
                    onSelect={onSelect}
                    depth={depth + 1}
                    emptyLabel="جسم حلقة «طالما» فارغ."
                  />
                </div>
              )}

              {st.kind === 'for' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <label className="block space-y-1 text-xs">
                      <span className="font-bold text-muted-foreground">العدّاد</span>
                      <input
                        type="text"
                        value={st.varName}
                        onChange={(e) => updateAt(idx, { ...st, varName: e.target.value })}
                        className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <span className="font-bold text-muted-foreground">من</span>
                      <input
                        type="text"
                        value={st.start}
                        onChange={(e) => updateAt(idx, { ...st, start: e.target.value })}
                        className="w-full rounded-xl border border-border bg-background px-2 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <span className="font-bold text-muted-foreground">إلى</span>
                      <input
                        type="text"
                        value={st.end}
                        onChange={(e) => updateAt(idx, { ...st, end: e.target.value })}
                        className="w-full rounded-xl border border-border bg-background px-2 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <span className="font-bold text-muted-foreground">الخطوة</span>
                      <input
                        type="text"
                        value={st.step ?? '1'}
                        onChange={(e) => updateAt(idx, { ...st, step: e.target.value })}
                        className="w-full rounded-xl border border-border bg-background px-2 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                  </div>
                  <FlowchartBlockList
                    stmts={st.body}
                    onChange={(body) => updateAt(idx, { ...st, body })}
                    activeStmtId={activeStmtId}
                    errorStmtId={errorStmtId}
                    selectedStmtId={selectedStmtId}
                    onSelect={onSelect}
                    depth={depth + 1}
                    emptyLabel="جسم حلقة «لكل» فارغ."
                  />
                </div>
              )}
            </div>

            {showingAfter && (
              <div className="rounded-xl border border-primary/40 bg-primary/5 p-2">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-primary">
                  <span>إضافة أمر بعد هذه الكتلة:</span>
                  <button
                    type="button"
                    onClick={() => setInsertAt(null)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    إلغاء
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {STMT_KINDS.map((k) => (
                    <button
                      key={k.kind}
                      type="button"
                      onClick={() => insertKind(idx + 1, k.kind)}
                      className="rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground hover:border-primary"
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      <div className="pt-1">
        <AddPicker
          label={depth === 0 ? 'إضافة أمر جديد' : 'إضافة أمر هنا'}
          compact={depth > 0}
          onPick={(kind) => insertKind(stmts.length, kind)}
        />
      </div>
    </div>
  );
};
