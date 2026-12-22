/**
 * Pure 12 original poster templates + 5 "before and after" weak posters to fix.
 * No React, no DOM, no `@/` imports.
 */
import { POSTER_THEMES, type PosterDoc, type ThemePalette } from './poster-model';

const T = (id: string): ThemePalette => POSTER_THEMES.find((t) => t.id === id) ?? POSTER_THEMES[0];

export interface PosterTemplate {
  id: string;
  title: string;
  category: string;
  doc: PosterDoc;
}

function makeTemplates(): PosterTemplate[] {
  const afaq = T('afaq');
  const em = T('emerald');
  const night = T('midnight');
  const terra = T('terracotta');
  const royal = T('royal');
  const coral = T('coral');

  return [
    {
      id: 'science-day',
      title: 'اليوم العلمي المدرسي',
      category: 'فعالية',
      doc: {
        version: 1,
        title: 'اليوم العلمي المدرسي',
        size: 'a4-p',
        background: afaq.bg,
        themeId: afaq.id,
        elements: [
          { id: 'bg-band', type: 'shape', name: 'شريط خلفية علوي', shape: 'rect', x: 0, y: 0, w: 700, h: 310, rotation: 0, opacity: 1, fill: afaq.primary, stroke: '', strokeWidth: 0, radius: 0, role: 'primary' },
          { id: 'orn-1', type: 'ornament', name: 'زخرفة نجمية', ornament: 'star-8', x: 64, y: 56, w: 120, h: 120, rotation: 0, opacity: 0.35, color: afaq.accent, strokeWidth: 3, role: 'accent' },
          { id: 'kicker', type: 'text', name: 'تصنيف الفعالية', text: 'قسم العلوم والمختبرات', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.3, align: 'right', dir: 'rtl', color: afaq.accent, bg: '', outlineColor: '', outlineWidth: 0, x: 220, y: 74, w: 420, h: 40, rotation: 0, opacity: 1, role: 'accent' },
          { id: 'title', type: 'text', name: 'العنوان الرئيسي', text: 'اليوم العلمي\nالمفتوح للطلبة', font: 'Cairo', weight: 900, size: 54, lineHeight: 1.2, align: 'right', dir: 'rtl', color: afaq.bg, bg: '', outlineColor: '', outlineWidth: 0, x: 160, y: 122, w: 480, h: 150, rotation: 0, opacity: 1, role: 'onPrimary' },
          { id: 'card', type: 'shape', name: 'بطاقة التفاصيل', shape: 'rect', x: 56, y: 360, w: 588, h: 350, rotation: 0, opacity: 1, fill: afaq.surface, stroke: afaq.accent, strokeWidth: 2, radius: 22, role: 'surface' },
          { id: 'sub', type: 'text', name: 'عنوان فرعي', text: 'تجارب حية في الفيزياء والكيمياء والروبوتات', font: 'Cairo', weight: 700, size: 26, lineHeight: 1.4, align: 'right', dir: 'rtl', color: afaq.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 396, w: 520, h: 74, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'body', type: 'text', name: 'نص التفاصيل', text: 'يدعوكم نادي العلوم لمشاهدة مشاريع الطلبة وتجربة المحاكاة التفاعلية في القاعة الكبرى.\n\nالدخول مفتوح لجميع الصفوف وأولياء الأمور.', font: 'Cairo', weight: 400, size: 20, lineHeight: 1.7, align: 'right', dir: 'rtl', color: afaq.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 492, w: 520, h: 190, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'div', type: 'ornament', name: 'فاصل زخرفي', ornament: 'divider', x: 120, y: 748, w: 460, h: 36, rotation: 0, opacity: 0.9, color: afaq.accent, strokeWidth: 2.5, role: 'accent' },
          { id: 'footer', type: 'text', name: 'الزمان والمكان', text: 'الأربعاء · 10:00 صباحا — 2:00 ظهرا · ساحة المدرسة', font: 'Cairo', weight: 700, size: 20, lineHeight: 1.4, align: 'center', dir: 'rtl', color: afaq.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 70, y: 820, w: 560, h: 52, rotation: 0, opacity: 1, role: 'ink' },
        ],
      },
    },
    {
      id: 'art-exhibition',
      title: 'معرض فني طلابي',
      category: 'فن وتصميم',
      doc: {
        version: 1,
        title: 'معرض فني طلابي',
        size: 'a4-p',
        background: terra.bg,
        themeId: terra.id,
        elements: [
          { id: 'arch', type: 'ornament', name: 'قوس معماري', ornament: 'arch', x: 70, y: 56, w: 560, h: 420, rotation: 0, opacity: 0.25, color: terra.primary, strokeWidth: 4, role: 'primary' },
          { id: 'accent-dot', type: 'shape', name: 'دائرة لونية', shape: 'circle', x: 84, y: 124, w: 150, h: 150, rotation: 0, opacity: 0.85, fill: terra.accent, stroke: '', strokeWidth: 0, radius: 0, role: 'accent' },
          { id: 'title', type: 'text', name: 'العنوان الرئيسي', text: 'معرض\nالأثر واللون', font: 'Serif', weight: 900, size: 64, lineHeight: 1.2, align: 'right', dir: 'rtl', color: terra.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 250, y: 126, w: 380, h: 175, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'sub', type: 'text', name: 'العنوان الفرعي', text: 'أعمال طلبة مسار الفن والتصميم', font: 'Cairo', weight: 700, size: 24, lineHeight: 1.4, align: 'right', dir: 'rtl', color: terra.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 340, w: 540, h: 48, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'wave', type: 'shape', name: 'موجة فاصلة', shape: 'wave', x: 70, y: 420, w: 560, h: 52, rotation: 0, opacity: 0.9, fill: '', stroke: terra.primary, strokeWidth: 4, radius: 0, role: 'primary' },
          { id: 'body', type: 'text', name: 'وصف المعرض', text: 'ملصقات مطبوعة، دراسات منظور، زخارف هندسية، ودفاتر تطور الأفكار خلال الفصل الدراسي.', font: 'Cairo', weight: 400, size: 22, lineHeight: 1.75, align: 'right', dir: 'rtl', color: terra.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 510, w: 540, h: 150, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'bar', type: 'shape', name: 'شريط سفلي', shape: 'rect', x: 64, y: 770, w: 572, h: 130, rotation: 0, opacity: 1, fill: terra.primary, stroke: '', strokeWidth: 0, radius: 20, role: 'primary' },
          { id: 'info', type: 'text', name: 'موعد الافتتاح', text: 'الخميس · القاعة الثقافية · الساعة 11:00 صباحا', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.4, align: 'center', dir: 'rtl', color: terra.onPrimary, bg: '', outlineColor: '', outlineWidth: 0, x: 92, y: 814, w: 516, h: 48, rotation: 0, opacity: 1, role: 'onPrimary' },
        ],
      },
    },
    {
      id: 'reading-campaign',
      title: 'حملة قراءة مدرسية',
      category: 'منشور مربع',
      doc: {
        version: 1,
        title: 'حملة قراءة',
        size: 'square',
        background: em.bg,
        themeId: em.id,
        elements: [
          { id: 'frame', type: 'ornament', name: 'إطار ركني', ornament: 'corner-frame', x: 48, y: 48, w: 704, h: 704, rotation: 0, opacity: 0.8, color: em.accent, strokeWidth: 3, role: 'accent' },
          { id: 'tag', type: 'shape', name: 'شارة', shape: 'rect', x: 450, y: 96, w: 250, h: 52, rotation: 0, opacity: 1, fill: em.primary, stroke: '', strokeWidth: 0, radius: 26, role: 'primary' },
          { id: 'tag-t', type: 'text', name: 'نص الشارة', text: 'مبادرة المكتبة المدرسية', font: 'Cairo', weight: 700, size: 19, lineHeight: 1.2, align: 'center', dir: 'rtl', color: em.bg, bg: '', outlineColor: '', outlineWidth: 0, x: 462, y: 108, w: 226, h: 32, rotation: 0, opacity: 1, role: 'onPrimary' },
          { id: 'title', type: 'text', name: 'العنوان', text: 'ربع ساعة قراءة\nكل يوم', font: 'Cairo', weight: 900, size: 62, lineHeight: 1.25, align: 'right', dir: 'rtl', color: em.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 204, w: 600, h: 175, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'body', type: 'text', name: 'التفاصيل', text: 'استعر كتابا من رفوف المكتبة وشارك زملاءك ملخصا قصيرا في نهاية الأسبوع.', font: 'Cairo', weight: 400, size: 24, lineHeight: 1.65, align: 'right', dir: 'rtl', color: em.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 110, y: 426, w: 590, h: 120, rotation: 0, opacity: 1, role: 'muted' },
          { id: 'foot', type: 'text', name: 'تذييل', text: 'طوال شهر القراءة · المكتبة مفتوحة في الاستراحة', font: 'Cairo', weight: 700, size: 20, lineHeight: 1.4, align: 'right', dir: 'rtl', color: em.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 110, y: 636, w: 590, h: 48, rotation: 0, opacity: 1, role: 'primary' },
        ],
      },
    },
    {
      id: 'sports-match',
      title: 'مباراة رياضية',
      category: 'منشور مربع',
      doc: {
        version: 1,
        title: 'مباراة رياضية',
        size: 'square',
        background: night.bg,
        themeId: night.id,
        elements: [
          { id: 'diag', type: 'shape', name: 'كتلة هندسية', shape: 'triangle', x: 420, y: 48, w: 332, h: 320, rotation: 0, opacity: 0.25, fill: night.primary, stroke: '', strokeWidth: 0, radius: 0, role: 'primary' },
          { id: 'dots', type: 'ornament', name: 'شبكة نقاط', ornament: 'dots-grid', x: 56, y: 56, w: 180, h: 120, rotation: 0, opacity: 0.55, color: night.accent, strokeWidth: 2, role: 'accent' },
          { id: 'title', type: 'text', name: 'عنوان المباراة', text: 'نهائي دوري\nالمدرسة', font: 'Cairo', weight: 900, size: 64, lineHeight: 1.18, align: 'right', dir: 'rtl', color: night.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 96, y: 170, w: 620, h: 170, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'vs-box', type: 'shape', name: 'بطاقة الفريقين', shape: 'rect', x: 88, y: 396, w: 624, h: 150, rotation: 0, opacity: 1, fill: night.surface, stroke: night.primary, strokeWidth: 2.5, radius: 24, role: 'surface' },
          { id: 'teams', type: 'text', name: 'الفريقان', text: 'فريق العاشر  ×  فريق الحادي عشر', font: 'Cairo', weight: 900, size: 32, lineHeight: 1.3, align: 'center', dir: 'rtl', color: night.accent, bg: '', outlineColor: '', outlineWidth: 0, x: 112, y: 446, w: 576, h: 64, rotation: 0, opacity: 1, role: 'accent' },
          { id: 'meta', type: 'text', name: 'الوقت والملعب', text: 'الأحد · 12:30 ظهرا · الملعب الرئيسي', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.4, align: 'center', dir: 'rtl', color: night.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 112, y: 632, w: 576, h: 50, rotation: 0, opacity: 1, role: 'ink' },
        ],
      },
    },
    {
      id: 'beach-cleanup',
      title: 'حملة تنظيف البيئة',
      category: 'مجتمعي',
      doc: {
        version: 1,
        title: 'حملة تنظيف الشاطئ والبيئة',
        size: 'a4-p',
        background: em.bg,
        themeId: em.id,
        elements: [
          { id: 'wave1', type: 'shape', name: 'موجة خلفية', shape: 'wave', x: 48, y: 64, w: 604, h: 72, rotation: 0, opacity: 0.9, fill: '', stroke: em.primary, strokeWidth: 5, radius: 0, role: 'primary' },
          { id: 'title', type: 'text', name: 'العنوان الرئيسي', text: 'حملة تنظيف\nالشاطئ والحديقة', font: 'Cairo', weight: 900, size: 54, lineHeight: 1.25, align: 'right', dir: 'rtl', color: em.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 80, y: 176, w: 550, h: 155, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'sub', type: 'text', name: 'الشعار', text: 'يد بيد لبيئة نظيفة ومستدامة', font: 'Cairo', weight: 700, size: 26, lineHeight: 1.4, align: 'right', dir: 'rtl', color: em.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 80, y: 356, w: 550, h: 52, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'box', type: 'shape', name: 'صندوق التطوع', shape: 'rect', x: 64, y: 452, w: 572, h: 270, rotation: 0, opacity: 1, fill: em.surface, stroke: '', strokeWidth: 0, radius: 22, role: 'surface' },
          { id: 'body', type: 'text', name: 'تفاصيل التطوع', text: '• توفير القفازات وأكياس الفرز عند نقطة التجمع.\n• فرز البلاستيك والورق لإعادة التدوير.\n• شهادة مشاركة مجتمعية للمتطوعين.', font: 'Cairo', weight: 600, size: 21, lineHeight: 1.85, align: 'right', dir: 'rtl', color: em.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 92, y: 492, w: 516, h: 200, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'cta', type: 'shape', name: 'شريط الموعد', shape: 'rect', x: 64, y: 782, w: 572, h: 112, rotation: 0, opacity: 1, fill: em.primary, stroke: '', strokeWidth: 0, radius: 18, role: 'primary' },
          { id: 'cta-t', type: 'text', name: 'الموعد', text: 'السبت · 8:30 صباحا · نقطة التجمع عند البوابة الشرقية', font: 'Cairo', weight: 700, size: 20, lineHeight: 1.4, align: 'center', dir: 'rtl', color: em.onPrimary, bg: '', outlineColor: '', outlineWidth: 0, x: 86, y: 818, w: 528, h: 46, rotation: 0, opacity: 1, role: 'onPrimary' },
        ],
      },
    },
    {
      id: 'school-play',
      title: 'مسرحية مدرسية',
      category: 'ثقافة',
      doc: {
        version: 1,
        title: 'مسرحية مدرسية',
        size: 'a4-p',
        background: night.bg,
        themeId: night.id,
        elements: [
          { id: 'star', type: 'shape', name: 'نجمة المسرح', shape: 'star', x: 280, y: 66, w: 140, h: 140, rotation: 0, opacity: 0.9, fill: night.accent, stroke: '', strokeWidth: 0, radius: 0, role: 'accent' },
          { id: 'kicker', type: 'text', name: 'تقديم', text: 'يقدّم فريق المسرح المدرسي', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.3, align: 'center', dir: 'rtl', color: night.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 236, w: 500, h: 42, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'title', type: 'text', name: 'اسم المسرحية', text: 'حكاية النور\nفوق الجسر', font: 'Serif', weight: 900, size: 60, lineHeight: 1.25, align: 'center', dir: 'rtl', color: night.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 76, y: 300, w: 548, h: 170, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'div', type: 'ornament', name: 'فاصل', ornament: 'divider', x: 130, y: 500, w: 440, h: 36, rotation: 0, opacity: 0.9, color: night.accent, strokeWidth: 2.5, role: 'accent' },
          { id: 'body', type: 'text', name: 'نبذة العرض', text: 'عرض مسرحي طلابي من فصلين يجمع التمثيل الحي والمؤثرات الصوتية والديكور المصمم بأيدي الطلبة.', font: 'Cairo', weight: 400, size: 21, lineHeight: 1.75, align: 'center', dir: 'rtl', color: night.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 94, y: 568, w: 512, h: 130, rotation: 0, opacity: 1, role: 'muted' },
          { id: 'date', type: 'text', name: 'التوقيت', text: 'الثلاثاء القادم · 1:00 ظهرا · مسرح المدرسة', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.4, align: 'center', dir: 'rtl', color: night.accent, bg: '', outlineColor: '', outlineWidth: 0, x: 84, y: 812, w: 532, h: 52, rotation: 0, opacity: 1, role: 'accent' },
        ],
      },
    },
    {
      id: 'book-donation',
      title: 'حملة تبرع بالكتب',
      category: 'قصة 9:16',
      doc: {
        version: 1,
        title: 'تبرع بالكتب',
        size: 'story',
        background: coral.bg,
        themeId: coral.id,
        elements: [
          { id: 'top-band', type: 'shape', name: 'خلفية علوية', shape: 'rect', x: 0, y: 0, w: 540, h: 280, rotation: 0, opacity: 1, fill: coral.primary, stroke: '', strokeWidth: 0, radius: 0, role: 'primary' },
          { id: 'title', type: 'text', name: 'العنوان', text: 'كتابك القديم\nبداية جديدة', font: 'Cairo', weight: 900, size: 46, lineHeight: 1.25, align: 'center', dir: 'rtl', color: coral.bg, bg: '', outlineColor: '', outlineWidth: 0, x: 48, y: 78, w: 444, h: 140, rotation: 0, opacity: 1, role: 'onPrimary' },
          { id: 'card', type: 'shape', name: 'بطاقة الحملة', shape: 'rect', x: 48, y: 334, w: 444, h: 360, rotation: 0, opacity: 1, fill: coral.surface, stroke: coral.accent, strokeWidth: 2, radius: 24, role: 'surface' },
          { id: 'sub', type: 'text', name: 'عنوان فرعي', text: 'حملة التبرع بالكتب والمراجع', font: 'Cairo', weight: 700, size: 24, lineHeight: 1.4, align: 'center', dir: 'rtl', color: coral.accent, bg: '', outlineColor: '', outlineWidth: 0, x: 70, y: 374, w: 400, h: 50, rotation: 0, opacity: 1, role: 'accent' },
          { id: 'body', type: 'text', name: 'الشروط', text: 'نستقبل القصص والروايات والمراجع الدراسية بحالة جيدة لتوزيعها على مكتبات الصفوف.', font: 'Cairo', weight: 400, size: 20, lineHeight: 1.75, align: 'center', dir: 'rtl', color: coral.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 74, y: 452, w: 392, h: 190, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'arrow', type: 'shape', name: 'سهم', shape: 'arrow', x: 180, y: 742, w: 180, h: 44, rotation: 0, opacity: 0.9, fill: coral.accent, stroke: '', strokeWidth: 0, radius: 0, role: 'accent' },
          { id: 'foot', type: 'text', name: 'نقطة الاستلام', text: 'سلّم الكتب في المكتبة من الأحد إلى الخميس', font: 'Cairo', weight: 700, size: 19, lineHeight: 1.4, align: 'center', dir: 'rtl', color: coral.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 52, y: 824, w: 436, h: 54, rotation: 0, opacity: 1, role: 'ink' },
        ],
      },
    },
    {
      id: 'certificate',
      title: 'شهادة شكر وتقدير',
      category: 'شهادة A4 أفقي',
      doc: {
        version: 1,
        title: 'شهادة شكر وتقدير',
        size: 'a4-l',
        background: royal.bg,
        themeId: royal.id,
        elements: [
          { id: 'outer', type: 'shape', name: 'إطار الشهادة', shape: 'rect', x: 46, y: 46, w: 898, h: 608, rotation: 0, opacity: 1, fill: '', stroke: royal.primary, strokeWidth: 4, radius: 18, role: 'primary' },
          { id: 'corners', type: 'ornament', name: 'زخرفة الأركان', ornament: 'corner-frame', x: 64, y: 64, w: 862, h: 572, rotation: 0, opacity: 0.95, color: royal.accent, strokeWidth: 3, role: 'accent' },
          { id: 'title', type: 'text', name: 'عنوان الشهادة', text: 'شهادة شكر وتقدير', font: 'Serif', weight: 900, size: 52, lineHeight: 1.25, align: 'center', dir: 'rtl', color: royal.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 160, y: 108, w: 670, h: 78, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'div', type: 'ornament', name: 'فاصل ذهبي', ornament: 'divider', x: 265, y: 196, w: 460, h: 32, rotation: 0, opacity: 1, color: royal.accent, strokeWidth: 2.5, role: 'accent' },
          { id: 'intro', type: 'text', name: 'مقدمة', text: 'تتقدم إدارة المدرسة بجزيل الشكر والتقدير إلى الطالب / الطالبة:', font: 'Cairo', weight: 600, size: 22, lineHeight: 1.5, align: 'center', dir: 'rtl', color: royal.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 130, y: 248, w: 730, h: 44, rotation: 0, opacity: 1, role: 'muted' },
          { id: 'student', type: 'text', name: 'اسم المكرّم', text: '[اكتب الاسم الكامل هنا]', font: 'Cairo', weight: 900, size: 38, lineHeight: 1.3, align: 'center', dir: 'rtl', color: royal.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 170, y: 312, w: 650, h: 62, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'reason', type: 'text', name: 'سبب التكريم', text: 'تقديرا لجهوده المتميزة ومشاركته الفاعلة في الأنشطة الإبداعية خلال العام الدراسي.', font: 'Cairo', weight: 400, size: 22, lineHeight: 1.6, align: 'center', dir: 'rtl', color: royal.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 130, y: 398, w: 730, h: 74, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'sign-r', type: 'text', name: 'توقيع المشرف', text: 'مشرف النشاط\n........................', font: 'Cairo', weight: 700, size: 18, lineHeight: 1.6, align: 'center', dir: 'rtl', color: royal.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 640, y: 518, w: 220, h: 72, rotation: 0, opacity: 1, role: 'muted' },
          { id: 'sign-l', type: 'text', name: 'توقيع الإدارة', text: 'إدارة المدرسة\n........................', font: 'Cairo', weight: 700, size: 18, lineHeight: 1.6, align: 'center', dir: 'rtl', color: royal.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 130, y: 518, w: 220, h: 72, rotation: 0, opacity: 1, role: 'muted' },
        ],
      },
    },
    {
      id: 'design-workshop',
      title: 'ورشة التصميم الرقمي',
      category: 'A3 عمودي',
      doc: {
        version: 1,
        title: 'ورشة التصميم الرقمي',
        size: 'a3-p',
        background: afaq.bg,
        themeId: afaq.id,
        elements: [
          { id: 'side', type: 'shape', name: 'عمود جانبي', shape: 'rect', x: 48, y: 54, w: 24, h: 882, rotation: 0, opacity: 1, fill: afaq.accent, stroke: '', strokeWidth: 0, radius: 12, role: 'accent' },
          { id: 'kicker', type: 'text', name: 'ورشة تطبيقية', text: 'WORKSHOP · BTEC ART & DESIGN', font: 'Monospace', weight: 700, size: 18, lineHeight: 1.3, align: 'left', dir: 'ltr', color: afaq.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 74, w: 540, h: 36, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'title', type: 'text', name: 'العنوان', text: 'أساسيات تصميم\nالملصق المطبوع', font: 'Cairo', weight: 900, size: 54, lineHeight: 1.22, align: 'right', dir: 'rtl', color: afaq.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 140, w: 540, h: 150, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'body', type: 'text', name: 'المحاور', text: 'محاور الورشة:\n1. بناء الشبكة والهوامش الآمنة للطباعة.\n2. اختيار الألوان المتباينة والتسلسل الخطي.\n3. تجهيز الملف بدقة 300 نقطة لكل بوصة.', font: 'Cairo', weight: 600, size: 22, lineHeight: 1.8, align: 'right', dir: 'rtl', color: afaq.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 360, w: 540, h: 250, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'box', type: 'shape', name: 'شريط التسجيل', shape: 'rect', x: 100, y: 760, w: 540, h: 136, rotation: 0, opacity: 1, fill: afaq.primary, stroke: '', strokeWidth: 0, radius: 20, role: 'primary' },
          { id: 'cta', type: 'text', name: 'التسجيل', text: 'الاثنين · مختبر الحاسوب رقم 2 · المقاعد محدودة', font: 'Cairo', weight: 700, size: 21, lineHeight: 1.4, align: 'center', dir: 'rtl', color: afaq.onPrimary, bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 806, w: 500, h: 48, rotation: 0, opacity: 1, role: 'onPrimary' },
        ],
      },
    },
    {
      id: 'invitation-card',
      title: 'بطاقة دعوة مدرسية',
      category: 'بطاقة',
      doc: {
        version: 1,
        title: 'بطاقة دعوة',
        size: 'card',
        background: royal.bg,
        themeId: royal.id,
        elements: [
          { id: 'panel', type: 'shape', name: 'لوح جانبي', shape: 'rect', x: 42, y: 42, w: 260, h: 456, rotation: 0, opacity: 1, fill: royal.primary, stroke: '', strokeWidth: 0, radius: 18, role: 'primary' },
          { id: 'orn', type: 'ornament', name: 'نجمة ثمانية', ornament: 'star-8', x: 92, y: 188, w: 160, h: 160, rotation: 0, opacity: 0.9, color: royal.accent, strokeWidth: 3, role: 'accent' },
          { id: 'title', type: 'text', name: 'عنوان الدعوة', text: 'دعوة حضور\nحفل التكريم السنوي', font: 'Serif', weight: 900, size: 42, lineHeight: 1.3, align: 'right', dir: 'rtl', color: royal.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 340, y: 92, w: 504, h: 130, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'body', type: 'text', name: 'نص الدعوة', text: 'يسعدنا حضوركم لمشاركة الطلبة فرحة عرض مشاريعهم وتكريم المبدعين في القاعة الكبرى.', font: 'Cairo', weight: 400, size: 20, lineHeight: 1.7, align: 'right', dir: 'rtl', color: royal.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 340, y: 248, w: 504, h: 112, rotation: 0, opacity: 1, role: 'muted' },
          { id: 'meta', type: 'text', name: 'التاريخ', text: 'الخميس · الساعة 10:30 صباحا · الدعوة عامة', font: 'Cairo', weight: 700, size: 19, lineHeight: 1.4, align: 'right', dir: 'rtl', color: royal.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 340, y: 410, w: 504, h: 46, rotation: 0, opacity: 1, role: 'primary' },
        ],
      },
    },
    {
      id: 'photo-contest',
      title: 'مسابقة التصوير الضوئي',
      category: 'قصة 9:16',
      doc: {
        version: 1,
        title: 'مسابقة التصوير',
        size: 'story',
        background: night.bg,
        themeId: night.id,
        elements: [
          { id: 'ring', type: 'shape', name: 'عدسة الكاميرا', shape: 'circle', x: 145, y: 84, w: 250, h: 250, rotation: 0, opacity: 0.9, fill: night.surface, stroke: night.accent, strokeWidth: 5, radius: 0, role: 'surface' },
          { id: 'inner-ring', type: 'shape', name: 'قلب العدسة', shape: 'circle', x: 205, y: 144, w: 130, h: 130, rotation: 0, opacity: 0.7, fill: night.primary, stroke: '', strokeWidth: 0, radius: 0, role: 'primary' },
          { id: 'title', type: 'text', name: 'العنوان', text: 'مسابقة\nعدسة الطالب', font: 'Cairo', weight: 900, size: 50, lineHeight: 1.22, align: 'center', dir: 'rtl', color: night.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 46, y: 382, w: 448, h: 145, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'sub', type: 'text', name: 'الموضوع', text: 'موضوع الدورة: «الضوء والظل في مدينتي»', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.4, align: 'center', dir: 'rtl', color: night.accent, bg: '', outlineColor: '', outlineWidth: 0, x: 48, y: 556, w: 444, h: 52, rotation: 0, opacity: 1, role: 'accent' },
          { id: 'body', type: 'text', name: 'الشروط', text: 'ارسل حتى 3 صور أصلية بدقة عالية قبل نهاية الشهر.', font: 'Cairo', weight: 400, size: 20, lineHeight: 1.65, align: 'center', dir: 'rtl', color: night.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 56, y: 642, w: 428, h: 96, rotation: 0, opacity: 0.85, role: 'ink' },
          { id: 'foot', type: 'text', name: 'التسليم', text: 'التسليم لدى مشرف التربية الفنية', font: 'Cairo', weight: 700, size: 19, lineHeight: 1.4, align: 'center', dir: 'rtl', color: night.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 56, y: 822, w: 428, h: 48, rotation: 0, opacity: 1, role: 'primary' },
        ],
      },
    },
    {
      id: 'name-card',
      title: 'بطاقة مشروع ثنائية اللغة',
      category: 'بطاقة',
      doc: {
        version: 1,
        title: 'بطاقة مشروع',
        size: 'card',
        background: terra.bg,
        themeId: terra.id,
        elements: [
          { id: 'top-line', type: 'shape', name: 'خط علوي', shape: 'line', x: 54, y: 64, w: 792, h: 8, rotation: 0, opacity: 1, fill: '', stroke: terra.primary, strokeWidth: 5, radius: 0, role: 'primary' },
          { id: 'title-ar', type: 'text', name: 'العنوان العربي', text: 'استوديو التصميم الطلابي', font: 'Cairo', weight: 900, size: 42, lineHeight: 1.3, align: 'right', dir: 'rtl', color: terra.ink, bg: '', outlineColor: '', outlineWidth: 0, x: 350, y: 112, w: 496, h: 66, rotation: 0, opacity: 1, role: 'ink' },
          { id: 'title-en', type: 'text', name: 'English Title', text: 'Student Design Studio', font: 'Georgia', weight: 700, size: 28, lineHeight: 1.3, align: 'left', dir: 'ltr', color: terra.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 54, y: 194, w: 420, h: 46, rotation: 0, opacity: 1, role: 'primary' },
          { id: 'body', type: 'text', name: 'الوصف', text: 'الهوية البصرية · الملصقات المطبوعة · الرسوم التوضيحية', font: 'Cairo', weight: 600, size: 20, lineHeight: 1.5, align: 'right', dir: 'rtl', color: terra.muted, bg: '', outlineColor: '', outlineWidth: 0, x: 250, y: 332, w: 596, h: 48, rotation: 0, opacity: 1, role: 'muted' },
          { id: 'dots', type: 'ornament', name: 'نقاط زخرفية', ornament: 'dots-grid', x: 54, y: 356, w: 150, h: 110, rotation: 0, opacity: 0.7, color: terra.accent, strokeWidth: 2, role: 'accent' },
          { id: 'contact', type: 'text', name: 'بيانات العرض', text: 'الصف الحادي عشر — مسار الفن والتصميم BTEC', font: 'Cairo', weight: 700, size: 18, lineHeight: 1.4, align: 'right', dir: 'rtl', color: terra.primary, bg: '', outlineColor: '', outlineWidth: 0, x: 250, y: 422, w: 596, h: 44, rotation: 0, opacity: 1, role: 'primary' },
        ],
      },
    },
  ];
}

export const POSTER_TEMPLATES: readonly PosterTemplate[] = makeTemplates();

export interface FixChallenge {
  id: string;
  title: string;
  problemSummary: string;
  fixExplanation: string;
  before: PosterDoc;
  after: PosterDoc;
}

export const FIX_CHALLENGES: readonly FixChallenge[] = [
  {
    id: 'fix-contrast',
    title: '1. تباين ضعيف لا يُقرأ',
    problemSummary: 'لون العنوان والنص قريب جدا من لون الخلفية، مما يفشل في اختبار التباين (أقل من 4.5:1).',
    fixExplanation: 'اختر لونا داكنا للنص على خلفية فاتحة (أو خلفية داكنة لنص فاتح) حتى يرتفع التباين ويختفي التنبيه.',
    before: {
      version: 1,
      title: 'إصلاح التباين',
      size: 'square',
      background: '#DCE3EA',
      themeId: 'afaq',
      elements: [
        { id: 'f1-t', type: 'text', name: 'العنوان', text: 'أسبوع الابتكار الطلابي', font: 'Cairo', weight: 900, size: 48, lineHeight: 1.25, align: 'center', dir: 'rtl', color: '#A5B4C2', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 180, w: 620, h: 120, rotation: 0, opacity: 1 },
        { id: 'f1-b', type: 'text', name: 'المتن', text: 'تُعرض المشاريع يوم الأربعاء في القاعة الكبرى الساعة العاشرة صباحا.', font: 'Cairo', weight: 600, size: 22, lineHeight: 1.6, align: 'center', dir: 'rtl', color: '#9BA9B8', bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 360, w: 600, h: 120, rotation: 0, opacity: 1 },
      ],
    },
    after: {
      version: 1,
      title: 'إصلاح التباين (مصحّح)',
      size: 'square',
      background: '#F7F3E9',
      themeId: 'afaq',
      elements: [
        { id: 'f1-t', type: 'text', name: 'العنوان', text: 'أسبوع الابتكار الطلابي', font: 'Cairo', weight: 900, size: 48, lineHeight: 1.25, align: 'center', dir: 'rtl', color: '#1E4E68', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 180, w: 620, h: 120, rotation: 0, opacity: 1 },
        { id: 'f1-b', type: 'text', name: 'المتن', text: 'تُعرض المشاريع يوم الأربعاء في القاعة الكبرى الساعة العاشرة صباحا.', font: 'Cairo', weight: 600, size: 22, lineHeight: 1.6, align: 'center', dir: 'rtl', color: '#17252E', bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 360, w: 600, h: 120, rotation: 0, opacity: 1 },
      ],
    },
  },
  {
    id: 'fix-margins',
    title: '2. عناصر خارج الهوامش الآمنة',
    problemSummary: 'النصوص تلتصق بحواف الورقة وتخرج عن الهامش الآمن، فيُحتمل قصّها عند الطباعة.',
    fixExplanation: 'اسحب العناصر إلى الداخل لتستقر داخل خطوط الهامش الآمن المتقطعة.',
    before: {
      version: 1,
      title: 'إصلاح الهوامش',
      size: 'a4-p',
      background: '#F7F3E9',
      themeId: 'afaq',
      elements: [
        { id: 'f2-t', type: 'text', name: 'العنوان', text: 'معرض الكتاب السنوي', font: 'Cairo', weight: 900, size: 48, lineHeight: 1.2, align: 'right', dir: 'rtl', color: '#1E4E68', bg: '', outlineColor: '', outlineWidth: 0, x: 180, y: 8, w: 516, h: 90, rotation: 0, opacity: 1 },
        { id: 'f2-b', type: 'text', name: 'التفاصيل', text: 'خصومات وتبادل كتب في مكتبة المدرسة طوال الأسبوع.', font: 'Cairo', weight: 600, size: 22, lineHeight: 1.6, align: 'right', dir: 'rtl', color: '#17252E', bg: '', outlineColor: '', outlineWidth: 0, x: 8, y: 908, w: 500, h: 78, rotation: 0, opacity: 1 },
      ],
    },
    after: {
      version: 1,
      title: 'إصلاح الهوامش (مصحّح)',
      size: 'a4-p',
      background: '#F7F3E9',
      themeId: 'afaq',
      elements: [
        { id: 'f2-t', type: 'text', name: 'العنوان', text: 'معرض الكتاب السنوي', font: 'Cairo', weight: 900, size: 48, lineHeight: 1.2, align: 'right', dir: 'rtl', color: '#1E4E68', bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 90, w: 516, h: 90, rotation: 0, opacity: 1 },
        { id: 'f2-b', type: 'text', name: 'التفاصيل', text: 'خصومات وتبادل كتب في مكتبة المدرسة طوال الأسبوع.', font: 'Cairo', weight: 600, size: 22, lineHeight: 1.6, align: 'right', dir: 'rtl', color: '#17252E', bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 240, w: 516, h: 90, rotation: 0, opacity: 1 },
      ],
    },
  },
  {
    id: 'fix-overlap-hierarchy',
    title: '3. تداخل النصوص وغياب التسلسل',
    problemSummary: 'النصان متداخلان فوق بعضهما وبنفس الحجم تقريبا، فلا يبرز العنوان ولا يُقرأ المتن.',
    fixExplanation: 'افصل الصندوقين رأسيا واجعل العنوان أكبر بنسبة واضحة (مثلا 48px مقابل 22px للمتن).',
    before: {
      version: 1,
      title: 'إصلاح التداخل والتسلسل',
      size: 'square',
      background: '#F4F7F4',
      themeId: 'emerald',
      elements: [
        { id: 'f3-t', type: 'text', name: 'العنوان', text: 'نادي الزراعة المدرسية', font: 'Cairo', weight: 700, size: 26, lineHeight: 1.4, align: 'right', dir: 'rtl', color: '#1B5E4A', bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 240, w: 560, h: 90, rotation: 0, opacity: 1 },
        { id: 'f3-b', type: 'text', name: 'الوصف', text: 'انضم إلينا لغرس الأشجار وتعلم الري الموفر للمياه كل يوم خميس.', font: 'Cairo', weight: 600, size: 24, lineHeight: 1.5, align: 'right', dir: 'rtl', color: '#142923', bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 274, w: 560, h: 120, rotation: 0, opacity: 1 },
      ],
    },
    after: {
      version: 1,
      title: 'إصلاح التداخل والتسلسل (مصحّح)',
      size: 'square',
      background: '#F4F7F4',
      themeId: 'emerald',
      elements: [
        { id: 'f3-t', type: 'text', name: 'العنوان', text: 'نادي الزراعة المدرسية', font: 'Cairo', weight: 900, size: 52, lineHeight: 1.25, align: 'right', dir: 'rtl', color: '#1B5E4A', bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 170, w: 600, h: 110, rotation: 0, opacity: 1 },
        { id: 'f3-b', type: 'text', name: 'الوصف', text: 'انضم إلينا لغرس الأشجار وتعلم الري الموفر للمياه كل يوم خميس.', font: 'Cairo', weight: 400, size: 22, lineHeight: 1.65, align: 'right', dir: 'rtl', color: '#142923', bg: '', outlineColor: '', outlineWidth: 0, x: 100, y: 330, w: 600, h: 120, rotation: 0, opacity: 1 },
      ],
    },
  },
  {
    id: 'fix-clutter',
    title: '4. ازدحام الخطوط والألوان',
    problemSummary: 'يجمع الملصق 4 خطوط و6 ألوان متنافرة بلا هوية موحدة.',
    fixExplanation: 'وحّد الخطوط في خطين على الأكثر وطبّق لوحة لونية واحدة من 3–4 ألوان متناغمة.',
    before: {
      version: 1,
      title: 'إصلاح الخطوط والألوان',
      size: 'square',
      background: '#FFFDF7',
      themeId: 'coral',
      elements: [
        { id: 'f4-s1', type: 'shape', name: 'دائرة 1', shape: 'circle', x: 70, y: 70, w: 100, h: 100, rotation: 0, opacity: 1, fill: '#9C27B0', stroke: '', strokeWidth: 0, radius: 0 },
        { id: 'f4-s2', type: 'shape', name: 'مربع 2', shape: 'rect', x: 620, y: 70, w: 100, h: 100, rotation: 0, opacity: 1, fill: '#009688', stroke: '', strokeWidth: 0, radius: 14 },
        { id: 'f4-t1', type: 'text', name: 'العنوان', text: 'حفل المواهب', font: 'Cairo', weight: 900, size: 48, lineHeight: 1.2, align: 'center', dir: 'rtl', color: '#C94236', bg: '', outlineColor: '', outlineWidth: 0, x: 180, y: 120, w: 440, h: 80, rotation: 0, opacity: 1 },
        { id: 'f4-t2', type: 'text', name: 'الفرعي', text: 'مسابقة الرسم والشعر', font: 'Serif', weight: 700, size: 28, lineHeight: 1.3, align: 'center', dir: 'rtl', color: '#1F6E8C', bg: '', outlineColor: '', outlineWidth: 0, x: 160, y: 260, w: 480, h: 56, rotation: 0, opacity: 1 },
        { id: 'f4-t3', type: 'text', name: 'التفاصيل', text: 'التسجيل مفتوح طوال الأسبوع في غرفة النشاط.', font: 'Tahoma', weight: 600, size: 22, lineHeight: 1.5, align: 'center', dir: 'rtl', color: '#2E7D32', bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 380, w: 560, h: 70, rotation: 0, opacity: 1 },
        { id: 'f4-t4', type: 'text', name: 'التذييل', text: 'THURSDAY 11:00 AM', font: 'Monospace', weight: 700, size: 18, lineHeight: 1.4, align: 'center', dir: 'ltr', color: '#4E342E', bg: '', outlineColor: '', outlineWidth: 0, x: 180, y: 540, w: 440, h: 48, rotation: 0, opacity: 1 },
      ],
    },
    after: {
      version: 1,
      title: 'إصلاح الخطوط والألوان (مصحّح)',
      size: 'square',
      background: '#FFFDF7',
      themeId: 'coral',
      elements: [
        { id: 'f4-s1', type: 'shape', name: 'دائرة 1', shape: 'circle', x: 70, y: 70, w: 96, h: 96, rotation: 0, opacity: 1, fill: '#C94236', stroke: '', strokeWidth: 0, radius: 0 },
        { id: 'f4-s2', type: 'shape', name: 'مربع 2', shape: 'rect', x: 634, y: 70, w: 96, h: 96, rotation: 0, opacity: 1, fill: '#1F6E8C', stroke: '', strokeWidth: 0, radius: 14 },
        { id: 'f4-t1', type: 'text', name: 'العنوان', text: 'حفل المواهب', font: 'Cairo', weight: 900, size: 52, lineHeight: 1.2, align: 'center', dir: 'rtl', color: '#C94236', bg: '', outlineColor: '', outlineWidth: 0, x: 180, y: 120, w: 440, h: 80, rotation: 0, opacity: 1 },
        { id: 'f4-t2', type: 'text', name: 'الفرعي', text: 'مسابقة الرسم والشعر', font: 'Cairo', weight: 700, size: 28, lineHeight: 1.3, align: 'center', dir: 'rtl', color: '#1F6E8C', bg: '', outlineColor: '', outlineWidth: 0, x: 160, y: 260, w: 480, h: 56, rotation: 0, opacity: 1 },
        { id: 'f4-t3', type: 'text', name: 'التفاصيل', text: 'التسجيل مفتوح طوال الأسبوع في غرفة النشاط.', font: 'Cairo', weight: 400, size: 22, lineHeight: 1.5, align: 'center', dir: 'rtl', color: '#1F242B', bg: '', outlineColor: '', outlineWidth: 0, x: 120, y: 380, w: 560, h: 70, rotation: 0, opacity: 1 },
        { id: 'f4-t4', type: 'text', name: 'التذييل', text: 'THURSDAY 11:00 AM', font: 'Cairo', weight: 700, size: 19, lineHeight: 1.4, align: 'center', dir: 'ltr', color: '#1F242B', bg: '', outlineColor: '', outlineWidth: 0, x: 180, y: 540, w: 440, h: 48, rotation: 0, opacity: 1 },
      ],
    },
  },
  {
    id: 'fix-tiny-text',
    title: '5. نص صغير جدا على مقاس A4',
    problemSummary: 'التفاصيل مكتوبة بحجم 10px وهو أصغر بكثير من أن يُقرأ على ملصق مطبوع، مع عنوان فرعي باهت.',
    fixExplanation: 'ارفع حجم المتن إلى 18px فأكثر وعزّز تباين العنوان الفرعي فوق الخلفية الداكنة.',
    before: {
      version: 1,
      title: 'إصلاح حجم النص',
      size: 'a4-p',
      background: '#101C2C',
      themeId: 'midnight',
      elements: [
        { id: 'f5-t', type: 'text', name: 'العنوان', text: 'ليلة الفلك والنجوم', font: 'Cairo', weight: 900, size: 50, lineHeight: 1.25, align: 'center', dir: 'rtl', color: '#F5F7FA', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 140, w: 520, h: 100, rotation: 0, opacity: 1 },
        { id: 'f5-s', type: 'text', name: 'العنوان الفرعي', text: 'رصد القمر والكواكب بالتلسكوب', font: 'Cairo', weight: 700, size: 22, lineHeight: 1.4, align: 'center', dir: 'rtl', color: '#273A54', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 290, w: 520, h: 60, rotation: 0, opacity: 1 },
        { id: 'f5-b', type: 'text', name: 'التفاصيل', text: 'الموعد يوم الخميس الساعة السادسة مساء على سطح المبنى العلمي بإشراف معلم الفيزياء.', font: 'Cairo', weight: 400, size: 10, lineHeight: 1.5, align: 'center', dir: 'rtl', color: '#F5F7FA', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 420, w: 520, h: 110, rotation: 0, opacity: 1 },
      ],
    },
    after: {
      version: 1,
      title: 'إصلاح حجم النص (مصحّح)',
      size: 'a4-p',
      background: '#101C2C',
      themeId: 'midnight',
      elements: [
        { id: 'f5-t', type: 'text', name: 'العنوان', text: 'ليلة الفلك والنجوم', font: 'Cairo', weight: 900, size: 52, lineHeight: 1.25, align: 'center', dir: 'rtl', color: '#F5F7FA', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 140, w: 520, h: 100, rotation: 0, opacity: 1 },
        { id: 'f5-s', type: 'text', name: 'العنوان الفرعي', text: 'رصد القمر والكواكب بالتلسكوب', font: 'Cairo', weight: 700, size: 26, lineHeight: 1.4, align: 'center', dir: 'rtl', color: '#F5B73B', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 290, w: 520, h: 60, rotation: 0, opacity: 1 },
        { id: 'f5-b', type: 'text', name: 'التفاصيل', text: 'الموعد يوم الخميس الساعة السادسة مساء على سطح المبنى العلمي بإشراف معلم الفيزياء.', font: 'Cairo', weight: 400, size: 22, lineHeight: 1.7, align: 'center', dir: 'rtl', color: '#F5F7FA', bg: '', outlineColor: '', outlineWidth: 0, x: 90, y: 420, w: 520, h: 140, rotation: 0, opacity: 1 },
      ],
    },
  },
];
