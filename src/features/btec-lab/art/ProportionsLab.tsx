import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { ProportionsBody, type BodyState } from './ProportionsBody';
import { ProportionsFace, type FaceState } from './ProportionsFace';
import { ProportionsHand } from './ProportionsHand';
import { ProportionsQuiz } from './ProportionsQuiz';
import {
  EXPRESSIONS,
  POSE_PRESETS,
  type AgeGroup,
  type BodyAgePreset,
  type BodyBuild,
  type ExpressionId,
  type FaceView,
} from './proportions';

type Mode = 'face' | 'body' | 'hand' | 'quiz';

interface StoredProportions {
  mode: Mode;
  face: FaceState;
  body: BodyState;
}

const INITIAL_FACE_STATE: FaceState = {
  age: 'adult',
  view: 'front',
  step: 6,
  expression: 'neutral',
  sliders: {
    faceWidth: 1,
    jawWidth: 1,
    eyeSize: 1,
    eyeSpacing: 1,
    noseLength: 1,
    mouthWidth: 1,
    browHeight: 0,
    browTilt: 0,
    eyeOpen: 1,
    mouthCurve: 0,
    mouthOpen: 0,
  },
  showGuides: true,
};

const INITIAL_BODY_STATE: BodyState = {
  canon: 'adult',
  heads: 7.5,
  build: 'average',
  angles: { ...POSE_PRESETS[0].angles },
  showClothes: true,
  showRuler: true,
};

const INITIAL_DATA: StoredProportions = {
  mode: 'face',
  face: INITIAL_FACE_STATE,
  body: INITIAL_BODY_STATE,
};

const VALID_MODES = new Set<Mode>(['face', 'body', 'hand', 'quiz']);
const VALID_AGES = new Set<AgeGroup>(['child', 'teen', 'adult']);
const VALID_VIEWS = new Set<FaceView>(['front', 'threeQuarter', 'side']);
const VALID_EXPS = new Set<ExpressionId>(EXPRESSIONS.map((e) => e.id));
const VALID_CANONS = new Set<BodyAgePreset>(['toddler', 'child7', 'teen', 'adult', 'ideal']);
const VALID_BUILDS = new Set<BodyBuild>(['slim', 'average', 'broad']);

const numOr = (v: unknown, fallback: number, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;

function parseStored(raw: unknown): StoredProportions | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode = typeof r.mode === 'string' && VALID_MODES.has(r.mode as Mode) ? (r.mode as Mode) : 'face';

  let face = INITIAL_FACE_STATE;
  if (r.face && typeof r.face === 'object') {
    const f = r.face as Record<string, unknown>;
    const sl = f.sliders && typeof f.sliders === 'object' ? (f.sliders as Record<string, unknown>) : {};
    face = {
      age: typeof f.age === 'string' && VALID_AGES.has(f.age as AgeGroup) ? (f.age as AgeGroup) : 'adult',
      view: typeof f.view === 'string' && VALID_VIEWS.has(f.view as FaceView) ? (f.view as FaceView) : 'front',
      step: Math.round(numOr(f.step, 6, 1, 6)),
      expression: typeof f.expression === 'string' && VALID_EXPS.has(f.expression as ExpressionId) ? (f.expression as ExpressionId) : 'neutral',
      showGuides: typeof f.showGuides === 'boolean' ? f.showGuides : true,
      sliders: {
        faceWidth: numOr(sl.faceWidth, 1, 0.8, 1.2),
        jawWidth: numOr(sl.jawWidth, 1, 0.75, 1.2),
        eyeSize: numOr(sl.eyeSize, 1, 0.75, 1.3),
        eyeSpacing: numOr(sl.eyeSpacing, 1, 0.85, 1.2),
        noseLength: numOr(sl.noseLength, 1, 0.8, 1.2),
        mouthWidth: numOr(sl.mouthWidth, 1, 0.75, 1.25),
        browHeight: numOr(sl.browHeight, 0, -1, 1),
        browTilt: numOr(sl.browTilt, 0, -1, 1),
        eyeOpen: numOr(sl.eyeOpen, 1, 0.35, 1.35),
        mouthCurve: numOr(sl.mouthCurve, 0, -1, 1),
        mouthOpen: numOr(sl.mouthOpen, 0, 0, 1),
      },
    };
  }

  let body = INITIAL_BODY_STATE;
  if (r.body && typeof r.body === 'object') {
    const b = r.body as Record<string, unknown>;
    const a = b.angles && typeof b.angles === 'object' ? (b.angles as Record<string, unknown>) : {};
    const defA = INITIAL_BODY_STATE.angles;
    body = {
      canon: typeof b.canon === 'string' && VALID_CANONS.has(b.canon as BodyAgePreset) ? (b.canon as BodyAgePreset) : 'adult',
      heads: numOr(b.heads, 7.5, 4, 8.5),
      build: typeof b.build === 'string' && VALID_BUILDS.has(b.build as BodyBuild) ? (b.build as BodyBuild) : 'average',
      showClothes: typeof b.showClothes === 'boolean' ? b.showClothes : true,
      showRuler: typeof b.showRuler === 'boolean' ? b.showRuler : true,
      angles: {
        torsoTilt: numOr(a.torsoTilt, defA.torsoTilt, -28, 28),
        headTilt: numOr(a.headTilt, defA.headTilt, -25, 25),
        shoulderL: numOr(a.shoulderL, defA.shoulderL, -160, 160),
        elbowL: numOr(a.elbowL, defA.elbowL, -140, 140),
        shoulderR: numOr(a.shoulderR, defA.shoulderR, -160, 160),
        elbowR: numOr(a.elbowR, defA.elbowR, -140, 140),
        hipL: numOr(a.hipL, defA.hipL, -95, 95),
        kneeL: numOr(a.kneeL, defA.kneeL, -125, 125),
        hipR: numOr(a.hipR, defA.hipR, -95, 95),
        kneeR: numOr(a.kneeR, defA.kneeR, -125, 125),
      },
    };
  }

  return { mode, face, body };
}

const ProportionsLab: React.FC = () => {
  const [data, setData] = useStored<StoredProportions>('proportions', INITIAL_DATA, parseStored);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="أوضاع مختبر نسب الوجه والجسم"
          value={data.mode}
          onChange={(mode) => setData((p) => ({ ...p, mode }))}
          options={[
            { id: 'face', label: 'الوجه والتعابير' },
            { id: 'body', label: 'الجسم والوضعية' },
            { id: 'hand', label: 'بناء اليد' },
            { id: 'quiz', label: 'اختبار النسب' },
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
                  setData(INITIAL_DATA);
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

      {data.mode === 'face' && (
        <ProportionsFace
          state={data.face}
          onChange={(updater) => setData((p) => ({ ...p, face: updater(p.face) }))}
        />
      )}

      {data.mode === 'body' && (
        <ProportionsBody
          state={data.body}
          onChange={(updater) => setData((p) => ({ ...p, body: updater(p.body) }))}
        />
      )}

      {data.mode === 'hand' && <ProportionsHand />}

      {data.mode === 'quiz' && <ProportionsQuiz />}
    </div>
  );
};

export default ProportionsLab;
