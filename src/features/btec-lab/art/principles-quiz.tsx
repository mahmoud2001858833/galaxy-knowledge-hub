import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { PRINCIPLE_MAP, QUIZ, type PrincipleId, type QuizSceneType } from './principles';

const QuizCompositionSvg: React.FC<{ sceneType: QuizSceneType; alt: string }> = ({ sceneType, alt }) => (
  <svg viewBox="0 0 360 220" className="block h-auto w-full rounded-2xl border border-border bg-background" role="img" aria-label={alt}>
    {sceneType === 'sym-balance' && (
      <g>
        <line x1={180} y1={18} x2={180} y2={202} className="stroke-border" strokeDasharray="5 5" strokeWidth={1.5} />
        <rect x={44} y={54} width={96} height={112} rx={14} style={{ fill: 'hsl(var(--primary))' }} />
        <rect x={220} y={54} width={96} height={112} rx={14} style={{ fill: 'hsl(var(--primary))' }} />
        <circle cx={92} cy={110} r={22} style={{ fill: 'hsl(var(--gold))' }} />
        <circle cx={268} cy={110} r={22} style={{ fill: 'hsl(var(--gold))' }} />
      </g>
    )}
    {sceneType === 'focal-emphasis' && (
      <g>
        {[0, 1, 2, 3, 4].map((c) =>
          [0, 1, 2].map((r) => {
            const isFocal = c === 3 && r === 1;
            return (
              <circle
                key={`${c}-${r}`}
                cx={60 + c * 60}
                cy={54 + r * 56}
                r={isFocal ? 24 : 13}
                style={{ fill: isFocal ? 'hsl(var(--chart-5))' : 'hsl(var(--muted-foreground) / 0.35)' }}
              />
            );
          }),
        )}
      </g>
    )}
    {sceneType === 'progressive-rhythm' && (
      <g>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const h = 34 + i * 22;
          return <rect key={i} x={38 + i * 42} y={190 - h} width={28} height={h} rx={6} style={{ fill: `hsl(var(--primary) / ${(0.3 + i * 0.11).toFixed(2)})` }} />;
        })}
      </g>
    )}
    {sceneType === 'value-contrast' && (
      <g>
        <rect x={26} y={26} width={154} height={168} rx={14} style={{ fill: 'hsl(var(--foreground))' }} />
        <circle cx={103} cy={110} r={42} className="fill-background" />
        <rect x={180} y={26} width={154} height={168} rx={14} className="fill-muted" />
        <circle cx={257} cy={110} r={42} style={{ fill: 'hsl(var(--foreground))' }} />
      </g>
    )}
    {sceneType === 'negative-space' && (
      <g>
        <rect x={22} y={20} width={316} height={180} rx={16} className="fill-card stroke-border" strokeWidth={1.5} />
        <rect x={256} y={136} width={52} height={42} rx={8} style={{ fill: 'hsl(var(--primary))' }} />
        <circle cx={272} cy={114} r={10} style={{ fill: 'hsl(var(--gold))' }} />
      </g>
    )}
    {sceneType === 'leading-movement' && (
      <g>
        <path d="M 320 185 Q 200 170 140 100 T 46 38" fill="none" strokeWidth={3} strokeDasharray="6 5" style={{ stroke: 'hsl(var(--gold))' }} />
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 304 - i * 62;
          const y = 176 - i * 32 - Math.sin((i / 4) * Math.PI) * 18;
          return (
            <g key={i} transform={`translate(${x},${y}) rotate(${-150 - i * 6})`}>
              <polygon points="14,0 -10,-9 -5,0 -10,9" style={{ fill: 'hsl(var(--primary))' }} opacity={0.4 + i * 0.15} />
            </g>
          );
        })}
      </g>
    )}
    {sceneType === 'visual-hierarchy' && (
      <g>
        <rect x={44} y={36} width={272} height={36} rx={8} style={{ fill: 'hsl(var(--foreground))' }} />
        <rect x={116} y={88} width={200} height={18} rx={6} style={{ fill: 'hsl(var(--primary))' }} />
        <rect x={148} y={124} width={168} height={9} rx={4} style={{ fill: 'hsl(var(--muted-foreground) / 0.45)' }} />
        <rect x={168} y={142} width={148} height={9} rx={4} style={{ fill: 'hsl(var(--muted-foreground) / 0.45)' }} />
        <rect x={188} y={160} width={128} height={9} rx={4} style={{ fill: 'hsl(var(--muted-foreground) / 0.45)' }} />
      </g>
    )}
    {sceneType === 'gestalt-proximity' && (
      <g>
        {[0, 1, 2].map((c) => [0, 1, 2].map((r) => (
          <circle key={`a-${c}-${r}`} cx={58 + c * 30} cy={66 + r * 36} r={10} style={{ fill: 'hsl(var(--primary))' }} />
        )))}
        {[0, 1, 2].map((c) => [0, 1, 2].map((r) => (
          <circle key={`b-${c}-${r}`} cx={242 + c * 30} cy={66 + r * 36} r={10} style={{ fill: 'hsl(var(--primary))' }} />
        )))}
      </g>
    )}
    {sceneType === 'golden-proportion' && (
      <g>
        <rect x={40} y={24} width={280} height={172} className="fill-card stroke-foreground" strokeWidth={2} />
        <line x1={213} y1={24} x2={213} y2={196} style={{ stroke: 'hsl(var(--primary))' }} strokeWidth={2} />
        <line x1={213} y1={130} x2={320} y2={130} style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={2} />
        <line x1={254} y1={130} x2={254} y2={196} style={{ stroke: 'hsl(var(--chart-2))' }} strokeWidth={2} />
        <path d="M 40 196 A 173 173 0 0 1 213 24 A 106 106 0 0 1 320 130 A 66 66 0 0 1 254 196" fill="none" style={{ stroke: 'hsl(var(--chart-5))' }} strokeWidth={2.5} />
      </g>
    )}
    {sceneType === 'radial-balance' && (
      <g>
        <circle cx={180} cy={110} r={18} style={{ fill: 'hsl(var(--gold))' }} />
        {Array.from({ length: 8 }, (_, i) => {
          const ang = (i * Math.PI) / 4;
          const x = 180 + Math.cos(ang) * 66;
          const y = 110 + Math.sin(ang) * 66;
          return (
            <g key={i}>
              <line x1={180} y1={110} x2={x} y2={y} className="stroke-border" strokeWidth={1.5} />
              <circle cx={x} cy={y} r={14} style={{ fill: 'hsl(var(--primary))' }} />
            </g>
          );
        })}
      </g>
    )}
    {sceneType === 'gestalt-closure' && (
      <g>
        <circle cx={180} cy={52} r={28} style={{ fill: 'hsl(var(--primary))' }} />
        <circle cx={112} cy={166} r={28} style={{ fill: 'hsl(var(--primary))' }} />
        <circle cx={248} cy={166} r={28} style={{ fill: 'hsl(var(--primary))' }} />
        <polygon points="180,52 112,166 248,166" className="fill-background" />
      </g>
    )}
    {sceneType === 'unity-family' && (
      <g>
        <rect x={44} y={38} width={110} height={66} rx={16} style={{ fill: 'hsl(var(--primary))' }} />
        <rect x={168} y={38} width={64} height={66} rx={16} style={{ fill: 'hsl(var(--primary) / 0.65)' }} />
        <rect x={246} y={38} width={70} height={144} rx={16} style={{ fill: 'hsl(var(--primary) / 0.4)' }} />
        <rect x={44} y={118} width={188} height={64} rx={16} style={{ fill: 'hsl(var(--primary) / 0.8)' }} />
      </g>
    )}
    {sceneType === 'asym-balance' && (
      <g>
        <line x1={48} y1={154} x2={312} y2={154} className="stroke-foreground" strokeWidth={3.5} />
        <polygon points="180,156 164,186 196,186" style={{ fill: 'hsl(var(--gold))' }} />
        <circle cx={118} cy={112} r={40} style={{ fill: 'hsl(var(--primary) / 0.45)' }} />
        <circle cx={278} cy={134} r={18} style={{ fill: 'hsl(var(--foreground))' }} />
      </g>
    )}
    {sceneType === 'alternating-rhythm' && (
      <g>
        {[0, 1, 2, 3, 4, 5].map((i) =>
          i % 2 === 0 ? (
            <rect key={i} x={34 + i * 50} y={76} width={38} height={68} rx={6} style={{ fill: 'hsl(var(--primary))' }} />
          ) : (
            <circle key={i} cx={53 + i * 50} cy={110} r={18} style={{ fill: 'hsl(var(--gold))' }} />
          ),
        )}
      </g>
    )}
    {sceneType === 'size-contrast' && (
      <g>
        <circle cx={126} cy={110} r={74} style={{ fill: 'hsl(var(--primary))' }} />
        <circle cx={274} cy={154} r={12} style={{ fill: 'hsl(var(--gold))' }} />
      </g>
    )}
    {sceneType === 'point-line-shape' && (
      <g>
        <circle cx={62} cy={110} r={8} style={{ fill: 'hsl(var(--gold))' }} />
        <line x1={120} y1={156} x2={188} y2={62} strokeWidth={4} style={{ stroke: 'hsl(var(--primary))' }} strokeLinecap="round" />
        <circle cx={120} cy={156} r={5} style={{ fill: 'hsl(var(--gold))' }} />
        <circle cx={188} cy={62} r={5} style={{ fill: 'hsl(var(--gold))' }} />
        <polygon points="274,52 324,104 304,166 244,166 226,104" style={{ fill: 'hsl(var(--primary) / 0.25)', stroke: 'hsl(var(--primary))' }} strokeWidth={3} />
      </g>
    )}
    {sceneType === 'gestalt-similarity' && (
      <g>
        {[0, 1, 2, 3, 4, 5].map((c) =>
          [0, 1, 2].map((r) =>
            c % 2 === 0 ? (
              <circle key={`${c}-${r}`} cx={55 + c * 50} cy={56 + r * 54} r={12} style={{ fill: 'hsl(var(--primary))' }} />
            ) : (
              <rect key={`${c}-${r}`} x={43 + c * 50} y={44 + r * 54} width={24} height={24} rx={3} style={{ fill: 'hsl(var(--gold))' }} />
            ),
          ),
        )}
      </g>
    )}
    {sceneType === 'gestalt-continuity' && (
      <g>
        {Array.from({ length: 10 }, (_, i) => {
          const t = i / 9;
          const x = 44 + t * 272;
          const y1 = 110 + Math.sin(t * Math.PI * 1.4) * 58;
          const y2 = 110 - Math.sin(t * Math.PI * 1.4) * 58;
          return (
            <g key={i}>
              <circle cx={x} cy={y1} r={7.5} style={{ fill: 'hsl(var(--primary))' }} />
              <circle cx={x} cy={y2} r={7.5} style={{ fill: 'hsl(var(--gold))' }} />
            </g>
          );
        })}
      </g>
    )}
  </svg>
);

export const PrinciplesQuiz: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, PrincipleId>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});

  const item = QUIZ[index];
  const chosen = answers[item.id];
  const isCorrect = chosen === item.answer;
  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ.filter((q) => answers[q.id] === q.answer).length;

  const pick = (opt: PrincipleId) => {
    if (chosen) return;
    setAnswers((prev) => ({ ...prev, [item.id]: opt }));
    if (!hintsShown[item.id]) {
      attempt(`principles-quiz-${item.id}`, opt === item.answer);
    }
  };

  const revealHint = () => {
    if (!hintsShown[item.id] && !chosen) {
      skip(`principles-quiz-${item.id}`);
    }
    setHintsShown((prev) => ({ ...prev, [item.id]: true }));
  };

  const restart = () => {
    setIndex(0);
    setAnswers({});
    setHintsShown({});
  };

  return (
    <div className="space-y-4">
      <LabReadouts
        items={[
          { label: 'السؤال الحالي', value: `${index + 1}/${QUIZ.length}` },
          { label: 'الإجابات المكتملة', value: String(answeredCount), tone: 'gold' },
          { label: 'الإجابات الصحيحة', value: String(correctCount), tone: 'success' },
          {
            label: 'نسبة الدقة',
            value: answeredCount ? `${Math.round((correctCount / answeredCount) * 100)}%` : '—',
            tone: 'primary',
          },
        ]}
      />

      <LabPanel title="حدّد مبدأ التصميم الظاهر في هذا التكوين">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <QuizCompositionSvg sceneType={item.sceneType} alt={item.alt} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={revealHint} disabled={Boolean(chosen) || Boolean(hintsShown[item.id])} className="gap-1.5">
                <HelpCircle className="h-4 w-4" />
                أظهر التلميح
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={restart} className="gap-1.5">
                <RotateCcw className="h-4 w-4" />
                أعد الاختبار
              </Button>
            </div>
            {hintsShown[item.id] && !chosen && (
              <p className="rounded-2xl border border-border bg-accent/50 p-3 text-xs leading-relaxed text-accent-foreground" aria-live="polite">
                تلميح: {item.hint}
              </p>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5" role="group" aria-label="خيارات مبادئ التصميم">
              {item.options.map((optId) => {
                const info = PRINCIPLE_MAP[optId];
                const isSelected = chosen === optId;
                const isAnswer = optId === item.answer;
                let styleCls = 'border-border bg-card text-foreground hover:border-primary/60';
                if (chosen) {
                  if (isAnswer) styleCls = 'border-success bg-success/10 text-foreground';
                  else if (isSelected) styleCls = 'border-destructive bg-destructive/10 text-foreground';
                  else styleCls = 'border-border bg-card/60 text-muted-foreground';
                }
                return (
                  <button
                    key={optId}
                    type="button"
                    disabled={Boolean(chosen)}
                    onClick={() => pick(optId)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${styleCls}`}
                  >
                    <span>
                      {info.name}{' '}
                      <span className="text-xs font-normal text-muted-foreground" dir="ltr">
                        ({info.en})
                      </span>
                    </span>
                    {chosen && isAnswer && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />}
                    {chosen && isSelected && !isAnswer && <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />}
                  </button>
                );
              })}
            </div>

            <div aria-live="polite">
              {chosen && (
                <div className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${isCorrect ? 'border-success/50 bg-success/10 text-foreground' : 'border-destructive/50 bg-destructive/10 text-foreground'}`}>
                  <div className="font-black">
                    {isCorrect ? 'إجابة صحيحة' : `الإجابة الصحيحة: ${PRINCIPLE_MAP[item.answer].name}`}
                  </div>
                  <p className="mt-1 text-muted-foreground">{item.explanation}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
                السابق
              </Button>
              <span className="text-xs font-bold text-muted-foreground" dir="ltr">
                {index + 1} / {QUIZ.length}
              </span>
              <Button type="button" size="sm" disabled={index === QUIZ.length - 1} onClick={() => setIndex((i) => Math.min(QUIZ.length - 1, i + 1))}>
                التالي
              </Button>
            </div>
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
