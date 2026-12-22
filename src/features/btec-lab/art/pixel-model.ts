import { hexToRgb, isHex } from './color';

/** Pure pixel-art model: document types, raster geometry, transforms, RLE codec, sprite sheet, and GIF89a encoder. */

export const PIXEL_SIZES = [8, 16, 24, 32, 48] as const;
export type PixelSize = (typeof PIXEL_SIZES)[number];

export const TRANSPARENT = 255;
export const MAX_LAYERS = 4;
export const MAX_PALETTE = 32;
export const MAX_FRAMES = 32;

export interface PixelLayer {
  id: string;
  name: string;
  visible: boolean;
  /** Length = size * size; 0..palette.length-1 are palette indices, 255 = transparent. */
  pixels: number[];
}

export interface PixelFrame {
  id: string;
  /** Display duration in milliseconds (20..5000). */
  delay: number;
  /** Ordered bottom-to-top, maximum 4 layers. */
  layers: PixelLayer[];
}

export interface PixelDoc {
  size: PixelSize;
  palette: string[];
  frames: PixelFrame[];
}

export interface JaggieReport {
  count: number;
  indices: number[];
  hint: string;
}

export function emptyPixels(size: number): number[] {
  return new Array<number>(size * size).fill(TRANSPARENT);
}

export function createLayer(size: number, name = 'طبقة 1', id = 'l1'): PixelLayer {
  return { id, name, visible: true, pixels: emptyPixels(size) };
}

export function createFrame(size: number, delay = 140, id = 'f1'): PixelFrame {
  return { id, delay, layers: [createLayer(size, 'طبقة 1', `${id}-l1`)] };
}

export function createDoc(size: PixelSize, palette: string[], frames?: PixelFrame[]): PixelDoc {
  const cleanPalette = palette.filter(isHex).slice(0, MAX_PALETTE);
  const safePalette = cleanPalette.length > 0 ? cleanPalette : ['#1a1c2c', '#f4f4f4', '#b13e53', '#38b764', '#3b5dc9', '#ffcd75'];
  return {
    size,
    palette: safePalette,
    frames: frames && frames.length > 0 ? frames : [createFrame(size)],
  };
}

/** Bresenham integer line between two pixel coordinates. */
export function line(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  let ax = Math.round(x0);
  let ay = Math.round(y0);
  const bx = Math.round(x1);
  const by = Math.round(y1);
  const pts: [number, number][] = [];
  const dx = Math.abs(bx - ax);
  const dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx - dy;

  for (;;) {
    pts.push([ax, ay]);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ax += sx;
    }
    if (e2 < dx) {
      err += dx;
      ay += sy;
    }
  }
  return pts;
}

/** Rectangle outline or filled pixels between two opposite corners. */
export function rect(x0: number, y0: number, x1: number, y1: number, filled = false): [number, number][] {
  const minX = Math.round(Math.min(x0, x1));
  const maxX = Math.round(Math.max(x0, x1));
  const minY = Math.round(Math.min(y0, y1));
  const maxY = Math.round(Math.max(y0, y1));
  const pts: [number, number][] = [];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (filled || x === minX || x === maxX || y === minY || y === maxY) {
        pts.push([x, y]);
      }
    }
  }
  return pts;
}

/** Pixel-art ellipse bounded by [x0..x1] × [y0..y1], outline or filled. */
export function ellipse(x0: number, y0: number, x1: number, y1: number, filled = false): [number, number][] {
  const minX = Math.round(Math.min(x0, x1));
  const maxX = Math.round(Math.max(x0, x1));
  const minY = Math.round(Math.min(y0, y1));
  const maxY = Math.round(Math.max(y0, y1));
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;

  if (w <= 2 || h <= 2) return rect(minX, minY, maxX, maxY, true);

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const rx = w / 2;
  const ry = h / 2;

  const inside = (x: number, y: number) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    return nx * nx + ny * ny <= 1.0001;
  };

  const pts: [number, number][] = [];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (!inside(x, y)) continue;
      if (filled) {
        pts.push([x, y]);
      } else {
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        if (edge) pts.push([x, y]);
      }
    }
  }
  return pts;
}

/** Iterative 4-connected flood fill; returns a new Uint8Array without mutating the input. */
export function fill(pixels: ArrayLike<number>, w: number, h: number, x: number, y: number, color: number): Uint8Array {
  const out = Uint8Array.from(pixels);
  const sx = Math.round(x);
  const sy = Math.round(y);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return out;
  const startIdx = sy * w + sx;
  const target = out[startIdx];
  if (target === color) return out;

  const stack: number[] = [startIdx];
  while (stack.length > 0) {
    const idx = stack.pop()!;
    if (out[idx] !== target) continue;
    out[idx] = color;
    const cx = idx % w;
    const cy = (idx - cx) / w;
    if (cx > 0 && out[idx - 1] === target) stack.push(idx - 1);
    if (cx + 1 < w && out[idx + 1] === target) stack.push(idx + 1);
    if (cy > 0 && out[idx - w] === target) stack.push(idx - w);
    if (cy + 1 < h && out[idx + w] === target) stack.push(idx + w);
  }
  return out;
}

/** Mirrors a pixel buffer horizontally ('h') or vertically ('v'). */
export function mirror(pixels: ArrayLike<number>, w: number, h: number, axis: 'h' | 'v' = 'h'): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = axis === 'h' ? w - 1 - x : x;
      const sy = axis === 'v' ? h - 1 - y : y;
      out[y * w + x] = pixels[sy * w + sx];
    }
  }
  return out;
}

/** Shifts a pixel buffer by (dx, dy); wraps around when `wrap` is true, else fills empty cells with TRANSPARENT. */
export function shift(pixels: ArrayLike<number>, w: number, h: number, dx: number, dy: number, wrap = false): Uint8Array {
  const out = new Uint8Array(w * h).fill(TRANSPARENT);
  const rx = Math.round(dx);
  const ry = Math.round(dy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sx = x - rx;
      let sy = y - ry;
      if (wrap) {
        sx = ((sx % w) + w) % w;
        sy = ((sy % h) + h) % h;
        out[y * w + x] = pixels[sy * w + sx];
      } else if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
        out[y * w + x] = pixels[sy * w + sx];
      }
    }
  }
  return out;
}

/** Rotates a pixel buffer by 90 degrees (clockwise by default). */
export function rotate90(pixels: ArrayLike<number>, w: number, h: number, clockwise = true): Uint8Array {
  const out = new Uint8Array(w * h).fill(TRANSPARENT);
  // For square buffers (w === h) the output keeps the exact same dimensions.
  const nw = h;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = clockwise ? h - 1 - y : y;
      const ny = clockwise ? x : w - 1 - x;
      out[ny * nw + nx] = pixels[y * w + x];
    }
  }
  return out;
}

/** Composites all visible layers of a frame bottom-to-top into a single Uint8Array (255 = transparent). */
export function compose(frame: PixelFrame, w?: number, h?: number): Uint8Array {
  const firstLen = frame.layers[0]?.pixels.length ?? 0;
  const total = w && h ? w * h : firstLen;
  const out = new Uint8Array(total).fill(TRANSPARENT);
  for (const layer of frame.layers) {
    if (!layer.visible) continue;
    const len = Math.min(total, layer.pixels.length);
    for (let i = 0; i < len; i++) {
      const p = layer.pixels[i];
      if (p !== TRANSPARENT && p >= 0) out[i] = p;
    }
  }
  return out;
}

/**
 * Checks a drawn pixel path for "jaggies" (التسنّن غير المنتظم) and redundant L-double corner pixels.
 * Useful as a live drawing hint for clean pixel-art linework.
 */
export function jaggies(pts: [number, number][]): JaggieReport {
  if (pts.length < 3) {
    return { count: 0, indices: [], hint: 'الخط قصير ونظيف.' };
  }
  const bad = new Set<number>();

  // 1. Detect L-double corners (4-connected steps creating a chunky corner that could be 1 diagonal)
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const d1 = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    const d2 = Math.abs(x2 - x1) + Math.abs(y2 - y1);
    const spanX = Math.abs(x2 - x0);
    const spanY = Math.abs(y2 - y0);
    if (d1 === 1 && d2 === 1 && spanX === 1 && spanY === 1) {
      bad.add(i);
    }
  }

  // 2. Detect inconsistent horizontal/vertical run lengths on monotonic segments (e.g. 2, 1, 3)
  const dxTotal = Math.abs(pts[pts.length - 1][0] - pts[0][0]);
  const dyTotal = Math.abs(pts[pts.length - 1][1] - pts[0][1]);
  const majorIsX = dxTotal >= dyTotal;
  const runs: { start: number; len: number }[] = [];
  let runStart = 0;
  for (let i = 1; i < pts.length; i++) {
    const minorChanged = majorIsX ? pts[i][1] !== pts[i - 1][1] : pts[i][0] !== pts[i - 1][0];
    if (minorChanged) {
      runs.push({ start: runStart, len: i - runStart });
      runStart = i;
    }
  }
  runs.push({ start: runStart, len: pts.length - runStart });

  // For straight-ish segments, adjacent interior runs differing by >= 2 indicate a harsh jaggy
  for (let r = 1; r < runs.length - 1; r++) {
    const prev = runs[r - 1].len;
    const curr = runs[r].len;
    const next = runs[r + 1].len;
    const isDipOrSpike = (curr < prev && curr < next) || (curr > prev && curr > next);
    if (isDipOrSpike && (Math.abs(curr - prev) >= 1 && Math.abs(curr - next) >= 1)) {
      bad.add(runs[r].start);
    }
  }

  const indices = Array.from(bad).sort((a, b) => a - b);
  if (indices.length === 0) {
    return { count: 0, indices: [], hint: 'الخط انسيابي ومنتظم الخطوات دون تسنّن واضح.' };
  }
  if (indices.length === 1) {
    return { count: 1, indices, hint: 'توجد نقطة تسنّن أو زاوية مزدوجة واحدة؛ جرّب حذف بكسل الزاوية لخط أنعم.' };
  }
  return {
    count: indices.length,
    indices,
    hint: `توجد ${indices.length} نقاط تسنّن أو زوايا مزدوجة؛ وحّد طول الخطوات وتجنّب بكسلات الزوايا الزائدة.`,
  };
}

/** Arranges all frames of a document into a sprite sheet grid with `cols` columns. */
export function toSpriteSheet(doc: PixelDoc, cols = 4): { width: number; height: number; pixels: Uint8Array } {
  const count = Math.max(1, doc.frames.length);
  const c = Math.max(1, Math.min(count, Math.round(cols)));
  const rows = Math.ceil(count / c);
  const s = doc.size;
  const width = c * s;
  const height = rows * s;
  const pixels = new Uint8Array(width * height).fill(TRANSPARENT);

  for (let fi = 0; fi < doc.frames.length; fi++) {
    const comp = compose(doc.frames[fi], s, s);
    const col = fi % c;
    const row = Math.floor(fi / c);
    for (let y = 0; y < s; y++) {
      const dstRow = (row * s + y) * width + col * s;
      const srcRow = y * s;
      for (let x = 0; x < s; x++) {
        pixels[dstRow + x] = comp[srcRow + x];
      }
    }
  }
  return { width, height, pixels };
}

/* ---------- Compact RLE encode / decode ---------- */

function rleEncode(pixels: number[]): string {
  if (pixels.length === 0) return '';
  const parts: string[] = [];
  let cur = pixels[0];
  let count = 1;
  for (let i = 1; i < pixels.length; i++) {
    if (pixels[i] === cur) {
      count++;
    } else {
      parts.push(count > 1 ? `${cur === TRANSPARENT ? '_' : cur}*${count}` : cur === TRANSPARENT ? '_' : String(cur));
      cur = pixels[i];
      count = 1;
    }
  }
  parts.push(count > 1 ? `${cur === TRANSPARENT ? '_' : cur}*${count}` : cur === TRANSPARENT ? '_' : String(cur));
  return parts.join(',');
}

function rleDecode(str: string, expectedLen: number, maxColor: number): number[] | null {
  if (typeof str !== 'string') return null;
  const out: number[] = [];
  if (str.length === 0) return expectedLen === 0 ? out : null;
  const tokens = str.split(',');
  for (const tok of tokens) {
    const [rawVal, rawCount] = tok.split('*');
    const count = rawCount === undefined ? 1 : Number(rawCount);
    if (!Number.isInteger(count) || count < 1 || out.length + count > expectedLen) return null;
    let val: number;
    if (rawVal === '_') {
      val = TRANSPARENT;
    } else {
      val = Number(rawVal);
      if (!Number.isInteger(val) || (val !== TRANSPARENT && (val < 0 || val >= maxColor))) return null;
    }
    for (let i = 0; i < count; i++) out.push(val);
  }
  return out.length === expectedLen ? out : null;
}

interface EncodedDoc {
  v: 1;
  s: PixelSize;
  p: string[];
  f: { id: string; d: number; l: { id: string; n: string; v: boolean; r: string }[] }[];
}

/** Encodes a PixelDoc into a compact JSON string with RLE-compressed layers. */
export function encode(doc: PixelDoc): string {
  const payload: EncodedDoc = {
    v: 1,
    s: doc.size,
    p: doc.palette.slice(0, MAX_PALETTE),
    f: doc.frames.slice(0, MAX_FRAMES).map((fr) => ({
      id: fr.id,
      d: Math.max(20, Math.min(5000, Math.round(fr.delay))),
      l: fr.layers.slice(0, MAX_LAYERS).map((ly) => ({
        id: ly.id,
        n: ly.name.slice(0, 32),
        v: Boolean(ly.visible),
        r: rleEncode(ly.pixels),
      })),
    })),
  };
  return JSON.stringify(payload);
}

/** Validates and decodes either an encoded string or a raw object into a PixelDoc, or returns null. */
export function decode(raw: unknown): PixelDoc | null {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  const rec = obj as Record<string, unknown>;

  // Compact format v1
  if (rec.v === 1) {
    const size = rec.s as PixelSize;
    if (!PIXEL_SIZES.includes(size)) return null;
    if (!Array.isArray(rec.p) || rec.p.length < 1 || rec.p.length > MAX_PALETTE) return null;
    if (!rec.p.every(isHex)) return null;
    const palette = rec.p as string[];
    if (!Array.isArray(rec.f) || rec.f.length < 1 || rec.f.length > MAX_FRAMES) return null;

    const total = size * size;
    const frames: PixelFrame[] = [];
    for (let fi = 0; fi < rec.f.length; fi++) {
      const f = rec.f[fi] as Record<string, unknown>;
      if (!f || typeof f !== 'object' || !Array.isArray(f.l) || f.l.length < 1 || f.l.length > MAX_LAYERS) return null;
      const delay = typeof f.d === 'number' && Number.isFinite(f.d) ? Math.max(20, Math.min(5000, Math.round(f.d))) : 140;
      const layers: PixelLayer[] = [];
      for (let li = 0; li < f.l.length; li++) {
        const ly = f.l[li] as Record<string, unknown>;
        if (!ly || typeof ly !== 'object' || typeof ly.r !== 'string') return null;
        const pixels = rleDecode(ly.r, total, palette.length);
        if (!pixels) return null;
        layers.push({
          id: typeof ly.id === 'string' && ly.id ? ly.id : `l-${fi}-${li}`,
          name: typeof ly.n === 'string' && ly.n ? ly.n.slice(0, 32) : `طبقة ${li + 1}`,
          visible: typeof ly.v === 'boolean' ? ly.v : true,
          pixels,
        });
      }
      frames.push({
        id: typeof f.id === 'string' && f.id ? f.id : `f-${fi}`,
        delay,
        layers,
      });
    }
    return { size, palette, frames };
  }

  // Plain PixelDoc object format
  const size = rec.size as PixelSize;
  if (!PIXEL_SIZES.includes(size)) return null;
  if (!Array.isArray(rec.palette) || rec.palette.length < 1 || rec.palette.length > MAX_PALETTE) return null;
  if (!rec.palette.every(isHex)) return null;
  const palette = rec.palette as string[];
  if (!Array.isArray(rec.frames) || rec.frames.length < 1 || rec.frames.length > MAX_FRAMES) return null;

  const total = size * size;
  const frames: PixelFrame[] = [];
  for (let fi = 0; fi < rec.frames.length; fi++) {
    const f = rec.frames[fi] as Record<string, unknown>;
    if (!f || typeof f !== 'object' || !Array.isArray(f.layers) || f.layers.length < 1 || f.layers.length > MAX_LAYERS) return null;
    const delay = typeof f.delay === 'number' && Number.isFinite(f.delay) ? Math.max(20, Math.min(5000, Math.round(f.delay))) : 140;
    const layers: PixelLayer[] = [];
    for (let li = 0; li < f.layers.length; li++) {
      const ly = f.layers[li] as Record<string, unknown>;
      if (!ly || typeof ly !== 'object' || !Array.isArray(ly.pixels) || ly.pixels.length !== total) return null;
      const pixels: number[] = [];
      for (let i = 0; i < total; i++) {
        const v = ly.pixels[i];
        if (typeof v !== 'number' || !Number.isInteger(v) || (v !== TRANSPARENT && (v < 0 || v >= palette.length))) return null;
        pixels.push(v);
      }
      layers.push({
        id: typeof ly.id === 'string' && ly.id ? ly.id : `l-${fi}-${li}`,
        name: typeof ly.name === 'string' && ly.name ? ly.name.slice(0, 32) : `طبقة ${li + 1}`,
        visible: typeof ly.visible === 'boolean' ? ly.visible : true,
        pixels,
      });
    }
    frames.push({
      id: typeof f.id === 'string' && f.id ? f.id : `f-${fi}`,
      delay,
      layers,
    });
  }
  return { size, palette, frames };
}

/* ---------- GIF89a Encoder with LZW & Looping ---------- */

function lzwEncodeGif(indices: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const dict = new Map<number, number>();
  const bytes: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;

  const emit = (code: number, size: number) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      bytes.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  emit(clearCode, codeSize);

  if (indices.length > 0) {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const suffix = indices[i];
      const key = (prefix << 8) | suffix;
      const found = dict.get(key);
      if (found !== undefined) {
        prefix = found;
      } else {
        emit(prefix, codeSize);
        if (nextCode < 4096) {
          dict.set(key, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          emit(clearCode, codeSize);
          dict.clear();
          codeSize = minCodeSize + 1;
          nextCode = eoiCode + 1;
        }
        prefix = suffix;
      }
    }
    emit(prefix, codeSize);
  }

  emit(eoiCode, codeSize);
  if (bitCount > 0) {
    bytes.push(bitBuf & 0xff);
  }
  return bytes;
}

/**
 * Encodes an array of indexed frames into a valid looping GIF89a byte stream with LZW compression.
 * Supports nearest-neighbor integer scaling and transparency (pixels === 255 or >= palette.length).
 */
export function encodeGif(
  frames: Uint8Array[],
  w: number,
  h: number,
  palette: string[],
  delays: number[],
  scale = 1,
): Uint8Array {
  const s = Math.max(1, Math.min(16, Math.round(scale)));
  const outW = Math.max(1, Math.round(w) * s);
  const outH = Math.max(1, Math.round(h) * s);

  // Detect explicit transparent entry or transparent pixels (255 / out-of-range)
  let transparentIdx = palette.findIndex((c) => !c || c === 'transparent');
  const hasOutOfRange = frames.some((fr) => {
    for (let i = 0; i < fr.length; i++) {
      if (fr[i] >= palette.length) return true;
    }
    return false;
  });
  if (transparentIdx === -1 && hasOutOfRange) {
    transparentIdx = Math.min(255, palette.length);
  }

  const neededColors = Math.max(2, transparentIdx >= 0 ? Math.max(palette.length, transparentIdx + 1) : palette.length);
  const colorBits = Math.max(1, Math.min(8, Math.ceil(Math.log2(neededColors))));
  const gctSize = 1 << colorBits;
  const minCodeSize = Math.max(2, colorBits);

  const out: number[] = [];
  const pushU16 = (v: number) => {
    out.push(v & 0xff, (v >> 8) & 0xff);
  };
  const pushStr = (str: string) => {
    for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i));
  };

  // Header: GIF89a
  pushStr('GIF89a');

  // Logical Screen Descriptor
  pushU16(outW);
  pushU16(outH);
  const gctFlag = 0x80;
  const colorRes = (colorBits - 1) << 4;
  const gctSizeBits = colorBits - 1;
  out.push(gctFlag | colorRes | gctSizeBits);
  out.push(transparentIdx >= 0 ? transparentIdx : 0); // Background color index
  out.push(0); // Pixel aspect ratio

  // Global Color Table
  for (let i = 0; i < gctSize; i++) {
    const rgb = i < palette.length && palette[i] ? hexToRgb(palette[i]) : null;
    if (rgb) {
      out.push(Math.round(rgb[0]), Math.round(rgb[1]), Math.round(rgb[2]));
    } else {
      out.push(0, 0, 0);
    }
  }

  // Netscape 2.0 Application Extension for infinite looping
  out.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  out.push(0x03, 0x01, 0x00, 0x00, 0x00);

  // Frames
  const scaledBuf = new Uint8Array(outW * outH);
  for (let fi = 0; fi < frames.length; fi++) {
    const src = frames[fi];
    const delayCs = Math.max(2, Math.min(65535, Math.round((delays[fi] ?? 120) / 10)));

    // Graphic Control Extension (disposal 2 = restore to background, transparency flag if needed)
    out.push(0x21, 0xf9, 0x04);
    out.push(transparentIdx >= 0 ? 0x09 : 0x08);
    pushU16(delayCs);
    out.push(transparentIdx >= 0 ? transparentIdx : 0);
    out.push(0x00);

    // Image Descriptor
    out.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(outW);
    pushU16(outH);
    out.push(0x00); // No local color table, not interlaced

    // Nearest-neighbor scale
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const raw = src[y * w + x];
        const idx = raw < palette.length && raw !== transparentIdx ? raw : transparentIdx >= 0 ? transparentIdx : 0;
        for (let sy = 0; sy < s; sy++) {
          const rowOff = (y * s + sy) * outW + x * s;
          for (let sx = 0; sx < s; sx++) {
            scaledBuf[rowOff + sx] = idx;
          }
        }
      }
    }

    // LZW Image Data
    out.push(minCodeSize);
    const lzwBytes = lzwEncodeGif(scaledBuf, minCodeSize);
    for (let pos = 0; pos < lzwBytes.length; pos += 255) {
      const chunkLen = Math.min(255, lzwBytes.length - pos);
      out.push(chunkLen);
      for (let j = 0; j < chunkLen; j++) {
        out.push(lzwBytes[pos + j]);
      }
    }
    out.push(0x00); // Block terminator
  }

  // GIF Trailer
  out.push(0x3b);
  return new Uint8Array(out);
}
