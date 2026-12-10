import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, Code2, Heart, Upload, Search } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { SEO } from '@/components/SEO';

interface Project {
  id: string;
  student_name: string;
  project_name: string;
  project_idea: string;
  programming_languages: string[];
  project_description: string;
  likes_count: number;
  created_at: string;
  user_id: string;
}

const BTECStudentProjects = () => {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [formData, setFormData] = useState({
    student_name: '',
    project_name: '',
    project_idea: '',
    programming_languages: '',
    project_description: ''
  });

  useEffect(() => {
    fetchProjects();
    checkUser();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = projects.filter(p =>
        p.project_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.programming_languages.some(lang => lang.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredProjects(filtered);
    } else {
      setFilteredProjects(projects);
    }
  }, [searchQuery, projects]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('btec_student_projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProjects(data || []);
      setFilteredProjects(data || []);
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
        .from('btec_student_projects')
        .insert({
          ...formData,
          programming_languages: formData.programming_languages.split(',').map(l => l.trim()),
          user_id: currentUser.id
        });

      if (error) throw error;

      toast({ title: "نجح!", description: "تم رفع المشروع بنجاح" });
      setIsDialogOpen(false);
      setFormData({
        student_name: '',
        project_name: '',
        project_idea: '',
        programming_languages: '',
        project_description: ''
      });
      fetchProjects();
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    }
  };

  const handleLike = async (projectId: string) => {
    if (!currentUser) {
      toast({ title: "خطأ", description: "يجب تسجيل الدخول للإعجاب", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from('btec_project_likes')
        .insert({ project_id: projectId, user_id: currentUser.id });

      if (error) {
        if (error.code === '23505') {
          toast({ title: "تنبيه", description: "لقد أعجبت بهذا المشروع من قبل" });
        } else throw error;
      } else {
        await supabase
          .from('btec_student_projects')
          .update({ likes_count: projects.find(p => p.id === projectId)!.likes_count + 1 })
          .eq('id', projectId);

        fetchProjects();
        toast({ title: "رائع!", description: "تم الإعجاب بالمشروع" });
      }
    } catch (error: unknown) {
      toast({ title: "خطأ", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
    }
  };

  return (
    <PageShell>
      <SEO
        title="مشاريع الطلبة | آفاق العلم"
        description="عرض مشاريع طلبة بتك البرمجية مع إمكانية رفع مشروعك والإعجاب بمشاريع الآخرين"
        keywords="مشاريع طلبة, برمجة, BTEC, مشاريع برمجية, تطوير"
        canonicalUrl="/btec/it/student-projects"
      />

      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Code2 aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec" className="hover:text-white">BTEC</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec/information-technology" className="hover:text-white">تكنولوجيا المعلومات</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">مشاريع الطلبة</span>
          </nav>
          <span
            className="mb-4 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
            style={{ backgroundColor: 'rgb(255 255 255 / 0.2)' }}
          >
            <Code2 className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">مشاريع الطلبة</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            عرض مشاريع طلبة بتك البرمجية مع إمكانية رفع مشروعك والإعجاب بمشاريع الآخرين
          </p>
        </div>
      </section>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن مشروع..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 rounded-2xl pr-10 bg-card text-foreground border-border shadow-sm"
            />
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="h-11 rounded-2xl gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm">
                <Upload className="w-4 h-4" />
                رفع مشروع
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl rounded-3xl bg-card text-card-foreground border border-border shadow-xl">
              <DialogHeader>
                <DialogTitle className="text-foreground text-xl font-bold">رفع مشروع جديد</DialogTitle>
                <DialogDescription className="text-muted-foreground">املأ المعلومات التالية لرفع مشروعك</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="text-foreground">اسم الطالب</Label>
                  <Input
                    value={formData.student_name}
                    onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">اسم المشروع</Label>
                  <Input
                    value={formData.project_name}
                    onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">فكرة المشروع</Label>
                  <Input
                    value={formData.project_idea}
                    onChange={(e) => setFormData({ ...formData, project_idea: e.target.value })}
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">لغات البرمجة المستخدمة (مفصولة بفواصل)</Label>
                  <Input
                    value={formData.programming_languages}
                    onChange={(e) => setFormData({ ...formData, programming_languages: e.target.value })}
                    placeholder="مثال: Python, JavaScript, HTML"
                    required
                    className="bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label className="text-foreground">وصف المشروع</Label>
                  <Textarea
                    value={formData.project_description}
                    onChange={(e) => setFormData({ ...formData, project_description: e.target.value })}
                    required
                    className="bg-background border-border text-foreground min-h-[120px]"
                  />
                </div>
                <Button type="submit" className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium">
                  رفع المشروع
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-12">جاري التحميل...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="rounded-3xl border border-border bg-card shadow-sm hover:border-primary/40 hover:shadow-md transition-all h-full flex flex-col justify-between">
                  <CardHeader>
                    <CardTitle className="text-card-foreground font-bold">{project.project_name}</CardTitle>
                    <CardDescription className="text-muted-foreground">
                      بواسطة: {project.student_name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-primary font-semibold">
                      <strong>الفكرة:</strong> {project.project_idea}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {project.project_description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {project.programming_languages.map((lang, i) => (
                        <Badge key={i} variant="secondary" className="bg-secondary text-secondary-foreground">{lang}</Badge>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      className="w-full rounded-2xl gap-2 border-border text-foreground hover:text-destructive hover:border-destructive/40"
                      onClick={() => handleLike(project.id)}
                    >
                      <Heart className="w-4 h-4 text-destructive" />
                      إعجاب ({project.likes_count})
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </PageShell>
  );
};

export default BTECStudentProjects;
