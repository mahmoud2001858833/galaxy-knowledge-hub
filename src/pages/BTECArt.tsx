import React, { lazy } from 'react';
import { Bot, Images, Lightbulb, Sparkles, Star, Trophy, Upload, Users } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';

const StudentArtProjects = lazy(() => import('@/components/artDesign/StudentArtProjects'));
const AIForArt = lazy(() => import('@/components/artDesign/AIForArt'));
const ArtistsGallery = lazy(() => import('@/components/artDesign/ArtistsGallery'));
const ArtChallenge = lazy(() => import('@/components/artDesign/ArtChallenge'));
const RateYourArt = lazy(() => import('@/components/artDesign/RateYourArt'));
const DrawingTips = lazy(() => import('@/components/artDesign/DrawingTips'));

/** BTEC مسار الفن والتصميم: معرض الأعمال، الذكاء الاصطناعي للفن، الفنانون، التحدي، التقييم، نصائح الرسم. */
const BTECArt: React.FC = () => (
  <SubjectPlatform
    kind="art"
    title="الفن والتصميم"
    tagline="مسار BTEC للفن: اعرض أعمالك، اسمع رأي الذكاء الاصطناعي فيها، تعرّف على الفنانين، وتحدَّ زملاءك."
    accent={['--chart-5', '--gold']}
    parent={{ label: 'BTEC', to: '/btec' }}
    seo={{
      title: 'الفن والتصميم BTEC: معرض الأعمال وتحدّي الرسم | آفاق العلم',
      description: 'مسار الفن والتصميم BTEC في آفاق العلم: معرض أعمال الطلبة، تقييم عملك بالذكاء الاصطناعي، الفنانون العالميون والعرب، تحدّي فني، نصائح الرسم، وتوليد الصور.',
      keywords: 'BTEC الفن والتصميم, معرض فني, تحدي رسم, تقييم الرسم بالذكاء الاصطناعي, الفنانون, نصائح الرسم, آفاق العلم',
      path: '/btec/art',
    }}
    tools={[
      { id: 'projects', title: 'معرض الأعمال', description: 'ارفع عملك وشوف أعمال زملائك', icon: Upload, render: () => <StudentArtProjects /> },
      { id: 'rate', title: 'قيّم عملك', description: 'ارفع صورة وخذ تقييماً ونصائح', icon: Star, render: () => <RateYourArt /> },
      { id: 'challenge', title: 'تحدّي فني', description: 'موضوع جديد كل مرة ووقت محدد', icon: Trophy, render: () => <ArtChallenge /> },
      { id: 'ai', title: 'اسأل عن الفن', description: 'مساعد ذكي بتاريخ الفن والتقنيات', icon: Bot, render: () => <AIForArt /> },
      { id: 'artists', title: 'الفنانون', description: 'أشهر الفنانين وأعمالهم', icon: Users, render: () => <ArtistsGallery /> },
      { id: 'tips', title: 'نصائح الرسم', description: 'أساسيات المنظور والظل والألوان', icon: Lightbulb, render: () => <DrawingTips /> },
    ]}
    links={[
      { title: 'توليد الصور', description: 'حوّل وصفك لصورة بالذكاء الاصطناعي', to: '/ai-image-generator', icon: Sparkles },
      { title: 'مكتبة الصور التعليمية', description: 'صور الحصص من معلميك', to: '/visual-library', icon: Images },
    ]}
  />
);

export default BTECArt;
