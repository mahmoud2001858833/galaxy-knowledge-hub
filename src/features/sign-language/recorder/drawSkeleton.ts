/**
 * Draws packed landmark frames (features.ts layout) on a canvas: live overlay and take playback.
 * Colors come from the design tokens so the drawing follows light/dark mode.
 */
import { NUM_POINTS } from '../landmarks/features';
import spec from '../landmarks/featureSpec.json';

const HAND_BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const POSE_AT = 42;
const FACE_AT = POSE_AT + spec.pose.length;
const poseIdx = (mp: number) => POSE_AT + spec.pose.indexOf(mp);
const ARM_BONES: [number, number][] = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16]].map(
  ([a, b]) => [poseIdx(a), poseIdx(b)] as [number, number],
);

function token(name: string, alpha = 1): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `hsl(${v} / ${alpha})` : `rgba(100,116,139,${alpha})`;
}

export interface DrawOptions {
  /** Packed x is multiplied by this; divide it back out to get image coordinates. */
  aspect: number;
  /** Flip horizontally (selfie view). */
  mirror?: boolean;
  clear?: boolean;
}

export function drawFrame(ctx: CanvasRenderingContext2D, frame: Float32Array, opts: DrawOptions) {
  const { width: W, height: H } = ctx.canvas;
  if (opts.clear !== false) ctx.clearRect(0, 0, W, H);
  const pt = (p: number): [number, number] | null => {
    const x = frame[p * 3], y = frame[p * 3 + 1];
    if (Number.isNaN(x) || Number.isNaN(y)) return null;
    const ix = x / opts.aspect;
    return [(opts.mirror ? 1 - ix : ix) * W, y * H];
  };
  const line = (a: number, b: number) => {
    const pa = pt(a), pb = pt(b);
    if (!pa || !pb) return;
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
  };
  const dots = (from: number, to: number, r: number) => {
    for (let p = from; p < to; p++) {
      const q = pt(p);
      if (q) { ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.fill(); }
    }
  };
  ctx.lineCap = 'round';
  // Arms and shoulders
  ctx.strokeStyle = token('--muted-foreground', 0.8); ctx.lineWidth = 4;
  ARM_BONES.forEach(([a, b]) => line(a, b));
  // Face points
  ctx.fillStyle = token('--muted-foreground', 0.9);
  dots(FACE_AT, NUM_POINTS, 2.5);
  // Hands: left = brand-from, right = primary
  ([[0, '--brand-from'], [21, '--primary']] as const).forEach(([at, color]) => {
    ctx.strokeStyle = token(color); ctx.fillStyle = token(color); ctx.lineWidth = 3;
    HAND_BONES.forEach(([a, b]) => line(at + a, at + b));
    dots(at, at + 21, 3.5);
  });
}

/** Dashed line at `y` (fraction of the height): hands below it count as resting. */
export function drawRestLine(ctx: CanvasRenderingContext2D, y: number, active: boolean) {
  const { width: W, height: H } = ctx.canvas;
  if (!(y > 0 && y < 1)) return;
  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = token(active ? '--primary' : '--muted-foreground', 0.75);
  ctx.beginPath(); ctx.moveTo(0, y * H); ctx.lineTo(W, y * H); ctx.stroke();
  ctx.restore();
}
