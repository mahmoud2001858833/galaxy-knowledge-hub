import React, { lazy } from 'react';
import { Atom, Bone, Calculator, FileQuestion, FlaskConical, HeartPulse, Sparkles, Users } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';

const BiologyCalculations = lazy(() => import('@/components/biology/BiologyCalculations'));
const BiologyAIAssistant = lazy(() => import('@/components/biology/BiologyAIAssistant'));
const BiologyScientists = lazy(() => import('@/components/biology/BiologyScientists'));
const DiseasesEncyclopedia = lazy(() => import('@/components/biology/DiseasesEncyclopedia'));
const QuestionBank = lazy(() => import('@/components/shared/QuestionBank'));

/** منصة الأحياء: الحسابات الحيوية، المساعد الذكي، العلماء، موسوعة الأمراض، بنك الأسئلة (+ تجارب الأحياء). */
const Biology: React.FC = () => (
  <SubjectPlatform
    kind="biology"
    lab="biology"
    title="منصة الأحياء"
    tagline="الخلية والوراثة وجسم الإنسان: احسب، اسأل، واستكشف الأمراض والعلماء، وجرّب بالمختبر."
    accent={['--brand-from', '--brand-to']}
    parent={{ label: 'المنصات العلمية', to: '/scientific-platforms' }}
    seo={{
      title: 'منصة الأحياء | آفاق العلم',
      description: 'منصة الأحياء في آفاق العلم: حسابات حيوية، مساعد ذكي للمنهاج الأردني، علماء الأحياء، موسوعة الأمراض، بنك أسئلة، وتجارب تفاعلية.',
      keywords: 'الأحياء, علم الأحياء, الوراثة, الخلية, موسوعة الأمراض, علماء الأحياء, المنهاج الأردني, آفاق العلم',
      path: '/biology',
    }}
    tools={[
      { id: 'calculations', title: 'الحسابات الحيوية', description: 'أكثر من 20 حساباً حيوياً وطبياً مع الشرح', icon: Calculator, render: () => <BiologyCalculations /> },
      { id: 'assistant', title: 'المساعد الذكي', description: 'اسأل أي سؤال بالأحياء وخذ شرحاً واضحاً', icon: Sparkles, render: () => <BiologyAIAssistant /> },
      { id: 'scientists', title: 'علماء الأحياء', description: 'أبرز العلماء واكتشافاتهم', icon: Users, render: () => <BiologyScientists /> },
      { id: 'diseases', title: 'موسوعة الأمراض', description: 'الأمراض وأعراضها وأسبابها والوقاية منها', icon: HeartPulse, render: () => <DiseasesEncyclopedia /> },
      { id: 'questions', title: 'بنك الأسئلة', description: 'أسئلة مخصصة مع إجاباتها النموذجية', icon: FileQuestion, render: () => <QuestionBank subject="biology" functionName="science-question-bank" /> },
    ]}
    links={[
      { title: 'تجارب الأحياء', description: 'الخلية والوراثة والبناء الضوئي بالمختبر', to: '/labs?subject=biology', icon: FlaskConical },
      { title: 'مرآة التشريح', description: 'عظام إيدك وجمجمتك تتحرك معك بالكاميرا', to: '/anatomy-mirror', icon: Bone },
      { title: 'كل التجارب العلمية', description: 'مختبرات كل المواد حسب الصف', to: '/labs', icon: Atom },
    ]}
  />
);

export default Biology;
