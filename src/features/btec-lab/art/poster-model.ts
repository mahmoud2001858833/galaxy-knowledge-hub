/**
 * Pure poster document model, validation, snapping, design review, and draw operations.
 * No React, no DOM, no `@/` imports.
 */
import { contrast, hexToRgb, isHex } from './color';

export type PosterSizeId = 'a4-p' | 'a4-l' | 'a3-p' | 'a3-l' | 'square' | 'story' | 'card';

export interface PosterSizeSpec {
  id: PosterSizeId;
  label: string;
  en: string;
  /** Logical editor dimensions. */
  w: number;
  h: number;
  /** High-resolution print / export dimensions (300 dpi for A4 = 2480x3508). */
  printW: number;
  printH: number;
  /** Safe margin inside logical dimensions. */
  margin: number;
  /** Minimum readable body text size in logical px. */
  minTextPx: number;
}

export const POSTER_SIZES: Record<PosterSizeId, PosterSizeSpec> = {
  'a4-p': { id: 'a4-p', label: 'A4 عمودي', en: 'A4 Portrait', w: 700, h: 990, printW: 2480, printH: 3508, margin: 40, minTextPx: 14 },
  'a4-l': { id: 'a4-l', label: 'A4 أفقي', en: 'A4 Landscape', w: 990, h: 700, printW: 3508, printH: 2480, margin: 40, minTextPx: 14 },
  'a3-p': { id: 'a3-p', label: 'A3 عمودي', en: 'A3 Portrait', w: 700, h: 990, printW: 3508, printH: 4961, margin: 40, minTextPx: 14 },
  'a3-l': { id: 'a3-l', label: 'A3 أفقي', en: 'A3 Landscape', w: 990, h: 700, printW: 4961, printH: 3508, margin: 40, minTextPx: 14 },
  square: { id: 'square', label: 'منشور مربع 1080', en: 'Square 1080', w: 800, h: 800, printW: 1080, printH: 1080, margin: 44, minTextPx: 16 },
  story: { id: 'story', label: 'قصة 1080×1920', en: 'Story 9:16', w: 540, h: 960, printW: 1080, printH: 1920, margin: 36, minTextPx: 15 },
  card: { id: 'card', label: 'بطاقة', en: 'Card', w: 900, h: 540, printW: 1800, printH: 1080, margin: 36, minTextPx: 13 },
};

export const POSTER_FONTS = [
  { id: 'Cairo', label: 'كايرو (Cairo)', family: "'Cairo', sans-serif" },
  { id: 'Tahoma', label: 'تاهوما (Tahoma)', family: "Tahoma, 'Cairo', sans-serif" },
  { id: 'Arial', label: 'آريال (Arial)', family: "Arial, 'Cairo', sans-serif" },
  { id: 'Serif', label: 'نسخ تقليدي (Serif)', family: "'Geeza Pro', 'Times New Roman', Georgia, serif" },
  { id: 'Georgia', label: 'جورجيا (Georgia)', family: "Georgia, 'Times New Roman', serif" },
  { id: 'Monospace', label: 'أحادي العرض (Mono)', family: "ui-monospace, 'Courier New', monospace" },
] as const;

export type PosterFontId = (typeof POSTER_FONTS)[number]['id'];

export interface ThemePalette {
  id: string;
  name: string;
  bg: string;
  surface: string;
  primary: string;
  accent: string;
  ink: string;
  muted: string;
  onPrimary: string;
}

/** Poster artwork colour themes (student design data, not UI chrome). */
export const POSTER_THEMES: readonly ThemePalette[] = [
  { id: 'afaq', name: 'تراث وأفق', bg: '#F7F3E9', surface: '#EFE7D6', primary: '#1E4E68', accent: '#C89B3C', ink: '#17252E', muted: '#4E606B', onPrimary: '#FFFFFF' },
  { id: 'emerald', name: 'زمردي وورقي', bg: '#F4F7F4', surface: '#E4EFE8', primary: '#1B5E4A', accent: '#D49A2A', ink: '#142923', muted: '#466159', onPrimary: '#FFFFFF' },
  { id: 'midnight', name: 'ليلي حديث', bg: '#101C2C', surface: '#1B2D44', primary: '#38BDF8', accent: '#F5B73B', ink: '#F5F7FA', muted: '#B8C7D9', onPrimary: '#0B1522' },
  { id: 'terracotta', name: 'فخاري دافئ', bg: '#FAF2EA', surface: '#F2E2D2', primary: '#9A3D28', accent: '#2A6B6A', ink: '#2B1B16', muted: '#6A4C43', onPrimary: '#FFFFFF' },
  { id: 'royal', name: 'أكاديمي رسمي', bg: '#F8F9FC', surface: '#E9EEF6', primary: '#21355E', accent: '#B8892D', ink: '#141E33', muted: '#4C5B76', onPrimary: '#FFFFFF' },
  { id: 'coral', name: 'حيوي شبابي', bg: '#FFFDF7', surface: '#F8EFE0', primary: '#C94236', accent: '#1F6E8C', ink: '#1F242B', muted: '#56606B', onPrimary: '#FFFFFF' },
] as const;

export type ThemeRole = 'primary' | 'accent' | 'surface' | 'ink' | 'muted' | 'onPrimary';

export interface BaseElement {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  role?: ThemeRole;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  font: PosterFontId;
  weight: 400 | 600 | 700 | 900;
  size: number;
  lineHeight: number;
  align: 'right' | 'center' | 'left';
  dir: 'rtl' | 'ltr';
  color: string;
  bg: string; // '' for transparent
  outlineColor: string;
  outlineWidth: number;
}

export type ShapeKind = 'rect' | 'circle' | 'triangle' | 'line' | 'star' | 'arrow' | 'wave';

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  fit: 'cover' | 'contain';
  radius: number;
}

export type OrnamentKind = 'corner-frame' | 'star-8' | 'divider' | 'arch' | 'dots-grid';

export interface OrnamentElement extends BaseElement {
  type: 'ornament';
  ornament: OrnamentKind;
  color: string;
  strokeWidth: number;
}

export type PosterElement = TextElement | ShapeElement | ImageElement | OrnamentElement;

export interface PosterDoc {
  version: 1;
  title: string;
  size: PosterSizeId;
  background: string;
  themeId: string;
  elements: PosterElement[];
}

export function fontFamilyFor(font: PosterFontId): string {
  return POSTER_FONTS.find((f) => f.id === font)?.family ?? "'Cairo', sans-serif";
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

const VALID_SIZES = new Set<string>(Object.keys(POSTER_SIZES));
const VALID_FONTS = new Set<string>(POSTER_FONTS.map((f) => f.id));
const VALID_SHAPES = new Set<string>(['rect', 'circle', 'triangle', 'line', 'star', 'arrow', 'wave']);
const VALID_ORNAMENTS = new Set<string>(['corner-frame', 'star-8', 'divider', 'arch', 'dots-grid']);
const VALID_ROLES = new Set<string>(['primary', 'accent', 'surface', 'ink', 'muted', 'onPrimary']);

/**
 * Strictly validates an untrusted JSON object or stored state into a safe PosterDoc, or returns null.
 */
export function parseDoc(raw: unknown): PosterDoc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.size !== 'string' || !VALID_SIZES.has(r.size)) return null;
  if (!Array.isArray(r.elements)) return null;

  const size = r.size as PosterSizeId;
  const background = isHex(r.background) ? r.background : '#F7F3E9';
  const title = typeof r.title === 'string' ? r.title.slice(0, 120) : 'ملصق جديد';
  const themeId = typeof r.themeId === 'string' && POSTER_THEMES.some((t) => t.id === r.themeId) ? r.themeId : 'afaq';

  const elements: PosterElement[] = [];
  for (let i = 0; i < Math.min(r.elements.length, 80); i++) {
    const item = r.elements[i];
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    const id = typeof e.id === 'string' && e.id.trim() ? e.id.slice(0, 48) : `el-${i + 1}`;
    const name = typeof e.name === 'string' ? e.name.slice(0, 60) : `عنصر ${i + 1}`;
    const base: BaseElement = {
      id,
      name,
      x: clampNum(e.x, -400, 1600, 60),
      y: clampNum(e.y, -400, 1600, 60),
      w: clampNum(e.w, 12, 1600, 200),
      h: clampNum(e.h, 8, 1600, 80),
      rotation: clampNum(e.rotation, -360, 360, 0),
      opacity: clampNum(e.opacity, 0.05, 1, 1),
      locked: Boolean(e.locked),
      role: typeof e.role === 'string' && VALID_ROLES.has(e.role) ? (e.role as ThemeRole) : undefined,
    };

    if (e.type === 'text') {
      const weight = e.weight === 400 || e.weight === 600 || e.weight === 700 || e.weight === 900 ? e.weight : 700;
      const align = e.align === 'left' || e.align === 'center' ? e.align : 'right';
      const dir = e.dir === 'ltr' ? 'ltr' : 'rtl';
      elements.push({
        ...base,
        type: 'text',
        text: typeof e.text === 'string' ? e.text.slice(0, 600) : '',
        font: typeof e.font === 'string' && VALID_FONTS.has(e.font) ? (e.font as PosterFontId) : 'Cairo',
        weight,
        size: clampNum(e.size, 8, 180, 28),
        lineHeight: clampNum(e.lineHeight, 0.9, 2.6, 1.35),
        align,
        dir,
        color: isHex(e.color) ? e.color : '#17252E',
        bg: isHex(e.bg) ? e.bg : '',
        outlineColor: isHex(e.outlineColor) ? e.outlineColor : '',
        outlineWidth: clampNum(e.outlineWidth, 0, 12, 0),
      });
    } else if (e.type === 'shape') {
      elements.push({
        ...base,
        type: 'shape',
        shape: typeof e.shape === 'string' && VALID_SHAPES.has(e.shape) ? (e.shape as ShapeKind) : 'rect',
        fill: isHex(e.fill) ? e.fill : e.fill === '' ? '' : '#1E4E68',
        stroke: isHex(e.stroke) ? e.stroke : '',
        strokeWidth: clampNum(e.strokeWidth, 0, 24, 0),
        radius: clampNum(e.radius, 0, 200, 0),
      });
    } else if (e.type === 'image') {
      const src = typeof e.src === 'string' && e.src.startsWith('data:image/') && e.src.length < 3_000_000 ? e.src : '';
      elements.push({
        ...base,
        type: 'image',
        src,
        fit: e.fit === 'contain' ? 'contain' : 'cover',
        radius: clampNum(e.radius, 0, 200, 12),
      });
    } else if (e.type === 'ornament') {
      elements.push({
        ...base,
        type: 'ornament',
        ornament: typeof e.ornament === 'string' && VALID_ORNAMENTS.has(e.ornament) ? (e.ornament as OrnamentKind) : 'star-8',
        color: isHex(e.color) ? e.color : '#C89B3C',
        strokeWidth: clampNum(e.strokeWidth, 1, 12, 2.5),
      });
    }
  }

  return { version: 1, title, size, background, themeId, elements };
}

export interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
  kind: 'center' | 'margin';
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

/**
 * Snaps a bounding box to the poster center and safe margins.
 */
export function snap(
  box: { x: number; y: number; w: number; h: number },
  doc: Pick<PosterDoc, 'size'>,
  threshold = 10,
): SnapResult {
  const spec = POSTER_SIZES[doc.size] ?? POSTER_SIZES['a4-p'];
  let x = box.x;
  let y = box.y;
  const guides: SnapGuide[] = [];

  const cx = spec.w / 2;
  const cy = spec.h / 2;
  const m = spec.margin;

  // Horizontal snap candidates (left edge, center, right edge)
  const xTargets: { target: number; offset: number; kind: 'center' | 'margin' }[] = [
    { target: cx, offset: box.w / 2, kind: 'center' },
    { target: m, offset: 0, kind: 'margin' },
    { target: spec.w - m, offset: box.w, kind: 'margin' },
  ];
  for (const t of xTargets) {
    if (Math.abs(box.x + t.offset - t.target) <= threshold) {
      x = t.target - t.offset;
      guides.push({ axis: 'x', pos: t.target, kind: t.kind });
      break;
    }
  }

  // Vertical snap candidates (top edge, center, bottom edge)
  const yTargets: { target: number; offset: number; kind: 'center' | 'margin' }[] = [
    { target: cy, offset: box.h / 2, kind: 'center' },
    { target: m, offset: 0, kind: 'margin' },
    { target: spec.h - m, offset: box.h, kind: 'margin' },
  ];
  for (const t of yTargets) {
    if (Math.abs(box.y + t.offset - t.target) <= threshold) {
      y = t.target - t.offset;
      guides.push({ axis: 'y', pos: t.target, kind: t.kind });
      break;
    }
  }

  return { x: Math.round(x), y: Math.round(y), guides };
}

export interface ReviewIssue {
  level: 'error' | 'warn';
  message: string;
  elementId?: string;
}

function boxesOverlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  const pad = 4;
  return a.x + pad < b.x + b.w && a.x + a.w - pad > b.x && a.y + pad < b.y + b.h && a.y + a.h - pad > b.y;
}

function estimateBgColorUnder(doc: PosterDoc, el: TextElement): string {
  if (el.bg && isHex(el.bg)) return el.bg;
  const idx = doc.elements.findIndex((x) => x.id === el.id);
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  for (let i = idx - 1; i >= 0; i--) {
    const under = doc.elements[i];
    if (under.type === 'shape' && under.fill && isHex(under.fill) && under.opacity >= 0.7) {
      if (cx >= under.x && cx <= under.x + under.w && cy >= under.y && cy <= under.y + under.h) {
        return under.fill;
      }
    }
  }
  return doc.background;
}

/**
 * Audits a poster for common visual design flaws:
 * contrast, tiny text, safe margins, font count, colour count, hierarchy, and overlapping text.
 */
export function review(doc: PosterDoc): ReviewIssue[] {
  const issues: ReviewIssue[] = [];
  const spec = POSTER_SIZES[doc.size] ?? POSTER_SIZES['a4-p'];
  const textEls = doc.elements.filter((e): e is TextElement => e.type === 'text' && e.text.trim().length > 0);

  // 1. Contrast & 2. Small text
  for (const t of textEls) {
    const bgHex = estimateBgColorUnder(doc, t);
    const fgRgb = hexToRgb(t.color);
    const bgRgb = hexToRgb(bgHex);
    if (fgRgb && bgRgb) {
      const ratio = contrast(fgRgb, bgRgb);
      const isLarge = t.size >= 28 || (t.size >= 22 && t.weight >= 700);
      const required = isLarge ? 3 : 4.5;
      if (ratio < required) {
        issues.push({
          level: 'error',
          elementId: t.id,
          message: `تباين النص «${t.name}» منخفض (${ratio.toFixed(1)}:1)، والمطلوب ${required}:1 على الأقل لوضوح القراءة.`,
        });
      }
    }

    if (t.size < spec.minTextPx) {
      issues.push({
        level: 'warn',
        elementId: t.id,
        message: `حجم النص «${t.name}» (${t.size}px) صغير على مقاس ${spec.label}؛ ارفعه إلى ${spec.minTextPx}px فأكثر.`,
      });
    }
  }

  // 3. Elements outside safe margin (ignore deliberate full-bleed background panels)
  const m = spec.margin;
  for (const el of doc.elements) {
    const isFullBleedPanel = el.type === 'shape' && (el.w >= spec.w * 0.85 || el.h >= spec.h * 0.85 || el.x <= 2 || el.y <= 2) && el.name.includes('خلفية');
    if (isFullBleedPanel) continue;
    if (el.type === 'shape' && (el.w >= spec.w * 0.9 || el.h >= spec.h * 0.9)) continue;
    const out = el.x < m - 2 || el.y < m - 2 || el.x + el.w > spec.w - m + 2 || el.y + el.h > spec.h - m + 2;
    if (out) {
      issues.push({
        level: 'warn',
        elementId: el.id,
        message: `العنصر «${el.name}» يتجاوز الهامش الآمن (${m}px) وقد يُقص جزء منه عند الطباعة.`,
      });
    }
  }

  // 4. More than 3 fonts
  const fonts = new Set(textEls.map((t) => t.font));
  if (fonts.size > 3) {
    issues.push({
      level: 'warn',
      message: `تستخدم ${fonts.size} خطوط مختلفة؛ يُفضّل الاكتفاء بخطين أو ثلاثة على الأكثر للحفاظ على وحدة التصميم.`,
    });
  }

  // 5. More than 5 colours
  const colors = new Set<string>();
  if (isHex(doc.background)) colors.add(doc.background.toLowerCase());
  for (const el of doc.elements) {
    if (el.type === 'text') {
      if (isHex(el.color)) colors.add(el.color.toLowerCase());
      if (isHex(el.bg)) colors.add(el.bg.toLowerCase());
    } else if (el.type === 'shape') {
      if (isHex(el.fill)) colors.add(el.fill.toLowerCase());
      if (isHex(el.stroke) && el.strokeWidth > 0) colors.add(el.stroke.toLowerCase());
    } else if (el.type === 'ornament') {
      if (isHex(el.color)) colors.add(el.color.toLowerCase());
    }
  }
  if (colors.size > 5) {
    issues.push({
      level: 'warn',
      message: `يحتوي الملصق على ${colors.size} ألوان مختلفة؛ يُنصح بحصر اللوحة في 5 ألوان أو أقل ليبقى متناسقا.`,
    });
  }

  // 6. Hierarchy check
  if (textEls.length >= 2) {
    const sizes = textEls.map((t) => t.size);
    const maxS = Math.max(...sizes);
    const minS = Math.min(...sizes);
    if (maxS / Math.max(1, minS) < 1.35) {
      issues.push({
        level: 'warn',
        message: 'لا يوجد تسلسل بصري واضح بين النصوص؛ كبّر العنوان الرئيسي مقارنة بالمتن (نسبة 1.4× على الأقل).',
      });
    }
  }

  // 7. Overlapping text
  for (let i = 0; i < textEls.length; i++) {
    for (let j = i + 1; j < textEls.length; j++) {
      if (boxesOverlap(textEls[i], textEls[j])) {
        issues.push({
          level: 'error',
          elementId: textEls[j].id,
          message: `يتداخل النص «${textEls[i].name}» مع النص «${textEls[j].name}»؛ افصلهما بمسافة واضحة.`,
        });
      }
    }
  }

  return issues;
}

export type DrawOp =
  | { kind: 'bg'; x: number; y: number; w: number; h: number; color: string }
  | { kind: 'shape'; el: ShapeElement; ox: number; oy: number }
  | { kind: 'ornament'; el: OrnamentElement; ox: number; oy: number }
  | { kind: 'image'; el: ImageElement; ox: number; oy: number }
  | { kind: 'text'; el: TextElement; ox: number; oy: number }
  | { kind: 'crop-marks'; trimX: number; trimY: number; trimW: number; trimH: number; markLen: number; offset: number };

export interface DrawOpsOptions {
  bleed?: boolean;
  cropMarks?: boolean;
}

export interface DrawPlan {
  width: number;
  height: number;
  bleedPx: number;
  ops: DrawOp[];
}

/**
 * Produces an ordered, deterministic list of draw operations for rendering or export.
 */
export function toDrawOps(doc: PosterDoc, options: DrawOpsOptions = {}): DrawOp[] {
  return buildDrawPlan(doc, options).ops;
}

export function buildDrawPlan(doc: PosterDoc, options: DrawOpsOptions = {}): DrawPlan {
  const spec = POSTER_SIZES[doc.size] ?? POSTER_SIZES['a4-p'];
  const bleedPx = options.bleed ? Math.round(Math.min(spec.w, spec.h) * 0.025) : 0;
  const cropPad = options.cropMarks ? 28 : 0;
  const ox = bleedPx + cropPad;
  const oy = bleedPx + cropPad;
  const width = spec.w + (bleedPx + cropPad) * 2;
  const height = spec.h + (bleedPx + cropPad) * 2;

  const ops: DrawOp[] = [
    { kind: 'bg', x: cropPad, y: cropPad, w: spec.w + bleedPx * 2, h: spec.h + bleedPx * 2, color: doc.background },
  ];

  for (const el of doc.elements) {
    if (el.type === 'shape') ops.push({ kind: 'shape', el, ox, oy });
    else if (el.type === 'ornament') ops.push({ kind: 'ornament', el, ox, oy });
    else if (el.type === 'image') ops.push({ kind: 'image', el, ox, oy });
    else if (el.type === 'text') ops.push({ kind: 'text', el, ox, oy });
  }

  if (options.cropMarks) {
    ops.push({
      kind: 'crop-marks',
      trimX: ox,
      trimY: oy,
      trimW: spec.w,
      trimH: spec.h,
      markLen: 18,
      offset: 6,
    });
  }

  return { width, height, bleedPx, ops };
}

/**
 * Applies a theme palette across the entire poster document using element theme roles
 * or matching prior theme swatches.
 */
export function applyTheme(doc: PosterDoc, theme: ThemePalette): PosterDoc {
  const prevTheme = POSTER_THEMES.find((t) => t.id === doc.themeId);
  const mapColor = (hex: string, role?: ThemeRole): string => {
    if (role) return theme[role];
    if (!hex || !prevTheme) return hex;
    const low = hex.toLowerCase();
    if (low === prevTheme.bg.toLowerCase()) return theme.bg;
    if (low === prevTheme.surface.toLowerCase()) return theme.surface;
    if (low === prevTheme.primary.toLowerCase()) return theme.primary;
    if (low === prevTheme.accent.toLowerCase()) return theme.accent;
    if (low === prevTheme.ink.toLowerCase()) return theme.ink;
    if (low === prevTheme.muted.toLowerCase()) return theme.muted;
    if (low === prevTheme.onPrimary.toLowerCase()) return theme.onPrimary;
    return hex;
  };

  return {
    ...doc,
    themeId: theme.id,
    background: theme.bg,
    elements: doc.elements.map((el) => {
      if (el.type === 'text') {
        return {
          ...el,
          color: mapColor(el.color, el.role),
          bg: el.bg ? mapColor(el.bg) : '',
          outlineColor: el.outlineColor ? mapColor(el.outlineColor) : '',
        };
      }
      if (el.type === 'shape') {
        return {
          ...el,
          fill: el.fill ? mapColor(el.fill, el.role) : '',
          stroke: el.stroke ? mapColor(el.stroke) : '',
        };
      }
      if (el.type === 'ornament') {
        return {
          ...el,
          color: mapColor(el.color, el.role),
        };
      }
      return el;
    }),
  };
}
