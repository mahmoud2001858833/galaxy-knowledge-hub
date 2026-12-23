// Stairs, holes and unnamed obstacles, found on the phone itself and without a network. Off until the user
// turns it on in the settings: it is new, it downloads about 27 MB, and it has not been tried on real stairs
// by enough people yet.

import type { DepthReply } from './depth.worker';
import type { GroundPose, GroundReading } from './spatial/ground';
import { talkTo } from './workerClient';

const KEY = 'damij.blindEye.groundWatch.v1';
const MODEL = '/models/depth-anything-v2-small-q4f16.onnx';

// kept per device and not in the account: another phone has not downloaded the model, or cannot run it
export const isGroundWatchOn = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const setGroundWatchOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ } };

type Gpu = { requestAdapter(): Promise<{ features: Set<string> } | null> };

export async function groundWatchSupported(): Promise<boolean> {
  try {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return false;
    const adapter = await (navigator as unknown as { gpu?: Gpu }).gpu?.requestAdapter();
    return !!adapter?.features.has('shader-f16');
  } catch { return false; }
}

export type GroundDetector = { read: (video: HTMLVideoElement, pose: GroundPose) => Promise<GroundReading>; close: () => void };

export async function openGroundDetector(): Promise<GroundDetector> {
  const { ask, close } = talkTo<DepthReply>(new Worker(new URL('./depth.worker.ts', import.meta.url), { type: 'module' }));
  try {
    await ask({ type: 'load', model: new URL(MODEL, window.location.origin).href }, 180_000);
  } catch (e) {
    close();
    throw e;
  }
  return {
    close,
    async read(video, pose) {
      const bitmap = await createImageBitmap(video);
      const { reading } = await ask({ type: 'read', bitmap, pose: { pitchDown: pose.pitchDown, hfov: pose.hfov, vfov: pose.vfov } }, 8000, [bitmap]);
      if (!reading) throw new Error('no reading');
      return reading;
    },
  };
}
