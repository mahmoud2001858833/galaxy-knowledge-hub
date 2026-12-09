import type { LucideIcon } from 'lucide-react';
import {
  Atom,
  Bone,
  BookOpen,
  BookMarked,
  Brain,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Code2,
  Cpu,
  KeyRound,
  FlaskConical,
  Globe2,
  GraduationCap,
  HandHeart,
  Handshake,
  HeartPulse,
  Image,
  Languages,
  Leaf,
  LineChart,
  Map,
  MessagesSquare,
  Microscope,
  Moon,
  Palette,
  PenTool,
  Puzzle,
  Recycle,
  Repeat,
  Rocket,
  ScanFace,
  School,
  Sigma,
  Sparkles,
  Store,
  Trophy,
  Users,
  Video,
} from 'lucide-react';

/**
 * Single source of truth for the platform's information architecture.
 * Navbar, section hub pages and the future-projects page all read from here,
 * so adding/moving a page means editing this file only.
 * See docs/PLATFORM_IDENTITY.md for the reasoning behind the grouping.
 */

export interface PlatformPage {
  title: string;
  description: string;
  path: string;
  icon: LucideIcon;
  /** Requires a signed-in user (mirrors the AuthGuard in App.tsx) */
  requiresAuth?: boolean;
}

export interface PlatformSection {
  id: string;
  title: string;
  /** Short label for the navbar */
  navLabel: string;
  tagline: string;
  path: string;
  icon: LucideIcon;
  pages: PlatformPage[];
}

export const CORE_SECTIONS: PlatformSection[] = [
  {
    id: 'learn',
    title: 'التعلّم والمنهاج',
    navLabel: 'التعلّم',
    tagline: 'المواد الدراسية للمنهاج الأردني مع مساعد ذكي يشرح من الكتاب المدرسي نفسه',
    path: '/learn',
    icon: GraduationCap,
    pages: [
      { title: 'المواد الدراسية', description: 'كل المواد بنفس الشكل: اختر مادتك وصفك وشوف وحدات كتابك وتجاربها وأدواتها', path: '/subjects', icon: GraduationCap },
      { title: 'المساعد الأردني', description: 'اسأل عن أي درس وتحصل على شرح من كتاب وزارة التربية', path: '/jordanian-assistant', icon: Sparkles, requiresAuth: true },
      { title: 'الفيزياء', description: 'وحدات الكتاب والمختبر والأدوات لكل صف', path: '/subjects/physics', icon: Atom },
      { title: 'الكيمياء', description: 'وحدات الكتاب والمختبر والأدوات لكل صف', path: '/subjects/chemistry', icon: FlaskConical },
      { title: 'الرياضيات', description: 'الوحدات والآلة الحاسبة والرسوم البيانية وبنك الأسئلة', path: '/subjects/math', icon: Sigma },
      { title: 'الأحياء', description: 'الخلية والوراثة وجسم الإنسان، حسب الصف', path: '/subjects/biology', icon: Microscope },
      { title: 'اللغة الإنجليزية', description: 'القواعد والكتابة وبنك الأسئلة', path: '/subjects/english', icon: Languages },
      { title: 'التربية الإسلامية', description: 'الأحداث الهجرية والعصور التاريخية', path: '/subjects/islamic', icon: Moon },
      { title: 'BTEC', description: 'مسارات BTEC وتقنية المعلومات والبرمجة', path: '/btec', icon: Code2 },
      { title: 'المنصات العلمية', description: 'مصادر الفروع العلمية', path: '/scientific-platforms', icon: Globe2 },
      { title: 'المنصات الأدبية', description: 'مصادر الفروع الأدبية', path: '/literary-platforms', icon: BookMarked },
      { title: 'الفيديوهات التعليمية', description: 'دروس مرئية مصنفة حسب المادة', path: '/educational-videos', icon: Video, requiresAuth: true },
      { title: 'المكتبة المرئية', description: 'صور ورسوم تعليمية لكل مادة', path: '/visual-library', icon: Image },
      { title: 'المجلة العلمية', description: 'أبحاث ومقالات علمية', path: '/scientific-journal', icon: BookOpen },
    ],
  },
  {
    id: 'exams',
    title: 'الامتحانات والتقييم',
    navLabel: 'الامتحانات',
    tagline: 'أنشئ امتحاناً من كتابك في دقائق، شاركه برابط، وصحّحه تلقائياً',
    path: '/exams',
    icon: ClipboardCheck,
    pages: [
      { title: 'ادخل امتحاناً', description: 'اكتب الرمز المكوّن من 6 أرقام الذي يعرضه معلمك', path: '/join', icon: KeyRound },
      { title: 'منشئ الامتحانات', description: 'امتحانات بنمط الوزارة من ملفاتك أو من المنهاج', path: '/exam-creator', icon: ClipboardCheck, requiresAuth: true },
      { title: 'التحديات', description: 'تحدّي الأسبوع لكل مادة، مبارزات الشعب، ودوري المدارس بلوحة صدارة حيّة', path: '/challenges', icon: Trophy, requiresAuth: true },
      { title: 'الألغاز', description: 'ألغاز في الفيزياء والكيمياء والأحياء والرياضيات مع لوحة صدارة', path: '/subject-puzzles', icon: Puzzle, requiresAuth: true },
      { title: 'المراجعة المتباعدة', description: 'جدول مراجعة يثبّت المعلومة في الذاكرة', path: '/spaced-repetition', icon: Repeat },
    ],
  },
  {
    id: 'labs',
    title: 'المختبرات والمحاكاة',
    navLabel: 'المختبرات',
    tagline: 'أكثر من 90 تجربة تفاعلية في الفيزياء والكيمياء والأحياء والرياضيات',
    path: '/labs',
    icon: Atom,
    pages: [
      { title: 'المختبرات ثلاثية الأبعاد', description: 'كل المحاكاة مصنفة حسب المادة', path: '/experiments-section', icon: Atom },
      { title: 'مرآة التشريح', description: 'شوف عظام إيدك وجمجمتك تتحرك معك بالكاميرا', path: '/anatomy-mirror', icon: Bone },
      { title: 'مركز المحاكاة العلمية', description: 'ابحث في المحاكاة وشغّلها مع مساعد ذكي', path: '/scientific-simulations-hub', icon: FlaskConical },
      { title: 'الدوال ثلاثية الأبعاد', description: 'ارسم وحرّك الدوال في الفضاء', path: '/3d-function-visualizer', icon: LineChart },
      { title: 'رسم الدوال', description: 'رسم بياني تفاعلي للدوال', path: '/mathematics/graph-visualizer', icon: Sigma },
    ],
  },
  {
    id: 'tools',
    title: 'أدوات الطالب الذكية',
    navLabel: 'أدواتي',
    tagline: 'نظّم دراستك، تابع تقدمك، واستعن بمساعدين أذكياء',
    path: '/tools',
    icon: Brain,
    pages: [
      { title: 'المرشد الذكي', description: 'مساعدون أذكياء لكل مادة', path: '/ai-assistant-section', icon: Sparkles },
      { title: 'فلك المعرفة', description: 'محرك معرفة بالذكاء الاصطناعي', path: '/falak-knowledge-ai', icon: Brain, requiresAuth: true },
      { title: 'تنظيم الدراسة', description: 'خطط ومهام وتقويم دراسي', path: '/study-organization', icon: CalendarDays },
      { title: 'منشئ الجدول الدراسي', description: 'جدول أسبوعي يناسب وقتك', path: '/study-schedule', icon: CalendarDays },
      { title: 'ملف نموّي', description: 'دقتك في كل مادة ووحدة، وأيامك المتتالية، وما تراجعه بعد ذلك', path: '/growth', icon: LineChart, requiresAuth: true },
      { title: 'الخرائط الذهنية', description: 'حوّل الدرس إلى خريطة ذهنية تفاعلية', path: '/lesson-mindmap-studio', icon: Map },
      { title: 'مولّد الصور', description: 'صور تعليمية بالذكاء الاصطناعي', path: '/ai-image-generator', icon: Image },
      { title: 'المرشد النفسي', description: 'دعم نفسي وإرشاد دراسي', path: '/psychological-guide', icon: HandHeart },
    ],
  },
  {
    id: 'school',
    title: 'المجتمع المدرسي',
    navLabel: 'المجتمع',
    tagline: 'تواصل بين الطالب والمعلم وولي الأمر، ومشاريع وأنشطة المدرسة',
    path: '/school',
    icon: School,
    pages: [
      { title: 'مجتمع الطلبة', description: 'منتدى نقاش مفتوح بين الطلبة', path: '/community', icon: MessagesSquare },
      { title: 'جسر التواصل', description: 'المعلم وولي الأمر: الواجبات والملاحظات والمحادثة', path: '/communication-bridge', icon: Users },
      { title: 'الإدارة والمعلمون', description: 'مشاريع المعلمين ومتابعة المشرفين', path: '/administrators-teachers', icon: Building2, requiresAuth: true },
      { title: 'الفن والتصميم', description: 'معرض أعمال وتحديات رسم', path: '/art-design', icon: Palette },
      { title: 'الاستدامة البيئية', description: 'حاسبة الكربون ومشاريع إعادة التدوير', path: '/environmental-sustainability', icon: Leaf },
      { title: 'الشراكات المؤسسية', description: 'انضم كمدرسة أو مؤسسة شريكة', path: '/institutional-partnerships', icon: Handshake },
    ],
  },
];

/**
 * Projects grouped under "ذكاء المنصة" (المشاريع المستقبلية سابقاً):
 * Kept reachable, including AI, robotics, digital twins, and medical research models.
 * Excluded from the main curriculum navigation and listed on /future-projects.
 */
export const FUTURE_PROJECTS: PlatformPage[] = [
  { title: 'دامج: منصة أصحاب الهمم', description: 'التوحد وفرط الحركة والبرايل ولغة الإشارة وعين الكفيف والمحاكاة السريرية', path: '/damij', icon: HandHeart },
  { title: 'لغة الإشارة', description: 'قاموس وتعرّف تجريبي على إشارات اليد', path: '/sign-language', icon: HandHeart },
  { title: 'مستقبل التكنولوجيا', description: 'معرض مشاريع الذكاء الاصطناعي والتقنيات الناشئة', path: '/gju-competition', icon: Rocket },
  { title: 'المدينة الذكية', description: 'التصميم المعماري والداخلي وروبوت البناء', path: '/smart-city', icon: Building2 },
  { title: 'الروبوتات والذكاء الاصطناعي', description: 'محاكاة ومولّد روبوتات', path: '/robotics-section', icon: Cpu },
  { title: 'التوأم الرقمي للأردن', description: 'نموذج رقمي تفاعلي للمملكة', path: '/gju/jordan-digital-twin', icon: Globe2 },
  { title: 'الدفع بالوجه', description: 'نموذج تجريبي للدفع ببصمة الوجه', path: '/face-pay', icon: ScanFace },
  { title: 'متجر المستقبل', description: 'متجر تجريبي بالذكاء الاصطناعي', path: '/ai-future-store', icon: Store },
  { title: 'الكشف المبكر عن السرطان', description: 'نموذج بحثي، ليس أداة تشخيص', path: '/cancer-detection', icon: HeartPulse },
  { title: 'المساعد الطبي', description: 'نموذج بحثي، ليس بديلاً عن الطبيب', path: '/medical-assistant', icon: HeartPulse },
  { title: 'باني المنصات بالذكاء الاصطناعي', description: 'أنشئ موقعاً كاملاً بوصف نصي', path: '/ai-platform-builder', icon: PenTool },
];

export const FUTURE_PROJECTS_PATH = '/future-projects';

/**
 * «منصاتنا»: the four sister platforms. Each is its own site on a subdomain of afaqalilm.com, with the
 * same account (shared .afaqalilm.com session cookie, see src/integrations/supabase/althrowAuth.ts)
 * and AI through the platform-ai edge function. Shown as a menu in the Navbar.
 */
export interface ConnectedPlatform {
  id: 'future' | 'mudam' | 'khuta' | 'bayan';
  title: string;
  description: string;
  /** Final home: <id>.afaqalilm.com */
  url: string;
  /** Where it runs until its subdomain is connected; no value = not public yet («قريباً») */
  currentUrl?: string;
  icon: LucideIcon;
}

/** Flip to true once the four subdomains point at their Vercel projects. */
export const CONNECTED_SUBDOMAINS_LIVE = false;

export const CONNECTED_PLATFORMS: ConnectedPlatform[] = [
  { id: 'future', title: 'مستقبل الطلاب', description: 'التخصصات والجامعات ومرشد المسار', url: 'https://future.afaqalilm.com', icon: GraduationCap },
  { id: 'mudam', title: 'مُدام', description: 'إعادة التدوير والبصمة الكربونية', url: 'https://mudam.afaqalilm.com', currentUrl: 'https://smart-upcycling-platform.vercel.app', icon: Recycle },
  { id: 'khuta', title: 'خطى التطوع', description: 'فرص ومبادرات تطوعية وشهادات', url: 'https://www.afaqalilm.com/khuta/', currentUrl: '/khuta/', icon: HandHeart },
  { id: 'bayan', title: 'بيان', description: 'الكتابة والتصحيح بالعربية والإنجليزية', url: 'https://bayan.afaqalilm.com', icon: PenTool },
];

/** The link to show today: the subdomain when live, else the current address, else null (قريباً). */
export const connectedPlatformHref = (p: ConnectedPlatform): string | null =>
  CONNECTED_SUBDOMAINS_LIVE ? p.url : p.currentUrl ?? null;

export const findSectionByPath = (pathname: string): PlatformSection | undefined =>
  CORE_SECTIONS.find(
    (s) => s.path === pathname || s.pages.some((p) => pathname === p.path || pathname.startsWith(`${p.path}/`)),
  );
