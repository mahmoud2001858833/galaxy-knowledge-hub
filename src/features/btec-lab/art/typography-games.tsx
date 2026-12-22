import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Download, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { downloadSvg, svgToPng } from '../shared/download';
import { KERNING_CHALLENGES, scoreKerning, SPECIMEN_SWATCHES, TYPO_QUIZ } from './type-scale';

export const TypographyKerningGame: React.FC = () => {
  const { attempt } = useToolPractice();
  const [wordIdx, setWordIdx] = useState(0);
  const challenge = KERNING_CHALLENGES[wordIdx];
  const [positions, setPositions] = useState<number[]>([...challenge.initial]);
  const [selectedIdx, setSelectedIdx] = useState<number>(1);
  const [checked, setChecked] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragIdx = useRef<number | null>(null);

  const switchWord = (idx: number) => {
    setWordIdx(idx);
    setPositions([...KERNING_CHALLENGES[idx].initial]);
    setSelectedIdx(1);
    setChecked(false);
  };

  const setLetterX = (i: number, nextX: number) => {
    if (i <= 0 || i >= positions.length - 1) return;
    setPositions((prev) => {
      const copy = [...prev];
      const minX = copy[i - 1] + 24;
      const maxX = copy[i + 1] - 24;
      copy[i] = Math.max(minX, Math.min(maxX, Math.round(nextX)));
      return copy;
    });
  };

  const toSvgX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return 250;
    const rect = svg.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 500;
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragIdx.current === null) return;
    setLetterX(dragIdx.current, toSvgX(e.clientX));
  };

  const onPointerUp = () => {
    dragIdx.current = null;
  };

  const result = scoreKerning(positions, challenge.targets);

  const handleCheck = () => {
    setChecked(true);
    attempt(`typo-kerning-${challenge.id}`, result.score >= 75);
  };

  return (
    <LabPanel title="لعبة ضبط التباعد البصري (Latin Kerning Game)">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LabChoice
            label="اختر كلمة للتدريب"
            value={challenge.id}
            onChange={(id) => {
              const idx = KERNING_CHALLENGES.findIndex((c) => c.id === id);
              if (idx >= 0) switchWord(idx);
            }}
            options={KERNING_CHALLENGES.map((c) => ({ id: c.id, label: c.word }))}
          />
          <div className="text-xs text-muted-foreground">الحرفان الأول والأخير ثابتان؛ اسحب الحروف الوسطى أو حرّكها بالأسهم.</div>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 500 180"
          className="block h-auto w-full select-none rounded-2xl border border-border bg-background"
          style={{ touchAction: 'none' }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="img"
          aria-label={`منصة ضبط التباعد البصري لكلمة ${challenge.word}`}
        >
          <line x1={24} y1={126} x2={476} y2={126} className="stroke-border" strokeDasharray="4 4" strokeWidth={1.5} />
          {checked &&
            challenge.targets.map((tx, i) => (
              <g key={`ghost-${i}`} opacity={0.35}>
                <line x1={tx} y1={32} x2={tx} y2={148} style={{ stroke: 'hsl(var(--success))' }} strokeDasharray="3 3" strokeWidth={1.5} />
                <text
                  x={tx}
                  y={126}
                  textAnchor="middle"
                  style={{ fontSize: '84px', fontFamily: "Georgia, 'Times New Roman', serif", fill: 'hsl(var(--success))', direction: 'ltr' }}
                  className="font-bold pointer-events-none"
                >
                  {challenge.word[i]}
                </text>
              </g>
            ))}

          {challenge.word.split('').map((ch, i) => {
            const locked = i === 0 || i === challenge.word.length - 1;
            const selected = i === selectedIdx && !locked;
            return (
              <g
                key={`${challenge.id}-${i}`}
                className={locked ? 'cursor-default' : 'cursor-ew-resize'}
                onPointerDown={(e) => {
                  if (locked) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragIdx.current = i;
                  setSelectedIdx(i);
                }}
              >
                {selected && (
                  <rect
                    x={positions[i] - 32}
                    y={38}
                    width={64}
                    height={102}
                    rx={12}
                    style={{ fill: 'hsl(var(--primary) / 0.12)', stroke: 'hsl(var(--primary))' }}
                    strokeWidth={2}
                  />
                )}
                <text
                  x={positions[i]}
                  y={126}
                  textAnchor="middle"
                  style={{
                    fontSize: '84px',
                    fontFamily: "Georgia, 'Times New Roman', serif",
                    fill: locked ? 'hsl(var(--muted-foreground))' : 'hsl(var(--foreground))',
                    direction: 'ltr',
                  }}
                  className="font-bold"
                >
                  {ch}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-muted-foreground">الحرف المحدد:</span>
            {challenge.word.split('').map((ch, i) => {
              if (i === 0 || i === challenge.word.length - 1) return null;
              return (
                <Button
                  key={i}
                  type="button"
                  size="sm"
                  variant={selectedIdx === i ? 'default' : 'outline'}
                  className="h-8 w-8 font-mono"
                  onClick={() => setSelectedIdx(i)}
                >
                  {ch}
                </Button>
              );
            })}
            <div className="flex items-center gap-1" dir="ltr">
              <Button type="button" size="sm" variant="outline" onClick={() => setLetterX(selectedIdx, positions[selectedIdx] - 4)} aria-label="تحريك الحرف لليسار">
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setLetterX(selectedIdx, positions[selectedIdx] + 4)} aria-label="تحريك الحرف لليمين">
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => switchWord(wordIdx)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              أعد الضبط
            </Button>
            <Button type="button" size="sm" onClick={handleCheck}>
              تحقق من النتيجة
            </Button>
          </div>
        </div>

        {checked && (
          <div className="rounded-2xl border border-border bg-accent/40 p-3.5 text-xs" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-foreground">دقة التباعد البصري: {result.score}%</span>
              <span className="font-mono text-muted-foreground" dir="ltr">Avg error: {result.avgError}px</span>
            </div>
            <p className="mt-1 font-bold text-foreground">{result.feedback}</p>
            <p className="mt-1 text-muted-foreground">{challenge.note}</p>
          </div>
        )}
      </div>
    </LabPanel>
  );
};

interface ExpressivePreset {
  id: string;
  label: string;
  word: string;
  rotate: number;
  skew: number;
  scaleX: number;
  scaleY: number;
  curve: number;
  echo: boolean;
}

const EXPRESSIVE_PRESETS: readonly ExpressivePreset[] = [
  { id: 'rise', label: 'صعود', word: 'صعود', rotate: -14, skew: -8, scaleX: 1, scaleY: 1.25, curve: -24, echo: false },
  { id: 'fall', label: 'سقوط', word: 'سقوط', rotate: 18, skew: 10, scaleX: 0.95, scaleY: 1.15, curve: 32, echo: true },
  { id: 'wide', label: 'اتّساع', word: 'اتّساع', rotate: 0, skew: 0, scaleX: 1.45, scaleY: 0.85, curve: 0, echo: false },
  { id: 'echo', label: 'صدى', word: 'صدى', rotate: -4, skew: 6, scaleX: 1.05, scaleY: 1.05, curve: 0, echo: true },
  { id: 'rise-en', label: 'WAVE', word: 'WAVE', rotate: -6, skew: -12, scaleX: 1.15, scaleY: 1, curve: 26, echo: true },
];

export const TypographyExpressiveWord: React.FC = () => {
  const [word, setWord] = useState('صعود');
  const [rotate, setRotate] = useState(-14);
  const [skew, setSkew] = useState(-8);
  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1.25);
  const [curve, setCurve] = useState(-24);
  const [echo, setEcho] = useState(false);
  const [swatchId, setSwatchId] = useState<string>(SPECIMEN_SWATCHES[1].id);
  const [msg, setMsg] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const swatch = SPECIMEN_SWATCHES.find((s) => s.id === swatchId) ?? SPECIMEN_SWATCHES[1];
  const isLatin = /^[A-Za-z0-9\s\-!?]+$/.test(word.trim());

  const applyPreset = (p: ExpressivePreset) => {
    setWord(p.word);
    setRotate(p.rotate);
    setSkew(p.skew);
    setScaleX(p.scaleX);
    setScaleY(p.scaleY);
    setCurve(p.curve);
    setEcho(p.echo);
  };

  const exportPng = async () => {
    if (!svgRef.current) return;
    setMsg(null);
    await svgToPng(svgRef.current, 'expressive-word.png', 1400, swatch.bg);
    setMsg('تم تنزيل الكلمة التعبيرية بصيغة PNG.');
  };

  const exportSvg = () => {
    if (!svgRef.current) return;
    setMsg(null);
    downloadSvg(svgRef.current, 'expressive-word.svg');
    setMsg('تم تنزيل الكلمة التعبيرية بصيغة SVG.');
  };

  const cy = 150 + curve;

  return (
    <LabPanel title="الكلمة التعبيرية (Expressive Typography)">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-3.5">
          <div className="flex flex-wrap gap-1.5">
            {EXPRESSIVE_PRESETS.map((p) => (
              <Button key={p.id} type="button" size="sm" variant="outline" onClick={() => applyPreset(p)}>
                {p.label}
              </Button>
            ))}
          </div>

          <div className="space-y-1">
            <label htmlFor="expressive-word-input" className="text-xs font-bold text-foreground">اكتب الكلمة</label>
            <input
              id="expressive-word-input"
              type="text"
              maxLength={20}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <LabSlider label="الدوران" value={rotate} min={-45} max={45} step={1} unit="°" onChange={setRotate} />
          <LabSlider label="الإمالة (Skew)" value={skew} min={-35} max={35} step={1} unit="°" onChange={setSkew} />
          <LabSlider label="التمدد الأفقي" value={scaleX} min={0.6} max={1.8} step={0.05} unit="×" onChange={setScaleX} />
          <LabSlider label="التمدد الرأسي" value={scaleY} min={0.6} max={1.8} step={0.05} unit="×" onChange={setScaleY} />
          <LabSlider label="انحناء المسار" value={curve} min={-65} max={65} step={1} onChange={setCurve} />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="تأثير الصدى"
              value={echo ? 'on' : 'off'}
              onChange={(v) => setEcho(v === 'on')}
              options={[
                { id: 'off', label: 'دون صدى' },
                { id: 'on', label: 'صدى متكرر' },
              ]}
            />
            <div className="flex items-center gap-1.5">
              {SPECIMEN_SWATCHES.slice(0, 4).map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setSwatchId(sw.id)}
                  aria-label={sw.label}
                  className={`h-7 w-7 rounded-full border-2 ${swatchId === sw.id ? 'border-primary scale-110' : 'border-border'}`}
                  style={{ backgroundColor: sw.bg }}
                >
                  <span className="mx-auto block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sw.fg }} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <svg
            ref={svgRef}
            viewBox="0 0 560 300"
            className="block h-auto w-full rounded-2xl border border-border"
            role="img"
            aria-label={`كلمة تعبيرية: ${word}`}
          >
            <defs>
              <path id="exp-word-curve" d={`M 50 155 Q 280 ${cy} 510 155`} />
            </defs>
            <rect x={0} y={0} width={560} height={300} fill={swatch.bg} />
            {echo &&
              [2, 1].map((layer) => (
                <g
                  key={layer}
                  opacity={layer === 2 ? 0.14 : 0.3}
                  transform={`translate(280, 150) translate(${layer * 14}, ${layer * 10}) rotate(${rotate}) skewX(${skew}) scale(${scaleX}, ${scaleY}) translate(-280, -150)`}
                >
                  <text
                    x={280}
                    y={170}
                    textAnchor="middle"
                    fill={swatch.fg}
                    style={{ fontSize: '74px', fontWeight: 900, fontFamily: "'Cairo', sans-serif", direction: isLatin ? 'ltr' : 'rtl' }}
                  >
                    {word || 'تصميم'}
                  </text>
                </g>
              ))}
            <g transform={`translate(280, 150) rotate(${rotate}) skewX(${skew}) scale(${scaleX}, ${scaleY}) translate(-280, -150)`}>
              {Math.abs(curve) >= 12 ? (
                <text fill={swatch.fg} style={{ fontSize: '72px', fontWeight: 900, fontFamily: "'Cairo', sans-serif", direction: isLatin ? 'ltr' : 'rtl' }}>
                  <textPath href="#exp-word-curve" startOffset="50%" textAnchor="middle">
                    {word || 'تصميم'}
                  </textPath>
                </text>
              ) : (
                <text
                  x={280}
                  y={170}
                  textAnchor="middle"
                  fill={swatch.fg}
                  style={{ fontSize: '74px', fontWeight: 900, fontFamily: "'Cairo', sans-serif", direction: isLatin ? 'ltr' : 'rtl' }}
                >
                  {word || 'تصميم'}
                </text>
              )}
            </g>
          </svg>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={exportPng} className="gap-1.5">
              <Download className="h-4 w-4" />
              نزّل PNG
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={exportSvg} className="gap-1.5">
              <Download className="h-4 w-4" />
              نزّل SVG
            </Button>
            {msg && <span className="text-xs font-bold text-success" aria-live="polite">{msg}</span>}
          </div>
        </div>
      </div>
    </LabPanel>
  );
};

export const TypographyQuiz: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});

  const item = TYPO_QUIZ[idx];
  const chosen = answers[item.id];
  const answered = chosen !== undefined;
  const correct = chosen === item.answer;

  const answeredCount = Object.keys(answers).length;
  const correctCount = TYPO_QUIZ.filter((q) => answers[q.id] === q.answer).length;

  const pick = (optIdx: number) => {
    if (answered) return;
    setAnswers((prev) => ({ ...prev, [item.id]: optIdx }));
    if (!hints[item.id]) {
      attempt(`typo-quiz-${item.id}`, optIdx === item.answer);
    }
  };

  const revealHint = () => {
    if (!hints[item.id] && !answered) skip(`typo-quiz-${item.id}`);
    setHints((prev) => ({ ...prev, [item.id]: true }));
  };

  return (
    <div className="space-y-4">
      <LabReadouts
        items={[
          { label: 'السؤال', value: `${idx + 1}/${TYPO_QUIZ.length}` },
          { label: 'تمت الإجابة', value: String(answeredCount), tone: 'gold' },
          { label: 'إجابات صحيحة', value: String(correctCount), tone: 'success' },
          { label: 'الدقة', value: answeredCount ? `${Math.round((correctCount / answeredCount) * 100)}%` : '—' },
        ]}
      />

      <LabPanel title="اختبار الخطوط والطباعة (10 أسئلة)">
        <div className="space-y-4">
          <div className="text-base font-black leading-relaxed text-foreground">{item.question}</div>

          <div className="space-y-2" role="group" aria-label="خيارات السؤال">
            {item.options.map((opt, oi) => {
              const isSelected = chosen === oi;
              const isAnswer = oi === item.answer;
              let cls = 'border-border bg-card text-foreground hover:border-primary/60';
              if (answered) {
                if (isAnswer) cls = 'border-success bg-success/10 text-foreground';
                else if (isSelected) cls = 'border-destructive bg-destructive/10 text-foreground';
                else cls = 'border-border bg-card/60 text-muted-foreground';
              }
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={answered}
                  onClick={() => pick(oi)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${cls}`}
                >
                  <span>{opt}</span>
                  {answered && isAnswer && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />}
                  {answered && isSelected && !isAnswer && <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" size="sm" variant="outline" disabled={answered || Boolean(hints[item.id])} onClick={revealHint} className="gap-1.5">
              <HelpCircle className="h-4 w-4" />
              أظهر التلميح
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setIdx(0);
                setAnswers({});
                setHints({});
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              أعد الاختبار
            </Button>
          </div>

          {hints[item.id] && !answered && (
            <p className="rounded-2xl border border-border bg-accent/50 p-3 text-xs text-accent-foreground" aria-live="polite">
              تلميح: {item.hint}
            </p>
          )}

          {answered && (
            <div className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${correct ? 'border-success/50 bg-success/10' : 'border-destructive/50 bg-destructive/10'}`} aria-live="polite">
              <div className="font-black text-foreground">{correct ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}</div>
              <p className="mt-1 text-muted-foreground">{item.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <Button type="button" size="sm" variant="outline" disabled={idx === 0} onClick={() => setIdx((i) => Math.max(0, i - 1))}>
              السابق
            </Button>
            <span className="font-mono text-xs font-bold text-muted-foreground" dir="ltr">
              {idx + 1} / {TYPO_QUIZ.length}
            </span>
            <Button type="button" size="sm" disabled={idx === TYPO_QUIZ.length - 1} onClick={() => setIdx((i) => Math.min(TYPO_QUIZ.length - 1, i + 1))}>
              التالي
            </Button>
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
