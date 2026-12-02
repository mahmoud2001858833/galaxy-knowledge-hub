import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HandHeart, Loader2, Lock, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';
import { Recorder } from '@/features/sign-language/recorder/Recorder';
import { ReviewPanel } from '@/features/sign-language/recorder/ReviewPanel';
import {
  deleteAllMyData, ensureSigner, listWords, mySamples,
  type CorpusWord, type SampleRow, type Signer,
} from '@/features/sign-language/recorder/corpusApi';

const STATUS_AR = { pending: 'بانتظار المراجعة', approved: 'مقبولة', rejected: 'مرفوضة' } as const;

/** /sign-language/record: the platform team records Unified Arabic Sign Language takes (landmarks only). Admin-only. */
const SignCorpusRecorder: React.FC = () => {
  const { isAdmin, loading: adminLoading } = useIsPlatformAdmin();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [words, setWords] = useState<CorpusWord[]>([]);
  const [signer, setSigner] = useState<Signer | null>(null);
  const [samples, setSamples] = useState<SampleRow[]>([]);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setLoadError(null);
    try {
      const [w, s, mine] = await Promise.all([listWords(), ensureSigner(), mySamples()]);
      setWords(w); setSigner(s); setSamples(mine);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'تعذّر التحميل');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    samples.forEach((s) => { if (s.status !== 'rejected') c[s.word_id] = (c[s.word_id] ?? 0) + 1; });
    return c;
  }, [samples]);
  const byStatus = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0 };
    samples.forEach((s) => { c[s.status]++; });
    return c;
  }, [samples]);

  const withdraw = async () => {
    setDeleting(true);
    try {
      const n = await deleteAllMyData();
      setSamples([]);
      setSigner(await ensureSigner());
      toast.success(`حُذفت كل تسجيلاتك (${n} تسجيل).`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر الحذف');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        icon={HandHeart}
        title="تسجيل لغة الإشارة العربية الموحّدة"
        description="علّم مترجم المنصة لغة الإشارة العربية الموحّدة: اعمل إشارة كل كلمة من القاموس أمام الكاميرا، والذكاء الاصطناعي يلتقطها وينتقل للكلمة التالية وحده. نحفظ نقاط حركة اليدين والجسم فقط، بدون فيديو."
        crumbs={[{ label: 'لغة الإشارة', to: '/sign-language' }, { label: 'التسجيل' }]}
      />

      {!adminLoading && !isAdmin && (
        <div className="rounded-2xl border border-border bg-card p-6 max-w-xl flex items-start gap-3">
          <Lock className="h-6 w-6 text-muted-foreground shrink-0" aria-hidden />
          <p className="text-sm text-muted-foreground">تسجيل الإشارات متاح لفريق المنصة فقط.</p>
        </div>
      )}
      {(adminLoading || (isAdmin && loading)) && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      )}
      {isAdmin && !loading && loadError && (
        <div className="rounded-2xl border border-border bg-card p-6 space-y-3 max-w-xl">
          <p className="text-destructive text-sm">{loadError}</p>
          <Button variant="outline" onClick={load}>إعادة المحاولة</Button>
        </div>
      )}

      {isAdmin && !loading && !loadError && signer && (
        <Tabs defaultValue="record" dir="rtl">
          <TabsList className="mb-6">
            <TabsTrigger value="record">التسجيل</TabsTrigger>
            <TabsTrigger value="mine">تسجيلاتي ({samples.length})</TabsTrigger>
            <TabsTrigger value="review">المراجعة</TabsTrigger>
          </TabsList>

          <TabsContent value="record">
            {words.length ? (
              <Recorder signer={signer} words={words} counts={counts}
                onSaved={(row) => setSamples((s) => [row, ...s])}
                onDeleted={(id) => setSamples((s) => s.filter((x) => x.id !== id))} />
            ) : (
              <p className="text-sm text-muted-foreground">لا توجد كلمات للتسجيل حالياً.</p>
            )}
          </TabsContent>

          <TabsContent value="mine" className="space-y-6">
            <div className="flex flex-wrap gap-3">
              {(Object.keys(STATUS_AR) as (keyof typeof STATUS_AR)[]).map((k) => (
                <div key={k} className="rounded-xl border border-border bg-card px-4 py-2">
                  <p className="text-xs text-muted-foreground">{STATUS_AR[k]}</p>
                  <p className="text-xl font-bold">{byStatus[k]}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-3">
              <h2 className="font-bold">حذف تسجيلاتي</h2>
              <p className="text-sm text-muted-foreground">يحذف كل تسجيلاتك نهائياً، ولا يمكن التراجع.</p>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={deleting}>
                    {deleting ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Trash2 className="h-4 w-4 ml-1" />}
                    احذف كل تسجيلاتي
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent dir="rtl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف كل تسجيلاتك؟</AlertDialogTitle>
                    <AlertDialogDescription>
                      سيُحذف {samples.length} تسجيل نهائياً. لا يمكن استرجاعها.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction onClick={withdraw}>نعم، احذف</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </TabsContent>

          <TabsContent value="review"><ReviewPanel words={words} /></TabsContent>
        </Tabs>
      )}
    </PageShell>
  );
};

export default SignCorpusRecorder;
