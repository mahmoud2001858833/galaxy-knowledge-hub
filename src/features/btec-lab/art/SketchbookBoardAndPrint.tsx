import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle2, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  ENTRY_TYPES,
  REFLECTION_QUIZ,
  STAGES,
  type SketchbookEntry,
  type SketchbookProject,
  bibliography,
} from './sketchbook-model';

export const SketchSvgPreview: React.FC<{ strokes?: SketchbookEntry['strokes'] }> = ({ strokes }) => {
  if (!strokes || strokes.length === 0) return null;
  return (
    <svg viewBox="0 0 420 250" className="block w-full rounded-xl border border-border bg-card" role="img" aria-label="رسم سريع محفوظ">
      {strokes.map((s, si) => {
        if (s.tool === 'eraser' || s.points.length === 0) return null;
        return (
          <polyline
            key={si}
            points={s.points.map(([x, y]) => `${x},${y}`).join(' ')}
            fill="none"
            stroke={s.color}
            strokeWidth={s.size}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
};

interface MoodboardProps {
  entries: SketchbookEntry[];
  images: Record<string, string>;
  onMoveEntry: (id: string, pos: { x: number; y: number }) => void;
}

export const SketchbookMoodboard: React.FC<MoodboardProps> = ({ entries, images, onMoveEntry }) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<{ id: string; offX: number; offY: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(entries[0]?.id ?? null);

  const nudge = (id: string, dx: number, dy: number) => {
    const target = entries.find((e) => e.id === id);
    if (!target) return;
    onMoveEntry(id, {
      x: Math.max(8, Math.min(720, Math.round(target.boardPos.x + dx))),
      y: Math.max(8, Math.min(440, Math.round(target.boardPos.y + dy))),
    });
  };

  return (
    <LabPanel title="لوحة الإلهام (Moodboard — ترتيب حر)">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>اسحب البطاقات لترتيب أفكارك بصريا، أو حدّد بطاقة وحرّكها بالأزرار.</span>
          {selectedId && (
            <div className="flex items-center gap-1">
              <Button type="button" size="sm" variant="outline" aria-label="تحريك للأعلى" onClick={() => nudge(selectedId, 0, -24)}>
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="sm" variant="outline" aria-label="تحريك للأسفل" onClick={() => nudge(selectedId, 0, 24)}>
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="sm" variant="outline" aria-label="تحريك لليسار" onClick={() => nudge(selectedId, -24, 0)}>
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="sm" variant="outline" aria-label="تحريك لليمين" onClick={() => nudge(selectedId, 24, 0)}>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>

        <div className="relative overflow-x-auto rounded-2xl border border-border bg-muted/40">
          <div
            ref={boardRef}
            className="relative h-[540px] w-[940px]"
            style={{ touchAction: 'none' }}
            onPointerMove={(e) => {
              if (!drag || !boardRef.current) return;
              const box = boardRef.current.getBoundingClientRect();
              const x = Math.max(8, Math.min(720, Math.round(e.clientX - box.left - drag.offX)));
              const y = Math.max(8, Math.min(440, Math.round(e.clientY - box.top - drag.offY)));
              onMoveEntry(drag.id, { x, y });
            }}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
          >
            {entries.map((entry) => {
              const stageName = STAGES.find((s) => s.id === entry.stage)?.name ?? entry.stage;
              const imgUrl = entry.imageId ? images[entry.imageId] : undefined;
              const isSel = selectedId === entry.id;
              return (
                <div
                  key={entry.id}
                  onPointerDown={(e) => {
                    setSelectedId(entry.id);
                    const box = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDrag({ id: entry.id, offX: e.clientX - box.left, offY: e.clientY - box.top });
                  }}
                  style={{ left: entry.boardPos.x, top: entry.boardPos.y }}
                  className={`absolute w-[210px] cursor-grab select-none space-y-1.5 rounded-2xl border bg-card p-2.5 shadow-sm active:cursor-grabbing ${
                    isSel ? 'z-10 border-primary ring-2 ring-primary/30' : 'border-border'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-muted-foreground">
                    <span className="rounded bg-accent px-1.5 py-0.5 text-accent-foreground">{stageName}</span>
                    <span dir="ltr">{entry.date}</span>
                  </div>
                  <div className="truncate text-xs font-black text-foreground">{entry.title}</div>
                  {imgUrl && <img src={imgUrl} alt={entry.title} className="max-h-24 w-full rounded-lg object-cover" />}
                  {entry.type === 'sketch' && <SketchSvgPreview strokes={entry.strokes} />}
                  {entry.type === 'palette' && entry.colors && (
                    <div className="flex h-6 overflow-hidden rounded-lg border border-border">
                      {entry.colors.map((c, ci) => (
                        <span key={`${c}-${ci}`} className="flex-1" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  )}
                  {entry.body && <p className="line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">{entry.body}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </LabPanel>
  );
};

export const SketchbookReflectionQuiz: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <LabPanel title="تدرّب على التوثيق التأملي (وصف ← تحليل ← تقييم)">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {REFLECTION_QUIZ.map((q) => {
          const chosen = answers[q.id];
          const isRev = revealed[q.id];
          const done = chosen !== undefined;
          return (
            <div key={q.id} className="space-y-2 rounded-2xl border border-border bg-background p-3.5">
              <div className="flex items-start gap-1.5 text-xs font-black text-foreground">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{q.statement}</span>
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
                        setAnswers((p) => ({ ...p, [q.id]: oi }));
                        attempt(q.id, oi === q.correct);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-right text-xs font-bold ${cls}`}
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
                    setRevealed((p) => ({ ...p, [q.id]: true }));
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
  );
};

export const SketchbookPrintView: React.FC<{ project: SketchbookProject; images: Record<string, string> }> = ({
  project,
  images,
}) => {
  const bib = bibliography(project);
  return (
    <div className="sketchbook-print-area hidden print:block">
      <div className="mb-6 border-b pb-3">
        <h1 className="text-2xl font-black">{project.title}</h1>
        {project.theme && <p className="text-sm">الموضوع: {project.theme}</p>}
        <p className="text-xs">تاريخ الإنشاء: {project.createdAt}</p>
      </div>

      {STAGES.map((st) => {
        const list = project.entries.filter((e) => e.stage === st.id);
        if (list.length === 0) return null;
        return (
          <section key={st.id} className="mb-6">
            <h2 className="mb-2 border-b pb-1 text-base font-black">
              {st.name} ({st.en})
            </h2>
            <div className="space-y-3">
              {list.map((e) => (
                <article key={e.id} className="sketchbook-print-card rounded-lg border p-3 text-xs">
                  <div className="flex justify-between font-bold">
                    <span>
                      {e.title} ({ENTRY_TYPES.find((t) => t.id === e.type)?.name})
                    </span>
                    <span dir="ltr">{e.date}</span>
                  </div>
                  {e.imageId && images[e.imageId] && (
                    <img src={images[e.imageId]} alt={e.title} className="my-2 max-h-52 object-contain" />
                  )}
                  {e.type === 'sketch' && (
                    <div className="my-2 max-w-sm">
                      <SketchSvgPreview strokes={e.strokes} />
                    </div>
                  )}
                  {e.type === 'palette' && e.colors && (
                    <div className="my-2 flex gap-1">
                      {e.colors.map((c, i) => (
                        <span key={`${c}-${i}`} className="inline-block h-6 w-10 border" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  )}
                  {e.material && <p><strong>الخامة:</strong> {e.material} — <strong>الطريقة:</strong> {e.method}</p>}
                  {e.result && <p><strong>النتيجة:</strong> {e.result}</p>}
                  {e.artistName && <p><strong>الفنان:</strong> {e.artistName} — {e.artworkTitle} {e.year}</p>}
                  {e.analysis && <p><strong>التحليل:</strong> {e.analysis}</p>}
                  {e.strengths && <p><strong>نقاط القوة:</strong> {e.strengths}</p>}
                  {e.weaknesses && <p><strong>نقاط الضعف:</strong> {e.weaknesses}</p>}
                  {e.body && <p className="mt-1 whitespace-pre-wrap">{e.body}</p>}
                  {e.source && <p className="mt-1 text-[10px]">المصدر: {e.source}</p>}
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {bib.length > 0 && (
        <section className="mt-6 border-t pt-3">
          <h2 className="mb-2 text-base font-black">قائمة المراجع والمصادر (Bibliography)</h2>
          <ol className="list-decimal space-y-1 ps-5 text-xs">
            {bib.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
};
