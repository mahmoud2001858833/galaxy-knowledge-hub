import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  ARRANGE_COLORS,
  ARRANGE_EXERCISES,
  describeArrangement,
  overlay,
  type SceneElementId,
  type SceneElementState,
} from './composition';

const W = 720;
const H = 450;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Props {
  exerciseIndex: number;
  onSelectExercise: (idx: number) => void;
}

/** «رتّب المشهد»: 8 تمارين تعبيرية بعناصر قابلة للتحريك دون إجابة واحدة صحيحة. */
export const CompositionArrange: React.FC<Props> = ({ exerciseIndex, onSelectExercise }) => {
  const { selfRated } = useToolPractice();
  const exercise = ARRANGE_EXERCISES[exerciseIndex] ?? ARRANGE_EXERCISES[0];

  const [elementsMap, setElementsMap] = useState<Record<string, SceneElementState[]>>(() => {
    const init: Record<string, SceneElementState[]> = {};
    for (const ex of ARRANGE_EXERCISES) {
      init[ex.id] = ex.initial.map((e) => ({ ...e }));
    }
    return init;
  });
  const [selectedId, setSelectedId] = useState<SceneElementId>('person');
  const [guide, setGuide] = useState<'none' | 'thirds' | 'center' | 'diagonals'>('thirds');
  const [showHint, setShowHint] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const draggingRef = useRef<SceneElementId | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const elements = elementsMap[exercise.id] ?? exercise.initial;
  const selected = elements.find((e) => e.id === selectedId) ?? elements[0];

  const updateElement = (id: SceneElementId, patch: Partial<SceneElementState>) => {
    setElementsMap((prev) => ({
      ...prev,
      [exercise.id]: (prev[exercise.id] ?? exercise.initial).map((el) =>
        el.id === id
          ? {
              ...el,
              ...patch,
              x: clamp(patch.x ?? el.x, 0.06, 0.94),
              y: clamp(patch.y ?? el.y, 0.1, 0.9),
              scale: clamp(patch.scale ?? el.scale, 0.6, 1.5),
            }
          : el,
      ),
    }));
  };

  const resetExercise = () => {
    setElementsMap((prev) => ({
      ...prev,
      [exercise.id]: exercise.initial.map((e) => ({ ...e })),
    }));
    setSavedNote(null);
  };

  const effect = useMemo(
    () => describeArrangement(elements, exercise.id),
    [elements, exercise.id],
  );

  const guideShapes = useMemo(
    () => (guide === 'none' ? [] : overlay(guide, W, H)),
    [guide],
  );

  const clientToNorm = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: clamp((clientX - rect.left) / rect.width, 0.06, 0.94),
      y: clamp((clientY - rect.top) / rect.height, 0.1, 0.9),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    const pt = clientToNorm(e.clientX, e.clientY);
    if (!pt) return;
    updateElement(draggingRef.current, { x: pt.x, y: pt.y });
  };

  const nudge = (dx: number, dy: number) => {
    updateElement(selected.id, { x: selected.x + dx, y: selected.y + dy });
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 0.06 : 0.025;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nudge(step, 0);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nudge(-step, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nudge(0, -step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      nudge(0, step);
    }
  };

  const sun = elements.find((e) => e.id === 'sun')!;
  const hill = elements.find((e) => e.id === 'hill')!;
  const tree = elements.find((e) => e.id === 'tree')!;
  const person = elements.find((e) => e.id === 'person')!;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اختر الفكرة التعبيرية (8 تمارين)">
            <div className="grid grid-cols-2 gap-1.5">
              {ARRANGE_EXERCISES.map((ex, idx) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    onSelectExercise(idx);
                    setShowHint(false);
                    setSavedNote(null);
                  }}
                  className={
                    idx === exerciseIndex
                      ? 'rounded-xl border border-transparent bg-primary px-3 py-2 text-right text-xs font-bold text-primary-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                      : 'rounded-xl border border-border bg-card px-3 py-2 text-right text-xs font-bold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  }
                >
                  <span>{ex.idea}</span>
                  <span className="ms-1 text-[10px] opacity-75" dir="ltr">({ex.en})</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-foreground">{exercise.prompt}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowHint((h) => !h)}
              >
                {showHint ? 'إخفاء الاقتراح' : 'فكرة للتجربة'}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={resetExercise} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                إعادة الترتيب
              </Button>
            </div>
            {showHint && (
              <p className="mt-2 rounded-xl border border-border bg-accent/40 p-2.5 text-xs leading-relaxed text-accent-foreground">
                {exercise.hint}
              </p>
            )}
          </LabPanel>

          <LabPanel title="تحكّم بالعنصر المحدد">
            <div className="space-y-3">
              <LabChoice
                label="العنصر النشط"
                value={selectedId}
                onChange={(v) => setSelectedId(v as SceneElementId)}
                options={elements.map((el) => ({ id: el.id, label: el.label }))}
              />
              <LabSlider
                label={`حجم ${selected.label}`}
                value={selected.scale}
                min={0.6}
                max={1.5}
                step={0.05}
                onChange={(v) => updateElement(selected.id, { scale: v })}
              />
              <div>
                <div className="mb-1.5 text-xs font-bold text-muted-foreground">
                  تحريك دقيق بلوحة المفاتيح أو الأزرار
                </div>
                <div className="flex items-center gap-1.5" dir="ltr">
                  <Button type="button" size="sm" variant="outline" aria-label="تحريك لليسار" onClick={() => nudge(-0.04, 0)}>
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" aria-label="تحريك للأعلى" onClick={() => nudge(0, -0.04)}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" aria-label="تحريك للأسفل" onClick={() => nudge(0, 0.04)}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" aria-label="تحريك لليمين" onClick={() => nudge(0.04, 0)}>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <LabChoice
                label="شبكة مساعدة"
                value={guide}
                onChange={(v) => setGuide(v as 'none' | 'thirds' | 'center' | 'diagonals')}
                options={[
                  { id: 'none', label: 'بدون' },
                  { id: 'thirds', label: 'الأثلاث' },
                  { id: 'center', label: 'المركز' },
                  { id: 'diagonals', label: 'الأقطار' },
                ]}
              />
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="p-2 sm:p-3">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            tabIndex={0}
            role="img"
            aria-label={`مشهد تمرين ${exercise.idea}: اسحب الشمس أو التلة أو الشجرة أو الشخص أو استخدم مفاتيح الأسهم لتحريك العنصر المحدد`}
            onKeyDown={handleStageKeyDown}
            onPointerMove={handlePointerMove}
            onPointerUp={() => {
              draggingRef.current = null;
            }}
            onPointerCancel={() => {
              draggingRef.current = null;
            }}
            style={{ touchAction: 'none' }}
            className="block h-auto w-full select-none rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <defs>
              <linearGradient id="arrSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ARRANGE_COLORS.skyTop} />
                <stop offset="100%" stopColor={ARRANGE_COLORS.skyBottom} />
              </linearGradient>
            </defs>

            {/* Sky and horizon ground */}
            <rect x={0} y={0} width={W} height={H * 0.72} fill="url(#arrSky)" />
            <rect x={0} y={H * 0.7} width={W} height={H * 0.3} fill={ARRANGE_COLORS.ground} />

            {/* Sun */}
            <g
              transform={`translate(${sun.x * W}, ${sun.y * H}) scale(${sun.scale})`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                draggingRef.current = 'sun';
                setSelectedId('sun');
              }}
              className="cursor-grab active:cursor-grabbing"
            >
              <circle cx={0} cy={0} r={42} fill={ARRANGE_COLORS.sunGlow} opacity={0.28} />
              <circle cx={0} cy={0} r={26} fill={ARRANGE_COLORS.sun} />
              {selectedId === 'sun' && (
                <circle cx={0} cy={0} r={34} fill="none" strokeWidth={2.5} strokeDasharray="5 4" style={{ stroke: 'hsl(var(--primary-foreground))' }} />
              )}
            </g>

            {/* Hill */}
            <g
              transform={`translate(${hill.x * W}, ${hill.y * H}) scale(${hill.scale})`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                draggingRef.current = 'hill';
                setSelectedId('hill');
              }}
              className="cursor-grab active:cursor-grabbing"
            >
              <path d="M-190,75 Q-40,-85 110,-20 Q165,10 210,75 Z" fill={ARRANGE_COLORS.hillFar} />
              <path d="M-150,75 Q-10,-52 145,75 Z" fill={ARRANGE_COLORS.hillNear} />
              {selectedId === 'hill' && (
                <rect x={-110} y={-55} width={220} height={110} rx={12} fill="none" strokeWidth={2} strokeDasharray="6 5" style={{ stroke: 'hsl(var(--primary-foreground))' }} />
              )}
            </g>

            {/* Tree */}
            <g
              transform={`translate(${tree.x * W}, ${tree.y * H}) scale(${tree.scale})`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                draggingRef.current = 'tree';
                setSelectedId('tree');
              }}
              className="cursor-grab active:cursor-grabbing"
            >
              <ellipse cx={0} cy={46} rx={34} ry={7} fill={ARRANGE_COLORS.person} opacity={0.22} />
              <path d="M-7,46 L-5,-8 L5,-8 L8,46 Z" fill={ARRANGE_COLORS.trunk} />
              <circle cx={-18} cy={-20} r={24} fill={ARRANGE_COLORS.foliage} />
              <circle cx={18} cy={-18} r={22} fill={ARRANGE_COLORS.foliage} />
              <circle cx={0} cy={-38} r={26} fill={ARRANGE_COLORS.foliage} />
              {selectedId === 'tree' && (
                <circle cx={0} cy={-12} r={54} fill="none" strokeWidth={2.5} strokeDasharray="5 4" style={{ stroke: 'hsl(var(--primary-foreground))' }} />
              )}
            </g>

            {/* Person */}
            <g
              transform={`translate(${person.x * W}, ${person.y * H}) scale(${person.scale})`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                draggingRef.current = 'person';
                setSelectedId('person');
              }}
              className="cursor-grab active:cursor-grabbing"
            >
              <ellipse cx={0} cy={38} rx={18} ry={5} fill={ARRANGE_COLORS.person} opacity={0.25} />
              <circle cx={0} cy={-22} r={9} fill={ARRANGE_COLORS.person} />
              <path d="M-9,-10 L9,-10 L13,18 L-13,18 Z" fill={ARRANGE_COLORS.personAccent} />
              <path d="M-8,18 L-10,37 L-3,37 L-1,18 M8,18 L10,37 L3,37 L1,18" fill={ARRANGE_COLORS.person} />
              {selectedId === 'person' && (
                <circle cx={0} cy={6} r={38} fill="none" strokeWidth={2.5} strokeDasharray="5 4" style={{ stroke: 'hsl(var(--primary-foreground))' }} />
              )}
            </g>

            {/* Optional composition guide */}
            {guideShapes.map((s, idx) =>
              s.kind === 'line' ? (
                <line
                  key={idx}
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  style={{ stroke: ARRANGE_COLORS.guide }}
                  strokeOpacity={0.55}
                  strokeWidth={1.5}
                  strokeDasharray={s.dashed ? '6 5' : undefined}
                  pointerEvents="none"
                />
              ) : s.kind === 'circle' ? (
                <circle
                  key={idx}
                  cx={s.cx}
                  cy={s.cy}
                  r={s.r}
                  fill="none"
                  style={{ stroke: ARRANGE_COLORS.guide }}
                  strokeOpacity={0.65}
                  strokeWidth={1.5}
                  pointerEvents="none"
                />
              ) : null,
            )}
          </svg>
        </div>
      }
      footer={
        <LabPanel title={`قراءة أثر تكوينك — فكرة «${exercise.idea}»`}>
          <div aria-live="polite" className="space-y-3">
            <p className="text-sm font-bold leading-relaxed text-foreground">{effect.summary}</p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              {effect.observations.map((obs) => (
                <li key={obs} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">
                لا توجد إجابة واحدة صحيحة؛ كل ترتيب يخلق إحساسا مختلفا.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => {
                  selfRated(`composition:arrange:${exercise.id}`, true);
                  setSavedNote('سُجّلت تجربتك في هذا التمرين. جرّب فكرة أخرى أو اختبر ترتيبا معاكسا.');
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                أعجبني هذا الأثر
              </Button>
            </div>
            {savedNote && <p className="text-xs font-bold text-success">{savedNote}</p>}
          </div>
        </LabPanel>
      }
    />
  );
};
