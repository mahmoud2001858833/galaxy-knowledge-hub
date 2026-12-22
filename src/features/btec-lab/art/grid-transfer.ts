/**
 * Pure grid-transfer calculations, column labelling, pixel filters (grey, posterise, Sobel),
 * sight-size proportion measuring, and empty printable grid SVG generation.
 * No React, no DOM, no `@/` imports.
 */

export interface PaperSize {
  id: 'A5' | 'A4' | 'A3' | 'A2' | 'custom';
  label: string;
  wMm: number;
  hMm: number;
}

export const paperSizes: readonly PaperSize[] = [
  { id: 'A5', label: 'A5 (14.8×21 سم)', wMm: 148, hMm: 210 },
  { id: 'A4', label: 'A4 (21×29.7 سم)', wMm: 210, hMm: 297 },
  { id: 'A3', label: 'A3 (29.7×42 سم)', wMm: 297, hMm: 420 },
  { id: 'A2', label: 'A2 (42×59.4 سم)', wMm: 420, hMm: 594 },
  { id: 'custom', label: 'مقاس مخصّص (سم)', wMm: 300, hMm: 400 },
] as const;

export interface GridPlanInput {
  imageW: number;
  imageH: number;
  paperW: number;
  paperH: number;
  margin: number;
  cells: number;
}

export interface GridPlan {
  cellMm: number;
  cols: number;
  rows: number;
  drawW: number;
  drawH: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

/**
 * Computes a square-cell transfer grid fitting an image of `imageW × imageH`
 * inside paper `paperW × paperH` (mm) with uniform `margin` (mm).
 * `cells` sets the number of columns across the drawing width.
 */
export function gridPlan({
  imageW,
  imageH,
  paperW,
  paperH,
  margin,
  cells,
}: GridPlanInput): GridPlan {
  const safeImgW = Math.max(1, Number.isFinite(imageW) ? imageW : 100);
  const safeImgH = Math.max(1, Number.isFinite(imageH) ? imageH : 100);
  const safePaperW = Math.max(20, Number.isFinite(paperW) ? paperW : 210);
  const safePaperH = Math.max(20, Number.isFinite(paperH) ? paperH : 297);
  const safeMargin = Math.max(0, Math.min(margin, Math.min(safePaperW, safePaperH) * 0.4));

  const usableW = Math.max(10, safePaperW - 2 * safeMargin);
  const usableH = Math.max(10, safePaperH - 2 * safeMargin);
  const cols = Math.max(1, Math.min(50, Math.round(Number.isFinite(cells) ? cells : 8)));

  const scale = Math.min(usableW / safeImgW, usableH / safeImgH);
  const drawW = safeImgW * scale;
  const drawH = safeImgH * scale;
  const cellMm = drawW / cols;
  const rows = Math.max(1, Math.ceil((drawH - 1e-6) / cellMm));
  const offsetX = (safePaperW - drawW) / 2;
  const offsetY = (safePaperH - drawH) / 2;

  return {
    cellMm,
    cols,
    rows,
    drawW,
    drawH,
    offsetX,
    offsetY,
    scale,
  };
}

/**
 * Generates spreadsheet-style column labels: A..Z, AA..AZ, BA...
 */
export function labels(cols: number): string[] {
  const count = Math.max(0, Math.floor(Number.isFinite(cols) ? cols : 0));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let n = i;
    let s = '';
    while (n >= 0) {
      s = String.fromCharCode(65 + (n % 26)) + s;
      n = Math.floor(n / 26) - 1;
    }
    out.push(s);
  }
  return out;
}

export type GridViewMode = 'original' | 'grey' | 'poster' | 'sobel';

export interface PixelFilterOpts {
  view: GridViewMode;
  levels: number; // 3..7 for poster
  brightness: number; // -50..50
  contrast: number; // -50..50
}

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/**
 * Applies brightness, contrast, and view mode (original / grey / posterised 3–7 values / Sobel edges)
 * to RGBA pixel data, returning a new Uint8ClampedArray.
 */
export function processPixels(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: PixelFilterOpts,
): Uint8ClampedArray {
  const n = w * h;
  const out = new Uint8ClampedArray(src.length);
  const bShift = (opts.brightness / 50) * 90;
  const cFactor = Math.pow((opts.contrast + 60) / 60, 1.45);
  const levels = Math.max(3, Math.min(7, Math.round(opts.levels)));

  const adjust = (v: number) => clamp255((v - 128) * cFactor + 128 + bShift);

  if (opts.view === 'sobel') {
    const lum = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      const r = adjust(src[p]);
      const g = adjust(src[p + 1]);
      const b = adjust(src[p + 2]);
      lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const p = idx * 4;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
          out[p] = 248;
          out[p + 1] = 248;
          out[p + 2] = 248;
          out[p + 3] = src[p + 3];
          continue;
        }
        const tl = lum[(y - 1) * w + (x - 1)];
        const tc = lum[(y - 1) * w + x];
        const tr = lum[(y - 1) * w + (x + 1)];
        const ml = lum[y * w + (x - 1)];
        const mr = lum[y * w + (x + 1)];
        const bl = lum[(y + 1) * w + (x - 1)];
        const bc = lum[(y + 1) * w + x];
        const br = lum[(y + 1) * w + (x + 1)];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.min(255, Math.hypot(gx, gy) * 0.9);
        const ink = clamp255(250 - mag);
        out[p] = ink;
        out[p + 1] = ink;
        out[p + 2] = ink;
        out[p + 3] = src[p + 3];
      }
    }
    return out;
  }

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = adjust(src[p]);
    const g = adjust(src[p + 1]);
    const b = adjust(src[p + 2]);
    if (opts.view === 'original') {
      out[p] = r;
      out[p + 1] = g;
      out[p + 2] = b;
    } else {
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const val =
        opts.view === 'poster'
          ? Math.round((y / 255) * (levels - 1)) * (255 / (levels - 1))
          : y;
      out[p] = val;
      out[p + 1] = val;
      out[p + 2] = val;
    }
    out[p + 3] = src[p + 3];
  }
  return out;
}

export interface MeasureSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Computes sight-size lengths and proportion between two reference lines. */
export function sightSizeRatio(
  a: MeasureSegment,
  b: MeasureSegment,
): { lenA: number; lenB: number; ratioAtoB: number; ratioBtoA: number; percent: number } {
  const lenA = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
  const lenB = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
  const ratioAtoB = lenB > 1e-6 ? lenA / lenB : 0;
  const ratioBtoA = lenA > 1e-6 ? lenB / lenA : 0;
  const percent = lenB > 1e-6 ? (lenA / lenB) * 100 : 0;
  return { lenA, lenB, ratioAtoB, ratioBtoA, percent };
}

/** Enlarge / scale calculator between source dimensions (cm) and target paper (cm). */
export function enlargeRatio(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { scale: number; percent: number; fitW: number; fitH: number } {
  const sw = Math.max(0.1, srcW);
  const sh = Math.max(0.1, srcH);
  const dw = Math.max(0.1, dstW);
  const dh = Math.max(0.1, dstH);
  const scale = Math.min(dw / sw, dh / sh);
  return {
    scale,
    percent: scale * 100,
    fitW: sw * scale,
    fitH: sh * scale,
  };
}

/** Artwork colours for grid overlay & sample still-life study (kept in pure TS). */
export const GRID_ART_COLORS = {
  gridLight: '#ffffff',
  gridDark: '#111827',
  gridAccent: '#e11d48',
  gridCyan: '#0284c7',
  lineA: '#0ea5e9',
  lineB: '#f59e0b',
  sampleBgTop: '#e8dfd1',
  sampleBgBottom: '#b8a994',
  sampleTable: '#7f6750',
  sampleTableShadow: '#493728',
  sampleVaseLight: '#d99b66',
  sampleVaseMid: '#a5562c',
  sampleVaseDark: '#4d2210',
  sampleFruitLight: '#e9c46a',
  sampleFruitDark: '#9e6b21',
  sampleLeaf: '#3f6239',
  printPaper: '#ffffff',
  printInk: '#1f2937',
  printMuted: '#6b7280',
  printDiag: '#cbd5e1',
} as const;

export type GridColorId = 'gridDark' | 'gridLight' | 'gridAccent' | 'gridCyan';

/** Builds a crisp print-ready SVG string (in exact millimetres) of an empty matching paper grid. */
export function emptyGridSvg(
  plan: GridPlan,
  paperW: number,
  paperH: number,
  diagonals: boolean,
): string {
  const colNames = labels(plan.cols);
  const lines: string[] = [];
  const x0 = plan.offsetX;
  const y0 = plan.offsetY;
  const w = plan.drawW;
  const h = plan.drawH;

  // Outer border & drawing frame
  lines.push(
    `<rect x="0" y="0" width="${paperW}" height="${paperH}" fill="${GRID_ART_COLORS.printPaper}"/>`,
  );
  lines.push(
    `<rect x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="none" stroke="${GRID_ART_COLORS.printInk}" stroke-width="0.45"/>`,
  );

  // Optional cell diagonals
  if (diagonals) {
    for (let r = 0; r < plan.rows; r++) {
      const cy1 = y0 + r * plan.cellMm;
      const cy2 = Math.min(y0 + h, cy1 + plan.cellMm);
      for (let c = 0; c < plan.cols; c++) {
        const cx1 = x0 + c * plan.cellMm;
        const cx2 = Math.min(x0 + w, cx1 + plan.cellMm);
        lines.push(
          `<line x1="${cx1.toFixed(2)}" y1="${cy1.toFixed(2)}" x2="${cx2.toFixed(2)}" y2="${cy2.toFixed(2)}" stroke="${GRID_ART_COLORS.printDiag}" stroke-width="0.2" stroke-dasharray="1.2 1.2"/>`,
          `<line x1="${cx2.toFixed(2)}" y1="${cy1.toFixed(2)}" x2="${cx1.toFixed(2)}" y2="${cy2.toFixed(2)}" stroke="${GRID_ART_COLORS.printDiag}" stroke-width="0.2" stroke-dasharray="1.2 1.2"/>`,
        );
      }
    }
  }

  // Vertical grid lines & column labels
  for (let c = 0; c <= plan.cols; c++) {
    const x = x0 + c * plan.cellMm;
    if (c > 0 && c < plan.cols) {
      lines.push(
        `<line x1="${x.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x.toFixed(2)}" y2="${(y0 + h).toFixed(2)}" stroke="${GRID_ART_COLORS.printInk}" stroke-width="0.25"/>`,
      );
    }
    if (c < plan.cols) {
      const lx = x + plan.cellMm / 2;
      lines.push(
        `<text x="${lx.toFixed(2)}" y="${Math.max(4, y0 - 2).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-size="3.2" fill="${GRID_ART_COLORS.printMuted}">${colNames[c]}</text>`,
      );
    }
  }

  // Horizontal grid lines & row labels
  for (let r = 0; r <= plan.rows; r++) {
    const y = Math.min(y0 + h, y0 + r * plan.cellMm);
    if (r > 0 && r < plan.rows) {
      lines.push(
        `<line x1="${x0.toFixed(2)}" y1="${y.toFixed(2)}" x2="${(x0 + w).toFixed(2)}" y2="${y.toFixed(2)}" stroke="${GRID_ART_COLORS.printInk}" stroke-width="0.25"/>`,
      );
    }
    if (r < plan.rows) {
      const ly = y + Math.min(plan.cellMm, y0 + h - y) / 2 + 1.1;
      lines.push(
        `<text x="${Math.max(3, x0 - 2.5).toFixed(2)}" y="${ly.toFixed(2)}" text-anchor="end" font-family="sans-serif" font-size="3.2" fill="${GRID_ART_COLORS.printMuted}">${r + 1}</text>`,
      );
    }
  }

  // Footer measurement note in mm
  const metaY = Math.min(paperH - 2.5, y0 + h + 5.5);
  lines.push(
    `<text x="${(paperW / 2).toFixed(2)}" y="${metaY.toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-size="3" fill="${GRID_ART_COLORS.printMuted}">${plan.cols} x ${plan.rows} | Cell: ${plan.cellMm.toFixed(1)} mm (${(plan.cellMm / 10).toFixed(2)} cm) | Area: ${w.toFixed(0)} x ${h.toFixed(0)} mm</text>`,
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${paperW}mm" height="${paperH}mm" viewBox="0 0 ${paperW} ${paperH}">${lines.join('')}</svg>`;
}
