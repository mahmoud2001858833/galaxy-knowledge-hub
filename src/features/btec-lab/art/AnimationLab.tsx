import React, { useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { type AnimationProject, DEFAULT_TIMELINE, parseAnimationProject } from './easing';
import { AnimationPrinciples } from './AnimationPrinciples';
import { AnimationCurvesAndBall } from './AnimationCurvesAndBall';
import { AnimationWalkAndTimeline } from './AnimationWalkAndTimeline';

type AnimTab = 'principles' | 'curves' | 'walk';

const AnimationLab: React.FC = () => {
  const [tab, setTab] = useState<AnimTab>('principles');
  // Respect prefers-reduced-motion: never auto-play when reduced motion is preferred
  const [playing, setPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [project, setProject] = useStored<AnimationProject>(
    'animation',
    () => DEFAULT_TIMELINE,
    parseAnimationProject,
  );
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-5">
      {/* Top navigation & global play/pause */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3.5 shadow-sm">
        <LabChoice
          label="أقسام مختبر التحريك"
          value={tab}
          onChange={(v) => setTab(v as AnimTab)}
          options={[
            { id: 'principles', label: 'المبادئ الاثنا عشر' },
            { id: 'curves', label: 'المنحنيات والكرة المرتدة' },
            { id: 'walk', label: 'دورة المشي والخط الزمني' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} className="gap-1.5">
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'إيقاف كل الحركات' : 'تشغيل الحركات'}
          </Button>

          {!confirmReset ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setConfirmReset(true)}
              className="gap-1 text-destructive hover:text-destructive"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-foreground">إعادة ضبط الخط الزمني؟</span>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => {
                  setProject(DEFAULT_TIMELINE);
                  setConfirmReset(false);
                }}
              >
                نعم
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          )}
        </div>
      </div>

      {tab === 'principles' && (
        <AnimationPrinciples playing={playing} onTogglePlay={() => setPlaying((p) => !p)} />
      )}
      {tab === 'curves' && (
        <AnimationCurvesAndBall playing={playing} onTogglePlay={() => setPlaying((p) => !p)} />
      )}
      {tab === 'walk' && (
        <AnimationWalkAndTimeline
          playing={playing}
          onTogglePlay={() => setPlaying((p) => !p)}
          project={project}
          onChangeProject={setProject}
        />
      )}
    </div>
  );
};

export default AnimationLab;
