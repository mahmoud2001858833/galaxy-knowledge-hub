/**
 * Finds where one sign starts and ends in a live stream of packed frames (features.ts layout),
 * so «معلّم الذكاء الاصطناعي» can record hands-free:
 *
 *   rest (hands down or out of view) ─► armed ─► hands come up ─► signing ─► hands back down ─► take
 *
 * "Rest" means no hand is visible, or every visible wrist is below the rest line
 * (shoulder line + restDrop × shoulder width; 85% of the frame height when the shoulders are not seen).
 * Short dropouts of hand tracking mid-sign are tolerated by endMs.
 * Pure logic, no DOM: tested by scripts/sign/segmenter.test.ts.
 */
import spec from '../landmarks/featureSpec.json' with { type: 'json' };

export interface SegmenterOptions {
  /** Rest line below the shoulders, in shoulder widths. */
  restDrop: number;
  /** Rest needed before a sign can start. */
  armMs: number;
  /** Activity needed to count as a start (filters twitches). */
  startMs: number;
  /** Rest needed to end the sign. */
  endMs: number;
  /** Frames kept before the detected start and after the detected end. */
  prerollMs: number;
  postrollMs: number;
  /** Shorter activity is discarded; longer is cut and reported as too long. */
  minMs: number;
  maxMs: number;
}

export const DEFAULT_SEGMENTER: SegmenterOptions = {
  restDrop: 1.1, armMs: 300, startMs: 100, endMs: 450, prerollMs: 200, postrollMs: 150, minMs: 350, maxMs: 6000,
};

export type SegmenterState = 'waiting-rest' | 'armed' | 'signing';

export type SegmentEvent =
  | { type: 'armed' }
  | { type: 'start' }
  | { type: 'discard'; reason: 'too-short' }
  | { type: 'take'; frames: Float32Array[]; timestamps: number[]; tooLong: boolean; hands: { left: boolean; right: boolean } };

const HAND = spec.handPoints;
const POSE_AT = HAND * 2;
const SHOULDERS = spec.shoulders.map((i) => POSE_AT + spec.pose.indexOf(i));
const WRISTS = [0, HAND];

/** The rest line for this frame, as a fraction of the image height (see file comment). */
export function restLine(frame: Float32Array, restDrop = DEFAULT_SEGMENTER.restDrop): number {
  const [ls, rs] = SHOULDERS;
  const ax = frame[ls * 3], ay = frame[ls * 3 + 1], bx = frame[rs * 3], by = frame[rs * 3 + 1];
  const shouldersSeen = ![ax, ay, bx, by].some(Number.isNaN);
  return shouldersSeen ? (ay + by) / 2 + restDrop * Math.hypot(ax - bx, ay - by) : 0.85;
}

/** True when the frame shows the signer at rest (see file comment). */
export function isRest(frame: Float32Array, restDrop = DEFAULT_SEGMENTER.restDrop): boolean {
  const line = restLine(frame, restDrop);
  for (const w of WRISTS) {
    const y = frame[w * 3 + 1];
    if (!Number.isNaN(y) && y < line) return false;
  }
  return true;
}

interface Item { frame: Float32Array; ts: number; rest: boolean }

export class SignSegmenter {
  readonly opts: SegmenterOptions;
  private state: SegmenterState = 'waiting-rest';
  private ring: Item[] = [];
  private take: Item[] = [];
  private restSince: number | null = null;
  private activeSince: number | null = null;

  constructor(opts: Partial<SegmenterOptions> = {}) {
    this.opts = { ...DEFAULT_SEGMENTER, ...opts };
  }

  get current(): SegmenterState { return this.state; }

  /** Forget everything and wait for rest again (after a pause, a word change or an undo). */
  reset() {
    this.state = 'waiting-rest';
    this.ring = []; this.take = [];
    this.restSince = null; this.activeSince = null;
  }

  push(frame: Float32Array, ts: number): SegmentEvent | null {
    const o = this.opts;
    const rest = isRest(frame, o.restDrop);
    const item = { frame, ts, rest };
    if (rest) { this.restSince ??= ts; this.activeSince = null; } else { this.activeSince ??= ts; this.restSince = null; }

    if (this.state === 'waiting-rest') {
      if (rest && ts - (this.restSince ?? ts) >= o.armMs) { this.state = 'armed'; this.keep(item); return { type: 'armed' }; }
      return null;
    }

    if (this.state === 'armed') {
      this.keep(item);
      if (!rest && ts - (this.activeSince ?? ts) >= o.startMs) {
        const from = (this.activeSince ?? ts) - o.prerollMs;
        this.take = this.ring.filter((x) => x.ts >= from);
        this.state = 'signing';
        return { type: 'start' };
      }
      return null;
    }

    // signing
    this.take.push(item);
    const first = this.take[0].ts;
    if (ts - first >= o.maxMs) return this.finish(ts, true);
    if (rest && ts - (this.restSince ?? ts) >= o.endMs) return this.finish(this.restSince ?? ts, false);
    return null;
  }

  private keep(item: Item) {
    this.ring.push(item);
    const from = item.ts - this.opts.prerollMs - this.opts.startMs - 100;
    while (this.ring.length && this.ring[0].ts < from) this.ring.shift();
  }

  private finish(restStart: number, tooLong: boolean): SegmentEvent {
    const o = this.opts;
    const lastActive = [...this.take].reverse().find((x) => !x.rest)?.ts ?? restStart;
    const firstActive = this.take.find((x) => !x.rest)?.ts ?? this.take[0].ts;
    const items = this.take.filter((x) => x.ts <= Math.max(lastActive, 0) + o.postrollMs);
    this.state = 'armed';
    this.ring = []; this.take = [];
    if (!tooLong && lastActive - firstActive < o.minMs) return { type: 'discard', reason: 'too-short' };
    let left = false, right = false;
    for (const x of items) {
      if (!Number.isNaN(x.frame[0])) left = true;
      if (!Number.isNaN(x.frame[HAND * 3])) right = true;
    }
    const t0 = items[0].ts;
    return {
      type: 'take', tooLong, hands: { left, right },
      frames: items.map((x) => x.frame), timestamps: items.map((x) => x.ts - t0),
    };
  }
}

/**
 * How different two takes are (hands only): both normalized windows are resampled to `n` steps and
 * compared point by point; missing points are skipped. Units: shoulder widths. NaN if nothing overlaps.
 */
export function takeDistance(a: Float32Array[], b: Float32Array[], n = 24): number {
  const pick = (f: Float32Array[], k: number) => f[Math.min(f.length - 1, Math.round((k * (f.length - 1)) / (n - 1)))];
  let sum = 0, cnt = 0;
  for (let k = 0; k < n; k++) {
    const fa = pick(a, k), fb = pick(b, k);
    for (let p = 0; p < HAND * 2; p++) {
      const dx = fa[p * 3] - fb[p * 3], dy = fa[p * 3 + 1] - fb[p * 3 + 1];
      if (!Number.isNaN(dx) && !Number.isNaN(dy)) { sum += Math.hypot(dx, dy); cnt++; }
    }
  }
  return cnt ? sum / cnt : NaN;
}
