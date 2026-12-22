/**
 * Islamic geometric star patterns via Hankin's Polygons-in-Contact method,
 * planar face extraction, over-under interlacing, rosettes, symmetry analysis,
 * SVG export, and Square Kufic spacing analysis.
 * Pure module: no React, no DOM, no @/ imports.
 */

import {
  CONSTRUCTIONS,
  steps,
  type ConstructionElement,
  type ConstructionInfo,
  type ConstructionKind,
  type ConstructionStep,
} from './islamic-constructions';

export {
  CONSTRUCTIONS,
  steps,
  type ConstructionElement,
  type ConstructionInfo,
  type ConstructionKind,
  type ConstructionStep,
};

export type TilingKind =
  | '4.8.8'
  | '6.6.6'
  | '4.4.4.4'
  | '3.12.12'
  | '4.6.12'
  | '3.6.3.6'
  | '3.4.6.4';

export type LineStyle = 'line' | 'band' | 'weave';

export interface Point {
  x: number;
  y: number;
}

export interface Polygon {
  id: string;
  sides: number;
  center: Point;
  vertices: Point[];
  phase: number;
  edgeLen: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  polyId?: string;
}

export interface PatternFace {
  id: string;
  points: Point[];
  center: Point;
  area: number;
  sides: number;
  signature: string;
  kind: 'star' | 'rosette' | 'polygon' | 'filler';
}

export interface WeavePath {
  id: string;
  d: string;
  casingD: string;
  layer: 'base' | 'over';
  strand: number;
  width: number;
}

export interface SymmetryOverlay {
  rotations: { x: number; y: number; fold: number }[];
  mirrors: { x1: number; y1: number; x2: number; y2: number }[];
}

export interface PatternData {
  kind: TilingKind;
  width: number;
  height: number;
  size: number;
  angleDeg: number;
  offset: number;
  polygons: Polygon[];
  segments: Segment[];
  faces: PatternFace[];
  symmetry: SymmetryOverlay;
}

export interface TilingMeta {
  id: TilingKind;
  name: string;
  en: string;
  defaultAngle: number;
  fold: number;
  polygonsLabel: string;
}

export const TILING_LIST: readonly TilingMeta[] = [
  { id: '4.8.8', name: 'مثمن ومربع', en: '4.8.8 Truncated Square', defaultAngle: 67.5, fold: 4, polygonsLabel: 'مثمنات ومربعات' },
  { id: '6.6.6', name: 'سداسي منتظم', en: '6.6.6 Hexagonal', defaultAngle: 60, fold: 6, polygonsLabel: 'مسدسات منتظمة' },
  { id: '4.4.4.4', name: 'شبكة مربعات', en: '4.4.4.4 Square', defaultAngle: 60, fold: 4, polygonsLabel: 'مربعات متطابقة' },
  { id: '3.12.12', name: 'اثنا عشري ومثلث', en: '3.12.12 Truncated Hex', defaultAngle: 60, fold: 6, polygonsLabel: 'اثنا عشريات ومثلثات' },
  { id: '4.6.12', name: 'اثنا عشري وسداسي ومربع', en: '4.6.12 Great Rhombitrihex', defaultAngle: 60, fold: 6, polygonsLabel: 'اثنا عشريات ومسدسات ومربعات' },
  { id: '3.6.3.6', name: 'سداسي ومثلث', en: '3.6.3.6 Trihexagonal', defaultAngle: 60, fold: 6, polygonsLabel: 'مسدسات ومثلثات' },
  { id: '3.4.6.4', name: 'سداسي ومربع ومثلث', en: '3.4.6.4 Rhombitrihexagonal', defaultAngle: 60, fold: 6, polygonsLabel: 'مسدسات ومربعات ومثلثات' },
];

export interface MaterialPalette {
  id: string;
  name: string;
  en: string;
  background: string;
  stroke: string;
  bandFill: string;
  fills: readonly string[];
}

/** Artwork colours as pure data (material palettes for the student's pattern). */
export const MATERIAL_PALETTES: readonly MaterialPalette[] = [
  {
    id: 'zellige',
    name: 'زليج أزرق',
    en: 'Blue Zellige',
    background: '#f4efe6',
    stroke: '#16324f',
    bandFill: '#faf7f0',
    fills: ['#1c5d99', '#2b8a9e', '#d9a441', '#f4efe6', '#16324f', '#6cb4c4'],
  },
  {
    id: 'wood',
    name: 'خشب محفور',
    en: 'Carved Wood',
    background: '#3d2415',
    stroke: '#241309',
    bandFill: '#d8b07a',
    fills: ['#7c4a27', '#a66b3c', '#5b341b', '#c6935b', '#e3c497', '#4a2914'],
  },
  {
    id: 'marble',
    name: 'رخام مطعّم',
    en: 'Marble Inlay',
    background: '#f2eee7',
    stroke: '#3c3a36',
    bandFill: '#ffffff',
    fills: ['#d9cfc0', '#7e867c', '#b79f84', '#ece6dc', '#525853', '#c8b496'],
  },
  {
    id: 'gold-navy',
    name: 'ذهب على كحلي',
    en: 'Gold on Navy',
    background: '#0e1b33',
    stroke: '#091122',
    bandFill: '#dfb354',
    fills: ['#18315c', '#c89634', '#264982', '#10213f', '#f0cf7b', '#335d99'],
  },
];

const SQRT2 = Math.SQRT2;
const SQRT3 = Math.sqrt(3);

function regularPolygon(
  id: string,
  cx: number,
  cy: number,
  sides: number,
  edgeLen: number,
  phase: number,
): Polygon {
  const radius = edgeLen / (2 * Math.sin(Math.PI / sides));
  const vertices: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const a = phase + (i * 2 * Math.PI) / sides;
    vertices.push({
      x: cx + radius * Math.cos(a),
      y: cy + radius * Math.sin(a),
    });
  }
  return { id, sides, center: { x: cx, y: cy }, vertices, phase, edgeLen };
}

interface CellSeed {
  sides: number;
  dx: number;
  dy: number;
  phase: number;
}

interface LatticeSpec {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  seeds: CellSeed[];
  maxR: number;
}

function getLattice(kind: TilingKind, s: number): LatticeSpec {
  switch (kind) {
    case '4.4.4.4':
      return {
        ax: s,
        ay: 0,
        bx: 0,
        by: s,
        maxR: s * SQRT2 * 0.5,
        seeds: [{ sides: 4, dx: 0, dy: 0, phase: Math.PI / 4 }],
      };

    case '6.6.6':
      return {
        ax: s * SQRT3,
        ay: 0,
        bx: (s * SQRT3) / 2,
        by: 1.5 * s,
        maxR: s,
        seeds: [{ sides: 6, dx: 0, dy: 0, phase: Math.PI / 6 }],
      };

    case '4.8.8': {
      const d = s * (1 + SQRT2);
      return {
        ax: d,
        ay: 0,
        bx: 0,
        by: d,
        maxR: s / (2 * Math.sin(Math.PI / 8)),
        seeds: [
          { sides: 8, dx: 0, dy: 0, phase: Math.PI / 8 },
          { sides: 4, dx: d / 2, dy: d / 2, phase: 0 },
        ],
      };
    }

    case '3.6.3.6':
      return {
        ax: 2 * s,
        ay: 0,
        bx: s,
        by: s * SQRT3,
        maxR: s,
        seeds: [
          { sides: 6, dx: 0, dy: 0, phase: 0 },
          { sides: 3, dx: s, dy: s / SQRT3, phase: Math.PI / 6 },
          { sides: 3, dx: s, dy: -s / SQRT3, phase: -Math.PI / 6 },
        ],
      };

    case '3.12.12': {
      const d = s * (2 + SQRT3);
      return {
        ax: d,
        ay: 0,
        bx: d / 2,
        by: (d * SQRT3) / 2,
        maxR: s / (2 * Math.sin(Math.PI / 12)),
        seeds: [
          { sides: 12, dx: 0, dy: 0, phase: Math.PI / 12 },
          { sides: 3, dx: d / 2, dy: d / (2 * SQRT3), phase: Math.PI / 6 },
          { sides: 3, dx: d / 2, dy: -d / (2 * SQRT3), phase: -Math.PI / 6 },
        ],
      };
    }

    case '4.6.12': {
      const d = s * (3 + SQRT3);
      return {
        ax: d,
        ay: 0,
        bx: d / 2,
        by: (d * SQRT3) / 2,
        maxR: s / (2 * Math.sin(Math.PI / 12)),
        seeds: [
          { sides: 12, dx: 0, dy: 0, phase: Math.PI / 12 },
          { sides: 4, dx: d / 2, dy: 0, phase: Math.PI / 4 },
          { sides: 4, dx: d / 4, dy: (d * SQRT3) / 4, phase: Math.PI / 4 + Math.PI / 3 },
          { sides: 4, dx: -d / 4, dy: (d * SQRT3) / 4, phase: Math.PI / 4 + (2 * Math.PI) / 3 },
          { sides: 6, dx: d / 2, dy: d / (2 * SQRT3), phase: 0 },
          { sides: 6, dx: d / 2, dy: -d / (2 * SQRT3), phase: 0 },
        ],
      };
    }

    case '3.4.6.4': {
      const d = s * (1 + SQRT3);
      return {
        ax: d,
        ay: 0,
        bx: d / 2,
        by: (d * SQRT3) / 2,
        maxR: s,
        seeds: [
          { sides: 6, dx: 0, dy: 0, phase: Math.PI / 6 },
          { sides: 4, dx: d / 2, dy: 0, phase: Math.PI / 4 },
          { sides: 4, dx: d / 4, dy: (d * SQRT3) / 4, phase: Math.PI / 4 + Math.PI / 3 },
          { sides: 4, dx: -d / 4, dy: (d * SQRT3) / 4, phase: Math.PI / 4 + (2 * Math.PI) / 3 },
          { sides: 3, dx: d / 2, dy: d / (2 * SQRT3), phase: -Math.PI / 6 },
          { sides: 3, dx: d / 2, dy: -d / (2 * SQRT3), phase: Math.PI / 6 },
        ],
      };
    }
  }
}

/**
 * Generates an edge-to-edge Archimedean tiling covering [0, w] x [0, h] with each polygon emitted once.
 */
export function tiling(kind: TilingKind, w: number, h: number, size: number): Polygon[] {
  const s = Math.max(8, size);
  const spec = getLattice(kind, s);
  const originX = w / 2;
  const originY = h / 2;
  const pad = spec.maxR * 2.2;

  // Invert 2x2 lattice matrix [ax bx; ay by] to find exact (i, j) index bounds covering the padded frame.
  const det = spec.ax * spec.by - spec.bx * spec.ay;
  const corners: [number, number][] = [
    [-pad - originX, -pad - originY],
    [w + pad - originX, -pad - originY],
    [-pad - originX, h + pad - originY],
    [w + pad - originX, h + pad - originY],
  ];
  let iMin = Infinity;
  let iMax = -Infinity;
  let jMin = Infinity;
  let jMax = -Infinity;
  for (const [cx, cy] of corners) {
    const fi = (spec.by * cx - spec.bx * cy) / det;
    const fj = (-spec.ay * cx + spec.ax * cy) / det;
    iMin = Math.min(iMin, fi);
    iMax = Math.max(iMax, fi);
    jMin = Math.min(jMin, fj);
    jMax = Math.max(jMax, fj);
  }
  const loI = Math.floor(iMin) - 2;
  const hiI = Math.ceil(iMax) + 2;
  const loJ = Math.floor(jMin) - 2;
  const hiJ = Math.ceil(jMax) + 2;

  const seen = new Set<string>();
  const result: Polygon[] = [];
  let idx = 0;

  for (let i = loI; i <= hiI; i++) {
    for (let j = loJ; j <= hiJ; j++) {
      const baseX = originX + i * spec.ax + j * spec.bx;
      const baseY = originY + i * spec.ay + j * spec.by;
      for (const seed of spec.seeds) {
        const cx = baseX + seed.dx;
        const cy = baseY + seed.dy;
        const r = s / (2 * Math.sin(Math.PI / seed.sides));
        if (cx + r < -2 || cx - r > w + 2 || cy + r < -2 || cy - r > h + 2) continue;
        const key = `${Math.round(cx * 20)},${Math.round(cy * 20)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(regularPolygon(`p${idx++}`, cx, cy, seed.sides, s, seed.phase));
      }
    }
  }
  return result;
}

function rayIntersect(
  p1: Point,
  d1: Point,
  p2: Point,
  d2: Point,
): { t1: number; t2: number; point: Point } | null {
  const denom = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(denom) < 1e-9) return null;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const t1 = (dx * d2.y - dy * d2.x) / denom;
  const t2 = (dx * d1.y - dy * d1.x) / denom;
  return { t1, t2, point: { x: p1.x + t1 * d1.x, y: p1.y + t1 * d1.y } };
}

function pointInConvex(pt: Point, verts: Point[], eps = 1e-4): boolean {
  const n = verts.length;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % n];
    const cross = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x);
    if (Math.abs(cross) <= eps) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

/**
 * Hankin Polygons-in-Contact motif inside a single regular polygon.
 * Rays leave each edge midpoint (shifted symmetrically by `offset` in [-0.35, 0.35])
 * at contact angle `angleDeg` (15..85 deg) and join symmetrically at their interior intersections.
 */
export function motif(poly: Polygon, angleDeg: number, offset = 0): Segment[] {
  const n = poly.vertices.length;
  if (n < 3) return [];
  const rad = (Math.min(88, Math.max(5, angleDeg)) * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const clampedOffset = Math.max(-0.35, Math.min(0.35, offset));

  const raysPlus: { p: Point; d: Point }[] = [];
  const raysMinus: { p: Point; d: Point }[] = [];

  for (let i = 0; i < n; i++) {
    const a = poly.vertices[i];
    const b = poly.vertices[(i + 1) % n];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    const tx = ex / len;
    const ty = ey / len;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;

    // Inward normal pointing toward polygon center
    let nx = -ty;
    let ny = tx;
    if (nx * (poly.center.x - mx) + ny * (poly.center.y - my) < 0) {
      nx = -nx;
      ny = -ny;
    }

    const delta = clampedOffset * (len * 0.5);
    const pPlus: Point = { x: mx + delta * tx, y: my + delta * ty };
    const pMinus: Point = { x: mx - delta * tx, y: my - delta * ty };
    const dPlus: Point = { x: cosA * tx + sinA * nx, y: cosA * ty + sinA * ny };
    const dMinus: Point = { x: -cosA * tx + sinA * nx, y: -cosA * ty + sinA * ny };

    raysPlus.push({ p: pPlus, d: dPlus });
    raysMinus.push({ p: pMinus, d: dMinus });
  }

  const segments: Segment[] = [];
  for (let i = 0; i < n; i++) {
    const rPlus = raysPlus[i];
    const rNextMinus = raysMinus[(i + 1) % n];
    const hit = rayIntersect(rPlus.p, rPlus.d, rNextMinus.p, rNextMinus.d);
    let endPoint: Point | null = null;

    if (hit && hit.t1 > 1e-5 && hit.t2 > 1e-5 && pointInConvex(hit.point, poly.vertices, 1e-2)) {
      endPoint = hit.point;
    } else {
      // Fallback for extreme negative offset near 85 deg: intersect symmetrically with center ray or nearest inward ray
      let bestT = Infinity;
      for (let k = 1; k < n; k++) {
        const alt = rayIntersect(rPlus.p, rPlus.d, raysMinus[(i + k) % n].p, raysMinus[(i + k) % n].d);
        if (alt && alt.t1 > 1e-5 && alt.t2 > 1e-5 && alt.t1 < bestT && pointInConvex(alt.point, poly.vertices, 1e-2)) {
          bestT = alt.t1;
          endPoint = alt.point;
        }
      }
      if (!endPoint) endPoint = poly.center;
    }

    segments.push({
      x1: rPlus.p.x,
      y1: rPlus.p.y,
      x2: endPoint.x,
      y2: endPoint.y,
      polyId: poly.id,
    });
    segments.push({
      x1: rNextMinus.p.x,
      y1: rNextMinus.p.y,
      x2: endPoint.x,
      y2: endPoint.y,
      polyId: poly.id,
    });
  }

  return segments;
}

/**
 * Generates an n-fold Islamic rosette (star + hexagonal shoulder petals).
 */
export function rosette(
  n: number,
  params?: {
    cx?: number;
    cy?: number;
    radius?: number;
    angleDeg?: number;
    innerRatio?: number;
  },
): Segment[] {
  const folds = Math.max(5, Math.min(24, Math.round(n)));
  const cx = params?.cx ?? 200;
  const cy = params?.cy ?? 200;
  const R = params?.radius ?? 150;
  const innerRatio = params?.innerRatio ?? 0.42;
  const midRatio = Math.min(0.84, Math.max(innerRatio + 0.14, 0.56 + ((params?.angleDeg ?? 60) - 45) * 0.004));
  const step = (2 * Math.PI) / folds;
  const half = step / 2;

  const polar = (r: number, a: number): Point => ({
    x: cx + r * Math.cos(a),
    y: cy + r * Math.sin(a),
  });

  const segs: Segment[] = [];
  for (let i = 0; i < folds; i++) {
    const a = -Math.PI / 2 + i * step;
    const valleyL = polar(R * innerRatio, a - half);
    const tip = polar(R * midRatio, a);
    const valleyR = polar(R * innerRatio, a + half);
    const shoulderL = polar(R * 0.88, a - half * 0.58);
    const shoulderR = polar(R * 0.88, a + half * 0.58);
    const outerTip = polar(R, a);

    // Star rays
    segs.push({ x1: valleyL.x, y1: valleyL.y, x2: tip.x, y2: tip.y });
    segs.push({ x1: tip.x, y1: tip.y, x2: valleyR.x, y2: valleyR.y });
    // Rosette shoulder petals
    segs.push({ x1: valleyL.x, y1: valleyL.y, x2: shoulderL.x, y2: shoulderL.y });
    segs.push({ x1: shoulderL.x, y1: shoulderL.y, x2: outerTip.x, y2: outerTip.y });
    segs.push({ x1: outerTip.x, y1: outerTip.y, x2: shoulderR.x, y2: shoulderR.y });
    segs.push({ x1: shoulderR.x, y1: shoulderR.y, x2: valleyR.x, y2: valleyR.y });
  }
  return segs;
}

// --- Planar graph splitting, face extraction, and over-under interlacing ---

interface PlanarGraph {
  nodes: Point[];
  edges: [number, number][];
}

function segSegIntersect(a: Segment, b: Segment): { t: number; u: number; x: number; y: number } | null {
  const dx1 = a.x2 - a.x1;
  const dy1 = a.y2 - a.y1;
  const dx2 = b.x2 - b.x1;
  const dy2 = b.y2 - b.y1;
  const denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < 1e-8) return null;
  const rx = b.x1 - a.x1;
  const ry = b.y1 - a.y1;
  const t = (rx * dy2 - ry * dx2) / denom;
  const u = (rx * dy1 - ry * dx1) / denom;
  if (t > 1e-4 && t < 1 - 1e-4 && u > 1e-4 && u < 1 - 1e-4) {
    return { t, u, x: a.x1 + t * dx1, y: a.y1 + t * dy1 };
  }
  return null;
}

function buildPlanarGraph(segments: Segment[]): PlanarGraph {
  if (segments.length === 0) return { nodes: [], edges: [] };

  // Spatial hash for fast segment-segment intersection
  const cellSize = 48;
  const grid = new Map<string, number[]>();
  const addCell = (gx: number, gy: number, idx: number) => {
    const key = `${gx},${gy}`;
    let list = grid.get(key);
    if (!list) {
      list = [];
      grid.set(key, list);
    }
    list.push(idx);
  };

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const minX = Math.floor(Math.min(s.x1, s.x2) / cellSize);
    const maxX = Math.floor(Math.max(s.x1, s.x2) / cellSize);
    const minY = Math.floor(Math.min(s.y1, s.y2) / cellSize);
    const maxY = Math.floor(Math.max(s.y1, s.y2) / cellSize);
    for (let gx = minX; gx <= maxX; gx++) {
      for (let gy = minY; gy <= maxY; gy++) addCell(gx, gy, i);
    }
  }

  const splits: number[][] = segments.map(() => [0, 1]);
  const tested = new Set<number>();
  const stride = segments.length + 1;

  for (const list of grid.values()) {
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        const i = Math.min(list[a], list[b]);
        const j = Math.max(list[a], list[b]);
        const pairKey = i * stride + j;
        if (tested.has(pairKey)) continue;
        tested.add(pairKey);
        const hit = segSegIntersect(segments[i], segments[j]);
        if (hit) {
          splits[i].push(hit.t);
          splits[j].push(hit.u);
        }
      }
    }
  }

  // Merge snapped nodes
  const nodes: Point[] = [];
  const nodeMap = new Map<string, number>();
  const getNode = (x: number, y: number): number => {
    const qx = Math.round(x * 10);
    const qy = Math.round(y * 10);
    // Check 3x3 neighborhood to prevent grid-boundary misses
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const existing = nodeMap.get(`${qx + dx},${qy + dy}`);
        if (existing !== undefined) {
          const p = nodes[existing];
          if (Math.hypot(p.x - x, p.y - y) < 0.25) return existing;
        }
      }
    }
    const id = nodes.length;
    nodes.push({ x, y });
    nodeMap.set(`${qx},${qy}`, id);
    return id;
  };

  const edgeSet = new Set<string>();
  const edges: [number, number][] = [];

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const ts = splits[i].sort((a, b) => a - b);
    for (let k = 0; k < ts.length - 1; k++) {
      if (ts[k + 1] - ts[k] < 1e-4) continue;
      const u = getNode(s.x1 + ts[k] * (s.x2 - s.x1), s.y1 + ts[k] * (s.y2 - s.y1));
      const v = getNode(s.x1 + ts[k + 1] * (s.x2 - s.x1), s.y1 + ts[k + 1] * (s.y2 - s.y1));
      if (u === v) continue;
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (edgeSet.has(key)) continue;
      edgeSet.add(key);
      edges.push([u, v]);
    }
  }

  return { nodes, edges };
}

/**
 * Extracts bounded polygonal faces from a pattern's segments using planar half-edge traversal.
 */
export function faces(segments: Segment[]): PatternFace[] {
  const { nodes, edges } = buildPlanarGraph(segments);
  if (edges.length < 3) return [];

  interface HalfEdge {
    id: number;
    from: number;
    to: number;
    angle: number;
    twin: number;
  }

  const halfEdges: HalfEdge[] = [];
  const outgoing: number[][] = nodes.map(() => []);

  for (const [u, v] of edges) {
    const a = nodes[u];
    const b = nodes[v];
    const id1 = halfEdges.length;
    const id2 = id1 + 1;
    halfEdges.push({ id: id1, from: u, to: v, angle: Math.atan2(b.y - a.y, b.x - a.x), twin: id2 });
    halfEdges.push({ id: id2, from: v, to: u, angle: Math.atan2(a.y - b.y, a.x - b.x), twin: id1 });
    outgoing[u].push(id1);
    outgoing[v].push(id2);
  }

  // Sort outgoing half-edges CCW by angle
  for (const list of outgoing) {
    list.sort((i, j) => halfEdges[i].angle - halfEdges[j].angle);
  }

  // Next half-edge around minimal interior face:
  // Arrive at v via (u -> v); twin is (v -> u). Take previous outgoing edge in CCW order (turn sharpest left/CW depending on y-down).
  const nextOf = new Int32Array(halfEdges.length).fill(-1);
  for (let v = 0; v < nodes.length; v++) {
    const list = outgoing[v];
    const m = list.length;
    for (let i = 0; i < m; i++) {
      const heOut = list[i];
      const twin = halfEdges[heOut].twin; // incoming edge into v
      const nextEdge = list[(i - 1 + m) % m];
      nextOf[twin] = nextEdge;
    }
  }

  const visited = new Uint8Array(halfEdges.length);
  const rawFaces: { points: Point[]; area: number; perim: number; center: Point; concave: boolean }[] = [];

  for (let start = 0; start < halfEdges.length; start++) {
    if (visited[start]) continue;
    const cycle: number[] = [];
    let cur = start;
    let guard = 0;
    while (!visited[cur] && cur !== -1 && guard < 120) {
      visited[cur] = 1;
      cycle.push(cur);
      cur = nextOf[cur];
      guard++;
    }
    if (cur !== start || cycle.length < 3 || cycle.length >= 64) continue;

    // Signed shoelace area (in screen coords y-down, positive area = CW interior face)
    const pts = cycle.map((id) => nodes[halfEdges[id].from]);
    let signed2 = 0;
    let perim = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      signed2 += p.x * q.y - q.x * p.y;
      perim += Math.hypot(q.x - p.x, q.y - p.y);
      cx += p.x;
      cy += p.y;
    }
    const area = signed2 / 2;
    if (area <= 8) continue; // discard unbounded outer face (negative area) and micro-slivers

    // Simplify collinear vertices (angle near 180 deg) so signatures match cleanly
    const clean: Point[] = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const curPt = pts[i];
      const next = pts[(i + 1) % pts.length];
      const v1x = curPt.x - prev.x;
      const v1y = curPt.y - prev.y;
      const v2x = next.x - curPt.x;
      const v2y = next.y - curPt.y;
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const dot = (v1x * v2x + v1y * v2y) / (l1 * l2);
      if (dot < 0.996) clean.push(curPt);
    }
    if (clean.length < 3) continue;

    // Detect concavity (star polygons have reflex vertices)
    let hasPos = false;
    let hasNeg = false;
    for (let i = 0; i < clean.length; i++) {
      const a = clean[i];
      const b = clean[(i + 1) % clean.length];
      const c = clean[(i + 2) % clean.length];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (cross > 0.5) hasPos = true;
      if (cross < -0.5) hasNeg = true;
    }

    rawFaces.push({
      points: clean,
      area,
      perim,
      center: { x: cx / pts.length, y: cy / pts.length },
      concave: hasPos && hasNeg,
    });
  }

  // Filter out any giant outer artifact and assign structural signatures
  if (rawFaces.length === 0) return [];
  const areas = rawFaces.map((f) => f.area).sort((a, b) => a - b);
  const median = areas[Math.floor(areas.length / 2)] || 1;
  const maxAllowed = median * 45;

  const result: PatternFace[] = [];
  let fid = 0;
  for (const f of rawFaces) {
    if (f.area > maxAllowed) continue;
    const sides = f.points.length;
    const areaBucket = Math.round(f.area / Math.max(4, median * 0.08));
    const perimBucket = Math.round(f.perim / Math.max(2, Math.sqrt(median) * 0.12));
    const kind: PatternFace['kind'] = f.concave
      ? sides >= 12
        ? 'star'
        : 'rosette'
      : sides >= 6
        ? 'polygon'
        : 'filler';
    const signature = `${kind}-${sides}-${areaBucket}-${perimBucket}`;
    result.push({
      id: `f${fid++}`,
      points: f.points,
      center: f.center,
      area: f.area,
      sides,
      signature,
      kind,
    });
  }
  return result;
}

/**
 * Generates over-under interlaced strapwork paths (الضفيرة) from pattern segments.
 * Traces straight-through strands across degree-4 crossings and 2-colors crossings so straps alternate over and under.
 */
export function weave(segments: Segment[], width: number): WeavePath[] {
  const { nodes, edges } = buildPlanarGraph(segments);
  if (edges.length === 0) return [];

  const w = Math.max(1.5, width);
  const adj: { edgeIdx: number; to: number; dx: number; dy: number }[][] = nodes.map(() => []);
  edges.forEach(([u, v], idx) => {
    const a = nodes[u];
    const b = nodes[v];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    adj[u].push({ edgeIdx: idx, to: v, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len });
    adj[v].push({ edgeIdx: idx, to: u, dx: (a.x - b.x) / len, dy: (a.y - b.y) / len });
  });

  // Pair opposite edges at degree-4 crossings (colinear continuation)
  interface Crossing {
    node: number;
    pairA: [number, number];
    pairB: [number, number];
    overPair: 0 | 1 | -1;
  }
  const crossings = new Map<number, Crossing>();
  const edgeToCrossings: number[][] = edges.map(() => []);

  for (let v = 0; v < nodes.length; v++) {
    const list = adj[v];
    if (list.length !== 4) continue;
    // Find best straight partner for list[0]
    let bestJ = 1;
    let bestDot = 2;
    for (let j = 1; j < 4; j++) {
      const dot = list[0].dx * list[j].dx + list[0].dy * list[j].dy;
      if (dot < bestDot) {
        bestDot = dot;
        bestJ = j;
      }
    }
    const others = [1, 2, 3].filter((j) => j !== bestJ);
    const pairA: [number, number] = [list[0].edgeIdx, list[bestJ].edgeIdx];
    const pairB: [number, number] = [list[others[0]].edgeIdx, list[others[1]].edgeIdx];
    crossings.set(v, { node: v, pairA, pairB, overPair: -1 });
    for (const e of [...pairA, ...pairB]) edgeToCrossings[e].push(v);
  }

  // BFS 2-coloring of crossings so every strand alternates over / under
  const edgeCrossChain = (edgeIdx: number, fromNode: number): { nextCrossing: number; entryEdge: number } | null => {
    let curEdge = edgeIdx;
    let prevNode = fromNode;
    for (let step = 0; step < 30; step++) {
      const [u, v] = edges[curEdge];
      const nextNode = u === prevNode ? v : u;
      if (crossings.has(nextNode)) return { nextCrossing: nextNode, entryEdge: curEdge };
      const list = adj[nextNode];
      if (list.length !== 2) return null;
      const other = list[0].edgeIdx === curEdge ? list[1].edgeIdx : list[0].edgeIdx;
      prevNode = nextNode;
      curEdge = other;
    }
    return null;
  };

  for (const startC of crossings.values()) {
    if (startC.overPair !== -1) continue;
    startC.overPair = 0;
    const queue = [startC.node];
    while (queue.length > 0) {
      const cid = queue.shift()!;
      const c = crossings.get(cid)!;
      const pairs: [number, number][] = [c.pairA, c.pairB];
      for (let pIdx = 0; pIdx < 2; pIdx++) {
        const isOverHere = c.overPair === pIdx;
        for (const eIdx of pairs[pIdx]) {
          const linked = edgeCrossChain(eIdx, cid);
          if (!linked) continue;
          const nb = crossings.get(linked.nextCrossing)!;
          if (nb.overPair !== -1) continue;
          const nbPairIdx: 0 | 1 = nb.pairA.includes(linked.entryEdge) ? 0 : 1;
          // Alternate: if this strand was OVER at cid, it should be UNDER at nb
          nb.overPair = isOverHere ? (nbPairIdx === 0 ? 1 : 0) : nbPairIdx;
          queue.push(nb.node);
        }
      }
    }
  }

  // Build base paths (continuous polylines or edge segments) + over-bridge segments at each crossing
  const paths: WeavePath[] = [];
  let pid = 0;

  // Base layer: all edges cleanly connected
  for (let i = 0; i < edges.length; i++) {
    const a = nodes[edges[i][0]];
    const b = nodes[edges[i][1]];
    const d = `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
    paths.push({ id: `wb${pid++}`, d, casingD: d, layer: 'base', strand: i, width: w });
  }

  // Over-bridge layer: crisp over-segment across each crossing with a short bridge length
  const bridgeLen = w * 1.45;
  for (const c of crossings.values()) {
    const center = nodes[c.node];
    const overPair = c.overPair === 1 ? c.pairB : c.pairA;
    const e1 = edges[overPair[0]];
    const e2 = edges[overPair[1]];
    const n1 = nodes[e1[0] === c.node ? e1[1] : e1[0]];
    const n2 = nodes[e2[0] === c.node ? e2[1] : e2[0]];
    const len1 = Math.hypot(n1.x - center.x, n1.y - center.y) || 1;
    const len2 = Math.hypot(n2.x - center.x, n2.y - center.y) || 1;
    const t1 = Math.min(0.48, bridgeLen / len1);
    const t2 = Math.min(0.48, bridgeLen / len2);
    const p1 = { x: center.x + (n1.x - center.x) * t1, y: center.y + (n1.y - center.y) * t1 };
    const p2 = { x: center.x + (n2.x - center.x) * t2, y: center.y + (n2.y - center.y) * t2 };
    const d = `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} L ${center.x.toFixed(2)} ${center.y.toFixed(2)} L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    // Slightly shorter casing so the dark border cleanly separates the over-strap from the under-strap
    const ct1 = Math.min(0.42, (bridgeLen * 0.85) / len1);
    const ct2 = Math.min(0.42, (bridgeLen * 0.85) / len2);
    const cp1 = { x: center.x + (n1.x - center.x) * ct1, y: center.y + (n1.y - center.y) * ct1 };
    const cp2 = { x: center.x + (n2.x - center.x) * ct2, y: center.y + (n2.y - center.y) * ct2 };
    const casingD = `M ${cp1.x.toFixed(2)} ${cp1.y.toFixed(2)} L ${center.x.toFixed(2)} ${center.y.toFixed(2)} L ${cp2.x.toFixed(2)} ${cp2.y.toFixed(2)}`;
    paths.push({ id: `wo${pid++}`, d, casingD, layer: 'over', strand: c.node, width: w });
  }

  return paths;
}

/**
 * Computes rotation centers and mirror axes for the tiling's symmetry overlay.
 */
export function symmetryFor(kind: TilingKind, polygons: Polygon[], w: number, h: number): SymmetryOverlay {
  const rotations: { x: number; y: number; fold: number }[] = [];
  for (const p of polygons) {
    if (p.center.x < 12 || p.center.x > w - 12 || p.center.y < 12 || p.center.y > h - 12) continue;
    const fold = p.sides === 12 ? 6 : p.sides === 8 ? 4 : p.sides;
    rotations.push({ x: p.center.x, y: p.center.y, fold });
  }

  const cx = w / 2;
  const cy = h / 2;
  const diag = Math.hypot(w, h);
  const meta = TILING_LIST.find((t) => t.id === kind);
  const axesCount = meta?.fold === 6 ? 6 : 4;
  const mirrors: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = 0; i < axesCount; i++) {
    const a = (i * Math.PI) / axesCount;
    mirrors.push({
      x1: cx - diag * Math.cos(a),
      y1: cy - diag * Math.sin(a),
      x2: cx + diag * Math.cos(a),
      y2: cy + diag * Math.sin(a),
    });
  }
  return { rotations, mirrors };
}

/**
 * Full pattern generator combining tiling, Hankin motifs, faces, and symmetry.
 */
export function patternFor(
  kind: TilingKind,
  w: number,
  h: number,
  size: number,
  angleDeg: number,
  offset = 0,
): PatternData {
  const polygons = tiling(kind, w, h, size);
  const segments: Segment[] = [];
  for (const poly of polygons) {
    segments.push(...motif(poly, angleDeg, offset));
  }
  const faceList = faces(segments);
  const symmetry = symmetryFor(kind, polygons, w, h);
  return {
    kind,
    width: w,
    height: h,
    size,
    angleDeg,
    offset,
    polygons,
    segments,
    faces: faceList,
    symmetry,
  };
}

export interface SvgExportOptions {
  lineStyle: LineStyle;
  bandWidth: number;
  palette: MaterialPalette;
  rotationDeg?: number;
  showPolygons?: boolean;
  showSymmetry?: boolean;
  coloringPage?: boolean;
  signatureColors?: Record<string, string>;
  faceColors?: Record<string, string>;
}

/**
 * Resolves the fill color of a face from user overrides or the active material palette.
 */
export function resolveFaceColor(
  face: PatternFace,
  palette: MaterialPalette,
  signatureOrder: string[],
  signatureColors: Record<string, string>,
  faceColors: Record<string, string>,
): string {
  if (faceColors[face.id]) return faceColors[face.id];
  if (signatureColors[face.signature]) return signatureColors[face.signature];
  const idx = Math.max(0, signatureOrder.indexOf(face.signature));
  return palette.fills[idx % palette.fills.length];
}

/**
 * Builds a deterministic sorted list of unique face signatures (largest area first).
 */
export function orderedSignatures(faceList: PatternFace[]): string[] {
  const map = new Map<string, number>();
  for (const f of faceList) {
    if (!map.has(f.signature)) map.set(f.signature, f.area);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([sig]) => sig);
}

/**
 * Exports a complete standalone SVG string for the pattern (or a black-outline colouring page).
 */
export function toSvg(pattern: PatternData, options: SvgExportOptions): string {
  const {
    lineStyle,
    bandWidth,
    palette,
    rotationDeg = 0,
    showPolygons = false,
    coloringPage = false,
    signatureColors = {},
    faceColors = {},
  } = options;
  const { width: w, height: h, segments, polygons, faces: faceList } = pattern;
  const bg = coloringPage ? '#ffffff' : palette.background;
  const stroke = coloringPage ? '#000000' : palette.stroke;
  const bandFill = coloringPage ? '#ffffff' : palette.bandFill;
  const sigOrder = orderedSignatures(faceList);

  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`);
  parts.push(`<defs><clipPath id="frame"><rect x="0" y="0" width="${w}" height="${h}" /></clipPath></defs>`);
  parts.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />`);
  parts.push(`<g clip-path="url(#frame)">`);
  parts.push(`<g transform="rotate(${rotationDeg} ${w / 2} ${h / 2})">`);

  // Faces
  if (!coloringPage) {
    for (const f of faceList) {
      const fill = resolveFaceColor(f, palette, sigOrder, signatureColors, faceColors);
      const pts = f.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      parts.push(`<polygon points="${pts}" fill="${fill}" stroke="none" />`);
    }
  }

  // Underlying construction polygons
  if (showPolygons) {
    for (const p of polygons) {
      const pts = p.vertices.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ');
      parts.push(`<polygon points="${pts}" fill="none" stroke="${stroke}" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="4 4" />`);
    }
  }

  // Pattern lines / bands / weave
  if (lineStyle === 'line') {
    const sw = coloringPage ? Math.max(1.8, bandWidth * 0.35) : Math.max(1.5, bandWidth * 0.35);
    for (const s of segments) {
      parts.push(`<line x1="${s.x1.toFixed(1)}" y1="${s.y1.toFixed(1)}" x2="${s.x2.toFixed(1)}" y2="${s.y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" />`);
    }
  } else if (lineStyle === 'band') {
    const outerW = bandWidth + 2.4;
    for (const s of segments) {
      parts.push(`<line x1="${s.x1.toFixed(1)}" y1="${s.y1.toFixed(1)}" x2="${s.x2.toFixed(1)}" y2="${s.y2.toFixed(1)}" stroke="${stroke}" stroke-width="${outerW.toFixed(2)}" stroke-linecap="round" />`);
    }
    for (const s of segments) {
      parts.push(`<line x1="${s.x1.toFixed(1)}" y1="${s.y1.toFixed(1)}" x2="${s.x2.toFixed(1)}" y2="${s.y2.toFixed(1)}" stroke="${bandFill}" stroke-width="${bandWidth.toFixed(2)}" stroke-linecap="round" />`);
    }
  } else {
    const woven = weave(segments, bandWidth);
    const outerW = bandWidth + 2.6;
    const base = woven.filter((p) => p.layer === 'base');
    const over = woven.filter((p) => p.layer === 'over');
    for (const p of base) {
      parts.push(`<path d="${p.d}" fill="none" stroke="${stroke}" stroke-width="${outerW.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" />`);
    }
    for (const p of base) {
      parts.push(`<path d="${p.d}" fill="none" stroke="${bandFill}" stroke-width="${bandWidth.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" />`);
    }
    for (const p of over) {
      parts.push(`<path d="${p.casingD}" fill="none" stroke="${stroke}" stroke-width="${(outerW + 0.6).toFixed(2)}" stroke-linecap="butt" stroke-linejoin="round" />`);
      parts.push(`<path d="${p.d}" fill="none" stroke="${bandFill}" stroke-width="${bandWidth.toFixed(2)}" stroke-linecap="butt" stroke-linejoin="round" />`);
    }
  }

  parts.push(`</g></g></svg>`);
  return parts.join('');
}

// --- Square Kufic (الخط الكوفي المربع) helpers ---

export interface KuficStarter {
  id: string;
  label: string;
  cols: number;
  rows: number;
  pattern: string[]; // '#' = filled, '.' = empty
}

/** Neutral everyday words in Square Kufic (no religious presets). */
export const KUFIC_STARTERS: readonly KuficStarter[] = [
  {
    id: 'fan',
    label: 'فن',
    cols: 15,
    rows: 11,
    pattern: [
      '...............',
      '..........#....',
      '...............',
      '.........###...',
      '.........#.#...',
      '.........###...',
      '...........#...',
      '...#.#.#####...',
      '...#...#.......',
      '...#####.......',
      '...............',
    ],
  },
  {
    id: 'ilm',
    label: 'علم',
    cols: 15,
    rows: 11,
    pattern: [
      '...............',
      '........#......',
      '........#......',
      '........#......',
      '........#......',
      '....###.#.###..',
      '....#.#.#.#....',
      '....#########..',
      '....#..........',
      '....#..........',
      '...............',
    ],
  },
  {
    id: 'amal',
    label: 'أمل',
    cols: 15,
    rows: 11,
    pattern: [
      '...............',
      '......#......#.',
      '......#........',
      '......#......#.',
      '......#......#.',
      '......#..###.#.',
      '......#..#.#.#.',
      '...#..######.#.',
      '...#..#........',
      '...####........',
      '...............',
    ],
  },
  {
    id: 'spiral',
    label: 'إطار كوفي متوازن',
    cols: 15,
    rows: 11,
    pattern: [
      '...............',
      '.#############.',
      '.#...........#.',
      '.#.#########.#.',
      '.#.#.......#.#.',
      '.#.#.#####.#.#.',
      '.#.#.#...#.#.#.',
      '.#.#.###.#.#.#.',
      '.#.#.....#.#.#.',
      '.#.#######.#.#.',
      '...............',
    ],
  },
];

export interface KuficIssue {
  r: number;
  c: number;
  kind: 'thick-block' | 'diagonal-touch';
}

export interface KuficReport {
  filled: number;
  ratioPct: number;
  thickBlocks: number;
  diagonalTouches: number;
  balanced: boolean;
  issues: KuficIssue[];
  summary: string;
}

/**
 * Checks Square Kufic balance: ideal strokes are 1 square thick separated by 1-square white channels,
 * avoiding heavy 2x2 solid blocks and ambiguous diagonal-only corners.
 */
export function analyzeKuficGrid(cells: boolean[], cols: number, rows: number): KuficReport {
  const at = (r: number, c: number) => (r >= 0 && r < rows && c >= 0 && c < cols ? cells[r * cols + c] : false);
  const filled = cells.filter(Boolean).length;
  const issues: KuficIssue[] = [];
  let thickBlocks = 0;
  let diagonalTouches = 0;

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = at(r, c);
      const b = at(r, c + 1);
      const d = at(r + 1, c);
      const e = at(r + 1, c + 1);
      if (a && b && d && e) {
        thickBlocks++;
        issues.push({ r, c, kind: 'thick-block' });
      } else if ((a && e && !b && !d) || (!a && !e && b && d)) {
        diagonalTouches++;
        issues.push({ r, c, kind: 'diagonal-touch' });
      }
    }
  }

  // Bounding-box fill ratio (ideally around 40% - 60% in balanced Square Kufic)
  let minR = rows;
  let maxR = -1;
  let minC = cols;
  let maxC = -1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (at(r, c)) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }
  const boxArea = maxR >= minR ? (maxR - minR + 1) * (maxC - minC + 1) : 0;
  const ratioPct = boxArea > 0 ? Math.round((filled / boxArea) * 100) : 0;
  const balanced = filled > 0 && thickBlocks === 0 && diagonalTouches === 0 && ratioPct >= 30 && ratioPct <= 68;

  let summary = 'اضغط على المربعات لبناء كلمة بالخط الكوفي المربع.';
  if (filled > 0) {
    if (balanced) {
      summary = 'توازن جيد بين السواد والبياض: سمك الخطوط موحّد والقنوات البيضاء واضحة.';
    } else if (thickBlocks > 0) {
      summary = `يوجد ${thickBlocks === 1 ? 'كتلة واحدة' : thickBlocks === 2 ? 'كتلتان' : `${thickBlocks} كتل`} بسمك مربعين؛ حافظ على سمك مربع واحد للخط والفراغ.`;
    } else if (diagonalTouches > 0) {
      summary = `يوجد ${diagonalTouches === 1 ? 'التقاء قطري واحد' : diagonalTouches === 2 ? 'التقاءان قطريان' : `${diagonalTouches} التقاءات قطرية`}؛ افصل الحروف بقناة بيضاء أو صلها بضلع مشترك.`;
    } else {
      summary = ratioPct < 30 ? 'الفراغ الأبيض واسع مقارنة بالخطوط؛ قرّب الأضلاع لتحقيق إيقاع 1:1.' : 'الكثافة السوداء مرتفعة؛ افتح قنوات بيضاء بعرض مربع واحد.';
    }
  }

  return { filled, ratioPct, thickBlocks, diagonalTouches, balanced, issues, summary };
}
