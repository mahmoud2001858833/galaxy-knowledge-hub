import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Play, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { UNIT_SUBJECT_LABEL, unitsApi, type UnitsBook, type UnitsResult } from '../api';

/**
 * Admin → «فهرس الوحدات»: reads every ready book's table of contents into curriculum_units (all subjects).
 * «تجربة بلا حفظ» shows what the AI read without writing; «قراءة» replaces the book's extracted units
 * (rows an admin reviewed stay). «قراءة كل الكتب» runs the books that have no units yet, one by one.
 */

const box = 'rounded-3xl border border-border bg-card p-4 shadow-sm';

export const UnitsTab: React.FC = () => {
  const [books, setBooks] = useState<UnitsBook[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [preview, setPreview] = useState<UnitsResult | null>(null);
  const [stop, setStop] = useState(false);
  const stopRef = useRef(false);

  const load = useCallback(() => unitsApi.books().then(setBooks).catch((e) => toast.error((e as Error).message)), []);
  useEffect(() => { void load(); }, [load]);
  const say = (s: string) => setLog((l) => [`${new Date().toLocaleTimeString('ar-JO')} · ${s}`, ...l].slice(0, 120));

  const sorted = useMemo(() => [...(books ?? [])].sort((a, b) =>
    (a.subject ?? '').localeCompare(b.subject ?? '') || (a.grade ?? 0) - (b.grade ?? 0) || (a.semester ?? 0) - (b.semester ?? 0)), [books]);

  const readOne = async (b: UnitsBook) => {
    const r = await unitsApi.extract(b.id);
    say(`${b.title}: ${r.units.length} وحدة، ${r.units.reduce((n, u) => n + u.lessons.length, 0)} درس`);
  };

  const runOne = async (b: UnitsBook) => {
    setBusy(b.id);
    try { await readOne(b); } catch (e) { toast.error((e as Error).message); say(`خطأ في «${b.title}»: ${(e as Error).message}`); }
    finally { setBusy(null); void load(); }
  };

  const runAll = async () => {
    setBusy('all'); setStop(false); stopRef.current = false;
    for (const b of sorted) {
      if (stopRef.current) break;
      if (b.units > 0 || !b.subject) continue;
      try { await readOne(b); } catch (e) { say(`خطأ في «${b.title}»: ${(e as Error).message}`); }
    }
    setBusy(null); void load();
  };

  const dryRun = async (b: UnitsBook) => {
    setBusy(b.id);
    try { setPreview(await unitsApi.extract(b.id, { dryRun: true })); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(null); }
  };

  const pending = sorted.filter((b) => b.units === 0 && b.subject).length;

  return (
    <div className="space-y-4">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <p className="max-w-2xl text-sm text-muted-foreground">
          يقرأ فهرس كل كتاب جاهز (كل المواد) ويحفظ وحداته ودروسه وصفحاتها في فهرس الوحدات الذي تعرضه صفحات المواد.
          «تجربة بلا حفظ» تعرض ما قرأه الذكاء الاصطناعي فقط، للمقارنة مع فهرس الكتاب.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="ml-1 h-4 w-4" />تحديث</Button>
          {busy === 'all'
            ? <Button size="sm" variant="destructive" onClick={() => { stopRef.current = true; setStop(true); }}>إيقاف بعد الكتاب الحالي</Button>
            : <Button size="sm" disabled={!!busy || !pending} onClick={() => void runAll()}><Play className="ml-1 h-4 w-4" />قراءة كل الكتب ({pending})</Button>}
        </div>
      </div>
      {stop && busy === 'all' && <p className="text-xs text-muted-foreground">سيتوقف بعد الكتاب الحالي…</p>}

      <div className="overflow-x-auto rounded-3xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-muted-foreground">
            <tr><th className="p-3 text-right">الكتاب</th><th className="p-3">الصف</th><th className="p-3">المادة</th><th className="p-3">الوحدات</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {!books && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin" /></td></tr>}
            {sorted.map((b) => (
              <tr key={b.id} className="border-t border-border">
                <td className="max-w-xs truncate p-3" title={b.title}>{b.title}</td>
                <td className="p-3 text-center">{b.grade ?? '—'}{b.semester ? ` / ف${b.semester}` : ''}</td>
                <td className="p-3 text-center">{b.subject ? UNIT_SUBJECT_LABEL[b.subject] : <span className="text-destructive">{b.subject_ar ?? 'بلا مادة'}</span>}</td>
                <td className="p-3 text-center">{b.units || '—'}</td>
                <td className="p-3">
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="outline" disabled={!!busy || !b.subject} onClick={() => void dryRun(b)}>تجربة بلا حفظ</Button>
                    <Button size="sm" disabled={!!busy || !b.subject} onClick={() => void runOne(b)}>
                      {busy === b.id ? <Loader2 className="h-4 w-4 animate-spin" /> : b.units ? 'إعادة' : 'قراءة'}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {preview && (
        <div className={box}>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-bold">معاينة بلا حفظ: {preview.book.title} (آخر صفحة {preview.last_page ?? '—'})</h4>
            <Button size="icon" variant="ghost" onClick={() => setPreview(null)} aria-label="إغلاق"><X className="h-4 w-4" /></Button>
          </div>
          {preview.units.length === 0 && <p className="text-sm text-muted-foreground">ما طلع فهرس من الصفحات الأولى.</p>}
          <ol className="space-y-3">
            {preview.units.map((u, i) => (
              <li key={i} className="rounded-2xl border border-border p-3">
                <p className="font-semibold">
                  {u.unit_no != null ? `الوحدة ${u.unit_no}: ` : ''}{u.unit_title}
                  <span className="mr-2 text-xs text-muted-foreground">ص {u.page_start ?? '—'}–{u.page_end ?? '—'}</span>
                </p>
                {u.lessons.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                    {u.lessons.map((l, j) => <li key={j}>{l.no != null ? `${l.no}. ` : '• '}{l.title}{l.page ? ` — ص ${l.page}` : ''}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {log.length > 0 && (
        <div className={box}>
          <h4 className="mb-2 font-bold">السجل</h4>
          <ul className="max-h-64 space-y-1 overflow-y-auto text-xs text-muted-foreground">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      )}
    </div>
  );
};

export default UnitsTab;
