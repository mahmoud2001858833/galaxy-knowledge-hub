/**
 * Seamless repeat pattern tile engine: repeat placements, perceptual seam checker,
 * pressure-aware wrap-around drawing model, 3 layers, 5 vector stamps, 4 colourways,
 * and repeat-kind comparison guide.
 * Pure module: no React, no DOM, no @/ imports.
 */

import { distance, type RGB } from './color';

export type RepeatKind = 'grid' | 'brick' | 'half-drop' | 'mirror' | 'rotate' | 'hex';

export interface TilePlacement {
  x: number;
  y: number;
  rot: number;
  flipX: boolean;
  flipY: boolean;
}

export interface SeamReport {
  score: number; // 0..100 (100 = seamless)
  horizontalDiff: number; // 0..1 OKLab avg difference across left-right seam
  verticalDiff: number; // 0..1 OKLab avg difference across top-bottom seam
  seamless: boolean;
  verdict: string;
  advice: string;
}

export type StampKind = 'leaf' | 'wave' | 'dot' | 'star' | 'triangle';

export interface StrokePoint {
  x: number; // normalized 0..1 in tile space
  y: number; // normalized 0..1 in tile space
  p: number; // pressure 0.1..1
}

export type TileItem =
  | {
      type: 'stroke';
      points: StrokePoint[];
      size: number; // base width in tile units (0..1 -> e.g. 0.03)
      colorSlot: number; // 0..4 or -1 for eraser
      opacity: number;
    }
  | {
      type: 'stamp';
      stamp: StampKind;
      x: number;
      y: number;
      size: number; // normalized radius/half-size 0.03..0.28
      rot: number; // degrees
      colorSlot: number;
      opacity: number;
    };

export interface TileLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  items: TileItem[];
}

export interface Colourway {
  id: string;
  name: string;
  en: string;
  bg: string;
  swatches: [string, string, string, string, string];
}

/** 4 coordinated artwork colourways (pure artwork data). */
export const DEFAULT_COLOURWAYS: readonly Colourway[] = [
  {
    id: 'garden',
    name: 'حديقة ربيعية',
    en: 'Botanical',
    bg: '#f6f1e7',
    swatches: ['#2b5946', '#c85a32', '#e0a93b', '#1d3557', '#8cb369'],
  },
  {
    id: 'earth',
    name: 'ترابي دافئ',
    en: 'Warm Terracotta',
    bg: '#f4e8d8',
    swatches: ['#8c3b2b', '#c97b4b', '#3e2723', '#d9a441', '#6b705c'],
  },
  {
    id: 'azure',
    name: 'بحر وزليج',
    en: 'Azure Ceramic',
    bg: '#eef4f8',
    swatches: ['#154360', '#2e86ab', '#e6a838', '#48a9a6', '#1b263b'],
  },
  {
    id: 'midnight',
    name: 'ليل وذهب',
    en: 'Midnight Gold',
    bg: '#131b2e',
    swatches: ['#e2b44f', '#f4e7c5', '#3d6b99', '#c9644a', '#7aa095'],
  },
];

export interface RepeatKindGuide {
  id: RepeatKind;
  name: string;
  en: string;
  summary: string;
  bestFor: string;
}

export const REPEAT_GUIDE: readonly RepeatKindGuide[] = [
  {
    id: 'grid',
    name: 'شبكي مستقيم',
    en: 'Block / Full Drop',
    summary: 'تتكرر البلاطة أفقيا وعموديا على استقامة واحدة، مما يعطي إيقاعا منظما وواضحا.',
    bestFor: 'بلاط السيراميك، الأقمشة الهندسية، والخلفيات المنتظمة.',
  },
  {
    id: 'brick',
    name: 'طوبي أفقي',
    en: 'Half-Brick',
    summary: 'ينزاح كل صف فردي بمقدار نصف عرض البلاطة، فيخفي الخطوط العمودية الصارمة.',
    bestFor: 'أقمشة الستائر، ورق التغليف، والزخارف العضوية.',
  },
  {
    id: 'half-drop',
    name: 'نصف ساقط عمودي',
    en: 'Half-Drop',
    summary: 'ينزاح كل عمود فردي بمقدار نصف ارتفاع البلاطة، فيوزع العناصر بانسجام بصري طبيعي.',
    bestFor: 'ورق الجدران، أقمشة الأزياء، والتصاميم النباتية.',
  },
  {
    id: 'mirror',
    name: 'مرآوي متقابل',
    en: 'Mirror Repeat',
    summary: 'تنعكس البلاطة أفقيا وعموديا بالتناوب، فتختفي الفواصل تماما وتظهر أشكال متماثلة كالورود.',
    bestFor: 'الشالات، أغطية الوسائد، وزخارف السجاد.',
  },
  {
    id: 'rotate',
    name: 'دوراني 90°',
    en: 'Quarter-Turn Rotate',
    summary: 'تدور كل بلاطة بزاوية 90 درجة عن جارتها لتكوين وحدة رباعية غنية بالحركة.',
    bestFor: 'بلاط الأرضيات المزخرف، المناديل المربعة، والتغليف الفاخر.',
  },
  {
    id: 'hex',
    name: 'سداسي متداخل',
    en: 'Hexagonal Honeycomb',
    summary: 'تترتب البلاطات بنظام خلية النحل مع تداخل رأسي سلس يقلل الإحساس بالشبكة المربعة.',
    bestFor: 'أقمشة المفروشات، الزخارف الهندسية، وأوراق الجدران الحديثة.',
  },
];

export const STAMP_LIST: readonly { id: StampKind; label: string; en: string }[] = [
  { id: 'leaf', label: 'ورقة', en: 'Leaf' },
  { id: 'wave', label: 'موجة', en: 'Wave' },
  { id: 'dot', label: 'نقطة', en: 'Dot' },
  { id: 'star', label: 'نجمة', en: 'Star' },
  { id: 'triangle', label: 'مثلث', en: 'Triangle' },
];

/**
 * Computes tile placements covering `cols x rows` for the given repeat layout.
 */
export function placements(
  kind: RepeatKind,
  cols: number,
  rows: number,
  w: number,
  h: number,
): TilePlacement[] {
  const cCount = Math.max(1, Math.round(cols));
  const rCount = Math.max(1, Math.round(rows));
  const out: TilePlacement[] = [];

  for (let r = 0; r < rCount; r++) {
    for (let c = 0; c < cCount; c++) {
      switch (kind) {
        case 'grid':
          out.push({ x: c * w, y: r * h, rot: 0, flipX: false, flipY: false });
          break;
        case 'brick':
          out.push({
            x: c * w + (r % 2 !== 0 ? w / 2 : 0),
            y: r * h,
            rot: 0,
            flipX: false,
            flipY: false,
          });
          break;
        case 'half-drop':
          out.push({
            x: c * w,
            y: r * h + (c % 2 !== 0 ? h / 2 : 0),
            rot: 0,
            flipX: false,
            flipY: false,
          });
          break;
        case 'mirror':
          out.push({
            x: c * w,
            y: r * h,
            rot: 0,
            flipX: c % 2 !== 0,
            flipY: r % 2 !== 0,
          });
          break;
        case 'rotate': {
          const cx = ((c % 2) + 2) % 2;
          const ry = ((r % 2) + 2) % 2;
          const rot = cx === 0 && ry === 0 ? 0 : cx === 1 && ry === 0 ? 90 : cx === 1 && ry === 1 ? 180 : 270;
          out.push({ x: c * w, y: r * h, rot, flipX: false, flipY: false });
          break;
        }
        case 'hex':
          out.push({
            x: c * w + (r % 2 !== 0 ? w / 2 : 0),
            y: r * h * 0.75,
            rot: 0,
            flipX: false,
            flipY: false,
          });
          break;
      }
    }
  }
  return out;
}

type PixelLike = Uint8ClampedArray | number[];
type TileInput = PixelLike | { data: PixelLike; width: number; height: number };

/**
 * Evaluates seam continuity of a tile's RGBA pixels under a specific repeat kind.
 * Accepts `(pixels, kind)`, `({ data, width, height }, kind)`, or `(pixels, w, h, kind)`.
 */
export function seamCheck(
  tile: TileInput,
  kindOrW: RepeatKind | number,
  hArg?: number,
  kindArg?: RepeatKind,
): SeamReport {
  let data: PixelLike;
  let w: number;
  let h: number;
  let kind: RepeatKind;

  if (typeof kindOrW === 'number') {
    data = tile as PixelLike;
    w = Math.max(2, Math.round(kindOrW));
    h = Math.max(2, Math.round(hArg ?? kindOrW));
    kind = kindArg ?? 'grid';
  } else if (Array.isArray(tile) || tile instanceof Uint8ClampedArray) {
    data = tile;
    const side = Math.max(2, Math.round(Math.sqrt(data.length / 4)));
    w = side;
    h = side;
    kind = kindOrW;
  } else {
    data = tile.data;
    w = Math.max(2, Math.round(tile.width));
    h = Math.max(2, Math.round(tile.height));
    kind = kindOrW;
  }

  const rgbAt = (x: number, y: number): RGB => {
    const cx = ((Math.floor(x) % w) + w) % w;
    const cy = ((Math.floor(y) % h) + h) % h;
    const off = (cy * w + cx) * 4;
    return [data[off] ?? 0, data[off + 1] ?? 0, data[off + 2] ?? 0];
  };

  if (kind === 'mirror') {
    return {
      score: 100,
      horizontalDiff: 0,
      verticalDiff: 0,
      seamless: true,
      verdict: 'تطابق كامل عند الحواف',
      advice: 'التكرار المرآوي يعكس كل حافة مقابل نفسها فتختفي الفواصل تلقائيا.',
    };
  }

  let hSum = 0;
  let hCount = 0;
  let vSum = 0;
  let vCount = 0;

  const stepY = Math.max(1, Math.floor(h / 64));
  const stepX = Math.max(1, Math.floor(w / 64));

  // Horizontal seam (right edge of tile vs left edge of next tile)
  for (let y = 0; y < h; y += stepY) {
    const a = rgbAt(w - 1, y);
    let b: RGB;
    if (kind === 'half-drop') {
      b = rgbAt(0, (y + Math.floor(h / 2)) % h);
    } else if (kind === 'rotate') {
      // Right edge meets top edge of 90-deg rotated neighbor
      b = rgbAt(Math.floor((y / h) * w), 0);
    } else {
      b = rgbAt(0, y);
    }
    hSum += distance(a, b);
    hCount++;
  }

  // Vertical seam (bottom edge of tile vs top edge of tile below)
  for (let x = 0; x < w; x += stepX) {
    const a = rgbAt(x, h - 1);
    let b: RGB;
    if (kind === 'brick' || kind === 'hex') {
      b = rgbAt((x + Math.floor(w / 2)) % w, 0);
    } else if (kind === 'rotate') {
      b = rgbAt(0, Math.floor((x / w) * h));
    } else {
      b = rgbAt(x, 0);
    }
    vSum += distance(a, b);
    vCount++;
  }

  const horizontalDiff = hCount > 0 ? hSum / hCount : 0;
  const verticalDiff = vCount > 0 ? vSum / vCount : 0;
  const avg = (horizontalDiff + verticalDiff) / 2;
  // OKLab distance ~0.02 is barely noticeable; ~0.25 is a harsh cut seam
  const score = Math.max(0, Math.min(100, Math.round(100 - avg * 420)));
  const seamless = score >= 82;

  let verdict = 'الالتقاء سلس بلا فواصل ظاهرة';
  let advice = 'البلاطة تتكرر بانسيابية؛ جرّب معاينتها على القماش وورق الجدران.';
  if (score < 55) {
    verdict = 'توجد فواصل واضحة عند الحواف';
    advice =
      horizontalDiff > verticalDiff
        ? 'ارسم عناصر تعبر الحافة اليمنى واليسرى لتلتحم معا بسلاسة.'
        : 'ارسم عناصر تعبر الحافة العليا والسفلى لتخفي خط الالتقاء.';
  } else if (score < 82) {
    verdict = 'التقاء مقبول مع فرق بسيط في الحواف';
    advice =
      kind === 'brick' || kind === 'half-drop'
        ? 'في التكرار المزاح، تأكد أن العناصر القريبة من الحافة تترك مساحة متوازنة عند الإزاحة.'
        : 'أضف ضربات أو أختاما تعبر الحواف فتعود من الجهة المقابلة.';
  }

  return { score, horizontalDiff, verticalDiff, seamless, verdict, advice };
}

/**
 * Generates an inviting seamless starter tile across 3 layers.
 */
export function createStarterLayers(): TileLayer[] {
  return [
    {
      id: 'layer-1',
      name: 'الطبقة الخلفية',
      visible: true,
      opacity: 1,
      items: [
        { type: 'stamp', stamp: 'dot', x: 0.12, y: 0.12, size: 0.045, rot: 0, colorSlot: 4, opacity: 0.55 },
        { type: 'stamp', stamp: 'dot', x: 0.62, y: 0.62, size: 0.045, rot: 0, colorSlot: 4, opacity: 0.55 },
        { type: 'stamp', stamp: 'wave', x: 0.5, y: 0.02, size: 0.14, rot: 0, colorSlot: 3, opacity: 0.45 },
        { type: 'stamp', stamp: 'wave', x: 0.02, y: 0.5, size: 0.14, rot: 90, colorSlot: 3, opacity: 0.45 },
      ],
    },
    {
      id: 'layer-2',
      name: 'الطبقة الوسطى',
      visible: true,
      opacity: 1,
      items: [
        { type: 'stamp', stamp: 'leaf', x: 0.32, y: 0.28, size: 0.12, rot: -35, colorSlot: 0, opacity: 0.95 },
        { type: 'stamp', stamp: 'leaf', x: 0.68, y: 0.28, size: 0.12, rot: 35, colorSlot: 0, opacity: 0.95 },
        { type: 'stamp', stamp: 'leaf', x: 0.32, y: 0.72, size: 0.12, rot: -145, colorSlot: 0, opacity: 0.95 },
        { type: 'stamp', stamp: 'leaf', x: 0.68, y: 0.72, size: 0.12, rot: 145, colorSlot: 0, opacity: 0.95 },
      ],
    },
    {
      id: 'layer-3',
      name: 'الطبقة العليا',
      visible: true,
      opacity: 1,
      items: [
        { type: 'stamp', stamp: 'star', x: 0.5, y: 0.5, size: 0.13, rot: 0, colorSlot: 1, opacity: 1 },
        { type: 'stamp', stamp: 'dot', x: 0.5, y: 0.5, size: 0.038, rot: 0, colorSlot: 2, opacity: 1 },
        { type: 'stamp', stamp: 'star', x: 0.0, y: 0.0, size: 0.11, rot: 22.5, colorSlot: 2, opacity: 0.95 },
      ],
    },
  ];
}

export function createEmptyLayers(): TileLayer[] {
  return [
    { id: 'layer-1', name: 'الطبقة الخلفية', visible: true, opacity: 1, items: [] },
    { id: 'layer-2', name: 'الطبقة الوسطى', visible: true, opacity: 1, items: [] },
    { id: 'layer-3', name: 'الطبقة العليا', visible: true, opacity: 1, items: [] },
  ];
}
