import {
  Atom, BookMarked, Brain, Calculator, Code2, Coins, FlaskConical, Globe2, Landmark, Languages, LineChart, Map, Microscope,
  Moon, Bone, Sigma, Sparkles, Trophy, Puzzle, ClipboardCheck, Repeat, ScrollText, type LucideIcon,
} from 'lucide-react';
import type { LabSubject } from '@/features/labs/api';

/**
 * القالب الموحّد للمواد (المرحلة 3): كل مادة بنفس الشكل مادة ← صف ← وحدة.
 * الصفوف هي اللي إلها كتب مرفوعة بمكتبة المراجع (9–12 حالياً)، وبتنضاف الصفوف الأقل لما تنرفع كتبها.
 * الوحدات من خريطة تجارب المنهاج (curriculum_experiments) للعلوم، وباقي المواد «قيد التجهيز» لحد ما ينبني فهرس الوحدات.
 */

export interface SubjectTool { title: string; description: string; path: string; icon: LucideIcon; requiresAuth?: boolean }

export interface SubjectConfig {
  key: string;
  title: string;
  /** وصف قصير تحت العنوان */
  tagline: string;
  icon: LucideIcon;
  group: 'science' | 'humanities' | 'skills';
  grades: number[];
  /** المادة بسجل المختبرات وخريطة تجارب المنهاج */
  lab?: LabSubject;
  /** الصفحة القديمة الكاملة للمادة (أدوات ومحتوى إضافي) */
  fullPage?: { path: string; requiresAuth?: boolean };
  tools: SubjectTool[];
}

const assistant: SubjectTool = { title: 'المساعد الأردني', description: 'اسأل عن أي درس وبيشرحلك من كتاب الوزارة', path: '/jordanian-assistant', icon: Sparkles, requiresAuth: true };

export const SUBJECTS: SubjectConfig[] = [
  {
    key: 'physics', title: 'الفيزياء', tagline: 'الحركة والقوى والطاقة والكهرباء والضوء', icon: Atom, group: 'science',
    grades: [9, 10, 11, 12], lab: 'physics', fullPage: { path: '/physics' }, tools: [assistant],
  },
  {
    key: 'chemistry', title: 'الكيمياء', tagline: 'المادة والتفاعلات والمحاليل والكيمياء الكهربائية', icon: FlaskConical, group: 'science',
    grades: [9, 10, 11, 12], lab: 'chemistry', fullPage: { path: '/chemistry' },
    tools: [assistant, { title: 'التفاعلات الكيميائية', description: 'جرّب تفاعلات وشوف نواتجها', path: '/chemical-reactions', icon: FlaskConical }],
  },
  {
    key: 'biology', title: 'الأحياء', tagline: 'الخلية والوراثة وأجهزة جسم الإنسان', icon: Microscope, group: 'science',
    grades: [9, 10, 11, 12], lab: 'biology', fullPage: { path: '/biology', requiresAuth: true },
    tools: [assistant, { title: 'مرآة التشريح', description: 'شوف عظامك تتحرك معك بالكاميرا', path: '/anatomy-mirror', icon: Bone }],
  },
  {
    key: 'earth', title: 'علوم الأرض والبيئة', tagline: 'الصخور والصفائح والمناخ والفضاء', icon: Globe2, group: 'science',
    grades: [9, 10, 11], lab: 'earth', tools: [assistant],
  },
  {
    key: 'math', title: 'الرياضيات', tagline: 'الجبر والهندسة والتفاضل والاحتمالات', icon: Sigma, group: 'science',
    grades: [9, 10, 11, 12], lab: 'math', fullPage: { path: '/mathematics' },
    tools: [
      assistant,
      { title: 'الآلة الحاسبة', description: 'حاسبة علمية ورسومية', path: '/mathematics/calculator', icon: Calculator },
      { title: 'رسم الدوال', description: 'ارسم أي دالة وحرّكها', path: '/mathematics/graph-visualizer', icon: LineChart },
      { title: 'الدوال ثلاثية الأبعاد', description: 'سطوح ودوال بالفضاء', path: '/3d-function-visualizer', icon: Sigma },
      { title: 'بنك أسئلة الرياضيات', description: 'أسئلة مصنفة حسب الدرس', path: '/mathematics/question-bank', icon: ClipboardCheck },
    ],
  },
  {
    key: 'arabic', title: 'اللغة العربية', tagline: 'النحو والصرف والبلاغة والعروض والأدب', icon: BookMarked, group: 'humanities',
    grades: [9, 10, 11], fullPage: { path: '/literary-platforms' }, tools: [assistant],
  },
  {
    key: 'english', title: 'اللغة الإنجليزية', tagline: 'Grammar, writing, reading and vocabulary', icon: Languages, group: 'humanities',
    grades: [9, 10, 11, 12], fullPage: { path: '/english-language' }, tools: [assistant],
  },
  {
    key: 'islamic', title: 'التربية الإسلامية', tagline: 'القرآن والحديث والسيرة والفقه', icon: Moon, group: 'humanities',
    grades: [9, 10, 11, 12], fullPage: { path: '/islamic-education' },
    tools: [
      assistant,
      { title: 'الأحداث الهجرية', description: 'أحداث كل سنة هجرية بالترتيب', path: '/islamic-education/hijri-events', icon: ScrollText },
      { title: 'العصور الإسلامية', description: 'الخلافات والدول عبر التاريخ', path: '/islamic-education/historical-eras', icon: Landmark },
    ],
  },
  {
    key: 'history', title: 'التاريخ', tagline: 'تاريخ الأردن والعرب والعالم', icon: Landmark, group: 'humanities',
    grades: [9, 10, 11, 12], tools: [assistant],
  },
  {
    key: 'geography', title: 'الجغرافيا', tagline: 'الخرائط والسكان والموارد والمناخ', icon: Map, group: 'humanities',
    grades: [9, 10, 11], tools: [assistant],
  },
  {
    key: 'computer', title: 'الحاسوب', tagline: 'البرمجة والشبكات وأنظمة المعلومات', icon: Code2, group: 'skills',
    grades: [9, 10, 11], fullPage: { path: '/tech-coding' }, tools: [assistant],
  },
  {
    key: 'finance', title: 'الثقافة المالية', tagline: 'الادخار والميزانية والاستثمار والريادة', icon: Coins, group: 'skills',
    grades: [9, 10, 11], tools: [assistant],
  },
];

export const SUBJECT_GROUPS: { key: SubjectConfig['group']; title: string }[] = [
  { key: 'science', title: 'العلوم والرياضيات' },
  { key: 'humanities', title: 'اللغات والعلوم الإنسانية' },
  { key: 'skills', title: 'المهارات' },
];

export const findSubject = (key?: string) => SUBJECTS.find((s) => s.key === key);

/** أدوات التعلّم المشتركة لكل مادة وصف (التحدي والأسئلة والتقدم). */
export const COMMON_TOOLS: SubjectTool[] = [
  { title: 'أنشئ امتحاناً', description: 'امتحان بنمط الوزارة من كتابك أو ملفاتك', path: '/exam-creator', icon: ClipboardCheck, requiresAuth: true },
  { title: 'تحدّي الأسبوع', description: 'نافس زملاءك بلوحة صدارة حيّة', path: '/challenges', icon: Trophy, requiresAuth: true },
  { title: 'الألغاز', description: 'ألغاز بالمادة تثبّت الفهم', path: '/subject-puzzles', icon: Puzzle, requiresAuth: true },
  { title: 'المراجعة المتباعدة', description: 'راجع بالوقت الصح عشان ما تنسى', path: '/spaced-repetition', icon: Repeat },
  { title: 'ملف نموّي', description: 'دقتك بكل مادة ووحدة وشو تراجع بعدها', path: '/growth', icon: Brain, requiresAuth: true },
];
