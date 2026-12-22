import { Bot, CalendarClock, Code2, Cpu, FolderOpen, Lightbulb, Palette, Wrench, type LucideIcon } from 'lucide-react';
import { btecToolPath } from '@/features/btec-lab/catalog';
import { btecToolsFor } from '@/features/btec-lab/registry';

/** The platform's own tools that serve each unit. Units without a fitting tool get none. */
export interface UnitTool { title: string; text: string; to: string; icon: LucideIcon }

const T = {
  code: { title: 'تعلّم البرمجة', text: 'اكتب الشيفرة وجرّبها في المتصفح', to: '/btec/it/programming', icon: Code2 },
  fix: { title: 'مصلّح الشيفرة', text: 'افهم سبب الخطأ قبل أن تصلحه', to: '/btec/it/code-fixer', icon: Wrench },
  basics: { title: 'أساسيات تقنية المعلومات', text: 'الأنظمة العددية والبوابات والقطع والشبكات', to: '/btec/information-technology?tool=fundamentals', icon: Cpu },
  tips: { title: 'نصائح التطوير', text: 'صِف مشروعك واحصل على ملاحظات لتحسينه', to: '/btec/it/dev-tips', icon: Lightbulb },
  projects: { title: 'مشاريع الطلبة', text: 'اطّلع على أعمال زملائك واعرض عملك', to: '/btec/it/student-projects', icon: FolderOpen },
  art: { title: 'الفن والتصميم', text: 'أدوات الرسم والتصميم في المنصة', to: '/btec/art', icon: Palette },
  robots: { title: 'الروبوتات', text: 'محاكاة الذراع الآلية وعالم الروبوتات', to: '/robotics', icon: Bot },
  plan: { title: 'تنظيم الدراسة', text: 'جداول وخطط ومؤقت لمتابعة المشروع', to: '/organize', icon: CalendarClock },
} satisfies Record<string, UnitTool>;

const BUILD = [T.code, T.fix, T.tips, T.projects];
const MAP: Record<string, UnitTool[]> = {
  'l2-3': [T.basics], 'l2-4': [T.basics], 'l2-5': BUILD, 'l2-6': [T.art], 'l2-7': BUILD, 'l2-8': BUILD, 'l2-9': [T.code, T.projects],
  'l3-1': [T.basics], 'l3-4': BUILD, 'l3-6': BUILD, 'l3-7': BUILD, 'l3-8': BUILD, 'l3-9': [T.plan], 'l3-12': [T.basics], 'l3-13': [T.code, T.fix],
  'l3-14': [T.code, T.fix], 'l3-16': [T.art], 'l3-17': [T.art], 'l3-22': [T.robots, T.code], 'l3-24': [T.basics], 'l3-25': BUILD,
};
const fromLab = (id: string): UnitTool[] => btecToolsFor('it').filter((t) => t.units.includes(id)).map((t) => ({ title: t.title, text: t.description, to: btecToolPath(t), icon: t.icon }));
/** The interactive tools made for the unit first, then the older platform pages. */
export const toolsForUnit = (id: string): UnitTool[] => [...fromLab(id), ...(MAP[id] ?? [])];
