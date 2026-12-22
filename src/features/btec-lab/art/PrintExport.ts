import { canvasToPng } from '../shared/download';
import { hexToRgb, type RGB } from './color';
import {
  CMYK_PLATES,
  cmykGrayChannels,
  dither,
  halftone,
  linocutThreshold,
  multiplyRgb,
  pixelsToGray,
  separate,
  type HalftoneDot,
  type HalftoneShape,
} from './print-separate';

export interface ScreenInkLayer {
  id: string;
  hex: string;
  visible: boolean;
}

export interface ScreenRenderOpts {
  inks: ScreenInkLayer[];
  soloId: string | null;
  misregistration: number;
  overprint: boolean;
  paperHex: string;
}

export interface HalftoneRenderOpts {
  cmykMode: boolean;
  cell: number;
  angle: number;
  shape: HalftoneShape;
  singleInkHex: string;
  cmykVisible: Record<'c' | 'm' | 'y' | 'k', boolean>;
}

export interface LinocutRenderOpts {
  threshold: number;
  invert: boolean;
  mirror: boolean;
  inkHex: string;
  paperHex: string;
}

export interface DitherRenderOpts {
  contrast: number;
  brightness: number;
  inkHex: string;
  paperHex: string;
}

const clampByte = (n: number) => Math.min(255, Math.max(0, Math.round(n)));

/** Render screen-printing composite (or single layer / black film positive) onto a 2D canvas. */
export function renderScreenToCanvas(
  canvas: HTMLCanvasElement,
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: ScreenRenderOpts,
  options?: { onlyLayerIndex?: number; filmPositive?: boolean },
) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const inks = opts.inks;
  const indices = separate(src, inks.map((i) => i.hex));
  const paperRgb: RGB = options?.filmPositive ? [255, 255, 255] : hexToRgb(opts.paperHex) ?? [248, 246, 240];
  const out = new Uint8ClampedArray(w * h * 4);

  for (let i = 0; i < w * h; i++) {
    const off = i * 4;
    out[off] = paperRgb[0];
    out[off + 1] = paperRgb[1];
    out[off + 2] = paperRgb[2];
    out[off + 3] = 255;
  }

  const activeIndices =
    options?.onlyLayerIndex !== undefined
      ? [options.onlyLayerIndex]
      : inks
          .map((ink, idx) => ({ ink, idx }))
          .filter(({ ink }) => (opts.soloId ? ink.id === opts.soloId : ink.visible))
          .map(({ idx }) => idx);

  // Deterministic directional offsets per layer when deliberate misregistration > 0
  const dirs = [
    [0, 0],
    [1, 0.4],
    [-0.8, 0.9],
    [0.5, -1],
    [-1, -0.5],
    [0.9, 0.8],
  ];

  for (const layerIdx of activeIndices) {
    const ink = inks[layerIdx];
    if (!ink) continue;
    const inkRgb: RGB = options?.filmPositive ? [15, 15, 18] : hexToRgb(ink.hex) ?? [20, 20, 24];
    const [dxDir, dyDir] = dirs[layerIdx % dirs.length];
    const shiftX = options?.onlyLayerIndex !== undefined ? 0 : Math.round(dxDir * opts.misregistration);
    const shiftY = options?.onlyLayerIndex !== undefined ? 0 : Math.round(dyDir * opts.misregistration);

    for (let y = 0; y < h; y++) {
      const sy = y - shiftY;
      if (sy < 0 || sy >= h) continue;
      const srcRow = sy * w;
      const dstRow = y * w;
      for (let x = 0; x < w; x++) {
        const sx = x - shiftX;
        if (sx < 0 || sx >= w) continue;
        const sIdx = srcRow + sx;
        if (src[sIdx * 4 + 3] < 128) continue;
        if (indices[sIdx] !== layerIdx) continue;

        const dOff = (dstRow + x) * 4;
        if (opts.overprint && !options?.filmPositive) {
          const mixed = multiplyRgb([out[dOff], out[dOff + 1], out[dOff + 2]], inkRgb);
          out[dOff] = mixed[0];
          out[dOff + 1] = mixed[1];
          out[dOff + 2] = mixed[2];
        } else {
          out[dOff] = inkRgb[0];
          out[dOff + 1] = inkRgb[1];
          out[dOff + 2] = inkRgb[2];
        }
      }
    }
  }

  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}

function drawHalftoneDots(
  ctx: CanvasRenderingContext2D,
  dots: HalftoneDot[],
  cell: number,
  angleDeg: number,
  shape: HalftoneShape,
  color: string,
) {
  ctx.fillStyle = color;
  const rad = (angleDeg * Math.PI) / 180;
  if (shape === 'dot') {
    ctx.beginPath();
    for (const d of dots) {
      ctx.moveTo(d.x + d.r, d.y);
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    }
    ctx.fill();
    return;
  }

  for (const d of dots) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(rad);
    if (shape === 'square') {
      ctx.fillRect(-d.r, -d.r, d.r * 2, d.r * 2);
    } else {
      ctx.fillRect(-cell * 0.55, -d.r, cell * 1.1, d.r * 2);
    }
    ctx.restore();
  }
}

/** Render mono or CMYK halftone onto a canvas. Optionally render only a single plate (`onlyPlate`). */
export function renderHalftoneToCanvas(
  canvas: HTMLCanvasElement,
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: HalftoneRenderOpts,
  onlyPlate?: 'c' | 'm' | 'y' | 'k',
  filmPositive = false,
) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(0, 0, w, h);

  if (!opts.cmykMode) {
    const gray = pixelsToGray(src);
    const dots = halftone(gray, w, h, opts.cell, opts.angle, opts.shape);
    drawHalftoneDots(ctx, dots, opts.cell, opts.angle, opts.shape, filmPositive ? '#111114' : opts.singleInkHex);
    return;
  }

  const channels = cmykGrayChannels(src);
  ctx.save();
  if (!filmPositive) {
    ctx.globalCompositeOperation = 'multiply';
  }
  for (const plate of CMYK_PLATES) {
    if (onlyPlate && plate.id !== onlyPlate) continue;
    if (!onlyPlate && !opts.cmykVisible[plate.id]) continue;
    const dots = halftone(channels[plate.id], w, h, opts.cell, plate.angle, opts.shape);
    drawHalftoneDots(ctx, dots, opts.cell, plate.angle, opts.shape, filmPositive ? '#111114' : plate.hex);
  }
  ctx.restore();
}

/** Render linocut threshold onto canvas and return thin-detail analysis. */
export function renderLinocutToCanvas(
  canvas: HTMLCanvasElement,
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: LinocutRenderOpts,
) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const gray = pixelsToGray(src);
  const analysis = linocutThreshold(gray, w, h, opts.threshold / 100, opts.invert);
  if (!ctx) return analysis;

  const ink = hexToRgb(opts.inkHex) ?? [20, 20, 24];
  const paper = hexToRgb(opts.paperHex) ?? [248, 246, 240];
  const out = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const sx = opts.mirror ? w - 1 - x : x;
      const raised = analysis.mask[row + sx] === 1;
      const c = raised ? ink : paper;
      const off = (row + x) * 4;
      out[off] = clampByte(c[0]);
      out[off + 1] = clampByte(c[1]);
      out[off + 2] = clampByte(c[2]);
      out[off + 3] = 255;
    }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
  return analysis;
}

/** Render Floyd-Steinberg dither onto canvas. */
export function renderDitherToCanvas(
  canvas: HTMLCanvasElement,
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: DitherRenderOpts,
) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const gray = pixelsToGray(src, opts.contrast / 100, opts.brightness / 100);
  const bits = dither(gray, w, h);
  const ink = hexToRgb(opts.inkHex) ?? [20, 20, 24];
  const paper = hexToRgb(opts.paperHex) ?? [248, 246, 240];
  const out = new Uint8ClampedArray(w * h * 4);

  for (let i = 0; i < w * h; i++) {
    const c = bits[i] === 0 ? ink : paper;
    const off = i * 4;
    out[off] = c[0];
    out[off + 1] = c[1];
    out[off + 2] = c[2];
    out[off + 3] = 255;
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}

/** Wrap a full-resolution artwork layer canvas with printmaker registration marks and save as PNG. */
export async function exportCanvasWithRegistrationMarks(
  artCanvas: HTMLCanvasElement,
  fileName: string,
  title: string,
  metaLine: string,
  swatchHex?: string,
) {
  const margin = Math.max(56, Math.round(Math.min(artCanvas.width, artCanvas.height) * 0.08));
  const bottomExtra = 36;
  const out = document.createElement('canvas');
  out.width = artCanvas.width + margin * 2;
  out.height = artCanvas.height + margin * 2 + bottomExtra;
  const ctx = out.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);

  // Artwork area
  ctx.drawImage(artCanvas, margin, margin);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1;
  ctx.strokeRect(margin - 0.5, margin - 0.5, artCanvas.width + 1, artCanvas.height + 1);

  // 4 Corner Registration Marks (circle + crosshair)
  const markR = Math.max(10, Math.round(margin * 0.22));
  const markInset = Math.round(margin * 0.5);
  const corners = [
    [markInset, markInset],
    [out.width - markInset, markInset],
    [markInset, artCanvas.height + margin + markInset],
    [out.width - markInset, artCanvas.height + margin + markInset],
  ];
  ctx.strokeStyle = '#111114';
  ctx.lineWidth = 1.6;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, markR, 0, Math.PI * 2);
    ctx.moveTo(cx - markR * 1.55, cy);
    ctx.lineTo(cx + markR * 1.55, cy);
    ctx.moveTo(cx, cy - markR * 1.55);
    ctx.lineTo(cx, cy + markR * 1.55);
    ctx.stroke();
  }

  // Footer info strip
  const footerY = out.height - 20;
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 16px Cairo, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(title, out.width - margin, footerY);

  ctx.fillStyle = '#52525b';
  ctx.font = '600 13px monospace';
  ctx.textAlign = 'left';
  const textX = swatchHex ? margin + 24 : margin;
  if (swatchHex) {
    ctx.fillStyle = swatchHex;
    ctx.fillRect(margin, footerY - 13, 16, 16);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1;
    ctx.strokeRect(margin, footerY - 13, 16, 16);
    ctx.fillStyle = '#52525b';
  }
  ctx.fillText(metaLine, textX, footerY);

  await canvasToPng(out, fileName);
}
