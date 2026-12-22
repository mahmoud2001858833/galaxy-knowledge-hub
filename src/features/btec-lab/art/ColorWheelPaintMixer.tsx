import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { colorName, hexToRgb, readableOn } from './color';
import {
  BASIC_PAINTS,
  PAINT_CHALLENGES,
  mixLight,
  mixPaints,
  paintMatchPercent,
} from './color-wheel';

export const ColorWheelPaintMixer: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [parts, setParts] = useState<Record<string, number>>({
    red: 0,
    yellow: 2,
    blue: 1,
    magenta: 0,
    white: 0,
    black: 0,
  });
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; score: number; msg: string } | null>(null);

  const challenge = PAINT_CHALLENGES[challengeIdx];

  const activeParts = useMemo(
    () =>
      BASIC_PAINTS.map((p) => ({ hex: p.hex, amount: parts[p.id] ?? 0 })).filter((p) => p.amount > 0),
    [parts],
  );

  const mixedPaintHex = useMemo(() => mixPaints(activeParts), [activeParts]);
  const mixedLightHex = useMemo(() => mixLight(activeParts), [activeParts]);
  const mixedName = useMemo(() => colorName(hexToRgb(mixedPaintHex) ?? [245, 242, 235]), [mixedPaintHex]);
  const lightName = useMemo(() => colorName(hexToRgb(mixedLightHex) ?? [15, 17, 23]), [mixedLightHex]);
  const totalParts = activeParts.reduce((s, p) => s + p.amount, 0);

  const matchScore = useMemo(
    () => (totalParts > 0 ? paintMatchPercent(mixedPaintHex, challenge.targetHex) : 0),
    [mixedPaintHex, challenge.targetHex, totalParts],
  );

  const setPart = (id: string, delta: number) => {
    setParts((prev) => {
      const next = Math.min(6, Math.max(0, (prev[id] ?? 0) + delta));
      return { ...prev, [id]: next };
    });
    setFeedback(null);
  };

  const applyPreset = (recipe: Record<string, number>) => {
    setParts({
      red: recipe.red ?? 0,
      yellow: recipe.yellow ?? 0,
      blue: recipe.blue ?? 0,
      magenta: recipe.magenta ?? 0,
      white: recipe.white ?? 0,
      black: recipe.black ?? 0,
    });
    setFeedback(null);
  };

  const selectChallenge = (idx: number) => {
    setChallengeIdx(idx);
    setShowHint(false);
    setFeedback(null);
  };

  const handleHint = () => {
    if (!showHint) {
      skip(`color-wheel:paint-${challenge.id}`);
      setShowHint(true);
    }
  };

  const handleCheck = () => {
    if (totalParts === 0) {
      setFeedback({ ok: false, score: 0, msg: 'أضف جزءا واحدا على الأقل من الألوان قبل التحقق.' });
      return;
    }
    const ok = matchScore >= 82;
    attempt(`color-wheel:paint-${challenge.id}`, ok);
    setFeedback({
      ok,
      score: matchScore,
      msg: ok
        ? `أحسنت! نسبة التطابق ${matchScore}% وهي قريبة من اللون المطلوب.`
        : `نسبة التطابق ${matchScore}%. عدّل نسب الأجزاء لتقترب أكثر من اللون المطلوب (الهدف 82% فأعلى).`,
    });
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Challenge selector & comparison */}
      <LabPanel title="مدرّب مزج الألوان (Paint Mixing Trainer)">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="اختر تحدي المزج">
              {PAINT_CHALLENGES.map((ch, i) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectChallenge(i)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    i === challengeIdx
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-border/60"
                    style={{ backgroundColor: ch.targetHex }}
                    aria-hidden
                  />
                  {ch.name}
                </button>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPreset({})}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              فرّغ الباليت
            </Button>
          </div>

          {/* 6 Basic Paints Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {BASIC_PAINTS.map((p) => {
              const count = parts[p.id] ?? 0;
              const fg = readableOn(hexToRgb(p.hex) ?? [128, 128, 128]);
              return (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-background p-2.5"
                >
                  <div
                    className="flex h-12 items-end justify-between rounded-xl border border-border/50 px-2 pb-1.5"
                    style={{ backgroundColor: p.hex, color: fg }}
                  >
                    <span className="text-[11px] font-black">{p.name}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      aria-label={`إنقاص مقدار ${p.name}`}
                      disabled={count <= 0}
                      onClick={() => setPart(p.id, -1)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="font-mono text-sm font-black text-foreground" dir="ltr">
                      {count}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      aria-label={`زيادة مقدار ${p.name}`}
                      disabled={count >= 6}
                      onClick={() => setPart(p.id, 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Target vs Mixed Paint vs Additive Light */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="text-[11px] font-bold text-muted-foreground">اللون المطلوب (الهدف)</div>
              <div
                className="mt-2 flex h-24 flex-col justify-end rounded-xl border border-border/50 p-3"
                style={{
                  backgroundColor: challenge.targetHex,
                  color: readableOn(hexToRgb(challenge.targetHex) ?? [128, 128, 128]),
                }}
              >
                <div className="text-sm font-black">{challenge.name}</div>
                <div className="font-mono text-xs opacity-90" dir="ltr">
                  {challenge.targetHex.toUpperCase()}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                <span>مزيج الدهان (طرحي — <span dir="ltr">Subtractive</span>)</span>
                <span className="text-foreground">
                  {totalParts === 0
                    ? '0 أجزاء'
                    : totalParts === 1
                      ? 'جزء واحد'
                      : totalParts === 2
                        ? 'جزءان'
                        : totalParts <= 10
                          ? `${totalParts} أجزاء`
                          : `${totalParts} جزء`}
                </span>
              </div>
              <div
                className="mt-2 flex h-24 flex-col justify-end rounded-xl border border-border/50 p-3"
                style={{
                  backgroundColor: mixedPaintHex,
                  color: readableOn(hexToRgb(mixedPaintHex) ?? [128, 128, 128]),
                }}
              >
                <div className="text-sm font-black">{totalParts > 0 ? mixedName : 'باليت فارغ'}</div>
                <div className="font-mono text-xs opacity-90" dir="ltr">
                  {mixedPaintHex.toUpperCase()}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="text-[11px] font-bold text-muted-foreground">
                لو كان ضوء شاشة (جمعي — Additive)
              </div>
              <div
                className="mt-2 flex h-24 flex-col justify-end rounded-xl border border-border/50 p-3"
                style={{
                  backgroundColor: mixedLightHex,
                  color: readableOn(hexToRgb(mixedLightHex) ?? [128, 128, 128]),
                }}
              >
                <div className="text-sm font-black">{totalParts > 0 ? lightName : 'ظلام'}</div>
                <div className="font-mono text-xs opacity-90" dir="ltr">
                  {mixedLightHex.toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          {/* Actions & Feedback */}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={handleCheck} className="gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              تحقّق من المطابقة
            </Button>
            <Button type="button" variant="outline" onClick={handleHint} className="gap-1.5">
              <HelpCircle className="h-4 w-4" />
              أظهر التلميح
            </Button>
            <div className="ms-auto flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-muted-foreground">تجربة سريعة:</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => applyPreset({ blue: 1, yellow: 1 })}
              >
                أزرق + أصفر
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => applyPreset({ red: 1, yellow: 1, blue: 1 })}
              >
                الثلاثة معا
              </Button>
            </div>
          </div>

          {showHint && (
            <div className="rounded-2xl border border-border bg-accent/40 p-3 text-xs text-accent-foreground">
              <Sparkles className="me-1 inline h-3.5 w-3.5" />
              تلميح: {challenge.hint}
            </div>
          )}

          <div aria-live="polite">
            {feedback && (
              <div
                className={`rounded-2xl border p-3 text-xs font-bold ${
                  feedback.ok
                    ? 'border-success/40 bg-success/10 text-success'
                    : 'border-warning/40 bg-warning/10 text-warning'
                }`}
              >
                {feedback.msg}
              </div>
            )}
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            الفرق الأساسي: الأصباغ تمتص جزءا من الضوء وتعكس الباقي، لذلك يعطي الأزرق مع الأصفر أخضر في الدهان؛ أما الضوء على الشاشة فيجمع الأطوال الموجية، فيتجه المزج نحو الأبيض.
          </p>
        </div>
      </LabPanel>
    </div>
  );
};
