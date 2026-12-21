import React from 'react';
import { Brain, Calculator, ChartLine, FileQuestion, FlaskConical, Layers, Trophy, User } from 'lucide-react';
import { SubjectPlatform } from '@/components/subjects/SubjectPlatform';

/** منصة الرياضيات: كل أداة صفحة مستقلة (الحاسبة، الرسوم البيانية، الأعلام، المساعد، بنك الأسئلة). */
const Mathematics: React.FC = () => (
  <SubjectPlatform
    kind="math"
    lab="math"
    title="منصة الرياضيات"
    tagline="احسب وارسم الدوال وحلّ المسائل خطوة بخطوة، وتعرّف على أعلام الرياضيات."
    accent={['--chart-5', '--gold']}
    parent={{ label: 'المنصات العلمية', to: '/scientific-platforms' }}
    seo={{
      title: 'منصة الرياضيات | آفاق العلم',
      description: 'منصة الرياضيات في آفاق العلم: حاسبة رياضية، رسم الدوال، الدوال ثلاثية الأبعاد، مساعد ذكي يحل المسائل، أعلام الرياضيات، وبنك أسئلة للمنهاج الأردني.',
      keywords: 'الرياضيات, حاسبة, رسم الدوال, الدوال ثلاثية الأبعاد, حل مسائل رياضيات, بنك أسئلة رياضيات, المنهاج الأردني, آفاق العلم',
      path: '/mathematics',
    }}
    tools={[
      { id: 'calculator', title: 'الحاسبة الرياضية', description: 'حاسبة متقدمة للعمليات الرياضية', icon: Calculator, to: '/mathematics/calculator' },
      { id: 'graphs', title: 'رسم الدوال', description: 'دوال برسوم بيانية تفاعلية', icon: ChartLine, to: '/mathematics/graph-visualizer' },
      { id: 'assistant', title: 'المساعد الذكي', description: 'يحل المسائل ويشرح كل خطوة', icon: Brain, to: '/mathematics/ai-assistant' },
      { id: 'mathematicians', title: 'أعلام الرياضيات', description: 'أشهر علماء الرياضيات وإنجازاتهم', icon: User, to: '/mathematics/mathematicians' },
      { id: 'questions', title: 'بنك الأسئلة', description: 'أسئلة حسب الوحدة والصعوبة مع الإجابات', icon: FileQuestion, to: '/mathematics/question-bank' },
    ]}
    links={[
      { title: 'الدوال ثلاثية الأبعاد', description: 'ارسم سطح أي دالة ودوّره بإيدك', to: '/3d-function-visualizer', icon: Layers },
      { title: 'تجارب الرياضيات', description: 'الاحتمالات والهندسة الفراغية تفاعلياً', to: '/labs?subject=math', icon: FlaskConical },
      { title: 'تحدّي الأسبوع', description: 'نافس زملاءك بمسائل الرياضيات', to: '/challenges', icon: Trophy },
    ]}
  />
);

export default Mathematics;
