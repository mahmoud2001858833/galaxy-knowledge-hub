import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { drawStroke } from './brush';
import {
  ASPECT_RATIOS,
  CAMERA_ANGLES,
  CAMERA_MOVES,
  type CameraAngle,
  SHOT_SIZES,
  STORYBOARD_QUIZ,
  type ShotSize,
  type StoryboardDoc,
  cameraTransform,
  totalDuration,
} from './storyboard-model';

const ShotIllustration: React.FC<{ shot: ShotSize }> = ({ shot }) => {
  // Visual framing of a figure inside 120×74 frame
  const params: Record<ShotSize, { cy: number; r: number; bodyW: number }> = {
    ews: { cy: 50, r: 4, bodyW: 5 },
    ls: { cy: 24, r: 7, bodyW: 11 },
    ms: { cy: 22, r: 12, bodyW: 24 },
    cu: { cy: 30, r: 21, bodyW: 44 },
    ecu: { cy: 40, r: 38, bodyW: 72 },
  };
  const p = params[shot];
  return (
    <svg viewBox="0 0 120 74" className="block w-full rounded-xl border border-border bg-background" role="img" aria-label={`مثال ${shot}`}>
      <line x1={0} y1={58} x2={120} y2={58} className="stroke-border" strokeWidth={1.5} />
      {shot === 'ews' && (
        <>
          <polygon points="8,58 34,26 60,58" className="fill-muted" />
          <polygon points="62,58 92,20 116,58" className="fill-muted" />
        </>
      )}
      <circle cx={60} cy={p.cy} r={p.r} className="fill-primary" />
      <rect x={60 - p.bodyW / 2} y={p.cy + p.r + 2} width={p.bodyW} height={60} rx={p.bodyW * 0.35} className="fill-primary/80" />
      {shot === 'ecu' && (
        <>
          <circle cx={46} cy={36} r={5} className="fill-primary-foreground" />
          <circle cx={74} cy={36} r={5} className="fill-primary-foreground" />
        </>
      )}
    </svg>
  );
};

const AngleIllustration: React.FC<{ angle: CameraAngle }> = ({ angle }) => (
  <svg viewBox="0 0 120 74" className="block w-full rounded-xl border border-border bg-background" role="img" aria-label={`زاوية ${angle}`}>
    {angle === 'eye' && (
      <g>
        <line x1={26} y1={37} x2={92} y2={37} className="stroke-primary" strokeDasharray="3 3" strokeWidth={2} />
        <rect x={14} y={29} width={18} height={16} rx={3} style={{ fill: 'hsl(var(--gold))' }} />
        <circle cx={92} cy={32} r={8} className="fill-primary" />
        <rect x={85} y={42} width={14} height={24} rx={4} className="fill-primary/80" />
      </g>
    )}
    {angle === 'high' && (
      <g>
        <line x1={26} y1={18} x2={88} y2={52} className="stroke-primary" strokeDasharray="3 3" strokeWidth={2} />
        <rect x={12} y={10} width={18} height={14} rx={3} transform="rotate(24 21 17)" style={{ fill: 'hsl(var(--gold))' }} />
        <circle cx={90} cy={46} r={7} className="fill-primary" />
        <rect x={84} y={54} width={12} height={16} rx={3} className="fill-primary/80" />
      </g>
    )}
    {angle === 'low' && (
      <g>
        <line x1={26} y1={58} x2={88} y2={24} className="stroke-primary" strokeDasharray="3 3" strokeWidth={2} />
        <rect x={12} y={50} width={18} height={14} rx={3} transform="rotate(-24 21 57)" style={{ fill: 'hsl(var(--gold))' }} />
        <circle cx={90} cy={22} r={9} className="fill-primary" />
        <rect x={81} y={33} width={18} height={36} rx={4} className="fill-primary/80" />
      </g>
    )}
    {angle === 'dutch' && (
      <g transform="rotate(-14 60 37)">
        <line x1={0} y1={52} x2={120} y2={52} className="stroke-border" strokeWidth={2} />
        <circle cx={60} cy={28} r={10} className="fill-primary" />
        <rect x={51} y={40} width={18} height={26} rx={4} className="fill-primary/80" />
      </g>
    )}
    {angle === 'overhead' && (
      <g>
        <line x1={60} y1={22} x2={60} y2={54} className="stroke-primary" strokeDasharray="3 3" strokeWidth={2} />
        <rect x={51} y={6} width={18} height={14} rx={3} style={{ fill: 'hsl(var(--gold))' }} />
        <ellipse cx={60} cy={56} rx={16} ry={8} className="fill-primary/70" />
        <circle cx={60} cy={56} r={6} className="fill-primary" />
      </g>
    )}
  </svg>
);

export const StoryboardAnimaticPlayer: React.FC<{ board: StoryboardDoc }> = ({ board }) => {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const total = Math.max(0.5, totalDuration(board));
  const dims = ASPECT_RATIOS.find((a) => a.id === board.aspect) ?? ASPECT_RATIOS[0];

  useEffect(() => {
    setElapsed((e) => Math.min(e, total));
  }, [total]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= total) {
          setPlaying(false);
          return total;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, total]);

  // Locate active panel & local progress t in [0..1]
  let acc = 0;
  let activeIdx = 0;
  let localT = 0;
  for (let i = 0; i < board.panels.length; i++) {
    const dur = Math.max(0.5, board.panels[i].duration);
    if (elapsed <= acc + dur || i === board.panels.length - 1) {
      activeIdx = i;
      localT = Math.max(0, Math.min(1, (elapsed - acc) / dur));
      break;
    }
    acc += dur;
  }
  const panel = board.panels[activeIdx];
  const cam = cameraTransform(panel.cameraMove, localT);

  // Render active panel onto animatic canvas with simulated camera transform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !panel) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, dims.w, dims.h);
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, dims.w, dims.h);

    const layer = document.createElement('canvas');
    layer.width = dims.w;
    layer.height = dims.h;
    const lctx = layer.getContext('2d');
    if (lctx) {
      for (const s of panel.strokes) drawStroke(lctx, s);
    }

    ctx.save();
    ctx.translate(dims.w / 2 + cam.tx * dims.w, dims.h / 2 + cam.ty * dims.h);
    ctx.rotate((cam.rotate * Math.PI) / 180);
    ctx.scale(cam.scale, cam.scale);
    ctx.drawImage(layer, -dims.w / 2, -dims.h / 2);
    ctx.restore();
  }, [panel, dims.w, dims.h, cam.tx, cam.ty, cam.scale, cam.rotate]);

  const shotLabel = SHOT_SIZES.find((s) => s.id === panel.shotSize)?.name ?? panel.shotSize;
  const moveLabel = CAMERA_MOVES.find((m) => m.id === panel.cameraMove)?.name ?? panel.cameraMove;

  return (
    <LabPanel title="عرض الأنيماتيك (Animatic Player)">
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-3">
          <div className="relative overflow-hidden rounded-2xl border-2 border-border shadow-sm">
            <canvas
              ref={canvasRef}
              width={dims.w}
              height={dims.h}
              role="img"
              aria-label={`عرض الأنيماتيك: لوحة ${activeIdx + 1} من ${board.panels.length}`}
              style={{ maxWidth: '100%', height: 'auto' }}
              className="block"
            />
            {panel.dialogue && (
              <div className="absolute inset-x-3 bottom-3 rounded-xl bg-foreground/85 px-3 py-1.5 text-center text-xs font-bold text-background">
                {panel.dialogue}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-bold text-primary">
              لوحة {activeIdx + 1} / {board.panels.length}: {panel.title}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 font-bold text-foreground">{shotLabel}</span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 font-bold text-muted-foreground">كاميرا: {moveLabel}</span>
            {panel.sound && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 font-bold text-accent-foreground">
                الصوت: {panel.sound}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-background p-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (elapsed >= total) setElapsed(0);
                setPlaying((p) => !p);
              }}
              className="gap-1.5"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'إيقاف' : 'تشغيل الأنيماتيك'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false);
                setElapsed(0);
              }}
              className="gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              من البداية
            </Button>
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-xs">
            <input
              type="range"
              aria-label="الزمن في الأنيماتيك"
              min={0}
              max={total}
              step={0.05}
              value={elapsed}
              onChange={(e) => {
                setPlaying(false);
                setElapsed(Number(e.target.value));
              }}
              className="w-full accent-primary"
            />
            <span className="shrink-0 font-mono text-xs font-bold text-muted-foreground" dir="ltr">
              {fmt(elapsed, 1)}s / {fmt(total, 1)}s
            </span>
          </div>
        </div>
      </div>
    </LabPanel>
  );
};

export const StoryboardShotLibrary: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-5">
      <LabPanel title="مكتبة أحجام اللقطات (Shot Sizes)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SHOT_SIZES.map((s) => (
            <div key={s.id} className="space-y-2 rounded-2xl border border-border bg-background p-3">
              <ShotIllustration shot={s.id} />
              <div>
                <div className="text-xs font-black text-foreground">{s.name}</div>
                <div className="text-[10px] font-bold text-muted-foreground" dir="ltr">
                  {s.en}
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">{s.effect}</p>
            </div>
          ))}
        </div>
      </LabPanel>

      <LabPanel title="زوايا الكاميرا وتأثيرها الدرامي (Camera Angles)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CAMERA_ANGLES.map((a) => (
            <div key={a.id} className="space-y-2 rounded-2xl border border-border bg-background p-3">
              <AngleIllustration angle={a.id} />
              <div>
                <div className="text-xs font-black text-foreground">{a.name}</div>
                <div className="text-[10px] font-bold text-muted-foreground" dir="ltr">
                  {a.en}
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">{a.effect}</p>
            </div>
          ))}
        </div>
      </LabPanel>

      <LabPanel title="اختبر معرفتك بلغة الكاميرا">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {STORYBOARD_QUIZ.map((q, qi) => {
            const chosen = answers[q.id];
            const isRev = revealed[q.id];
            const done = chosen !== undefined;
            return (
              <div key={q.id} className="space-y-2 rounded-2xl border border-border bg-background p-3.5">
                <div className="flex items-start gap-1.5 text-xs font-black text-foreground">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    {qi + 1}. {q.question}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const right = oi === q.correct;
                    const sel = chosen === oi;
                    let cls = 'border-border bg-card text-foreground hover:border-primary/50';
                    if (done || isRev) {
                      if (right) cls = 'border-success bg-success/10 text-foreground';
                      else if (sel) cls = 'border-destructive bg-destructive/10 text-foreground';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={done || isRev}
                        onClick={() => {
                          setAnswers((prev) => ({ ...prev, [q.id]: oi }));
                          attempt(q.id, oi === q.correct);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right text-xs font-bold ${cls}`}
                      >
                        <span>{opt}</span>
                        {(done || isRev) && right && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />}
                      </button>
                    );
                  })}
                </div>
                {!done && !isRev ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      skip(q.id);
                      setRevealed((prev) => ({ ...prev, [q.id]: true }));
                    }}
                  >
                    أظهر الإجابة
                  </Button>
                ) : (
                  <p aria-live="polite" className="text-[11px] leading-relaxed text-muted-foreground">
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </LabPanel>
    </div>
  );
};
