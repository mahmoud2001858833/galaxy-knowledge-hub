import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, Lightbulb, Upload } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { SEO } from '@/components/SEO';

const DevelopmentTipsSection = () => {
  const { toast } = useToast();
  const [projectDescription, setProjectDescription] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [tips, setTips] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGetTips = async () => {
    if (!projectDescription.trim()) {
      toast({ title: "خطأ", description: "الرجاء إدخال وصف المشروع", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const fullDescription = projectUrl
        ? `${projectDescription}\n\nرابط المشروع: ${projectUrl}`
        : projectDescription;

      const { data, error } = await supabase.functions.invoke('dev-assistant-service', {
        body: { action: 'dev-tips', project_description: fullDescription }
      });

      if (error) throw error;
      setTips(data.tips);
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      <SEO
        title="نصائح التطوير | آفاق العلم"
        description="احصل على تقييم خبير ونصائح تفصيلية لتطوير مشروعك البرمجي"
        keywords="تطوير, نصائح برمجة, تقييم مشاريع, AI tips"
        canonicalUrl="/btec/it/dev-tips"
      />

      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Lightbulb aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec" className="hover:text-white">BTEC</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec/information-technology" className="hover:text-white">تكنولوجيا المعلومات</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">نصائح التطوير</span>
          </nav>
          <span
            className="mb-4 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
            style={{ backgroundColor: 'rgb(255 255 255 / 0.2)' }}
          >
            <Lightbulb className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">نصائح التطوير</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            احصل على تقييم خبير ونصائح تفصيلية لتطوير مشروعك البرمجي
          </p>
        </div>
      </section>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl text-card-foreground flex items-center gap-2">
                <Upload className="w-5 h-5 text-primary" />
                معلومات المشروع
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                أدخل وصف مشروعك أو رابطه للحصول على نصائح خبيرة
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-foreground">وصف المشروع</Label>
                <Textarea
                  placeholder="مثال: مشروع لإنشاء موقع لبيع المنتجات باستخدام React و Node.js. المشروع يحتوي على صفحة المنتجات، سلة التسوق، ونظام الدفع."
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  className="min-h-[200px] rounded-2xl bg-background border-border text-foreground"
                />
              </div>
              <div>
                <Label className="text-foreground">رابط المشروع (اختياري)</Label>
                <Input
                  placeholder="مثال: https://github.com/username/project"
                  value={projectUrl}
                  onChange={(e) => setProjectUrl(e.target.value)}
                  className="rounded-2xl bg-background border-border text-foreground"
                />
              </div>
              <Button
                onClick={handleGetTips}
                disabled={loading}
                className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {loading ? 'جاري التحليل...' : 'احصل على النصائح'}
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl text-card-foreground flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-primary" />
                التقييم والنصائح
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                نصائح مفصلة من خبراء التطوير
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tips ? (
                <div className="bg-secondary/60 border border-border p-4 rounded-2xl max-h-[500px] overflow-y-auto">
                  <div className="text-foreground whitespace-pre-wrap leading-relaxed">
                    {tips}
                  </div>
                </div>
              ) : (
                <div className="text-muted-foreground text-center py-20">
                  أدخل معلومات مشروعك للحصول على التقييم والنصائح
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </PageShell>
  );
};

export default DevelopmentTipsSection;
