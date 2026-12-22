import React, { lazy } from 'react';
import { Code2, Cpu, FolderOpen, Lightbulb, Rocket, Trophy, Wrench } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';
import { UnitMap } from '@/features/btec/UnitMap';
import { BTEC_UNITS } from '@/features/btec/units';
import { ToolSection } from '@/features/btec-lab/ToolGrid';

const ITFundamentals = lazy(() => import('@/components/btec/ITFundamentals'));

/** BTEC مسار تكنولوجيا المعلومات: خريطة الوحدات والمعايير، ثم أدوات المنصة ومشاريع الطلبة. */
const BTECInformationTechnology: React.FC = () => (
  <SubjectPlatform
    kind="it"
    title="تكنولوجيا المعلومات"
    tagline="اعرف المطلوب في كل وحدة، وتابع أدلتك معيارًا بعد معيار، واحسب درجتك قبل أن تُعلَن."
    accent={['--primary', '--brand-to']}
    stats={[{ value: String(BTEC_UNITS.length), label: 'وحدة' }, { value: String(BTEC_UNITS.reduce((s, u) => s + u.codes.length, 0)), label: 'معيارًا مشروحًا' }]}
    parent={{ label: 'BTEC', to: '/btec' }}
    seo={{
      title: 'BTEC تكنولوجيا المعلومات: الوحدات والمعايير وحاسبة الشهادة | آفاق العلم',
      description: 'وحدات BTEC لتكنولوجيا المعلومات للمستويين الثاني والثالث: معايير النجاح والجدارة والامتياز بلغة بسيطة، ومتابعة الأدلة، وحاسبة الشهادة، وأدوات البرمجة والشبكات.',
      keywords: 'BTEC تكنولوجيا المعلومات, تعلم البرمجة, مصلح الكود, الأنظمة العددية, البوابات المنطقية, مشاريع الطلبة, آفاق العلم',
      path: '/btec/information-technology',
    }}
    tools={[
      { id: 'programming', title: 'تعلّم البرمجة', description: 'مساعد برمجي، مفاهيم، وتحويل المسائل إلى شيفرة', icon: Code2, to: '/btec/it/programming' },
      { id: 'code-fixer', title: 'مصلّح الشيفرة', description: 'الصق شيفرتك واحصل على الأخطاء مع الشرح والتصحيح', icon: Wrench, to: '/btec/it/code-fixer' },
      { id: 'fundamentals', title: 'تقنية المعلومات', description: 'الأنظمة العددية، البوابات، القطع، والشبكات تفاعلياً', icon: Cpu, render: () => <ITFundamentals />, badge: 'تفاعلي' },
      { id: 'projects', title: 'مشاريع الطلبة', description: 'اعرض مشروعك واطّلع على مشاريع زملائك', icon: FolderOpen, to: '/btec/it/student-projects' },
    ]}
    links={[
      { title: 'نصائح التطوير', description: 'تقييم خبير لمشروعك ونصائح للتحسين', to: '/btec/it/dev-tips', icon: Lightbulb },
      { title: 'طوّر المنصة بنفسك', description: 'ابنِ عالمك الخاص داخل المنصة', to: '/btec/it/build-platform', icon: Rocket },
      { title: 'مسابقة الأفكار', description: 'قدّم فكرة مشروعك التقني', to: '/idea-competition', icon: Trophy },
    ]}
  >
    <UnitMap />
    <ToolSection track="it" />
  </SubjectPlatform>
);

export default BTECInformationTechnology;
