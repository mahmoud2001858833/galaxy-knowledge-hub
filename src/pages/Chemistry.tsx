import React, { lazy } from 'react';
import { Atom, Calculator, FileQuestion, FlaskConical, Sparkles, Trophy, Users } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';

const EnhancedPeriodicTable = lazy(() => import('@/components/chemistry/EnhancedPeriodicTable'));
const ChemistryCalculations = lazy(() => import('@/components/chemistry/ChemistryCalculations'));
const ChemistryScientists = lazy(() => import('@/components/chemistry/ChemistryScientists'));
const ChemistryAssistant = lazy(() => import('@/components/chemistry/ChemistryAssistant'));
const QuestionBank = lazy(() => import('@/components/shared/QuestionBank'));

/** منصة الكيمياء: الجدول الدوري، الحسابات، العلماء، المساعد الذكي، بنك الأسئلة (+ تجارب الكيمياء). */
const Chemistry: React.FC = () => (
  <SubjectPlatform
    kind="chemistry"
    lab="chemistry"
    title="منصة الكيمياء"
    tagline="الجدول الدوري التفاعلي والحسابات الكيميائية والتفاعلات: تعلّم الكيمياء وجرّبها بأمان."
    accent={['--chart-4', '--brand-to']}
    parent={{ label: 'المنصات العلمية', to: '/scientific-platforms' }}
    seo={{
      title: 'منصة الكيمياء | آفاق العلم',
      description: 'منصة الكيمياء في آفاق العلم: الجدول الدوري التفاعلي، حسابات كيميائية، علماء الكيمياء، مساعد ذكي للمنهاج الأردني، بنك أسئلة، وتجارب تفاعلية.',
      keywords: 'الكيمياء, الجدول الدوري, حسابات كيميائية, علماء الكيمياء, مساعد كيمياء ذكي, المنهاج الأردني, آفاق العلم',
      path: '/chemistry',
    }}
    tools={[
      { id: 'periodic-table', title: 'الجدول الدوري', description: 'كل عنصر بخصائصه، مع المقارنة بين العناصر', icon: Atom, render: () => <EnhancedPeriodicTable /> },
      { id: 'calculations', title: 'الحسابات الكيميائية', description: 'المول والتراكيز والمحاليل خطوة بخطوة', icon: Calculator, render: () => <ChemistryCalculations /> },
      { id: 'assistant', title: 'المساعد الذكي', description: 'اسأل عن أي تفاعل أو مفهوم كيميائي', icon: Sparkles, render: () => <ChemistryAssistant /> },
      { id: 'scientists', title: 'علماء الكيمياء', description: 'من جابر بن حيان إلى ماري كوري', icon: Users, render: () => <ChemistryScientists /> },
      { id: 'questions', title: 'بنك الأسئلة', description: 'أسئلة مخصصة مع إجاباتها النموذجية', icon: FileQuestion, render: () => <QuestionBank subject="chemistry" functionName="science-question-bank" /> },
    ]}
    links={[
      { title: 'تجارب الكيمياء', description: 'التفاعلات والمعايرة والاتزان بالمختبر', to: '/labs?subject=chemistry', icon: FlaskConical },
      { title: 'تحدّي الأسبوع', description: 'نافس زملاءك بأسئلة الكيمياء', to: '/challenges', icon: Trophy },
      { title: 'كل التجارب العلمية', description: 'مختبرات كل المواد حسب الصف', to: '/labs', icon: Atom },
    ]}
  />
);

export default Chemistry;
