import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, Clock, Calendar } from 'lucide-react';
import StudySchedule from '@/components/studyOrganization/StudySchedule';
import PomodoroTimer from '@/components/studyOrganization/PomodoroTimer';
import MonthlySchedule from '@/components/studyOrganization/MonthlySchedule';

type TabValue = 'monthly' | 'daily' | 'pomodoro';
const VALID_TABS: readonly TabValue[] = ['monthly', 'daily', 'pomodoro'];

const StudyOrganization = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: TabValue = VALID_TABS.includes(tabParam as TabValue)
    ? (tabParam as TabValue)
    : 'monthly';

  const handleTabChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', value);
    setSearchParams(next, { replace: true });
  };

  return (
    <PageShell>
      <PageHeader
        title="تنظيم الدراسة"
        description="جداول شهرية ويومية ومؤقت بومودورو لتركيز أعلى"
        icon={CalendarDays}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'نظّم دراستك', to: '/organize' },
          { label: 'تنظيم الدراسة' },
        ]}
      />

      <Tabs
        dir="rtl"
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <div className="flex justify-center mb-8">
          <TabsList className="grid grid-cols-3 w-full max-w-2xl rounded-2xl bg-card border border-border p-1.5 h-auto shadow-sm">
            <TabsTrigger
              value="monthly"
              className="flex flex-col items-center gap-1 py-3 rounded-xl text-muted-foreground hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-colors"
            >
              <Calendar className="h-5 w-5" />
              <span className="text-sm font-medium">الجداول الشهرية</span>
            </TabsTrigger>
            <TabsTrigger
              value="daily"
              className="flex flex-col items-center gap-1 py-3 rounded-xl text-muted-foreground hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-colors"
            >
              <CalendarDays className="h-5 w-5" />
              <span className="text-sm font-medium">تنظيم الأيام</span>
            </TabsTrigger>
            <TabsTrigger
              value="pomodoro"
              className="flex flex-col items-center gap-1 py-3 rounded-xl text-muted-foreground hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-colors"
            >
              <Clock className="h-5 w-5" />
              <span className="text-sm font-medium">تقنية بومودورو</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <TabsContent value="monthly" className="mt-0">
            <Card className="rounded-3xl border border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle className="text-2xl text-foreground flex items-center gap-2">
                  <Calendar className="h-6 w-6 text-primary" />
                  الجداول الشهرية
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                  خطط لشهر كامل وتتبع تقدمك في تحقيق أهدافك الدراسية
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlySchedule />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="daily" className="mt-0">
            <Card className="rounded-3xl border border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle className="text-2xl text-foreground flex items-center gap-2">
                  <CalendarDays className="h-6 w-6 text-primary" />
                  تنظيم الأيام
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                  أضف جلسات الدراسة اليومية ونظم جدولك بشكل فعال
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StudySchedule />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pomodoro" className="mt-0">
            <Card className="rounded-3xl border border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle className="text-2xl text-foreground flex items-center gap-2">
                  <Clock className="h-6 w-6 text-primary" />
                  تقنية بومودورو
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                  استخدم تقنية بومودورو لزيادة التركيز مع تنبيهات صوتية واضحة
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PomodoroTimer />
              </CardContent>
            </Card>
          </TabsContent>
        </motion.div>
      </Tabs>
    </PageShell>
  );
};

export default StudyOrganization;
