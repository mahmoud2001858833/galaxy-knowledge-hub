/**
 * نموذج مخطط الشاشات (Wireframe Model): أنواع، محاذاة، انعكاس RTL/LTR، فحص قابلية الاستخدام، وتحقق من JSON.
 * منطق صرف بلا React وبلا استيراد من @/ ليقبل الاختبار المستقل.
 */

export type DeviceFrame = 'phone' | 'tablet' | 'desktop';
export type TextDir = 'rtl' | 'ltr';
export type StyleMode = 'low' | 'medium';
export type WireframePaletteId = 'ocean' | 'forest' | 'terracotta' | 'plum' | 'charcoal';

export type WireframeComponentType =
  | 'topbar'
  | 'bottomnav'
  | 'button'
  | 'secondary-button'
  | 'input'
  | 'checkbox'
  | 'switch'
  | 'dropdown'
  | 'image'
  | 'text'
  | 'heading'
  | 'card'
  | 'list'
  | 'tabs'
  | 'table'
  | 'map'
  | 'video'
  | 'icon'
  | 'search'
  | 'progress'
  | 'modal'
  | 'footer';

export interface WireframeElement {
  id: string;
  type: WireframeComponentType;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  placeholder?: string;
  fontSize?: number;
  locked?: boolean;
  linkTo?: string;
  items?: string[];
  checked?: boolean;
  progress?: number;
}

export interface WireframeScreen {
  id: string;
  name: string;
  width?: number;
  elements: WireframeElement[];
}

export interface WireframeProject {
  version: 1;
  name: string;
  device: DeviceFrame;
  dir: TextDir;
  style: StyleMode;
  paletteId: WireframePaletteId;
  gridSize: number;
  screens: WireframeScreen[];
}

export interface Rect {
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AlignmentGuide {
  orientation: 'vertical' | 'horizontal';
  pos: number;
  start: number;
  end: number;
}

export interface ReviewIssue {
  level: 'error' | 'warning' | 'info';
  message: string;
  screenId: string;
  elementId?: string;
}

export interface WireframePalette {
  id: WireframePaletteId;
  label: string;
  bg: string;
  surface: string;
  primary: string;
  primaryText: string;
  accent: string;
  text: string;
  muted: string;
  border: string;
}

/** ألوان العمل التصميمي الذي يختاره الطالب للوضع المتوسط (Medium-Fidelity). */
export const WIREFRAME_PALETTES: readonly WireframePalette[] = [
  {
    id: 'ocean',
    label: 'أزرق محيطي',
    bg: '#F4F8FB',
    surface: '#FFFFFF',
    primary: '#1D6FA5',
    primaryText: '#FFFFFF',
    accent: '#E0F2FE',
    text: '#0F293A',
    muted: '#5A7385',
    border: '#CBDCE7',
  },
  {
    id: 'forest',
    label: 'أخضر طبيعي',
    bg: '#F4F8F5',
    surface: '#FFFFFF',
    primary: '#247A53',
    primaryText: '#FFFFFF',
    accent: '#DEF7EC',
    text: '#132A1E',
    muted: '#527061',
    border: '#C8DFD3',
  },
  {
    id: 'terracotta',
    label: 'دافئ طيني',
    bg: '#FBF6F2',
    surface: '#FFFFFF',
    primary: '#C2592B',
    primaryText: '#FFFFFF',
    accent: '#FDE8DC',
    text: '#2D1A12',
    muted: '#7A5B4D',
    border: '#E8D5C8',
  },
  {
    id: 'plum',
    label: 'بنفسجي هادئ',
    bg: '#F8F5FB',
    surface: '#FFFFFF',
    primary: '#6D3FA6',
    primaryText: '#FFFFFF',
    accent: '#EFE5FA',
    text: '#221536',
    muted: '#695880',
    border: '#DCD0EB',
  },
  {
    id: 'charcoal',
    label: 'داكن عصري',
    bg: '#131720',
    surface: '#1D2432',
    primary: '#3B9EFF',
    primaryText: '#091521',
    accent: '#273449',
    text: '#F1F5F9',
    muted: '#94A3B8',
    border: '#334155',
  },
];

export const DEVICE_FRAMES: Record<DeviceFrame, { label: string; en: string; w: number; h: number }> = {
  phone: { label: 'هاتف', en: 'Phone 375×812', w: 375, h: 812 },
  tablet: { label: 'جهاز لوحي', en: 'Tablet 768×1024', w: 768, h: 1024 },
  desktop: { label: 'حاسوب', en: 'Desktop 1280×800', w: 1280, h: 800 },
};

export interface ComponentSpec {
  type: WireframeComponentType;
  label: string;
  en: string;
  category: 'navigation' | 'controls' | 'content' | 'containers';
  defaultW: number;
  defaultH: number;
  defaultText: string;
  defaultFontSize: number;
  defaultItems?: string[];
  interactive?: boolean;
  container?: boolean;
}

export const COMPONENT_SPECS: readonly ComponentSpec[] = [
  { type: 'topbar', label: 'شريط علوي', en: 'Top Bar', category: 'navigation', defaultW: 375, defaultH: 56, defaultText: 'عنوان الصفحة', defaultFontSize: 16, container: true },
  { type: 'bottomnav', label: 'تنقل سفلي', en: 'Bottom Nav', category: 'navigation', defaultW: 375, defaultH: 64, defaultText: 'تنقل', defaultFontSize: 12, defaultItems: ['الرئيسية', 'استكشف', 'حسابي'], interactive: true, container: true },
  { type: 'tabs', label: 'تبويبات', en: 'Tabs', category: 'navigation', defaultW: 344, defaultH: 48, defaultText: 'التبويبات', defaultFontSize: 13, defaultItems: ['الكل', 'قيد التنفيذ', 'مكتمل'], interactive: true },
  { type: 'footer', label: 'تذييل', en: 'Footer', category: 'navigation', defaultW: 375, defaultH: 64, defaultText: 'جميع الحقوق محفوظة', defaultFontSize: 12, container: true },
  { type: 'button', label: 'زر', en: 'Primary Button', category: 'controls', defaultW: 160, defaultH: 48, defaultText: 'متابعة', defaultFontSize: 15, interactive: true },
  { type: 'secondary-button', label: 'زر ثانوي', en: 'Secondary Button', category: 'controls', defaultW: 144, defaultH: 48, defaultText: 'رجوع', defaultFontSize: 14, interactive: true },
  { type: 'input', label: 'حقل', en: 'Text Input', category: 'controls', defaultW: 320, defaultH: 64, defaultText: 'الاسم الكامل', defaultFontSize: 14, interactive: true },
  { type: 'search', label: 'شريط بحث', en: 'Search Bar', category: 'controls', defaultW: 320, defaultH: 48, defaultText: 'ابحث هنا...', defaultFontSize: 14, interactive: true },
  { type: 'checkbox', label: 'مربع اختيار', en: 'Checkbox', category: 'controls', defaultW: 200, defaultH: 44, defaultText: 'أوافق على الشروط', defaultFontSize: 14, interactive: true },
  { type: 'switch', label: 'مفتاح', en: 'Switch', category: 'controls', defaultW: 200, defaultH: 44, defaultText: 'تفعيل الإشعارات', defaultFontSize: 14, interactive: true },
  { type: 'dropdown', label: 'قائمة منسدلة', en: 'Dropdown', category: 'controls', defaultW: 320, defaultH: 64, defaultText: 'اختر الفئة', defaultFontSize: 14, defaultItems: ['الخيار الأول', 'الخيار الثاني'], interactive: true },
  { type: 'heading', label: 'عنوان', en: 'Heading', category: 'content', defaultW: 280, defaultH: 40, defaultText: 'عنوان القسم الرئيس', defaultFontSize: 22 },
  { type: 'text', label: 'نص', en: 'Text', category: 'content', defaultW: 320, defaultH: 56, defaultText: 'فقرة توضيحية قصيرة تصف محتوى هذه الشاشة بوضوح.', defaultFontSize: 14 },
  { type: 'image', label: 'صورة', en: 'Image', category: 'content', defaultW: 320, defaultH: 160, defaultText: 'صورة توضيحية', defaultFontSize: 13 },
  { type: 'video', label: 'فيديو', en: 'Video', category: 'content', defaultW: 320, defaultH: 184, defaultText: 'مقطع فيديو تعليمي', defaultFontSize: 13, interactive: true },
  { type: 'map', label: 'خريطة', en: 'Map', category: 'content', defaultW: 320, defaultH: 168, defaultText: 'خريطة الموقع', defaultFontSize: 13 },
  { type: 'icon', label: 'أيقونة', en: 'Icon', category: 'content', defaultW: 48, defaultH: 48, defaultText: '★', defaultFontSize: 20, interactive: true },
  { type: 'progress', label: 'شريط تقدم', en: 'Progress Bar', category: 'content', defaultW: 320, defaultH: 40, defaultText: 'نسبة الإنجاز', defaultFontSize: 13 },
  { type: 'card', label: 'بطاقة', en: 'Card', category: 'containers', defaultW: 328, defaultH: 136, defaultText: 'عنوان البطاقة', defaultFontSize: 16, container: true },
  { type: 'list', label: 'قائمة', en: 'List', category: 'containers', defaultW: 328, defaultH: 160, defaultText: 'قائمة العناصر', defaultFontSize: 14, defaultItems: ['العنصر الأول', 'العنصر الثاني', 'العنصر الثالث'] },
  { type: 'table', label: 'جدول', en: 'Table', category: 'containers', defaultW: 344, defaultH: 152, defaultText: 'جدول البيانات', defaultFontSize: 13, defaultItems: ['البند', 'الحالة', 'التاريخ'] },
  { type: 'modal', label: 'نافذة', en: 'Modal', category: 'containers', defaultW: 312, defaultH: 200, defaultText: 'تأكيد الإجراء', defaultFontSize: 16, container: true },
];

export const COMPONENT_MAP: Record<WireframeComponentType, ComponentSpec> = Object.fromEntries(
  COMPONENT_SPECS.map((s) => [s.type, s]),
) as Record<WireframeComponentType, ComponentSpec>;

export const VALID_COMPONENT_TYPES = new Set<string>(COMPONENT_SPECS.map((s) => s.type));

export function getPalette(id: WireframePaletteId): WireframePalette {
  return WIREFRAME_PALETTES.find((p) => p.id === id) ?? WIREFRAME_PALETTES[0];
}

/** تقريب قيمة رقمية إلى أقرب مضاعف لحجم الشبكة (افتراضيا 8 بكسل). */
export function snap(value: number, grid = 8): number {
  if (!Number.isFinite(value)) return 0;
  if (!Number.isFinite(grid) || grid <= 0) return Math.round(value);
  return Math.round(value / grid) * grid;
}

/**
 * حساب خطوط المحاذاة بين عنصر متحرك وبقية العناصر (حواف ومراكز أفقية ورأسية).
 */
export function alignmentGuides(moving: Rect, others: readonly Rect[], threshold = 4): AlignmentGuide[] {
  const mLeft = moving.x;
  const mCx = moving.x + moving.w / 2;
  const mRight = moving.x + moving.w;
  const mTop = moving.y;
  const mCy = moving.y + moving.h / 2;
  const mBottom = moving.y + moving.h;

  const vMap = new Map<number, AlignmentGuide>();
  const hMap = new Map<number, AlignmentGuide>();

  const mXs = [mLeft, mCx, mRight];
  const mYs = [mTop, mCy, mBottom];

  for (const o of others) {
    if (moving.id && o.id && moving.id === o.id) continue;
    const oXs = [o.x, o.x + o.w / 2, o.x + o.w];
    const oYs = [o.y, o.y + o.h / 2, o.y + o.h];

    for (const mx of mXs) {
      for (const ox of oXs) {
        if (Math.abs(mx - ox) <= threshold) {
          const pos = Math.round(ox * 2) / 2;
          const start = Math.min(mTop, o.y);
          const end = Math.max(mBottom, o.y + o.h);
          const prev = vMap.get(pos);
          if (prev) {
            prev.start = Math.min(prev.start, start);
            prev.end = Math.max(prev.end, end);
          } else {
            vMap.set(pos, { orientation: 'vertical', pos, start, end });
          }
        }
      }
    }

    for (const my of mYs) {
      for (const oy of oYs) {
        if (Math.abs(my - oy) <= threshold) {
          const pos = Math.round(oy * 2) / 2;
          const start = Math.min(mLeft, o.x);
          const end = Math.max(mRight, o.x + o.w);
          const prev = hMap.get(pos);
          if (prev) {
            prev.start = Math.min(prev.start, start);
            prev.end = Math.max(prev.end, end);
          } else {
            hMap.set(pos, { orientation: 'horizontal', pos, start, end });
          }
        }
      }
    }
  }

  return [...vMap.values(), ...hMap.values()];
}

/** مساعد لسحب العنصر مع الالتصاق بخطوط المحاذاة أولا ثم الشبكة. */
export function snapRectWithGuides(
  moving: Rect,
  others: readonly Rect[],
  grid = 8,
  threshold = 5,
): { x: number; y: number; guides: AlignmentGuide[] } {
  let x = snap(moving.x, grid);
  let y = snap(moving.y, grid);

  let bestDx = threshold + 1;
  let bestDy = threshold + 1;

  for (const o of others) {
    if (moving.id && o.id && moving.id === o.id) continue;
    const oXs = [o.x, o.x + o.w / 2, o.x + o.w];
    const mOffsetsX = [0, moving.w / 2, moving.w];
    for (const ox of oXs) {
      for (const off of mOffsetsX) {
        const candidateX = ox - off;
        const d = Math.abs(moving.x - candidateX);
        if (d < bestDx) {
          bestDx = d;
          x = Math.round(candidateX);
        }
      }
    }

    const oYs = [o.y, o.y + o.h / 2, o.y + o.h];
    const mOffsetsY = [0, moving.h / 2, moving.h];
    for (const oy of oYs) {
      for (const off of mOffsetsY) {
        const candidateY = oy - off;
        const d = Math.abs(moving.y - candidateY);
        if (d < bestDy) {
          bestDy = d;
          y = Math.round(candidateY);
        }
      }
    }
  }

  const guides = alignmentGuides({ ...moving, x, y }, others, 1);
  return { x, y, guides };
}

/**
 * عكس الشاشة أفقيا للتبديل بين العربية (RTL) والإنجليزية (LTR).
 */
export function mirror(screen: WireframeScreen, frameWidth?: number): WireframeScreen {
  const width =
    typeof frameWidth === 'number' && frameWidth > 0
      ? frameWidth
      : typeof screen.width === 'number' && screen.width > 0
        ? screen.width
        : DEVICE_FRAMES.phone.w;

  return {
    ...screen,
    width,
    elements: screen.elements.map((el) => ({
      ...el,
      x: Math.round(width - (el.x + el.w)),
      items:
        el.items && (el.type === 'tabs' || el.type === 'bottomnav' || el.type === 'table')
          ? [...el.items].reverse()
          : el.items
            ? [...el.items]
            : undefined,
    })),
  };
}

function isContained(inner: Rect, outer: Rect, pad = 2): boolean {
  return (
    inner.x >= outer.x - pad &&
    inner.y >= outer.y - pad &&
    inner.x + inner.w <= outer.x + outer.w + pad &&
    inner.y + inner.h <= outer.y + outer.h + pad
  );
}

function overlapArea(a: Rect, b: Rect): number {
  const xOverlap = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const yOverlap = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return xOverlap * yOverlap;
}

const TEXT_BEARING_TYPES = new Set<WireframeComponentType>([
  'text',
  'heading',
  'button',
  'secondary-button',
  'input',
  'checkbox',
  'switch',
  'dropdown',
  'list',
  'tabs',
  'table',
  'card',
  'topbar',
  'bottomnav',
  'footer',
  'search',
  'modal',
]);

/**
 * مراجعة شاملة لقابلية الاستخدام وبنية الروابط في المشروع.
 */
export function review(project: WireframeProject): ReviewIssue[] {
  const issues: ReviewIssue[] = [];
  const frame = DEVICE_FRAMES[project.device] ?? DEVICE_FRAMES.phone;
  const screenIds = new Set(project.screens.map((s) => s.id));

  project.screens.forEach((screen, screenIndex) => {
    const els = screen.elements;
    const primaryButtons = els.filter((e) => e.type === 'button');
    if (primaryButtons.length > 1) {
      issues.push({
        level: 'warning',
        screenId: screen.id,
        elementId: primaryButtons[1].id,
        message: `الشاشة «${screen.name}» تحتوي على ${primaryButtons.length} أزرار رئيسية؛ يُفضّل زر رئيسي واحد لكل شاشة لتوضيح الإجراء الأهم.`,
      });
    }

    let hasValidOutgoingLink = false;

    for (const el of els) {
      const spec = COMPONENT_MAP[el.type];
      const isInteractive = Boolean(spec?.interactive || el.linkTo);

      // 1. Touch targets under 44 px
      if (isInteractive && (el.w < 44 || el.h < 44)) {
        issues.push({
          level: 'warning',
          screenId: screen.id,
          elementId: el.id,
          message: `هدف اللمس للعنصر «${el.text || spec.label}» أصغر من 44 بكسل (${el.w}×${el.h}).`,
        });
      }

      // 2. Outside frame
      if (el.x < 0 || el.y < 0 || el.x + el.w > frame.w || el.y + el.h > frame.h) {
        issues.push({
          level: 'error',
          screenId: screen.id,
          elementId: el.id,
          message: `العنصر «${el.text || spec.label}» يخرج عن حدود إطار الشاشة (${frame.w}×${frame.h}).`,
        });
      }

      // 3. Text too small
      const fs = el.fontSize ?? spec.defaultFontSize;
      if (TEXT_BEARING_TYPES.has(el.type) && fs < 12) {
        issues.push({
          level: 'warning',
          screenId: screen.id,
          elementId: el.id,
          message: `حجم الخط في «${el.text || spec.label}» صغير (${fs} بكسل)؛ الحد الأدنى المريح 12 بكسل.`,
        });
      }

      // 4. Input without label
      if (el.type === 'input' || el.type === 'dropdown') {
        const hasInlineLabel = el.text.trim().length > 0;
        const hasNearbyLabel = els.some(
          (other) =>
            other.id !== el.id &&
            (other.type === 'text' || other.type === 'heading') &&
            other.text.trim().length > 0 &&
            other.y + other.h <= el.y + 8 &&
            el.y - (other.y + other.h) <= 32 &&
            Math.abs(other.x - el.x) <= 64,
        );
        if (!hasInlineLabel && !hasNearbyLabel) {
          issues.push({
            level: 'warning',
            screenId: screen.id,
            elementId: el.id,
            message: `يوجد ${spec.label} بلا تسمية واضحة في الشاشة «${screen.name}».`,
          });
        }
      }

      // 5. Link to deleted screen
      if (el.linkTo) {
        if (!screenIds.has(el.linkTo)) {
          issues.push({
            level: 'error',
            screenId: screen.id,
            elementId: el.id,
            message: `العنصر «${el.text || spec.label}» يرتبط بشاشة محذوفة أو غير موجودة.`,
          });
        } else if (el.linkTo !== screen.id) {
          hasValidOutgoingLink = true;
        }
      }
    }

    // 6. Overlapping elements (ignoring intentional nesting inside container components)
    const reportedPairs = new Set<string>();
    for (let i = 0; i < els.length; i++) {
      for (let j = i + 1; j < els.length; j++) {
        const a = els[i];
        const b = els[j];
        const area = overlapArea(a, b);
        if (area <= 0) continue;

        const aIsContainer = Boolean(COMPONENT_MAP[a.type]?.container);
        const bIsContainer = Boolean(COMPONENT_MAP[b.type]?.container);
        if (aIsContainer && isContained(b, a)) continue;
        if (bIsContainer && isContained(a, b)) continue;
        // Modal is intentionally overlaid on top of screen content
        if (a.type === 'modal' || b.type === 'modal') continue;

        const minArea = Math.min(a.w * a.h, b.w * b.h);
        if (minArea > 0 && area / minArea >= 0.08) {
          const key = `${a.id}:${b.id}`;
          if (!reportedPairs.has(key)) {
            reportedPairs.add(key);
            issues.push({
              level: 'warning',
              screenId: screen.id,
              elementId: b.id,
              message: `تداخل بين «${a.text || COMPONENT_MAP[a.type].label}» و«${b.text || COMPONENT_MAP[b.type].label}» في الشاشة «${screen.name}».`,
            });
          }
        }
      }
    }

    // 7. Screen with no way back (when project has multiple screens)
    if (project.screens.length > 1 && screenIndex > 0 && !hasValidOutgoingLink) {
      issues.push({
        level: 'warning',
        screenId: screen.id,
        message: `الشاشة «${screen.name}» لا تحتوي على رابط للعودة أو الانتقال إلى شاشة أخرى.`,
      });
    }
  });

  return issues;
}

const VALID_DEVICES = new Set<string>(['phone', 'tablet', 'desktop']);
const VALID_DIRS = new Set<string>(['rtl', 'ltr']);
const VALID_STYLES = new Set<string>(['low', 'medium']);
const VALID_PALETTES = new Set<string>(WIREFRAME_PALETTES.map((p) => p.id));

function parseElement(raw: unknown): WireframeElement | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  if (typeof r.type !== 'string' || !VALID_COMPONENT_TYPES.has(r.type)) return null;
  if (
    typeof r.x !== 'number' || !Number.isFinite(r.x) ||
    typeof r.y !== 'number' || !Number.isFinite(r.y) ||
    typeof r.w !== 'number' || !Number.isFinite(r.w) || r.w <= 0 ||
    typeof r.h !== 'number' || !Number.isFinite(r.h) || r.h <= 0
  ) {
    return null;
  }
  if (typeof r.text !== 'string') return null;

  const el: WireframeElement = {
    id: r.id.slice(0, 64),
    type: r.type as WireframeComponentType,
    x: Math.round(r.x),
    y: Math.round(r.y),
    w: Math.max(8, Math.round(r.w)),
    h: Math.max(8, Math.round(r.h)),
    text: r.text.slice(0, 240),
  };

  if (typeof r.placeholder === 'string') el.placeholder = r.placeholder.slice(0, 120);
  if (typeof r.fontSize === 'number' && Number.isFinite(r.fontSize) && r.fontSize >= 6 && r.fontSize <= 72) {
    el.fontSize = Math.round(r.fontSize);
  }
  if (typeof r.locked === 'boolean') el.locked = r.locked;
  if (typeof r.linkTo === 'string' && r.linkTo.trim()) el.linkTo = r.linkTo.slice(0, 64);
  if (Array.isArray(r.items) && r.items.every((x) => typeof x === 'string')) {
    el.items = r.items.slice(0, 12).map((s) => s.slice(0, 80));
  }
  if (typeof r.checked === 'boolean') el.checked = r.checked;
  if (typeof r.progress === 'number' && Number.isFinite(r.progress)) {
    el.progress = Math.max(0, Math.min(100, Math.round(r.progress)));
  }

  return el;
}

/**
 * قراءة مشروع مخطط الشاشات والتحقق من بنيته بأمان (تقبل نص JSON أو كائنا).
 */
export function parseProject(raw: unknown): WireframeProject | null {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  const r = obj as Record<string, unknown>;

  if (typeof r.name !== 'string' || !r.name.trim()) return null;
  if (typeof r.device !== 'string' || !VALID_DEVICES.has(r.device)) return null;
  if (typeof r.dir !== 'string' || !VALID_DIRS.has(r.dir)) return null;
  if (typeof r.style !== 'string' || !VALID_STYLES.has(r.style)) return null;
  if (typeof r.paletteId !== 'string' || !VALID_PALETTES.has(r.paletteId)) return null;
  if (!Array.isArray(r.screens) || r.screens.length === 0 || r.screens.length > 20) return null;

  const screens: WireframeScreen[] = [];
  const seenScreenIds = new Set<string>();
  for (const s of r.screens) {
    if (!s || typeof s !== 'object') return null;
    const sr = s as Record<string, unknown>;
    if (typeof sr.id !== 'string' || !sr.id.trim() || seenScreenIds.has(sr.id)) return null;
    if (typeof sr.name !== 'string' || !sr.name.trim()) return null;
    if (!Array.isArray(sr.elements) || sr.elements.length > 120) return null;

    const elements: WireframeElement[] = [];
    const seenElIds = new Set<string>();
    for (const elRaw of sr.elements) {
      const parsed = parseElement(elRaw);
      if (!parsed || seenElIds.has(parsed.id)) return null;
      seenElIds.add(parsed.id);
      elements.push(parsed);
    }

    seenScreenIds.add(sr.id);
    screens.push({
      id: sr.id.slice(0, 64),
      name: sr.name.slice(0, 80),
      width: typeof sr.width === 'number' && Number.isFinite(sr.width) && sr.width > 0 ? sr.width : undefined,
      elements,
    });
  }

  const gridSize =
    typeof r.gridSize === 'number' && Number.isFinite(r.gridSize) && r.gridSize >= 1 && r.gridSize <= 32
      ? Math.round(r.gridSize)
      : 8;

  return {
    version: 1,
    name: r.name.slice(0, 100),
    device: r.device as DeviceFrame,
    dir: r.dir as TextDir,
    style: r.style as StyleMode,
    paletteId: r.paletteId as WireframePaletteId,
    gridSize,
    screens,
  };
}

export function createElement(
  type: WireframeComponentType,
  x: number,
  y: number,
  id: string,
  frameW = 375,
): WireframeElement {
  const spec = COMPONENT_MAP[type];
  const w = Math.min(spec.defaultW, frameW);
  const clampedX = Math.max(0, Math.min(frameW - w, snap(x, 8)));
  const clampedY = Math.max(0, snap(y, 8));
  return {
    id,
    type,
    x: clampedX,
    y: clampedY,
    w,
    h: spec.defaultH,
    text: spec.defaultText,
    fontSize: spec.defaultFontSize,
    items: spec.defaultItems ? [...spec.defaultItems] : undefined,
    checked: type === 'checkbox' || type === 'switch' ? true : undefined,
    progress: type === 'progress' ? 65 : undefined,
  };
}

export { WIREFRAME_TEMPLATES, getTemplateProject } from './wireframe-templates';
