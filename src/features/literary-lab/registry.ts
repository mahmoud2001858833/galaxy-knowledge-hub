import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { ArrowLeftRight, Blocks, BookOpen, CalendarDays, Clock, Coins, Compass, GitBranch, Headphones, Languages, Layers, Mic, Milestone, Moon, Quote, Repeat, Scale, type LucideIcon } from 'lucide-react';

/** أدوات المنصات الأدبية التفاعلية: ثمانٍ للإنجليزية (/english-tools/<id>) وثمانٍ للتربية الإسلامية (/islamic-tools/<id>). */

export type LiterarySubject = 'english' | 'islamic';

export interface LiteraryTool {
  id: string;
  subject: LiterarySubject;
  title: string;
  description: string;
  seo: string;
  icon: LucideIcon;
  grades: string;
  component: LazyExoticComponent<ComponentType>;
}

export const LITERARY_SUBJECTS: Record<LiterarySubject, { title: string; hub: string; tools: string; accent: [string, string]; icon: LucideIcon }> = {
  english: { title: 'اللغة الإنجليزية', hub: '/english-tools', tools: '/english-tools', accent: ['--chart-4', '--brand-to'], icon: Languages },
  islamic: { title: 'التربية الإسلامية', hub: '/islamic-education', tools: '/islamic-tools', accent: ['--brand-from', '--brand-to'], icon: Moon },
};

export const LITERARY_TOOLS: LiteraryTool[] = [
  { id: 'tenses', subject: 'english', title: 'مختبر الأزمنة', description: 'اختر فعلاً وفاعلاً وشاهد الأزمنة الاثني عشر مع الخط الزمني', icon: Clock, grades: 'الصف 7–12',
    seo: 'مختبر أزمنة اللغة الإنجليزية: اختر الفعل والفاعل وشاهد الجملة في الأزمنة الاثني عشر، مثبتة ومنفية وسؤالاً، مع خط زمني وشرح بالعربية.',
    component: lazy(() => import('./english/TensesLab')) },
  { id: 'irregular-verbs', subject: 'english', title: 'الأفعال الشاذة', description: 'تصاريف الأفعال الثلاثة مع النطق وتدريب يكرّر ما أخطأت فيه', icon: Repeat, grades: 'الصف 6–12',
    seo: 'الأفعال الشاذة في اللغة الإنجليزية: جدول التصاريف الثلاثة مع المعنى والنطق، وتدريب تفاعلي يعيد عليك الأفعال التي أخطأت فيها.',
    component: lazy(() => import('./english/IrregularVerbsLab')) },
  { id: 'passive', subject: 'english', title: 'المبني للمجهول', description: 'حوّل الجملة من المعلوم إلى المجهول خطوة بخطوة', icon: ArrowLeftRight, grades: 'الصف 9–12',
    seo: 'تحويل الجملة الإنجليزية من المبني للمعلوم إلى المبني للمجهول خطوة بخطوة، في الأزمنة المختلفة، مع تلوين الفاعل والفعل والمفعول به.',
    component: lazy(() => import('./english/PassiveLab')) },
  { id: 'conditionals', subject: 'english', title: 'الجمل الشرطية', description: 'الحالات الأربع لـ if مع البناء والمعنى والتدريب', icon: GitBranch, grades: 'الصف 9–12',
    seo: 'الجمل الشرطية في اللغة الإنجليزية: الحالات الصفرية والأولى والثانية والثالثة، مع بناء الجملة والمعنى والفروق وتمارين تفاعلية.',
    component: lazy(() => import('./english/ConditionalsLab')) },
  { id: 'reported-speech', subject: 'english', title: 'الكلام المنقول', description: 'من المباشر إلى المنقول: الزمن والضمير وظرف الزمان', icon: Quote, grades: 'الصف 10–12',
    seo: 'الكلام المنقول في اللغة الإنجليزية: حوّل الجمل والأسئلة والأوامر من المباشر إلى المنقول، وشاهد تغيّر الزمن والضمائر وظروف الزمان والمكان.',
    component: lazy(() => import('./english/ReportedSpeechLab')) },
  { id: 'sentence-builder', subject: 'english', title: 'بناء الجملة', description: 'رتّب الكلمات لتكوين جملة صحيحة مع تفسير الترتيب', icon: Blocks, grades: 'الصف 5–10',
    seo: 'لعبة بناء الجملة الإنجليزية: رتّب الكلمات المبعثرة لتكوين جملة صحيحة، بثلاثة مستويات، مع تفسير قاعدة الترتيب بالعربية بعد كل جملة.',
    component: lazy(() => import('./english/SentenceBuilderLab')) },
  { id: 'flashcards', subject: 'english', title: 'بطاقات المفردات', description: 'مفردات حسب الموضوع مع النطق ومراجعة متباعدة', icon: Layers, grades: 'الصف 5–12',
    seo: 'بطاقات المفردات الإنجليزية: كلمات مرتبة حسب الموضوع مع المعنى والمثال والنطق، ومراجعة متباعدة تعيد الكلمة قبل أن تنساها.',
    component: lazy(() => import('./english/FlashcardsLab')) },
  { id: 'dictation', subject: 'english', title: 'الاستماع والإملاء', description: 'اسمع الجملة واكتبها، مع تصحيح كل كلمة', icon: Headphones, grades: 'الصف 5–12',
    seo: 'تدريب الاستماع والإملاء باللغة الإنجليزية: اسمع الجملة بالسرعة التي تناسبك واكتبها، ثم شاهد تصحيحاً لكل كلمة ونتيجتك.',
    component: lazy(() => import('./english/DictationLab')) },
  { id: 'prayer-times', subject: 'islamic', title: 'مواقيت الصلاة', description: 'مواقيت اليوم لمحافظتك مع العدّ التنازلي للصلاة القادمة', icon: Clock, grades: 'لكل الصفوف',
    seo: 'مواقيت الصلاة في محافظات الأردن: حساب فلكي للفجر والشروق والظهر والعصر والمغرب والعشاء، مع عدّ تنازلي للصلاة القادمة.',
    component: lazy(() => import('./islamic/PrayerTimesLab')) },
  { id: 'qibla', subject: 'islamic', title: 'اتجاه القبلة', description: 'زاوية القبلة والمسافة إلى مكة من أي محافظة', icon: Compass, grades: 'لكل الصفوف',
    seo: 'اتجاه القبلة من محافظات الأردن: زاوية القبلة من الشمال الحقيقي والمسافة إلى الكعبة المشرفة، مع بوصلة مرسومة وشرح طريقة الحساب.',
    component: lazy(() => import('./islamic/QiblaLab')) },
  { id: 'hijri-converter', subject: 'islamic', title: 'محوّل التاريخ الهجري', description: 'من الميلادي إلى الهجري وبالعكس مع المناسبات', icon: CalendarDays, grades: 'لكل الصفوف',
    seo: 'محوّل التاريخ بين الهجري والميلادي حسب تقويم أم القرى، مع أسماء الأشهر الهجرية والأشهر الحرم وأبرز المناسبات الإسلامية في السنة.',
    component: lazy(() => import('./islamic/HijriConverterLab')) },
  { id: 'zakat', subject: 'islamic', title: 'حاسبة الزكاة', description: 'المال والذهب والفضة والزروع والأنعام مع النصاب', icon: Coins, grades: 'الصف 8–12',
    seo: 'حاسبة الزكاة التعليمية: زكاة المال والذهب والفضة والزروع والأنعام، مع النصاب والحول والمقدار الواجب وخطوات الحساب.',
    component: lazy(() => import('./islamic/ZakatLab')) },
  { id: 'inheritance', subject: 'islamic', title: 'حاسبة المواريث', description: 'توزيع التركة على الورثة: الفروض والتعصيب والعول والرد', icon: Scale, grades: 'الصف 11–12',
    seo: 'حاسبة المواريث التعليمية: وزّع التركة على الورثة وشاهد الفروض والتعصيب والحجب والعول والرد، مع سبب نصيب كل وارث.',
    component: lazy(() => import('./islamic/InheritanceLab')) },
  { id: 'tajweed', subject: 'islamic', title: 'أحكام التجويد', description: 'اختر الحرف واعرف حكم النون الساكنة والميم الساكنة والمدود', icon: Mic, grades: 'الصف 5–12',
    seo: 'أحكام التجويد التفاعلية: أحكام النون الساكنة والتنوين والميم الساكنة والمدود والقلقلة، اختر الحرف لتعرف الحكم ثم اختبر نفسك.',
    component: lazy(() => import('./islamic/TajweedLab')) },
  { id: 'surahs', subject: 'islamic', title: 'فهرس سور القرآن', description: 'السور المئة والأربع عشرة: الترتيب وعدد الآيات والنزول', icon: BookOpen, grades: 'لكل الصفوف',
    seo: 'فهرس سور القرآن الكريم: أسماء السور المئة والأربع عشرة وترتيبها وعدد آياتها ومكان نزولها، مع بحث وتصفية واختبار سريع.',
    component: lazy(() => import('./islamic/SurahsLab')) },
  { id: 'seerah', subject: 'islamic', title: 'محطات السيرة', description: 'رتّب أحداث السيرة النبوية على خط الزمن', icon: Milestone, grades: 'الصف 5–11',
    seo: 'محطات السيرة النبوية: خط زمني لأحداث السيرة من الهجرة إلى الوفاة، ولعبة ترتيب الأحداث حسب السنة الهجرية مع شرح كل حدث.',
    component: lazy(() => import('./islamic/SeerahLab')) },
];

export const literaryToolsFor = (s: LiterarySubject) => LITERARY_TOOLS.filter((t) => t.subject === s);
