import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Camera,
  Layers,
  BookOpen,
} from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import ImmuneSystem3DScene, { ImmuneSystem2DFallback } from '@/components/biology/ImmuneSystem3DScene';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { type ChallengeDef } from '@/components/simulations/LabChallengeEngine';

type ImmuneMode = 'innate' | 'adaptive' | 'memory';
type ImmuneCameraPreset = 'system' | 'macrophage' | 'antibody' | 'virus';

const MODE_LABELS: Record<ImmuneMode, string> = {
  innate: 'المناعة الفطرية',
  adaptive: 'المناعة التكيفية',
  memory: 'الذاكرة المناعية',
};

const DEFAULT_MODE: ImmuneMode = 'adaptive';
const DEFAULT_ANTIBODY_COUNT = 6;

const ImmuneSystemSimulation: React.FC = () => {
  const sceneContainerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [use2DMode, setUse2DMode] = useState(false);
  const [mode, setMode] = useState<ImmuneMode>(DEFAULT_MODE);
  const [antibodyCount, setAntibodyCount] = useState(DEFAULT_ANTIBODY_COUNT);
  const [cameraPreset, setCameraPreset] = useState<ImmuneCameraPreset>('system');
  const [cameraTrigger, setCameraTrigger] = useState(0);

  // Live ref for challenge checks without stale closures
  const liveRef = useRef({ mode, antibodyCount });
  useEffect(() => {
    liveRef.current = { mode, antibodyCount };
  }, [mode, antibodyCount]);

  // Prevent webpage scrolling when mouse wheel is rolled over the 3D scene frame
  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container || use2DMode) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [use2DMode]);

  const isNeutralized = mode === 'memory' || (mode === 'adaptive' && antibodyCount >= 8);
  const displayedAntibodyCount = mode === 'memory' ? 12 : antibodyCount;

  // Context-aware camera presets: only show elements actually rendered in the active mode
  const availableCameraPresets = useMemo(() => {
    if (mode === 'innate') {
      return [
        { id: 'system' as const, label: 'منظور شامل' },
        { id: 'macrophage' as const, label: 'البلعم الكبير' },
        { id: 'virus' as const, label: 'الفيروس' },
      ];
    }
    return [
      { id: 'system' as const, label: 'منظور شامل' },
      { id: 'antibody' as const, label: 'الأجسام المضادة' },
      { id: 'virus' as const, label: 'الفيروس' },
    ];
  }, [mode]);

  const selectCameraPreset = (preset: ImmuneCameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((prev) => prev + 1);
  };

  const handleModeChange = (nextMode: ImmuneMode) => {
    setMode(nextMode);
    setCameraPreset('system');
    setCameraTrigger((prev) => prev + 1);
  };

  // Full reset: restores mode, antibodyCount, playback, and camera preset to defaults
  const resetSimulation = () => {
    setMode(DEFAULT_MODE);
    setAntibodyCount(DEFAULT_ANTIBODY_COUNT);
    setIsPlaying(true);
    setCameraPreset('system');
    setCameraTrigger((prev) => prev + 1);
  };

  // Challenges compatible with LabChallengeEngine
  const challenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'antibody-neutralization',
        title: 'تحدي تحييد الفيروس بالأجسام المضادة',
        description:
          'اختر «المناعة التكيفية» وارفع تركيز الأجسام المضادة إلى 8 جزيئات IgG أو أكثر لارتباط أذرع Fab بأشواك الفيروس وتحييده بالكامل.',
        targetDescription: 'المناعة التكيفية مع 8 جزيئات IgG على الأقل (16 ذراع Fab)',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 140,
        checkSuccess: () => liveRef.current.mode === 'adaptive' && liveRef.current.antibodyCount >= 8,
      },
      {
        id: 'macrophage-engulfment',
        title: 'تحدي البلعمة الفطرية',
        description:
          'انتقل إلى «المناعة الفطرية» لمراقبة كيف يمدّ البلعم الكبير أقدامه الكاذبة نحو الفيروس لابتلاعه وتفكيكه بالإنزيمات المحللة.',
        targetDescription: 'تفعيل مسار المناعة الفطرية ومراقبة البلعم الكبير',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 110,
        checkSuccess: () => liveRef.current.mode === 'innate',
      },
      {
        id: 'memory-response',
        title: 'تحدي الذاكرة المناعية والاستجابة الثانوية',
        description:
          'انتقل إلى «الذاكرة المناعية» لمعاينة الاستجابة الثانوية السريعة وتضاعف إفراز الأجسام المضادة عند تعرّض الجسم للمُمرِض نفسه مجدداً.',
        targetDescription: 'تفعيل مسار الذاكرة المناعية والاستجابة الثانوية',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 120,
        checkSuccess: () => liveRef.current.mode === 'memory',
      },
    ],
    []
  );

  // Scientifically accurate Arabic telemetry cards (pure design tokens)
  const telemetryCards = useMemo(() => {
    if (mode === 'adaptive') {
      return [
        {
          label: 'عيار الأجسام المضادة',
          value: `${antibodyCount} جزيء IgG`,
          sub: `${antibodyCount * 2} ذراع ارتباط (Fab)`,
          tone: antibodyCount >= 8 ? 'text-success' : 'text-primary',
        },
        {
          label: 'حالة الفيروس',
          value: isNeutralized ? 'مُحيَّد بالكامل' : 'نشط مهاجِم',
          sub: isNeutralized ? 'مواقع الارتباط مغطاة تماماً' : 'ارفع العيار إلى 8 جزيئات للتحييد',
          tone: isNeutralized ? 'text-success' : 'text-warning',
        },
        {
          label: 'كفاءة التعرّف المناعي',
          value: '100% نوعي',
          sub: 'ارتباط متخصص بأشواك المستضد',
          tone: 'text-foreground',
        },
        {
          label: 'الخلايا المُفرِزة',
          value: 'خلايا بلازمية بائية',
          sub: 'تنتج أجساماً مضادة على شكل حرف Y',
          tone: 'text-foreground',
        },
      ];
    }
    if (mode === 'innate') {
      return [
        {
          label: 'نشاط البلعم الكبير',
          value: 'بلعمة وتفكيك نشط',
          sub: 'ابتلاع الفيروس بالأقدام الكاذبة',
          tone: 'text-primary',
        },
        {
          label: 'نوعية الاستجابة',
          value: 'استجابة عامة غير نوعية',
          sub: 'خط الدفاع الخلوي الأول ضد الممرضات',
          tone: 'text-foreground',
        },
        {
          label: 'زمن الاستجابة',
          value: 'دقائق معدودة',
          sub: 'استجابة فورية فور دخول الممرض',
          tone: 'text-success',
        },
        {
          label: 'إفراز السيتوكينات',
          value: 'إشارات استغاثة نشطة',
          sub: 'تستدعي مزيداً من الخلايا المناعية',
          tone: 'text-warning',
        },
      ];
    }
    return [
      {
        label: 'خلايا الذاكرة المناعية',
        value: 'خلايا بائية وتائية ذاكرة',
        sub: 'تحتفظ ببصمة المستضد لسنوات طويلة',
        tone: 'text-primary',
      },
      {
        label: 'سرعة الاستجابة الثانوية',
        value: 'أسرع بنحو 10 أضعاف',
        sub: 'استجابة فائقة مقارنة بالتعرض الأول',
        tone: 'text-success',
      },
      {
        label: 'ذروة الأجسام المضادة',
        value: `${displayedAntibodyCount} جزيء IgG`,
        sub: `${displayedAntibodyCount * 2} ذراع ارتباط (Fab) نشطة`,
        tone: 'text-success',
      },
      {
        label: 'الحماية المكتسبة',
        value: 'مناعة فردية طويلة الأمد',
        sub: 'تتشكل بعد العدوى أو التطعيم الوقائي',
        tone: 'text-foreground',
      },
    ];
  }, [mode, antibodyCount, isNeutralized, displayedAntibodyCount]);

  return (
    <PageShell>
      <PageHeader
        title="مختبر الجهاز المناعي والأجسام المضادة"
        description="محاكاة تفاعلية للبلعمة الفطرية، وإفراز الأجسام المضادة على شكل حرف Y وتحييد الفيروسات، والاستجابة الثانوية لخلايا الذاكرة المناعية."
        icon={Shield}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'الجهاز المناعي والأجسام المضادة' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUse2DMode((prev) => !prev)}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
              aria-label={use2DMode ? 'التبديل إلى العرض ثلاثي الأبعاد' : 'التبديل إلى الوضع الخفيف ثنائي الأبعاد'}
              aria-pressed={use2DMode}
            >
              <Layers className="w-4 h-4 text-primary" />
              <span>{use2DMode ? 'العرض ثلاثي الأبعاد' : 'الوضع الخفيف (2D)'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetSimulation}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
              aria-label="إعادة ضبط التجربة بالكامل"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة ضبط التجربة</span>
            </Button>
          </div>
        }
      />

      {/* Live Immune Telemetry Strip */}
      <section aria-label="مؤشرات الاستجابة المناعية اللحظية" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {telemetryCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
            <div className="text-xs text-muted-foreground">{card.label}</div>
            <div className={`mt-1 text-sm sm:text-base font-bold leading-snug break-words ${card.tone}`}>
              {card.value}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground leading-snug break-words">{card.sub}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Scene & Educational Info Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5 min-w-0">
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            {/* Context-Aware Camera Presets Toolbar (only in 3D mode) */}
            {!use2DMode && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 ml-1">
                    <Camera className="w-3.5 h-3.5 text-primary" />
                    <span>زاوية المشاهدة:</span>
                  </span>
                  {availableCameraPresets.map((item) => (
                    <Button
                      key={item.id}
                      size="sm"
                      variant={cameraPreset === item.id ? 'default' : 'outline'}
                      onClick={() => selectCameraPreset(item.id)}
                      className="min-h-[38px] text-xs px-3 rounded-xl font-semibold"
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  اسحب للتدوير • استخدم العجلة أو إصبعين للتقريب
                </span>
              </div>
            )}

            {/* Bounded 3D / 2D Scene Container */}
            <div
              ref={sceneContainerRef}
              data-preserve-dark="true"
              className="w-full h-[300px] sm:h-[460px] relative overflow-hidden rounded-2xl border border-border bg-[#0a0814] select-none overscroll-contain"
            >
              {use2DMode ? (
                <ImmuneSystem2DFallback mode={mode} antibodyCount={antibodyCount} isPlaying={isPlaying} />
              ) : (
                <ImmuneSystem3DScene
                  mode={mode}
                  antibodyCount={antibodyCount}
                  isPlaying={isPlaying}
                  cameraPreset={cameraPreset}
                  cameraTrigger={cameraTrigger}
                />
              )}
            </div>
          </Card>

          {/* Immunoglobulin Structure & Immune Pathways Card */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">بنية الجسم المضاد (IgG) ومراحل الاستجابة المناعية</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground leading-relaxed">
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="font-bold text-foreground">المنطقة الثابتة (الساق Fc)</div>
                <p>ترتبط بمستقبلات الخلايا البلعمية لتسهيل ابتلاع الفيروسات المُعلَّمة وتفكيكها.</p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="font-bold text-foreground">المنطقة المتغيرة (ذراعا Fab)</div>
                <p>يمتلك كل جزيء IgG ذراعَي Fab بمواقع ارتباط نوعية تطابق أشواك المستضد الفيروسي وتحيّده.</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Controls, CoPilot & Challenges Sidebar */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-5 min-w-0">
          {/* Mode Switcher & Attack/Defense Controls */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground block">نوع الاستجابة المناعية:</span>
              <Tabs value={mode} onValueChange={(v) => handleModeChange(v as ImmuneMode)} className="w-full">
                <TabsList className="w-full grid grid-cols-3 h-auto gap-1 p-1 bg-background border border-border rounded-2xl">
                  <TabsTrigger value="innate" className="min-h-[40px] text-xs rounded-xl gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>الفطرية</span>
                  </TabsTrigger>
                  <TabsTrigger value="adaptive" className="min-h-[40px] text-xs rounded-xl gap-1">
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    <span>التكيفية</span>
                  </TabsTrigger>
                  <TabsTrigger value="memory" className="min-h-[40px] text-xs rounded-xl gap-1">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>الذاكرة</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Playback & Reset */}
            <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-background border border-border">
              <span className="text-xs font-bold text-foreground">التحكم بالمحاكاة</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="min-h-[40px] px-3.5 rounded-xl text-xs gap-1.5"
                  aria-label={isPlaying ? 'إيقاف حركة المحاكاة' : 'تشغيل حركة المحاكاة'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={resetSimulation}
                  className="min-h-[40px] min-w-[40px] rounded-xl border-border bg-card text-foreground hover:bg-accent"
                  title="إعادة ضبط المحاكاة"
                  aria-label="إعادة ضبط المحاكاة والوضع الافتراضي"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Antibody Count Slider (Adaptive Mode) */}
            {mode === 'adaptive' && (
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-background border border-border">
                <div className="flex flex-wrap justify-between items-center gap-1 text-xs">
                  <span className="font-semibold text-foreground">تركيز الأجسام المضادة:</span>
                  <span className="text-primary font-bold">
                    {antibodyCount} جزيئات IgG ({antibodyCount * 2} ذراع Fab)
                  </span>
                </div>
                <Slider
                  value={[antibodyCount]}
                  min={1}
                  max={12}
                  step={1}
                  onValueChange={([v]) => setAntibodyCount(v)}
                  aria-label="تركيز الأجسام المضادة بعدد جزيئات IgG"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1 جزيء</span>
                  <span>8 جزيئات (تحييد كامل)</span>
                  <span>12 جزيئاً</span>
                </div>
              </div>
            )}

            {mode === 'memory' && (
              <div className="p-3.5 rounded-2xl bg-background border border-border text-xs text-muted-foreground leading-relaxed">
                في الاستجابة الثانوية تُنتج خلايا الذاكرة البائية اندفاعاً سريعاً ومكثفاً يبلغ{' '}
                <span className="font-bold text-foreground">12 جزيء IgG (24 ذراع Fab)</span> لتحييد الفيروسات فوراً قبل تكاثرها.
              </div>
            )}
          </Card>

          {/* Live AI Lab CoPilot (explicitly set to biology subject!) */}
          <LiveAILabCoPilot
            simName="الجهاز المناعي والأجسام المضادة"
            subject="biology"
            currentParameters={{
              'المسار المناعي': MODE_LABELS[mode],
              'عدد الأجسام المضادة': `${displayedAntibodyCount} جزيء IgG (${displayedAntibodyCount * 2} ذراع Fab)`,
              'حالة الفيروس': isNeutralized ? 'مُحيَّد بالكامل' : 'نشط مهاجِم',
            }}
            liveHint={
              mode === 'adaptive'
                ? isNeutralized
                  ? 'أحسنت! أحاطت الأجسام المضادة بأشواك الفيروس ومنعته من الالتصاق بمستقبلات خلايا الجسم.'
                  : 'ارفع تركيز الأجسام المضادة إلى 8 جزيئات IgG على الأقل لتغطية أشواك الفيروس وتحييده تماماً.'
                : mode === 'innate'
                ? 'يتعرّف البلعم الكبير على الأنماط الجزيئية لمسببات الأمراض ويبتلعها فوراً عبر الأقدام الكاذبة.'
                : 'تحتفظ خلايا الذاكرة البائية والتائية بالبصمة الجزيئية للمُمرِض، فتمنح الجسم مناعة فردية طويلة الأمد.'
            }
          />

          {/* Working Lab Challenge Engine */}
          <LabChallengeEngine challenges={challenges} />
        </div>
      </div>
    </PageShell>
  );
};

export default ImmuneSystemSimulation;
