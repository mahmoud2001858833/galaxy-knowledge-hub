import React, { lazy } from 'react';
import { Atom, Calculator, FileQuestion, FlaskConical, Layers, Sparkles, Trophy, Users } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';

const PhysicsCalculations = lazy(() => import('@/components/physics/PhysicsCalculations'));
const PhysicsAIAssistant = lazy(() => import('@/components/physics/PhysicsAIAssistant'));
const PhysicsScientists = lazy(() => import('@/components/physics/PhysicsScientists'));
const QuestionBank = lazy(() => import('@/components/shared/QuestionBank'));

/** منصة الفيزياء: الحسابات، المساعد الذكي، العلماء، بنك الأسئلة (+ تجارب الفيزياء). */
const Physics: React.FC = () => (
  <SubjectPlatform
    kind="physics"
    lab="physics"
    title="منصة الفيزياء"
    tagline="الميكانيكا والكهرباء والبصريات والفيزياء الحديثة: احسب، اسأل، وتعرّف على العلماء، وجرّب بنفسك بالمختبر."
    accent={['--brand-to', '--chart-4']}
    parent={{ label: 'المنصات العلمية', to: '/scientific-platforms' }}
    seo={{
      title: 'منصة الفيزياء | آفاق العلم',
      description: 'منصة الفيزياء في آفاق العلم: حسابات فيزيائية مع شرح، مساعد ذكي للمنهاج الأردني، علماء الفيزياء، بنك أسئلة، وتجارب تفاعلية ثلاثية الأبعاد.',
      keywords: 'الفيزياء, حسابات فيزيائية, قوانين الفيزياء, مساعد فيزياء ذكي, علماء الفيزياء, المنهاج الأردني, آفاق العلم',
      path: '/physics',
    }}
    tools={[
      { id: 'calculations', title: 'الحسابات الفيزيائية', description: 'احسب المعادلات الفيزيائية مع شرح كل خطوة', icon: Calculator, render: () => <PhysicsCalculations /> },
      { id: 'assistant', title: 'المساعد الذكي', description: 'اسأل أي سؤال بالفيزياء وخذ شرحاً واضحاً', icon: Sparkles, render: () => <PhysicsAIAssistant /> },
      { id: 'scientists', title: 'علماء الفيزياء', description: 'أبرز العلماء وإنجازاتهم عبر التاريخ', icon: Users, render: () => <PhysicsScientists /> },
      { id: 'questions', title: 'بنك الأسئلة', description: 'أسئلة مخصصة مع إجاباتها النموذجية', icon: FileQuestion, render: () => <QuestionBank subject="physics" functionName="science-question-bank" /> },
      { id: 'labs', title: 'تجارب الفيزياء', description: 'محاكاة ثلاثية الأبعاد حسب صفك', icon: FlaskConical, to: '/labs?subject=physics', badge: '3D' },
    ]}
    links={[
      { title: 'الدوال ثلاثية الأبعاد', description: 'ارسم سطوح الدوال ودوّرها', to: '/3d-function-visualizer', icon: Layers },
      { title: 'تحدّي الأسبوع', description: 'نافس زملاءك بأسئلة الفيزياء', to: '/challenges', icon: Trophy },
      { title: 'كل التجارب العلمية', description: 'مختبرات كل المواد حسب الصف', to: '/labs', icon: Atom },
    ]}
  />
);

export default Physics;
