/**
 * Pure 3D perspective projection, vanishing point, grid clipping, diagonal spacing,
 * ellipse-in-perspective, and puzzle data for PerspectiveLab.
 * No React, no DOM, no @/ imports.
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export interface Camera {
  eye: Vec3;
  target: Vec3;
  /** Field of view in degrees (> Math.PI) or radians (<= Math.PI). */
  fov: number;
  up?: Vec3;
}

export interface BoxDef {
  center?: Vec3;
  size?: Vec3;
  min?: Vec3;
  max?: Vec3;
  rotY?: number;
}

export type Edge3D = [Vec3, Vec3];

export interface RectFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type FrameInput = RectFrame | { width: number; height: number };

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  vpIndex: number;
}

const EPS = 1e-4;

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function len(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function normalize(v: Vec3): Vec3 {
  const l = len(v);
  if (l < 1e-9) return [0, 0, -1];
  return [v[0] / l, v[1] / l, v[2] / l];
}

function focalLength(fov: number): number {
  const rad = fov > Math.PI ? (fov * Math.PI) / 180 : fov;
  const clamped = Math.min(Math.PI - 0.1, Math.max(0.1, rad));
  return 1 / Math.tan(clamped / 2);
}

interface CameraBasis {
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  f: number;
}

function cameraBasis(cam: Camera): CameraBasis {
  const forward = normalize(sub(cam.target, cam.eye));
  const worldUp = normalize(cam.up ?? [0, 1, 0]);
  let right = cross(forward, worldUp);
  if (len(right) < 1e-6) {
    right = cross(forward, [0, 0, 1]);
    if (len(right) < 1e-6) right = [1, 0, 0];
  }
  right = normalize(right);
  const up = normalize(cross(right, forward));
  return { right, up, forward, f: focalLength(cam.fov) };
}

/**
 * Project a 3D point into normalized image-plane coordinates `[x, y]`
 * where `(0, 0)` is the optical center, `+x` is right, and `+y` is down.
 * Returns `null` when the point is on or behind the camera.
 */
export function project(p: Vec3, cam: Camera): Vec2 | null {
  const { right, up, forward, f } = cameraBasis(cam);
  const v = sub(p, cam.eye);
  const cz = dot(v, forward);
  if (cz <= EPS) return null;
  const cx = dot(v, right);
  const cy = dot(v, up);
  return [(cx / cz) * f, -(cy / cz) * f];
}

/**
 * Vanishing point of parallel 3D lines with direction `dir`.
 * Returns `null` when `dir` is parallel to the picture plane (perpendicular to camera forward).
 */
export function vanishingPoint(dir: Vec3, cam: Camera): Vec2 | null {
  const d = normalize(dir);
  const { right, up, forward, f } = cameraBasis(cam);
  const cz = dot(d, forward);
  if (Math.abs(cz) < EPS) return null;
  const cx = dot(d, right);
  const cy = dot(d, up);
  return [(cx / cz) * f, -(cy / cz) * f];
}

/**
 * Y coordinate of the horizon line in the same normalized image-plane space as `project`.
 * For a level camera, returns `0`. Looking down moves the horizon up (negative Y);
 * looking up moves the horizon down (positive Y).
 */
export function horizonY(cam: Camera): number {
  const { forward, up, f } = cameraBasis(cam);
  const horiz: Vec3 = [forward[0], 0, forward[2]];
  const hLen = len(horiz);
  if (hLen < EPS) {
    return forward[1] < 0 ? -1e6 : 1e6;
  }
  const hUnit: Vec3 = [horiz[0] / hLen, 0, horiz[2] / hLen];
  const cz = dot(hUnit, forward);
  const cy = dot(hUnit, up);
  return -(cy / cz) * f;
}

/**
 * Returns the 12 edges of an axis-aligned or Y-rotated 3D box.
 * Accepts `{ center, size, rotY? }` or `{ min, max, rotY? }`.
 */
export function boxEdges(box: BoxDef): Edge3D[] {
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let hx = 0.5;
  let hy = 0.5;
  let hz = 0.5;

  if (box.min && box.max) {
    cx = (box.min[0] + box.max[0]) / 2;
    cy = (box.min[1] + box.max[1]) / 2;
    cz = (box.min[2] + box.max[2]) / 2;
    hx = Math.abs(box.max[0] - box.min[0]) / 2;
    hy = Math.abs(box.max[1] - box.min[1]) / 2;
    hz = Math.abs(box.max[2] - box.min[2]) / 2;
  } else {
    const c = box.center ?? [0, 0.5, 0];
    const s = box.size ?? [1, 1, 1];
    cx = c[0];
    cy = c[1];
    cz = c[2];
    hx = s[0] / 2;
    hy = s[1] / 2;
    hz = s[2] / 2;
  }

  const rot = box.rotY ?? 0;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);

  const local: Vec3[] = [
    [-hx, -hy, -hz],
    [hx, -hy, -hz],
    [hx, -hy, hz],
    [-hx, -hy, hz],
    [-hx, hy, -hz],
    [hx, hy, -hz],
    [hx, hy, hz],
    [-hx, hy, hz],
  ];

  const v: Vec3[] = local.map(([x, y, z]) => [
    cx + x * cosR - z * sinR,
    cy + y,
    cz + x * sinR + z * cosR,
  ]);

  const pairs: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0], // bottom
    [4, 5], [5, 6], [6, 7], [7, 4], // top
    [0, 4], [1, 5], [2, 6], [3, 7], // verticals
  ];

  return pairs.map(([a, b]) => [v[a], v[b]]);
}

function normalizeFrame(frame: FrameInput): RectFrame {
  if ('w' in frame) return frame;
  return { x: 0, y: 0, w: frame.width, h: frame.height };
}

/** Liang-Barsky clip of a 2D line segment to a rectangle. */
export function clipSegmentToRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: RectFrame,
): [number, number, number, number] | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, x1 - r.x],
    [dx, r.x + r.w - x1],
    [-dy, y1 - r.y],
    [dy, r.y + r.h - y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return null;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return null;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return null;
        if (t < t1) t1 = t;
      }
    }
  }
  const cx1 = x1 + t0 * dx;
  const cy1 = y1 + t0 * dy;
  const cx2 = x1 + t1 * dx;
  const cy2 = y1 + t1 * dy;
  if (Math.hypot(cx2 - cx1, cy2 - cy1) < 0.5) return null;
  return [cx1, cy1, cx2, cy2];
}

/**
 * Generates perspective guide rays from each vanishing point clipped strictly to `frame`.
 * Works whether each VP is inside or far outside the drawing frame.
 */
export function gridLines(
  vps: Vec2[],
  frameInput: FrameInput,
  density: number | number[],
): Segment[] {
  const frame = normalizeFrame(frameInput);
  const out: Segment[] = [];
  const corners: Vec2[] = [
    [frame.x, frame.y],
    [frame.x + frame.w, frame.y],
    [frame.x + frame.w, frame.y + frame.h],
    [frame.x, frame.y + frame.h],
  ];
  const diag = Math.hypot(frame.w, frame.h);

  vps.forEach((vp, vpIndex) => {
    const rawCount = Array.isArray(density) ? (density[vpIndex] ?? 16) : density;
    const count = Math.max(2, Math.min(72, Math.round(rawCount)));
    const [vx, vy] = vp;
    const inside =
      vx >= frame.x && vx <= frame.x + frame.w &&
      vy >= frame.y && vy <= frame.y + frame.h;

    const maxDist = Math.max(...corners.map(([cx, cy]) => Math.hypot(cx - vx, cy - vy))) + diag * 0.25;

    if (inside) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const x2 = vx + Math.cos(angle) * maxDist;
        const y2 = vy + Math.sin(angle) * maxDist;
        const clipped = clipSegmentToRect(vx, vy, x2, y2, frame);
        if (clipped) {
          out.push({ x1: clipped[0], y1: clipped[1], x2: clipped[2], y2: clipped[3], vpIndex });
        }
      }
    } else {
      // Find angular cone covering all four corners of the frame
      const centerAngle = Math.atan2(frame.y + frame.h / 2 - vy, frame.x + frame.w / 2 - vx);
      let minRel = Infinity;
      let maxRel = -Infinity;
      for (const [cx, cy] of corners) {
        let a = Math.atan2(cy - vy, cx - vx) - centerAngle;
        while (a > Math.PI) a -= Math.PI * 2;
        while (a < -Math.PI) a += Math.PI * 2;
        if (a < minRel) minRel = a;
        if (a > maxRel) maxRel = a;
      }
      const span = maxRel - minRel;
      for (let i = 0; i <= count; i++) {
        const angle = centerAngle + minRel + (span * i) / count;
        const x2 = vx + Math.cos(angle) * maxDist;
        const y2 = vy + Math.sin(angle) * maxDist;
        const clipped = clipSegmentToRect(vx, vy, x2, y2, frame);
        if (clipped) {
          out.push({ x1: clipped[0], y1: clipped[1], x2: clipped[2], y2: clipped[3], vpIndex });
        }
      }
    }
  });

  return out;
}

/** Scene element types for «ابنِ مشهدا». */
export type SceneItemKind = 'box' | 'stairs' | 'road' | 'room' | 'columns';

export interface SceneItem {
  id: string;
  kind: SceneItemKind;
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface RenderedEdge {
  a: Vec3;
  b: Vec3;
  kind: 'primary' | 'detail' | 'guide';
  /** Direction index 0=X, 1=Z, 2=Y for optional construction lines. */
  axis?: 0 | 1 | 2;
}

export interface SceneFace {
  points: Vec3[];
  shade: 'top' | 'left' | 'right' | 'ground' | 'accent';
}

function rotPoint([x, y, z]: Vec3, cx: number, cz: number, rotY: number): Vec3 {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [cx + x * c - z * s, y, cz + x * s + z * c];
}

function boxFaces(center: Vec3, size: Vec3, rotY = 0): SceneFace[] {
  const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
  const [cx, cy, cz] = center;
  const pt = (x: number, y: number, z: number): Vec3 => {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    return [cx + x * c - z * s, cy + y, cz + x * s + z * c];
  };
  return [
    { points: [pt(-hx, hy, -hz), pt(hx, hy, -hz), pt(hx, hy, hz), pt(-hx, hy, hz)], shade: 'top' },
    { points: [pt(-hx, -hy, hz), pt(hx, -hy, hz), pt(hx, hy, hz), pt(-hx, hy, hz)], shade: 'right' },
    { points: [pt(-hx, -hy, -hz), pt(hx, -hy, -hz), pt(hx, hy, -hz), pt(-hx, hy, -hz)], shade: 'left' },
    { points: [pt(-hx, -hy, -hz), pt(-hx, -hy, hz), pt(-hx, hy, hz), pt(-hx, hy, -hz)], shade: 'left' },
    { points: [pt(hx, -hy, -hz), pt(hx, -hy, hz), pt(hx, hy, hz), pt(hx, hy, -hz)], shade: 'right' },
  ];
}

/** Build 3D edges and faces for any scene object resting on the y=0 ground plane. */
export function buildSceneGeometry(item: SceneItem): { edges: RenderedEdge[]; faces: SceneFace[] } {
  const edges: RenderedEdge[] = [];
  const faces: SceneFace[] = [];
  const s = item.scale;

  const pushBox = (localCenter: Vec3, size: Vec3, kind: 'primary' | 'detail' = 'primary') => {
    const worldCenter = rotPoint(localCenter, item.x, item.z, item.rotY);
    const bEdges = boxEdges({ center: worldCenter, size, rotY: item.rotY });
    bEdges.forEach(([a, b], idx) => {
      const axis: 0 | 1 | 2 = idx >= 8 ? 2 : idx % 2 === 0 ? 0 : 1;
      edges.push({ a, b, kind, axis });
    });
    faces.push(...boxFaces(worldCenter, size, item.rotY));
  };

  if (item.kind === 'box') {
    pushBox([0, 0.75 * s, 0], [1.6 * s, 1.5 * s, 1.4 * s]);
  } else if (item.kind === 'stairs') {
    const steps = 4;
    const stepH = 0.35 * s;
    const stepD = 0.48 * s;
    const width = 1.8 * s;
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * stepH;
      const zOff = (i - (steps - 1) / 2) * stepD;
      pushBox([0, h / 2, zOff], [width, h, stepD]);
    }
  } else if (item.kind === 'road') {
    const halfW = 1.2 * s;
    const halfL = 4.2 * s;
    const p = (x: number, z: number) => rotPoint([x, 0.01, z], item.x, item.z, item.rotY);
    faces.push({
      points: [p(-halfW, -halfL), p(halfW, -halfL), p(halfW, halfL), p(-halfW, halfL)],
      shade: 'ground',
    });
    edges.push({ a: p(-halfW, -halfL), b: p(-halfW, halfL), kind: 'primary', axis: 1 });
    edges.push({ a: p(halfW, -halfL), b: p(halfW, halfL), kind: 'primary', axis: 1 });
    edges.push({ a: p(-halfW, -halfL), b: p(halfW, -halfL), kind: 'detail', axis: 0 });
    edges.push({ a: p(-halfW, halfL), b: p(halfW, halfL), kind: 'detail', axis: 0 });
    // Center dashes
    for (let i = -3; i <= 3; i++) {
      const z0 = i * 1.1 * s;
      edges.push({ a: p(0, z0 - 0.32 * s), b: p(0, z0 + 0.32 * s), kind: 'detail', axis: 1 });
    }
  } else if (item.kind === 'room') {
    const w = 3.2 * s;
    const h = 2.4 * s;
    const d = 3.4 * s;
    const t = 0.14 * s;
    // Back wall, left wall, right wall (open front to see inside)
    pushBox([0, h / 2, -d / 2], [w, h, t]);
    pushBox([-w / 2, h / 2, 0], [t, h, d]);
    pushBox([w / 2, h / 2, 0], [t, h, d]);
    // Door outline on back wall
    const doorW = 0.9 * s;
    const doorH = 1.65 * s;
    const dp = (x: number, y: number) => rotPoint([x, y, -d / 2 + t / 2 + 0.01], item.x, item.z, item.rotY);
    edges.push({ a: dp(-doorW / 2, 0), b: dp(-doorW / 2, doorH), kind: 'detail', axis: 2 });
    edges.push({ a: dp(doorW / 2, 0), b: dp(doorW / 2, doorH), kind: 'detail', axis: 2 });
    edges.push({ a: dp(-doorW / 2, doorH), b: dp(doorW / 2, doorH), kind: 'detail', axis: 0 });
    // Window outline on left wall
    const wp = (z: number, y: number) => rotPoint([-w / 2 + t / 2 + 0.01, y, z], item.x, item.z, item.rotY);
    edges.push({ a: wp(-0.7 * s, 0.9 * s), b: wp(0.7 * s, 0.9 * s), kind: 'detail', axis: 1 });
    edges.push({ a: wp(-0.7 * s, 1.85 * s), b: wp(0.7 * s, 1.85 * s), kind: 'detail', axis: 1 });
    edges.push({ a: wp(-0.7 * s, 0.9 * s), b: wp(-0.7 * s, 1.85 * s), kind: 'detail', axis: 2 });
    edges.push({ a: wp(0.7 * s, 0.9 * s), b: wp(0.7 * s, 1.85 * s), kind: 'detail', axis: 2 });
  } else if (item.kind === 'columns') {
    const count = 4;
    const spacing = 1.45 * s;
    const colW = 0.36 * s;
    const colH = 2.1 * s;
    for (let i = 0; i < count; i++) {
      const zOff = (i - (count - 1) / 2) * spacing;
      pushBox([0, colH / 2, zOff], [colW, colH, colW]);
    }
    // Top lintel beam
    pushBox([0, colH + 0.14 * s, 0], [colW * 1.15, 0.28 * s, spacing * (count - 1) + colW * 1.2], 'detail');
  }

  return { edges, faces };
}

/**
 * Computes camera from spherical orbit parameters around the origin.
 */
export function orbitCamera(opts: {
  yawDeg: number;
  pitchDeg: number;
  eyeHeight: number;
  distance: number;
  fov: number;
}): Camera {
  const yaw = (opts.yawDeg * Math.PI) / 180;
  const pitch = (opts.pitchDeg * Math.PI) / 180;
  const targetY = opts.eyeHeight - Math.sin(pitch) * opts.distance;
  const horizDist = Math.cos(pitch) * opts.distance;
  return {
    eye: [Math.sin(yaw) * horizDist, opts.eyeHeight, Math.cos(yaw) * horizDist],
    target: [0, targetY, 0],
    fov: opts.fov,
    up: [0, 1, 0],
  };
}

/**
 * Diagonal method (طريقة القطر) for repeating equally-spaced vertical posts in 1-point perspective.
 * Given VP `(vpX, vpY)`, first post at `x0` with `[topY0, botY0]`, and second post at `x1`,
 * returns exact positions for `count` posts plus the midpoint and diagonal construction rays.
 */
export interface DiagonalPost {
  x: number;
  topY: number;
  botY: number;
  midY: number;
}

export interface DiagonalStep {
  fromTop: Vec2;
  throughMid: Vec2;
  toBot: Vec2;
}

export function diagonalRepeat(opts: {
  vp: Vec2;
  x0: number;
  topY0: number;
  botY0: number;
  x1: number;
  count: number;
}): { posts: DiagonalPost[]; diagonals: DiagonalStep[] } {
  const [vx, vy] = opts.vp;
  const topAt = (x: number) => vy + ((opts.topY0 - vy) * (x - vx)) / (opts.x0 - vx);
  const botAt = (x: number) => vy + ((opts.botY0 - vy) * (x - vx)) / (opts.x0 - vx);

  const posts: DiagonalPost[] = [];
  const diagonals: DiagonalStep[] = [];

  const pushPost = (x: number) => {
    const topY = topAt(x);
    const botY = botAt(x);
    posts.push({ x, topY, botY, midY: (topY + botY) / 2 });
  };

  pushPost(opts.x0);
  pushPost(opts.x1);

  for (let i = 2; i < opts.count; i++) {
    const prev = posts[i - 2];
    const curr = posts[i - 1];
    // Line from prev.top through curr.mid intersects bottom convergence line (vx,vy)-(x0,botY0)
    const dx1 = curr.x - prev.x;
    const dy1 = curr.midY - prev.topY;
    const dx2 = opts.x0 - vx;
    const dy2 = opts.botY0 - vy;
    const denom = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(denom) < 1e-6) break;
    const t = ((vx - prev.x) * dy2 - (vy - prev.topY) * dx2) / denom;
    const nextX = prev.x + t * dx1;
    const nextBotY = prev.topY + t * dy1;
    // Stop if it passes or gets too close to VP
    if ((opts.x0 < vx && nextX >= vx - 4) || (opts.x0 > vx && nextX <= vx + 4)) break;
    pushPost(nextX);
    diagonals.push({
      fromTop: [prev.x, prev.topY],
      throughMid: [curr.x, curr.midY],
      toBot: [nextX, nextBotY],
    });
  }

  return { posts, diagonals };
}

/**
 * Ellipse degree (minor/major ratio) of a horizontal circle of radius `r` at distance `z`
 * viewed at height difference `dy = circleY - eyeY`.
 */
export function ellipseMinorRatio(dy: number, z: number): number {
  const ratio = Math.abs(dy) / Math.hypot(dy, Math.max(0.5, z));
  return Math.min(0.95, Math.max(0, ratio));
}

/**
 * 10 curated perspective error-finding puzzles for «صحّح الرسم».
 * 8 puzzles have one deliberately wrong edge; 2 puzzles are completely accurate.
 */
export interface FixEdge {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Target VP index (0 or 1), or null for vertical / front-parallel edges. */
  vpIndex: number | null;
  isWrong: boolean;
  /** Correct endpoint `(x2, y2)` when `isWrong` is true. */
  correctX2?: number;
  correctY2?: number;
}

export interface FixPuzzle {
  id: string;
  title: string;
  kind: 'one-point' | 'two-point';
  horizonY: number;
  vps: Vec2[];
  edges: FixEdge[];
  wrongEdgeId: string | null;
  hint: string;
  explanation: string;
}

function lerp2(a: Vec2, b: Vec2, t: number): Vec2 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function intersectLines(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 {
  const d1x = a2[0] - a1[0];
  const d1y = a2[1] - a1[1];
  const d2x = b2[0] - b1[0];
  const d2y = b2[1] - b1[1];
  const det = d1x * d2y - d1y * d2x;
  if (Math.abs(det) < 1e-6) return a2;
  const t = ((b1[0] - a1[0]) * d2y - (b1[1] - a1[1]) * d2x) / det;
  return [a1[0] + t * d1x, a1[1] + t * d1y];
}

function makeOnePointPuzzle(cfg: {
  id: string;
  title: string;
  vp: Vec2;
  front: { x: number; y: number; w: number; h: number };
  depth: number;
  wrongIdx: number | null;
  wrongOffset?: Vec2;
  hint: string;
  explanation: string;
}): FixPuzzle {
  const { x, y, w, h } = cfg.front;
  const tl: Vec2 = [x, y];
  const tr: Vec2 = [x + w, y];
  const br: Vec2 = [x + w, y + h];
  const bl: Vec2 = [x, y + h];
  const btl = lerp2(tl, cfg.vp, cfg.depth);
  const btr = lerp2(tr, cfg.vp, cfg.depth);
  const bbr = lerp2(br, cfg.vp, cfg.depth);
  const bbl = lerp2(bl, cfg.vp, cfg.depth);

  // Visible receding edges depend on box position relative to VP
  const raw: { a: Vec2; b: Vec2; vpIndex: number | null }[] = [
    { a: tl, b: tr, vpIndex: null },
    { a: tr, b: br, vpIndex: null },
    { a: br, b: bl, vpIndex: null },
    { a: bl, b: tl, vpIndex: null },
  ];
  const above = y + h < cfg.vp[1];
  const below = y > cfg.vp[1];
  const leftOfVp = x + w < cfg.vp[0];
  const rightOfVp = x > cfg.vp[0];

  if (below || leftOfVp) raw.push({ a: tr, b: btr, vpIndex: 0 });
  if (below || rightOfVp) raw.push({ a: tl, b: btl, vpIndex: 0 });
  if (above || leftOfVp) raw.push({ a: br, b: bbr, vpIndex: 0 });
  if (above || rightOfVp) raw.push({ a: bl, b: bbl, vpIndex: 0 });
  if (below) raw.push({ a: btl, b: btr, vpIndex: null });
  if (above) raw.push({ a: bbl, b: bbr, vpIndex: null });
  if (leftOfVp) raw.push({ a: btr, b: bbr, vpIndex: null });
  if (rightOfVp) raw.push({ a: btl, b: bbl, vpIndex: null });

  const edges: FixEdge[] = raw.map((e, i) => {
    const isWrong = cfg.wrongIdx === i && cfg.wrongOffset !== undefined;
    return {
      id: `e${i + 1}`,
      label: `الخط ${i + 1}`,
      x1: e.a[0],
      y1: e.a[1],
      x2: isWrong ? e.b[0] + cfg.wrongOffset![0] : e.b[0],
      y2: isWrong ? e.b[1] + cfg.wrongOffset![1] : e.b[1],
      vpIndex: e.vpIndex,
      isWrong,
      correctX2: isWrong ? e.b[0] : undefined,
      correctY2: isWrong ? e.b[1] : undefined,
    };
  });

  return {
    id: cfg.id,
    title: cfg.title,
    kind: 'one-point',
    horizonY: cfg.vp[1],
    vps: [cfg.vp],
    edges,
    wrongEdgeId: cfg.wrongIdx !== null ? `e${cfg.wrongIdx + 1}` : null,
    hint: cfg.hint,
    explanation: cfg.explanation,
  };
}

function makeTwoPointPuzzle(cfg: {
  id: string;
  title: string;
  vpL: Vec2;
  vpR: Vec2;
  cornerX: number;
  topY: number;
  botY: number;
  depthL: number;
  depthR: number;
  wrongIdx: number | null;
  wrongOffset?: Vec2;
  hint: string;
  explanation: string;
}): FixPuzzle {
  const topC: Vec2 = [cfg.cornerX, cfg.topY];
  const botC: Vec2 = [cfg.cornerX, cfg.botY];
  const topL = lerp2(topC, cfg.vpL, cfg.depthL);
  const botL = lerp2(botC, cfg.vpL, cfg.depthL);
  const topR = lerp2(topC, cfg.vpR, cfg.depthR);
  const botR = lerp2(botC, cfg.vpR, cfg.depthR);
  const backTop = intersectLines(topL, cfg.vpR, topR, cfg.vpL);
  const backBot = intersectLines(botL, cfg.vpR, botR, cfg.vpL);

  const horizon = cfg.vpL[1];
  const below = cfg.topY > horizon;
  const above = cfg.botY < horizon;

  const raw: { a: Vec2; b: Vec2; vpIndex: number | null }[] = [
    { a: topC, b: botC, vpIndex: null },
    { a: topC, b: topL, vpIndex: 0 },
    { a: botC, b: botL, vpIndex: 0 },
    { a: topL, b: botL, vpIndex: null },
    { a: topC, b: topR, vpIndex: 1 },
    { a: botC, b: botR, vpIndex: 1 },
    { a: topR, b: botR, vpIndex: null },
  ];
  if (below) {
    raw.push({ a: topL, b: backTop, vpIndex: 1 });
    raw.push({ a: topR, b: backTop, vpIndex: 0 });
  }
  if (above) {
    raw.push({ a: botL, b: backBot, vpIndex: 1 });
    raw.push({ a: botR, b: backBot, vpIndex: 0 });
  }

  const edges: FixEdge[] = raw.map((e, i) => {
    const isWrong = cfg.wrongIdx === i && cfg.wrongOffset !== undefined;
    return {
      id: `e${i + 1}`,
      label: `الخط ${i + 1}`,
      x1: e.a[0],
      y1: e.a[1],
      x2: isWrong ? e.b[0] + cfg.wrongOffset![0] : e.b[0],
      y2: isWrong ? e.b[1] + cfg.wrongOffset![1] : e.b[1],
      vpIndex: e.vpIndex,
      isWrong,
      correctX2: isWrong ? e.b[0] : undefined,
      correctY2: isWrong ? e.b[1] : undefined,
    };
  });

  return {
    id: cfg.id,
    title: cfg.title,
    kind: 'two-point',
    horizonY: horizon,
    vps: [cfg.vpL, cfg.vpR],
    edges,
    wrongEdgeId: cfg.wrongIdx !== null ? `e${cfg.wrongIdx + 1}` : null,
    hint: cfg.hint,
    explanation: cfg.explanation,
  };
}

/** 10 puzzles in a 640×400 coordinate space. */
export const FIX_PUZZLES: FixPuzzle[] = [
  makeOnePointPuzzle({
    id: 'persp-fix-1',
    title: 'صندوق أسفل الأفق (نقطة تلاشي واحدة)',
    vp: [320, 110],
    front: { x: 130, y: 220, w: 120, h: 110 },
    depth: 0.36,
    wrongIdx: 4,
    wrongOffset: [16, -24],
    hint: 'تتبّع خطوط العمق الصاعدة من الوجه الأمامي نحو نقطة التلاشي.',
    explanation: 'الخط العلوي الأيمن للعمق يميل بزاوية أعلى من اللازم، وعند مدّه يمر فوق نقطة التلاشي ولا يلتقي بها.',
  }),
  makeOnePointPuzzle({
    id: 'persp-fix-2',
    title: 'صندوق فوق الأفق (نقطة تلاشي واحدة)',
    vp: [320, 290],
    front: { x: 380, y: 70, w: 125, h: 100 },
    depth: 0.35,
    wrongIdx: 6,
    wrongOffset: [-22, -16],
    hint: 'الصندوق أعلى خط الأفق؛ افحص الحافة السفلى المتراجعة نحو النقطة.',
    explanation: 'الحافة السفلية المتراجعة من الزاوية اليمنى انحرفت عن مسار نقطة التلاشي عند امتدادها.',
  }),
  makeTwoPointPuzzle({
    id: 'persp-fix-3',
    title: 'مكعب على مستوى العين (نقطتا تلاشي)',
    vpL: [75, 195],
    vpR: [565, 195],
    cornerX: 315,
    topY: 115,
    botY: 290,
    depthL: 0.42,
    depthR: 0.44,
    wrongIdx: 4,
    wrongOffset: [0, -28],
    hint: 'قارن الحافتين المتجهتين إلى نقطة التلاشي اليمنى.',
    explanation: 'الحافة العلوية المتجهة يمينا صعدت بدلا من الهبوط نحو نقطة التلاشي اليمنى على خط الأفق.',
  }),
  makeTwoPointPuzzle({
    id: 'persp-fix-4',
    title: 'صندوق تحت خط الأفق (نقطتا تلاشي)',
    vpL: [70, 120],
    vpR: [570, 120],
    cornerX: 325,
    topY: 215,
    botY: 335,
    depthL: 0.4,
    depthR: 0.38,
    wrongIdx: 7,
    wrongOffset: [18, -24],
    hint: 'انظر إلى السطح العلوي والخطوط الخلفية التي تكمله.',
    explanation: 'الحافة الخلفية للسطح العلوي لا تتجه نحو نقطة التلاشي اليمنى، فيبدو السطح مشوّها.',
  }),
  makeOnePointPuzzle({
    id: 'persp-fix-5',
    title: 'هل كل الخطوط صحيحة؟ (نقطة تلاشي واحدة)',
    vp: [320, 140],
    front: { x: 255, y: 225, w: 130, h: 105 },
    depth: 0.34,
    wrongIdx: null,
    hint: 'مدّ كل خط عمق بعينك نحو نقطة التلاشي؛ لا تفترض وجود خطأ دائما.',
    explanation: 'الرسم صحيح بالكامل: كل خطوط العمق تلتقي بدقة في نقطة التلاشي، والوجه الأمامي مواز لمستوى الصورة.',
  }),
  makeTwoPointPuzzle({
    id: 'persp-fix-6',
    title: 'مبنى طويل فوق الأفق (نقطتا تلاشي)',
    vpL: [80, 290],
    vpR: [560, 290],
    cornerX: 300,
    topY: 75,
    botY: 215,
    depthL: 0.38,
    depthR: 0.42,
    wrongIdx: 2,
    wrongOffset: [-10, 26],
    hint: 'افحص الحافة السفلية المتجهة نحو نقطة التلاشي اليسرى.',
    explanation: 'الحافة السفلية اليسرى تهبط بزاوية أشد من المطلوب فلا تلتقي بنقطة التلاشي اليسرى.',
  }),
  makeTwoPointPuzzle({
    id: 'persp-fix-7',
    title: 'حافة عمودية مائلة في منظور نقطتين',
    vpL: [70, 175],
    vpR: [570, 175],
    cornerX: 330,
    topY: 110,
    botY: 295,
    depthL: 0.42,
    depthR: 0.38,
    wrongIdx: 3,
    wrongOffset: [-26, 0],
    hint: 'في منظور نقطتين تبقى الخطوط الرأسية عمودية تماما.',
    explanation: 'الحافة الرأسية اليسرى مالت جانبا، بينما يجب أن تبقى عمودية تماما في منظور نقطتين.',
  }),
  makeTwoPointPuzzle({
    id: 'persp-fix-8',
    title: 'صندوق منخفض مائل عن المركز',
    vpL: [65, 115],
    vpR: [575, 115],
    cornerX: 255,
    topY: 220,
    botY: 340,
    depthL: 0.44,
    depthR: 0.36,
    wrongIdx: 8,
    wrongOffset: [-22, -20],
    hint: 'تأكد من الحافة الخلفية للسطح العلوي المتجهة نحو النقطة اليسرى.',
    explanation: 'الخط الخلفي الأيمن من السطح العلوي يخطئ نقطة التلاشي اليسرى ويجعل الزاوية الخلفية تبدو منتفخة.',
  }),
  makeOnePointPuzzle({
    id: 'persp-fix-9',
    title: 'مكعب جانبي (نقطة تلاشي واحدة)',
    vp: [320, 200],
    front: { x: 95, y: 145, w: 120, h: 120 },
    depth: 0.38,
    wrongIdx: 5,
    wrongOffset: [12, 26],
    hint: 'الصندوق يقطع خط الأفق؛ افحص الحافة السفلية المتراجعة.',
    explanation: 'الحافة السفلية المتراجعة تنحرف أسفل نقطة التلاشي؛ في الصندوق الذي يقطع الأفق تصعد الحافة السفلية نحو النقطة.',
  }),
  makeTwoPointPuzzle({
    id: 'persp-fix-10',
    title: 'التحقق النهائي (نقطتا تلاشي)',
    vpL: [75, 130],
    vpR: [565, 130],
    cornerX: 320,
    topY: 205,
    botY: 330,
    depthL: 0.4,
    depthR: 0.4,
    wrongIdx: null,
    hint: 'افحص السطح العلوي والحواف الجانبية والرأسية كلها قبل القرار.',
    explanation: 'الرسم صحيح بالكامل: جميع الخطوط المائلة تتجه بدقة إلى نقطتي التلاشي وجميع الأعمدة رأسية.',
  }),
];

/** Atmospheric perspective layer calculator for depth demonstration. */
export interface AtmosphericLayer {
  index: number;
  label: string;
  distanceKm: number;
  contrastPct: number;
  hazeMix: number;
  detailOpacity: number;
}

export function computeAtmosphericLayers(hazeStrength: number): AtmosphericLayer[] {
  const h = Math.min(1, Math.max(0, hazeStrength));
  const defs = [
    { label: 'المقدمة (الأقرب)', distanceKm: 0.2 },
    { label: 'الطبقة الوسطى القريبة', distanceKm: 1.5 },
    { label: 'الطبقة الوسطى البعيدة', distanceKm: 4.0 },
    { label: 'الأفق البعيد (الأبعد)', distanceKm: 9.0 },
  ];
  return defs.map((d, index) => {
    const t = index / (defs.length - 1);
    const hazeMix = Math.min(0.92, t * h * 0.92);
    const contrastPct = Math.round((1 - hazeMix * 0.85) * 100);
    const detailOpacity = Math.max(0.08, 1 - t * (0.45 + 0.5 * h));
    return { index, ...d, contrastPct, hazeMix, detailOpacity };
  });
}
