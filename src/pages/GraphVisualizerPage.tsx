
import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import GraphVisualizer from '@/components/mathematics/GraphVisualizer';

const GraphVisualizerPage = () => {
  const navigate = useNavigate();

  return (
    <PageShell className="max-w-[1800px]">
      <PageHeader
        title="معرض الرسوم البيانية الفائق والمصمم الذكي"
        description="تمثيل بياني موسّع عالي الدقة مع دعم أكثر من 100 دالة وعملية رياضية، ومولد معادلات فوري مدعوم بالذكاء الاصطناعي"
        icon={LineChart}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المنصات العلمية', to: '/scientific-platforms' },
          { label: 'الرياضيات', to: '/mathematics' },
          { label: 'معرض الرسوم البيانية الفائق والمصمم الذكي' },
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
        <GraphVisualizer />
      </motion.div>
    </PageShell>
  );
};

export default GraphVisualizerPage;
