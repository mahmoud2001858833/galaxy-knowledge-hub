import React from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { NETWORK_MISSIONS, type NetworkMission } from './network-missions';

interface NetworkMissionsBarProps {
  subMode: 'mission' | 'troubleshoot';
  activeMission: NetworkMission;
  completedIds: string[];
  showHint: boolean;
  feedback: { ok: boolean; message: string } | null;
  onSubModeChange: (m: 'mission' | 'troubleshoot') => void;
  onSelectMission: (m: NetworkMission) => void;
  onShowHint: () => void;
  onCheck: () => void;
  onResetMission: () => void;
}

export const NetworkMissionsBar: React.FC<NetworkMissionsBarProps> = ({
  subMode,
  activeMission,
  completedIds,
  showHint,
  feedback,
  onSubModeChange,
  onSelectMission,
  onShowHint,
  onCheck,
  onResetMission,
}) => {
  const list = NETWORK_MISSIONS.filter((m) => m.mode === subMode);
  const doneInMode = list.filter((m) => completedIds.includes(m.id)).length;

  return (
    <LabPanel title={`المهمات والتشخيص (${doneInMode}/${list.length} مكتملة)`}>
      <div className="space-y-3">
        <LabChoice
          label="نوع التحدي"
          value={subMode}
          onChange={onSubModeChange}
          options={[
            { id: 'mission', label: 'مهمات البناء والإعداد (10)' },
            { id: 'troubleshoot', label: 'اكتشاف الأعطال وإصلاحها (4)' },
          ]}
        />

        <div className="flex flex-wrap gap-1.5">
          {list.map((m, idx) => {
            const isSelected = m.id === activeMission.id;
            const isDone = completedIds.includes(m.id);
            return (
              <Button
                key={m.id}
                type="button"
                size="sm"
                variant={isSelected ? 'default' : 'outline'}
                onClick={() => onSelectMission(m)}
                className="gap-1.5 text-xs"
              >
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                <span>{idx + 1}. {m.title}</span>
              </Button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {activeMission.mode === 'troubleshoot' && <Wrench className="h-4 w-4 text-warning" />}
              <h4 className="text-sm font-black text-foreground">{activeMission.title}</h4>
            </div>
            <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground">
              {activeMission.difficulty}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-foreground">{activeMission.brief}</p>

          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={onCheck}>
              تحقق من الحل
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onShowHint} className="gap-1.5">
              <HelpCircle className="h-4 w-4" />
              تلميح
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onResetMission} className="gap-1.5">
              <RotateCcw className="h-4 w-4" />
              أعد شبكة المهمة
            </Button>
          </div>

          <div aria-live="polite" className="space-y-2">
            {showHint && (
              <div className="rounded-xl border border-gold/40 bg-accent/40 p-2.5 text-xs font-bold text-foreground">
                تلميح: {activeMission.hint}
              </div>
            )}
            {feedback && (
              <div
                className={
                  feedback.ok
                    ? 'rounded-xl border border-success/40 bg-success/10 p-2.5 text-xs font-black text-success'
                    : 'rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-black text-destructive'
                }
              >
                {feedback.message}
              </div>
            )}
          </div>
        </div>
      </div>
    </LabPanel>
  );
};
