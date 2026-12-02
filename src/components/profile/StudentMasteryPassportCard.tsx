import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Atom, BookOpenCheck, DownloadCloud, Flame, Layers, Loader2, Printer, Puzzle, ShieldCheck, Sprout, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { offlineCacheService, type OfflineVaultStatus } from '@/services/offlineCacheService';
import { fetchGrowth } from '@/lib/learning/events';
import { ammanToday, KIND_AR, rankOf, RANKS, streak, subjectStats, type GrowthData } from '@/lib/learning/growth';
import { toast } from 'sonner';

interface StudentMasteryPassportCardProps {
  studentName: string;
  schoolName: string;
  gradeName: string;
  governorate: string;
  avatarEmoji?: string;
  /** Fallbacks while the growth profile loads (both from profiles, which only the server can change). */
  baseScore?: number;
  baseSolvedPuzzles?: number;
  onXpUpdated?: (newTotalXp: number) => void;
}

/**
 * The student's achievement card, built only from the activity log (growth_profile) and the server-protected
 * score. No starting floors, no sample activities: a new student starts at zero.
 */
export const StudentMasteryPassportCard: React.FC<StudentMasteryPassportCardProps> = ({
  studentName, schoolName, gradeName, governorate, avatarEmoji = '🚀', baseScore = 0, baseSolvedPuzzles = 0,
}) => {
  const [data, setData] = useState<GrowthData | null>(null);
  const [failed, setFailed] = useState(false);
  const [vault, setVault] = useState<OfflineVaultStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncPct, setSyncPct] = useState(0);

  useEffect(() => {
    fetchGrowth().then(setData).catch(() => setFailed(true));
    offlineCacheService.getVaultStatus().then(setVault).catch(() => {});
  }, []);

  const today = useMemo(() => ammanToday(), []);
  const score = data?.profile?.score ?? baseScore;
  const rank = rankOf(score);
  const days = data ? streak(data.daily, today) : 0;
  const subjects = data ? subjectStats(data.daily, today).filter((s) => s.acc !== null).slice(0, 5) : [];
  const c = data?.counts;
  const pillars = [
    { icon: Atom, label: 'تجارب محاكاة', value: c?.labs ?? 0 },
    { icon: Puzzle, label: 'ألغاز محلولة', value: data?.profile?.solved_puzzles ?? baseSolvedPuzzles },
    { icon: BookOpenCheck, label: 'امتحانات', value: c?.exams ?? 0 },
    { icon: Layers, label: 'مراجعات بطاقات', value: c?.reviews ?? 0 },
    { icon: Video, label: 'فيديوهات', value: c?.videos ?? 0 },
  ];

  const syncOffline = async () => {
    setSyncing(true); setSyncPct(10);
    try {
      setVault(await offlineCacheService.downloadFullFieldPack(setSyncPct));
      toast.success('حُفظت الحقيبة الميدانية على جهازك للعمل دون اتصال.');
    } catch {
      toast.error('حُفظت البيانات الأساسية فقط. أعد المحاولة عند تحسّن الاتصال.');
    } finally { setSyncing(false); }
  };

  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-3xl border border-border bg-card shadow-lg" aria-label="بطاقة الإنجاز">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-l from-brand-from to-brand-to px-5 py-4 text-primary-foreground sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20"><ShieldCheck className="h-5 w-5" /></div>
          <div>
            <p className="text-sm font-black">بطاقة الإنجاز</p>
            <p className="text-[11px] opacity-90">من نشاطك الفعلي على المنصة</p>
          </div>
        </div>
        <Button size="sm" variant="secondary" className="gap-1.5 print:hidden" onClick={() => window.print()}>
          <Printer className="h-3.5 w-3.5" />طباعة
        </Button>
      </div>

      <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-12">
        {/* Identity + rank */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-muted text-3xl" aria-hidden>
              {/^https?:/.test(avatarEmoji) ? <img src={avatarEmoji} alt="" className="h-full w-full rounded-2xl object-cover" /> : avatarEmoji}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-black">{studentName}</h2>
              <p className="truncate text-xs text-muted-foreground">{[gradeName, schoolName, governorate].filter(Boolean).join(' · ')}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">المستوى {rank.level}: {rank.title}</span>
              <span className="text-sm font-black tabular-nums text-primary">{score} نقطة</span>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
              <motion.div className="h-full rounded-full bg-gradient-to-l from-brand-from to-brand-to" initial={{ width: 0 }} animate={{ width: `${rank.progress}%` }} transition={{ duration: 0.8 }} />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>{rank.next !== null ? `${rank.next - score} نقطة للمستوى التالي` : 'أعلى مستوى'}</span>
              <span className="flex items-center gap-1"><Flame className={`h-3.5 w-3.5 ${days ? 'text-warning' : ''}`} />{days} {days === 1 ? 'يوم' : 'أيام'} متتالية</span>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">النقاط من الألغاز والامتحانات والتحديات التي يصحّحها الخادم فقط.</p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {pillars.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-border bg-background p-3 text-center">
                <Icon className="mx-auto h-4 w-4 text-primary" />
                <div className="mt-1 text-xl font-black tabular-nums">{data || failed ? value : '…'}</div>
                <div className="text-[11px] text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Subjects + recent */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-border p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">الدقة في آخر 30 يوماً</h3>
              <Link to="/growth" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><Sprout className="h-3.5 w-3.5" />ملف النمو</Link>
            </div>
            {!data && !failed ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-primary" /> : subjects.length ? (
              <ul className="space-y-2.5">
                {subjects.map((s) => (
                  <li key={s.subject}>
                    <div className="flex justify-between text-xs"><span className="font-semibold">{s.subject}</span><span className="tabular-nums">{s.acc}%</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${s.acc}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-muted-foreground">لا إجابات مصحّحة في آخر 30 يوماً. حلّ لغزاً أو أدِّ امتحاناً لتظهر دقتك هنا.</p>}
          </div>

          {data && data.recent.length > 0 && (
            <div className="rounded-2xl border border-border p-4">
              <h3 className="mb-2 text-sm font-bold">آخر نشاط</h3>
              <ul className="space-y-1.5 text-xs">
                {data.recent.slice(0, 4).map((r, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span className="truncate">{KIND_AR[r.kind]}{r.subject ? ` · ${r.subject}` : ''}</span>
                    <span className="shrink-0 text-muted-foreground">{new Date(r.at).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short' })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2 rounded-2xl border border-border bg-muted/30 p-4 print:hidden">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">المختبرات بلا إنترنت</h3>
              <span className="text-[11px] text-muted-foreground">{vault?.isFieldPackReady ? 'محفوظة على جهازك' : 'غير محفوظة بعد'}</span>
            </div>
            <p className="text-xs text-muted-foreground">احفظ المحاكاة وبطاقات المراجعة على جهازك لتعمل عند انقطاع الاتصال.</p>
            {syncing && <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${syncPct}%` }} /></div>}
            <Button size="sm" variant="outline" className="w-full gap-2" disabled={syncing} onClick={syncOffline}>
              {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <DownloadCloud className="h-4 w-4" />}
              {syncing ? `جارٍ الحفظ (${syncPct}%)` : vault?.isFieldPackReady ? 'تحديث النسخة المحفوظة' : 'حفظ للعمل بلا إنترنت'}
            </Button>
          </div>
        </div>
      </div>
      <p className="sr-only">المستويات: {RANKS.map((r) => `${r.title} من ${r.min}`).join('، ')}</p>
    </motion.section>
  );
};

export default StudentMasteryPassportCard;
