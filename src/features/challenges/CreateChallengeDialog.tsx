import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Swords } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { listMyBanks, loadBank, type BankRow } from '@/lib/examCreator/history';
import type { ClassRef } from '@/components/bridge/model';
import { bankToChallenge, createClassChallenge, type NewChallenge } from './api';

/** Teacher: a section duel from one of their question banks. Pick a bank, press create — the rest is prefilled. */
export function CreateChallengeDialog({ open, onOpenChange, classes, subject, onCreated }: {
  open: boolean; onOpenChange: (v: boolean) => void; classes: ClassRef[]; subject: string; onCreated: (id: string) => void;
}) {
  const [banks, setBanks] = useState<BankRow[] | null>(null);
  const [bankId, setBankId] = useState('');
  const [qs, setQs] = useState<NewChallenge['questions'] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [title, setTitle] = useState('');
  const grades = useMemo(() => [...new Set(classes.map((c) => c.grade))], [classes]);
  const [grade, setGrade] = useState('');
  const [sections, setSections] = useState<string[]>([]);
  const [minutes, setMinutes] = useState(10);
  const [days, setDays] = useState(3);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBanks(null);
    listMyBanks().then(setBanks).catch(() => setBanks([]));
    if (!grade && grades[0]) setGrade(grades[0]);
  }, [open, grades, grade]);

  const gradeSections = useMemo(() => classes.filter((c) => c.grade === grade).map((c) => c.section), [classes, grade]);
  useEffect(() => { setSections(gradeSections); }, [gradeSections]);

  async function chooseBank(id: string) {
    setBankId(id); setQs(null);
    try {
      const b = await loadBank(id);
      const picked = bankToChallenge(b.questions);
      setQs(picked);
      setSkipped(b.questions.length - picked.length);
      setTitle((t) => t || `مبارزة: ${b.title}`.slice(0, 120));
      setMinutes(Math.min(60, Math.max(2, Math.ceil(picked.length * 0.75))));
    } catch (e) { toast.error((e as Error).message); setBankId(''); }
  }

  async function create() {
    if (!qs || qs.length < 3) return;
    setBusy(true);
    try {
      const id = await createClassChallenge({ title: title.trim() || 'مبارزة الشعب', subject, grade, sections, minutes, days, questions: qs });
      toast.success('أُنشئ التحدي ووصل إشعار لطلاب الشعب');
      onOpenChange(false);
      onCreated(id);
    } catch (e) {
      const m = (e as Error).message;
      toast.error(/no school/.test(m) ? 'اختر مدرستك أولاً من ملفك في جسر التواصل' : /10 challenges/.test(m) ? 'الحد 10 تحديات في اليوم' : m);
    } finally { setBusy(false); }
  }

  const ready = !!qs && qs.length >= 3 && !!grade && !busy;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Swords className="h-5 w-5 text-primary" />مبارزة بين الشعب من بنك أسئلتك</DialogTitle>
          <DialogDescription>تُؤخذ أسئلة الاختيار من متعدد والصح والخطأ، ويصحّحها الخادم. الشعب تُرتَّب بمتوسط أفضل خمسة طلاب في كل شعبة.</DialogDescription>
        </DialogHeader>

        {!classes.length ? (
          <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">أضف صفوفك وشعبك في ملفك على جسر التواصل أولاً.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>بنك الأسئلة</Label>
              {banks === null ? <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin" /> جارٍ التحميل…</p>
                : banks.length === 0 ? <p className="text-sm text-muted-foreground">لا بنوك محفوظة بعد. أنشئ بنكاً من منشئ الامتحانات واحفظه.</p>
                : (
                  <Select value={bankId} onValueChange={chooseBank}>
                    <SelectTrigger><SelectValue placeholder="اختر بنكاً" /></SelectTrigger>
                    <SelectContent>{banks.map((b) => <SelectItem key={b.id} value={b.id}>{b.title} ({b.question_count})</SelectItem>)}</SelectContent>
                  </Select>
                )}
              {bankId && !qs && <p className="text-xs text-muted-foreground"><Loader2 className="inline h-3 w-3 animate-spin" /> قراءة الأسئلة…</p>}
              {qs && (
                <p className={cn('text-xs', qs.length < 3 ? 'text-destructive' : 'text-muted-foreground')}>
                  {qs.length < 3 ? 'يحتاج التحدي 3 أسئلة اختيار من متعدد أو صح وخطأ على الأقل.' : `${qs.length} سؤالاً جاهزاً`}
                  {skipped > 0 ? ` · تُركت ${skipped} (مقالية أو قصيرة أو بشكل)` : ''}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ch-title">العنوان</Label>
              <Input id="ch-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="مبارزة الوحدة الأولى" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>الصف</Label>
                <Select value={grade} onValueChange={setGrade}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{grades.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>الشعب</Label>
                <div className="flex flex-wrap gap-1.5">
                  {gradeSections.map((s) => {
                    const on = sections.includes(s);
                    return (
                      <button key={s} type="button" aria-pressed={on} onClick={() => setSections((x) => (on ? x.filter((y) => y !== s) : [...x, s]))}
                        className={cn('h-9 min-w-9 rounded-lg border px-2 text-sm font-bold', on ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground')}>{s}</button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ch-min">الوقت (دقيقة)</Label>
                <Input id="ch-min" type="number" min={2} max={60} value={minutes} onChange={(e) => setMinutes(Math.min(60, Math.max(2, Number(e.target.value) || 2)))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ch-days">مفتوح لمدة (أيام)</Label>
                <Input id="ch-days" type="number" min={1} max={14} value={days} onChange={(e) => setDays(Math.min(14, Math.max(1, Number(e.target.value) || 1)))} />
              </div>
            </div>
            {sections.length === 0 && <p className="text-xs text-muted-foreground">بلا شعب محددة: كل شعب {grade} في مدرستك.</p>}
          </div>
        )}

        <DialogFooter>
          <Button onClick={create} disabled={!ready} className="gap-1.5">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />} أنشئ التحدي</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
