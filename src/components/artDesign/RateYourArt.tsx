import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Upload,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ArtFormattedReply } from './ArtFormattedReply';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

interface VisitReview {
  id: string;
  imageUrl: string;
  aim: string;
  question: string;
  reply: string;
  createdAt: string;
}

const STEPS = [
  { num: 1, label: 'هدفك وسؤالك' },
  { num: 2, label: 'رفع الصورة' },
  { num: 3, label: 'الرأي الآلي' },
] as const;

const RateYourArt: React.FC = () => {
  const [aim, setAim] = useState('');
  const [question, setQuestion] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [activeReview, setActiveReview] = useState<VisitReview | null>(null);
  const [visitHistory, setVisitHistory] = useState<VisitReview[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

  const currentStep = activeReview ? 3 : uploadedImage ? 2 : 1;

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return 'صيغة الملف غير مدعومة. اختر صورة بصيغة PNG أو JPG أو WebP أو GIF.';
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      return `حجم الصورة (${sizeMb} ميغابايت) يتجاوز الحد المسموح به وهو 10 ميغابايت.`;
    }
    return null;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateFile(file);
    if (validationError) {
      setFileError(validationError);
      toast.error(validationError);
      return;
    }

    setFileError(null);
    setEvaluationError(null);
    setIsUploading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        const msg = 'يجب تسجيل الدخول أولا لرفع صورة عملك.';
        setFileError(msg);
        toast.error(msg);
        return;
      }

      const rawExt = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const safeExt = /^[a-z0-9]+$/.test(rawExt) ? rawExt : 'jpg';
      const fileName = `${user.id}-${Date.now()}.${safeExt}`;
      const filePath = `art-rating/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('project-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('project-images').getPublicUrl(filePath);

      setUploadedImage(publicUrl);
      setActiveReview(null);
      toast.success('تم رفع صورة عملك بنجاح.');
    } catch {
      const msg = 'تعذّر رفع الصورة. تحقق من الاتصال بالإنترنت وحاول مرة أخرى.';
      setFileError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const composeDescription = () => {
    const parts: string[] = [];
    if (aim.trim()) parts.push(`هدفي من العمل: ${aim.trim()}`);
    if (question.trim()) parts.push(`سؤالي حول العمل: ${question.trim()}`);
    return parts.join('\n');
  };

  const evaluateArt = async () => {
    if (!uploadedImage) {
      toast.error('ارفع صورة عملك أولا.');
      return;
    }

    setIsEvaluating(true);
    setEvaluationError(null);

    try {
      const description = composeDescription();
      const { data, error } = await supabase.functions.invoke('art-service', {
        body: { action: 'rate-art', imageUrl: uploadedImage, description },
      });

      if (error || !data?.evaluation) {
        let reason = '';
        try {
          const j = await (error as { context?: Response } | null)?.context?.json();
          reason = j?.error ?? '';
        } catch {
          /* ignore */
        }
        throw new Error(reason || data?.error || 'تعذّر الحصول على الرد الآلي حاليا.');
      }

      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const review: VisitReview = {
        id: `review-${Date.now()}`,
        imageUrl: uploadedImage,
        aim: aim.trim(),
        question: question.trim(),
        reply: String(data.evaluation),
        createdAt: timeLabel,
      };

      setActiveReview(review);
      setVisitHistory((prev) => [review, ...prev].slice(0, 6));
      toast.success('وصل الرأي الآلي حول عملك.');
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'فشل الاتصال بخدمة التحليل الآلي. صورتك محفوظة ويمكنك المحاولة مرة أخرى.';
      setEvaluationError(message);
      toast.error('تعذّر تقييم العمل حاليا.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const resetCurrent = () => {
    setUploadedImage(null);
    setAim('');
    setQuestion('');
    setFileError(null);
    setEvaluationError(null);
    setActiveReview(null);
    setConfirmReset(false);
  };

  return (
    <div className="space-y-5" dir="rtl">
      <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg font-black text-foreground sm:text-xl">
              <Star className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>مراجعة عملك الفني خطوة بخطوة</span>
            </CardTitle>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              <span>رأي آلي للتعلّم، وليس درجة رسمية</span>
            </span>
          </div>

          {/* Stepper indicator */}
          <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="خطوات المراجعة">
            {STEPS.map((step) => {
              const done = currentStep > step.num;
              const active = currentStep === step.num;
              return (
                <li
                  key={step.num}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : done
                        ? 'border-success/30 bg-success/10 text-success'
                        : 'border-border bg-background text-muted-foreground'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-black ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : done
                          ? 'bg-success text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                    }`}
                    dir="ltr"
                  >
                    {done ? '✓' : step.num}
                  </span>
                  <span className="truncate">{step.label}</span>
                </li>
              );
            })}
          </ol>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {!activeReview ? (
            <div className="space-y-6">
              {/* Step 1: Aim & single focused question FIRST */}
              <div className="space-y-4 rounded-2xl border border-border bg-secondary/25 p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-primary/30 text-primary">
                    الخطوة 1
                  </Badge>
                  <h3 className="text-sm font-black text-foreground">
                    اكتب هدفك من العمل وسؤالا واحدا تريد الإجابة عنه
                  </h3>
                </div>

                <div className="space-y-2">
                  <label htmlFor="rate-art-aim" className="block text-xs font-bold text-foreground">
                    ما هدفك من هذا العمل؟ (الفكرة أو المهارة التي حاولت تطبيقها)
                  </label>
                  <Textarea
                    id="rate-art-aim"
                    value={aim}
                    onChange={(e) => setAim(e.target.value)}
                    placeholder="مثال: حاولت إبراز عمق الظل على إبريق معدني باستخدام إضاءة جانبية..."
                    rows={3}
                    maxLength={400}
                    className="resize-none rounded-xl bg-background text-sm"
                  />
                  <div className="flex justify-end font-mono text-[11px] text-muted-foreground" dir="ltr">
                    {aim.length} / 400
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="rate-art-question"
                    className="block text-xs font-bold text-foreground"
                  >
                    سؤالك الواحد حول العمل
                  </label>
                  <Input
                    id="rate-art-question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="مثال: هل التباين اللوني كاف لإبراز بؤرة التركيز؟"
                    maxLength={200}
                    className="rounded-xl bg-background text-sm"
                  />
                </div>
              </div>

              {/* Step 2: Upload artwork */}
              <div className="space-y-4 rounded-2xl border border-border bg-secondary/25 p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-primary/30 text-primary">
                    الخطوة 2
                  </Badge>
                  <h3 className="text-sm font-black text-foreground">ارفع صورة واضحة لعملك</h3>
                </div>

                {!uploadedImage ? (
                  <div className="rounded-2xl border-2 border-dashed border-border bg-background/70 p-8 text-center">
                    <Upload
                      className="mx-auto mb-3 h-10 w-10 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-bold text-foreground">
                      اختر صورة عملك الفني أو تصميمك
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      الصيغ المدعومة: PNG، JPG، WebP، GIF — الحد الأقصى للحجم 10 ميغابايت.
                    </p>

                    <input
                      id="art-rate-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                      className="sr-only"
                    />

                    <div className="mt-4">
                      <Button asChild disabled={isUploading} className="rounded-xl">
                        <label htmlFor="art-rate-upload" className="cursor-pointer gap-2">
                          {isUploading ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              <span>جار رفع الصورة...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4" aria-hidden="true" />
                              <span>اختر صورة من جهازك</span>
                            </>
                          )}
                        </label>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-2xl border border-border bg-background p-2">
                      <img
                        src={uploadedImage}
                        alt="صورة عملك الفني المرفوعة"
                        className="mx-auto max-h-[360px] w-full rounded-xl object-contain"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        id="art-rate-replace"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleFileUpload}
                        disabled={isUploading || isEvaluating}
                        className="sr-only"
                      />
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        disabled={isUploading || isEvaluating}
                        className="rounded-xl text-xs"
                      >
                        <label htmlFor="art-rate-replace" className="cursor-pointer">
                          {isUploading ? 'جار الرفع...' : 'تغيير الصورة'}
                        </label>
                      </Button>

                      <Button
                        type="button"
                        onClick={() => void evaluateArt()}
                        disabled={isEvaluating || isUploading}
                        size="lg"
                        className="gap-2 rounded-xl font-bold"
                      >
                        {isEvaluating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>جار إعداد الملاحظات...</span>
                          </>
                        ) : evaluationError ? (
                          <>
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            <span>أعد المحاولة</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            <span>احصل على الرأي الآلي</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {fileError && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 p-3 text-xs font-medium text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{fileError}</span>
                  </div>
                )}

                {evaluationError && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="flex items-start justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 p-3.5 text-xs text-destructive"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{evaluationError}</span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void evaluateArt()}
                      disabled={isEvaluating}
                      className="h-7 shrink-0 rounded-lg border-destructive/40 px-2.5 text-xs text-destructive hover:bg-destructive/10"
                    >
                      إعادة المحاولة
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Step 3: Readable evaluation alongside image, aim, and question */
            <div className="space-y-5" aria-live="polite">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-2xl border border-border bg-muted/30 p-2">
                    <img
                      src={activeReview.imageUrl}
                      alt="عملك الفني قيد المراجعة"
                      className="mx-auto max-h-[340px] w-full rounded-xl object-contain"
                    />
                  </div>

                  {(activeReview.aim || activeReview.question) && (
                    <div className="space-y-3 rounded-2xl border border-border bg-secondary/35 p-4 text-xs">
                      {activeReview.aim && (
                        <div>
                          <span className="block font-black text-foreground">هدفك من العمل</span>
                          <p className="mt-1 leading-relaxed text-muted-foreground">
                            {activeReview.aim}
                          </p>
                        </div>
                      )}
                      {activeReview.question && (
                        <div className={activeReview.aim ? 'border-t border-border/60 pt-2.5' : ''}>
                          <span className="block font-black text-foreground">سؤالك حول العمل</span>
                          <p className="mt-1 leading-relaxed text-muted-foreground">
                            {activeReview.question}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Card className="rounded-2xl border border-primary/25 bg-card shadow-sm">
                  <CardHeader className="border-b border-border/60 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-base font-black text-foreground">
                        <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                        <span>ملاحظات المراجعة الآلية</span>
                      </CardTitle>
                      <span className="font-mono text-xs text-muted-foreground" dir="ltr">
                        {activeReview.createdAt}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="rounded-xl border border-border bg-accent/50 px-3.5 py-2 text-xs font-bold text-accent-foreground">
                      رأي آلي للتعلّم، وليس درجة رسمية في BTEC. استعن به لتطوير عملك ثم ناقشه مع معلمك.
                    </div>

                    <ArtFormattedReply text={activeReview.reply} />
                  </CardContent>
                </Card>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setActiveReview(null);
                    setEvaluationError(null);
                  }}
                  className="gap-1.5 rounded-xl text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تعديل السؤال أو إعادة المراجعة</span>
                </Button>

                {!confirmReset ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setConfirmReset(true)}
                    className="gap-1.5 rounded-xl text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ابدأ من جديد</span>
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3 py-1.5 text-xs">
                    <span className="font-bold text-foreground">تقييم عمل آخر؟</span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={resetCurrent}
                      className="h-7 rounded-lg px-2.5 text-xs"
                    >
                      نعم
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmReset(false)}
                      className="h-7 rounded-lg px-2.5 text-xs"
                    >
                      إلغاء
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visit history: keep last replies for this visit */}
      {visitHistory.length > 0 && (
        <Card className="rounded-3xl border border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-black text-foreground">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>مراجعاتك السابقة في هذه الزيارة ({visitHistory.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visitHistory.map((item) => {
              const selected = activeReview?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setUploadedImage(item.imageUrl);
                    setAim(item.aim);
                    setQuestion(item.question);
                    setActiveReview(item);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border p-2.5 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selected
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-background hover:border-primary/40'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt="معاينة عمل سابق"
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">
                      {item.question || item.aim || 'مراجعة عمل فني'}
                    </p>
                    <span className="mt-1 block font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {item.createdAt}
                    </span>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RateYourArt;
