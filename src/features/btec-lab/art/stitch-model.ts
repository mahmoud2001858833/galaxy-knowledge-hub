/**
 * Pure cross-stitch (تطريز غرزة الإكس) data model, drawing ops, thread maths,
 * compact RLE encoding, image quantization, thread palette, and 12 geometric starter motifs.
 * Pure module: no React, no DOM, no @/ imports.
 */

import { distance, hexToRgb, isHex, type RGB } from './color';

export interface StitchGrid {
  cols: number;
  rows: number;
  cells: (string | null)[];
}

export type SymmetryMode = 'none' | 'horizontal' | 'vertical' | 'both' | 'rotate4' | 'diagonal';

export interface ThreadColor {
  hex: string;
  name: string;
  group: 'heritage' | 'full';
  symbol: string;
}

/**
 * Thread colours inspired by Levantine/Jordanian/Palestinian embroidery reds plus a full range.
 * Described purely as colours (ألوان) without commercial brand codes.
 */
export const THREAD_PALETTE: readonly ThreadColor[] = [
  { hex: '#9e1b24', name: 'أحمر قرمزي داكن', group: 'heritage', symbol: '●' },
  { hex: '#c82333', name: 'أحمر قاني', group: 'heritage', symbol: '▲' },
  { hex: '#6e1423', name: 'نبيذي عتيق', group: 'heritage', symbol: '■' },
  { hex: '#d9532f', name: 'برتقالي محروق', group: 'heritage', symbol: '◆' },
  { hex: '#e09f3e', name: 'أصفر ذهبي', group: 'heritage', symbol: '★' },
  { hex: '#4f6d3a', name: 'أخضر زيتوني', group: 'heritage', symbol: '✚' },
  { hex: '#1d4e56', name: 'أخضر بحري داكن', group: 'heritage', symbol: '▼' },
  { hex: '#1f3b73', name: 'أزرق نيلي', group: 'heritage', symbol: '◉' },
  { hex: '#6d2e5c', name: 'بنفسجي باذنجاني', group: 'heritage', symbol: '✖' },
  { hex: '#c45b78', name: 'وردي تراثي', group: 'heritage', symbol: '◈' },
  { hex: '#7a4b2a', name: 'بني ترابي', group: 'full', symbol: '⬟' },
  { hex: '#2a9d8f', name: 'فيروزي', group: 'full', symbol: '◩' },
  { hex: '#4a90c2', name: 'سماوي', group: 'full', symbol: '◐' },
  { hex: '#5c5552', name: 'رمادي فحمي', group: 'full', symbol: '⬡' },
  { hex: '#1a1715', name: 'أسود', group: 'heritage', symbol: '✦' },
  { hex: '#f4efe6', name: 'أبيض كريمي', group: 'heritage', symbol: '○' },
];

export const CLOTH_SWATCHES = [
  { id: 'linen', name: 'كتان كريمي', bg: '#efe7d6', weave: '#dfd4be' },
  { id: 'white', name: 'أبيض طبيعي', bg: '#f8f6f2', weave: '#e6e2da' },
  { id: 'sand', name: 'بيج رملي', bg: '#dec9a4', weave: '#ccb389' },
  { id: 'charcoal', name: 'أسود قماشي', bg: '#211f1d', weave: '#33302d' },
] as const;

export function symbolForColor(hex: string): string {
  const found = THREAD_PALETTE.find((t) => t.hex.toLowerCase() === hex.toLowerCase());
  if (found) return found.symbol;
  const fallback = ['●', '▲', '■', '◆', '★', '✚', '▼', '◉', '✖', '◈', '⬟', '○'];
  let hash = 0;
  for (let i = 0; i < hex.length; i++) hash = (hash * 31 + hex.charCodeAt(i)) >>> 0;
  return fallback[hash % fallback.length];
}

export function nameForColor(hex: string): string {
  const found = THREAD_PALETTE.find((t) => t.hex.toLowerCase() === hex.toLowerCase());
  return found ? found.name : hex;
}

export function createGrid(cols: number, rows: number, fill: string | null = null): StitchGrid {
  const c = Math.max(1, Math.round(cols));
  const r = Math.max(1, Math.round(rows));
  return { cols: c, rows: r, cells: Array.from({ length: c * r }, () => fill) };
}

export function cloneGrid(grid: StitchGrid): StitchGrid {
  return { cols: grid.cols, rows: grid.rows, cells: [...grid.cells] };
}

export function getCell(grid: StitchGrid, x: number, y: number): string | null {
  if (x < 0 || x >= grid.cols || y < 0 || y >= grid.rows) return null;
  return grid.cells[y * grid.cols + x];
}

export function setCell(grid: StitchGrid, x: number, y: number, color: string | null): StitchGrid {
  if (x < 0 || x >= grid.cols || y < 0 || y >= grid.rows) return grid;
  const idx = y * grid.cols + x;
  if (grid.cells[idx] === color) return grid;
  const next = cloneGrid(grid);
  next.cells[idx] = color;
  return next;
}

/**
 * Returns all coordinates symmetric to (x, y) under the chosen symmetry mode.
 */
export function symmetryCoords(
  x: number,
  y: number,
  cols: number,
  rows: number,
  mode: SymmetryMode,
): [number, number][] {
  const pts: [number, number][] = [[x, y]];
  const mx = cols - 1 - x;
  const my = rows - 1 - y;

  if (mode === 'horizontal') {
    pts.push([mx, y]);
  } else if (mode === 'vertical') {
    pts.push([x, my]);
  } else if (mode === 'both') {
    pts.push([mx, y], [x, my], [mx, my]);
  } else if (mode === 'diagonal') {
    pts.push([y, x]);
  } else if (mode === 'rotate4') {
    const cx = (cols - 1) / 2;
    const cy = (rows - 1) / 2;
    const dx = x - cx;
    const dy = y - cy;
    pts.push(
      [Math.round(cx - dy), Math.round(cy + dx)],
      [Math.round(cx - dx), Math.round(cy - dy)],
      [Math.round(cx + dy), Math.round(cy - dx)],
    );
  }

  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const [px, py] of pts) {
    if (px < 0 || px >= cols || py < 0 || py >= rows) continue;
    const k = `${px},${py}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([px, py]);
  }
  return out;
}

/**
 * Mirrors or rotates existing stitches across the grid according to `mode`.
 */
export function symmetrize(grid: StitchGrid, mode: SymmetryMode): StitchGrid {
  if (mode === 'none') return cloneGrid(grid);
  const out = cloneGrid(grid);
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const col = grid.cells[y * grid.cols + x];
      if (!col) continue;
      for (const [tx, ty] of symmetryCoords(x, y, grid.cols, grid.rows, mode)) {
        if (out.cells[ty * out.cols + tx] === null) {
          out.cells[ty * out.cols + tx] = col;
        }
      }
    }
  }
  return out;
}

/**
 * Bresenham integer line drawing.
 */
export function drawLine(
  grid: StitchGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string | null,
): StitchGrid {
  const out = cloneGrid(grid);
  let cx = Math.round(x0);
  let cy = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - cx);
  const dy = Math.abs(ty - cy);
  const sx = cx < tx ? 1 : -1;
  const sy = cy < ty ? 1 : -1;
  let err = dx - dy;

  for (;;) {
    if (cx >= 0 && cx < out.cols && cy >= 0 && cy < out.rows) {
      out.cells[cy * out.cols + cx] = color;
    }
    if (cx === tx && cy === ty) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return out;
}

export function drawRect(
  grid: StitchGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string | null,
  filled = false,
): StitchGrid {
  const out = cloneGrid(grid);
  const minX = Math.max(0, Math.min(Math.round(x0), Math.round(x1)));
  const maxX = Math.min(out.cols - 1, Math.max(Math.round(x0), Math.round(x1)));
  const minY = Math.max(0, Math.min(Math.round(y0), Math.round(y1)));
  const maxY = Math.min(out.rows - 1, Math.max(Math.round(y0), Math.round(y1)));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (filled || x === minX || x === maxX || y === minY || y === maxY) {
        out.cells[y * out.cols + x] = color;
      }
    }
  }
  return out;
}

export function shiftGrid(grid: StitchGrid, dx: number, dy: number): StitchGrid {
  const out = createGrid(grid.cols, grid.rows, null);
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < grid.cols && ny >= 0 && ny < grid.rows) {
        out.cells[ny * grid.cols + nx] = grid.cells[y * grid.cols + x];
      }
    }
  }
  return out;
}

/**
 * 4-connected iterative flood fill.
 */
export function floodFill(
  grid: StitchGrid,
  x: number,
  y: number,
  color: string | null,
): StitchGrid {
  const sx = Math.round(x);
  const sy = Math.round(y);
  if (sx < 0 || sx >= grid.cols || sy < 0 || sy >= grid.rows) return cloneGrid(grid);
  const target = grid.cells[sy * grid.cols + sx];
  if (target === color) return cloneGrid(grid);

  const out = cloneGrid(grid);
  const stack: [number, number][] = [[sx, sy]];
  const visited = new Uint8Array(grid.cols * grid.rows);

  while (stack.length > 0) {
    const [cx, cy] = stack.pop()!;
    const idx = cy * out.cols + cx;
    if (visited[idx]) continue;
    if (out.cells[idx] !== target) continue;
    visited[idx] = 1;
    out.cells[idx] = color;
    if (cx > 0) stack.push([cx - 1, cy]);
    if (cx + 1 < out.cols) stack.push([cx + 1, cy]);
    if (cy > 0) stack.push([cx, cy - 1]);
    if (cy + 1 < out.rows) stack.push([cx, cy + 1]);
  }
  return out;
}

/**
 * Counts stitches per colour, sorted from most used to least used.
 */
export function count(grid: StitchGrid): { color: string; stitches: number }[] {
  const map = new Map<string, number>();
  for (const c of grid.cells) {
    if (!c) continue;
    map.set(c, (map.get(c) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([color, stitches]) => ({ color, stitches }))
    .sort((a, b) => b.stitches - a.stitches);
}

/**
 * Estimated single-strand embroidery thread length in metres.
 * Formula: L = stitches * strands * (2*sqrt(2) + 2) * (0.0254 / clothCount) * 1.25
 * (two front diagonals + two back legs per X stitch, plus 25% allowance for knots, fabric depth, and jumps).
 */
export function threadLength(stitches: number, clothCount: number, strands: number): number {
  if (stitches <= 0 || clothCount <= 0 || strands <= 0) return 0;
  const cellMetres = 0.0254 / clothCount;
  const perStitchSingleStrand = cellMetres * (2 * Math.SQRT2 + 2) * 1.25;
  return stitches * strands * perStitchSingleStrand;
}

/**
 * Finished embroidered dimensions in centimetres for a cloth count (stitches per inch).
 */
export function finishedSize(
  cols: number,
  rows: number,
  clothCount: number,
): { width: number; height: number; w: number; h: number } {
  const safeCount = Math.max(1, clothCount);
  const width = (cols / safeCount) * 2.54;
  const height = (rows / safeCount) * 2.54;
  return { width, height, w: width, h: height };
}

/**
 * Crops the tight bounding box of non-empty stitches from a grid.
 */
export function trimMotif(grid: StitchGrid): StitchGrid {
  let minX = grid.cols;
  let maxX = -1;
  let minY = grid.rows;
  let maxY = -1;
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      if (grid.cells[y * grid.cols + x]) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  if (maxX < minX) return createGrid(1, 1, null);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = createGrid(w, h, null);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out.cells[y * w + x] = grid.cells[(minY + y) * grid.cols + (minX + x)];
    }
  }
  return out;
}

export function stampGrid(dest: StitchGrid, src: StitchGrid, ox: number, oy: number): StitchGrid {
  const out = cloneGrid(dest);
  for (let y = 0; y < src.rows; y++) {
    for (let x = 0; x < src.cols; x++) {
      const col = src.cells[y * src.cols + x];
      if (!col) continue;
      const dx = ox + x;
      const dy = oy + y;
      if (dx >= 0 && dx < out.cols && dy >= 0 && dy < out.rows) {
        out.cells[dy * out.cols + dx] = col;
      }
    }
  }
  return out;
}

export function rotateGrid90(grid: StitchGrid): StitchGrid {
  const out = createGrid(grid.rows, grid.cols, null);
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      out.cells[x * out.cols + (grid.rows - 1 - y)] = grid.cells[y * grid.cols + x];
    }
  }
  return out;
}

/**
 * Repeats a motif horizontally `times` times with `gap` empty columns between copies.
 */
export function repeatBand(motif: StitchGrid, times: number, gap: number): StitchGrid {
  const n = Math.max(1, Math.round(times));
  const g = Math.max(0, Math.round(gap));
  const totalCols = motif.cols * n + g * (n - 1);
  let out = createGrid(totalCols, motif.rows, null);
  for (let i = 0; i < n; i++) {
    out = stampGrid(out, motif, i * (motif.cols + g), 0);
  }
  return out;
}

/**
 * Builds a rectangular embroidered frame with repeated border strips and rotated corner motifs.
 */
export function buildBorderFrame(
  motif: StitchGrid,
  innerCols: number,
  innerRows: number,
  gap = 1,
): StitchGrid {
  const m = trimMotif(motif);
  const bw = Math.max(m.cols, m.rows);
  const totalCols = Math.min(64, Math.max(bw * 2 + 4, innerCols + bw * 2));
  const totalRows = Math.min(64, Math.max(bw * 2 + 4, innerRows + bw * 2));
  let out = createGrid(totalCols, totalRows, null);

  const stepH = m.cols + Math.max(0, gap);
  const stepV = m.cols + Math.max(0, gap);
  const mRot90 = rotateGrid90(m);
  const mRot180 = rotateGrid90(mRot90);
  const mRot270 = rotateGrid90(mRot180);

  // Four corners
  out = stampGrid(out, m, 0, 0);
  out = stampGrid(out, mRot90, totalCols - mRot90.cols, 0);
  out = stampGrid(out, mRot180, totalCols - mRot180.cols, totalRows - mRot180.rows);
  out = stampGrid(out, mRot270, 0, totalRows - mRot270.rows);

  // Top & bottom edges
  for (let x = bw + gap; x + m.cols <= totalCols - bw; x += stepH) {
    out = stampGrid(out, m, x, 0);
    out = stampGrid(out, mRot180, x, totalRows - mRot180.rows);
  }
  // Left & right edges
  for (let y = bw + gap; y + mRot90.rows <= totalRows - bw; y += stepV) {
    out = stampGrid(out, mRot270, 0, y);
    out = stampGrid(out, mRot90, totalCols - mRot90.cols, y);
  }

  return out;
}

/**
 * Compact RLE encoding for localStorage persistence.
 */
export function encode(grid: StitchGrid): string {
  const palette: string[] = [];
  const palMap = new Map<string, number>();
  const getIdx = (c: string | null): number => {
    if (!c) return 0;
    let idx = palMap.get(c);
    if (idx === undefined) {
      idx = palette.length + 1;
      palette.push(c);
      palMap.set(c, idx);
    }
    return idx;
  };

  const runs: string[] = [];
  let prev = -1;
  let runLen = 0;
  for (let i = 0; i < grid.cells.length; i++) {
    const idx = getIdx(grid.cells[i]);
    if (idx === prev) {
      runLen++;
    } else {
      if (runLen > 0) runs.push(runLen === 1 ? `${prev}` : `${prev}*${runLen}`);
      prev = idx;
      runLen = 1;
    }
  }
  if (runLen > 0) runs.push(runLen === 1 ? `${prev}` : `${prev}*${runLen}`);
  return `v1|${grid.cols}|${grid.rows}|${palette.join(',')}|${runs.join(';')}`;
}

export function decode(raw: string): StitchGrid | null {
  if (typeof raw !== 'string' || !raw.startsWith('v1|')) return null;
  const parts = raw.split('|');
  if (parts.length !== 5) return null;
  const cols = Number(parts[1]);
  const rows = Number(parts[2]);
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1 || cols > 128 || rows > 128) {
    return null;
  }
  const palette = parts[3] ? parts[3].split(',').filter(isHex) : [];
  const cells: (string | null)[] = [];
  const tokens = parts[4] ? parts[4].split(';') : [];
  for (const tok of tokens) {
    if (!tok) continue;
    const [idStr, lenStr] = tok.split('*');
    const id = Number(idStr);
    const len = lenStr ? Number(lenStr) : 1;
    if (!Number.isInteger(id) || !Number.isInteger(len) || len < 1 || len > cols * rows) return null;
    const col = id === 0 ? null : palette[id - 1] ?? null;
    for (let k = 0; k < len && cells.length < cols * rows; k++) cells.push(col);
  }
  while (cells.length < cols * rows) cells.push(null);
  return { cols, rows, cells: cells.slice(0, cols * rows) };
}

/**
 * Converts RGBA pixels (w x h) into a StitchGrid using perceptual OKLab nearest colour from `colors`.
 */
export function fromImage(
  pixels: Uint8ClampedArray | number[],
  w: number,
  h: number,
  colors: string[],
): StitchGrid {
  const cols = Math.max(1, Math.round(w));
  const rows = Math.max(1, Math.round(h));
  const valid = colors
    .map((hex) => ({ hex, rgb: hexToRgb(hex) }))
    .filter((entry): entry is { hex: string; rgb: RGB } => entry.rgb !== null);

  const out = createGrid(cols, rows, null);
  if (valid.length === 0) return out;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const off = (y * cols + x) * 4;
      const a = pixels[off + 3] ?? 255;
      if (a < 128) {
        out.cells[y * cols + x] = null;
        continue;
      }
      const px: RGB = [pixels[off] ?? 0, pixels[off + 1] ?? 0, pixels[off + 2] ?? 0];
      let bestHex = valid[0].hex;
      let bestDist = Infinity;
      for (const entry of valid) {
        const d = distance(px, entry.rgb);
        if (d < bestDist) {
          bestDist = d;
          bestHex = entry.hex;
        }
      }
      out.cells[y * cols + x] = bestHex;
    }
  }
  return out;
}

// --- 12 original starter motifs built from simple geometry ---

export interface StarterMotif {
  id: string;
  name: string;
  en: string;
  grid: StitchGrid;
}

function parseAsciiMotif(lines: string[], legend: Record<string, string>): StitchGrid {
  const rows = lines.length;
  const cols = Math.max(...lines.map((l) => l.length));
  const cells: (string | null)[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = lines[r][c] ?? '.';
      cells.push(legend[ch] ?? null);
    }
  }
  return { cols, rows, cells };
}

const R1 = '#9e1b24'; // crimson red
const R2 = '#c82333'; // bright red
const G1 = '#4f6d3a'; // olive green
const Y1 = '#e09f3e'; // gold yellow
const B1 = '#1f3b73'; // indigo
const K1 = '#1a1715'; // black
const O1 = '#d9532f'; // burnt orange
const P1 = '#6d2e5c'; // plum

export const STARTER_MOTIFS: readonly StarterMotif[] = [
  {
    id: 'star8',
    name: 'نجمة ثمانية',
    en: 'Eight-Pointed Star',
    grid: parseAsciiMotif(
      [
        '.....R.....',
        '....RRR....',
        '..R..R..R..',
        '..RRRRRRR..',
        '.RRRRYRRRR.',
        'RRRRYYYRRRR',
        '.RRRRYRRRR.',
        '..RRRRRRR..',
        '..R..R..R..',
        '....RRR....',
        '.....R.....',
      ],
      { R: R1, Y: Y1 },
    ),
  },
  {
    id: 'cypress',
    name: 'شجرة سرو',
    en: 'Cypress Tree',
    grid: parseAsciiMotif(
      [
        '....G....',
        '...GGG...',
        '...GRG...',
        '..GGGGG..',
        '..GGRGG..',
        '.GGGGGGG.',
        '.GGGRGGG.',
        '..GGGGG..',
        '...GGG...',
        '....K....',
        '...KKK...',
      ],
      { G: G1, R: R2, K: K1 },
    ),
  },
  {
    id: 'flower',
    name: 'زهرة',
    en: 'Flower',
    grid: parseAsciiMotif(
      [
        '...RRR...',
        '..RRORR..',
        '...RRR...',
        'RRR.Y.RRR',
        'RORYYYROR',
        'RRR.Y.RRR',
        '...RRR...',
        '..G.G.G..',
        '...GGG...',
        '....G....',
      ],
      { R: R2, O: O1, Y: Y1, G: G1 },
    ),
  },
  {
    id: 'triangles',
    name: 'مثلثات متقابلة',
    en: 'Opposing Triangles',
    grid: parseAsciiMotif(
      [
        'RRRRRRRRR',
        '.RRRRRRR.',
        '..RRRRR..',
        '...RRR...',
        '....Y....',
        '...BBB...',
        '..BBBBB..',
        '.BBBBBBB.',
        'BBBBBBBBB',
      ],
      { R: R1, Y: Y1, B: B1 },
    ),
  },
  {
    id: 'diamond',
    name: 'معيّن متدرج',
    en: 'Stepped Diamond',
    grid: parseAsciiMotif(
      [
        '.....R.....',
        '....RRR....',
        '...RR.RR...',
        '..RR.Y.RR..',
        '.RR.YYY.RR.',
        'RR.YYBYY.RR',
        '.RR.YYY.RR.',
        '..RR.Y.RR..',
        '...RR.RR...',
        '....RRR....',
        '.....R.....',
      ],
      { R: R1, Y: Y1, B: B1 },
    ),
  },
  {
    id: 'olive',
    name: 'غصن زيتون',
    en: 'Olive Branch',
    grid: parseAsciiMotif(
      [
        '.......GG..',
        '......GGG..',
        '...GG..G...',
        '..GGG.G....',
        '...G.G.GG..',
        '....G.GGG..',
        '..GG.G.....',
        '.GGGG......',
        '...G.......',
        '..G........',
      ],
      { G: G1 },
    ),
  },
  {
    id: 'wave',
    name: 'موجة متصلة',
    en: 'Continuous Wave',
    grid: parseAsciiMotif(
      [
        '..BBB......BBB..',
        '.B...B....B...B.',
        'B..Y..B..B..Y..B',
        '.......BB.......',
      ],
      { B: B1, Y: Y1 },
    ),
  },
  {
    id: 'bird',
    name: 'طائر صغير',
    en: 'Small Bird',
    grid: parseAsciiMotif(
      [
        '......RRR..',
        '.....RRKRY.',
        '....RRRR...',
        '.RR.RRRR...',
        'RRRRRRRR...',
        '.RRRRRR....',
        '...RR......',
        '..K..K.....',
      ],
      { R: R1, K: K1, Y: Y1 },
    ),
  },
  {
    id: 'arch',
    name: 'قوس هندسي',
    en: 'Geometric Arch',
    grid: parseAsciiMotif(
      [
        '...RRRRR...',
        '..RR...RR..',
        '.RR..Y..RR.',
        'RR..YYY..RR',
        'RR...Y...RR',
        'RR.......RR',
        'RR..BBB..RR',
        'RR..BBB..RR',
        'RRRRRRRRRRR',
      ],
      { R: R1, Y: Y1, B: B1 },
    ),
  },
  {
    id: 'chain',
    name: 'سلسلة مربعات',
    en: 'Square Chain',
    grid: parseAsciiMotif(
      [
        'RRRR...RRRR...RRRR',
        'R..R...R..R...R..R',
        'R..RRRRR..RRRRR..R',
        'RRRR...RRRR...RRRR',
      ],
      { R: R1 },
    ),
  },
  {
    id: 'wheat',
    name: 'سنبلة قمح',
    en: 'Wheat Stalk',
    grid: parseAsciiMotif(
      [
        '...Y...',
        '..YYY..',
        '.YY.YY.',
        '..YYY..',
        '.YY.YY.',
        '..YYY..',
        '.YY.YY.',
        '...G...',
        '..GGG..',
        '...G...',
        '...G...',
      ],
      { Y: Y1, G: G1 },
    ),
  },
  {
    id: 'rosette4',
    name: 'وردة رباعية',
    en: 'Four-Petal Rosette',
    grid: parseAsciiMotif(
      [
        '....PPP....',
        '...PPRPP...',
        '....PPP....',
        '.PP..Y..PP.',
        'PRPPYYYPPPR',
        '.PP..Y..PP.',
        '....PPP....',
        '...PPRPP...',
        '....PPP....',
      ],
      { P: P1, R: R2, Y: Y1 },
    ),
  },
];
