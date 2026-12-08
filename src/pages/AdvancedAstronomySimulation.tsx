import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Moon,
  Sun,
  Orbit,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import AstronomyChamber3D, {
  computeAstronomyState,
  type AstronomySimulationType,
  type AstronomyCameraPreset,
} from '@/components/astronomy/AstronomyChamber3D';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { type ChallengeDef } from '@/components/simulations/LabChallengeEngine';

const SIMULATION_LABELS: Record<AstronomySimulationType, string> = {
  solar: 'كسوف الشمس',
  lunar: 'خسوف القمر',
  phases: 'أطوار القمر',
  orbits: 'المدارات الفلكية',
};

const AdvancedAstronomySimulation: React.FC = () => {
  const navigate = useNavigate();

  const [isPlaying, setIsPlaying] = useState(true);
  const [simulationType, setSimulationType] = useState<AstronomySimulationType>('solar');
  const [timeSpeed, setTimeSpeed] = useState(1);
  const [time, setTime] = useState(0);
  const [sunIntensity, setSunIntensity] = useState(1.0);
  const [showShadows, setShowShadows] = useState(true);
  const [showOrbits, setShowOrbits] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<AstronomyCameraPreset>('system');

  // Animation frame timer
  useEffect(() => {
    let animId: number;
    const update = () => {
      if (isPlaying) {
        setTime((prev) => prev + 0.015 * timeSpeed);
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, timeSpeed]);

  // Shared physical & geometric calculations synced with 3D scene
  const astroState = useMemo(
    () => computeAstronomyState(simulationType, time),
    [simulationType, time]
  );

  const { isSolarTotality, isLunarEclipsed, alignmentDegree, moonPhaseName, umbraDiameterKm } =
    astroState;

  const formattedAlignment = alignmentDegree.toFixed(1);

  // Keep latest state in a ref so LabChallengeEngine's checkSuccess() reads live values
  // without recreating the challenges array on every animation frame
  const challengeStateRef = useRef({
    simulationType,
    isSolarTotality,
    isLunarEclipsed,
    showShadows,
    sunIntensity,
  });
  challengeStateRef.current = {
    simulationType,
    isSolarTotality,
    isLunarEclipsed,
    showShadows,
    sunIntensity,
  };

  const astronomyChallenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'solar-totality',
        title: 'تحدي الكسوف الكلي للشمس',
        description:
          'اضبط المحاكاة على وضع كسوف الشمس وراقب القمر حتى يمر مباشرة بين الشمس والأرض ليلامس مخروط الظل التام سطح الأرض وتظهر ظاهرة خاتم الماس.',
        targetDescription: 'تفعيل وضع كسوف الشمس وتحقيق الكسوف الكلي (زاوية المحاذاة ≥ 170°)',
        durationSeconds: 60,
        requiredHoldSeconds: 1.5,
        points: 500,
        checkSuccess: () =>
          challengeStateRef.current.simulationType === 'solar' &&
          challengeStateRef.current.isSolarTotality,
      },
      {
        id: 'blood-moon',
        title: 'تحدي القمر الدموي والخسوف الكلي',
        description:
          'انتقل إلى وضع خسوف القمر ودع القمر يدخل بالكامل في مخروط ظل الأرض التام ليتحول لونه إلى الأحمر النحاسي بفعل تشتت رايلي.',
        targetDescription: 'تفعيل وضع خسوف القمر ودخول القمر في ظل الأرض (زاوية المحاذاة ≥ 168°)',
        durationSeconds: 60,
        requiredHoldSeconds: 1.5,
        points: 500,
        checkSuccess: () =>
          challengeStateRef.current.simulationType === 'lunar' &&
          challengeStateRef.current.isLunarEclipsed,
      },
      {
        id: 'shadow-cone-analysis',
        title: 'تحدي تحليل مخاريط الظل التام وشبه الظل',
        description:
          'فعّل عرض مخاريط الظل ثلاثية الأبعاد وارفع شدة سطوع الشمس لمعاينة الفارق الهندسي بين مخروط الظل التام ومخروط شبه الظل.',
        targetDescription: 'إظهار مخاريط الظل ورفع شدة سطوع الهالة الشمسية إلى 120% أو أكثر',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 400,
        checkSuccess: () =>
          challengeStateRef.current.showShadows && challengeStateRef.current.sunIntensity >= 1.2,
      },
    ],
    []
  );

  const resetSimulation = () => {
    setTime(0);
    setTimeSpeed(1);
    setSunIntensity(1.0);
    setShowShadows(true);
    setShowOrbits(true);
  };

  const observationStatus = isSolarTotality
    ? 'كسوف كلي'
    : isLunarEclipsed
      ? 'خسوف كلي'
      : simulationType === 'phases'
        ? moonPhaseName
        : 'عبور مداري اعتيادي';

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Responsive Header Bar */}
      <header className="min-h-16 px-3 sm:px-6 py-2.5 bg-card border-b border-border flex flex-wrap items-center justify-between gap-2.5 z-20">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/scientific-simulations')}
            aria-label="العودة إلى المحاكاة العلمية"
            title="العودة إلى المحاكاة العلمية"
            className="h-10 w-10 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-lg font-extrabold text-foreground leading-snug">
                الفلك المتقدم: الكسوف والخسوف وأطوار القمر
              </h1>
              <Badge
                variant="outline"
                className="border-primary/40 text-primary text-xs bg-primary/10 shrink-0"
              >
                محاكاة ثلاثية الأبعاد
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground hidden sm:block mt-0.5">
              محاكاة ثلاثية الأبعاد لهندسة مخاريط الظل التام وشبه الظل ومسارات الأجرام السماوية
            </p>
          </div>
        </div>

        {/* Camera Quick Presets */}
        <div
          role="group"
          aria-label="زوايا الكاميرا"
          className="flex flex-wrap items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border w-full sm:w-auto justify-between sm:justify-start"
        >
          {(
            [
              { id: 'system', label: 'المنظومة' },
              { id: 'earth', label: 'الأرض' },
              { id: 'moon', label: 'القمر' },
              { id: 'top', label: 'علوي' },
            ] as const
          ).map((preset) => (
            <Button
              key={preset.id}
              size="sm"
              variant={cameraPreset === preset.id ? 'default' : 'ghost'}
              onClick={() => setCameraPreset(preset.id)}
              className="h-9 flex-1 sm:flex-initial text-xs px-3 rounded-lg"
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </header>

      {/* Main Simulation Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* 3D Canvas Scene & Live HUD Column */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="w-full h-[50vh] sm:h-[55vh] lg:flex-1 relative overflow-hidden">
            <AstronomyChamber3D
              simulationType={simulationType}
              time={time}
              showShadows={showShadows}
              showOrbits={showOrbits}
              sunIntensity={sunIntensity}
              cameraPreset={cameraPreset}
            />
          </div>

          {/* Live Metrics HUD */}
          <div className="p-3 sm:p-4 bg-background border-t border-border">
            <CyberLabHUD
              title="مؤشرات الرصد الفلكي والهندسي"
              showWaveform={false}
              metrics={[
                {
                  id: 'alignment',
                  label: 'زاوية المحاذاة',
                  value: `${formattedAlignment}°`,
                  status: alignmentDegree > 170 ? 'optimal' : 'normal',
                },
                {
                  id: 'umbra',
                  label: 'قطر الظل التام',
                  value: `${umbraDiameterKm}`,
                  unit: 'كم',
                  status: umbraDiameterKm > 0 ? 'optimal' : 'normal',
                },
                {
                  id: 'intensity',
                  label: 'شدة إضاءة الشمس',
                  value: `${(sunIntensity * 100).toFixed(0)}%`,
                  status: 'normal',
                },
                {
                  id: 'status',
                  label: simulationType === 'phases' ? 'الطور القمري' : 'حالة الرصد',
                  value: observationStatus,
                  status: isSolarTotality || isLunarEclipsed ? 'warning' : 'normal',
                },
              ]}
            />
          </div>
        </div>

        {/* Controls, CoPilot & Challenges Sidebar */}
        <aside className="w-full lg:w-96 bg-card border-t lg:border-t-0 lg:border-r border-border p-4 space-y-4 lg:overflow-y-auto lg:max-h-[calc(100vh-4rem)]">
          {/* Mode Switcher Tabs */}
          <div>
            <label className="text-xs font-bold text-foreground mb-2 block">
              نوع الظاهرة الفلكية:
            </label>
            <Tabs
              value={simulationType}
              onValueChange={(v) => {
                setSimulationType(v as AstronomySimulationType);
                setTime(0);
              }}
              className="w-full"
            >
              <TabsList className="grid grid-cols-3 bg-muted border border-border p-1 rounded-xl h-auto">
                <TabsTrigger
                  value="solar"
                  className="text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Sun className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span>كسوف الشمس</span>
                </TabsTrigger>
                <TabsTrigger
                  value="lunar"
                  className="text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Moon className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span>خسوف القمر</span>
                </TabsTrigger>
                <TabsTrigger
                  value="phases"
                  className="text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Orbit className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span>أطوار القمر</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Playback & Environment Controls */}
          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">محاكي الزمن المداري</span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="h-9 px-3 rounded-lg border-border bg-card text-foreground text-xs flex items-center gap-1.5"
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-primary" />
                  )}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={resetSimulation}
                  aria-label="إعادة ضبط المحاكاة"
                  title="إعادة ضبط المحاكاة"
                  className="h-9 w-9 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Speed slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>سرعة المحاكاة الزمنية:</span>
                <span className="text-primary font-bold">{timeSpeed.toFixed(1)}×</span>
              </div>
              <Slider
                value={[timeSpeed]}
                min={0.2}
                max={3}
                step={0.1}
                onValueChange={([v]) => setTimeSpeed(v)}
                className="py-1"
              />
            </div>

            {/* Sun Intensity */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>شدة سطوع الهالة الشمسية:</span>
                <span className="text-primary font-bold">{(sunIntensity * 100).toFixed(0)}%</span>
              </div>
              <Slider
                value={[sunIntensity]}
                min={0.5}
                max={2.0}
                step={0.1}
                onValueChange={([v]) => setSunIntensity(v)}
                className="py-1"
              />
            </div>

            {/* Visual Toggles */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                size="sm"
                variant={showShadows ? 'default' : 'outline'}
                onClick={() => setShowShadows(!showShadows)}
                className="text-xs h-9 rounded-lg"
              >
                {showShadows ? '✓ مخاريط الظل' : 'مخاريط الظل'}
              </Button>
              <Button
                size="sm"
                variant={showOrbits ? 'default' : 'outline'}
                onClick={() => setShowOrbits(!showOrbits)}
                className="text-xs h-9 rounded-lg"
              >
                {showOrbits ? '✓ المسار المداري' : 'المسار المداري'}
              </Button>
            </div>
          </div>

          {/* Live AI Lab CoPilot */}
          <LiveAILabCoPilot
            simName="الفلك المتقدم: الكسوف والخسوف"
            currentParameters={{
              'الظاهرة': SIMULATION_LABELS[simulationType],
              'زاوية المحاذاة': `${formattedAlignment}°`,
              'الطور القمري': moonPhaseName,
              'الكسوف الكلي': isSolarTotality ? 'نشط' : 'غير نشط',
              'الخسوف القمري': isLunarEclipsed ? 'نشط (القمر الدموي)' : 'غير نشط',
              'قطر الظل التام': `${umbraDiameterKm} كم`,
            }}
            liveHint={
              isSolarTotality
                ? 'يحدث الكسوف الكلي عندما يحجب القمر قرص الشمس تماماً، فتظهر الهالة الشمسية وظاهرة خاتم الماس.'
                : isLunarEclipsed
                  ? 'يتحول القمر إلى اللون الأحمر النحاسي بسبب تشتت رايلي، حيث ينكسر الضوء الأحمر عبر الغلاف الجوي للأرض ليصل إلى القمر.'
                  : simulationType === 'phases'
                    ? `الطور القمري الحالي هو «${moonPhaseName}» بزاوية استطالة ${formattedAlignment}° بين الشمس والأرض والقمر.`
                    : 'راقب المسارات المدارية وكيف يؤدي ميلان مدار القمر بنحو 5 درجات إلى عدم حدوث الكسوف والخسوف في كل شهر.'
            }
          />

          {/* Lab Challenge Engine */}
          <LabChallengeEngine challenges={astronomyChallenges} />
        </aside>
      </div>
    </div>
  );
};

export default AdvancedAstronomySimulation;
