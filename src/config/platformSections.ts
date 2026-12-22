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
  Landmark,
  Library,
  Newspaper,
  Wrench,
  Bot,
  MessageCircle,
  UserRound,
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
  Timer,
  TrendingDown,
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
      { title: 'الفيزياء', description: 'الحسابات والمساعد الذكي والعلماء وبنك الأسئلة', path: '/physics', icon: Atom, requiresAuth: true },
      { title: 'الكيمياء', description: 'الجدول الدوري والحسابات والمساعد الذكي', path: '/chemistry', icon: FlaskConical, requiresAuth: true },
      { title: 'الرياضيات', description: 'الحاسبة والرسوم البيانية والمساعد وبنك الأسئلة', path: '/mathematics', icon: Sigma, requiresAuth: true },
      { title: 'الأحياء', description: 'الحسابات الحيوية وموسوعة الأمراض والمساعد الذكي', path: '/biology', icon: Microscope, requiresAuth: true },
      { title: 'اللغة الإنجليزية', description: 'القواعد والكتابة والمساعد الذكي', path: '/english-language', icon: Languages, requiresAuth: true },
      { title: 'أدوات الإنجليزية', description: 'الأزمنة والأفعال الشاذة والمفردات والاستماع بشرح عربي', path: '/english-tools', icon: Languages },
      { title: 'التربية الإسلامية', description: 'التجويد والزكاة والمواريث والمواقيت والسيرة', path: '/islamic-education', icon: Moon },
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
    title: 'التجارب العلمية',
    navLabel: 'التجارب',
    tagline: 'كل مختبرات المنصة بمكان واحد: محاكاة ثلاثية الأبعاد والدوال وتجارب كتابك، حسب صفك',
    path: '/labs',
    icon: FlaskConical,
    pages: [
      { title: 'التجارب العلمية', description: 'كل التجارب حسب الصف والمادة، مع تجارب كتابك المدرسي', path: '/labs', icon: FlaskConical },
      { title: 'المختبر التفاعلي', description: '16 أداة: المقذوفات والدارات، موازنة المعادلات، مربع بانيت، المصفوفات', path: '/science-tools', icon: Sparkles },
      { title: 'الدوال ثلاثية الأبعاد', description: 'ارسم وحرّك الدوال في الفضاء', path: '/3d-function-visualizer', icon: LineChart },
      { title: 'رسم الدوال', description: 'رسم بياني تفاعلي للدوال', path: '/mathematics/graph-visualizer', icon: Sigma },
      { title: 'مرآة التشريح', description: 'شوف عظام إيدك وجمجمتك تتحرك معك بالكاميرا', path: '/anatomy-mirror', icon: Bone },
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
      { title: 'الفن والتصميم', description: 'معرض أعمال وتحديات رسم', path: '/btec/art', icon: Palette },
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
  { title: 'التوأم الرقمي للأردن', description: 'نموذج رقمي تفاعلي للمملكة', path: '/gju/jordan-digital-twin', icon: Globe2 },
  { title: 'الدفع بالوجه', description: 'نموذج تجريبي للدفع ببصمة الوجه', path: '/face-pay', icon: ScanFace },
  { title: 'متجر المستقبل', description: 'متجر تجريبي بالذكاء الاصطناعي', path: '/ai-future-store', icon: Store },
  { title: 'الكشف المبكر عن السرطان', description: 'نموذج بحثي، ليس أداة تشخيص', path: '/cancer-detection', icon: HeartPulse },
  { title: 'المساعد الطبي', description: 'نموذج بحثي، ليس بديلاً عن الطبيب', path: '/medical-assistant', icon: HeartPulse },
  { title: 'باني المنصات بالذكاء الاصطناعي', description: 'أنشئ موقعاً كاملاً بوصف نصي', path: '/ai-platform-builder', icon: PenTool },
];

export const FUTURE_PROJECTS_PATH = '/future-projects';

/** «مشاريع مستقبلية» at the bottom of the home page: intro pages only, each ending with a support contact. */
export interface HomeFutureProject { id: 'damij' | 'dad'; title: string; tagline: string; description: string; path: string }
export const HOME_FUTURE_PROJECTS: HomeFutureProject[] = [
  { id: 'damij', title: 'دامج', tagline: 'تعليم بيتسع للكل', description: 'منصة لتعليم دامج لأصحاب الهمم: التوحد، فرط الحركة، لغة الإشارة، البرايل وضعف البصر.', path: '/projects/damij' },
  { id: 'dad', title: 'لغة الضاد', tagline: 'لغة برمجة عربية احترافية', description: 'لغة برمجة عربية بمستوى Python، مترجمها بلغة Rust، ورسائل أخطائها بالعربي.', path: '/projects/dad' },
];

/**
 * «منصاتنا»: the sister platforms. Each is its own site on a subdomain of afaqalilm.com, with the
 * same account (shared .afaqalilm.com session cookie, see src/integrations/supabase/althrowAuth.ts)
 * and AI through the platform-ai edge function. Shown as a menu in the Navbar.
 * حكاية وطن (repo hikayat-watan) is the exception: a static site, open to everyone, no sign-in or AI.
 */
export interface ConnectedPlatform {
  id: 'future' | 'mudam' | 'khuta' | 'bayan' | 'story';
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
  { id: 'future', title: 'الطلاب والمستقبل', description: 'التخصصات والجامعات ومرشد المسار', url: 'https://future.afaqalilm.com', currentUrl: 'https://students-future.vercel.app', icon: GraduationCap },
  { id: 'mudam', title: 'مُدام (MUDAM)', description: 'إعادة التدوير والبصمة الكربونية', url: 'https://mudam.afaqalilm.com', currentUrl: 'https://smart-upcycling-platform.vercel.app', icon: Recycle },
  { id: 'khuta', title: 'خطى التطوع', description: 'فرص ومبادرات تطوعية وشهادات', url: 'https://www.afaqalilm.com/khuta/', currentUrl: '/khuta/', icon: HandHeart },
  { id: 'bayan', title: 'بيان', description: 'الكتابة والتصحيح بالعربية والإنجليزية', url: 'https://www.afaqalilm.com/bayan/', currentUrl: '/bayan/', icon: PenTool },
  { id: 'story', title: 'حكاية وطن', description: 'السردية الأردنية: أفلام وخريطة وقطع تراثية وألعاب', url: 'https://story.afaqalilm.com', currentUrl: 'https://hikayat-watan-f6hi.vercel.app', icon: Landmark },
];

/** The four platforms on the home page «thread», in this order. */
export const HOME_THREAD_PLATFORMS: ConnectedPlatform['id'][] = ['future', 'mudam', 'story', 'khuta'];

/** The link to show today: the subdomain when live, else the current address, else null (قريباً). */
export const connectedPlatformHref = (p: ConnectedPlatform): string | null =>
  CONNECTED_SUBDOMAINS_LIVE ? p.url : p.currentUrl ?? null;

export const findSectionByPath = (pathname: string): PlatformSection | undefined =>
  CORE_SECTIONS.find(
    (s) => s.path === pathname || s.pages.some((p) => pathname === p.path || pathname.startsWith(`${p.path}/`)),
  );

/**
 * Home page «أقسام المنصة الرئيسية»: a showcase grouping over pages that already live in CORE_SECTIONS
 * (plus the robotics pages from FUTURE_PROJECTS). It does not change the navbar or the section hubs.
 */
export interface HomeSectionGroup {
  title?: string;
  pages: PlatformPage[];
}

export interface HomeSection {
  id: 'experiments' | 'scientific' | 'literary' | 'bridge' | 'ai' | 'btec' | 'organize';
  title: string;
  tagline: string;
  path: string;
  icon: LucideIcon;
  groups: HomeSectionGroup[];
}

export const HOME_SECTIONS: HomeSection[] = [
  {
    id: 'experiments',
    title: 'التجارب العلمية',
    tagline: 'كل مختبرات المنصة بمكان واحد: محاكاة ثلاثية الأبعاد، الدوال ثلاثية الأبعاد، وتجارب كتابك حسب صفك',
    path: '/labs',
    icon: FlaskConical,
    groups: [
      {
        pages: [
          { title: 'كل التجارب حسب صفك', description: 'فيزياء وكيمياء وأحياء ورياضيات وعلوم أرض', path: '/labs', icon: FlaskConical },
          { title: 'المختبر التفاعلي', description: '16 أداة تفاعلية بالقوانين والخطوات', path: '/science-tools', icon: Sparkles },
          { title: 'الدوال ثلاثية الأبعاد', description: 'ارسم سطح أي دالة ودوّره بإيدك', path: '/3d-function-visualizer', icon: LineChart },
          { title: 'تجارب كتابك المدرسي', description: 'تجارب الكتاب حسب الوحدة والصفحة', path: '/labs?view=book', icon: BookOpen },
        ],
      },
    ],
  },
  {
    id: 'scientific',
    title: 'المنصات العلمية',
    tagline: 'الفيزياء والكيمياء والأحياء والرياضيات: كل منصة بأدواتها ومختبراتها ومساعدها',
    path: '/scientific-platforms',
    icon: Atom,
    groups: [
      {
        pages: [
          { title: 'الفيزياء', description: 'الميكانيكا والكهرباء والبصريات والفيزياء الحديثة', path: '/physics', icon: Atom, requiresAuth: true },
          { title: 'الكيمياء', description: 'الجدول الدوري والتفاعلات والمختبر', path: '/chemistry', icon: FlaskConical, requiresAuth: true },
          { title: 'الأحياء', description: 'الخلية والوراثة وجسم الإنسان', path: '/biology', icon: Microscope, requiresAuth: true },
          { title: 'الرياضيات', description: 'الحاسبة والرسوم البيانية وبنك الأسئلة', path: '/mathematics', icon: Sigma, requiresAuth: true },
        ],
      },
    ],
  },
  {
    id: 'literary',
    title: 'المنصات الأدبية',
    tagline: 'العربية والإنجليزية والتربية الإسلامية، ومنصة بيان للكتابة والتصحيح',
    path: '/literary-platforms',
    icon: BookMarked,
    groups: [
      {
        pages: [
          { title: 'اللغة العربية', description: 'النحو والصرف والبلاغة والعروض والأدب', path: '/literary-platforms#arabic', icon: BookMarked },
          { title: 'اللغة الإنجليزية', description: 'القواعد والكتابة ومساعد ذكي', path: '/english-language', icon: Languages, requiresAuth: true },
          { title: 'أدوات الإنجليزية', description: 'ثماني أدوات تفاعلية دون تسجيل دخول', path: '/english-tools', icon: Languages },
          { title: 'التربية الإسلامية', description: 'التجويد والزكاة والمواريث والمواقيت والسيرة', path: '/islamic-education', icon: Moon },
          { title: 'بيان', description: 'اكتب موضوعك وخذ تصحيحاً بمعايير الوزارة', path: '/literary-platforms#bayan', icon: PenTool },
        ],
      },
    ],
  },
  {
    id: 'bridge',
    title: 'جسر التواصل',
    tagline: 'المعلم والطالب وولي الأمر في مكان واحد، ومجتمع مفتوح للطلبة',
    path: '/connect',
    icon: Users,
    groups: [
      {
        pages: [
          { title: 'جسر التواصل', description: 'واجبات وملاحظات ومحادثة وتقارير حسب دورك: معلم، طالب، ولي أمر', path: '/communication-bridge', icon: Users },
          { title: 'مجتمع الطلبة', description: 'منتدى نقاش مفتوح: اسأل، جاوب، وشارك ملخصاتك', path: '/community', icon: MessagesSquare },
        ],
      },
    ],
  },
  {
    id: 'ai',
    title: 'الذكاء الاصطناعي',
    tagline: 'ذكاء آفاق العلم الموسوعي، عالم الروبوتات، والمرشد النفسي',
    path: '/ai',
    icon: Sparkles,
    groups: [
      {
        pages: [
          { title: 'ذكاء آفاق العلم', description: 'عقل موسوعي يجاوبك بالعربي من مصادر موثوقة ويشرح خطوة بخطوة', path: '/omni-mind', icon: Brain },
          { title: 'الروبوتات', description: 'عالم الروبوتات، محاكاة الذراع الآلية، ومولّد الروبوتات', path: '/robotics', icon: Bot },
          { title: 'المرشد النفسي', description: 'مساحة آمنة للتعامل مع القلق والضغط وتنظيم المشاعر', path: '/psychological-guide', icon: HandHeart },
        ],
      },
    ],
  },
  {
    id: 'btec',
    title: 'BTEC',
    tagline: 'المسارات المهنية: تكنولوجيا المعلومات والفن متاحة الآن، وباقي المسارات قريباً',
    path: '/btec',
    icon: Code2,
    groups: [
      {
        pages: [
          { title: 'تكنولوجيا المعلومات', description: 'الوحدات ومعاييرها، متابعة الأدلة، حاسبة الشهادة، وأدوات البرمجة', path: '/btec/information-technology', icon: Cpu },
          { title: 'الفن والتصميم', description: 'معرض الأعمال، تحديات الرسم، الفنانون، ومساعد الفن', path: '/btec/art', icon: Palette },
        ],
      },
    ],
  },
  {
    id: 'organize',
    title: 'نظّم دراستك',
    tagline: 'جداول وخطط، مؤقت بومودورو، ومنحنى النسيان لتعرف متى تراجع قبل ما تنسى',
    path: '/organize',
    icon: CalendarDays,
    groups: [
      {
        pages: [
          { title: 'الجداول وتنظيم الأيام', description: 'خطة شهرية وجلسات يومية تتابع فيها إنجازك', path: '/study-organization', icon: CalendarDays, requiresAuth: true },
          { title: 'منشئ الجدول الدراسي', description: 'جدول أسبوعي يناسب وقتك وموادك', path: '/study-schedule', icon: ClipboardCheck, requiresAuth: true },
          { title: 'مؤقت بومودورو', description: '25 دقيقة تركيز و5 راحة، مع تنبيه صوتي', path: '/study-organization?tab=pomodoro', icon: Timer, requiresAuth: true },
          { title: 'منحنى النسيان', description: 'شوف كيف تتلاشى المعلومة وكيف تثبّتها المراجعة', path: '/forgetting-curve', icon: TrendingDown },
          { title: 'المراجعة المتباعدة', description: 'جدول مراجعة يثبّت الدروس في ذاكرتك', path: '/spaced-repetition', icon: Repeat },
        ],
      },
    ],
  },
];

export const findHomeSection = (id: HomeSection['id']) => HOME_SECTIONS.find((s) => s.id === id);

/** Home page «أدوات المنصة». */
export const PLATFORM_TOOLS: PlatformPage[] = [
  { title: 'مكتبة الصور التعليمية', description: 'صور ورسوم تعليمية مصنفة لكل مادة، جاهزة للشرح والعرض', path: '/visual-library', icon: Library },
  { title: 'المجلات', description: 'المجلة العلمية: أبحاث ومقالات الطلبة والمعلمين', path: '/scientific-journal', icon: Newspaper },
  { title: 'التحديات', description: 'تحدّي الأسبوع ومبارزات الشعب ودوري المدارس', path: '/challenges', icon: Trophy, requiresAuth: true },
  { title: 'الألغاز', description: 'ألغاز في كل مادة بنقاط ولوحة صدارة', path: '/subject-puzzles', icon: Puzzle, requiresAuth: true },
];
