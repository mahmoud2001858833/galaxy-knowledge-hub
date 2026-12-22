import React, { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { HomeHero } from '@/components/home/HomeHero';
import { PlatformsThread } from '@/components/home/PlatformsThread';
import { QuickTour } from '@/components/home/QuickTour';
import { MainSections } from '@/components/home/MainSections';
import { PlatformTools } from '@/components/home/PlatformTools';
import { FutureProjects } from '@/components/home/FutureProjects';
import { useHomeAudience } from '@/features/student-home/useHomeAudience';

const StudentHome = lazy(() => import('@/features/student-home/StudentHome'));

/**
 * Home page. Built only from design tokens and src/config/platformSections.ts,
 * so the sections shown here always match the navbar and the section hubs.
 * Signed-in students get their own page first (src/features/student-home), then the same sections.
 * See docs/PLATFORM_IDENTITY.md and docs/DESIGN_SYSTEM.md.
 */

const ClosingBand: React.FC = () => (
  <section className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-l from-brand-from to-brand-to px-6 py-12 text-center text-white sm:px-12 sm:py-16">
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:20px_20px]"
    />
    <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
      <h2 className="text-3xl font-black leading-tight sm:text-4xl">جاهز تبدأ؟</h2>
      <p className="text-base leading-relaxed text-white/85 sm:text-lg">أنشئ حسابك مجاناً وابدأ بأول درس أو أول امتحان اليوم.</p>
      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link
          to="/auth"
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-3.5 font-bold text-[hsl(var(--brand-to))] shadow-lg transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          أنشئ حسابك
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </Link>
        <Link
          to="/learn"
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/40 px-7 py-3.5 font-bold transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          تصفّح المنصة أولاً
        </Link>
      </div>
    </div>
  </section>
);

const Loading = <div className="min-h-[70vh] animate-pulse rounded-[2rem] bg-muted" role="status" aria-label="جارٍ تحميل صفحتك" />;

const Index: React.FC = () => {
  const audience = useHomeAudience();
  return (
    <PageShell className="flex flex-col gap-16 sm:gap-24">
      <SEO
        title="آفاق العلم | منصة تعليمية أردنية تفاعلية للطالب والمعلم"
        canonicalUrl="/"
        description="آفاق العلم (Afaq Al-Ilm) منصة تعليمية أردنية: دروس المنهاج الأردني مع مساعد ذكي، مختبرات ومحاكاة علمية تفاعلية، امتحانات بنمط الوزارة، تحديات وألغاز، وجسر تواصل بين الطالب والمعلم وولي الأمر."
        keywords="آفاق العلم, افاق العلم, منصة آفاق العلم, Afaq Al-Ilm, منصة تعليمية أردنية, المنهاج الأردني, التوجيهي, منشئ الامتحانات, محاكاة علمية, فيزياء, كيمياء, أحياء, رياضيات"
      />
      {audience.kind === 'loading' ? Loading : audience.kind === 'student' ? (
        <>
          <Suspense fallback={Loading}><StudentHome key={audience.userId} userId={audience.userId} student={audience.student} /></Suspense>
          <MainSections />
          <PlatformsThread />
          <PlatformTools />
        </>
      ) : (
        <>
          <HomeHero />
          <PlatformsThread />
          <QuickTour />
          <MainSections />
          <PlatformTools />
          {audience.kind === 'visitor' && <ClosingBand />}
          <FutureProjects />
        </>
      )}
    </PageShell>
  );
};

export default Index;
