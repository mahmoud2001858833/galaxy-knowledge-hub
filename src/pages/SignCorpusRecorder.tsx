import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HandHeart, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';
import { ConsentForm } from '@/features/sign-language/recorder/ConsentForm';
import { Recorder } from '@/features/sign-language/recorder/Recorder';
import { ReviewPanel } from '@/features/sign-language/recorder/ReviewPanel';
import {
  deleteAllMyData, getMySigner, listWords, mySamples, saveSigner,
  type CorpusWord, type SampleRow, type Signer, type SignerInput,
} from '@/features/sign-language/recorder/corpusApi';

const STATUS_AR = { pending: 'بانتظار المراجعة', approved: 'مقبولة', rejected: 'مرفوضة' } as const;

/** /sign-language/record: collect Unified Arabic Sign Language takes (landmarks only) with consent. */
const SignCorpusRecorder: React.FC = () => {
  const { isAdmin } = useIsPlatformAdmin();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [words, setWords] = useState<CorpusWord[]>([]);
  const [signer, setSigner] = useState<Signer | null>(null);
  const [samples, setSamples] = useState<SampleRow[]>([]);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setLoadError(null);
    try {
      const [w, s] = await Promise.all([listWords(), getMySigner()]);
      setWords(w); setSigner(s);
      setSamples(s ? await mySamples() : []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'تعذّر التحميل');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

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

  const submitConsent = async (input: SignerInput) => {
    try {
      setSigner(await saveSigner(input));
      toast.success('تم حفظ موافقتك. شكراً لمشاركتك!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر الحفظ');
    }
  };

  const withdraw = async () => {
    setDeleting(true);
    try {
      const n = await deleteAllMyData();
      setSigner(null); setSamples([]);
      toast.success(`حُذفت كل بياناتك (${n} تسجيل).`);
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

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جارٍ التحميل…</div>
      )}
      {!loading && loadError && (
        <div className="rounded-2xl border border-border bg-card p-6 space-y-3 max-w-xl">
          <p className="text-destructive text-sm">{loadError}</p>
          <Button variant="outline" onClick={load}>إعادة المحاولة</Button>
        </div>
      )}

      {!loading && !loadError && !signer && <ConsentForm onSubmit={submitConsent} />}

      {!loading && !loadError && signer && (
        <Tabs defaultValue="record" dir="rtl">
          <TabsList className="mb-6">
            <TabsTrigger value="record">التسجيل</TabsTrigger>
            <TabsTrigger value="mine">بياناتي ({samples.length})</TabsTrigger>
            {isAdmin && <TabsTrigger value="review">المراجعة</TabsTrigger>}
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
            <ConsentForm initial={signer} onSubmit={submitConsent} />
            <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-3">
              <h2 className="font-bold">سحب الموافقة</h2>
              <p className="text-sm text-muted-foreground">يحذف كل تسجيلاتك ومعلوماتك نهائياً، ولا يمكن التراجع.</p>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={deleting}>
                    {deleting ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Trash2 className="h-4 w-4 ml-1" />}
                    احذف كل بياناتي
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent dir="rtl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف كل بياناتك؟</AlertDialogTitle>
                    <AlertDialogDescription>
                      سيُحذف {samples.length} تسجيل ومعلومات ملفك نهائياً. لا يمكن استرجاعها.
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

          {isAdmin && (
            <TabsContent value="review"><ReviewPanel words={words} /></TabsContent>
          )}
        </Tabs>
      )}
    </PageShell>
  );
};

export default SignCorpusRecorder;
