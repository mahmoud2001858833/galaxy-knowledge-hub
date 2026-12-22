import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { type PixelDoc, TRANSPARENT, compose } from './pixel-model';
import { PIXEL_LESSONS, PIXEL_QUIZ, type PixelLesson, STARTER_SPRITES } from './pixel-data';

const MiniPixelPreview: React.FC<{
  size: number;
  palette: string[];
  pixels: number[] | Uint8Array;
  scale?: number;
  label: string;
}> = ({ size, palette, pixels, scale = 4, label }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = size * scale;
    canvas.height = size * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = pixels[y * size + x];
        if (p !== TRANSPARENT && palette[p]) {
          ctx.fillStyle = palette[p];
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
  }, [size, palette, pixels, scale]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      style={{ imageRendering: 'pixelated', width: size * scale, height: size * scale }}
      className="shrink-0 rounded-lg border border-border bg-muted/40"
    />
  );
};

interface Props {
  onLoadDoc: (doc: PixelDoc, notice: string) => void;
  onStartLessonBlank: (lesson: PixelLesson) => void;
}

export const PixelLessonsAndQuiz: React.FC<Props> = ({ onLoadDoc, onStartLessonBlank }) => {
  const { attempt, skip } = useToolPractice();
  const [section, setSection] = useState<'lessons' | 'starters' | 'quiz'>('lessons');
  const [selectedLessonId, setSelectedLessonId] = useState(PIXEL_LESSONS[0].id);
  const [refFrame, setRefFrame] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizRevealed, setQuizRevealed] = useState<Record<string, boolean>>({});

  const lesson = PIXEL_LESSONS.find((l) => l.id === selectedLessonId) ?? PIXEL_LESSONS[0];

  // Gentle animation for multi-frame lesson reference (paused when prefers-reduced-motion)
  useEffect(() => {
    setRefFrame(0);
    if (lesson.frames.length <= 1) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const id = window.setInterval(() => {
      setRefFrame((f) => (f + 1) % lesson.frames.length);
    }, Math.max(150, lesson.frames[0].delay));
    return () => window.clearInterval(id);
  }, [lesson]);

  const currentRefPixels = lesson.frames[refFrame % lesson.frames.length]?.pixels ?? lesson.frames[0].pixels;

  return (
    <LabPanel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="أقسام التعلم والقوالب">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'lessons'}
            onClick={() => setSection('lessons')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              section === 'lessons'
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            10 دروس قصيرة
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'starters'}
            onClick={() => setSection('starters')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              section === 'starters'
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            8 رسومات جاهزة للتعديل
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'quiz'}
            onClick={() => setSection('quiz')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              section === 'quiz'
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            اختبر فهمك
          </button>
        </div>
      </div>

      {section === 'lessons' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr]">
          <div className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {PIXEL_LESSONS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedLessonId(item.id)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-right text-xs font-bold transition ${
                  item.id === lesson.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {idx + 1}. {item.title}
              </button>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-border bg-background p-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-black text-foreground">{lesson.title}</h4>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground" dir="ltr">
                    {lesson.en} · {lesson.size}×{lesson.size}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{lesson.goal}</p>
              </div>
              <MiniPixelPreview
                size={lesson.size}
                palette={lesson.palette}
                pixels={currentRefPixels}
                scale={5}
                label={`مرجع درس ${lesson.title}`}
              />
            </div>

            <ol className="list-decimal space-y-1.5 ps-5 text-xs leading-relaxed text-foreground">
              {lesson.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>

            <div className="rounded-xl border border-border bg-accent/40 p-3 text-xs">
              <div className="font-black text-accent-foreground">{lesson.tipTitle}</div>
              <p className="mt-1 leading-relaxed text-muted-foreground">{lesson.tip}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onStartLessonBlank(lesson)}>
                ابدأ الدرس بلوحة فارغة وألوانه
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const doc: PixelDoc = {
                    size: lesson.size,
                    palette: [...lesson.palette],
                    frames: lesson.frames.map((fr, i) => ({
                      id: `f${i + 1}`,
                      delay: fr.delay,
                      layers: [{ id: `f${i + 1}-l1`, name: 'المرجع', visible: true, pixels: [...fr.pixels] }],
                    })),
                  };
                  onLoadDoc(doc, `تم تحميل مرجع «${lesson.title}» إلى المحرر.`);
                }}
              >
                افتح المرجع داخل المحرر لتفحصه
              </Button>
            </div>
          </div>
        </div>
      )}

      {section === 'starters' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STARTER_SPRITES.map((sp) => {
            const sample = sp.makeDoc();
            const first = compose(sample.frames[0], sample.size, sample.size);
            return (
              <div
                key={sp.id}
                className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-background p-3 text-center"
              >
                <MiniPixelPreview
                  size={sample.size}
                  palette={sample.palette}
                  pixels={first}
                  scale={4}
                  label={`معاينة ${sp.name}`}
                />
                <div>
                  <div className="text-xs font-black text-foreground">{sp.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {sample.frames.length === 1 ? 'إطار واحد' : `${sample.frames.length} إطارات`}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full text-xs"
                  onClick={() => onLoadDoc(sp.makeDoc(), `تم فتح «${sp.name}» للتعديل.`)}
                >
                  افتح في المحرر
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {section === 'quiz' && (
        <div className="space-y-3">
          {PIXEL_QUIZ.map((q, qi) => {
            const chosen = quizAnswers[q.id];
            const revealed = quizRevealed[q.id];
            const answered = chosen !== undefined;
            return (
              <div key={q.id} className="space-y-2 rounded-2xl border border-border bg-background p-4">
                <div className="text-sm font-black text-foreground">
                  {qi + 1}. {q.question}
                </div>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isSelected = chosen === oi;
                    const isRight = oi === q.correct;
                    let tone = 'border-border bg-card text-foreground hover:border-primary/50';
                    if (answered || revealed) {
                      if (isRight) tone = 'border-success bg-success/10 text-foreground';
                      else if (isSelected) tone = 'border-destructive bg-destructive/10 text-foreground';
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
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-bold transition ${tone}`}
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
                        {revealed && !answered ? 'الإجابة: ' : chosen === q.correct ? 'إجابة صحيحة. ' : 'راجع القاعدة: '}
                      </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </LabPanel>
  );
};
