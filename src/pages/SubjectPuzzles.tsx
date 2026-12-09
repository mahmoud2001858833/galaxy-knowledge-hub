import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Puzzle as PuzzleIcon, Settings, Star, Target, Trophy, Zap } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AllPuzzlesGrid from '@/components/puzzles/AllPuzzlesGrid';
import LeaderboardPanel from '@/components/puzzles/LeaderboardPanel';
import { DifficultyMark } from '@/components/puzzles/PuzzleCard';
import { PUZZLE_SUBJECTS, pickNextPuzzle, subjectOf, usePuzzleData } from '@/components/puzzles/puzzleData';
import { AdminPuzzlesManagementHub } from '@/components/admin/AdminPuzzlesManagementHub';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';

/**
 * /subject-puzzles: your numbers, the one puzzle worth doing next, then the catalogue
 * (subjects with progress, filters, cards), the leaderboard, and the admin studio for platform admins.
 */

const Stat: React.FC<{ icon: React.ElementType; label: string; value: string; tone: string }> = ({ icon: Icon, label, value, tone }) => (
  <div className="flex items-center gap-3 rounded-2xl border border-border bg-card/80 px-4 py-3 backdrop-blur">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(var(${tone}) / 0.14)`, color: `hsl(var(${tone}))` }}>
      <Icon className="h-5 w-5" aria-hidden />
    </span>
    <span>
      <span className="block text-[11px] font-semibold text-muted-foreground">{label}</span>
      <span className="block text-xl font-black leading-tight">{value}</span>
    </span>
  </div>
);

const SubjectPuzzles: React.FC = () => {
  const [params] = useSearchParams();
  const [subject, setSubject] = useState(() => {
    const s = params.get('subject');
    return s && PUZZLE_SUBJECTS.some((x) => x.id === s) ? s : 'all';
  });
  const { userId, puzzles, attempts, stats, loading } = usePuzzleData();
  const { isAdmin } = useIsPlatformAdmin();
  const next = loading ? undefined : pickNextPuzzle(puzzles, attempts, stats.accuracy);
  const remaining = Math.max(puzzles.length - stats.attempted, 0);
  const nextSubject = next ? subjectOf(next) : undefined;

  return (
    <PageShell className="flex flex-col gap-8">
      <SEO title="الألغاز التعليمية | آفاق العلم" description="ألغاز في الفيزياء والكيمياء والأحياء والرياضيات بنقاط ولوحة صدارة." />

      {/* header band */}
      <section className="relative overflow-hidden rounded-[2rem] border border-border bg-paper p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]">
          <div className="afaq-mosaic h-full w-full" />
        </div>
        <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-bold text-muted-foreground">
              <PuzzleIcon className="h-3.5 w-3.5 text-primary" aria-hidden />
              الألغاز التعليمية
            </span>
            <h1 className="text-4xl font-black leading-tight sm:text-5xl">
              فكّر، حلّ،{' '}
              <span className="bg-gradient-to-l from-brand-from to-brand-to bg-clip-text text-transparent">واجمع نقاطك</span>
            </h1>
            <p className="max-w-xl leading-relaxed text-muted-foreground">
              ألغاز قصيرة في كل مادة. لكل لغز محاولة وحدة، وبعدها تشوف الحل والشرح. ابدأ باللغز المقترح أو اختر مادتك من تحت.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat icon={Star} label="نقاطك" value={`${stats.score}`} tone="--gold" />
              <Stat icon={CheckCircle2} label="حللت" value={`${stats.solved}`} tone="--success" />
              <Stat icon={Zap} label="دقتك" value={stats.attempted ? `${stats.accuracy}%` : '—'} tone="--brand-to" />
              <Stat icon={Target} label="بانتظارك" value={`${remaining}`} tone="--brand-from" />
            </div>
          </div>

          {/* the next puzzle */}
          <div className="rounded-[1.75rem] border border-border bg-card p-6 shadow-lg">
            {loading ? (
              <div className="h-40 animate-pulse rounded-2xl bg-muted" />
            ) : next && nextSubject ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-muted-foreground">لغزك التالي</span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
                    style={{ background: `hsl(var(${nextSubject.color}) / 0.12)`, color: `hsl(var(${nextSubject.color}))` }}
                  >
                    <nextSubject.icon className="h-3.5 w-3.5" aria-hidden />
                    {next.subject}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-black">{next.title}</h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{next.question}</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.attempted === 0
                    ? 'اخترناه لك لتبدأ فيه.'
                    : stats.accuracy < 60
                      ? 'لغز أسهل من المادة اللي حلّيت فيها أقل، لترفع دقتك.'
                      : 'من المادة اللي حلّيت فيها أقل.'}
                </p>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="flex items-center gap-3">
                    <DifficultyMark difficulty={next.difficulty} />
                    <span className="inline-flex items-center gap-1 text-xs font-black text-accent-foreground">
                      <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden />+{next.points}
                    </span>
                  </span>
                  <Link
                    to={`/puzzle/${next.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-brand-from to-brand-to px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
                  >
                    ابدأ اللغز
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <Trophy className="h-10 w-10 text-gold" aria-hidden />
                <h2 className="text-lg font-black">حلّيت كل الألغاز المتاحة!</h2>
                <p className="text-sm text-muted-foreground">جرّب تحدّي الأسبوع لحد ما تنضاف ألغاز جديدة.</p>
                <Link to="/challenges" className="text-sm font-bold text-primary hover:underline">
                  روح للتحديات
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <Tabs defaultValue="puzzles" className="space-y-6">
        <TabsList className="mx-auto flex h-auto w-full max-w-md gap-1 rounded-2xl border border-border bg-card p-1.5">
          <TabsTrigger value="puzzles" className="flex-1 gap-2 rounded-xl py-2.5 text-sm font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <PuzzleIcon className="h-4 w-4" aria-hidden />
            الألغاز
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="flex-1 gap-2 rounded-xl py-2.5 text-sm font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Trophy className="h-4 w-4" aria-hidden />
            لوحة الصدارة
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="admin" className="flex-1 gap-2 rounded-xl py-2.5 text-sm font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Settings className="h-4 w-4" aria-hidden />
              الإدارة
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="puzzles" className="outline-none">
          <AllPuzzlesGrid puzzles={puzzles} attempts={attempts} loading={loading} subject={subject} onSubjectChange={setSubject} />
        </TabsContent>

        <TabsContent value="leaderboard" className="outline-none">
          <div className="mx-auto max-w-4xl">
            <LeaderboardPanel currentUserId={userId} />
          </div>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="admin" className="outline-none">
            <div className="mx-auto max-w-6xl">
              <AdminPuzzlesManagementHub />
            </div>
          </TabsContent>
        )}
      </Tabs>
    </PageShell>
  );
};

export default SubjectPuzzles;
