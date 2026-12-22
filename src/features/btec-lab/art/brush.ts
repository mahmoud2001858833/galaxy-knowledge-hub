/**
 * Shared stroke smoothing, simplification, pressure-aware outline, Canvas2D rendering,
 * and undoable StrokeDoc. Shared by SketchLab, StoryboardLab, and SketchbookLab.
 * Pure TypeScript: no React, no `@/` imports.
 */

export type StrokePoint = [number, number, number]; // [x, y, pressure 0..1]
export type BrushTool = 'pen' | 'brush' | 'eraser';

export interface Stroke {
  points: [number, number, number][];
  color: string;
  size: number;
  tool: 'pen' | 'brush' | 'eraser';
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Chaikin corner-cutting smoothing preserving endpoints and interpolating pressure.
 */
export function smooth(
  points: [number, number, number][],
  iterations = 2,
): [number, number, number][] {
  if (points.length <= 2) return points.map((p) => [p[0], p[1], p[2]]);
  let cur: [number, number, number][] = points.map((p) => [p[0], p[1], clamp(p[2], 0.05, 1)]);
  const rounds = Math.max(0, Math.min(4, Math.round(iterations)));

  for (let iter = 0; iter < rounds; iter++) {
    const next: [number, number, number][] = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i];
      const b = cur[i + 1];
      next.push([
        0.75 * a[0] + 0.25 * b[0],
        0.75 * a[1] + 0.25 * b[1],
        0.75 * a[2] + 0.25 * b[2],
      ]);
      next.push([
        0.25 * a[0] + 0.75 * b[0],
        0.25 * a[1] + 0.75 * b[1],
        0.25 * a[2] + 0.75 * b[2],
      ]);
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

function perpDist(p: StrokePoint, a: StrokePoint, b: StrokePoint): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 <= 1e-12) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2, 0, 1);
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/**
 * Ramer-Douglas-Peucker polyline simplification preserving pressure values.
 */
export function simplify(
  points: [number, number, number][],
  tolerance = 1.2,
): [number, number, number][] {
  if (points.length <= 2) return points.map((p) => [p[0], p[1], p[2]]);
  const tol = Math.max(0, tolerance);
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxD = -1;
    let split = -1;
    const a = points[start];
    const b = points[end];
    for (let i = start + 1; i < end; i++) {
      const d = perpDist(points[i], a, b);
      if (d > maxD) {
        maxD = d;
        split = i;
      }
    }
    if (maxD > tol && split !== -1) {
      keep[split] = 1;
      stack.push([start, split], [split, end]);
    }
  }

  const out: [number, number, number][] = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) out.push([points[i][0], points[i][1], points[i][2]]);
  }
  return out;
}

/**
 * Computes a closed variable-width outline polygon (`[x, y][]`) along `points`.
 * `size` is nominal diameter; `pressure` (default 1) scales pressure sensitivity (0 = uniform, 1 = full).
 */
export function strokeOutline(
  points: [number, number, number][],
  size: number,
  pressure = 1,
): [number, number][] {
  const n = points.length;
  const baseRadius = Math.max(0.5, size * 0.5);
  if (n === 0) return [];

  if (n === 1) {
    const [cx, cy, p] = points[0];
    const r = baseRadius * (1 - clamp(pressure, 0, 1) * 0.55 + clamp(pressure, 0, 1) * 0.85 * clamp(p, 0.1, 1));
    const circle: [number, number][] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      circle.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return circle;
  }

  const pWeight = clamp(pressure, 0, 1);
  const left: [number, number][] = [];
  const right: [number, number][] = [];

  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;

    const ptPressure = clamp(points[i][2], 0.1, 1);
    const t = i / (n - 1);
    // Gentle taper at stroke ends
    const taper = n >= 4 ? Math.min(1, Math.min(t, 1 - t) * 8 + 0.35) : 1;
    const widthScale = (1 - pWeight * 0.65 + pWeight * 0.95 * ptPressure) * taper;
    const r = Math.max(0.4, baseRadius * widthScale);

    left.push([points[i][0] + nx * r, points[i][1] + ny * r]);
    right.push([points[i][0] - nx * r, points[i][1] - ny * r]);
  }

  // Round caps at start and end
  const outline: [number, number][] = [...left];
  const last = points[n - 1];
  const lEnd = left[n - 1];
  const rEnd = right[n - 1];
  const endR = Math.hypot(lEnd[0] - last[0], lEnd[1] - last[1]);
  const endA = Math.atan2(lEnd[1] - last[1], lEnd[0] - last[0]);
  for (let k = 1; k <= 4; k++) {
    const a = endA - (Math.PI * k) / 5;
    outline.push([last[0] + Math.cos(a) * endR, last[1] + Math.sin(a) * endR]);
  }
  for (let i = n - 1; i >= 0; i--) {
    outline.push(right[i]);
  }
  const first = points[0];
  const rStart = right[0];
  const startR = Math.hypot(rStart[0] - first[0], rStart[1] - first[1]);
  const startA = Math.atan2(rStart[1] - first[1], rStart[0] - first[0]);
  for (let k = 1; k <= 4; k++) {
    const a = startA - (Math.PI * k) / 5;
    outline.push([first[0] + Math.cos(a) * startR, first[1] + Math.sin(a) * startR]);
  }
  return outline;
}

/**
 * Draws a single Stroke onto a Canvas 2D context.
 */
export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke): void {
  if (!stroke.points || stroke.points.length === 0) return;

  ctx.save();
  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#000000';
    ctx.lineWidth = Math.max(2, stroke.size * 1.4);
    if (stroke.points.length === 1) {
      ctx.beginPath();
      ctx.arc(stroke.points[0][0], stroke.points[0][1], stroke.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(stroke.points[0][0], stroke.points[0][1]);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i][0], stroke.points[i][1]);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const pts = stroke.points.length > 2 ? smooth(stroke.points, 1) : stroke.points;
  const pSensitivity = stroke.tool === 'brush' ? 1 : 0.35;
  const outline = strokeOutline(pts, stroke.size, pSensitivity);
  if (outline.length === 0) {
    ctx.restore();
    return;
  }

  ctx.fillStyle = stroke.color;
  ctx.globalAlpha = stroke.tool === 'brush' ? 0.88 : 1;
  ctx.beginPath();
  ctx.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i < outline.length; i++) {
    ctx.lineTo(outline[i][0], outline[i][1]);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Undo/redo stroke document container.
 */
export class StrokeDoc {
  private history: Stroke[][] = [[]];
  private cursor = 0;

  constructor(initial: Stroke[] = []) {
    this.history = [initial.map((s) => ({ ...s, points: s.points.map((p) => [p[0], p[1], p[2]]) }))];
    this.cursor = 0;
  }

  get strokes(): readonly Stroke[] {
    return this.history[this.cursor];
  }

  get canUndo(): boolean {
    return this.cursor > 0;
  }

  get canRedo(): boolean {
    return this.cursor < this.history.length - 1;
  }

  push(stroke: Stroke): this {
    const next = [...this.history[this.cursor], stroke];
    this.history = [...this.history.slice(0, this.cursor + 1), next].slice(-60);
    this.cursor = this.history.length - 1;
    return this;
  }

  undo(): boolean {
    if (!this.canUndo) return false;
    this.cursor -= 1;
    return true;
  }

  redo(): boolean {
    if (!this.canRedo) return false;
    this.cursor += 1;
    return true;
  }

  clear(): this {
    if (this.history[this.cursor].length === 0) return this;
    this.history = [...this.history.slice(0, this.cursor + 1), []].slice(-60);
    this.cursor = this.history.length - 1;
    return this;
  }

  clone(): StrokeDoc {
    return new StrokeDoc([...this.strokes]);
  }

  toJSON(): Stroke[] {
    return this.strokes.map((s) => ({
      ...s,
      points: s.points.map((p) => [
        Number(p[0].toFixed(1)),
        Number(p[1].toFixed(1)),
        Number(p[2].toFixed(2)),
      ]),
    }));
  }

  static fromJSON(raw: unknown): StrokeDoc {
    if (!Array.isArray(raw)) return new StrokeDoc();
    const valid: Stroke[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      const tool = o.tool === 'brush' || o.tool === 'eraser' ? o.tool : 'pen';
      const color = typeof o.color === 'string' ? o.color : '#1f2937';
      const size = typeof o.size === 'number' && Number.isFinite(o.size) ? clamp(o.size, 1, 64) : 4;
      if (!Array.isArray(o.points)) continue;
      const pts: [number, number, number][] = [];
      for (const p of o.points) {
        if (
          Array.isArray(p) &&
          p.length >= 2 &&
          typeof p[0] === 'number' &&
          typeof p[1] === 'number' &&
          Number.isFinite(p[0]) &&
          Number.isFinite(p[1])
        ) {
          const pr = typeof p[2] === 'number' && Number.isFinite(p[2]) ? clamp(p[2], 0.05, 1) : 0.5;
          pts.push([p[0], p[1], pr]);
        }
      }
      if (pts.length > 0) valid.push({ points: pts, color, size, tool });
    }
    return new StrokeDoc(valid);
  }
}
