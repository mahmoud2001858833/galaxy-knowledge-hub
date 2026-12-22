import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { makeData, type DataPoint, type TabularRow } from './ai-models';
import { DEFAULT_FRUIT_FEATURES, DEFAULT_FRUIT_ROWS } from './ai-data';
import { AiClassifyTab } from './AiClassifyTab';
import { AiClusteringSection, AiRegressionSection } from './AiRegClusterTab';
import { AiCustomDataSection, AiNeuralSection } from './AiNeuralCustomTab';
import { AiEthicsSection, AiQuizSection } from './AiEthicsQuizTab';

type AiTab = 'classify' | 'regression' | 'clustering' | 'neural' | 'custom' | 'ethics' | 'quiz';

interface StoredAiWork {
  points: DataPoint[];
  features: string[];
  rows: TabularRow[];
}

function defaultAiWork(): StoredAiWork {
  return {
    points: makeData('moons', 110, 0.18, 2026, 2),
    features: [...DEFAULT_FRUIT_FEATURES],
    rows: DEFAULT_FRUIT_ROWS.map((r) => ({ ...r, features: [...r.features] })),
  };
}

function parseAiWork(raw: unknown): StoredAiWork | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.points) || !Array.isArray(r.features) || !Array.isArray(r.rows)) return null;

  const points: DataPoint[] = [];
  for (const p of r.points.slice(0, 400)) {
    if (!p || typeof p !== 'object') return null;
    const pr = p as Record<string, unknown>;
    if (
      typeof pr.x !== 'number' || !Number.isFinite(pr.x) ||
      typeof pr.y !== 'number' || !Number.isFinite(pr.y) ||
      typeof pr.label !== 'number' || !Number.isInteger(pr.label)
    ) {
      return null;
    }
    points.push({ x: pr.x, y: pr.y, label: Math.max(0, Math.min(2, pr.label)) });
  }

  const features = r.features.slice(0, 2).map((f) => (typeof f === 'string' ? f.slice(0, 50) : 'ميزة'));
  if (features.length < 2) return null;

  const rows: TabularRow[] = [];
  for (const row of r.rows.slice(0, 80)) {
    if (!row || typeof row !== 'object') return null;
    const rr = row as Record<string, unknown>;
    if (typeof rr.id !== 'string' || typeof rr.label !== 'string' || !Array.isArray(rr.features)) return null;
    const nums = rr.features.slice(0, 2).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0));
    if (nums.length < 2) return null;
    rows.push({ id: rr.id.slice(0, 40), features: nums, label: rr.label.slice(0, 40) });
  }
  if (rows.length < 2) return null;

  return { points, features, rows };
}

const AiLab: React.FC = () => {
  const [tab, setTab] = useState<AiTab>('classify');
  const [work, setWork] = useStored<StoredAiWork>('ai', defaultAiWork, parseAiWork);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-4">
      <LabPanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LabChoice
            label="أقسام مختبر الذكاء الاصطناعي"
            value={tab}
            onChange={setTab}
            options={[
              { id: 'classify', label: 'تصنيف (Classification)' },
              { id: 'regression', label: 'انحدار (Regression)' },
              { id: 'clustering', label: 'تجميع (Clustering)' },
              { id: 'neural', label: 'شبكة عصبية (MLP)' },
              { id: 'custom', label: 'درّب على بياناتك' },
              { id: 'ethics', label: 'ركن الأخلاقيات' },
              { id: 'quiz', label: 'اختبار (10 أسئلة)' },
            ]}
          />

          <div>
            {confirmReset ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                <span className="font-bold text-destructive">إعادة البيانات الافتراضية؟</span>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setWork(defaultAiWork());
                    setConfirmReset(false);
                  }}
                >
                  نعم، ابدأ من جديد
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </Button>
              </div>
            ) : (
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> ابدأ من جديد
              </Button>
            )}
          </div>
        </div>
      </LabPanel>

      {tab === 'classify' && (
        <AiClassifyTab
          points={work.points}
          onChangePoints={(points) => setWork((prev) => ({ ...prev, points }))}
        />
      )}
      {tab === 'regression' && <AiRegressionSection />}
      {tab === 'clustering' && <AiClusteringSection />}
      {tab === 'neural' && <AiNeuralSection />}
      {tab === 'custom' && (
        <AiCustomDataSection
          features={work.features}
          rows={work.rows}
          onChangeFeatures={(features) => setWork((prev) => ({ ...prev, features }))}
          onChangeRows={(rows) => setWork((prev) => ({ ...prev, rows }))}
        />
      )}
      {tab === 'ethics' && <AiEthicsSection />}
      {tab === 'quiz' && <AiQuizSection />}
    </div>
  );
};

export default AiLab;
