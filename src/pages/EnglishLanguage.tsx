
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { PageShell } from '@/components/layout/PageShell';
import EnhancedEnglishAIAssistant from '@/components/english/EnhancedEnglishAIAssistant';
import SmartTranslator from '@/components/english/SmartTranslator';
import EnhancedSpeechAssistant from '@/components/english/EnhancedSpeechAssistant';
import EnglishScholarsEncyclopedia from '@/components/english/EnglishScholarsEncyclopedia';
import EnglishEssayWriter from '@/components/english/EnglishEssayWriter';
import EnglishQuestionBank from '@/components/english/EnglishQuestionBank';
import { ArrowLeft, ArrowRight, Bot, ChevronLeft, Languages, Globe, Headphones, GraduationCap, FileText, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SEO } from '@/components/SEO';
import { LabToolCard } from '@/features/science-lab/LabToolCard';
import { LITERARY_SUBJECTS, literaryToolsFor } from '@/features/literary-lab/registry';

const EnglishLanguage = () => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState<'ar' | 'en'>('en');
  const [activeComponent, setActiveComponent] = useState<string | null>(null);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'ar' ? 'en' : 'ar');
  };

  const t = {
    ar: {
      title: "منصة اللغة الإنجليزية المتطورة",
      subtitle: "تعلم وأتقن اللغة الإنجليزية مع أدواتنا الذكية والتفاعلية المطورة",
      backToLiterary: "العودة للمنصات الأدبية",
      backToMain: "العودة للقائمة الرئيسية",
      switchToEnglish: "English",
      switchToArabic: "العربية",
      aiAssistant: "المساعد الذكي الإنجليزي",
      aiAssistantDescription: "مساعد ذكي متخصص في تعلم اللغة الإنجليزية وقواعدها مع إجابات صوتية",
      smartTranslator: "المترجم الذكي المتطور",
      smartTranslatorDescription: "ترجمة ذكية للنصوص والصور مع مولد النصوص الإنجليزية المحترف",
      speechAssistant: "المساعد الذكي للنطق والتحدث",
      speechAssistantDescription: "طور مهاراتك في النطق والتحدث باللغة الإنجليزية مع تدريبات تفاعلية متقدمة",
      scholarsEncyclopedia: "موسوعة علماء اللغة الإنجليزية",
      scholarsEncyclopediaDescription: "اكتشف عمالقة اللغة الإنجليزية الذين شكلوا تطورها عبر التاريخ",
      essayWriter: "كتابة وتصحيح التعبير",
      essayWriterDescription: "تدرب على كتابة التعابير مع تصحيح ذكي أو أنشئ تعابير تلقائياً",
      questionBank: "بنك الأسئلة الذكي",
      questionBankDescription: "أنشئ أسئلة متنوعة ومخصصة للغة الإنجليزية باستخدام الذكاء الاصطناعي"
    },
    en: {
      title: "Advanced English Language Platform",
      subtitle: "Learn and master English with our enhanced intelligent and interactive tools",
      backToLiterary: "Back to Literary Platforms",
      backToMain: "Back to Main Menu",
      switchToEnglish: "English",
      switchToArabic: "العربية",
      aiAssistant: "Enhanced English AI Assistant",
      aiAssistantDescription: "An intelligent assistant specialized in English language learning with voice responses",
      smartTranslator: "Advanced Smart Translator",
      smartTranslatorDescription: "Smart translation for texts and images with professional English text generator",
      speechAssistant: "Enhanced Speech & Pronunciation Coach",
      speechAssistantDescription: "Master English pronunciation and speaking skills with advanced interactive training",
      scholarsEncyclopedia: "English Language Scholars Encyclopedia",
      scholarsEncyclopediaDescription: "Discover the giants of English language who shaped its evolution throughout history",
      essayWriter: "Essay Writing & Correction",
      essayWriterDescription: "Practice writing essays with smart correction or auto-generate essays",
      questionBank: "Smart Question Bank",
      questionBankDescription: "Create diverse and customized English language questions using AI"
    }
  };

  const currentLang = t[language];
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const textAlign = language === 'ar' ? 'text-right' : 'text-left';

  const features = [
    {
      title: currentLang.aiAssistant,
      icon: Bot,
      description: currentLang.aiAssistantDescription,
      accent: '--chart-1',
      component: "ai-assistant"
    },
    {
      title: currentLang.smartTranslator,
      icon: Languages,
      description: currentLang.smartTranslatorDescription,
      accent: '--chart-4',
      component: "translator"
    },
    {
      title: currentLang.speechAssistant,
      icon: Headphones,
      description: currentLang.speechAssistantDescription,
      accent: '--brand-from',
      component: "speech"
    },
    {
      title: currentLang.scholarsEncyclopedia,
      icon: GraduationCap,
      description: currentLang.scholarsEncyclopediaDescription,
      accent: '--gold',
      component: "scholars"
    },
    {
      title: currentLang.essayWriter,
      icon: FileText,
      description: currentLang.essayWriterDescription,
      accent: '--chart-5',
      component: "essay-writer"
    },
    {
      title: currentLang.questionBank,
      icon: FileQuestion,
      description: currentLang.questionBankDescription,
      accent: '--brand-to',
      component: "question-bank"
    }
  ];

  const renderActiveComponent = () => {
    switch (activeComponent) {
      case 'ai-assistant':
        return <EnhancedEnglishAIAssistant language={language} />;
      case 'translator':
        return <SmartTranslator language={language} />;
      case 'speech':
        return <EnhancedSpeechAssistant language={language} />;
      case 'scholars':
        return <EnglishScholarsEncyclopedia language={language} />;
      case 'essay-writer':
        return <EnglishEssayWriter language={language} />;
      case 'question-bank':
        return <EnglishQuestionBank language={language} />;
      default:
        return null;
    }
  };

  return (
    <PageShell>
      <SEO
        title="منصة اللغة الإنجليزية - Learn English"
        description="تعلم الإنجليزية مع منصة آفاق العلم - مساعد ذكي، مترجم ذكي، تدريب النطق، وموسوعة علماء اللغة الإنجليزية"
        keywords="تعلم الإنجليزية, اللغة الإنجليزية, قواعد الإنجليزية, مترجم عربي انجليزي, تحسين النطق, محادثة إنجليزية, English learning, grammar, translation, speaking"
      />

      {/* Hero Gradient Band */}
      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--chart-4)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Globe aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="مسار الصفحة" className="flex flex-wrap items-center gap-1.5 text-xs text-white/80">
              <Link to="/" className="hover:text-white">الرئيسية</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <Link to="/literary-platforms" className="hover:text-white">المنصات الأدبية</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <span className="text-white">اللغة الإنجليزية</span>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => navigate('/literary-platforms')}
                variant="ghost"
                size="sm"
                className="text-white hover:text-white gap-1.5 rounded-xl border"
                style={{ backgroundColor: 'hsl(0 0% 100% / 0.14)', borderColor: 'hsl(0 0% 100% / 0.25)' }}
              >
                {dir === 'rtl' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                <span>{currentLang.backToLiterary}</span>
              </Button>
              <Button
                onClick={toggleLanguage}
                variant="ghost"
                size="sm"
                className="text-white hover:text-white gap-1.5 rounded-xl border"
                style={{ backgroundColor: 'hsl(0 0% 100% / 0.18)', borderColor: 'hsl(0 0% 100% / 0.3)' }}
              >
                <Globe className="w-4 h-4" />
                <span>{language === 'ar' ? currentLang.switchToEnglish : currentLang.switchToArabic}</span>
              </Button>
            </div>
          </div>

          <div className={`max-w-2xl ${textAlign}`} dir={dir}>
            <span
              className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border backdrop-blur-sm"
              style={{ backgroundColor: 'hsl(0 0% 100% / 0.18)', borderColor: 'hsl(0 0% 100% / 0.3)' }}
            >
              <Languages className="h-7 w-7 text-white" aria-hidden />
            </span>
            <h1 className="text-3xl font-black leading-tight sm:text-5xl text-white">{currentLang.title}</h1>
            <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">{currentLang.subtitle}</p>
          </div>
        </div>
      </section>

      {!activeComponent && (
        <section aria-labelledby="english-tools" className="mb-10">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 id="english-tools" className="flex items-center gap-3 text-xl font-black text-foreground"><span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />الأدوات التفاعلية</h2>
            <span aria-hidden className="h-px flex-1 bg-border" />
            <Link to="/english-tools" className="text-xs font-bold text-primary hover:underline">صفحة الأدوات</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {literaryToolsFor('english').map((t) => <LabToolCard key={t.id} tool={t} accent={LITERARY_SUBJECTS.english.accent} to={`/english-tools/${t.id}`} />)}
          </div>
        </section>
      )}

      <div className={textAlign} dir={dir}>
        {!activeComponent ? (
          /* Features Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.component}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 * index, duration: 0.4 }}
                  onClick={() => setActiveComponent(feature.component)}
                  className="group relative flex flex-col gap-5 overflow-hidden rounded-[2rem] border border-border bg-card p-6 sm:p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl cursor-pointer"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
                    style={{ background: `linear-gradient(to left, hsl(var(${feature.accent})), hsl(var(--brand-to)))` }}
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-0 transition-all duration-500 group-hover:h-full"
                    style={{ background: `linear-gradient(to top, hsl(var(${feature.accent}) / 0.08), transparent)` }}
                  />

                  <span
                    className="afaq-on-color relative grid h-14 w-14 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
                    style={{ background: `linear-gradient(135deg, hsl(var(${feature.accent})), hsl(var(--brand-to)))` }}
                  >
                    <Icon className="h-7 w-7" aria-hidden />
                  </span>

                  <div className="relative flex-1">
                    <h3 className="text-xl font-black text-card-foreground mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {feature.description}
                    </p>
                  </div>

                  <div className="relative">
                    <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-bold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <span>{language === 'ar' ? 'استكشف' : 'Explore'}</span>
                      {dir === 'rtl' ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          /* Active Component */
          <div className="min-h-[600px]">
            <Button
              onClick={() => setActiveComponent(null)}
              variant="outline"
              className="mb-6 rounded-xl border-border text-primary hover:bg-secondary gap-2"
            >
              {dir === 'rtl' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              <span>{currentLang.backToMain}</span>
            </Button>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {renderActiveComponent()}
            </motion.div>
          </div>
        )}
      </div>
    </PageShell>
  );
};

export default EnglishLanguage;
