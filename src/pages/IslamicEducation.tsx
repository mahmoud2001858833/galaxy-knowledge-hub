import React from 'react';
import { Calendar, History } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';
import { literaryToolsFor, LITERARY_SUBJECTS } from '@/features/literary-lab/registry';

/** منصة التربية الإسلامية: الأدوات التفاعلية الثماني، والأحداث الهجرية، والعصور التاريخية. */
const IslamicEducation: React.FC = () => (
  <SubjectPlatform
    kind="islamic"
    title="التربية الإسلامية"
    tagline="المواقيت والقبلة والتجويد والزكاة والمواريث والسيرة وسور القرآن: أدوات تتعلّم بها وتختبر نفسك، مفتوحة للجميع."
    accent={LITERARY_SUBJECTS.islamic.accent}
    parent={{ label: 'المنصات الأدبية', to: '/literary-platforms' }}
    seo={{
      title: 'التربية الإسلامية: أدوات تفاعلية وسيرة وأحداث هجرية | آفاق العلم',
      description: 'منصة التربية الإسلامية في آفاق العلم: مواقيت الصلاة والقبلة، وأحكام التجويد، وحاسبتا الزكاة والمواريث، وفهرس سور القرآن، والسيرة والأحداث الهجرية.',
      keywords: 'التربية الإسلامية, أحكام التجويد, حاسبة الزكاة, حاسبة المواريث, مواقيت الصلاة, السيرة النبوية, آفاق العلم',
      path: '/islamic-education',
    }}
    tools={literaryToolsFor('islamic').map((t) => ({ id: t.id, title: t.title, description: t.description, icon: t.icon, to: `/islamic-tools/${t.id}` }))}
    links={[
      { title: 'السنوات الهجرية وأحداثها', description: 'أبرز الأحداث سنةً بسنة', to: '/islamic-education/hijri-events', icon: Calendar },
      { title: 'أحداث الفترات التاريخية', description: 'قارن بين العصور وتطوّر الحياة فيها', to: '/islamic-education/historical-eras', icon: History },
    ]}
  />
);

export default IslamicEducation;
