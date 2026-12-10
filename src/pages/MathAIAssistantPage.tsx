
import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import MathAIAssistant from '@/components/mathematics/MathAIAssistant';

const MathAIAssistantPage = () => {
  const navigate = useNavigate();

  return (
    <PageShell className="max-w-[1700px]">
      <PageHeader
        title="المساعد الذكي للرياضيات"
        description="مساعد ذكي متكامل لحل المسائل وشرح المفاهيم والمعادلات الرياضية خطوة بخطوة"
        icon={Sparkles}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المنصات العلمية', to: '/scientific-platforms' },
          { label: 'الرياضيات', to: '/mathematics' },
          { label: 'المساعد الذكي للرياضيات' },
        ]}
        actions={
          <Button
            onClick={() => navigate('/mathematics')}
            variant="outline"
            className="border-border text-primary hover:bg-secondary gap-2 rounded-xl"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            العودة لعالم الرياضيات
          </Button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full"
      >
        <MathAIAssistant />
      </motion.div>
    </PageShell>
  );
};

export default MathAIAssistantPage;
