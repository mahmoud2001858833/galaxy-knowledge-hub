import React from 'react';
import { BookOpen } from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import QuestionBank from '@/components/shared/QuestionBank';

const MathematicsQuestionBank = () => {
  return (
    <PageShell className="max-w-5xl">
      <PageHeader
        title="بنك الأسئلة - الرياضيات"
        description="أنشئ أسئلة رياضية مخصصة مع إجاباتها النموذجية"
        icon={BookOpen}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المنصات العلمية', to: '/scientific-platforms' },
          { label: 'الرياضيات', to: '/mathematics' },
          { label: 'بنك الأسئلة - الرياضيات' },
        ]}
      />

      <QuestionBank subject="mathematics" functionName="science-question-bank" />
    </PageShell>
  );
};

export default MathematicsQuestionBank;
