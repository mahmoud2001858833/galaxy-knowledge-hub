import type { WireframeProject } from './wireframe-model';

export interface WireframeTemplateInfo {
  id: 'homework' | 'shop' | 'clinic' | 'club';
  label: string;
  description: string;
  project: WireframeProject;
}

export const WIREFRAME_TEMPLATES: readonly WireframeTemplateInfo[] = [
  {
    id: 'homework',
    label: 'تطبيق واجبات',
    description: 'تطبيق هاتف لمتابعة الواجبات المدرسية وتسليمها',
    project: {
      version: 1,
      name: 'تطبيق واجباتي',
      device: 'phone',
      dir: 'rtl',
      style: 'medium',
      paletteId: 'ocean',
      gridSize: 8,
      screens: [
        {
          id: 'hw-home',
          name: 'الواجبات',
          width: 375,
          elements: [
            { id: 'h1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'واجباتي المدرسية', fontSize: 16 },
            { id: 'h2', type: 'search', x: 16, y: 72, w: 344, h: 48, text: 'ابحث عن مادة أو واجب...', fontSize: 14 },
            { id: 'h3', type: 'tabs', x: 16, y: 136, w: 344, h: 48, text: 'تصنيف', fontSize: 13, items: ['اليوم', 'هذا الأسبوع', 'المسلّمة'] },
            { id: 'h4', type: 'progress', x: 16, y: 200, w: 344, h: 44, text: 'إنجاز الأسبوع: 3 من 4', fontSize: 13, progress: 75 },
            { id: 'h5', type: 'card', x: 16, y: 264, w: 344, h: 144, text: 'تقرير وحدة تصميم الواجهات — تكنولوجيا المعلومات', fontSize: 15 },
            { id: 'h6', type: 'button', x: 184, y: 344, w: 160, h: 48, text: 'عرض التفاصيل', fontSize: 14, linkTo: 'hw-detail' },
            { id: 'h7', type: 'list', x: 16, y: 424, w: 344, h: 176, text: 'واجبات قادمة', fontSize: 14, items: ['تمرين قواعد البيانات — غدا', 'مشروع الشبكات — الخميس', 'مراجعة الأمن السيبراني — الأحد'] },
            { id: 'h8', type: 'bottomnav', x: 0, y: 748, w: 375, h: 64, text: 'تنقل', fontSize: 12, items: ['الواجبات', 'التقويم', 'حسابي'], linkTo: 'hw-submit' },
          ],
        },
        {
          id: 'hw-detail',
          name: 'تفاصيل الواجب',
          width: 375,
          elements: [
            { id: 'd1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'تفاصيل الواجب', fontSize: 16 },
            { id: 'd2', type: 'secondary-button', x: 248, y: 72, w: 112, h: 48, text: 'رجوع', fontSize: 14, linkTo: 'hw-home' },
            { id: 'd3', type: 'heading', x: 16, y: 136, w: 344, h: 40, text: 'تصميم واجهات تطبيق تعليمي', fontSize: 20 },
            { id: 'd4', type: 'text', x: 16, y: 184, w: 344, h: 80, text: 'صمّم ثلاث شاشات مترابطة على مقاس الهاتف، وتأكّد من وضوح أزرار التنقل وسهولة القراءة قبل التسليم.', fontSize: 14 },
            { id: 'd5', type: 'list', x: 16, y: 280, w: 344, h: 152, text: 'متطلبات التسليم', fontSize: 14, items: ['صور الشاشات بصيغة PNG', 'مخطط تدفق المستخدم', 'ملاحظات مراجعة قابلية الاستخدام'] },
            { id: 'd6', type: 'button', x: 16, y: 464, w: 344, h: 52, text: 'تسليم الواجب الآن', fontSize: 15, linkTo: 'hw-submit' },
            { id: 'd7', type: 'bottomnav', x: 0, y: 748, w: 375, h: 64, text: 'تنقل', fontSize: 12, items: ['الواجبات', 'التقويم', 'حسابي'], linkTo: 'hw-home' },
          ],
        },
        {
          id: 'hw-submit',
          name: 'تسليم الواجب',
          width: 375,
          elements: [
            { id: 's1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'تسليم الواجب', fontSize: 16 },
            { id: 's2', type: 'secondary-button', x: 248, y: 72, w: 112, h: 48, text: 'رجوع', fontSize: 14, linkTo: 'hw-detail' },
            { id: 's3', type: 'input', x: 16, y: 136, w: 344, h: 68, text: 'عنوان التسليم', placeholder: 'مثال: النسخة النهائية للمخطط', fontSize: 14 },
            { id: 's4', type: 'dropdown', x: 16, y: 220, w: 344, h: 68, text: 'المادة الدراسية', fontSize: 14, items: ['تكنولوجيا المعلومات', 'تطوير المواقع'] },
            { id: 's5', type: 'image', x: 16, y: 304, w: 344, h: 144, text: 'معاينة الملف المرفق', fontSize: 13 },
            { id: 's6', type: 'checkbox', x: 16, y: 464, w: 344, h: 44, text: 'راجعت عملي وتأكدت من اكتمال الشاشات', fontSize: 14, checked: true },
            { id: 's7', type: 'button', x: 16, y: 528, w: 344, h: 52, text: 'تأكيد التسليم', fontSize: 15, linkTo: 'hw-home' },
          ],
        },
      ],
    },
  },
  {
    id: 'shop',
    label: 'متجر',
    description: 'متجر إلكتروني بهاتف للتصفح والمنتج وسلة الشراء',
    project: {
      version: 1,
      name: 'متجر الحرف اليدوية',
      device: 'phone',
      dir: 'rtl',
      style: 'medium',
      paletteId: 'terracotta',
      gridSize: 8,
      screens: [
        {
          id: 'shop-home',
          name: 'الرئيسية',
          width: 375,
          elements: [
            { id: 'sh1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'متجر الحرف', fontSize: 16 },
            { id: 'sh2', type: 'search', x: 16, y: 72, w: 344, h: 48, text: 'ابحث عن منتج...', fontSize: 14 },
            { id: 'sh3', type: 'tabs', x: 16, y: 136, w: 344, h: 48, text: 'الأقسام', fontSize: 13, items: ['الكل', 'خزف', 'تطريز'] },
            { id: 'sh4', type: 'image', x: 16, y: 200, w: 344, h: 168, text: 'صورة المنتج المميز', fontSize: 14 },
            { id: 'sh5', type: 'heading', x: 16, y: 384, w: 344, h: 40, text: 'إناء خزفي مرسوم يدويا — 18 دينار', fontSize: 18 },
            { id: 'sh6', type: 'button', x: 16, y: 440, w: 344, h: 48, text: 'عرض المنتج', fontSize: 15, linkTo: 'shop-product' },
            { id: 'sh7', type: 'secondary-button', x: 16, y: 504, w: 344, h: 48, text: 'الانتقال إلى السلة (2)', fontSize: 14, linkTo: 'shop-cart' },
            { id: 'sh8', type: 'bottomnav', x: 0, y: 748, w: 375, h: 64, text: 'تنقل', fontSize: 12, items: ['المتجر', 'المفضلة', 'السلة'], linkTo: 'shop-cart' },
          ],
        },
        {
          id: 'shop-product',
          name: 'صفحة المنتج',
          width: 375,
          elements: [
            { id: 'sp1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'تفاصيل المنتج', fontSize: 16 },
            { id: 'sp2', type: 'secondary-button', x: 248, y: 72, w: 112, h: 48, text: 'رجوع', fontSize: 14, linkTo: 'shop-home' },
            { id: 'sp3', type: 'image', x: 16, y: 136, w: 344, h: 200, text: 'معرض صور المنتج', fontSize: 14 },
            { id: 'sp4', type: 'heading', x: 16, y: 352, w: 344, h: 40, text: 'إناء خزفي أردني — 18 دينار', fontSize: 20 },
            { id: 'sp5', type: 'text', x: 16, y: 400, w: 344, h: 72, text: 'مصنوع يدويا من الصلصال الطبيعي بزخرفة هندسية تقليدية ومناسب للهدايا.', fontSize: 14 },
            { id: 'sp6', type: 'dropdown', x: 16, y: 488, w: 344, h: 64, text: 'اختر المقاس', fontSize: 14, items: ['صغير', 'متوسط', 'كبير'] },
            { id: 'sp7', type: 'button', x: 16, y: 576, w: 344, h: 52, text: 'أضف إلى السلة', fontSize: 15, linkTo: 'shop-cart' },
          ],
        },
        {
          id: 'shop-cart',
          name: 'سلة الشراء',
          width: 375,
          elements: [
            { id: 'sc1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'سلة الشراء', fontSize: 16 },
            { id: 'sc2', type: 'secondary-button', x: 232, y: 72, w: 128, h: 48, text: 'متابعة التسوق', fontSize: 14, linkTo: 'shop-home' },
            { id: 'sc3', type: 'table', x: 16, y: 136, w: 344, h: 160, text: 'ملخص المشتريات', fontSize: 13, items: ['المنتج', 'الكمية', 'السعر'] },
            { id: 'sc4', type: 'input', x: 16, y: 312, w: 344, h: 68, text: 'عنوان التوصيل', placeholder: 'المدينة، الحي، الشارع', fontSize: 14 },
            { id: 'sc5', type: 'switch', x: 16, y: 396, w: 344, h: 48, text: 'الدفع عند الاستلام', fontSize: 14, checked: true },
            { id: 'sc6', type: 'button', x: 16, y: 472, w: 344, h: 52, text: 'إتمام الطلب', fontSize: 15, linkTo: 'shop-home' },
          ],
        },
      ],
    },
  },
  {
    id: 'clinic',
    label: 'حجز عيادة',
    description: 'تطبيق حجز مواعيد طبية واختيار الطبيب والوقت',
    project: {
      version: 1,
      name: 'عيادتي — حجز المواعيد',
      device: 'phone',
      dir: 'rtl',
      style: 'medium',
      paletteId: 'forest',
      gridSize: 8,
      screens: [
        {
          id: 'cl-list',
          name: 'العيادات',
          width: 375,
          elements: [
            { id: 'c1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'حجز موعد طبي', fontSize: 16 },
            { id: 'c2', type: 'search', x: 16, y: 72, w: 344, h: 48, text: 'ابحث باسم الطبيب أو التخصص...', fontSize: 14 },
            { id: 'c3', type: 'dropdown', x: 16, y: 136, w: 344, h: 64, text: 'التخصص الطبي', fontSize: 14, items: ['طب عام', 'طب الأسنان', 'العيون'] },
            { id: 'c4', type: 'card', x: 16, y: 216, w: 344, h: 144, text: 'د. سارة الخطيب — عيادة الأسنان', fontSize: 15 },
            { id: 'c5', type: 'button', x: 184, y: 296, w: 160, h: 48, text: 'اختر الموعد', fontSize: 14, linkTo: 'cl-slot' },
            { id: 'c6', type: 'map', x: 16, y: 384, w: 344, h: 168, text: 'موقع المركز الصحي على الخريطة', fontSize: 13 },
            { id: 'c7', type: 'bottomnav', x: 0, y: 748, w: 375, h: 64, text: 'تنقل', fontSize: 12, items: ['العيادات', 'مواعيدي', 'ملفي'], linkTo: 'cl-confirm' },
          ],
        },
        {
          id: 'cl-slot',
          name: 'اختيار الموعد',
          width: 375,
          elements: [
            { id: 'cs1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'اختيار اليوم والوقت', fontSize: 16 },
            { id: 'cs2', type: 'secondary-button', x: 248, y: 72, w: 112, h: 48, text: 'رجوع', fontSize: 14, linkTo: 'cl-list' },
            { id: 'cs3', type: 'tabs', x: 16, y: 136, w: 344, h: 48, text: 'الأيام المتاحة', fontSize: 13, items: ['الأحد', 'الاثنين', 'الثلاثاء'] },
            { id: 'cs4', type: 'list', x: 16, y: 200, w: 344, h: 168, text: 'الأوقات المتاحة', fontSize: 14, items: ['09:30 صباحا', '11:00 صباحا', '02:15 مساء'] },
            { id: 'cs5', type: 'input', x: 16, y: 384, w: 344, h: 68, text: 'رقم الهاتف للتذكير', placeholder: '07XXXXXXXX', fontSize: 14 },
            { id: 'cs6', type: 'switch', x: 16, y: 468, w: 344, h: 44, text: 'إرسال رسالة تذكير قبل الموعد بساعة', fontSize: 13, checked: true },
            { id: 'cs7', type: 'button', x: 16, y: 536, w: 344, h: 52, text: 'تأكيد الحجز', fontSize: 15, linkTo: 'cl-confirm' },
          ],
        },
        {
          id: 'cl-confirm',
          name: 'تأكيد الحجز',
          width: 375,
          elements: [
            { id: 'cc1', type: 'topbar', x: 0, y: 0, w: 375, h: 56, text: 'تم تأكيد الموعد', fontSize: 16 },
            { id: 'cc2', type: 'modal', x: 32, y: 144, w: 312, h: 240, text: 'حجزك مؤكد ليوم الاثنين الساعة 11:00 صباحا', fontSize: 16 },
            { id: 'cc3', type: 'button', x: 80, y: 312, w: 216, h: 48, text: 'العودة إلى العيادات', fontSize: 14, linkTo: 'cl-list' },
          ],
        },
      ],
    },
  },
  {
    id: 'club',
    label: 'موقع النادي',
    description: 'موقع حاسوب لنادي البرمجة الطلابي (الرئيسية، الأنشطة، الانضمام)',
    project: {
      version: 1,
      name: 'نادي البرمجة والروبوت المدرسي',
      device: 'desktop',
      dir: 'rtl',
      style: 'medium',
      paletteId: 'plum',
      gridSize: 8,
      screens: [
        {
          id: 'club-home',
          name: 'الرئيسية',
          width: 1280,
          elements: [
            { id: 'ch1', type: 'topbar', x: 0, y: 0, w: 1280, h: 64, text: 'نادي البرمجة والروبوت المدرسي', fontSize: 18 },
            { id: 'ch2', type: 'heading', x: 640, y: 120, w: 560, h: 56, text: 'نبني مشاريع حقيقية كل أسبوع', fontSize: 28 },
            { id: 'ch3', type: 'text', x: 640, y: 192, w: 560, h: 88, text: 'نلتقي كل ثلاثاء لتصميم التطبيقات وبرمجة الروبوتات والمشاركة في المسابقات الوطنية للطلبة.', fontSize: 16 },
            { id: 'ch4', type: 'button', x: 960, y: 304, w: 240, h: 52, text: 'انضم إلى النادي', fontSize: 16, linkTo: 'club-join' },
            { id: 'ch5', type: 'secondary-button', x: 720, y: 304, w: 216, h: 52, text: 'استعرض الأنشطة', fontSize: 15, linkTo: 'club-events' },
            { id: 'ch6', type: 'video', x: 80, y: 120, w: 512, h: 288, text: 'فيديو تعريفي بأنشطة النادي', fontSize: 14 },
            { id: 'ch7', type: 'card', x: 80, y: 456, w: 352, h: 168, text: 'ورشة بايثون للمبتدئين', fontSize: 16 },
            { id: 'ch8', type: 'card', x: 464, y: 456, w: 352, h: 168, text: 'تحدي الروبوت المتتبع للخط', fontSize: 16 },
            { id: 'ch9', type: 'card', x: 848, y: 456, w: 352, h: 168, text: 'معرض مشاريع نهاية الفصل', fontSize: 16 },
            { id: 'ch10', type: 'footer', x: 0, y: 736, w: 1280, h: 64, text: 'نادي البرمجة المدرسي — بإشراف معلمي تكنولوجيا المعلومات', fontSize: 13 },
          ],
        },
        {
          id: 'club-events',
          name: 'الأنشطة',
          width: 1280,
          elements: [
            { id: 'ce1', type: 'topbar', x: 0, y: 0, w: 1280, h: 64, text: 'جدول أنشطة الفصل', fontSize: 18 },
            { id: 'ce2', type: 'secondary-button', x: 1080, y: 88, w: 120, h: 48, text: 'الرئيسية', fontSize: 14, linkTo: 'club-home' },
            { id: 'ce3', type: 'tabs', x: 80, y: 88, w: 480, h: 48, text: 'تصفية', fontSize: 14, items: ['الورش القادمة', 'المسابقات', 'المشاريع'] },
            { id: 'ce4', type: 'table', x: 80, y: 168, w: 1120, h: 264, text: 'الجدول الأسبوعي', fontSize: 14, items: ['النشاط', 'اليوم', 'المكان', 'المقاعد'] },
            { id: 'ce5', type: 'button', x: 960, y: 472, w: 240, h: 52, text: 'سجّل في النادي', fontSize: 15, linkTo: 'club-join' },
            { id: 'ce6', type: 'footer', x: 0, y: 736, w: 1280, h: 64, text: 'نادي البرمجة المدرسي', fontSize: 13 },
          ],
        },
        {
          id: 'club-join',
          name: 'الانضمام',
          width: 1280,
          elements: [
            { id: 'cj1', type: 'topbar', x: 0, y: 0, w: 1280, h: 64, text: 'طلب الانضمام إلى النادي', fontSize: 18 },
            { id: 'cj2', type: 'secondary-button', x: 1080, y: 88, w: 120, h: 48, text: 'الرئيسية', fontSize: 14, linkTo: 'club-home' },
            { id: 'cj3', type: 'input', x: 640, y: 168, w: 560, h: 68, text: 'اسم الطالب', placeholder: 'أدخل اسمك الثلاثي', fontSize: 14 },
            { id: 'cj4', type: 'dropdown', x: 640, y: 256, w: 560, h: 68, text: 'المسار المفضل', fontSize: 14, items: ['البرمجة', 'الروبوت', 'تصميم المواقع'] },
            { id: 'cj5', type: 'checkbox', x: 640, y: 344, w: 560, h: 48, text: 'ألتزم بحضور اللقاء الأسبوعي يوم الثلاثاء', fontSize: 14, checked: true },
            { id: 'cj6', type: 'button', x: 960, y: 424, w: 240, h: 52, text: 'إرسال الطلب', fontSize: 15, linkTo: 'club-home' },
            { id: 'cj7', type: 'map', x: 80, y: 168, w: 512, h: 308, text: 'موقع مختبر الحاسوب في المدرسة', fontSize: 14 },
            { id: 'cj8', type: 'footer', x: 0, y: 736, w: 1280, h: 64, text: 'نادي البرمجة المدرسي', fontSize: 13 },
          ],
        },
      ],
    },
  },
];

export function getTemplateProject(id: WireframeTemplateInfo['id']): WireframeProject {
  const found = WIREFRAME_TEMPLATES.find((t) => t.id === id) ?? WIREFRAME_TEMPLATES[0];
  return JSON.parse(JSON.stringify(found.project)) as WireframeProject;
}
