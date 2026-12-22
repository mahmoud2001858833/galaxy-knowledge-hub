import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Sun, Target, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { LIGHT_GAME_ROUNDS, lightAngleErrorDeg, renderScene } from './light-render';

interface RoundResult {
  guessAz: number;
  guessEl: number;
  errDeg: number;
  correct: boolean;
}

const RENDER_W = 280;
const RENDER_H = 210;
const TOLERANCE_DEG = 26;

export const LightGame: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [guessAz, setGuessAz] = useState(0);
  const [guessEl, setGuessEl] = useState(40);
  const [results, setResults] = useState<Record<string, RoundResult>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const [dragging, setDragging] = useState(false);

  const round = LIGHT_GAME_ROUNDS[roundIdx];
  const result = results[round.id];
  const hintVisible = Boolean(hints[round.id]);

  // Render target shaded object
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = RENDER_W;
    canvas.height = RENDER_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const px = renderScene(RENDER_W, RENDER_H, {
      shape: round.shape,
      light: {
        azimuth: round.azimuth,
        elevation: round.elevation,
        intensity: 1.08,
        softness: 0.26,
        reflected: 0.45,
        warmth: 0.15,
      },
    });
    ctx.putImageData(new ImageData(px, RENDER_W, RENDER_H), 0, 0);
  }, [round]);

  const toPos = (az: number, el: number) => ({
    x: 0.5 + (Math.max(-150, Math.min(150, az)) / 150) * 0.43,
    y: 0.78 - ((el - 5) / 80) * 0.66,
  });

  const applyPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (result) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.08, Math.min(0.8, (e.clientY - rect.top) / rect.height));
    const az = Math.round(((nx - 0.5) / 0.43) * 150);
    const el = Math.round(5 + ((0.78 - ny) / 0.66) * 80);
    setGuessAz(Math.max(-180, Math.min(180, az)));
    setGuessEl(Math.max(5, Math.min(85, el)));
  };

  const onStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (result) return;
    const step = e.shiftKey ? 15 : 6;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setGuessAz((v) => Math.min(180, v + step));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setGuessAz((v) => Math.max(-180, v - step));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setGuessEl((v) => Math.min(85, v + step));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setGuessEl((v) => Math.max(5, v - step));
    }
  };

  const handleSubmit = () => {
    if (result) return;
    const errDeg = Math.round(lightAngleErrorDeg(guessAz, guessEl, round.azimuth, round.elevation));
    const correct = errDeg <= TOLERANCE_DEG;
    attempt(round.id, correct);
    setResults((prev) => ({
      ...prev,
      [round.id]: { guessAz, guessEl, errDeg, correct },
    }));
  };

  const handleHint = () => {
    if (!hintVisible && !result) skip(round.id);
    setHints((prev) => ({ ...prev, [round.id]: true }));
  };

  const selectRound = (idx: number) => {
    setRoundIdx(idx);
    const existing = results[LIGHT_GAME_ROUNDS[idx].id];
    if (existing) {
      setGuessAz(existing.guessAz);
      setGuessEl(existing.guessEl);
    } else {
      setGuessAz(0);
      setGuessEl(40);
    }
  };

  const resetGame = () => {
    setResults({});
    setHints({});
    setRoundIdx(0);
    setGuessAz(0);
    setGuessEl(40);
  };

  const solved = Object.keys(results).length;
  const correctCount = Object.values(results).filter((r) => r.correct).length;
  const guessPos = toPos(guessAz, guessEl);
  const actualPos = toPos(round.azimuth, round.elevation);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title={`الجولة ${roundIdx + 1} من ${LIGHT_GAME_ROUNDS.length}`}>
            <div className="space-y-3.5">
              <p className="text-xs leading-relaxed text-muted-foreground">
                انظر إلى موقع اللمعة، وقلب الظل، واتجاه الظل الساقط، ثم ضع المصباح في المكان الذي يأتي منه الضوء واضغط «تحقّق».
              </p>

              <LabSlider
                label="تقدير الاتجاه (Azimuth)"
                value={guessAz}
                min={-180}
                max={180}
                step={2}
                unit="°"
                onChange={(v) => { if (!result) setGuessAz(v); }}
              />
              <LabSlider
                label="تقدير الارتفاع (Elevation)"
                value={guessEl}
                min={5}
                max={85}
                step={2}
                unit="°"
                onChange={(v) => { if (!result) setGuessEl(v); }}
              />

              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={handleSubmit} disabled={Boolean(result)} className="gap-1.5">
                  <Target className="h-4 w-4" />
                  تحقّق من الموضع
                </Button>
                {!result && (
                  <Button type="button" size="sm" variant="outline" onClick={handleHint} className="gap-1.5">
                    <HelpCircle className="h-4 w-4" />
                    تلميح
                  </Button>
                )}
              </div>

              {hintVisible && (
                <div className="rounded-2xl border border-border bg-accent/45 p-3 text-xs leading-relaxed text-accent-foreground" aria-live="polite">
                  <strong>تلميح:</strong> {round.hint}
                </div>
              )}

              {result && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                    result.correct
                      ? 'border-success/40 bg-success/10 text-foreground'
                      : 'border-warning/40 bg-warning/10 text-foreground'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-black">
                    {result.correct ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-success" />
                        تقدير دقيق (الفرق {result.errDeg}°)
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-destructive" />
                        الفرق الزاوي {result.errDeg}° (الحد المقبول {TOLERANCE_DEG}°)
                      </>
                    )}
                  </div>
                  <p className="text-muted-foreground">
                    الموضع الحقيقي: اتجاه <span className="font-mono" dir="ltr">{round.azimuth}°</span> وارتفاع{' '}
                    <span className="font-mono" dir="ltr">{round.elevation}°</span> ({round.label}).
                  </p>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="الجولات">
            <div className="flex flex-wrap gap-1.5">
              {LIGHT_GAME_ROUNDS.map((r, i) => {
                const res = results[r.id];
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => selectRound(i)}
                    aria-label={`الجولة ${i + 1}${res ? (res.correct ? ' (ناجحة)' : ' (مراجعة)') : ''}`}
                    className={`h-8 w-8 rounded-full border text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      i === roundIdx
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : res?.correct
                          ? 'border-success/50 bg-success/15 text-success'
                          : res
                            ? 'border-warning/50 bg-warning/15 text-warning'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {roundIdx < LIGHT_GAME_ROUNDS.length - 1 && (
                <Button type="button" size="sm" onClick={() => selectRound(roundIdx + 1)}>
                  الجولة التالية
                </Button>
              )}
              {solved > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={resetGame} className="gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" />
                  أعد اللعبة
                </Button>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="p-3">
          <div
            tabIndex={0}
            role="img"
            aria-label={`جولة مطابقة الضوء رقم ${roundIdx + 1}. اسحب علامة المصباح أو استخدم الأسهم لتخمين اتجاه مصدر الضوء.`}
            onPointerDown={(e) => {
              if (result) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
              applyPointer(e);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              applyPointer(e);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onKeyDown={onStageKeyDown}
            className="relative aspect-[4/3] w-full cursor-crosshair select-none overflow-hidden rounded-2xl border border-border bg-muted touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <canvas ref={canvasRef} className="block h-full w-full" />

            {/* Student's guessed lamp */}
            <div
              style={{ left: `${guessPos.x * 100}%`, top: `${guessPos.y * 100}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-lg">
                <Sun className="h-5 w-5" />
              </div>
              <span className="mt-1 block rounded-full bg-card/90 px-2 py-0.5 text-center text-[10px] font-black text-foreground">
                تقديرك
              </span>
            </div>

            {/* Revealed true lamp position */}
            {result && (
              <div
                style={{ left: `${actualPos.x * 100}%`, top: `${actualPos.y * 100}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-card bg-success text-primary-foreground shadow-lg">
                  <Sun className="h-5 w-5" />
                </div>
                <span className="mt-1 block rounded-full bg-card/90 px-2 py-0.5 text-center text-[10px] font-black text-success">
                  الحقيقي
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute bottom-2 start-2 rounded-full bg-card/85 px-2.5 py-1 text-[11px] font-bold text-foreground backdrop-blur-sm">
              اسحب المصباح الأزرق إلى موضع الضوء المتوقع
            </div>
          </div>
        </div>
      }
      footer={
        <LabReadouts
          items={[
            { label: 'الجولات المكتملة', value: `${solved}/${LIGHT_GAME_ROUNDS.length}` },
            { label: 'التقديرات الدقيقة', value: String(correctCount), tone: 'success' },
            { label: 'الحد المسموح', value: `±${TOLERANCE_DEG}°`, tone: 'gold' },
            { label: 'دقة الجولة', value: result ? `${result.errDeg}°` : '—', tone: 'warning' },
          ]}
        />
      }
    />
  );
};
