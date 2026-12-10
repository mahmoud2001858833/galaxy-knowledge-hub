import React from 'react';
import { Atom, FlaskConical, Microscope, Sigma } from 'lucide-react';
import { PlatformsCatalog } from '@/components/subjects/PlatformsCatalog';

/** «المنصات العلمية»: الفيزياء والكيمياء والأحياء والرياضيات، كل منصة بأدواتها. */
const ScientificPlatforms: React.FC = () => (
  <PlatformsCatalog
    title="المنصات العلمية"
    tagline="أربع منصات علمية، كل وحدة بأدواتها: حسابات مع شرح، مساعد ذكي، علماء، بنك أسئلة، وتجارب تفاعلية."
    icon={Atom}
    accent={['--brand-to', '--brand-from']}
    seo={{
      title: 'المنصات العلمية: الفيزياء والكيمياء والأحياء والرياضيات | آفاق العلم',
      description: 'المنصات العلمية في آفاق العلم: منصة الفيزياء، منصة الكيمياء بالجدول الدوري التفاعلي، منصة الأحياء وموسوعة الأمراض، ومنصة الرياضيات برسم الدوال، مع مساعد ذكي للمنهاج الأردني.',
      keywords: 'المنصات العلمية, منصة الفيزياء, منصة الكيمياء, منصة الأحياء, منصة الرياضيات, المنهاج الأردني, آفاق العلم',
      path: '/scientific-platforms',
    }}
    platforms={[
      { id: 'physics', kind: 'physics', title: 'منصة الفيزياء', tagline: 'الميكانيكا والكهرباء والبصريات والفيزياء الحديثة', accent: ['--brand-to', '--chart-4'], icon: Atom, to: '/physics', requiresAuth: true, tools: ['الحسابات الفيزيائية', 'المساعد الذكي', 'علماء الفيزياء', 'بنك الأسئلة', 'تجارب 3D'] },
      { id: 'chemistry', kind: 'chemistry', title: 'منصة الكيمياء', tagline: 'الجدول الدوري التفاعلي والحسابات والتفاعلات', accent: ['--chart-4', '--brand-to'], icon: FlaskConical, to: '/chemistry', requiresAuth: true, tools: ['الجدول الدوري', 'الحسابات الكيميائية', 'المساعد الذكي', 'علماء الكيمياء', 'بنك الأسئلة'] },
      { id: 'biology', kind: 'biology', title: 'منصة الأحياء', tagline: 'الخلية والوراثة وجسم الإنسان والأمراض', accent: ['--brand-from', '--brand-to'], icon: Microscope, to: '/biology', requiresAuth: true, tools: ['الحسابات الحيوية', 'المساعد الذكي', 'علماء الأحياء', 'موسوعة الأمراض', 'بنك الأسئلة'] },
      { id: 'math', kind: 'math', title: 'منصة الرياضيات', tagline: 'الحاسبة ورسم الدوال وحل المسائل خطوة بخطوة', accent: ['--chart-5', '--gold'], icon: Sigma, to: '/mathematics', requiresAuth: true, tools: ['الحاسبة', 'رسم الدوال', 'المساعد الذكي', 'أعلام الرياضيات', 'بنك الأسئلة'] },
    ]}
  />
);

export default ScientificPlatforms;
