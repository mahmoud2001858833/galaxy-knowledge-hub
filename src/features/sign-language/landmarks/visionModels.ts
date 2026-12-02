/**
 * One place that loads MediaPipe for the sign-language features.
 *
 * The WASM runtime must match the installed `@mediapipe/tasks-vision` version exactly;
 * a mismatched runtime (e.g. `@latest`) fails at model creation. Update MEDIAPIPE_VERSION
 * together with package.json.
 */
import type { FilesetResolver, HandLandmarker, HolisticLandmarker } from '@mediapipe/tasks-vision';

type WasmFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

export const MEDIAPIPE_VERSION = '0.10.22-rc.20250304';

const WASM_BASES = [
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
  `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
];

export const MODEL_URLS = {
  hand: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  holistic: 'https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task',
} as const;

export type LoadStep = 'wasm' | 'model' | 'cpu-fallback';

export class VisionLoadError extends Error {
  constructor(public stage: 'wasm' | 'model', cause: unknown) {
    super(stage === 'wasm'
      ? 'تعذّر تحميل ملفات MediaPipe. جرّب تعطيل مانع الإعلانات أو افتح من متصفح آخر.'
      : 'تعذّر تحميل نموذج التعرّف. تحقّق من الإنترنت.');
    this.name = 'VisionLoadError';
    (this as { cause?: unknown }).cause = cause;
  }
}

let filesetPromise: Promise<WasmFileset> | null = null;

/** Loads the WASM fileset once per page; a failure is not cached so a retry can succeed. */
export function loadVisionFileset(): Promise<WasmFileset> {
  if (!filesetPromise) {
    filesetPromise = (async () => {
      const { FilesetResolver } = await import('@mediapipe/tasks-vision');
      let lastErr: unknown = null;
      for (const base of WASM_BASES) {
        try { return await FilesetResolver.forVisionTasks(base); } catch (e) { lastErr = e; }
      }
      throw new VisionLoadError('wasm', lastErr);
    })();
    filesetPromise.catch(() => { filesetPromise = null; });
  }
  return filesetPromise;
}

/** Tries the GPU delegate first and falls back to CPU (some phones and Safari lack WebGL2). */
async function withDelegateFallback<T>(
  create: (delegate: 'GPU' | 'CPU') => Promise<T>,
  onStep?: (step: LoadStep) => void,
): Promise<T> {
  try {
    return await create('GPU');
  } catch (gpuErr) {
    console.warn('[sign] GPU delegate failed, using CPU', gpuErr);
    onStep?.('cpu-fallback');
    try { return await create('CPU'); } catch (e) { throw new VisionLoadError('model', e); }
  }
}

export interface HandOptions {
  numHands?: number;
  /** Detection, presence and tracking confidence (0–1). */
  minConfidence?: number;
  onStep?: (step: LoadStep) => void;
}

/** Creates a VIDEO-mode hand landmarker. The caller owns it and must `close()` it. */
export async function createHandLandmarker(opts: HandOptions = {}): Promise<HandLandmarker> {
  const { numHands = 2, minConfidence = 0.5, onStep } = opts;
  onStep?.('wasm');
  const vision = await loadVisionFileset();
  onStep?.('model');
  const { HandLandmarker } = await import('@mediapipe/tasks-vision');
  return withDelegateFallback((delegate) => HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_URLS.hand, delegate },
    runningMode: 'VIDEO',
    numHands,
    minHandDetectionConfidence: minConfidence,
    minHandPresenceConfidence: minConfidence,
    minTrackingConfidence: minConfidence,
  }), onStep);
}

export interface HolisticOptions {
  minConfidence?: number;
  onStep?: (step: LoadStep) => void;
}

/** Creates a VIDEO-mode holistic landmarker (hands, pose, face). The caller owns it. */
export async function createHolisticLandmarker(opts: HolisticOptions = {}): Promise<HolisticLandmarker> {
  const { minConfidence = 0.5, onStep } = opts;
  onStep?.('wasm');
  const vision = await loadVisionFileset();
  onStep?.('model');
  const { HolisticLandmarker } = await import('@mediapipe/tasks-vision');
  return withDelegateFallback((delegate) => HolisticLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_URLS.holistic, delegate },
    runningMode: 'VIDEO',
    minFaceDetectionConfidence: minConfidence,
    minPoseDetectionConfidence: minConfidence,
    minHandLandmarksConfidence: minConfidence,
  }), onStep);
}
