import React, { useState } from 'react';
import { Bug, CheckCircle2, Eye, HelpCircle, Play, Trophy, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import {
  BUG_CHALLENGES,
  FLOW_CHALLENGES,
  evaluateTests,
  type BugChallenge,
  type ChallengeEval,
  type ChallengeLevel,
  type FlowChallenge,
} from './flow-challenges';
import type { Stmt } from './flow-engine';

interface FlowchartPracticeProps {
  program: Stmt[];
  solvedIds: string[];
  activeChallengeId: string | null;
  onLoadProgram: (stmts: Stmt[], challengeId: string, sampleInputs: string) => void;
  onMarkSolved: (challengeId: string) => void;
  onAttempt: (item: string, correct: boolean) => void;
  onSkip: (item: string) => void;
}

type PracticeTab = 'challenges' | 'bugs';

export const FlowchartPractice: React.FC<FlowchartPracticeProps> = ({
  program,
  solvedIds,
  activeChallengeId,
  onLoadProgram,
  onMarkSolved,
  onAttempt,
  onSkip,
}) => {
  const [tab, setTab] = useState<PracticeTab>('challenges');
  const [levelFilter, setLevelFilter] = useState<'الكل' | ChallengeLevel>('الكل');
  const [shownHintId, setShownHintId] = useState<string | null>(null);
  const [shownSolId, setShownSolId] = useState<string | null>(null);
  const [lastEval, setLastEval] = useState<{ id: string; result: ChallengeEval } | null>(null);

  const activeFlow: FlowChallenge | undefined = FLOW_CHALLENGES.find((c) => c.id === activeChallengeId);
  const activeBug: BugChallenge | undefined = BUG_CHALLENGES.find((c) => c.id === activeChallengeId);
  const current = activeFlow ?? activeBug;

  const filteredChallenges =
    levelFilter === 'الكل' ? FLOW_CHALLENGES : FLOW_CHALLENGES.filter((c) => c.level === levelFilter);

  const handleCheck = () => {
    if (!current) return;
    const res = evaluateTests(program, current.tests);
    setLastEval({ id: current.id, result: res });
    onAttempt(`flowchart-${current.id}`, res.passed);
    if (res.passed) {
      onMarkSolved(current.id);
    }
  };

  const handleHint = () => {
    if (!current) return;
    setShownHintId(current.id);
    onSkip(`flowchart-${current.id}`);
  };

  const handleShowSolution = () => {
    if (!current) return;
    setShownSolId(current.id);
    onSkip(`flowchart-${current.id}`);
    onLoadProgram(current.solution, current.id, current.tests[0]?.inputs.join('\n') ?? '');
  };

  return (
    <LabPanel title="التحديات وتمارين جد الخطأ">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LabChoice
            label="اختر نوع التدريب"
            value={tab}
            onChange={(v) => setTab(v as PracticeTab)}
            options={[
              { id: 'challenges', label: `التحديات (${FLOW_CHALLENGES.length})` },
              { id: 'bugs', label: `جد الخطأ (${BUG_CHALLENGES.length})` },
            ]}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">
            <Trophy className="h-3.5 w-3.5 text-gold" />
            أنجزت {solvedIds.length} من {FLOW_CHALLENGES.length + BUG_CHALLENGES.length}
          </span>
        </div>

        {tab === 'challenges' && (
          <LabChoice
            label="تصفية حسب المستوى"
            value={levelFilter}
            onChange={(v) => setLevelFilter(v as 'الكل' | ChallengeLevel)}
            options={[
              { id: 'الكل', label: 'الكل' },
              { id: 'مبتدئ', label: 'مبتدئ' },
              { id: 'متوسط', label: 'متوسط' },
              { id: 'متقدم', label: 'متقدم' },
            ]}
          />
        )}

        {/* List */}
        <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
          {(tab === 'challenges' ? filteredChallenges : BUG_CHALLENGES).map((item) => {
            const solved = solvedIds.includes(item.id);
            const selected = activeChallengeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setLastEval(null);
                  onLoadProgram(item.starter, item.id, item.tests[0]?.inputs.join('\n') ?? '');
                }}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected
                    ? 'border-primary bg-primary/10 font-black text-foreground'
                    : 'border-border bg-background hover:border-primary/50',
                )}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {tab === 'bugs' && <Bug className="h-3.5 w-3.5 shrink-0 text-warning" />}
                  <span className="truncate">{item.title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                    {item.level}
                  </span>
                  {solved && <CheckCircle2 className="h-4 w-4 text-success" aria-label="تم الحل" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active challenge details */}
        {current && (
          <div className="space-y-3 rounded-2xl border border-border bg-background p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-foreground">{current.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{current.description}</p>
              </div>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-secondary-foreground">
                {current.tests.length} حالات اختبار
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={handleCheck} className="gap-1.5">
                <Play className="h-3.5 w-3.5" />
                تحقّق من الحل
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleHint} className="gap-1.5">
                <HelpCircle className="h-3.5 w-3.5" />
                تلميح
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleShowSolution} className="gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                عرض الحل النموذجي
              </Button>
            </div>

            {shownHintId === current.id && (
              <div className="rounded-xl border border-gold/40 bg-accent/50 p-2.5 text-xs text-accent-foreground">
                <strong>تلميح:</strong> {current.hint}
              </div>
            )}

            {activeBug && shownSolId === activeBug.id && (
              <div className="rounded-xl border border-primary/30 bg-primary/10 p-2.5 text-xs text-foreground">
                <strong>تفسير الخطأ:</strong> {activeBug.explanation}
              </div>
            )}

            {lastEval && lastEval.id === current.id && (
              <div aria-live="polite" className="space-y-2">
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold',
                    lastEval.result.passed
                      ? 'border-success/40 bg-success/10 text-success'
                      : 'border-destructive/40 bg-destructive/10 text-destructive',
                  )}
                >
                  {lastEval.result.passed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      أحسنت! اجتاز مخططك جميع حالات الاختبار ({lastEval.result.passedCount}/{lastEval.result.total}).
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 shrink-0" />
                      اجتاز {lastEval.result.passedCount} من أصل {lastEval.result.total} حالات اختبار. راجع النتائج أدناه.
                    </>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-1.5 pl-2">الحالة</th>
                        <th className="py-1.5 pl-2">المدخلات</th>
                        <th className="py-1.5 pl-2">المتوقع</th>
                        <th className="py-1.5">مخرجاتك</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lastEval.result.results.map((r, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-1.5 pl-2 font-bold">
                            {r.ok ? (
                              <span className="text-success">نجح</span>
                            ) : (
                              <span className="text-destructive">فشل</span>
                            )}
                          </td>
                          <td className="py-1.5 pl-2 font-mono" dir="ltr">
                            {r.inputs.join(', ')}
                          </td>
                          <td className="py-1.5 pl-2 font-mono">{r.expected.join(' ، ')}</td>
                          <td className="py-1.5 font-mono">
                            {r.stopped
                              ? 'توقف (حلقة طويلة)'
                              : r.error
                                ? `خطأ: ${r.error}`
                                : r.actual.join(' ، ') || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </LabPanel>
  );
};
