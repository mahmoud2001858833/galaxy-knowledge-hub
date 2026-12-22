import React, { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import {
  band,
  BAND_LABELS,
  clampLevel,
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  residualScore,
  Risk,
  RiskBand,
  RiskLevel,
  score,
} from './risk-model';

interface RiskMatrixProps {
  risks: Risk[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, likelihood: RiskLevel, impact: RiskLevel, mode: 'inherent' | 'residual') => void;
}

const BAND_CELL_CLASS: Record<RiskBand, string> = {
  low: 'bg-success/15 border-success/35',
  medium: 'bg-gold/20 border-gold/45',
  high: 'bg-warning/25 border-warning/50',
  critical: 'bg-destructive/20 border-destructive/50',
};

const BAND_BADGE_CLASS: Record<RiskBand, string> = {
  low: 'bg-success text-primary-foreground',
  medium: 'bg-gold text-gold-foreground',
  high: 'bg-warning text-primary-foreground',
  critical: 'bg-destructive text-destructive-foreground',
};

const RiskMatrix: React.FC<RiskMatrixProps> = ({ risks, selectedId, onSelect, onMove }) => {
  const [mode, setMode] = useState<'inherent' | 'residual'>('inherent');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [liveMsg, setLiveMsg] = useState('');

  const selectedRisk = risks.find((r) => r.id === selectedId) ?? risks[0] ?? null;

  const moveSelected = (dL: number, dI: number) => {
    if (!selectedRisk) return;
    const curL = mode === 'inherent' ? selectedRisk.likelihood : selectedRisk.residualLikelihood;
    const curI = mode === 'inherent' ? selectedRisk.impact : selectedRisk.residualImpact;
    const nextL = clampLevel(curL + dL);
    const nextI = clampLevel(curI + dI);
    if (nextL === curL && nextI === curI) return;
    onMove(selectedRisk.id, nextL, nextI, mode);
    const s = nextL * nextI;
    setLiveMsg(`تم نقل «${selectedRisk.title}» إلى الاحتمال ${nextL} والأثر ${nextI} (الدرجة ${s} — ${BAND_LABELS[band(s)].ar})`);
  };

  const handleChipKeyDown = (e: React.KeyboardEvent, risk: Risk) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onSelect(risk.id);
      const curL = mode === 'inherent' ? risk.likelihood : risk.residualLikelihood;
      const curI = mode === 'inherent' ? risk.impact : risk.residualImpact;
      onMove(risk.id, clampLevel(curL + 1), curI, mode);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onSelect(risk.id);
      const curL = mode === 'inherent' ? risk.likelihood : risk.residualLikelihood;
      const curI = mode === 'inherent' ? risk.impact : risk.residualImpact;
      onMove(risk.id, clampLevel(curL - 1), curI, mode);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      onSelect(risk.id);
      const curL = mode === 'inherent' ? risk.likelihood : risk.residualLikelihood;
      const curI = mode === 'inherent' ? risk.impact : risk.residualImpact;
      // Matrix columns are rendered LTR (impact 1 -> 5 left-to-right), so ArrowRight increases impact
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      onMove(risk.id, curL, clampLevel(curI + delta), mode);
    }
  };

  return (
    <LabPanel title="مصفوفة المخاطر 5×5 التفاعلية (Risk Matrix)">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LabChoice
            label="اختر نوع التقييم المعروض على المصفوفة"
            value={mode}
            onChange={setMode}
            options={[
              { id: 'inherent', label: 'قبل الضوابط (الأصلي)' },
              { id: 'residual', label: 'بعد الضوابط (المتبقي)' },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            {(['low', 'medium', 'high', 'critical'] as const).map((b) => (
              <span key={b} className="inline-flex items-center gap-1 text-muted-foreground">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${BAND_BADGE_CLASS[b]}`} aria-hidden />
                {BAND_LABELS[b].ar}
              </span>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          اسحب أي شريحة مرقّمة إلى خلية أخرى لتغيير الاحتمال والأثر، أو اضغط عليها وحرّكها بأسهم لوحة المفاتيح أو أزرار التحريك أدناه.
        </p>

        <div className="relative overflow-x-auto">
          <div className="min-w-[340px]" dir="ltr">
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>الاحتمال ↑ (1–5)</span>
              <span>الأثر → (1–5)</span>
            </div>
            <div className="grid grid-cols-[2.2rem_repeat(5,minmax(0,1fr))] gap-1.5">
              {[5, 4, 3, 2, 1].map((l) => (
                <React.Fragment key={l}>
                  <div className="flex items-center justify-center rounded-xl bg-muted text-xs font-black text-muted-foreground">
                    {l}
                  </div>
                  {[1, 2, 3, 4, 5].map((im) => {
                    const cellScore = l * im;
                    const cellBand = band(cellScore);
                    const cellRisks = risks
                      .map((r, idx) => ({ r, num: idx + 1 }))
                      .filter(({ r }) =>
                        mode === 'inherent'
                          ? r.likelihood === l && r.impact === im
                          : r.residualLikelihood === l && r.residualImpact === im,
                      );
                    return (
                      <div
                        key={`${l}-${im}`}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const id = e.dataTransfer.getData('text/plain') || draggingId;
                          if (id) {
                            onMove(id, l as RiskLevel, im as RiskLevel, mode);
                            const moved = risks.find((x) => x.id === id);
                            if (moved) {
                              setLiveMsg(`تم نقل «${moved.title}» إلى (${l}×${im}=${cellScore})`);
                            }
                          }
                          setDraggingId(null);
                        }}
                        className={`relative min-h-[60px] rounded-xl border p-1.5 transition ${BAND_CELL_CLASS[cellBand]}`}
                        aria-label={`خلية الاحتمال ${l} والأثر ${im}، الدرجة ${cellScore}`}
                      >
                        <span className="pointer-events-none absolute bottom-1 right-1.5 font-mono text-[10px] font-bold text-foreground/75">
                          {cellScore}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {cellRisks.map(({ r, num }) => {
                            const isSel = selectedRisk?.id === r.id;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('text/plain', r.id);
                                  setDraggingId(r.id);
                                  onSelect(r.id);
                                }}
                                onDragEnd={() => setDraggingId(null)}
                                onClick={() => onSelect(r.id)}
                                onKeyDown={(e) => handleChipKeyDown(e, r)}
                                title={`${num}. ${r.title} (${cellScore})`}
                                aria-label={`الخطر رقم ${num}: ${r.title}، الدرجة ${cellScore}. استخدم الأسهم لتحريكه`}
                                className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-black shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                  isSel
                                    ? 'bg-primary text-primary-foreground ring-2 ring-foreground scale-105'
                                    : 'bg-card text-foreground border border-border hover:border-primary'
                                }`}
                              >
                                {num}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
              <div />
              {[1, 2, 3, 4, 5].map((im) => (
                <div key={`col-${im}`} className="rounded-lg bg-muted py-1 text-center text-xs font-black text-muted-foreground">
                  {im}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Accessible keyboard & touch mover bar for the selected risk */}
        {selectedRisk && (
          <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-black text-foreground">
                الخطر المحدد ({risks.findIndex((r) => r.id === selectedRisk.id) + 1}): {selectedRisk.title}
              </div>
              <div className="font-mono text-muted-foreground" dir="ltr">
                قبل: {score(selectedRisk)} → بعد: {residualScore(selectedRisk)}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                الاحتمال ({mode === 'inherent' ? 'الأصلي' : 'المتبقي'}):{' '}
                <strong className="text-foreground">
                  {LIKELIHOOD_LABELS[mode === 'inherent' ? selectedRisk.likelihood : selectedRisk.residualLikelihood]}
                </strong>
              </span>
              <span>
                الأثر ({mode === 'inherent' ? 'الأصلي' : 'المتبقي'}):{' '}
                <strong className="text-foreground">
                  {IMPACT_LABELS[mode === 'inherent' ? selectedRisk.impact : selectedRisk.residualImpact]}
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={() => moveSelected(1, 0)} className="gap-1">
                <ArrowUp className="h-3.5 w-3.5" />
                رفع الاحتمال
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => moveSelected(-1, 0)} className="gap-1">
                <ArrowDown className="h-3.5 w-3.5" />
                خفض الاحتمال
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => moveSelected(0, 1)} className="gap-1">
                <ArrowRight className="h-3.5 w-3.5" />
                رفع الأثر
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => moveSelected(0, -1)} className="gap-1">
                <ArrowLeft className="h-3.5 w-3.5" />
                خفض الأثر
              </Button>
            </div>
          </div>
        )}

        <div className="sr-only" aria-live="polite">{liveMsg}</div>
      </div>
    </LabPanel>
  );
};

export default RiskMatrix;
