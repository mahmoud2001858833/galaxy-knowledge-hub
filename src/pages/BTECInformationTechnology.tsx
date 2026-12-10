import React, { lazy } from 'react';
import { Code2, Cpu, FolderOpen, Lightbulb, Rocket, Trophy, Wrench } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';

const ITFundamentals = lazy(() => import('@/components/btec/ITFundamentals'));

/** BTEC مسار تكنولوجيا المعلومات: تعلّم البرمجة، مصلّح الكود، تقنية المعلومات (تفاعلي)، مشاريع الطلبة. */
const BTECInformationTechnology: React.FC = () => (
  <SubjectPlatform
    kind="it"
    title="تكنولوجيا المعلومات"
    tagline="مسار BTEC للتقنية: تعلّم البرمجة خطوة بخطوة، صلّح كودك، افهم الحاسوب والشبكات من جوّا، واعرض مشاريعك."
    accent={['--primary', '--brand-to']}
    parent={{ label: 'BTEC', to: '/btec' }}
    seo={{
      title: 'تكنولوجيا المعلومات BTEC: تعلّم البرمجة ومصلّح الكود | آفاق العلم',
      description: 'مسار تكنولوجيا المعلومات BTEC في آفاق العلم: تعلّم البرمجة بمساعد ذكي، مصلّح الكود بالذكاء الاصطناعي، أساسيات تقنية المعلومات تفاعلياً (الأنظمة العددية، البوابات المنطقية، الشبكات)، ومعرض مشاريع الطلبة.',
      keywords: 'BTEC تكنولوجيا المعلومات, تعلم البرمجة, مصلح الكود, الأنظمة العددية, البوابات المنطقية, مشاريع الطلبة, آفاق العلم',
      path: '/btec/information-technology',
    }}
    tools={[
      { id: 'programming', title: 'تعلّم البرمجة', description: 'مساعد برمجي، مفاهيم، وتحويل المسائل لكود', icon: Code2, to: '/btec/it/programming' },
      { id: 'code-fixer', title: 'مصلّح الكود', description: 'الصق كودك وخذ الأخطاء مع التصحيح والشرح', icon: Wrench, to: '/btec/it/code-fixer' },
      { id: 'fundamentals', title: 'تقنية المعلومات', description: 'الأنظمة العددية، البوابات، القطع، والشبكات تفاعلياً', icon: Cpu, render: () => <ITFundamentals />, badge: 'تفاعلي' },
      { id: 'projects', title: 'مشاريع الطلبة', description: 'اعرض مشروعك وشوف مشاريع زملائك', icon: FolderOpen, to: '/btec/it/student-projects' },
    ]}
    links={[
      { title: 'نصائح التطوير', description: 'تقييم خبير لمشروعك ونصائح للتحسين', to: '/btec/it/dev-tips', icon: Lightbulb },
      { title: 'طوّر المنصة بإيدك', description: 'ابنِ عالمك الخاص داخل المنصة', to: '/btec/it/build-platform', icon: Rocket },
      { title: 'مسابقة الأفكار', description: 'قدّم فكرة مشروعك التقني', to: '/idea-competition', icon: Trophy },
    ]}
  />
);

export default BTECInformationTechnology;
