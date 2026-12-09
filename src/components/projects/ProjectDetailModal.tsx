import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Clock,
  Users,
  Target,
  BookOpen,
  Star,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  Package,
  Image as ImageIcon,
  ImageOff,
  ListChecks,
  Info,
} from 'lucide-react';
import { PROJECT_DETAILS } from '@/data/projectDetails';

export interface ProjectTeamMember {
  name: string;
  role?: string;
}

export interface ProjectPhaseItem {
  title: string;
  description?: string;
}

export interface ProjectImageItem {
  src: string;
  alt?: string;
  caption?: string;
}

export interface ProjectModalItem {
  id: string;
  title?: string;
  description?: string;
  examples?: string;
  type?: 'school' | 'home';
  idea?: string;
  team?: Array<ProjectTeamMember | string>;
  phases?: Array<ProjectPhaseItem | string>;
  images?: Array<ProjectImageItem | string>;
  extraInfo?: Array<{ label: string; value: string }>;
}

interface ProjectDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectModalItem | null;
}

const normalizeList = (items?: string[]): string[] =>
  Array.isArray(items) ? items.map((s) => (typeof s === 'string' ? s.trim() : '')).filter(Boolean) : [];

const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ isOpen, onClose, project }) => {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  // Reset per-project local UI state whenever the displayed project changes
  useEffect(() => {
    setFailedImages({});
  }, [project?.id]);

  if (!project) return null;

  const projectId = project.id?.trim() || '';
  const knownDetails = projectId ? PROJECT_DETAILS[projectId] : undefined;

  const title = project.title?.trim() || 'تفاصيل المشروع';
  const ideaText =
    project.idea?.trim() ||
    knownDetails?.summary?.trim() ||
    project.description?.trim() ||
    '';

  // Team members (only real provided data — never fabricate names)
  const teamMembers: ProjectTeamMember[] = Array.isArray(project.team)
    ? project.team
        .map((member) =>
          typeof member === 'string'
            ? { name: member.trim() }
            : { name: member?.name?.trim() || '', role: member?.role?.trim() }
        )
        .filter((member) => member.name.length > 0)
    : [];

  // Implementation phases / steps (in order)
  const phases: ProjectPhaseItem[] = Array.isArray(project.phases) && project.phases.length > 0
    ? project.phases
        .map((phase) =>
          typeof phase === 'string'
            ? { title: phase.trim() }
            : { title: phase?.title?.trim() || '', description: phase?.description?.trim() }
        )
        .filter((phase) => phase.title.length > 0)
    : normalizeList(knownDetails?.steps).map((step) => ({ title: step }));

  // Project images (filter out empty URLs and broken images)
  const images: ProjectImageItem[] = Array.isArray(project.images)
    ? project.images
        .map((img) =>
          typeof img === 'string'
            ? { src: img.trim() }
            : { src: img?.src?.trim() || '', alt: img?.alt?.trim(), caption: img?.caption?.trim() }
        )
        .filter((img) => img.src.length > 0)
    : [];

  const visibleImages = images.filter((_, idx) => !failedImages[idx]);

  // Additional structured metadata from PROJECT_DETAILS / project
  const duration = knownDetails?.duration?.trim() || 'غير محدد حالياً';
  const cost = knownDetails?.cost?.trim() || 'غير محدد حالياً';
  const ageGroup =
    knownDetails?.ageGroup?.trim() ||
    (project.type === 'home' ? 'مناسب للعائلة' : 'مناسب لطلبة المدرسة');

  const examplesText = project.examples?.trim() || '';
  const objectives = normalizeList(knownDetails?.objectives);
  const materials = normalizeList(knownDetails?.materials);
  const benefits = normalizeList(knownDetails?.benefits);
  const safety = normalizeList(knownDetails?.safety);
  const variations = normalizeList(knownDetails?.variations);
  const extraInfo = Array.isArray(project.extraInfo)
    ? project.extraInfo.filter((item) => item?.label?.trim() && item?.value?.trim())
    : [];

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] sm:w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-card border-border text-card-foreground rounded-3xl p-5 sm:p-8">
        <DialogHeader className="text-center sm:text-right pb-4 pt-2 pr-8 sm:pr-8 border-b border-border">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <Badge variant="secondary" className="text-xs">
              {project.type === 'home' ? 'مشروع منزلي' : 'مشروع مدرسي'}
            </Badge>
            {!knownDetails && (
              <Badge variant="outline" className="text-xs text-muted-foreground">
                عرض افتراضي
              </Badge>
            )}
          </div>
          <DialogTitle className="text-2xl font-bold text-card-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {ideaText || 'لا تتوفر تفاصيل إضافية لهذا المشروع حالياً.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Sidebar Column: General Info, Team, Benefits */}
          <div className="lg:col-span-1 space-y-4">
            {/* General Project Metadata */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">معلومات المشروع</h4>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">المدة:</span>
                    <span className="font-medium text-card-foreground text-left">{duration}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">التكلفة:</span>
                    <span className="font-medium text-card-foreground text-left">{cost}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">الفئة المناسبة:</span>
                    <span className="font-medium text-card-foreground text-left">{ageGroup}</span>
                  </div>
                  {extraInfo.map((info, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span className="text-muted-foreground">{info.label}:</span>
                      <span className="font-medium text-card-foreground text-left">{info.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Team Section */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">الفريق</h4>
                </div>
                {teamMembers.length > 0 ? (
                  <ul className="space-y-2 text-sm">
                    {teamMembers.map((member, index) => (
                      <li key={index} className="flex items-center justify-between gap-2 rounded-xl bg-background/60 px-3 py-2 border border-border">
                        <span className="font-medium text-card-foreground">{member.name}</span>
                        {member.role && (
                          <Badge variant="outline" className="text-xs font-normal">
                            {member.role}
                          </Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    لم يتم تحديد أسماء أعضاء الفريق لهذا المشروع حالياً.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Benefits */}
            {benefits.length > 0 && (
              <Card className="bg-muted/40 border-border rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold text-card-foreground">الفوائد المتوقعة</h4>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {benefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground leading-relaxed">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Main Column: Idea, Phases, Images, Objectives, Materials, Safety & Variations */}
          <div className="lg:col-span-2 space-y-5">
            {/* Project Idea & Applications */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Info className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">فكرة المشروع</h4>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {ideaText || 'لا تتوفر تفاصيل إضافية لهذا المشروع حالياً.'}
                </p>
                {examplesText && (
                  <div className="pt-2 mt-2 border-t border-border">
                    <span className="text-xs font-semibold text-card-foreground">نماذج وتطبيقات: </span>
                    <span className="text-xs text-muted-foreground leading-relaxed">{examplesText}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Implementation Phases / Steps */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <ListChecks className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">مراحل التنفيذ</h4>
                </div>
                {phases.length > 0 ? (
                  <ol className="space-y-3">
                    {phases.map((phase, index) => (
                      <li key={index} className="flex gap-3 items-start">
                        <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                          {index + 1}
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-card-foreground text-sm font-medium leading-relaxed block">
                            {phase.title}
                          </span>
                          {phase.description && (
                            <p className="text-muted-foreground text-xs leading-relaxed">
                              {phase.description}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    لا تتوفر مراحل تنفيذ مفصلة لهذا المشروع حالياً.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Project Images */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <ImageIcon className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">صور المشروع</h4>
                </div>
                {visibleImages.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {images.map((img, index) => {
                      if (failedImages[index]) return null;
                      return (
                        <figure key={index} className="overflow-hidden rounded-xl border border-border bg-background">
                          <img
                            src={img.src}
                            alt={img.alt || `${title} - صورة ${index + 1}`}
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [index]: true }))
                            }
                            className="w-full h-44 object-cover"
                          />
                          {img.caption && (
                            <figcaption className="px-3 py-2 text-xs text-muted-foreground">
                              {img.caption}
                            </figcaption>
                          )}
                        </figure>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-border bg-background/50 p-4 text-xs text-muted-foreground">
                    <ImageOff className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <span>لا تتوفر صور مرفقة لهذا المشروع حالياً.</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Objectives */}
            {objectives.length > 0 && (
              <Card className="bg-muted/40 border-border rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold text-card-foreground">الأهداف التعليمية</h4>
                  </div>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    {objectives.map((objective, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Star className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground leading-relaxed">{objective}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Materials */}
            {materials.length > 0 && (
              <Card className="bg-muted/40 border-border rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Package className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold text-card-foreground">المواد المطلوبة</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {materials.map((material, index) => (
                      <Badge key={index} variant="secondary" className="justify-start py-1.5 px-3 rounded-xl text-xs font-normal">
                        {material}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Safety & Variations */}
            {(safety.length > 0 || variations.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {safety.length > 0 && (
                  <Card className="bg-muted/40 border-border rounded-2xl">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <AlertTriangle className="w-5 h-5 text-destructive" />
                        <h4 className="font-semibold text-card-foreground">احتياطات الأمان</h4>
                      </div>
                      <ul className="space-y-2 text-sm">
                        {safety.map((item, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {variations.length > 0 && (
                  <Card className="bg-muted/40 border-border rounded-2xl">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Lightbulb className="w-5 h-5 text-primary" />
                        <h4 className="font-semibold text-card-foreground">أفكار إضافية</h4>
                      </div>
                      <ul className="space-y-2 text-sm">
                        {variations.map((variation, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <Lightbulb className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground leading-relaxed">{variation}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="mt-6 pt-4 border-t border-border flex justify-end">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl px-6">
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProjectDetailModal;