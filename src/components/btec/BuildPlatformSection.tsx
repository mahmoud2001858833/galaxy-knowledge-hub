import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, Rocket, Plus, Eye, MessageCircle } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { SEO } from '@/components/SEO';

interface CustomPlatform {
  id: string;
  name: string;
  description: string;
  language: string;
  custom_code: string;
  user_id: string;
  created_at: string;
}

const BuildPlatformSection = () => {
  const { toast } = useToast();
  const [platforms, setPlatforms] = useState<CustomPlatform[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState<CustomPlatform | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    language: '',
    custom_code: ''
  });

  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchPlatforms();
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const fetchPlatforms = async () => {
    try {
      const { data, error } = await supabase
        .from('btec_custom_platforms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPlatforms(data || []);
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      toast({ title: "خطأ", description: "يجب تسجيل الدخول أولاً", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from('btec_custom_platforms')
        .insert({
          ...formData,
          user_id: currentUser.id
        });

      if (error) throw error;

      toast({ title: "حُفظت", description: "أُضيفت منصتك إلى القائمة" });
      setIsDialogOpen(false);
      setFormData({ name: '', description: '', language: '', custom_code: '' });
      fetchPlatforms();
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    }
  };

  const handleAIAssistant = async () => {
    if (!aiPrompt.trim()) {
      toast({ title: "خطأ", description: "الرجاء إدخال سؤالك", variant: "destructive" });
      return;
    }

    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('dev-assistant-service', {
        body: { action: 'programming-assistant', prompt: `في سياق بناء منصة مخصصة: ${aiPrompt}` }
      });

      if (error) throw error;
      setAiResponse(data.response);
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <PageShell>
      <SEO
        title="طوّر المنصة بنفسك | آفاق العلم"
        description="اعرض فكرتك وشيفرتك في صفحة خاصة داخل المنصة، واسأل المساعد حين تتوقف."
        keywords="بناء منصة, تطوير, برمجة, AI assistant, مشاريع"
        canonicalUrl="/btec/it/build-platform"
      />

      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Rocket aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec" className="hover:text-white">BTEC</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec/information-technology" className="hover:text-white">تكنولوجيا المعلومات</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">طوّر المنصة بنفسك</span>
          </nav>
          <span
            className="mb-4 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
            style={{ backgroundColor: 'rgb(255 255 255 / 0.2)' }}
          >
            <Rocket className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">طوّر المنصة بنفسك</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            اعرض فكرتك وشيفرتك في صفحة خاصة داخل المنصة، واسأل المساعد حين تتوقف.
          </p>
        </div>
      </section>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-wrap justify-end items-center mb-6 gap-2">
          <Button
            onClick={() => setAiAssistantOpen(true)}
            variant="outline"
            className="rounded-2xl gap-2 border-border text-foreground hover:bg-secondary"
          >
            <MessageCircle className="w-4 h-4 text-primary" />
            مساعد AI
          </Button>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-2xl gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm">
                <Plus className="w-4 h-4" />
                إنشاء منصة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl rounded-3xl bg-card text-card-foreground border border-border max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-foreground">منصة جديدة</DialogTitle>
                <DialogDescription className="text-muted-foreground">اكتب اسم فكرتك ووصفها، ثم أضف شيفرتها.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="text-foreground">اسم المنصة</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">الوصف</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">لغة البرمجة</Label>
                  <Input
                    value={formData.language}
                    onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                    placeholder="مثال: HTML, CSS, JavaScript"
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">الكود المخصص</Label>
                  <Textarea
                    value={formData.custom_code}
                    onChange={(e) => setFormData({ ...formData, custom_code: e.target.value })}
                    required
                    className="bg-background border-border text-foreground font-mono min-h-[300px]"
                    dir="ltr"
                  />
                </div>
                <Button type="submit" className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90">
                  إنشاء المنصة
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* AI Assistant Dialog */}
        <Dialog open={aiAssistantOpen} onOpenChange={setAiAssistantOpen}>
          <DialogContent className="max-w-2xl rounded-3xl bg-card text-card-foreground border border-border">
            <DialogHeader>
              <DialogTitle className="text-foreground">المساعد البرمجي</DialogTitle>
              <DialogDescription className="text-muted-foreground">اسأل أي سؤال عن بناء منصتك</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Textarea
                placeholder="كيف يمكنني إضافة نظام تسجيل دخول؟"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="bg-background border-border text-foreground"
              />
              <Button
                onClick={handleAIAssistant}
                disabled={aiLoading}
                className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {aiLoading ? 'جارٍ المعالجة...' : 'اسأل المساعد'}
              </Button>
              {aiResponse && (
                <div className="bg-secondary/60 border border-border p-4 rounded-2xl max-h-[300px] overflow-y-auto">
                  <pre className="text-foreground whitespace-pre-wrap text-right font-sans text-sm leading-relaxed">{aiResponse}</pre>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {loading ? (
          <p className="text-center text-muted-foreground py-12">جارٍ التحميل...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {platforms.map((platform) => (
              <motion.div
                key={platform.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="rounded-3xl border border-border bg-card shadow-sm hover:border-primary/40 hover:shadow-md transition-all h-full flex flex-col justify-between">
                  <CardHeader>
                    <CardTitle className="text-card-foreground flex items-center gap-2">
                      <Rocket className="w-5 h-5 text-primary" />
                      {platform.name}
                    </CardTitle>
                    <CardDescription className="text-muted-foreground">
                      {platform.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Badge variant="secondary" className="bg-secondary text-secondary-foreground">{platform.language}</Badge>
                    <Button
                      variant="outline"
                      className="w-full rounded-2xl gap-2 border-border text-foreground hover:bg-secondary"
                      onClick={() => setSelectedPlatform(platform)}
                    >
                      <Eye className="w-4 h-4" />
                      عرض الكود
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* View Code Dialog */}
        <Dialog open={!!selectedPlatform} onOpenChange={() => setSelectedPlatform(null)}>
          <DialogContent className="max-w-4xl rounded-3xl bg-card text-card-foreground border border-border max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-foreground">{selectedPlatform?.name}</DialogTitle>
              <DialogDescription className="text-muted-foreground">{selectedPlatform?.description}</DialogDescription>
            </DialogHeader>
            <div className="bg-foreground text-background p-4 rounded-2xl overflow-x-auto">
              <pre className="text-sm font-mono" dir="ltr">{selectedPlatform?.custom_code}</pre>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    </PageShell>
  );
};

export default BuildPlatformSection;
