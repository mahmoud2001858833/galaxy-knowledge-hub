import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CloudUpload,
  Heart,
  ImageOff,
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { LabChoice } from '@/features/science-lab/LabKit';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import UploadArtProjectForm from './UploadArtProjectForm';
import ArtProjectComments from './ArtProjectComments';
import { formatCompactCount } from './ArtTextFormat';

type ProjectSort = 'newest' | 'most-liked';

interface ArtProject {
  id: string;
  artist_name: string;
  project_title: string;
  description: string;
  image_url: string;
  likes_count: number;
  created_at: string;
  user_id: string;
}

const SORT_OPTIONS: readonly { id: ProjectSort; label: string }[] = [
  { id: 'newest', label: 'الأحدث' },
  { id: 'most-liked', label: 'الأكثر إعجابا' },
];

const ProjectCardSkeleton: React.FC = () => (
  <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
    <Skeleton className="aspect-square w-full rounded-none" />
    <CardHeader className="space-y-2 pb-2">
      <Skeleton className="h-5 w-3/4 rounded-lg" />
      <Skeleton className="h-3.5 w-1/2 rounded-lg" />
    </CardHeader>
    <CardContent className="space-y-3">
      <Skeleton className="h-3.5 w-full rounded-lg" />
      <Skeleton className="h-3.5 w-5/6 rounded-lg" />
      <div className="flex items-center gap-3 pt-2">
        <Skeleton className="h-8 w-16 rounded-xl" />
        <Skeleton className="h-8 w-20 rounded-xl" />
      </div>
    </CardContent>
  </Card>
);

const StudentArtProjects: React.FC = () => {
  const [projects, setProjects] = useState<ArtProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ProjectSort>('newest');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ArtProject | null>(null);
  const [userLikes, setUserLikes] = useState<Set<string>>(() => new Set());
  const [pendingLikes, setPendingLikes] = useState<Set<string>>(() => new Set());
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set());

  const fetchProjects = useCallback(async (order: ProjectSort) => {
    setLoading(true);
    setLoadError(null);
    try {
      const orderColumn = order === 'most-liked' ? 'likes_count' : 'created_at';
      const { data, error } = await supabase
        .from('art_projects')
        .select('*')
        .order(orderColumn, { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch {
      const message = 'تعذّر تحميل مشاريع الطلبة حاليا. تحقق من الاتصال وأعد المحاولة.';
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUserLikes = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('art_project_likes')
        .select('project_id')
        .eq('user_id', user.id);

      if (data) {
        setUserLikes(new Set(data.map((like) => like.project_id)));
      }
    } catch {
      // Non-blocking: gallery remains usable without user likes
    }
  }, []);

  useEffect(() => {
    void fetchProjects(sortBy);
  }, [fetchProjects, sortBy]);

  useEffect(() => {
    void fetchUserLikes();
  }, [fetchUserLikes]);

  const markImageBroken = (projectId: string) => {
    setBrokenImages((prev) => {
      if (prev.has(projectId)) return prev;
      const next = new Set(prev);
      next.add(projectId);
      return next;
    });
  };

  /** Optimistic like toggle with full rollback if either DB call fails. */
  const handleLike = async (projectId: string) => {
    if (pendingLikes.has(projectId)) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error('يجب تسجيل الدخول أولا لتسجيل الإعجاب.');
      return;
    }

    const wasLiked = userLikes.has(projectId);
    const delta = wasLiked ? -1 : 1;

    // Optimistic update
    setPendingLikes((prev) => new Set(prev).add(projectId));
    setUserLikes((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, likes_count: Math.max(0, p.likes_count + delta) } : p,
      ),
    );
    setSelectedProject((prev) =>
      prev && prev.id === projectId
        ? { ...prev, likes_count: Math.max(0, prev.likes_count + delta) }
        : prev,
    );

    try {
      if (wasLiked) {
        const { error: deleteErr } = await supabase
          .from('art_project_likes')
          .delete()
          .eq('project_id', projectId)
          .eq('user_id', user.id);
        if (deleteErr) throw deleteErr;

        const { error: rpcErr } = await supabase.rpc('adjust_art_project_likes', {
          project_id: projectId,
          increment: -1,
        });
        if (rpcErr) throw rpcErr;
      } else {
        const { error: insertErr } = await supabase.from('art_project_likes').insert({
          project_id: projectId,
          user_id: user.id,
        });
        if (insertErr) throw insertErr;

        const { error: rpcErr } = await supabase.rpc('adjust_art_project_likes', {
          project_id: projectId,
          increment: 1,
        });
        if (rpcErr) throw rpcErr;
      }
    } catch {
      // Roll back optimistic state on failure
      setUserLikes((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(projectId);
        else next.delete(projectId);
        return next;
      });
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, likes_count: Math.max(0, p.likes_count - delta) } : p,
        ),
      );
      setSelectedProject((prev) =>
        prev && prev.id === projectId
          ? { ...prev, likes_count: Math.max(0, prev.likes_count - delta) }
          : prev,
      );
      toast.error('تعذّر تحديث الإعجاب. أعد المحاولة بعد قليل.');
    } finally {
      setPendingLikes((prev) => {
        const next = new Set(prev);
        next.delete(projectId);
        return next;
      });
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (project) =>
        project.project_title.toLowerCase().includes(q) ||
        project.artist_name.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q),
    );
  }, [projects, searchQuery]);

  return (
    <div className="space-y-5" dir="rtl">
      {/* Controls bar: search, sort, upload */}
      <Card className="rounded-3xl border border-border bg-card shadow-sm">
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <label htmlFor="student-projects-search" className="sr-only">
                ابحث في مشاريع الطلبة
              </label>
              <Search
                className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="student-projects-search"
                type="search"
                placeholder="ابحث بعنوان المشروع أو اسم الطالب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 rounded-xl bg-background pr-10 text-sm"
              />
            </div>

            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button className="h-11 gap-2 rounded-xl px-5 font-bold">
                  <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  <span>رفع مشروع جديد</span>
                </Button>
              </DialogTrigger>
              <DialogContent
                className="max-h-[88vh] max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card text-foreground"
                dir="rtl"
              >
                <DialogHeader className="text-right">
                  <DialogTitle className="flex items-center gap-2 text-lg font-black">
                    <CloudUpload className="h-5 w-5 text-primary" aria-hidden="true" />
                    <span>رفع مشروع فني جديد</span>
                  </DialogTitle>
                </DialogHeader>
                <UploadArtProjectForm
                  onSuccess={() => {
                    setUploadDialogOpen(false);
                    void fetchProjects(sortBy);
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground">ترتيب حسب:</span>
              <LabChoice
                label="ترتيب مشاريع الطلبة"
                value={sortBy}
                options={SORT_OPTIONS}
                onChange={(v) => setSortBy(v as ProjectSort)}
              />
            </div>
            {!loading && (
              <span className="text-xs font-bold text-muted-foreground" aria-live="polite">
                {formatCompactCount(
                  filteredProjects.length,
                  'مشروع',
                  'مشروعان',
                  'مشاريع',
                  'مشروعا',
                )}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Loading skeleton */}
      {loading ? (
        <div
          aria-label="جار تحميل مشاريع الطلبة"
          aria-busy="true"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <ProjectCardSkeleton key={idx} />
          ))}
        </div>
      ) : loadError ? (
        <Card className="rounded-3xl border border-destructive/30 bg-card p-8 text-center">
          <p className="text-sm font-bold text-destructive">{loadError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchProjects(sortBy)}
            className="mt-4 gap-1.5 rounded-xl"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </Button>
        </Card>
      ) : filteredProjects.length === 0 ? (
        <Card className="rounded-3xl border border-border bg-card p-10 text-center">
          <Sparkles className="mx-auto mb-3 h-10 w-10 text-muted-foreground/45" aria-hidden="true" />
          {projects.length === 0 ? (
            <>
              <h3 className="text-base font-black text-foreground">
                لا توجد مشاريع منشورة بعد
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                كن أول من يشارك عملا فنيا أو تصميما في معرض الطلبة ليتبادل الزملاء الآراء والملاحظات البناءة.
              </p>
              <Button
                type="button"
                onClick={() => setUploadDialogOpen(true)}
                className="mt-4 gap-2 rounded-xl font-bold"
              >
                <CloudUpload className="h-4 w-4" aria-hidden="true" />
                <span>ارفع أول مشروع</span>
              </Button>
            </>
          ) : (
            <>
              <h3 className="text-base font-black text-foreground">
                لا توجد نتائج مطابقة لبحثك
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                جرّب كلمة بحث أخرى أو اعرض جميع المشاريع المنشورة.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchQuery('')}
                className="mt-4 rounded-xl"
              >
                مسح البحث
              </Button>
            </>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const liked = userLikes.has(project.id);
            const broken = brokenImages.has(project.id);
            const liking = pendingLikes.has(project.id);

            return (
              <Card
                key={project.id}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:border-primary/50 hover:shadow-md"
              >
                {/* Keyboard-usable card surface to open full view & comments */}
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  aria-label={`عرض تفاصيل مشروع ${project.project_title} للطالب ${project.artist_name}`}
                  className="block w-full text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-muted">
                    {broken || !project.image_url ? (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-muted-foreground">
                        <ImageOff className="h-8 w-8 opacity-60" aria-hidden="true" />
                        <span className="text-xs font-medium">تعذّر عرض الصورة</span>
                      </div>
                    ) : (
                      <img
                        src={project.image_url}
                        alt={project.project_title}
                        loading="lazy"
                        onError={() => markImageBroken(project.id)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>

                  <CardHeader className="pb-2">
                    <CardTitle className="line-clamp-1 text-base font-black text-foreground group-hover:text-primary">
                      {project.project_title}
                    </CardTitle>
                    <p className="text-xs font-medium text-muted-foreground">
                      {project.artist_name}
                    </p>
                  </CardHeader>
                </button>

                <CardContent className="flex flex-1 flex-col justify-between pt-1">
                  <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>

                  <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={liking}
                      aria-pressed={liked}
                      aria-label={
                        liked
                          ? `إزالة الإعجاب من ${project.project_title}`
                          : `الإعجاب بمشروع ${project.project_title}`
                      }
                      onClick={() => void handleLike(project.id)}
                      className={`h-8 gap-1.5 rounded-xl px-2.5 text-xs font-bold ${
                        liked ? 'text-destructive' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${liked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono" dir="ltr">
                        {project.likes_count}
                      </span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedProject(project)}
                      className="h-8 gap-1.5 rounded-xl px-2.5 text-xs font-bold text-muted-foreground hover:text-foreground"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>التفاصيل والتعليقات</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Project detail + comments dialog */}
      <Dialog
        open={selectedProject !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedProject(null);
        }}
      >
        <DialogContent
          className="max-h-[88vh] max-w-3xl overflow-y-auto rounded-3xl border border-border bg-card text-foreground"
          dir="rtl"
        >
          {selectedProject && (
            <>
              <DialogHeader className="text-right">
                <DialogTitle className="text-xl font-black text-foreground">
                  {selectedProject.project_title}
                </DialogTitle>
                <p className="text-xs font-medium text-muted-foreground">
                  بإبداع: {selectedProject.artist_name}
                </p>
              </DialogHeader>

              <div className="space-y-5 pt-2">
                <div className="overflow-hidden rounded-2xl border border-border bg-muted/40">
                  {brokenImages.has(selectedProject.id) || !selectedProject.image_url ? (
                    <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                      <ImageOff className="h-9 w-9 opacity-60" aria-hidden="true" />
                      <span className="text-xs">تعذّر عرض الصورة</span>
                    </div>
                  ) : (
                    <img
                      src={selectedProject.image_url}
                      alt={selectedProject.project_title}
                      onError={() => markImageBroken(selectedProject.id)}
                      className="mx-auto max-h-[400px] w-full object-contain"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-secondary/25 p-4">
                  <p className="flex-1 text-sm leading-relaxed text-foreground/90">
                    {selectedProject.description}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pendingLikes.has(selectedProject.id)}
                    aria-pressed={userLikes.has(selectedProject.id)}
                    onClick={() => void handleLike(selectedProject.id)}
                    className={`gap-1.5 rounded-xl text-xs font-bold ${
                      userLikes.has(selectedProject.id) ? 'border-destructive/40 text-destructive' : ''
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${userLikes.has(selectedProject.id) ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="font-mono" dir="ltr">
                      {selectedProject.likes_count}
                    </span>
                  </Button>
                </div>

                <ArtProjectComments projectId={selectedProject.id} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentArtProjects;
