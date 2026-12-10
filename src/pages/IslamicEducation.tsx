import React from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { PageShell } from '@/components/layout/PageShell';
import { useLanguage } from '@/i18n/LanguageContext';
import { ArrowLeft, ArrowRight, Calendar, ChevronLeft, History, Book, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const IslamicEducation = () => {
  const navigate = useNavigate();
  const { t, dir } = useLanguage();

  const sections = [
    {
      title: "السنوات الهجرية وأحداثها",
      titleEn: "Hijri Years & Events",
      icon: Calendar,
      image: "https://images.unsplash.com/photo-1564769625905-50e93615e769?w=800&auto=format&fit=crop",
      accent: '--brand-from',
      accentEnd: '--brand-to',
      description: "استكشف الأحداث التاريخية الإسلامية من خلال السنوات الهجرية",
      descriptionEn: "Explore Islamic historical events through Hijri years",
      link: "/islamic-education/hijri-events"
    },
    {
      title: "أحداث الفترات التاريخية",
      titleEn: "Historical Eras Events",
      icon: History,
      image: "https://images.unsplash.com/photo-1519817650390-64a93db51149?w=800&auto=format&fit=crop",
      accent: '--gold',
      accentEnd: '--brand-from',
      description: "قارن بين الفترات التاريخية واكتشف تطور العادات والقوانين",
      descriptionEn: "Compare historical periods and discover evolution of customs and laws",
      link: "/islamic-education/historical-eras"
    }
  ];

  return (
    <PageShell>
      {/* Hero Gradient Band */}
      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--brand-from)), hsl(var(--gold)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Book aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="مسار الصفحة" className="flex flex-wrap items-center gap-1.5 text-xs text-white/80">
              <Link to="/" className="hover:text-white">الرئيسية</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <Link to="/literary-platforms" className="hover:text-white">المنصات الأدبية</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <span className="text-white">التربية الإسلامية</span>
            </nav>

            <Button
              onClick={() => navigate('/literary-platforms')}
              variant="ghost"
              size="sm"
              className="text-white hover:text-white gap-1.5 rounded-xl border"
              style={{ backgroundColor: 'hsl(0 0% 100% / 0.16)', borderColor: 'hsl(0 0% 100% / 0.28)' }}
            >
              {dir === 'rtl' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              <span>{t.common.back}</span>
            </Button>
          </div>

          <div className="max-w-2xl">
            <span
              className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border backdrop-blur-sm"
              style={{ backgroundColor: 'hsl(0 0% 100% / 0.18)', borderColor: 'hsl(0 0% 100% / 0.3)' }}
            >
              <Book className="h-7 w-7 text-white" aria-hidden />
            </span>
            <h1 className="text-4xl font-black leading-tight sm:text-5xl text-white">التربية الإسلامية</h1>
            <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
              استكشف التاريخ الإسلامي وأحداثه العظيمة عبر العصور
            </p>
          </div>
        </div>
      </section>

      {/* Sections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((section, index) => {
          const Icon = section.icon;
          return (
            <motion.div
              key={section.link}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 * index, duration: 0.45 }}
              onClick={() => navigate(section.link)}
              className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl cursor-pointer"
            >
              {/* Top Image Header */}
              <div className="relative h-56 overflow-hidden">
                <img
                  src={section.image}
                  alt={section.title}
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(135deg, hsl(var(${section.accent}) / 0.55), hsl(var(${section.accentEnd}) / 0.35))`,
                  }}
                />
                <div className="afaq-on-color absolute top-4 right-4 flex items-center gap-2">
                  <div
                    className="grid h-12 w-12 place-items-center rounded-2xl text-white shadow-md backdrop-blur-sm border"
                    style={{ backgroundColor: 'hsl(0 0% 100% / 0.2)', borderColor: 'hsl(0 0% 100% / 0.35)' }}
                  >
                    <Icon className="w-6 h-6" aria-hidden />
                  </div>
                  <Sparkles className="w-5 h-5 text-white/90" aria-hidden />
                </div>
              </div>

              {/* Card Body */}
              <div className="relative flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <h3 className="text-2xl font-black text-card-foreground mb-2">
                    {section.title}
                  </h3>
                  <p className="text-muted-foreground text-base leading-relaxed mb-6">
                    {section.description}
                  </p>
                </div>

                <div>
                  <span className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition-colors group-hover:bg-primary/90">
                    <span>استكشاف</span>
                    {dir === 'rtl' ? (
                      <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                    ) : (
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    )}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </PageShell>
  );
};

export default IslamicEducation;
