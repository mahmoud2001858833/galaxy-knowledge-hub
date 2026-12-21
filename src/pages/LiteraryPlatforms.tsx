import React from 'react';
import { BookMarked, Languages, Moon, PenTool } from 'lucide-react';
import { PlatformsCatalog } from '@/components/subjects/PlatformsCatalog';
import { CONNECTED_PLATFORMS, connectedPlatformHref } from '@/config/platformSections';

/** «المنصات الأدبية»: العربية والإنجليزية والتربية الإسلامية، ومنصة بيان للكتابة والتصحيح. */
const bayan = CONNECTED_PLATFORMS.find((p) => p.id === 'bayan');
const bayanHref = bayan ? connectedPlatformHref(bayan) : null;

const LiteraryPlatforms: React.FC = () => (
  <PlatformsCatalog
    title="المنصات الأدبية"
    tagline="اللغة العربية والإنجليزية والتربية الإسلامية، ومنصة بيان اللي بتصحح كتابتك بمعايير الوزارة."
    icon={BookMarked}
    accent={['--gold', '--chart-5']}
    seo={{
      title: 'المنصات الأدبية: العربية والإنجليزية والتربية الإسلامية وبيان | آفاق العلم',
      description: 'المنصات الأدبية في آفاق العلم: منصة اللغة العربية، منصة اللغة الإنجليزية بمساعد ذكي، التربية الإسلامية والأحداث الهجرية، ومنصة بيان لتصحيح التعبير بمعايير الوزارة.',
      keywords: 'المنصات الأدبية, اللغة العربية, اللغة الإنجليزية, التربية الإسلامية, الأحداث الهجرية, بيان, تصحيح التعبير, آفاق العلم',
      path: '/literary-platforms',
    }}
    platforms={[
      { id: 'arabic', kind: 'arabic', title: 'منصة اللغة العربية', tagline: 'جمال العربية وأدبها بدروس وأنشطة تفاعلية', accent: ['--gold', '--chart-5'], icon: BookMarked, href: 'https://alarobh.store/', tools: ['النحو', 'الصرف', 'البلاغة', 'العروض', 'الأدب والنقد'] },
      { id: 'english', kind: 'english', title: 'منصة اللغة الإنجليزية', tagline: 'القواعد والكتابة والمحادثة مع مساعد ذكي', accent: ['--chart-4', '--brand-to'], icon: Languages, to: '/english-language', requiresAuth: true, tools: ['مختبر الأزمنة', 'الأفعال الشاذة', 'المفردات', 'الاستماع', 'المساعد الذكي', 'بنك الأسئلة'] },
      { id: 'islamic', kind: 'islamic', title: 'التربية الإسلامية', tagline: 'التجويد والزكاة والمواريث والمواقيت والسيرة', accent: ['--brand-from', '--gold'], icon: Moon, to: '/islamic-education', tools: ['أحكام التجويد', 'الزكاة', 'المواريث', 'مواقيت الصلاة', 'السيرة', 'سور القرآن'] },
      {
        id: 'bayan', kind: 'bayan', title: 'بيان', tagline: 'اكتب موضوع التعبير وخذ تصحيحاً وعلامة بمعايير الوزارة، بالعربي والإنجليزي', accent: ['--chart-5', '--brand-to'], icon: PenTool,
        ...(bayanHref ? { href: bayanHref } : { soon: true }),
        tools: ['تصحيح التعبير', 'العلامة الوزارية', 'اقتراحات للتحسين', 'عربي وإنجليزي'],
      },
    ]}
  />
);

export default LiteraryPlatforms;
