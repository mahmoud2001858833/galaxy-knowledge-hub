import React from 'react';
import { Bot, Cpu, Globe2, Wand2 } from 'lucide-react';
import { PlatformsCatalog } from '@/components/subjects/PlatformsCatalog';

/** «الروبوتات» inside the AI section: the robots world, the robot lab simulation, and the robot generator. */
const RoboticsHub: React.FC = () => (
  <PlatformsCatalog
    title="الروبوتات"
    tagline="تعرّف على عالم الروبوتات، برمج روبوتك وشغّله بالمحاكاة، وصمّم روبوتك الخاص بالمولّد."
    icon={Bot}
    accent={['--chart-4', '--brand-to']}
    parent={{ label: 'الذكاء الاصطناعي', to: '/ai' }}
    seo={{
      title: 'الروبوتات: عالم الروبوتات ومحاكاة الروبوت ومولّد الروبوتات | آفاق العلم',
      description: 'قسم الروبوتات في آفاق العلم: تعلّم أنواع الروبوتات ومكوّناتها، برمج روبوتاً بالمكعبات وشغّله على مهمات، حرّك ذراعاً آلية، وصمّم روبوتك بالمولّد.',
      keywords: 'الروبوتات, برمجة الروبوت, محاكاة روبوت, ذراع آلية, مولد روبوتات, الذكاء الاصطناعي, آفاق العلم',
      path: '/robotics',
    }}
    platforms={[
      { id: 'world', kind: 'robotWorld', title: 'عالم الروبوتات', tagline: 'أنواع الروبوتات ومكوّناتها وحساساتها واستخداماتها بحياتنا', accent: ['--chart-4', '--brand-to'], icon: Globe2, to: '/robotics/world', tools: ['أنواع الروبوتات', 'المكوّنات', 'الحساسات', 'تاريخ الروبوت', 'اختبر نفسك'] },
      { id: 'simulation', kind: 'robotArm', title: 'محاكاة الروبوت', tagline: 'برمج روبوتك بالمكعبات، شغّله على مهمات، وحرّك الذراع الآلية', accent: ['--brand-to', '--brand-from'], icon: Cpu, to: '/robotics/simulation', tools: ['برمجة بالمكعبات', 'مهمات بمستويات', 'الحساسات', 'القيادة الذاتية', 'الذراع الآلية'] },
      { id: 'generator', kind: 'robotGen', title: 'مولّد الروبوتات', tagline: 'صِف الروبوت اللي ببالك وخذ تصميمه ومكوّناته وطريقة بنائه', accent: ['--gold', '--chart-5'], icon: Wand2, to: '/robotics/generator', tools: ['تصميم بالذكاء الاصطناعي', 'قائمة المكوّنات', 'خطوات البناء', 'التكلفة التقريبية'] },
    ]}
  />
);

export default RoboticsHub;
