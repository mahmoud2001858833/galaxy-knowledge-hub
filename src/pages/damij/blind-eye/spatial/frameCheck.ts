// Can the camera see anything at all? A dark room or a covered lens looks exactly like "no obstacles"
// to a detector, so this is checked separately and said out loud.

export type FrameState = 'ok' | 'dark' | 'covered';

/** Judge a small RGBA picture: too dark, or the same flat colour everywhere. */
export function judgeFrame(rgba: ArrayLike<number>): FrameState {
  const n = Math.floor(rgba.length / 4);
  if (!n) return 'ok';
  let sum = 0;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const g = rgba[i * 4] * 0.299 + rgba[i * 4 + 1] * 0.587 + rgba[i * 4 + 2] * 0.114;
    sum += g;
    sq += g * g;
  }
  const mean = sum / n;
  const spread = Math.sqrt(Math.max(0, sq / n - mean * mean));
  if (mean < 22) return 'dark';
  if (spread < 5) return 'covered';
  return 'ok';
}

/** Turns single judgements into a state change worth saying: bad for 3 checks in a row. */
export class FrameWatch {
  private run = 0;
  private last: FrameState = 'ok';
  private saidAt = -Infinity;

  /** Returns the problem to announce now, or null. Repeats at most every 20 s while it lasts. */
  push(state: FrameState, now: number): Exclude<FrameState, 'ok'> | null {
    this.run = state === this.last ? this.run + 1 : 1;
    this.last = state;
    if (state === 'ok' || this.run < 3 || now - this.saidAt < 20_000) return null;
    this.saidAt = now;
    return state;
  }
}

let canvas: HTMLCanvasElement | null = null;

export function checkVideoFrame(video: HTMLVideoElement): FrameState {
  if (video.readyState < 2 || !video.videoWidth) return 'ok';
  canvas ??= document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 24;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 'ok';
  ctx.drawImage(video, 0, 0, 32, 24);
  return judgeFrame(ctx.getImageData(0, 0, 32, 24).data);
}
