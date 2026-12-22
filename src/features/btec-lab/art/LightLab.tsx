import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { LightGame } from './LightGame';
import { LightPractice } from './LightPractice';
import { LightStudio, type StudioState } from './LightStudio';
import type { ShapeKind } from './light-render';

type Mode = 'studio' | 'portrait' | 'practice' | 'game';

interface StoredLight {
  mode: Mode;
  studio: StudioState;
}

const INITIAL_STUDIO_STATE: StudioState = {
  shape: 'sphere',
  light: {
    azimuth: -44,
    elevation: 40,
    intensity: 1.05,
    softness: 0.3,
    reflected: 0.5,
    warmth: 0.2,
  },
  valueSteps: 0,
  monochrome: false,
  showZones: true,
};

const INITIAL_LIGHT: StoredLight = {
  mode: 'studio',
  studio: INITIAL_STUDIO_STATE,
};

const VALID_MODES = new Set<Mode>(['studio', 'portrait', 'practice', 'game']);
const VALID_SHAPES = new Set<Exclude<ShapeKind, 'head'>>(['sphere', 'cube', 'cylinder', 'cone', 'vase']);

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function parseStored(raw: unknown): StoredLight | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode = typeof r.mode === 'string' && VALID_MODES.has(r.mode as Mode) ? (r.mode as Mode) : 'studio';

  let studio = INITIAL_STUDIO_STATE;
  if (r.studio && typeof r.studio === 'object') {
    const s = r.studio as Record<string, unknown>;
    const l = s.light && typeof s.light === 'object' ? (s.light as Record<string, unknown>) : {};
    studio = {
      shape: typeof s.shape === 'string' && VALID_SHAPES.has(s.shape as Exclude<ShapeKind, 'head'>)
        ? (s.shape as Exclude<ShapeKind, 'head'>)
        : 'sphere',
      light: {
        azimuth: isNum(l.azimuth) ? Math.max(-180, Math.min(180, l.azimuth)) : INITIAL_STUDIO_STATE.light.azimuth,
        elevation: isNum(l.elevation) ? Math.max(5, Math.min(85, l.elevation)) : INITIAL_STUDIO_STATE.light.elevation,
        intensity: isNum(l.intensity) ? Math.max(0.4, Math.min(1.5, l.intensity)) : INITIAL_STUDIO_STATE.light.intensity,
        softness: isNum(l.softness) ? Math.max(0, Math.min(1, l.softness)) : INITIAL_STUDIO_STATE.light.softness,
        reflected: isNum(l.reflected) ? Math.max(0, Math.min(1, l.reflected)) : INITIAL_STUDIO_STATE.light.reflected,
        warmth: isNum(l.warmth) ? Math.max(-1, Math.min(1, l.warmth)) : INITIAL_STUDIO_STATE.light.warmth,
      },
      valueSteps: isNum(s.valueSteps) && [0, 3, 5, 9].includes(s.valueSteps) ? s.valueSteps : 0,
      monochrome: typeof s.monochrome === 'boolean' ? s.monochrome : false,
      showZones: typeof s.showZones === 'boolean' ? s.showZones : true,
    };
  }

  return { mode, studio };
}

const LightLab: React.FC = () => {
  const [data, setData] = useStored<StoredLight>('light', INITIAL_LIGHT, parseStored);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="أوضاع مختبر الضوء والظل"
          value={data.mode}
          onChange={(mode) => setData((p) => ({ ...p, mode }))}
          options={[
            { id: 'studio', label: 'الاستوديو' },
            { id: 'portrait', label: 'إضاءة البورتريه' },
            { id: 'practice', label: 'تدرّب على التظليل' },
            { id: 'game', label: 'أين مصدر الضوء؟' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1" role="alert">
              <span className="text-xs font-bold text-foreground">إعادة ضبط كل الإعدادات؟</span>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => {
                  setData(INITIAL_LIGHT);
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
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmReset(true)}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          )}
        </div>
      </div>

      {(data.mode === 'studio' || data.mode === 'portrait') && (
        <LightStudio
          portraitMode={data.mode === 'portrait'}
          state={data.studio}
          onChange={(updater) => setData((p) => ({ ...p, studio: updater(p.studio) }))}
        />
      )}

      {data.mode === 'practice' && <LightPractice light={data.studio.light} />}

      {data.mode === 'game' && <LightGame />}
    </div>
  );
};

export default LightLab;
