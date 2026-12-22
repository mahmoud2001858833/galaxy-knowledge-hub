import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  RotateCcw,
  Search,
  Wrench,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { LabChoice } from '@/features/science-lab/LabKit';
import { useStored } from '@/features/btec-lab/shared/useStored';
import { ART_LESSONS, ART_LESSON_SKILLS, ArtLessonSkill } from './ArtLessonsData';
import { ArtLessonSvg } from './ArtLessonSvg';
import { formatCompactCount } from './ArtTextFormat';

const SKILL_LABELS: Record<ArtLessonSkill, string> = Object.fromEntries(
  ART_LESSON_SKILLS.map((s) => [s.id, s.label]),
) as Record<ArtLessonSkill, string>;

const VALID_LESSON_IDS = new Set(ART_LESSONS.map((l) => l.id));

function parseCompletedIds(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.filter((item): item is string => typeof item === 'string' && VALID_LESSON_IDS.has(item));
}

const DrawingTips: React.FC = () => {
  const [completedIds, setCompletedIds] = useStored<string[]>(
    'art-drawing-lessons-done',
    [],
    parseCompletedIds,
  );
  const [selectedSkill, setSelectedSkill] = useState<ArtLessonSkill | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const toggleDone = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ART_LESSONS.filter((lesson) => {
      if (selectedSkill !== 'all' && lesson.skill !== selectedSkill) return false;
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.termEn.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q) ||
        lesson.keyPoint.toLowerCase().includes(q) ||
        lesson.exercise5Min.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedSkill]);

  const progressPercent = Math.round((completedSet.size / ART_LESSONS.length) * 100);

  return (
    <div className="space-y-5" dir="rtl">
      {/* Progress & Filter header */}
      <Card className="rounded-3xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg font-black text-foreground">
              <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>دروس قصيرة مرتبة حسب المهارة</span>
            </CardTitle>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-bold text-foreground">
                أنجزت {completedSet.size} من {ART_LESSONS.length}
              </span>

              {completedSet.size > 0 && !confirmReset && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                  className="h-8 gap-1 rounded-xl text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ابدأ من جديد</span>
                </Button>
              )}

              {confirmReset && (
                <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                  <span className="font-bold text-destructive">تصفير الإنجاز؟</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setCompletedIds([]);
                      setConfirmReset(false);
                    }}
                    className="h-6 rounded-lg px-2 text-[11px]"
                  >
                    نعم
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmReset(false)}
                    className="h-6 rounded-lg px-2 text-[11px]"
                  >
                    إلغاء
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            <Progress value={progressPercent} aria-label="نسبة إنجاز الدروس" className="h-2" />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>كل درس يتضمن رسما توضيحيا وتمرينا لمدة 5 دقائق ورابطا للأداة المناسبة.</span>
              <span className="font-mono font-bold" dir="ltr">
                {progressPercent}%
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="relative">
            <label htmlFor="lessons-search" className="sr-only">
              ابحث في الدروس القصيرة
            </label>
            <Search
              className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="lessons-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مهارة (مثال: تظليل، منظور، أثلاث، مزج الألوان، شبكة)..."
              className="h-11 rounded-xl bg-background pr-10 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="تصفية الدروس حسب المهارة"
              value={selectedSkill}
              options={[
                { id: 'all', label: 'كل المهارات' },
                ...ART_LESSON_SKILLS.map((s) => ({ id: s.id, label: s.label })),
              ]}
              onChange={(v) => setSelectedSkill(v as ArtLessonSkill | 'all')}
            />
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {formatCompactCount(
                filteredLessons.length,
                'درس',
                'درسان',
                'دروس',
                'درسا',
              )}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Lessons Grid */}
      {filteredLessons.length === 0 ? (
        <Card className="rounded-3xl border border-border bg-card p-10 text-center">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
          <p className="text-sm font-bold text-foreground">لا توجد دروس مطابقة لبحثك الحالي.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSelectedSkill('all');
            }}
            className="mt-4 rounded-xl"
          >
            عرض جميع الدروس
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const done = completedSet.has(lesson.id);
            return (
              <Card
                key={lesson.id}
                className={`flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition ${
                  done ? 'border-success/45' : 'border-border'
                }`}
              >
                <CardContent className="flex flex-1 flex-col gap-4 p-5">
                  {/* Top metadata + Done button */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="border-primary/30 text-[11px] text-primary">
                          {SKILL_LABELS[lesson.skill]}
                        </Badge>
                        <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                          {lesson.termEn}
                        </span>
                      </div>
                      <h3 className="text-base font-black leading-snug text-foreground">
                        {lesson.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleDone(lesson.id)}
                      aria-pressed={done}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        done
                          ? 'border-success/40 bg-success/15 text-success'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>مكتمل</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>حدّد كمكتمل</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Bespoke code-drawn SVG diagram */}
                  <ArtLessonSvg id={lesson.diagram} label={lesson.diagramLabel} />

                  {/* Lesson content */}
                  <p className="text-sm leading-relaxed text-foreground/90">{lesson.summary}</p>

                  <p className="rounded-2xl border border-border bg-secondary/35 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                    <span className="font-black text-primary">قاعدة عملية: </span>
                    {lesson.keyPoint}
                  </p>

                  {/* 5-minute exercise */}
                  <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-black text-primary">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تمرين في 5 دقائق</span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground/90">
                      {lesson.exercise5Min}
                    </p>
                  </div>

                  {/* Link to matching BTEC tool */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                    <Link
                      to={lesson.toolPath}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{lesson.toolLabel}</span>
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DrawingTips;
