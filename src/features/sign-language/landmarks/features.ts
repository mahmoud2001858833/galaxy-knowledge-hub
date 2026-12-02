/**
 * Landmark features for sign recognition. Must stay numerically identical to
 * ml/sign/sign_ml/features.py (checked by scripts/sign/parity.test.ts).
 *
 * Frame layout (featureSpec.json), 3 values (x, y, z) per point:
 *   [left hand 21][right hand 21][pose subset][face subset]
 * Missing points are NaN. x is multiplied by the frame aspect ratio (width / height)
 * so distances are the same horizontally and vertically.
 * Pose depth is set to 0 when spec.poseDepth is false (MediaPipe pose z is coarse and
 * several times larger than hand z).
 */
import spec from './featureSpec.json' with { type: 'json' };

export interface Pt { x: number; y: number; z?: number }
export interface RawFrame {
  leftHand?: Pt[] | null;
  rightHand?: Pt[] | null;
  pose?: Pt[] | null;
  face?: Pt[] | null;
}
export type Hand = 'left' | 'right';

export const FEATURE_SPEC_VERSION: number = spec.version;
const HAND = spec.handPoints;
const POSE_AT = HAND * 2;
const FACE_AT = POSE_AT + spec.pose.length;
export const NUM_POINTS = FACE_AT + spec.face.length;
export const FRAME_DIM = NUM_POINTS * 3;

function put(out: Float32Array, point: number, p: Pt | undefined, aspect: number) {
  if (!p) return;
  out[point * 3] = p.x * aspect;
  out[point * 3 + 1] = p.y;
  out[point * 3 + 2] = (p.z ?? 0) * aspect;
}

/** Packs one detection into a FRAME_DIM vector (NaN where a part was not detected). */
export function packFrame(raw: RawFrame, aspect: number): Float32Array {
  const out = new Float32Array(FRAME_DIM).fill(NaN);
  const hands: [Pt[] | null | undefined, number][] = [[raw.leftHand, 0], [raw.rightHand, HAND]];
  for (const [pts, at] of hands) {
    if (pts?.length === HAND) for (let i = 0; i < HAND; i++) put(out, at + i, pts[i], aspect);
  }
  if (raw.pose?.length) spec.pose.forEach((idx, i) => put(out, POSE_AT + i, raw.pose![idx], aspect));
  if (!spec.poseDepth) for (let i = 0; i < spec.pose.length; i++) {
    const k = (POSE_AT + i) * 3 + 2;
    if (!Number.isNaN(out[k])) out[k] = 0;
  }
  if (raw.face?.length) spec.face.forEach((idx, i) => put(out, FACE_AT + i, raw.face![idx], aspect));
  return out;
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export interface Anchor { cx: number; cy: number; scale: number }

/**
 * Body anchor for a whole window: median shoulder midpoint and median shoulder width.
 * Falls back to the mean of all visible points and spec.defaultScale when no frame shows both shoulders.
 */
export function sequenceAnchor(frames: Float32Array[]): Anchor {
  const [ls, rs] = spec.shoulders.map((idx) => POSE_AT + spec.pose.indexOf(idx));
  const cxs: number[] = [], cys: number[] = [], ws: number[] = [];
  for (const f of frames) {
    const ax = f[ls * 3], ay = f[ls * 3 + 1], bx = f[rs * 3], by = f[rs * 3 + 1];
    if ([ax, ay, bx, by].some(Number.isNaN)) continue;
    const w = Math.hypot(ax - bx, ay - by);
    if (w < spec.minScale) continue;
    cxs.push((ax + bx) / 2); cys.push((ay + by) / 2); ws.push(w);
  }
  if (ws.length) return { cx: median(cxs), cy: median(cys), scale: median(ws) };
  let sx = 0, sy = 0, n = 0;
  for (const f of frames) {
    for (let p = 0; p < NUM_POINTS; p++) {
      const x = f[p * 3], y = f[p * 3 + 1];
      if (!Number.isNaN(x) && !Number.isNaN(y)) { sx += x; sy += y; n++; }
    }
  }
  return n ? { cx: sx / n, cy: sy / n, scale: spec.defaultScale } : { cx: 0, cy: 0, scale: spec.defaultScale };
}

/** Centers on the shoulders and divides by shoulder width. NaN stays NaN. */
export function normalizeSequence(frames: Float32Array[], anchor: Anchor = sequenceAnchor(frames)): Float32Array[] {
  const { cx, cy, scale } = anchor;
  return frames.map((f) => {
    const out = new Float32Array(FRAME_DIM);
    for (let p = 0; p < NUM_POINTS; p++) {
      out[p * 3] = (f[p * 3] - cx) / scale;
      out[p * 3 + 1] = (f[p * 3 + 1] - cy) / scale;
      out[p * 3 + 2] = f[p * 3 + 2] / scale;
    }
    return out;
  });
}

/**
 * One hand on its own (for fingerspelling): wrist at the origin, scaled by wrist→middle-finger-base.
 * Returns null when the hand is missing or degenerate.
 */
export function normalizeHandShape(frame: Float32Array, hand: Hand): Float32Array | null {
  const at = hand === 'left' ? 0 : HAND;
  const [a, b] = spec.handScale;
  const wx = frame[(at + a) * 3], wy = frame[(at + a) * 3 + 1], wz = frame[(at + a) * 3 + 2];
  const mx = frame[(at + b) * 3], my = frame[(at + b) * 3 + 1];
  if ([wx, wy, wz, mx, my].some(Number.isNaN)) return null;
  const s = Math.hypot(mx - wx, my - wy);
  if (s < spec.minScale) return null;
  const out = new Float32Array(HAND * 3);
  for (let i = 0; i < HAND; i++) {
    out[i * 3] = (frame[(at + i) * 3] - wx) / s;
    out[i * 3 + 1] = (frame[(at + i) * 3 + 1] - wy) / s;
    out[i * 3 + 2] = (frame[(at + i) * 3 + 2] - wz) / s;
  }
  return out;
}

/** Point permutation that swaps the body's left and right sides. */
export const MIRROR_PERM: Int32Array = (() => {
  const perm = new Int32Array(NUM_POINTS).map((_, i) => i);
  for (let i = 0; i < HAND; i++) { perm[i] = HAND + i; perm[HAND + i] = i; }
  const swap = (base: number, list: number[], pairs: number[][]) => {
    for (const [a, b] of pairs) {
      const ia = list.indexOf(a), ib = list.indexOf(b);
      if (ia < 0 || ib < 0) continue;
      perm[base + ia] = base + ib; perm[base + ib] = base + ia;
    }
  };
  swap(POSE_AT, spec.pose, spec.posePairs);
  swap(FACE_AT, spec.face, spec.facePairs);
  return perm;
})();

/** Mirrors a normalized frame (left-handed signer ↔ right-handed): negate x and swap sides. */
export function mirrorFrame(frame: Float32Array): Float32Array {
  const out = new Float32Array(FRAME_DIM);
  for (let p = 0; p < NUM_POINTS; p++) {
    const q = MIRROR_PERM[p];
    out[p * 3] = -frame[q * 3];
    out[p * 3 + 1] = frame[q * 3 + 1];
    out[p * 3 + 2] = frame[q * 3 + 2];
  }
  return out;
}

/** Model input: NaN replaced by `value` (0 by default). */
export function fillMissing(frame: Float32Array, value = 0): Float32Array {
  return frame.map((v) => (Number.isNaN(v) ? value : v));
}

/** Which hands are present in a packed frame. */
export function handsPresent(frame: Float32Array): { left: boolean; right: boolean } {
  return { left: !Number.isNaN(frame[0]), right: !Number.isNaN(frame[HAND * 3]) };
}
