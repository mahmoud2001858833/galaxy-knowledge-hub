import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, Wrench } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { SEO } from '@/components/SEO';

const CodeFixerSection = () => {
  const { toast } = useToast();
  const [code, setCode] = useState('');
  const [fixedCode, setFixedCode] = useState('');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFixCode = async () => {
    if (!code.trim()) {
      toast({ title: "خطأ", description: "الرجاء إدخال الكود", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('dev-assistant-service', {
        body: { action: 'code-fixer', code }
      });

      if (error) throw error;
      setFixedCode(data.fixed_code);
      setExplanation(data.explanation);
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      <SEO
        title="مصلّح الكود | آفاق العلم"
        description="اكتشف وصحح أخطاء الكود بمساعدة الذكاء الاصطناعي مع شرح تفصيلي للأخطاء"
        keywords="تصليح كود, أخطاء برمجية, debugging, AI code fix"
        canonicalUrl="/btec/it/code-fixer"
      />

      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Wrench aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec" className="hover:text-white">BTEC</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec/information-technology" className="hover:text-white">تكنولوجيا المعلومات</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">مصلّح الكود</span>
          </nav>
          <span
            className="mb-4 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
            style={{ backgroundColor: 'rgb(255 255 255 / 0.2)' }}
          >
            <Wrench className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">مصلّح الكود</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            اكتشف وصحح أخطاء الكود بمساعدة الذكاء الاصطناعي مع شرح تفصيلي للأخطاء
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
                <Wrench className="w-5 h-5 text-primary" />
                الكود الأصلي
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                الصق الكود الذي تريد تصليحه هنا
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="مثال:&#10;def add(a, b)&#10;  return a + b&#10;print(add(5, '3'))"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="min-h-[400px] rounded-2xl bg-background text-foreground border-border font-mono text-sm"
                dir="ltr"
              />
              <Button
                onClick={handleFixCode}
                disabled={loading}
                className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {loading ? 'جاري التصليح...' : 'صلح الكود'}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-6">
            {fixedCode && (
              <Card className="rounded-3xl border border-success/30 bg-card shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xl text-success">الكود المصلح</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-foreground text-background p-4 rounded-2xl overflow-x-auto">
                    <pre className="text-sm font-mono" dir="ltr">{fixedCode}</pre>
                  </div>
                </CardContent>
              </Card>
            )}

            {explanation && (
              <Card className="rounded-3xl border border-primary/30 bg-card shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xl text-card-foreground">شرح الأخطاء والتصليحات</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-foreground leading-relaxed whitespace-pre-wrap">{explanation}</div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </motion.div>
    </PageShell>
  );
};

export default CodeFixerSection;
