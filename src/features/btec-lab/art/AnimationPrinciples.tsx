import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  ANIMATION_QUIZ,
  type PrincipleId,
  type PrincipleInfo,
  TWELVE_PRINCIPLES,
  cubicBezier,
  squash,
} from './easing';

interface StageProps {
  principle: PrincipleInfo;
  t: number; // 0..1 repeating cycle
  amount: number;
  withPrinciple: boolean;
}

const PrincipleStageSvg: React.FC<StageProps> = ({ principle, t, amount, withPrinciple }) => {
  const easeInOut = cubicBezier(0.42, 0, 0.58, 1);

  const renderScene = () => {
    switch (principle.id) {
      case 'squash-stretch': {
        const cyc = Math.abs(Math.sin(t * Math.PI));
        const y = 135 - cyc * 92;
        const vel = Math.cos(t * Math.PI) * 7;
        const nearGround = cyc < 0.14;
        const sq = withPrinciple
          ? nearGround
            ? squash(-8, amount)
            : squash(Math.abs(vel), amount * 0.7)
          : { sx: 1, sy: 1 };
        return (
          <g>
            <line x1={20} y1={155} x2={220} y2={155} className="stroke-border" strokeWidth={2} />
            <ellipse cx={120} cy={156} rx={22 * sq.sx * (1 - cyc * 0.35)} ry={4} className="fill-muted-foreground/30" />
            <g transform={`translate(120 ${y}) scale(${sq.sx.toFixed(3)} ${sq.sy.toFixed(3)})`}>
              <circle cx={0} cy={0} r={20} className="fill-primary stroke-card" strokeWidth={2} />
            </g>
          </g>
        );
      }

      case 'anticipation': {
        let y = 132;
        let sx = 1;
        let sy = 1;
        if (withPrinciple) {
          if (t < 0.28) {
            const p = t / 0.28;
            const dip = Math.sin(p * Math.PI * 0.5) * amount;
            sy = 1 - dip * 0.35;
            sx = 1 / sy;
            y = 132 + (1 - sy) * 20;
          } else if (t < 0.78) {
            const p = (t - 0.28) / 0.5;
            const arc = Math.sin(p * Math.PI);
            y = 132 - arc * (72 + amount * 22);
            sy = 1 + Math.abs(Math.cos(p * Math.PI)) * 0.22 * amount;
            sx = 1 / sy;
          }
        } else if (t >= 0.28 && t < 0.78) {
          const p = (t - 0.28) / 0.5;
          y = 132 - Math.sin(p * Math.PI) * 78;
        }
        return (
          <g>
            <line x1={20} y1={154} x2={220} y2={154} className="stroke-border" strokeWidth={2} />
            <g transform={`translate(120 ${y}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`}>
              <rect x={-18} y={-20} width={36} height={40} rx={10} className="fill-primary" />
              <circle cx={-6} cy={-6} r={3} className="fill-primary-foreground" />
              <circle cx={6} cy={-6} r={3} className="fill-primary-foreground" />
            </g>
          </g>
        );
      }

      case 'staging': {
        const bob = Math.sin(t * Math.PI * 2) * 8;
        const dim = withPrinciple ? 1 - amount * 0.72 : 0.95;
        return (
          <g>
            {withPrinciple && (
              <circle cx={120} cy={88} r={46 + amount * 14} style={{ fill: 'hsl(var(--gold) / 0.16)' }} />
            )}
            <rect x={30} y={76 + bob * 0.6} width={28} height={28} rx={6} className="fill-muted-foreground" opacity={dim} />
            <rect x={182} y={76 - bob * 0.6} width={28} height={28} rx={6} className="fill-muted-foreground" opacity={dim} />
            <circle cx={68} cy={126} r={12} className="fill-muted-foreground" opacity={dim} />
            <circle cx={172} cy={126} r={12} className="fill-muted-foreground" opacity={dim} />
            <circle
              cx={120}
              cy={88 + bob}
              r={withPrinciple ? 20 + amount * 5 : 15}
              className="fill-primary stroke-card"
              strokeWidth={3}
            />
          </g>
        );
      }

      case 'straight-pose': {
        const keys = Math.max(3, Math.round(amount));
        const x = 35 + t * 170;
        const y = withPrinciple
          ? 90 - Math.sin(t * Math.PI) * 48
          : 90 - Math.sin(t * Math.PI) * 48 + Math.sin(t * Math.PI * 7) * 10;
        return (
          <g>
            <path
              d="M 35 90 Q 120 18 205 90"
              fill="none"
              className="stroke-border"
              strokeDasharray="4 4"
              strokeWidth={2}
            />
            {withPrinciple &&
              Array.from({ length: keys }, (_, i) => {
                const kt = i / (keys - 1);
                const kx = 35 + kt * 170;
                const ky = 90 - Math.sin(kt * Math.PI) * 48;
                return (
                  <g key={i}>
                    <circle cx={kx} cy={ky} r={10} className="fill-gold/25 stroke-gold" strokeWidth={1.5} />
                    <text x={kx} y={ky + 22} textAnchor="middle" className="fill-muted-foreground text-[9px] font-bold">
                      K{i + 1}
                    </text>
                  </g>
                );
              })}
            <circle cx={x} cy={y} r={12} className="fill-primary" />
          </g>
        );
      }

      case 'follow-through': {
        const p = t < 0.5 ? easeInOut(t * 2) : 1;
        const x = 45 + p * 140;
        const lagPhase = Math.max(0, t - 0.5);
        const tailLag = withPrinciple
          ? t < 0.5
            ? -26 * amount * Math.sin(t * 2 * Math.PI)
            : Math.sin(lagPhase * Math.PI * 6) * Math.exp(-lagPhase * 4.5) * 34 * amount
          : 0;
        return (
          <g>
            <line x1={25} y1={132} x2={215} y2={132} className="stroke-border" strokeWidth={2} />
            <path
              d={`M ${x} 92 Q ${x + tailLag * 0.6} 62 ${x + tailLag} 40`}
              fill="none"
              style={{ stroke: 'hsl(var(--gold))' }}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <circle cx={x + tailLag} cy={40} r={5} style={{ fill: 'hsl(var(--gold))' }} />
            <rect x={x - 16} y={92} width={32} height={38} rx={8} className="fill-primary" />
          </g>
        );
      }

      case 'slow-in-out': {
        const k = 0.45 * amount;
        const curve = withPrinciple ? cubicBezier(k, 0, 1 - k, 1) : cubicBezier(0, 0, 1, 1);
        const prog = t <= 0.5 ? curve(t * 2) : curve((1 - t) * 2);
        const x = 35 + prog * 170;
        return (
          <g>
            <line x1={35} y1={115} x2={205} y2={115} className="stroke-border" strokeWidth={2} />
            {Array.from({ length: 11 }, (_, i) => (
              <circle
                key={i}
                cx={35 + curve(i / 10) * 170}
                cy={115}
                r={3}
                className="fill-muted-foreground"
              />
            ))}
            <circle cx={x} cy={78} r={16} className="fill-primary" />
          </g>
        );
      }

      case 'arcs': {
        const prog = easeInOut(t);
        const x = 35 + prog * 170;
        const arcH = withPrinciple ? 68 * amount : 0;
        const y = 126 - Math.sin(prog * Math.PI) * arcH;
        return (
          <g>
            {withPrinciple ? (
              <path
                d={`M 35 126 Q 120 ${126 - arcH * 2} 205 126`}
                fill="none"
                className="stroke-border"
                strokeDasharray="4 4"
                strokeWidth={2}
              />
            ) : (
              <line x1={35} y1={126} x2={205} y2={126} className="stroke-border" strokeDasharray="4 4" strokeWidth={2} />
            )}
            <circle cx={x} cy={y} r={15} className="fill-primary" />
          </g>
        );
      }

      case 'secondary-action': {
        const bounce = Math.abs(Math.sin(t * Math.PI * 2));
        const bodyY = 124 - bounce * 38;
        const hatOffset = withPrinciple ? Math.abs(Math.sin((t - 0.08) * Math.PI * 2)) * 16 * amount : 0;
        const hatTilt = withPrinciple ? Math.sin(t * Math.PI * 4) * 18 * amount : 0;
        return (
          <g>
            <line x1={25} y1={152} x2={215} y2={152} className="stroke-border" strokeWidth={2} />
            <g transform={`translate(120 ${bodyY})`}>
              <circle cx={0} cy={0} r={22} className="fill-primary" />
              <circle cx={-7} cy={-4} r={3} className="fill-primary-foreground" />
              <circle cx={7} cy={-4} r={3} className="fill-primary-foreground" />
              <g transform={`translate(0 ${-24 - hatOffset}) rotate(${hatTilt.toFixed(1)})`}>
                <rect x={-18} y={0} width={36} height={5} rx={2.5} style={{ fill: 'hsl(var(--gold))' }} />
                <rect x={-11} y={-14} width={22} height={14} rx={4} style={{ fill: 'hsl(var(--gold))' }} />
              </g>
            </g>
          </g>
        );
      }

      case 'timing': {
        // Without: fast 6-frame snap; With: student-selected frame count timing
        const frames = withPrinciple ? Math.max(6, Math.round(amount)) : 6;
        const speed = 18 / frames;
        const localT = (t * speed) % 1;
        const prog = cubicBezier(0.25, 0.1, 0.25, 1)(localT);
        const x = 35 + prog * 170;
        return (
          <g>
            <line x1={35} y1={115} x2={205} y2={115} className="stroke-border" strokeWidth={2} />
            <rect x={x - 16} y={76} width={32} height={32} rx={6} className="fill-primary" />
            <text x={120} y={145} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold" direction="ltr">
              {frames} frames
            </text>
          </g>
        );
      }

      case 'exaggeration': {
        const swing = Math.sin(t * Math.PI * 2);
        const tilt = swing * (withPrinciple ? 14 + amount * 26 : 9);
        const stretch = withPrinciple ? 1 + Math.abs(swing) * 0.25 * amount : 1;
        return (
          <g>
            <line x1={25} y1={150} x2={215} y2={150} className="stroke-border" strokeWidth={2} />
            <g transform={`translate(120 148) rotate(${tilt.toFixed(1)}) scale(${(1 / stretch).toFixed(2)} ${stretch.toFixed(2)})`}>
              <rect x={-15} y={-56} width={30} height={56} rx={10} className="fill-primary" />
              <circle cx={-5} cy={-40} r={3} className="fill-primary-foreground" />
              <circle cx={5} cy={-40} r={3} className="fill-primary-foreground" />
            </g>
          </g>
        );
      }

      case 'solid-drawing': {
        const angle = ((amount + t * 360) % 360) * (Math.PI / 180);
        if (!withPrinciple) {
          return (
            <g>
              <rect x={84} y={56} width={72} height={72} className="fill-primary/70 stroke-primary" strokeWidth={2} />
            </g>
          );
        }
        // Simple 3D rotating cube projected orthogonally with shaded faces
        const r = 34;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const tiltY = 0.42;
        const project = (x: number, y: number, z: number): [number, number] => {
          const rx = x * cos - z * sin;
          const rz = x * sin + z * cos;
          return [120 + rx, 94 + y + rz * tiltY];
        };
        const corners = [
          project(-r, -r, -r),
          project(r, -r, -r),
          project(r, r, -r),
          project(-r, r, -r),
          project(-r, -r, r),
          project(r, -r, r),
          project(r, r, r),
          project(-r, r, r),
        ];
        const faces: { idx: [number, number, number, number]; shade: number }[] = [
          { idx: [0, 1, 2, 3], shade: 0.65 },
          { idx: [4, 5, 6, 7], shade: 0.85 },
          { idx: [0, 1, 5, 4], shade: 1 },
          { idx: [1, 2, 6, 5], shade: 0.5 },
          { idx: [0, 3, 7, 4], shade: 0.72 },
        ];
        return (
          <g>
            {faces.map((f, fi) => {
              const pts = f.idx.map((i) => corners[i].map((v) => v.toFixed(1)).join(',')).join(' ');
              return (
                <polygon
                  key={fi}
                  points={pts}
                  className="fill-primary stroke-card"
                  fillOpacity={f.shade}
                  strokeWidth={1.8}
                />
              );
            })}
          </g>
        );
      }

      case 'appeal': {
        const bob = Math.sin(t * Math.PI * 2) * 5;
        if (!withPrinciple) {
          return (
            <g transform={`translate(120 ${94 + bob})`}>
              <rect x={-22} y={-38} width={44} height={76} className="fill-muted-foreground/70 stroke-border" strokeWidth={2} />
              <circle cx={-8} cy={-16} r={3} className="fill-card" />
              <circle cx={8} cy={-16} r={3} className="fill-card" />
              <line x1={-10} y1={2} x2={10} y2={2} className="stroke-card" strokeWidth={2} />
            </g>
          );
        }
        const headR = 20 + amount * 8;
        const bodyH = 26 + (1 - amount) * 14;
        return (
          <g transform={`translate(120 ${96 + bob})`}>
            <ellipse cx={0} cy={22} rx={16} ry={bodyH * 0.6} className="fill-primary" />
            <circle cx={0} cy={-14} r={headR} className="fill-primary stroke-card" strokeWidth={2.5} />
            <ellipse cx={-headR * 0.55} cy={-14 - headR * 0.7} rx={6} ry={11} transform="rotate(-18)" style={{ fill: 'hsl(var(--gold))' }} />
            <ellipse cx={headR * 0.55} cy={-14 - headR * 0.7} rx={6} ry={11} transform="rotate(18)" style={{ fill: 'hsl(var(--gold))' }} />
            <circle cx={-8} cy={-16} r={4.2} className="fill-primary-foreground" />
            <circle cx={8} cy={-16} r={4.2} className="fill-primary-foreground" />
            <path d="M -7 -5 Q 0 3 7 -5" fill="none" className="stroke-primary-foreground" strokeWidth={2.5} strokeLinecap="round" />
          </g>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 240 175"
      className="block h-auto w-full rounded-2xl border border-border bg-background"
      role="img"
      aria-label={`${principle.name}: ${withPrinciple ? 'مع تطبيق المبدأ' : 'بدون تطبيق المبدأ'}`}
    >
      {renderScene()}
    </svg>
  );
};

interface Props {
  playing: boolean;
  onTogglePlay: () => void;
}

export const AnimationPrinciples: React.FC<Props> = ({ playing, onTogglePlay }) => {
  const { attempt, skip } = useToolPractice();
  const [selectedId, setSelectedId] = useState<PrincipleId>('squash-stretch');
  const [paramValues, setParamValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(TWELVE_PRINCIPLES.map((p) => [p.id, p.controlDefault])),
  );
  const [phase, setPhase] = useState(0.25);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizRevealed, setQuizRevealed] = useState<Record<string, boolean>>({});
  const rafRef = useRef<number | null>(null);

  const principle = TWELVE_PRINCIPLES.find((p) => p.id === selectedId) ?? TWELVE_PRINCIPLES[0];
  const amount = paramValues[principle.id] ?? principle.controlDefault;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      setPhase((p) => (p + dt * 0.55) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        {/* 12 principles list */}
        <LabPanel title="المبادئ الاثنا عشر (12 Principles)">
          <div className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {TWELVE_PRINCIPLES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-right text-xs font-bold transition ${
                  item.id === selectedId
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                <div>
                  {idx + 1}. {item.name}
                </div>
                <div className="text-[10px] font-normal text-muted-foreground" dir="ltr">
                  {item.en}
                </div>
              </button>
            ))}
          </div>
        </LabPanel>

        {/* Interactive stage with side-by-side comparison */}
        <LabPanel>
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-foreground">{principle.name}</h3>
                <div className="text-xs font-bold text-muted-foreground" dir="ltr">
                  {principle.en}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{principle.summary}</p>
              </div>
              <Button type="button" size="sm" onClick={onTogglePlay} className="gap-1.5">
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'إيقاف مؤقت' : 'تشغيل'}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-success">مع المبدأ</span>
                </div>
                <PrincipleStageSvg principle={principle} t={phase} amount={amount} withPrinciple />
                <p className="text-xs leading-relaxed text-muted-foreground">{principle.withNote}</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-muted-foreground">بدون المبدأ</span>
                </div>
                <PrincipleStageSvg principle={principle} t={phase} amount={amount} withPrinciple={false} />
                <p className="text-xs leading-relaxed text-muted-foreground">{principle.withoutNote}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-background p-4 sm:grid-cols-2">
              <LabSlider
                label={principle.controlLabel}
                value={amount}
                min={principle.controlMin}
                max={principle.controlMax}
                step={principle.controlMax > 10 ? 1 : 0.05}
                onChange={(v) => setParamValues((prev) => ({ ...prev, [principle.id]: v }))}
              />
              <LabSlider
                label="فحص اللحظة الزمنية يدويا"
                value={Number(phase.toFixed(2))}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => setPhase(v)}
              />
            </div>
          </div>
        </LabPanel>
      </div>

      {/* Practice Quiz */}
      <LabPanel title="اختبر فهمك لمبادئ التحريك">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ANIMATION_QUIZ.map((q, qi) => {
            const chosen = quizAnswers[q.id];
            const revealed = quizRevealed[q.id];
            const answered = chosen !== undefined;
            return (
              <div key={q.id} className="space-y-2 rounded-2xl border border-border bg-background p-4">
                <div className="flex items-start gap-2 text-xs font-black text-foreground">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    {qi + 1}. {q.question}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isRight = oi === q.correct;
                    const isSelected = chosen === oi;
                    let cls = 'border-border bg-card text-foreground hover:border-primary/50';
                    if (answered || revealed) {
                      if (isRight) cls = 'border-success bg-success/10 text-foreground';
                      else if (isSelected) cls = 'border-destructive bg-destructive/10 text-foreground';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered || revealed}
                        onClick={() => {
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }));
                          attempt(q.id, oi === q.correct);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-bold transition ${cls}`}
                      >
                        <span>{opt}</span>
                        {(answered || revealed) && isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  {!answered && !revealed && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        skip(q.id);
                        setQuizRevealed((prev) => ({ ...prev, [q.id]: true }));
                      }}
                    >
                      أظهر الإجابة
                    </Button>
                  )}
                  {(answered || revealed) && (
                    <p aria-live="polite" className="text-xs leading-relaxed text-muted-foreground">
                      <strong className={chosen === q.correct ? 'text-success' : 'text-foreground'}>
                        {revealed && !answered ? 'التوضيح: ' : chosen === q.correct ? 'أحسنت. ' : 'راجع المبدأ: '}
                      </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </LabPanel>
    </div>
  );
};
