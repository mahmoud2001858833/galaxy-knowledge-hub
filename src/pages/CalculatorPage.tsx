import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import HandheldCalculator from '@/components/mathematics/HandheldCalculator';

const CalculatorPage = () => {
  const navigate = useNavigate();

  return (
    <PageShell className="max-w-[1600px]">
      <PageHeader
        title="الحاسبة الرياضية المدمجة بالذكاء الاصطناعي"
        description="محرك رياضي متكامل يجمع بين الآلة الحاسبة العلمية الفائقة والمساعد الذكي لحل المسائل والمعادلات خطوة بخطوة باللغة الطبيعية"
        icon={Calculator}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المنصات العلمية', to: '/scientific-platforms' },
          { label: 'الرياضيات', to: '/mathematics' },
          { label: 'الحاسبة الرياضية المدمجة بالذكاء الاصطناعي' },
        ]}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-8"
      >
        <HandheldCalculator />
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex justify-center"
      >
        <Button
          onClick={() => navigate('/mathematics')}
          variant="outline"
          className="group border-border text-primary hover:bg-secondary gap-2 rounded-xl"
        >
          العودة لعالم الرياضيات
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform rotate-180" />
        </Button>
      </motion.div>
    </PageShell>
  );
};

export default CalculatorPage;
