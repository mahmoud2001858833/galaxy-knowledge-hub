import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { useStored } from '../shared/useStored';
import {
  INITIAL_SCENE_STATE,
  PRINCIPLES,
  PRINCIPLE_MAP,
  checkGoal,
  describeSceneState,
  type PrincipleId,
  type PrinciplesSceneState,
} from './principles';
import { PrinciplesSceneControls, PrinciplesSceneStage } from './principles-scenes';
import { PrinciplesQuiz } from './principles-quiz';
import { PrinciplesAnalyze, type AnalysisPin } from './principles-analyze';

type TabMode = 'explore' | 'quiz' | 'analyze';

interface StoredPrinciples {
  active: PrincipleId;
  scenes: PrinciplesSceneState;
  completedGoals: PrincipleId[];
  workTitle: string;
  pins: AnalysisPin[];
}

const DEFAULT_STORED: StoredPrinciples = {
  active: 'elements',
  scenes: INITIAL_SCENE_STATE,
  completedGoals: [],
  workTitle: '',
  pins: [],
};

function parseStored(raw: unknown): StoredPrinciples | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const validIds = new Set<string>(PRINCIPLES.map((p) => p.id));
  const active = typeof r.active === 'string' && validIds.has(r.active) ? (r.active as PrincipleId) : 'elements';
  const scenes: PrinciplesSceneState = { ...INITIAL_SCENE_STATE };
  if (r.scenes && typeof r.scenes === 'object') {
    const sc = r.scenes as Record<string, unknown>;
    for (const p of PRINCIPLES) {
      if (sc[p.id] && typeof sc[p.id] === 'object') {
        (scenes as unknown as Record<string, unknown>)[p.id] = {
          ...(INITIAL_SCENE_STATE[p.id] as Record<string, unknown>),
          ...(sc[p.id] as Record<string, unknown>),
        };
      }
    }
  }
  const completedGoals = Array.isArray(r.completedGoals)
    ? r.completedGoals.filter((x): x is PrincipleId => typeof x === 'string' && validIds.has(x))
    : [];
  const workTitle = typeof r.workTitle === 'string' ? r.workTitle.slice(0, 120) : '';
  const pins = Array.isArray(r.pins)
    ? r.pins
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 40)
        .map((p, idx) => ({
          id: typeof p.id === 'string' ? p.id : `pin-${idx}`,
          x: typeof p.x === 'number' && Number.isFinite(p.x) ? Math.max(0.03, Math.min(0.97, p.x)) : 0.5,
          y: typeof p.y === 'number' && Number.isFinite(p.y) ? Math.max(0.03, Math.min(0.97, p.y)) : 0.5,
          principleId: typeof p.principleId === 'string' && validIds.has(p.principleId) ? (p.principleId as PrincipleId) : 'balance',
          note: typeof p.note === 'string' ? p.note.slice(0, 400) : '',
        }))
    : [];
  return { active, scenes, completedGoals, workTitle, pins };
}

const PrinciplesLab: React.FC = () => {
  const [tab, setTab] = useState<TabMode>('explore');
  const [stored, setStored] = useStored<StoredPrinciples>('principles', DEFAULT_STORED, parseStored);
  const [confirmReset, setConfirmReset] = useState(false);
  const { attempt } = useToolPractice();
  const reportedGoals = useRef<Set<string>>(new Set());

  const activeInfo = PRINCIPLE_MAP[stored.active];
  const currentState = stored.scenes[stored.active] as Record<string, unknown>;
  const goalCheck = checkGoal(stored.active, currentState);
  const liveSentence = describeSceneState(stored.active, stored.scenes);

  useEffect(() => {
    if (goalCheck.ok) {
      if (!reportedGoals.current.has(stored.active)) {
        reportedGoals.current.add(stored.active);
        attempt(`principles-goal-${stored.active}`, true);
      }
      if (!stored.completedGoals.includes(stored.active)) {
        setStored((prev) =>
          prev.completedGoals.includes(stored.active)
            ? prev
            : { ...prev, completedGoals: [...prev.completedGoals, stored.active] },
        );
      }
    }
  }, [goalCheck.ok, stored.active, stored.completedGoals, attempt, setStored]);

  const updateScene = <K extends PrincipleId>(id: K, patch: Partial<PrinciplesSceneState[K]>) => {
    setStored((prev) => ({
      ...prev,
      scenes: {
        ...prev.scenes,
        [id]: { ...prev.scenes[id], ...patch },
      },
    }));
  };

  const resetAll = () => {
    setStored(DEFAULT_STORED);
    setConfirmReset(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="وضع مختبر المبادئ"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'explore', label: `استكشف المبادئ (${stored.completedGoals.length}/${PRINCIPLES.length})` },
            { id: 'quiz', label: 'اختبر نفسك (18 سؤالا)' },
            { id: 'analyze', label: 'حلّل عملا' },
          ]}
        />

        <div className="flex items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1 text-xs">
              <span className="font-bold text-foreground">مسح كل التقدم والملاحظات؟</span>
              <Button type="button" size="sm" variant="destructive" className="h-7 px-2.5 text-xs" onClick={resetAll}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          )}
        </div>
      </div>

      {tab === 'explore' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="قائمة مبادئ التصميم">
            {PRINCIPLES.map((p) => {
              const selected = stored.active === p.id;
              const done = stored.completedGoals.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStored((prev) => ({ ...prev, active: p.id }))}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selected
                      ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {done && <CheckCircle2 className={`h-3.5 w-3.5 ${selected ? 'text-primary-foreground' : 'text-success'}`} aria-hidden />}
                  {p.name}
                </button>
              );
            })}
          </div>

          <LabLayout
            controls={
              <>
                <PrinciplesSceneControls active={stored.active} state={stored.scenes} onChange={updateScene} />

                <LabPanel title="جرّب التحدي">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold leading-relaxed text-foreground">{activeInfo.goal}</p>
                    <div
                      aria-live="polite"
                      className={`flex items-start gap-2 rounded-2xl border p-3 text-xs leading-relaxed ${
                        goalCheck.ok
                          ? 'border-success/50 bg-success/10 text-foreground'
                          : 'border-border bg-background text-muted-foreground'
                      }`}
                    >
                      {goalCheck.ok ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                      ) : (
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                      )}
                      <span>{goalCheck.message}</span>
                    </div>
                  </div>
                </LabPanel>
              </>
            }
            stage={
              <div className="p-3 sm:p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                  <h2 className="text-base font-black text-foreground">{activeInfo.name}</h2>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 font-mono text-xs font-bold text-accent-foreground" dir="ltr">
                    {activeInfo.en}
                  </span>
                </div>
                <PrinciplesSceneStage active={stored.active} state={stored.scenes} />
              </div>
            }
            footer={
              <div className="space-y-3">
                <div className="rounded-3xl border border-border bg-card p-4 shadow-sm" aria-live="polite">
                  <div className="text-xs font-black text-primary">ما الذي تراه الآن؟</div>
                  <p className="mt-1 text-sm font-bold leading-relaxed text-foreground">{liveSentence}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-border bg-card p-3.5">
                    <div className="text-xs font-black text-foreground">المعنى</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{activeInfo.meaning}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-3.5">
                    <div className="text-xs font-black text-foreground">كيف يستخدمه الفنان؟</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{activeInfo.howUsed}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-accent/40 p-3.5">
                    <div className="text-xs font-black text-accent-foreground">سؤال تطرحه عند النقد</div>
                    <p className="mt-1 text-xs leading-relaxed text-foreground">{activeInfo.question}</p>
                  </div>
                </div>
              </div>
            }
          />
        </div>
      )}

      {tab === 'quiz' && <PrinciplesQuiz />}

      {tab === 'analyze' && (
        <PrinciplesAnalyze
          pins={stored.pins}
          workTitle={stored.workTitle}
          onChangePins={(pins) => setStored((prev) => ({ ...prev, pins }))}
          onChangeTitle={(workTitle) => setStored((prev) => ({ ...prev, workTitle }))}
        />
      )}
    </div>
  );
};

export default PrinciplesLab;
