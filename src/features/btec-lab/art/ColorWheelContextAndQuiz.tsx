import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { HARMONIES, type Harmony } from './color';
import {
  CULTURAL_COLOR_NOTES,
  HARMONY_OPTIONS,
  generateHarmonyQuiz,
} from './color-wheel';

const CONTEXT_PRESETS = [
  { id: 'bw', label: 'أسود / أبيض', left: '#1a1c22', right: '#f1f3f5' },
  { id: 'yb', label: 'أصفر / أزرق', left: '#eab308', right: '#1d4ed8' },
  { id: 'gp', label: 'أخضر / أرجواني', left: '#15803d', right: '#9333ea' },
] as const;

const GREY_PATCH_HEX = '#888888';

export const ColorWheelContextAndQuiz: React.FC = () => {
  const { attempt, skip } = useToolPractice();

  // Simultaneous contrast demo
  const [bgPreset, setBgPreset] = useState<'bw' | 'yb' | 'gp'>('bw');
  const [reveal, setReveal] = useState(0);
  const pair = CONTEXT_PRESETS.find((p) => p.id === bgPreset) ?? CONTEXT_PRESETS[0];

  // 10-question harmony quiz
  const [seed, setSeed] = useState(202612);
  const questions = useMemo(() => generateHarmonyQuiz(seed), [seed]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Harmony>>({});
  const [hinted, setHinted] = useState<Record<number, boolean>>({});

  const current = questions[qIdx];
  const chosen = answers[qIdx];
  const isAnswered = chosen !== undefined;
  const isCorrect = isAnswered && chosen === current.answer;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q, i) => answers[i] === q.answer).length;

  const handleChoose = (choice: Harmony) => {
    if (isAnswered) return;
    setAnswers((prev) => ({ ...prev, [qIdx]: choice }));
    attempt(current.id, choice === current.answer);
  };

  const handleHint = () => {
    if (!hinted[qIdx] && !isAnswered) {
      skip(current.id);
    }
    setHinted((prev) => ({ ...prev, [qIdx]: true }));
  };

  const handleNewQuiz = () => {
    setSeed((s) => s + 97);
    setQIdx(0);
    setAnswers({});
    setHinted({});
  };

  // Position of the two grey patches: at reveal=0 they sit centered in each half;
  // at reveal=100 they slide to the middle and merge into one continuous bar while backgrounds fade.
  const offset = (1 - reveal / 100) * 90;
  const bgOpacity = Math.max(0.08, 1 - (reveal / 100) * 0.92);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Simultaneous Contrast: سياق اللون */}
      <LabPanel title="سياق اللون: التباين المتزامن (Simultaneous Contrast)">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              المربعان في الوسط لهما اللون الرمادي نفسه بالضبط (<code dir="ltr">#888888</code>)، لكن العين تراهما مختلفين بسبب الخلفية المحيطة.
            </p>
            <LabChoice
              label="اختر زوج الخلفيات"
              value={bgPreset}
              onChange={(v) => setBgPreset(v as 'bw' | 'yb' | 'gp')}
              options={CONTEXT_PRESETS.map((p) => ({ id: p.id, label: p.label }))}
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-background p-2">
            <svg
              viewBox="0 0 440 190"
              className="block h-auto w-full"
              role="img"
              aria-label={`تجربة التباين المتزامن: مربعان رماديان متطابقان فوق خلفيتين مختلفتين بنسبة كشف ${reveal}%`}
            >
              <rect
                x={0}
                y={0}
                width={220}
                height={190}
                style={{ fill: pair.left }}
                opacity={bgOpacity}
              />
              <rect
                x={220}
                y={0}
                width={220}
                height={190}
                style={{ fill: pair.right }}
                opacity={bgOpacity}
              />
              {/* Left & Right identical grey squares sliding together */}
              <rect
                x={220 - 54 - offset}
                y={68}
                width={54}
                height={54}
                style={{ fill: GREY_PATCH_HEX }}
              />
              <rect
                x={220 + offset}
                y={68}
                width={54}
                height={54}
                style={{ fill: GREY_PATCH_HEX }}
              />
              {reveal >= 95 && (
                <text
                  x={220}
                  y={152}
                  textAnchor="middle"
                  className="fill-foreground text-[12px] font-black"
                >
                  رمادي واحد متطابق تماما (#888888)
                </text>
              )}
            </svg>
          </div>

          <LabSlider
            label="اسحب لكشف التطابق"
            value={reveal}
            min={0}
            max={100}
            unit="%"
            onChange={setReveal}
          />
        </div>
      </LabPanel>

      {/* Cultural colour associations */}
      <LabPanel title="دلالات الألوان في السياق الثقافي">
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          معاني الألوان ليست قوانين ثابتة؛ فهي تتغير حسب الثقافة والبيئة وسياق التصميم والدرجة اللونية المستخدمة.
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {CULTURAL_COLOR_NOTES.map((item) => (
            <div key={item.name} className="rounded-2xl border border-border bg-background p-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-border"
                  style={{ backgroundColor: item.swatchHex }}
                  aria-hidden
                />
                <span className="text-xs font-black text-foreground">{item.name}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.contexts}</p>
            </div>
          ))}
        </div>
      </LabPanel>

      {/* 10-question Harmony Quiz */}
      <LabPanel title="اختبار التناسقات اللونية (10 أسئلة)">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-foreground">
              السؤال {qIdx + 1} من {questions.length}
            </span>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-muted px-2.5 py-1 font-bold text-foreground">
                النتيجة: {correctCount} / {answeredCount}
              </span>
              <Button type="button" size="sm" variant="outline" onClick={handleNewQuiz} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" />
                أسئلة جديدة
              </Button>
            </div>
          </div>

          {/* Progress dots */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="التنقل بين أسئلة الاختبار">
            {questions.map((q, i) => {
              const ans = answers[i];
              const ok = ans !== undefined && ans === q.answer;
              const wrong = ans !== undefined && ans !== q.answer;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQIdx(i)}
                  aria-label={`السؤال ${i + 1}`}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    i === qIdx
                      ? 'border-primary bg-primary text-primary-foreground'
                      : ok
                        ? 'border-success/50 bg-success/15 text-success'
                        : wrong
                          ? 'border-destructive/50 bg-destructive/15 text-destructive'
                          : 'border-border bg-card text-muted-foreground'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {/* Swatches for current question */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="mb-3 text-xs font-bold text-muted-foreground">
              تأمّل هذه اللوحة المولّدة، ثم حدّد نوع التناسق اللوني (Colour Harmony):
            </div>
            <div className="flex h-24 overflow-hidden rounded-2xl border border-border">
              {current.colors.map((hex, idx) => (
                <div
                  key={`${hex}-${idx}`}
                  className="flex flex-1 items-end justify-center pb-2 font-mono text-[11px] font-bold"
                  style={{ backgroundColor: hex }}
                  dir="ltr"
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-muted-foreground" dir="ltr">
              {current.angles.map((a, idx) => (
                <span key={`${a}-${idx}`} className="rounded bg-muted px-2 py-0.5">
                  {Math.round(a)}°
                </span>
              ))}
            </div>
          </div>

          {/* Answer choices */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {HARMONY_OPTIONS.map((opt) => {
              const isSelected = chosen === opt.id;
              const isRight = isAnswered && opt.id === current.answer;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleChoose(opt.id)}
                  className={`rounded-2xl border px-3 py-2.5 text-right text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isRight
                      ? 'border-success bg-success/15 text-success'
                      : isSelected && !isRight
                        ? 'border-destructive bg-destructive/15 text-destructive'
                        : 'border-border bg-card text-foreground hover:border-primary/60 disabled:opacity-60'
                  }`}
                >
                  <div>{opt.label}</div>
                  <div className="text-[10px] font-normal text-muted-foreground" dir="ltr">
                    {opt.en}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleHint}
              disabled={hinted[qIdx]}
              className="gap-1.5"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              تلميح
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={qIdx === 0}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
              >
                السابق
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={qIdx >= questions.length - 1}
                onClick={() => setQIdx((i) => Math.min(questions.length - 1, i + 1))}
              >
                السؤال التالي
              </Button>
            </div>
          </div>

          {hinted[qIdx] && (
            <div className="rounded-xl border border-border bg-accent/40 p-3 text-xs text-accent-foreground">
              {current.hint}
            </div>
          )}

          <div aria-live="polite">
            {isAnswered && (
              <div
                className={`flex items-start gap-2 rounded-2xl border p-3 text-xs font-bold ${
                  isCorrect
                    ? 'border-success/40 bg-success/10 text-success'
                    : 'border-destructive/40 bg-destructive/10 text-destructive'
                }`}
              >
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <div>
                    {isCorrect
                      ? `إجابة صحيحة! التناسق هو ${HARMONIES[current.answer].name}.`
                      : `الإجابة الصحيحة هي ${HARMONIES[current.answer].name}.`}
                  </div>
                  <p className="mt-1 font-normal text-foreground">{current.hint}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
