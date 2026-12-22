import React, { lazy } from 'react';
import { Bot, Images, Lightbulb, Sparkles, Star, Trophy, Upload, Users } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';
import { ToolSection } from '@/features/btec-lab/ToolGrid';

const StudentArtProjects = lazy(() => import('@/components/artDesign/StudentArtProjects'));
const AIForArt = lazy(() => import('@/components/artDesign/AIForArt'));
const ArtistsGallery = lazy(() => import('@/components/artDesign/ArtistsGallery'));
const ArtChallenge = lazy(() => import('@/components/artDesign/ArtChallenge'));
const RateYourArt = lazy(() => import('@/components/artDesign/RateYourArt'));
const DrawingTips = lazy(() => import('@/components/artDesign/DrawingTips'));

/** BTEC مسار الفن والتصميم: المرسم التفاعلي، ثم معرض الأعمال والتحدي والتقييم والفنانون ودروس الرسم. */
const BTECArt: React.FC = () => (
  <SubjectPlatform
    kind="art"
    title="الفن والتصميم"
    tagline="ارسم وصمّم وجرّب داخل المتصفح، ووثّق مراحل عملك، ثم اعرضه على زملائك."
    accent={['--chart-5', '--gold']}
    parent={{ label: 'BTEC', to: '/btec' }}
    seo={{
      title: 'الفن والتصميم BTEC: المرسم التفاعلي ومعرض الأعمال | آفاق العلم',
      description: 'مسار الفن والتصميم BTEC: أدوات للون والمنظور والضوء والزخرفة والتطريز والتحريك والملصقات، ومعرض أعمال الطلبة، وتحدّي الرسم، والفنانون، ودروس قصيرة.',
      keywords: 'BTEC الفن والتصميم, معرض فني, تحدي رسم, تقييم الرسم بالذكاء الاصطناعي, الفنانون, نصائح الرسم, آفاق العلم',
      path: '/btec/art',
    }}
    tools={[
      { id: 'projects', title: 'معرض الأعمال', description: 'ارفع عملك واطّلع على أعمال زملائك', icon: Upload, render: () => <StudentArtProjects /> },
      { id: 'rate', title: 'قيّم عملك', description: 'ارفع صورة عملك واقرأ ملاحظات تساعدك على تطويره', icon: Star, render: () => <RateYourArt /> },
      { id: 'challenge', title: 'تحدّي فني', description: 'موضوع وقيد ووقت، ولوحة رسم جاهزة', icon: Trophy, render: () => <ArtChallenge /> },
      { id: 'ai', title: 'اسأل عن الفن', description: 'مساعد يجيبك عن تاريخ الفن وتقنياته', icon: Bot, render: () => <AIForArt /> },
      { id: 'artists', title: 'الفنانون', description: 'حياتهم وأساليبهم وكيف تنظر إلى أعمالهم', icon: Users, render: () => <ArtistsGallery /> },
      { id: 'tips', title: 'دروس الرسم', description: 'دروس قصيرة مع تمرين من خمس دقائق', icon: Lightbulb, render: () => <DrawingTips /> },
    ]}
    links={[
      { title: 'توليد الصور', description: 'حوّل وصفك إلى صورة بالذكاء الاصطناعي', to: '/ai-image-generator', icon: Sparkles },
      { title: 'مكتبة الصور التعليمية', description: 'صور تعليمية يضيفها المعلمون', to: '/visual-library', icon: Images },
    ]}
  >
    <ToolSection track="art" />
  </SubjectPlatform>
);

export default BTECArt;
