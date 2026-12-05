import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import ContactForm from '@/components/contact/ContactForm';
import { 
  Mail, Phone, MapPin, Sparkles, MessageSquare, ShieldCheck, 
  HelpCircle, ChevronDown, ChevronUp, Atom, HeartHandshake, School, 
  ExternalLink, Clock, CheckCircle2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

export const Contact: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    document.title = 'تواصل معنا - منصة ذروة العلم';
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user?.email?.toLowerCase() === 'jowmahmoud6@gmail.com') {
        setIsSuperAdmin(true);
      }
    });
  }, []);

  const faqs = [
    {
      q: 'هل استخدام منصة ذروة العلم والمختبرات الافتراضية مجاني لطلبة المدارس؟',
      a: 'نعم، المنظومة متاحة لكافة طلبة ومعلمي المملكة للاستخدام الأكاديمي، بما يشمل كافة المختبرات ثلاثية الأبعاد (49 مختبراً)، دوري الألغاز، والمرشد الذكي.'
    },
    {
      q: 'كيف يمكن لمدارس المملكة اعتماد المنظومة في مختبراتها المدرسية؟',
      a: 'يمكن لإدارات المدارس التواصل مباشرة عبر نموذج التواصل باختيار تصنيف (تسجيل واعتماد مدرسة جديدة) للحصول على رمز التفعيل المؤسسي وربط الكوادر التعليمية.'
    },
    {
      q: 'كيف تعمل تقنية مترجم لغة الإشارة في مشروع دامج؟ وهل تسجل الكاميرا أي فيديو؟',
      a: 'تعمل خوارزميات الذكاء الاصطناعي لمترجم لغة الإشارة بالكامل على جهاز المستخدم (On-Device Edge Computing)، ولا يتم تسجيل، أو رفع، أو حفظ أي بث فيديو للطلبة إطلاقاً احتراماً للخصوصية الصارمة.'
    },
    {
      q: 'هل تعمل المختبرات ثلاثية الأبعاد على الهواتف والأجهزة اللوحية البسيطة؟',
      a: 'نعم، تم تحسين محركات WebGL و Canvas لتعمل بكفاءة وسلاسة على كافة الهواتف الذكية والأجهزة اللوحية دون الحاجة لتنزيل تطبيقات ثقيلة أو مواصفات خاصة.'
    }
  ];

  return (
    <PageShell>
      <PageHeader
        title="تواصل مع فريق ذروة العلم"
        description="نسعد بتلقي استفسارات الطلبة، والكوادر التعليمية، ومسؤولي المدارس والجامعات. تواصل معنا عبر القنوات المعتمدة وسنكون سعداء بخدمتك."
        icon={MessageSquare}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'تواصل معنا' },
        ]}
        actions={
          isSuperAdmin ? (
            <Link to="/super-admin-control-hub?tab=support">
              <Button className="h-10 px-5 rounded-2xl bg-gradient-to-l from-brand-from to-brand-to hover:opacity-90 text-white font-bold text-xs gap-2 shadow-sm">
                <ShieldCheck className="w-4 h-4" />
                <span>دخول صندوق استفسارات ورسائل المستخدمين (لوحة الأدمن)</span>
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="space-y-8">
        {/* 4 Direct Channel Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-3xl bg-card border border-border shadow-sm flex flex-col justify-between space-y-3 hover:border-primary/40 transition-all">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-foreground">المشرف العام والدعم الأكاديمي</h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                للأسئلة المتعلقة بالمناهج العلمية، وتجارب المحاكاة 3D، ومقترحات البحث.
              </p>
            </div>
            <a 
              href="mailto:jowmahmoud6@gmail.com" 
              className="text-xs font-mono font-bold text-primary hover:underline block pt-2 border-t border-border"
              dir="ltr"
            >
              jowmahmoud6@gmail.com
            </a>
          </div>

          <div className="p-5 rounded-3xl bg-card border border-border shadow-sm flex flex-col justify-between space-y-3 hover:border-primary/40 transition-all">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                <Atom className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-foreground">الدعم التقني والمنصات</h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                للمشاكل الفنية، الحسابات المسجلة، واستعادة كلمات المرور وتحديث البيانات.
              </p>
            </div>
            <a 
              href="mailto:support@zarwat-alelm.edu.jo" 
              className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300 hover:underline block pt-2 border-t border-border"
              dir="ltr"
            >
              support@zarwat-alelm.edu.jo
            </a>
          </div>

          <div className="p-5 rounded-3xl bg-card border border-border shadow-sm flex flex-col justify-between space-y-3 hover:border-primary/40 transition-all">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-foreground">مشروع دامج والمدارس</h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                لاعتماد المدارس الأردنية وتفعيل مسارات التربية الخاصة ولغة الإشارة وبرايل.
              </p>
            </div>
            <a 
              href="mailto:partners@zarwat-alelm.edu.jo" 
              className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 hover:underline block pt-2 border-t border-border"
              dir="ltr"
            >
              partners@zarwat-alelm.edu.jo
            </a>
          </div>

          <div className="p-5 rounded-3xl bg-card border border-border shadow-sm flex flex-col justify-between space-y-3 hover:border-primary/40 transition-all">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-foreground">الاتصال والواتساب المباشر</h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                الخط الساخن لخدمة الطلبة وأولياء الأمور طوال أيام الأسبوع (8 ص - 6 م).
              </p>
            </div>
            <a 
              href="tel:0796830150" 
              className="text-xs font-mono font-bold text-amber-700 dark:text-amber-300 hover:underline block pt-2 border-t border-border"
              dir="ltr"
            >
              0796830150
            </a>
          </div>
        </div>

        {/* Main Content Grid: Form on the Right, Live FAQ & Details on the Left */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Form Card */}
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-sm space-y-4">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-black text-foreground">
                إرسال استفسار أو تذكرة رسمية
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                يرجى تزويدنا بالتفاصيل المطلوبة وسيصلك الرد الرسمي مباشرة
              </p>
            </div>

            <ContactForm />
          </div>

          {/* Quick FAQ & Platform Details */}
          <div className="lg:col-span-5 space-y-6">
            {/* Headquarters Card */}
            <div className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-3">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-destructive" />
                <span>المقر الرئيسي والإدارة الأكاديمية</span>
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                المملكة الأردنية الهاشمية — العاصمة عمان. مجمع الابتكار التعليمي والتطوير التكنولوجي، لخدمة كافة مديريات التربية والتعليم في المحافظات الاثنتي عشرة.
              </p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span>ساعات العمل الرسمية: الأحد - الخميس (08:00 ص - 04:00 م)</span>
              </div>
            </div>

            {/* Instant FAQ Accordion */}
            <div className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-primary" />
                  <span>الأسئلة الأكثر شيوعاً فورياً</span>
                </h3>
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">إجابات فورية</Badge>
              </div>

              <div className="space-y-2.5">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;

                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-border overflow-hidden transition-colors"
                    >
                      <button
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full p-3.5 text-right font-bold text-xs text-foreground flex items-center justify-between gap-2 hover:bg-muted"
                      >
                        <span>{faq.q}</span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-primary shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="p-3.5 pt-2 text-[11px] text-muted-foreground leading-relaxed border-t border-border bg-muted/50">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Privacy Link Teaser */}
            <div className="p-5 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-foreground">السياسات والمعايير القانونية</h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  اطلع على وثيقة الخصوصية وشروط الاستخدام الأكاديمي
                </p>
              </div>
              <Link to="/privacy">
                <Button size="sm" variant="outline" className="h-8 px-3 rounded-xl border-primary/30 text-primary hover:bg-primary/10 text-xs font-bold gap-1 shrink-0">
                  <span>الخصوصية والشروط</span>
                  <ExternalLink className="w-3 h-3" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
};

export default Contact;
