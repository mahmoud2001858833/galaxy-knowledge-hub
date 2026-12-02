/**
 * Camera → packed landmark frames, using MediaPipe's holistic model (hands, pose, face).
 */
import type { HolisticLandmarker, HolisticLandmarkerResult } from '@mediapipe/tasks-vision';
import { packFrame, type RawFrame } from './features';
import { createHolisticLandmarker, type HolisticOptions } from './visionModels';

/**
 * Converts a holistic result to the API-independent RawFrame (first person only).
 * Hand sides are the signer's own hands (checked on a front-facing photo: `leftHand` is the hand on the
 * viewer's right). Training extraction must use the same convention.
 */
export function resultToRawFrame(r: HolisticLandmarkerResult): RawFrame {
  return {
    leftHand: r.leftHandLandmarks?.[0] ?? null,
    rightHand: r.rightHandLandmarks?.[0] ?? null,
    pose: r.poseLandmarks?.[0] ?? null,
    face: r.faceLandmarks?.[0] ?? null,
  };
}

export interface TrackedFrame {
  /** packFrame() output, FRAME_DIM floats, NaN where missing. */
  frame: Float32Array;
  raw: RawFrame;
  timestamp: number;
}

export class HolisticTracker {
  private landmarker: HolisticLandmarker | null = null;
  private lastTs = -1;

  get ready() { return this.landmarker !== null; }

  async init(opts?: HolisticOptions): Promise<void> {
    if (!this.landmarker) this.landmarker = await createHolisticLandmarker(opts);
  }

  /** Runs the model on the current video frame. Returns null until the video has data. */
  process(source: HTMLVideoElement | HTMLCanvasElement, nowMs = performance.now()): TrackedFrame | null {
    if (!this.landmarker) return null;
    const w = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const h = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
    if (!w || !h) return null;
    // detectForVideo needs strictly increasing timestamps.
    const ts = Math.max(this.lastTs + 1, Math.round(nowMs));
    this.lastTs = ts;
    const raw = resultToRawFrame(this.landmarker.detectForVideo(source, ts));
    return { frame: packFrame(raw, w / h), raw, timestamp: ts };
  }

  close() {
    try { this.landmarker?.close(); } catch { /* already closed */ }
    this.landmarker = null;
    this.lastTs = -1;
  }
}

/** Fixed-size ring of the most recent frames (oldest first when read). */
export class FrameWindow {
  private buf: TrackedFrame[] = [];
  constructor(readonly capacity = 64) {}

  push(f: TrackedFrame) {
    this.buf.push(f);
    if (this.buf.length > this.capacity) this.buf.shift();
  }

  get size() { return this.buf.length; }
  frames(): Float32Array[] { return this.buf.map((f) => f.frame); }
  clear() { this.buf = []; }
}
