import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import {
  Activity, Atom, BarChart3, CircleDot, Dna, FlaskConical, Grid3x3, Microscope, Move, Orbit,
  Rocket, Scale, Sigma, Sprout, Waves, Zap, type LucideIcon,
} from 'lucide-react';

/**
 * المختبر التفاعلي: 16 أداة تفاعلية حتمية (بلا ذكاء اصطناعي)، أربع لكل مادة علمية.
 * Each entry lives at /science-tools/<id> and is also listed inside its subject platform.
 */

export type LabSubject = 'physics' | 'chemistry' | 'biology' | 'math';

export interface LabToolMeta {
  id: string;
  subject: LabSubject;
  title: string;
  description: string;
  /** 120–160 chars, for the page's meta description. */
  seo: string;
  icon: LucideIcon;
  grades: string;
  component: LazyExoticComponent<ComponentType>;
}

export const LAB_SUBJECTS: Record<LabSubject, { title: string; platform: string; accent: [string, string]; icon: LucideIcon }> = {
  physics: { title: 'الفيزياء', platform: '/physics', accent: ['--brand-to', '--chart-4'], icon: Atom },
  chemistry: { title: 'الكيمياء', platform: '/chemistry', accent: ['--chart-4', '--brand-to'], icon: FlaskConical },
  biology: { title: 'الأحياء', platform: '/biology', accent: ['--brand-from', '--brand-to'], icon: Microscope },
  math: { title: 'الرياضيات', platform: '/mathematics', accent: ['--chart-5', '--gold'], icon: Sigma },
};

export const LAB_TOOLS: LabToolMeta[] = [
  // ── الفيزياء
  { id: 'projectile', subject: 'physics', title: 'حركة المقذوفات', description: 'غيّر الزاوية والسرعة والجاذبية وشوف المسار والمدى وأقصى ارتفاع', icon: Rocket, grades: 'الصف 10–11',
    seo: 'محاكاة حركة المقذوفات: غيّر زاوية الإطلاق والسرعة وجاذبية الكوكب، وشاهد المسار والمدى الأفقي وأقصى ارتفاع وزمن التحليق مع القوانين.',
    component: lazy(() => import('./physics/ProjectileLab')) },
  { id: 'circuit', subject: 'physics', title: 'الدارة الكهربائية', description: 'مقاومات على التوالي والتوازي: التيار والجهد والقدرة لكل مقاومة', icon: Zap, grades: 'الصف 9–12',
    seo: 'محاكي الدارة الكهربائية: صِل المقاومات على التوالي أو التوازي، واحسب المقاومة المكافئة والتيار والجهد والقدرة لكل مقاومة بقانون أوم.',
    component: lazy(() => import('./physics/CircuitLab')) },
  { id: 'vectors', subject: 'physics', title: 'جمع المتجهات', description: 'اسحب المتجهات وشوف المحصلة ومركباتها واتجاهها', icon: Move, grades: 'الصف 9–11',
    seo: 'أداة جمع المتجهات التفاعلية: اسحب رؤوس المتجهات على الشبكة، وشاهد المحصلة ومقدارها واتجاهها ومركباتها السينية والصادية.',
    component: lazy(() => import('./physics/VectorsLab')) },
  { id: 'waves', subject: 'physics', title: 'مختبر الموجات', description: 'السعة والتردد والطول الموجي وتراكب موجتين', icon: Waves, grades: 'الصف 10–12',
    seo: 'مختبر الموجات التفاعلي: تحكم بالسعة والتردد والطول الموجي، وشاهد العلاقة v = fλ وتراكب موجتين والتداخل البنّاء والهدّام.',
    component: lazy(() => import('./physics/WavesLab')) },
  // ── الكيمياء
  { id: 'balancer', subject: 'chemistry', title: 'موازنة المعادلات', description: 'اكتب المعادلة وتتوازن تلقائياً مع عدّ الذرات بالطرفين', icon: Scale, grades: 'الصف 9–12',
    seo: 'موازن المعادلات الكيميائية: اكتب المتفاعلات والنواتج وتحصل على المعاملات الصحيحة مع جدول عدد ذرات كل عنصر في الطرفين.',
    component: lazy(() => import('./chemistry/EquationBalancer')) },
  { id: 'molar-mass', subject: 'chemistry', title: 'الكتلة المولية', description: 'من الصيغة الكيميائية إلى الكتلة المولية ونسبة كل عنصر', icon: FlaskConical, grades: 'الصف 9–11',
    seo: 'حاسبة الكتلة المولية: اكتب أي صيغة كيميائية مثل Ca(OH)2 أو CuSO4·5H2O واحصل على الكتلة المولية والنسبة المئوية لكل عنصر.',
    component: lazy(() => import('./chemistry/MolarMassLab')) },
  { id: 'ph', subject: 'chemistry', title: 'سلّم الحموضة pH', description: 'من التركيز إلى pH وpOH مع أمثلة من حياتك على السلّم', icon: Activity, grades: 'الصف 11–12',
    seo: 'حاسبة pH وسلم الحموضة: احسب pH وpOH وتركيز أيونات الهيدروجين والهيدروكسيد للأحماض والقواعد القوية، مع مواد يومية على السلم.',
    component: lazy(() => import('./chemistry/PhScaleLab')) },
  { id: 'electron-config', subject: 'chemistry', title: 'التوزيع الإلكتروني', description: 'اختر العنصر وشوف توزيعه ونموذج بور بالمستويات', icon: Orbit, grades: 'الصف 9–12',
    seo: 'التوزيع الإلكتروني ونموذج بور: اختر أي عنصر من 1 إلى 36 وشاهد توزيع إلكتروناته على المستويات والمستويات الفرعية وإلكترونات التكافؤ.',
    component: lazy(() => import('./chemistry/ElectronConfigLab')) },
  // ── الأحياء
  { id: 'punnett', subject: 'biology', title: 'مربع بانيت', description: 'تزاوج صفة أو صفتين مع النسب المظهرية والجينية', icon: Grid3x3, grades: 'الصف 10–12',
    seo: 'مربع بانيت التفاعلي: اختر الطرز الجينية للأبوين لصفة أو صفتين، وشاهد جميع الاحتمالات والنسب الجينية والمظهرية للأبناء.',
    component: lazy(() => import('./biology/PunnettLab')) },
  { id: 'dna-protein', subject: 'biology', title: 'من DNA إلى البروتين', description: 'النسخ والترجمة: من تسلسل DNA إلى mRNA ثم الأحماض الأمينية', icon: Dna, grades: 'الصف 11–12',
    seo: 'محاكاة النسخ والترجمة: اكتب تسلسل DNA وشاهد mRNA والكودونات والأحماض الأمينية خطوة بخطوة، وجرّب أثر الطفرات على البروتين.',
    component: lazy(() => import('./biology/DnaToProteinLab')) },
  { id: 'cell', subject: 'biology', title: 'الخلية التفاعلية', description: 'خلية حيوانية ونباتية: اضغط على أي عضية وتعرّف على وظيفتها', icon: CircleDot, grades: 'الصف 9–10',
    seo: 'الخلية التفاعلية: استكشف الخلية الحيوانية والنباتية، واضغط على النواة والميتوكندريا والبلاستيدات وغيرها لتعرف تركيبها ووظيفتها.',
    component: lazy(() => import('./biology/CellExplorerLab')) },
  { id: 'population', subject: 'biology', title: 'نمو الجماعات', description: 'النمو الأسّي واللوجستي والقدرة الاستيعابية برسم حي', icon: Sprout, grades: 'الصف 11–12',
    seo: 'محاكاة نمو الجماعات الحيوية: قارن النمو الأسي باللوجستي، وغيّر معدل النمو والقدرة الاستيعابية وشاهد منحنى حجم الجماعة مع الزمن.',
    component: lazy(() => import('./biology/PopulationLab')) },
  // ── الرياضيات
  { id: 'equation-solver', subject: 'math', title: 'حلّ المعادلات خطوة بخطوة', description: 'خطية وتربيعية ونظام معادلتين، مع الرسم والمميز', icon: Sigma, grades: 'الصف 9–12',
    seo: 'حل المعادلات خطوة بخطوة: معادلات خطية وتربيعية ونظام معادلتين بمجهولين، مع المميز والجذور والرسم البياني لكل خطوة.',
    component: lazy(() => import('./math/EquationSolverLab')) },
  { id: 'matrices', subject: 'math', title: 'حاسبة المصفوفات', description: 'الجمع والضرب والمحدد والنظير الضربي حتى 3×3 مع الخطوات', icon: Grid3x3, grades: 'الصف 11–12',
    seo: 'حاسبة المصفوفات: جمع وطرح وضرب المصفوفات وحساب المحدد والنظير الضربي للمصفوفات 2×2 و3×3 مع عرض خطوات الحل.',
    component: lazy(() => import('./math/MatrixLab')) },
  { id: 'statistics', subject: 'math', title: 'الإحصاء والبيانات', description: 'الوسط والوسيط والمنوال والانحراف المعياري مع مدرج تكراري', icon: BarChart3, grades: 'الصف 9–12',
    seo: 'حاسبة الإحصاء: أدخل البيانات واحصل على الوسط الحسابي والوسيط والمنوال والمدى والتباين والانحراف المعياري مع مدرج تكراري.',
    component: lazy(() => import('./math/StatisticsLab')) },
  { id: 'unit-circle', subject: 'math', title: 'دائرة الوحدة', description: 'اسحب الزاوية وشوف sin وcos وtan ومنحنياتها', icon: Orbit, grades: 'الصف 10–12',
    seo: 'دائرة الوحدة التفاعلية: اسحب الزاوية بالدرجات أو الراديان، وشاهد قيم الجيب وجيب التمام والظل ومنحنياتها والزوايا الخاصة.',
    component: lazy(() => import('./math/UnitCircleLab')) },
];

export const labTool = (id: string | undefined) => LAB_TOOLS.find((t) => t.id === id);
export const labToolsFor = (s: LabSubject) => LAB_TOOLS.filter((t) => t.subject === s);
