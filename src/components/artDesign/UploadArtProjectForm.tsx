import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AlertCircle, CloudUpload, Loader2, ShieldAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const TITLE_MIN = 3;
const TITLE_MAX = 80;
const DESC_MIN = 10;
const DESC_MAX = 600;

const formSchema = z.object({
  artistName: z
    .string()
    .trim()
    .min(2, 'يجب أن يكون الاسم حرفين على الأقل.')
    .max(60, 'الحد الأقصى للاسم هو 60 حرفا.'),
  projectTitle: z
    .string()
    .trim()
    .min(TITLE_MIN, `يجب أن يكون عنوان المشروع ${TITLE_MIN} أحرف على الأقل.`)
    .max(TITLE_MAX, `الحد الأقصى لعنوان المشروع هو ${TITLE_MAX} حرفا.`),
  description: z
    .string()
    .trim()
    .min(DESC_MIN, `يجب أن يكون الوصف ${DESC_MIN} أحرف على الأقل.`)
    .max(DESC_MAX, `الحد الأقصى للوصف هو ${DESC_MAX} حرفا.`),
  consentConfirmed: z
    .boolean()
    .refine((v) => v === true, 'يرجى تأكيد التزامك بخصوصية الأشخاص وموثوقية العمل قبل الرفع.'),
  image: z
    .custom<FileList | undefined>()
    .refine((files) => Boolean(files && files.length > 0), 'اختر صورة لمشروعك الفني.')
    .refine(
      (files) => Boolean(files && files[0] && ALLOWED_IMAGE_TYPES.has(files[0].type)),
      'صيغة الملف غير مدعومة. اختر صورة بصيغة PNG أو JPG أو WebP أو GIF.',
    )
    .refine(
      (files) => Boolean(files && files[0] && files[0].size <= MAX_FILE_SIZE_BYTES),
      'حجم الصورة يتجاوز الحد الأقصى المسموح به وهو 5 ميغابايت.',
    ),
});

type UploadFormValues = z.infer<typeof formSchema>;

interface UploadArtProjectFormProps {
  onSuccess: () => void;
}

const UploadArtProjectForm: React.FC<UploadArtProjectFormProps> = ({ onSuccess }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [selectedFileMeta, setSelectedFileMeta] = useState<string>('');

  const form = useForm<UploadFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      artistName: '',
      projectTitle: '',
      description: '',
      consentConfirmed: false,
    },
  });

  const titleValue = form.watch('projectTitle') || '';
  const descValue = form.watch('description') || '';

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const clearPreview = () => {
    if (imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview('');
    setSelectedFileMeta('');
    form.setValue('image', undefined, { shouldValidate: true });
  };

  const handleImageChange = (files: FileList | null) => {
    setSubmitError(null);
    if (imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }

    const file = files?.[0];
    if (!file) {
      setImagePreview('');
      setSelectedFileMeta('');
      return;
    }

    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    setSelectedFileMeta(`${file.name} (${sizeMb} MB)`);

    if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_FILE_SIZE_BYTES) {
      setImagePreview('');
      return;
    }

    setImagePreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values: UploadFormValues) => {
    setSubmitError(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      const msg = 'يجب تسجيل الدخول أولا لرفع مشروعك إلى المعرض.';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

    const file = values.image?.[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress(15);
    setUploadStatus('جار التحقق من الصورة وتجهيزها...');

    try {
      const rawExt = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const safeExt = /^[a-z0-9]+$/.test(rawExt) ? rawExt : 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
      const filePath = `${user.id}/${fileName}`;

      setUploadProgress(45);
      setUploadStatus('جار رفع الصورة إلى المعرض...');

      const { error: uploadError } = await supabase.storage
        .from('project-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      setUploadProgress(75);
      setUploadStatus('جار حفظ بيانات المشروع...');

      const {
        data: { publicUrl },
      } = supabase.storage.from('project-images').getPublicUrl(filePath);

      const { error: insertError } = await supabase.from('art_projects').insert({
        artist_name: values.artistName.trim(),
        project_title: values.projectTitle.trim(),
        description: values.description.trim(),
        image_url: publicUrl,
        user_id: user.id,
      });

      if (insertError) throw insertError;

      setUploadProgress(100);
      setUploadStatus('تم رفع المشروع بنجاح.');
      toast.success('تم نشر مشروعك الفني في المعرض بنجاح.');
      form.reset();
      clearPreview();
      onSuccess();
    } catch {
      const msg = 'تعذّر رفع المشروع حاليا. تحقق من الاتصال وأعد المحاولة.';
      setSubmitError(msg);
      setUploadProgress(0);
      setUploadStatus('');
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" dir="rtl">
        {/* Privacy & consent reminder */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-warning/35 bg-warning/10 p-3.5 text-xs leading-relaxed text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <span className="font-black text-foreground">تنبيه مهم حول الخصوصية: </span>
            <span>
              لا ترفع صورا شخصية لأشخاص أو زملاء دون موافقتهم الصريحة، واحرص على أن يكون العمل الفني من إنجازك.
            </span>
          </div>
        </div>

        <FormField
          control={form.control}
          name="artistName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>اسم الطالب أو الفنان</FormLabel>
              <FormControl>
                <Input
                  placeholder="أدخل اسمك كما تود ظهوره أسفل العمل"
                  maxLength={60}
                  disabled={uploading}
                  className="rounded-xl bg-background"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="projectTitle"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between gap-2">
                <FormLabel>عنوان المشروع</FormLabel>
                <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                  {titleValue.length} / {TITLE_MAX}
                </span>
              </div>
              <FormControl>
                <Input
                  placeholder="مثال: دراسة للضوء والظل على إبريق نحاسي"
                  maxLength={TITLE_MAX}
                  disabled={uploading}
                  className="rounded-xl bg-background"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between gap-2">
                <FormLabel>وصف المشروع والفكرة</FormLabel>
                <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                  {descValue.length} / {DESC_MAX}
                </span>
              </div>
              <FormControl>
                <Textarea
                  placeholder="اشرح فكرة العمل والخامات أو الأدوات التي استخدمتها..."
                  maxLength={DESC_MAX}
                  disabled={uploading}
                  className="min-h-[100px] resize-none rounded-xl bg-background"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="image"
          render={({ field: { onChange, name, ref, onBlur } }) => (
            <FormItem>
              <FormLabel>صورة المشروع (PNG أو JPG أو WebP أو GIF — حتى 5 ميغابايت)</FormLabel>
              <FormControl>
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  name={name}
                  ref={ref}
                  onBlur={onBlur}
                  disabled={uploading}
                  onChange={(e) => {
                    onChange(e.target.files);
                    handleImageChange(e.target.files);
                  }}
                  className="rounded-xl bg-background"
                />
              </FormControl>
              {selectedFileMeta && (
                <p className="text-[11px] text-muted-foreground" dir="ltr">
                  {selectedFileMeta}
                </p>
              )}
              {imagePreview && (
                <div className="relative mt-3 overflow-hidden rounded-2xl border border-border bg-muted/40 p-2">
                  <img
                    src={imagePreview}
                    alt="معاينة صورة المشروع قبل الرفع"
                    className="mx-auto max-h-60 w-full rounded-xl object-contain"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploading}
                    onClick={clearPreview}
                    aria-label="إزالة الصورة المختارة"
                    className="absolute left-3 top-3 h-7 w-7 rounded-full p-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="consentConfirmed"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-secondary/30 p-3">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    disabled={uploading}
                    className="mt-0.5"
                  />
                </FormControl>
                <FormLabel className="cursor-pointer text-xs font-medium leading-relaxed text-foreground">
                  أؤكد أن هذا العمل من إنجازي ولا يتضمن صورا لأشخاص دون موافقتهم.
                </FormLabel>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {uploading && (
          <div className="space-y-2 rounded-2xl border border-border bg-secondary/30 p-3.5" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
                <span>{uploadStatus}</span>
              </span>
              <span className="font-mono text-primary" dir="ltr">
                {uploadProgress}%
              </span>
            </div>
            <Progress value={uploadProgress} aria-label="تقدم رفع المشروع" className="h-2" />
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 p-3 text-xs font-medium text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <Button type="submit" disabled={uploading} className="h-11 w-full gap-2 rounded-xl font-bold">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>جار رفع المشروع...</span>
            </>
          ) : (
            <>
              <CloudUpload className="h-4 w-4" aria-hidden="true" />
              <span>نشر المشروع في المعرض</span>
            </>
          )}
        </Button>
      </form>
    </Form>
  );
};

export default UploadArtProjectForm;
