
import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import MathematiciansGallery from '@/components/mathematics/MathematiciansGallery';

const MathematiciansPage = () => {
  const navigate = useNavigate();

  return (
    <PageShell className="max-w-[1700px]">
      <PageHeader
        title="علماء الرياضيات"
        description="تعرّف على أبرز علماء الرياضيات عبر التاريخ وإسهاماتهم التي صاغت العلم الحديث"
        icon={Users}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المنصات العلمية', to: '/scientific-platforms' },
          { label: 'الرياضيات', to: '/mathematics' },
          { label: 'علماء الرياضيات' },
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
        <MathematiciansGallery />
      </motion.div>
    </PageShell>
  );
};

export default MathematiciansPage;
