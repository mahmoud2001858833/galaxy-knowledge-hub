import React, { useState } from 'react';
import { CheckCircle2, Eye, Lightbulb, Play, Target, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import type { GoalSeekResult } from './sheet-engine';
import { goalSeek } from './sheet-engine';
import { SHEET_CHALLENGES, SHEET_LEVELS, verifyChallenge } from './sheet-lessons';
import type { SheetChallenge } from './sheet-lessons';
import { NumberInput } from '../shared/DraftInput';

export interface CondRule {
  enabled: boolean;
  op: '>' | '<';
  threshold: number;
  tone: 'success' | 'destructive';
}

interface ChallengesPanelProps {
  activeId: string | null;
  solvedIds: string[];
  cells: Record<string, string>;
  onLoadChallenge: (c: SheetChallenge) => void;
  onMarkSolved: (id: string) => void;
  onExitChallenge: () => void;
}

export const SheetChallengesPanel: React.FC<ChallengesPanelProps> = ({
  activeId,
  solvedIds,
  cells,
  onLoadChallenge,
  onMarkSolved,
  onExitChallenge,
}) => {
  const practice = useToolPractice();
  const [levelFilter, setLevelFilter] = useState<'1' | '2' | '3' | '4'>('1');
  const [feedback, setFeedback] = useState<{ passed: boolean; message: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const active = activeId ? SHEET_CHALLENGES.find((c) => c.id === activeId) ?? null : null;
  const visible = SHEET_CHALLENGES.filter((c) => String(c.level) === levelFilter);

  const selectChallenge = (c: SheetChallenge) => {
    setFeedback(null);
    setShowHint(false);
    setShowSolution(false);
    onLoadChallenge(c);
  };

  const handleCheck = () => {
    if (!active) return;
    const res = verifyChallenge(active, cells);
    setFeedback(res);
    practice.attempt(active.id, res.passed);
    if (res.passed) onMarkSolved(active.id);
  };

  const handleShowHint = () => {
    if (!active) return;
    setShowHint(true);
    practice.skip(active.id);
  };

  const handleShowSolution = () => {
    if (!active) return;
    setShowSolution(true);
    practice.skip(active.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
          <Trophy className="h-4 w-4 text-gold" />
          <span>أنجزت {solvedIds.length} من {SHEET_CHALLENGES.length} تحديا</span>
        </div>
        {active && (
          <Button type="button" size="sm" variant="outline" onClick={() => { setFeedback(null); onExitChallenge(); }}>
            عودة إلى الوضع الحر
          </Button>
        )}
      </div>

      <LabChoice
        label="اختر مستوى التحديات"
        value={levelFilter}
        onChange={(v) => setLevelFilter(v as '1' | '2' | '3' | '4')}
        options={SHEET_LEVELS.map((l) => ({ id: String(l.level), label: l.title }))}
      />

      <div className="grid gap-2 sm:grid-cols-2">
        {visible.map((c) => {
          const isSolved = solvedIds.includes(c.id);
          const isCurrent = active?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => selectChallenge(c)}
              className={cn(
                'flex items-start justify-between gap-2 rounded-2xl border p-3 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isCurrent
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-card hover:border-primary/40',
              )}
            >
              <div className="space-y-0.5">
                <div className="text-xs font-black text-foreground">{c.title}</div>
                <div className="text-[11px] text-muted-foreground">
                  الخلية الهدف: <code dir="ltr" className="font-mono font-bold text-primary">{(c.targets ?? [c.target]).join(', ')}</code>
                </div>
              </div>
              {isSolved && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="تم الحل" />}
            </button>
          );
        })}
      </div>

      {active && (
        <LabPanel title={`التحدي النشط: ${active.title}`}>
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-foreground">{active.prompt}</p>
            <div className="text-xs text-muted-foreground">
              الخلايا المطلوبة:{' '}
              <code dir="ltr" className="rounded bg-accent px-1.5 py-0.5 font-mono font-bold text-accent-foreground">
                {(active.targets ?? [active.target]).join(' ، ')}
              </code>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={handleCheck} className="gap-1.5">
                <Play className="h-3.5 w-3.5" /> تحقّق من الإجابة
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleShowHint} className="gap-1.5">
                <Lightbulb className="h-3.5 w-3.5" /> تلميح
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleShowSolution} className="gap-1.5">
                <Eye className="h-3.5 w-3.5" /> اعرض الحل
              </Button>
            </div>

            {showHint && (
              <div className="rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-xs text-foreground">
                <strong className="font-black">تلميح: </strong>
                <span dir="ltr" className="font-mono">{active.hint}</span>
              </div>
            )}

            {showSolution && (
              <div className="rounded-xl border border-border bg-muted/60 p-2.5 text-xs">
                <div className="mb-1 font-black text-foreground">الحل المقترح:</div>
                <div className="space-y-1 font-mono" dir="ltr">
                  {Object.entries(active.solution).map(([cell, formula]) => (
                    <div key={cell} className="text-foreground">
                      <span className="font-bold text-primary">{cell}</span>: {formula}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {feedback && (
              <div
                aria-live="polite"
                className={cn(
                  'rounded-xl border p-3 text-xs font-bold',
                  feedback.passed
                    ? 'border-success/50 bg-success/10 text-success'
                    : 'border-destructive/50 bg-destructive/10 text-destructive',
                )}
              >
                {feedback.passed ? '✓ ' : '✗ '}
                {feedback.message}
              </div>
            )}
          </div>
        </LabPanel>
      )}
    </div>
  );
};

interface GoalSeekPanelProps {
  cells: Record<string, string>;
  onApplyValue: (cellId: string, val: string) => void;
}

export const SheetGoalSeekPanel: React.FC<GoalSeekPanelProps> = ({ cells, onApplyValue }) => {
  const [targetCell, setTargetCell] = useState('B7');
  const [desiredValue, setDesiredValue] = useState('300');
  const [varCell, setVarCell] = useState('B2');
  const [result, setResult] = useState<GoalSeekResult | null>(null);

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(desiredValue);
    setResult(goalSeek(cells, targetCell, num, varCell));
  };

  return (
    <form onSubmit={handleRun} className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        تحليل ماذا لو (What-If / Goal Seek): ابحث عن القيمة اللازمة في خلية متغيرة لكي تصل خلية صيغة إلى القيمة التي تريدها.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor="gs-target" className="block text-xs font-bold text-foreground">الخلية الهدف (تحتوي صيغة)</label>
          <input
            id="gs-target"
            type="text"
            dir="ltr"
            value={targetCell}
            onChange={(e) => setTargetCell(e.target.value.toUpperCase())}
            placeholder="B7"
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="gs-value" className="block text-xs font-bold text-foreground">القيمة المطلوبة</label>
          <input
            id="gs-value"
            type="number"
            step="any"
            dir="ltr"
            value={desiredValue}
            onChange={(e) => setDesiredValue(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="gs-var" className="block text-xs font-bold text-foreground">بتغيير الخلية</label>
          <input
            id="gs-var"
            type="text"
            dir="ltr"
            value={varCell}
            onChange={(e) => setVarCell(e.target.value.toUpperCase())}
            placeholder="B2"
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" className="gap-1.5">
          <Target className="h-3.5 w-3.5" /> احسب القيمة
        </Button>
        {result && result.found && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onApplyValue(varCell, String(result.variableValue))}
          >
            طبّق القيمة في {varCell}
          </Button>
        )}
      </div>

      {result && (
        <div
          aria-live="polite"
          className={cn(
            'rounded-xl border p-3 text-xs',
            result.found
              ? 'border-success/40 bg-success/10 text-foreground'
              : 'border-destructive/40 bg-destructive/10 text-destructive',
          )}
        >
          {result.found ? (
            <div className="space-y-1">
              <div className="font-black text-success">تم إيجاد الحل ({result.iterations} خطوة)</div>
              <div>
                ضع <code dir="ltr" className="font-mono font-bold">{fmt(result.variableValue, 4)}</code> في الخلية{' '}
                <code dir="ltr" className="font-mono font-bold">{varCell}</code> فتصبح قيمة{' '}
                <code dir="ltr" className="font-mono font-bold">{targetCell}</code> تساوي{' '}
                <code dir="ltr" className="font-mono font-bold">{fmt(result.achieved, 4)}</code>.
              </div>
            </div>
          ) : (
            <div className="font-bold">{result.error ?? 'تعذر إيجاد قيمة تحقق الهدف.'}</div>
          )}
        </div>
      )}
    </form>
  );
};

interface DataToolsPanelProps {
  condRule: CondRule;
  onCondRuleChange: (r: CondRule) => void;
  sortCols: { colIndex: number; label: string }[];
  onSort: (colIndex: number, asc: boolean) => void;
}

export const SheetDataToolsPanel: React.FC<DataToolsPanelProps> = ({
  condRule,
  onCondRuleChange,
  sortCols,
  onSort,
}) => {
  const [sortCol, setSortCol] = useState<number>(sortCols[0]?.colIndex ?? 0);
  const effectiveSortCol = sortCols.some((c) => c.colIndex === sortCol) ? sortCol : (sortCols[0]?.colIndex ?? 0);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <LabPanel title="فرز النطاق المحدد (Sort)">
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            حدّد صفوف البيانات (دون صف العناوين إن أردت بقاء العنوان في الأعلى)، ثم اختر عمود الفرز.
          </p>
          <div className="space-y-1">
            <label htmlFor="sort-col-select" className="block text-xs font-bold text-foreground">عمود الفرز</label>
            <select
              id="sort-col-select"
              value={effectiveSortCol}
              onChange={(e) => setSortCol(Number(e.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {sortCols.map((c) => (
                <option key={c.colIndex} value={c.colIndex}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => onSort(effectiveSortCol, true)}>فرز تصاعدي (A→Z)</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => onSort(effectiveSortCol, false)}>فرز تنازلي (Z→A)</Button>
          </div>
        </div>
      </LabPanel>

      <LabPanel title="التنسيق الشرطي (Conditional Formatting)">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              checked={condRule.enabled}
              onChange={(e) => onCondRuleChange({ ...condRule, enabled: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            تفعيل تمييز الخلايا الرقمية
          </label>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label htmlFor="cf-op" className="block text-[11px] font-bold text-muted-foreground">الشرط</label>
              <select
                id="cf-op"
                value={condRule.op}
                onChange={(e) => onCondRuleChange({ ...condRule, op: e.target.value as '>' | '<' })}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-xs text-foreground"
              >
                <option value=">">أكبر من (&gt;)</option>
                <option value="<">أصغر من (&lt;)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="cf-val" className="block text-[11px] font-bold text-muted-foreground">القيمة</label>
              <NumberInput
                id="cf-val"
                dir="ltr"
                value={condRule.threshold}
                onNumber={(n) => onCondRuleChange({ ...condRule, threshold: n })}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 font-mono text-xs text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="cf-tone" className="block text-[11px] font-bold text-muted-foreground">التمييز</label>
              <select
                id="cf-tone"
                value={condRule.tone}
                onChange={(e) => onCondRuleChange({ ...condRule, tone: e.target.value as 'success' | 'destructive' })}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-xs text-foreground"
              >
                <option value="success">نجاح (أخضر)</option>
                <option value="destructive">تنبيه (أحمر)</option>
              </select>
            </div>
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
