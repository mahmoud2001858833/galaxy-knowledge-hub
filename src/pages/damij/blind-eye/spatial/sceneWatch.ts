// When is a new look by the AI worth it? Compares tiny grey pictures, so a door that opens, a person who
// walks in or a small turn of the phone asks for one right away, and an unchanged view does not.

export const SCENE_W = 32;
export const SCENE_H = 24;

/** Share of the picture that must differ from the last one the AI saw. */
const CHANGED = 0.1;
/** The same, between two pictures a fifth of a second apart: below this the view has settled. */
const MOVING = 0.06;
/** How far one spot must move from its old value, in units of the picture's own contrast. */
const SPOT = 0.55;

/** Grey values with brightness and contrast taken out, so a lamp or the camera's exposure is no "change". */
export function greyOf(rgba: ArrayLike<number>): Float32Array {
  const n = Math.floor(rgba.length / 4);
  const g = new Float32Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) { g[i] = rgba[i * 4] * 0.299 + rgba[i * 4 + 1] * 0.587 + rgba[i * 4 + 2] * 0.114; sum += g[i]; }
  const mean = sum / (n || 1);
  let sq = 0;
  for (let i = 0; i < n; i++) sq += (g[i] - mean) ** 2;
  // a nearly flat picture: do not blow its noise up into a change
  const spread = Math.max(8, Math.sqrt(sq / (n || 1)));
  for (let i = 0; i < n; i++) g[i] = (g[i] - mean) / spread;
  return g;
}

/** Share of the picture that differs (0..1), ignoring a shift of one spot (a hand is never quite still). */
export function sceneDiff(a: Float32Array, b: Float32Array): number {
  let best = 1;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      let off = 0;
      let n = 0;
      for (let y = 1; y < SCENE_H - 1; y++) {
        for (let x = 1; x < SCENE_W - 1; x++) {
          n += 1;
          if (Math.abs(a[y * SCENE_W + x] - b[(y + dy) * SCENE_W + x + dx]) > SPOT) off += 1;
        }
      }
      best = Math.min(best, off / n);
    }
  }
  return best;
}

export class SceneWatch {
  private now: Float32Array | null = null;
  private asked: Float32Array | null = null;
  private askedMoving = false;
  /** The view differs from the last picture the AI was given, or that one was taken in the middle of a movement. */
  changed = false;
  /** Nothing is moving in the view right now. */
  steady = true;

  push(grey: Float32Array) {
    this.steady = !this.now || sceneDiff(this.now, grey) < MOVING;
    this.now = grey;
    this.changed = !this.asked || (this.askedMoving && this.steady) || sceneDiff(this.asked, grey) > CHANGED;
  }

  /** The current view was just sent to the AI. */
  sent() { this.asked = this.now; this.askedMoving = !this.steady; this.changed = false; }
}

export type LookState = {
  /** ms since the last picture was sent */
  since: number;
  changed: boolean;
  steady: boolean;
  moved: number;
  turned: number;
  /** pictures sent in the last 10 s */
  recent: number;
  searching: boolean;
  /** the last look contradicted what was known about a door: check again */
  doubt: boolean;
};

/** At most this many in 10 s: the server allows 90 a minute, and a day has a limit too. */
export const LOOKS_PER_10S = 8;

/** Ask the AI for a new look now? At once when the view changed and settled, regularly while it keeps moving. */
export function shouldLook(s: LookState): boolean {
  if (s.since < 500 || s.recent >= LOOKS_PER_10S) return false;
  if (s.doubt && s.since > 1000) return true;
  if (s.changed && (s.steady || s.since > 1000)) return true;
  if (s.since > 1200 && (s.moved > 0.5 || s.turned > 15)) return true;
  return s.since > (s.searching ? 3000 : 7000);
}

let canvas: HTMLCanvasElement | null = null;

export function greyFromVideo(video: HTMLVideoElement): Float32Array | null {
  if (video.readyState < 2 || !video.videoWidth) return null;
  canvas ??= document.createElement('canvas');
  if (canvas.width !== SCENE_W) { canvas.width = SCENE_W; canvas.height = SCENE_H; }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, SCENE_W, SCENE_H);
  return greyOf(ctx.getImageData(0, 0, SCENE_W, SCENE_H).data);
}
