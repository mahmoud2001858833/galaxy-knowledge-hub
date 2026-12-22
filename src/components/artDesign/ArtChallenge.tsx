import React, { useState } from 'react';
import {
  AlertCircle,
  Brush,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Upload,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import {
  ART_DURATION_OPTIONS,
  ART_PROMPT_GROUPS,
  ART_PROMPT_LEVELS,
  ArtPromptGroup,
  ArtPromptLevel,
  formatCountdown,
} from './ArtChallengePrompts';
import { formatCompactCount } from './ArtTextFormat';
import { useArtChallenge } from './ArtChallengeHook';
import { ArtDrawingBoard } from './ArtDrawingBoard';
import { ArtFormattedReply } from './ArtFormattedReply';

const GROUP_LABELS: Record<ArtPromptGroup, string> = Object.fromEntries(
  ART_PROMPT_GROUPS.map((g) => [g.id, g.label]),
) as Record<ArtPromptGroup, string>;

const LEVEL_LABELS: Record<ArtPromptLevel, string> = Object.fromEntries(
  ART_PROMPT_LEVELS.map((l) => [l.id, l.label]),
) as Record<ArtPromptLevel, string>;

const ArtChallenge: React.FC = () => {
  const challenge = useArtChallenge();
  const [showHint, setShowHint] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const durationChoiceId =
    challenge.draft.durationMinutes === null ? 'none' : String(challenge.draft.durationMinutes);

  const handleDurationChange = (id: string) => {
    const found = ART_DURATION_OPTIONS.find((opt) => opt.id === id);
    challenge.setDurationMinutes(found ? found.minutes : 20);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void challenge.handleFileUpload(file);
    }
  };

  // Setup screen before starting a challenge
  if (!challenge.draft.active || !challenge.draft.prompt) {
    const prompt = challenge.previewPrompt;
    return (
      <div className="space-y-5" dir="rtl">
        <LabPanel title="اختر الفئة والمستوى ومدة التحدي">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-muted-foreground">الفئة الموضوعية</span>
                <span className="text-xs text-muted-foreground">
                  {formatCompactCount(
                    challenge.filteredPool.length,
                    'فكرة متاحة',
                    'فكرتان متاحتان',
                    'أفكار متاحة',
                    'فكرة متاحة',
                  )}
                </span>
              </div>
              <LabChoice
                label="اختيار فئة التحدي"
                value={challenge.selectedGroup}
                options={[
                  { id: 'all', label: 'الكل' },
                  ...ART_PROMPT_GROUPS.map((g) => ({ id: g.id, label: g.label })),
                ]}
                onChange={(v) => challenge.selectGroup(v as ArtPromptGroup | 'all')}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-muted-foreground">المستوى</span>
                <LabChoice
                  label="اختيار مستوى التحدي"
                  value={challenge.selectedLevel}
                  options={[
                    { id: 'all', label: 'كل المستويات' },
                    ...ART_PROMPT_LEVELS.map((l) => ({ id: l.id, label: l.label })),
                  ]}
                  onChange={(v) => challenge.selectLevel(v as ArtPromptLevel | 'all')}
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-muted-foreground">المدة الزمنية</span>
                <LabChoice
                  label="اختيار مدة التحدي"
                  value={durationChoiceId}
                  options={ART_DURATION_OPTIONS.map((d) => ({ id: d.id, label: d.label }))}
                  onChange={handleDurationChange}
                />
              </div>
            </div>
          </div>
        </LabPanel>

        <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-primary/30 text-primary">
                  {prompt.source === 'ai'
                    ? 'فكرة من المساعد الآلي'
                    : prompt.group
                      ? GROUP_LABELS[prompt.group]
                      : 'تحدي فني'}
                </Badge>
                {prompt.level && (
                  <Badge variant="secondary" className="text-xs">
                    {LEVEL_LABELS[prompt.level]}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowHint(false);
                    challenge.drawAnotherPreview();
                  }}
                  className="gap-1.5 rounded-xl text-xs"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>اسحب فكرة أخرى</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowHint(false);
                    void challenge.fetchAiPrompt();
                  }}
                  disabled={challenge.isGettingAiPrompt}
                  className="gap-1.5 rounded-xl text-xs"
                >
                  {challenge.isGettingAiPrompt ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>فكرة آلية جديدة</span>
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-5">
              <p className="text-lg font-black leading-relaxed text-foreground sm:text-xl">
                {prompt.title}
              </p>
              {prompt.constraint && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                    القيد: {prompt.constraint}
                  </span>
                </div>
              )}
            </div>

            {prompt.hint && (
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="gap-1.5 rounded-xl px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Lightbulb className="h-4 w-4 text-gold" aria-hidden="true" />
                  <span>{showHint ? 'إخفاء التلميح' : 'اعرض تلميحا عمليا'}</span>
                </Button>
                {showHint && (
                  <p className="rounded-2xl border border-border bg-secondary/40 p-3.5 text-sm leading-relaxed text-foreground/90">
                    {prompt.hint}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
              <p className="text-xs text-muted-foreground">
                ارسم مباشرة على اللوحة التفاعلية أو التقط صورة لعملك الورقي واطلب رأيا آليا للتعلّم.
              </p>
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  setShowHint(false);
                  challenge.startChallenge(prompt);
                }}
                className="gap-2 rounded-2xl bg-gradient-to-l from-brand-from to-brand-to px-7 font-extrabold text-primary-foreground shadow-sm hover:opacity-95"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>ابدأ التحدي الآن</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activePrompt = challenge.draft.prompt;
  const hasTimer = challenge.draft.durationMinutes !== null;
  const timeExpired = hasTimer && !challenge.draft.isPaused && challenge.remainingSec === 0;

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header bar with prompt, timer controls, and in-page reset confirmation */}
      <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg font-black text-foreground">
              <Trophy className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>التحدي الجاري</span>
            </CardTitle>

            <div className="flex flex-wrap items-center gap-2">
              {hasTimer ? (
                <>
                  <div
                    className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-black ${
                      timeExpired
                        ? 'border-warning/40 bg-warning/10 text-warning'
                        : 'border-primary/25 bg-primary/10 text-primary'
                    }`}
                    aria-live="off"
                    dir="ltr"
                  >
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>{formatCountdown(challenge.remainingSec)}</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={challenge.togglePause}
                    disabled={timeExpired}
                    className="h-9 gap-1.5 rounded-xl text-xs"
                  >
                    {challenge.draft.isPaused ? (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>استئناف</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إيقاف مؤقت</span>
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <Badge variant="secondary" className="rounded-xl px-3 py-1 text-xs">
                  عمل حر بلا مؤقت
                </Badge>
              )}

              {!confirmReset ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                  className="h-9 gap-1.5 rounded-xl text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ابدأ من جديد</span>
                </Button>
              ) : (
                <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                  <span className="font-bold text-destructive">إنهاء التحدي الحالي؟</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setConfirmReset(false);
                      challenge.resetChallenge();
                    }}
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
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {/* Prompt details */}
          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {activePrompt.group && (
                  <Badge variant="outline" className="border-primary/30 text-primary">
                    {GROUP_LABELS[activePrompt.group]}
                  </Badge>
                )}
                {activePrompt.level && (
                  <Badge variant="secondary" className="text-xs">
                    {LEVEL_LABELS[activePrompt.level]}
                  </Badge>
                )}
                {activePrompt.constraint && (
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                    القيد: {activePrompt.constraint}
                  </span>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowHint(false);
                  challenge.swapActivePrompt();
                }}
                className="h-8 gap-1.5 rounded-xl text-xs text-muted-foreground hover:text-foreground"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>بدّل الفكرة</span>
              </Button>
            </div>

            <p className="text-base font-black leading-relaxed text-foreground sm:text-xl">
              {activePrompt.title}
            </p>

            {activePrompt.hint && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>{showHint ? 'إخفاء التلميح' : 'تلميح للمساعدة'}</span>
                </button>
                {showHint && (
                  <p className="mt-2 rounded-xl border border-border bg-card p-3 text-xs leading-relaxed text-muted-foreground">
                    {activePrompt.hint}
                  </p>
                )}
              </div>
            )}
          </div>

          {challenge.draft.imageTooLargeToPersist && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-warning/35 bg-warning/10 px-4 py-2.5 text-xs text-foreground"
            >
              حجم الصورة الحالية يتجاوز 500 كيلوبايت، لذلك يُحفظ موضوع التحدي والمؤقت فقط في المتصفح. نزّل رسمتك بصيغة PNG للاحتفاظ بها.
            </div>
          )}

          {/* Work Area: drawing board OR uploaded artwork review */}
          {!challenge.liveUploadedImage ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <LabChoice
                  label="طريقة تنفيذ التحدي"
                  value={challenge.draft.workMode}
                  options={[
                    { id: 'draw', label: 'الرسم المباشر على الشاشة' },
                    { id: 'upload', label: 'رفع صورة عملك الورقي' },
                  ]}
                  onChange={(v) => challenge.setWorkMode(v as 'draw' | 'upload')}
                />
              </div>

              {challenge.draft.workMode === 'draw' ? (
                <ArtDrawingBoard
                  initialDataUrl={challenge.liveCanvasUrl}
                  onSnapshot={challenge.handleCanvasSnapshot}
                  onCommit={challenge.commitCanvasArtwork}
                />
              ) : (
                <div className="rounded-3xl border-2 border-dashed border-border bg-background/60 p-8 text-center">
                  <Upload className="mx-auto mb-3 h-10 w-10 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-bold text-foreground">
                    ارفع صورة واضحة لعملك الورقي (PNG أو JPG أو WebP)
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    تُجهَّز الصورة محليا على جهازك أولا ثم تُرسل عند طلب الرأي الآلي فقط.
                  </p>
                  <input
                    id="art-challenge-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    disabled={challenge.isUploadingFile}
                    className="sr-only"
                  />
                  <div className="mt-4">
                    <Button asChild disabled={challenge.isUploadingFile} className="rounded-xl">
                      <label htmlFor="art-challenge-upload" className="cursor-pointer gap-2">
                        {challenge.isUploadingFile ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>جار تجهيز الصورة...</span>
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
                  {challenge.uploadError && (
                    <p
                      role="alert"
                      aria-live="polite"
                      className="mt-3 text-xs font-bold text-destructive"
                    >
                      {challenge.uploadError}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-2xl border border-border bg-muted/40 p-2">
                    <img
                      src={challenge.liveUploadedImage}
                      alt="عملك المعتمد للتحدي"
                      className="mx-auto max-h-[340px] w-full rounded-xl object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={challenge.clearSubmittedArtwork}
                      className="gap-1.5 rounded-xl text-xs"
                    >
                      <Brush className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>العودة للتعديل أو تغيير الصورة</span>
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  {!challenge.evaluation ? (
                    <div className="flex h-full flex-col justify-center space-y-4 rounded-2xl border border-border bg-secondary/30 p-5">
                      <div className="space-y-1">
                        <h3 className="text-base font-black text-foreground">
                          عملك جاهز للمراجعة الآلية
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          اطلب رأيا آليا حول الالتزام بفكرة التحدي والتكوين واللون. هذا الرأي للتعلّم فقط وليس درجة رسمية.
                        </p>
                      </div>

                      {challenge.evaluationError && (
                        <div
                          role="alert"
                          aria-live="polite"
                          className="flex items-start gap-2.5 rounded-2xl border border-destructive/35 bg-destructive/10 p-3.5 text-xs text-destructive"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{challenge.evaluationError}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={() => void challenge.evaluateArt()}
                          disabled={challenge.isEvaluating}
                          className="gap-2 rounded-xl font-bold"
                        >
                          {challenge.isEvaluating ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              <span>جار تحليل العمل...</span>
                            </>
                          ) : challenge.evaluationError ? (
                            <>
                              <RefreshCw className="h-4 w-4" aria-hidden="true" />
                              <span>أعد المحاولة</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              <span>اطلب الرأي الآلي</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Card className="rounded-2xl border border-primary/25 bg-card shadow-sm">
                      <CardHeader className="border-b border-border/60 pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <CardTitle className="flex items-center gap-2 text-base font-black text-foreground">
                            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                            <span>ملاحظات حول عملك</span>
                          </CardTitle>
                          <span className="rounded-full border border-border bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                            رأي آلي للتعلّم، وليس درجة رسمية
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 pt-4" aria-live="polite">
                        <ArtFormattedReply text={challenge.evaluation} />
                        <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void challenge.evaluateArt()}
                            disabled={challenge.isEvaluating}
                            className="gap-1.5 rounded-xl text-xs"
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>اطلب رأيا آخر</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={challenge.resetChallenge}
                            className="gap-1.5 rounded-xl text-xs"
                          >
                            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>تحدي جديد</span>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ArtChallenge;
