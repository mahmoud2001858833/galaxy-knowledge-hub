import React, { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Sample } from './sampleFormat';
import { SkeletonPlayer } from './skeleton';
import {
  corpusStats, loadSample, reviewSample, samplesForReview,
  type CorpusStats, type CorpusWord, type SampleRow,
} from './corpusApi';

/** Admin queue: play each pending take and approve or reject it. */
export const ReviewPanel: React.FC<{ words: CorpusWord[] }> = ({ words }) => {
  const [rows, setRows] = useState<SampleRow[]>([]);
  const [stats, setStats] = useState<CorpusStats | null>(null);
  const [current, setCurrent] = useState<SampleRow | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [busy, setBusy] = useState(false);
  const wordAr = (gloss: string) => words.find((w) => w.gloss === gloss)?.word_ar ?? gloss;

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const [list, s] = await Promise.all([samplesForReview('pending'), corpusStats()]);
      setRows(list); setStats(s);
      setCurrent(list[0] ?? null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر التحميل');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    setSample(null);
    if (!current) return;
    let alive = true;
    loadSample(current.storage_path)
      .then((s) => { if (alive) setSample(s); })
      .catch((e) => toast.error(e instanceof Error ? e.message : 'تعذّر تحميل التسجيل'));
    return () => { alive = false; };
  }, [current]);

  const decide = async (status: 'approved' | 'rejected') => {
    if (!current) return;
    setBusy(true);
    try {
      await reviewSample(current.id, status);
      const rest = rows.filter((r) => r.id !== current.id);
      setRows(rest);
      setCurrent(rest[0] ?? null);
      setStats((s) => s && { ...s, pending: s.pending - 1, [status]: s[status] + 1 });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر الحفظ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {stats && ([
          ['مسجِّلون', stats.signers], ['بانتظار المراجعة', stats.pending], ['مقبولة', stats.approved], ['مرفوضة', stats.rejected],
        ] as const).map(([label, n]) => (
          <div key={label} className="rounded-xl border border-border bg-card px-4 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold">{n}</p>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={refresh} disabled={busy}>
          <RefreshCw className={cn('h-4 w-4 ml-1', busy && 'animate-spin')} /> تحديث
        </Button>
      </div>

      {!rows.length && !busy && <p className="text-sm text-muted-foreground">لا توجد تسجيلات بانتظار المراجعة.</p>}

      {current && (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_280px] gap-4">
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-black">{wordAr(current.gloss)}</p>
              <p className="text-xs text-muted-foreground">
                {current.frame_count} إطار · اليد {Math.round(current.hands_ratio * 100)}% ·{' '}
                {new Date(current.created_at).toLocaleString('ar-JO')}
              </p>
            </div>
            {sample ? (
              <SkeletonPlayer frames={sample.frames} timestamps={sample.timestamps} aspect={sample.aspect}
                className="w-full rounded-xl bg-muted" />
            ) : (
              <div className="aspect-video rounded-xl bg-muted flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              اقبل فقط إذا كانت الإشارة صحيحة وكاملة ضمن الثلاث ثوانٍ. الأفضل أن يراجع أصم أو مترجم معتمد.
            </p>
            <div className="flex gap-2">
              <Button onClick={() => decide('approved')} disabled={busy || !sample}><Check className="h-4 w-4 ml-1" /> قبول</Button>
              <Button variant="destructive" onClick={() => decide('rejected')} disabled={busy}><X className="h-4 w-4 ml-1" /> رفض</Button>
            </div>
          </div>
          <ul className="rounded-2xl border border-border bg-card p-2 max-h-[60vh] overflow-y-auto text-sm">
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setCurrent(r)}
                  className={cn('w-full text-right rounded-lg px-3 py-2 hover:bg-accent',
                    r.id === current.id && 'bg-accent font-semibold')}>
                  {wordAr(r.gloss)} <span className="text-xs text-muted-foreground">· {Math.round(r.hands_ratio * 100)}%</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
