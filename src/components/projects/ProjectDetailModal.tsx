import React from 'react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Clock, 
  DollarSign, 
  Users, 
  Target, 
  BookOpen, 
  Download, 
  Star,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  Package
} from 'lucide-react';
import { PROJECT_DETAILS, genericProjectDetails } from '@/data/projectDetails';

interface ProjectDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: {
    id: string;
    title: string;
    description: string;
    examples: string;
    type: 'school' | 'home';
  };
}

const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ isOpen, onClose, project }) => {
  // كل المشاريع العشرين لها تفاصيل؛ وأي مشروع جديد بلا تفاصيل بيفتح بعرض عام بدل ما الزر ما يعمل شي.
  const details = PROJECT_DETAILS[project.id] ?? genericProjectDetails(project.description, project.examples, project.type);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-card border-border text-card-foreground rounded-3xl p-6 sm:p-8">
        <DialogHeader className="text-center sm:text-right pb-4 border-b border-border">
          <DialogTitle className="text-2xl font-bold text-card-foreground">
            {project.title}
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{details.summary}</p>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Project Info Cards */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">معلومات المشروع</h4>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">المدة:</span>
                    <span className="font-medium text-card-foreground">{details.duration}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">التكلفة:</span>
                    <span className="font-medium text-card-foreground">{details.cost}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">العمر المناسب:</span>
                    <span className="font-medium text-card-foreground">{details.ageGroup}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">الفوائد المتوقعة</h4>
                </div>
                <ul className="space-y-2 text-sm">
                  {details.benefits.map((benefit, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground leading-relaxed">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Objectives */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">الأهداف التعليمية</h4>
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                  {details.objectives.map((objective, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground leading-relaxed">{objective}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Materials */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Package className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">المواد المطلوبة</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {details.materials.map((material, index) => (
                    <Badge key={index} variant="secondary" className="justify-start py-1.5 px-3 rounded-xl text-xs font-normal">
                      {material}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Steps */}
            <Card className="bg-muted/40 border-border rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-5 h-5 text-primary" />
                  <h4 className="font-semibold text-card-foreground">خطوات التنفيذ</h4>
                </div>
                <ol className="space-y-3">
                  {details.steps.map((step, index) => (
                    <li key={index} className="flex gap-3 items-start">
                      <div className="flex-shrink-0 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                        {index + 1}
                      </div>
                      <span className="text-muted-foreground text-sm leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            {/* Safety & Variations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-muted/40 border-border rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-destructive" />
                    <h4 className="font-semibold text-card-foreground">احتياطات الأمان</h4>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {details.safety.map((safety, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground leading-relaxed">{safety}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card className="bg-muted/40 border-border rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold text-card-foreground">أفكار إضافية</h4>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {details.variations.map((variation, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground leading-relaxed">{variation}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProjectDetailModal;