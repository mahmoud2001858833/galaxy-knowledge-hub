import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { FIX_PUZZLES, type FixEdge } from './perspective-math';

const W = 640;
const H = 400;

interface AnswerRecord {
  choice: string; // edge id or 'none'
  correct: boolean;
}

export const PerspectiveFix: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>({});
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});
  const [hoveredEdge, setHoveredEdge] = useState<string | null>(null);

  const puzzle = FIX_PUZZLES[index];
  const record = answers[puzzle.id];
  const hintVisible = Boolean(shownHints[puzzle.id]);

  const solvedCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  const submitChoice = (choice: string) => {
    if (record) return;
    const isCorrect = choice === (puzzle.wrongEdgeId ?? 'none');
    attempt(puzzle.id, isCorrect);
    setAnswers((prev) => ({ ...prev, [puzzle.id]: { choice, correct: isCorrect } }));
  };

  const revealHint = () => {
    if (!hintVisible && !record) {
      skip(puzzle.id);
    }
    setShownHints((prev) => ({ ...prev, [puzzle.id]: true }));
  };

  const resetPractice = () => {
    setAnswers({});
    setShownHints({});
    setIndex(0);
  };

  // Extend a segment far in its drawn direction to illustrate where it actually points
  const extendRay = (e: FixEdge, scale = 4.5): [number, number] => {
    const dx = e.x2 - e.x1;
    const dy = e.y2 - e.y1;
    return [e.x1 + dx * scale, e.y1 + dy * scale];
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title={`التمرين ${index + 1} من ${FIX_PUZZLES.length}`}>
            <div className="space-y-3">
              <div className="text-sm font-black text-foreground">{puzzle.title}</div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                افحص خطوط الصندوق. اضغط على الخط الذي لا يتجه نحو نقطة التلاشي الصحيحة، أو اختر «الرسم صحيح بالكامل» إذا كانت كل الخطوط دقيقة.
              </p>

              {/* Keyboard-accessible list of edges */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">اختر الخط من الرسم أو من الأزرار:</div>
                <div className="flex flex-wrap gap-1.5">
                  {puzzle.edges.map((e) => {
                    const isPicked = record?.choice === e.id;
                    const isActualWrong = record && e.isWrong;
                    return (
                      <Button
                        key={e.id}
                        type="button"
                        size="sm"
                        variant={isActualWrong ? 'destructive' : isPicked ? 'default' : 'outline'}
                        disabled={Boolean(record)}
                        onMouseEnter={() => setHoveredEdge(e.id)}
                        onMouseLeave={() => setHoveredEdge(null)}
                        onFocus={() => setHoveredEdge(e.id)}
                        onBlur={() => setHoveredEdge(null)}
                        onClick={() => submitChoice(e.id)}
                      >
                        {e.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  variant={record?.choice === 'none' ? 'default' : 'outline'}
                  disabled={Boolean(record)}
                  onClick={() => submitChoice('none')}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  الرسم صحيح بالكامل
                </Button>
                {!record && (
                  <Button type="button" variant="outline" size="sm" onClick={revealHint} className="gap-1.5">
                    <HelpCircle className="h-4 w-4" />
                    تلميح
                  </Button>
                )}
              </div>

              {hintVisible && (
                <div className="rounded-2xl border border-border bg-accent/50 p-3 text-xs leading-relaxed text-accent-foreground" aria-live="polite">
                  <strong>تلميح:</strong> {puzzle.hint}
                </div>
              )}

              {record && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                    record.correct
                      ? 'border-success/40 bg-success/10 text-foreground'
                      : 'border-destructive/40 bg-destructive/10 text-foreground'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-black">
                    {record.correct ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-success" />
                        إجابة صحيحة
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-destructive" />
                        لاحظ امتداد الخطوط على الرسم
                      </>
                    )}
                  </div>
                  <p>{puzzle.explanation}</p>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="التنقل بين التمارين">
            <div className="flex flex-wrap gap-1.5">
              {FIX_PUZZLES.map((p, i) => {
                const a = answers[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`التمرين ${i + 1}${a ? (a.correct ? ' (صحيح)' : ' (مراجعة)') : ''}`}
                    className={`h-8 w-8 rounded-full border text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      i === index
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : a?.correct
                          ? 'border-success/50 bg-success/15 text-success'
                          : a
                            ? 'border-destructive/50 bg-destructive/15 text-destructive'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {index < FIX_PUZZLES.length - 1 && (
                <Button type="button" size="sm" onClick={() => setIndex((i) => i + 1)}>
                  التمرين التالي
                </Button>
              )}
              {solvedCount > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={resetPractice} className="gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" />
                  أعد كل التمارين
                </Button>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`تمرين تصحيح المنظور: ${puzzle.title}. اضغط على أي خط لفحص اتجاهه نحو نقطة التلاشي.`}
          className="block h-auto w-full select-none"
        >
          {/* Horizon line */}
          <line
            x1={16}
            y1={puzzle.horizonY}
            x2={W - 16}
            y2={puzzle.horizonY}
            strokeWidth={1.6}
            strokeDasharray="7 5"
            style={{ stroke: 'hsl(var(--gold))' }}
          />
          <text
            x={W - 20}
            y={puzzle.horizonY - 8}
            textAnchor="end"
            className="text-[11px] font-bold"
            style={{ fill: 'hsl(var(--gold))' }}
          >
            خط الأفق
          </text>

          {/* After answering: show extension lines to VPs and highlight the miss */}
          {record &&
            puzzle.edges.map((e) => {
              if (e.isWrong) {
                const [ex, ey] = extendRay(e, 3.8);
                return (
                  <g key={`ext-${e.id}`}>
                    {/* Extension of the wrong drawn line */}
                    <line
                      x1={e.x1}
                      y1={e.y1}
                      x2={ex}
                      y2={ey}
                      strokeWidth={1.8}
                      strokeDasharray="5 4"
                      className="stroke-destructive"
                    />
                    {/* Corrected line */}
                    {e.correctX2 !== undefined && e.correctY2 !== undefined && (
                      <>
                        <line
                          x1={e.x1}
                          y1={e.y1}
                          x2={e.correctX2}
                          y2={e.correctY2}
                          strokeWidth={3}
                          className="stroke-success"
                        />
                        {e.vpIndex !== null && (
                          <line
                            x1={e.x1}
                            y1={e.y1}
                            x2={puzzle.vps[e.vpIndex][0]}
                            y2={puzzle.vps[e.vpIndex][1]}
                            strokeWidth={1.3}
                            strokeDasharray="4 4"
                            className="stroke-success"
                            opacity={0.75}
                          />
                        )}
                      </>
                    )}
                  </g>
                );
              }
              if (e.vpIndex !== null) {
                const vp = puzzle.vps[e.vpIndex];
                return (
                  <line
                    key={`ok-ext-${e.id}`}
                    x1={e.x1}
                    y1={e.y1}
                    x2={vp[0]}
                    y2={vp[1]}
                    strokeWidth={1}
                    strokeDasharray="3 4"
                    className="stroke-muted-foreground"
                    opacity={0.45}
                  />
                );
              }
              return null;
            })}

          {/* Box edges with wide clickable hit targets */}
          {puzzle.edges.map((e, idx) => {
            const isHover = hoveredEdge === e.id && !record;
            const isWrongRevealed = Boolean(record) && e.isWrong;
            const isPickedWrong = Boolean(record) && record.choice === e.id && !e.isWrong;
            const mx = (e.x1 + e.x2) / 2;
            const my = (e.y1 + e.y2) / 2;
            return (
              <g
                key={e.id}
                className={record ? '' : 'cursor-pointer'}
                onMouseEnter={() => setHoveredEdge(e.id)}
                onMouseLeave={() => setHoveredEdge(null)}
                onClick={() => submitChoice(e.id)}
              >
                <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="transparent" strokeWidth={18} />
                <line
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  strokeLinecap="round"
                  strokeWidth={isWrongRevealed || isHover ? 4 : 2.6}
                  className={
                    isWrongRevealed
                      ? 'stroke-destructive'
                      : isPickedWrong
                        ? 'stroke-warning'
                        : isHover
                          ? 'stroke-primary'
                          : 'stroke-foreground'
                  }
                />
                <circle
                  cx={mx}
                  cy={my}
                  r={9}
                  className={
                    isWrongRevealed
                      ? 'fill-destructive'
                      : isHover
                        ? 'fill-primary'
                        : 'fill-card stroke-border'
                  }
                  strokeWidth={1.2}
                />
                <text
                  x={mx}
                  y={my + 3.5}
                  textAnchor="middle"
                  className={`pointer-events-none text-[10px] font-black ${
                    isWrongRevealed || isHover ? 'fill-primary-foreground' : 'fill-foreground'
                  }`}
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}

          {/* Vanishing points */}
          {puzzle.vps.map((vp, i) => (
            <g key={`vp-${i}`}>
              <circle
                cx={vp[0]}
                cy={vp[1]}
                r={6.5}
                style={{ fill: i === 0 ? 'hsl(var(--chart-1))' : 'hsl(var(--chart-2))' }}
                className="stroke-card"
                strokeWidth={2}
              />
              <text
                x={vp[0]}
                y={vp[1] - 11}
                textAnchor="middle"
                className="text-[11px] font-black"
                style={{ fill: i === 0 ? 'hsl(var(--chart-1))' : 'hsl(var(--chart-2))' }}
              >
                ن.ت {i + 1}
              </text>
            </g>
          ))}
        </svg>
      }
      footer={
        <LabReadouts
          items={[
            { label: 'التمارين المحلولة', value: `${solvedCount}/${FIX_PUZZLES.length}` },
            { label: 'الإجابات الصحيحة', value: String(correctCount), tone: 'success' },
            { label: 'نقاط التلاشي', value: puzzle.kind === 'one-point' ? '1' : '2', tone: 'gold' },
            { label: 'عدد الخطوط', value: String(puzzle.edges.length), tone: 'warning' },
          ]}
        />
      }
    />
  );
};
