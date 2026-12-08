import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Mountain,
  Flame,
  Activity,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import EarthSciences3DScene from '@/components/earth/EarthSciences3DScene';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { ChallengeDef } from '@/components/simulations/LabChallengeEngine';

const INITIAL_MAGNITUDE = 6.2;
const INITIAL_MAGMA_TEMP = 1150;
const INITIAL_VOLCANO_PRESSURE = 420;
const INITIAL_SUBDUCTION_RATE = 7.2;
const INITIAL_DIP_ANGLE = 45;
const INITIAL_ROCK_HEAT_PRESSURE = 55;
const INITIAL_WEATHERING_RATE = 50;

const EarthSciencesSimulation: React.FC = () => {
  const navigate = useNavigate();
  const seismographRef = useRef<HTMLCanvasElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [simulationType, setSimulationType] = useState<'earthquake' | 'volcano' | 'plates' | 'rocks'>('earthquake');
  const [magnitude, setMagnitude] = useState(INITIAL_MAGNITUDE);
  const [magmaTemp, setMagmaTemp] = useState(INITIAL_MAGMA_TEMP);
  const [volcanoPressure, setVolcanoPressure] = useState(INITIAL_VOLCANO_PRESSURE);
  const [subductionRate, setSubductionRate] = useState(INITIAL_SUBDUCTION_RATE);
  const [dipAngle, setDipAngle] = useState(INITIAL_DIP_ANGLE);
  const [rockHeatPressure, setRockHeatPressure] = useState(INITIAL_ROCK_HEAT_PRESSURE);
  const [weatheringRate, setWeatheringRate] = useState(INITIAL_WEATHERING_RATE);

  const [time, setTime] = useState(0);
  const [showWaveforms, setShowWaveforms] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'front' | 'top' | 'cross-section' | 'hypocenter'>('front');
  const [presetTrigger, setPresetTrigger] = useState(0);

  // Keep latest state in a ref so LabChallengeEngine checkSuccess() stays fresh without resetting
  const paramsRef = useRef({
    simulationType,
    magnitude,
    magmaTemp,
    volcanoPressure,
    subductionRate,
    dipAngle,
    rockHeatPressure,
    weatheringRate,
    isPlaying,
  });

  paramsRef.current = {
    simulationType,
    magnitude,
    magmaTemp,
    volcanoPressure,
    subductionRate,
    dipAngle,
    rockHeatPressure,
    weatheringRate,
    isPlaying,
  };

  const earthChallenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'major-earthquake',
        title: 'تحدي زلزال مدمر (فوق 7.5 ريختر)',
        description:
          'ارفع قوة الزلزال إلى 7.5 درجة أو أكثر على مقياس ريختر، وراقب السعة اللوغاريتمية لموجات P و S واهتزاز المباني.',
        targetDescription: 'وضع الزلزال + شدة ريختر ≥ 7.5 درجة + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () =>
          paramsRef.current.simulationType === 'earthquake' &&
          paramsRef.current.magnitude >= 7.5 &&
          paramsRef.current.isPlaying,
      },
      {
        id: 'volcano-chamber',
        title: 'تحدي ثوران الصهارة عالي الضغط',
        description:
          'انتقل لوضع البركان وارفع الضغط الجوفي إلى 500 ميغاباسكال أو أكثر لمراقبة تسارع عمود الرماد والصهارة.',
        targetDescription: 'وضع البركان + الضغط الجوفي ≥ 500 ميغاباسكال + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () =>
          paramsRef.current.simulationType === 'volcano' &&
          paramsRef.current.volcanoPressure >= 500 &&
          paramsRef.current.isPlaying,
      },
      {
        id: 'subduction-zone',
        title: 'تحدي نطاق الانغراز التكتوني السريع',
        description:
          'استكشف غوص الصفيحة المحيطية تحت القارية واضبط معدل الانغراز على 9.0 سم/سنة أو أكثر.',
        targetDescription: 'وضع الصفائح التكتونية + معدل الانغراز ≥ 9.0 سم/سنة + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () =>
          paramsRef.current.simulationType === 'plates' &&
          paramsRef.current.subductionRate >= 9.0 &&
          paramsRef.current.isPlaying,
      },
      {
        id: 'rock-cycle-metamorphosis',
        title: 'تحدي التحول الصخري بالحرارة والضغط',
        description:
          'انتقل إلى وضع دورة الصخور وارفع الحرارة والضغط إلى 70% أو أكثر لتسريع تحول الصخور.',
        targetDescription: 'وضع دورة الصخور + الحرارة والضغط ≥ 70% + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () =>
          paramsRef.current.simulationType === 'rocks' &&
          paramsRef.current.rockHeatPressure >= 70 &&
          paramsRef.current.isPlaying,
      },
    ],
    []
  );

  // Animation Loop
  useEffect(() => {
    let animId: number;
    const update = () => {
      if (isPlaying) {
        setTime((prev) => prev + 0.03);
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  // Seismograph 2D live trace recorder with logarithmic Richter scaling & P/S wave separation
  useEffect(() => {
    const canvas = seismographRef.current;
    if (!canvas || simulationType !== 'earthquake') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Draw baseline & grid
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    // Logarithmic Richter amplitude (each +1 M scales amplitude significantly, clamped cleanly)
    const logAmp = Math.min(26, Math.max(2, Math.pow(10, (magnitude - 5.2) * 0.35) * 4.5));

    // P-wave arrival marker at ~22% width, S-wave arrival marker at ~50% width
    const pArrivalX = Math.floor(w * 0.22);
    const sArrivalX = Math.floor(w * 0.5);

    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(pArrivalX, 4);
    ctx.lineTo(pArrivalX, h - 4);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(sArrivalX, 4);
    ctx.lineTo(sArrivalX, h - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw trace segments: quiet background -> P-wave (high freq, lower amp) -> S-wave (lower freq, higher amp)
    for (let x = 0; x < w; x++) {
      let y = midY;
      let color = '#64748b';

      if (x < pArrivalX) {
        // Micro-seismic background noise
        y = midY + Math.sin(time * 10 + x * 0.3) * 1.1;
        color = '#64748b';
      } else if (x < sArrivalX) {
        // P-wave: faster, higher frequency, ~35% of S-wave amplitude
        const pEnv = Math.min(1, (x - pArrivalX) / 14);
        const phase = time * 24 + x * 0.45;
        y = midY + Math.sin(phase) * Math.cos(phase * 0.37) * logAmp * 0.38 * pEnv;
        color = '#eab308';
      } else {
        // S-wave + surface waves: larger amplitude, slower frequency, decaying envelope
        const sDist = x - sArrivalX;
        const sEnv = Math.min(1, sDist / 12) * Math.exp(-sDist / (w * 0.55));
        const phase = time * 14 + x * 0.22;
        y = midY + Math.sin(phase) * Math.cos(phase * 0.61) * logAmp * (0.45 + 0.55 * sEnv);
        color = magnitude >= 7.5 ? '#ef4444' : '#22c55e';
      }

      if (x > 0) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(x - 1, midY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
  }, [time, magnitude, simulationType]);

  // Derived seismic physics metrics: E = 10^(4.8 + 1.5 * M) Joules
  const energyJoules = Math.pow(10, 4.8 + 1.5 * magnitude);
  const energyTJ = (energyJoules / 1e12).toExponential(2);
  const pWaveSpeed = 6.2; // km/s
  const sWaveSpeed = 3.6; // km/s

  // Derived volcano metrics
  const ashColumnKm = (2.2 + (volcanoPressure / 700) * 12.5 + ((magmaTemp - 800) / 500) * 3.5).toFixed(1);
  const eruptionType =
    volcanoPressure >= 520 ? 'بليني عنيف' : volcanoPressure >= 320 ? 'طبقي متوسط' : 'طفحي هادئ';

  // Derived tectonic plates metrics
  const meltDepthKm = Math.round(75 + (dipAngle / 70) * 90);
  const plateState =
    subductionRate >= 9.0 ? 'انغراز سريع نشط' : subductionRate >= 5.0 ? 'انغراز محيطي نشط' : 'انغراز بطيء';

  // Derived rock cycle metrics
  const activeRockStage =
    rockHeatPressure >= 75
      ? 'انصهار وتبلور ناري'
      : rockHeatPressure >= 50
      ? 'تحول صخري نشط'
      : weatheringRate >= 60
      ? 'تجوية وترسيب'
      : 'توازن جيولوجي';
  const geologicalSpanMyr = Math.max(5, Math.round(140 - (rockHeatPressure + weatheringRate) * 0.55));

  const resetSimulation = () => {
    setTime(0);
    setMagnitude(INITIAL_MAGNITUDE);
    setMagmaTemp(INITIAL_MAGMA_TEMP);
    setVolcanoPressure(INITIAL_VOLCANO_PRESSURE);
    setSubductionRate(INITIAL_SUBDUCTION_RATE);
    setDipAngle(INITIAL_DIP_ANGLE);
    setRockHeatPressure(INITIAL_ROCK_HEAT_PRESSURE);
    setWeatheringRate(INITIAL_WEATHERING_RATE);
    setShowWaveforms(true);
  };

  const handleSelectPreset = (preset: 'front' | 'top' | 'cross-section' | 'hypocenter') => {
    setCameraPreset(preset);
    setPresetTrigger((prev) => prev + 1);
  };

  const hudMetrics =
    simulationType === 'earthquake'
      ? [
          {
            id: 'richter',
            label: 'شدة ريختر',
            value: `${magnitude.toFixed(1)} درجة`,
            status: (magnitude > 7.0 ? 'warning' : 'optimal') as 'warning' | 'optimal',
          },
          { id: 'energy', label: 'الطاقة المحررة', value: `${energyTJ} TJ`, status: 'normal' as const },
          { id: 'p-wave', label: 'سرعة موجات P', value: `${pWaveSpeed} كم/ث`, status: 'optimal' as const },
          { id: 's-wave', label: 'سرعة موجات S', value: `${sWaveSpeed} كم/ث`, status: 'normal' as const },
        ]
      : simulationType === 'volcano'
      ? [
          {
            id: 'magma-temp',
            label: 'حرارة الصهارة',
            value: `${magmaTemp} °C`,
            status: (magmaTemp >= 1150 ? 'warning' : 'normal') as 'warning' | 'normal',
          },
          {
            id: 'pressure',
            label: 'الضغط الجوفي',
            value: `${volcanoPressure} MPa`,
            status: (volcanoPressure >= 500 ? 'warning' : 'optimal') as 'warning' | 'optimal',
          },
          { id: 'eruption-type', label: 'نوع الثوران', value: eruptionType, status: 'normal' as const },
          { id: 'ash-column', label: 'ارتفاع عمود الرماد', value: `${ashColumnKm} كم`, status: 'warning' as const },
        ]
      : simulationType === 'plates'
      ? [
          {
            id: 'subduction-rate',
            label: 'معدل الانغراز',
            value: `${subductionRate.toFixed(1)} سم/سنة`,
            status: 'optimal' as const,
          },
          { id: 'dip-angle', label: 'زاوية الغوص', value: `${dipAngle}°`, status: 'normal' as const },
          { id: 'melt-depth', label: 'عمق الانصهار', value: `${meltDepthKm} كم`, status: 'warning' as const },
          { id: 'plate-state', label: 'حالة الصفيحة', value: plateState, status: 'optimal' as const },
        ]
      : [
          {
            id: 'rock-heat',
            label: 'الحرارة والضغط',
            value: `${rockHeatPressure}%`,
            status: (rockHeatPressure >= 70 ? 'warning' : 'optimal') as 'warning' | 'optimal',
          },
          {
            id: 'weathering',
            label: 'معدل التجوية',
            value: `${weatheringRate}%`,
            status: 'normal' as const,
          },
          { id: 'rock-stage', label: 'المرحلة النشطة', value: activeRockStage, status: 'optimal' as const },
          {
            id: 'geo-span',
            label: 'الزمن الجيولوجي',
            value: `${geologicalSpanMyr} مليون سنة`,
            status: 'normal' as const,
          },
        ];

  const copilotParameters: Record<string, string> =
    simulationType === 'earthquake'
      ? {
          النمط: 'الزلزال والموجات',
          'شدة ريختر': `${magnitude.toFixed(1)} درجة`,
          'الطاقة المحررة': `${energyTJ} TJ`,
          'سرعة موجات P': `${pWaveSpeed} كم/ث`,
          'سرعة موجات S': `${sWaveSpeed} كم/ث`,
        }
      : simulationType === 'volcano'
      ? {
          النمط: 'البركان والصهارة',
          'حرارة الصهارة': `${magmaTemp} °C`,
          'الضغط الجوفي': `${volcanoPressure} MPa`,
          'نوع الثوران': eruptionType,
          'عمود الرماد': `${ashColumnKm} كم`,
        }
      : simulationType === 'plates'
      ? {
          النمط: 'الصفائح التكتونية',
          'معدل الانغراز': `${subductionRate.toFixed(1)} سم/سنة`,
          'زاوية الغوص': `${dipAngle}°`,
          'عمق الانصهار': `${meltDepthKm} كم`,
        }
      : {
          النمط: 'دورة الصخور',
          'الحرارة والضغط': `${rockHeatPressure}%`,
          'معدل التجوية': `${weatheringRate}%`,
          'المرحلة النشطة': activeRockStage,
          'الزمن الجيولوجي': `${geologicalSpanMyr} مليون سنة`,
        };

  const copilotHint =
    simulationType === 'earthquake'
      ? `الموجات الأولية P تضاغطية تصل أولاً بسرعة ${pWaveSpeed} كم/ث، تليها موجات القص S الأبطأ (${sWaveSpeed} كم/ث) والأكبر سعةً على جهاز الرصد.`
      : simulationType === 'volcano'
      ? `عند حرارة ${magmaTemp} °C وضغط جوفي ${volcanoPressure} MPa، تندفع الصهارة عبر القناة البركانية ليرتفع عمود الرماد إلى نحو ${ashColumnKm} كم.`
      : simulationType === 'plates'
      ? `تغوص الصفيحة المحيطية الأكثر كثافة تحت القارية بزاوية ${dipAngle}° ومعدل ${subductionRate.toFixed(1)} سم/سنة، مما يولد انصهاراً على عمق ${meltDepthKm} كم.`
      : `تتحول الصخور النارية والرسوبية والمتحولة باستمرار عبر التجوية (${weatheringRate}%) والحرارة والضغط (${rockHeatPressure}%) خلال نحو ${geologicalSpanMyr} مليون سنة.`;

  return (
    <div dir="rtl" className="min-h-screen lg:h-screen lg:overflow-hidden bg-background text-foreground flex flex-col">
      {/* Responsive Header Bar */}
      <header className="min-h-16 shrink-0 px-3 py-2.5 sm:px-6 bg-card border-b border-border flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/scientific-simulations')}
            aria-label="العودة إلى المحاكاة العلمية"
            className="shrink-0 h-9 w-9 text-muted-foreground hover:text-foreground rounded-xl"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-lg font-bold text-foreground truncate">
                علوم الأرض والجيولوجيا التفاعلية 3D
              </h1>
              <Badge variant="outline" className="border-border text-muted-foreground text-xs shrink-0">
                جيوفيزياء ثلاثية الأبعاد
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground hidden sm:block">
              محاكاة تفاعلية لموجات الزلازل، حجرة الصهارة البركانية، حركة الصفائح، ودورة الصخور
            </p>
          </div>
        </div>

        {/* Camera Quick Presets */}
        <div className="flex flex-wrap items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border">
          {(
            [
              { id: 'front', label: 'أمامي' },
              { id: 'cross-section', label: 'مقطع' },
              { id: 'hypocenter', label: 'البؤرة' },
              { id: 'top', label: 'علوي' },
            ] as const
          ).map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={cameraPreset === item.id ? 'default' : 'ghost'}
              onClick={() => handleSelectPreset(item.id)}
              className="h-9 text-xs px-2.5 rounded-lg"
            >
              {item.label}
            </Button>
          ))}
        </div>
      </header>

      {/* Main Simulation Layout */}
      <div className="flex-1 min-h-0 relative flex flex-col lg:flex-row lg:overflow-hidden">
        {/* 3D Viewport */}
        <div className="flex-1 min-w-0 lg:h-[calc(100vh-4rem)] flex flex-col relative overflow-hidden">
          <div className="h-[52vh] min-h-[300px] lg:h-auto lg:flex-1 min-h-0 relative overflow-hidden">
            <EarthSciences3DScene
              simulationType={simulationType}
              magnitude={magnitude}
              magmaTemp={magmaTemp}
              volcanoPressure={volcanoPressure}
              subductionRate={subductionRate}
              dipAngle={dipAngle}
              rockHeatPressure={rockHeatPressure}
              weatheringRate={weatheringRate}
              time={time}
              isPlaying={isPlaying}
              showWaveforms={showWaveforms}
              cutawayView={true}
              cameraPreset={cameraPreset}
              presetTrigger={presetTrigger}
            />
          </div>

          {/* CyberLabHUD Physical Telemetry */}
          <div className="shrink-0 p-2.5 sm:p-3 bg-card border-t border-border">
            <CyberLabHUD title="مؤشرات الرصد الجيوفيزيائي" metrics={hudMetrics} />
          </div>
        </div>

        {/* Sidebar Controls and Lab Instruments */}
        <aside className="w-full lg:w-96 lg:h-[calc(100vh-4rem)] shrink-0 bg-card border-t lg:border-t-0 lg:border-r border-border p-4 space-y-4 overflow-y-auto">
          {/* Simulation Type Tabs */}
          <div>
            <label className="text-xs font-bold text-foreground mb-2 block">الظاهرة الجيولوجية:</label>
            <Tabs
              value={simulationType}
              onValueChange={(v) => {
                setSimulationType(v as 'earthquake' | 'volcano' | 'plates' | 'rocks');
                setTime(0);
              }}
              className="w-full"
            >
              <TabsList className="grid grid-cols-2 gap-1 bg-muted border border-border p-1 rounded-xl h-auto">
                <TabsTrigger value="earthquake" className="text-xs py-2 gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  الزلزال والموجات
                </TabsTrigger>
                <TabsTrigger value="volcano" className="text-xs py-2 gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  البركان والصهارة
                </TabsTrigger>
                <TabsTrigger value="plates" className="text-xs py-2 gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  الصفائح التكتونية
                </TabsTrigger>
                <TabsTrigger value="rocks" className="text-xs py-2 gap-1.5">
                  <Mountain className="w-3.5 h-3.5" />
                  دورة الصخور
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Interactive Parameters Panel */}
          <div className="p-3.5 rounded-2xl bg-background border border-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">محاكي الحركة الجيوفيزيائية</span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="h-9 px-3 rounded-lg text-xs flex items-center gap-1.5"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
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

            {/* Earthquake Controls */}
            {simulationType === 'earthquake' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>قوة الزلزال (مقياس ريختر):</span>
                    <span className="text-foreground font-bold">{magnitude.toFixed(1)} درجة</span>
                  </div>
                  <Slider
                    value={[magnitude]}
                    min={3.0}
                    max={9.0}
                    step={0.1}
                    onValueChange={([v]) => setMagnitude(v)}
                    className="py-1"
                  />
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
                    <span>جهاز رصد الزلازل (لوغاريتمي):</span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-foreground">موجة P</span>
                      <span className="text-muted-foreground">•</span>
                      <span className="font-semibold text-foreground">موجة S</span>
                    </div>
                  </div>
                  <div data-preserve-dark className="rounded-xl overflow-hidden border border-border">
                    <canvas
                      ref={seismographRef}
                      width={320}
                      height={72}
                      className="w-full h-18 bg-slate-950 block"
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <Button
                    size="sm"
                    variant={showWaveforms ? 'default' : 'outline'}
                    onClick={() => setShowWaveforms(!showWaveforms)}
                    className="w-full text-xs h-9 rounded-lg"
                  >
                    {showWaveforms ? 'إخفاء جبهات الموجات P و S' : 'إظهار جبهات الموجات P و S'}
                  </Button>
                </div>
              </>
            )}

            {/* Volcano Controls */}
            {simulationType === 'volcano' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>درجة حرارة الصهارة:</span>
                    <span className="text-foreground font-bold">{magmaTemp} °C</span>
                  </div>
                  <Slider
                    value={[magmaTemp]}
                    min={800}
                    max={1300}
                    step={10}
                    onValueChange={([v]) => setMagmaTemp(v)}
                    className="py-1"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>الضغط الجوفي في الغرفة:</span>
                    <span className="text-foreground font-bold">{volcanoPressure} MPa</span>
                  </div>
                  <Slider
                    value={[volcanoPressure]}
                    min={150}
                    max={700}
                    step={10}
                    onValueChange={([v]) => setVolcanoPressure(v)}
                    className="py-1"
                  />
                </div>
              </div>
            )}

            {/* Tectonic Plates Controls */}
            {simulationType === 'plates' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>معدل انغراز الصفيحة:</span>
                    <span className="text-foreground font-bold">{subductionRate.toFixed(1)} سم/سنة</span>
                  </div>
                  <Slider
                    value={[subductionRate]}
                    min={2.0}
                    max={12.0}
                    step={0.2}
                    onValueChange={([v]) => setSubductionRate(v)}
                    className="py-1"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>زاوية الغوص التكتوني:</span>
                    <span className="text-foreground font-bold">{dipAngle}°</span>
                  </div>
                  <Slider
                    value={[dipAngle]}
                    min={20}
                    max={70}
                    step={1}
                    onValueChange={([v]) => setDipAngle(v)}
                    className="py-1"
                  />
                </div>
              </div>
            )}

            {/* Rock Cycle Controls */}
            {simulationType === 'rocks' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>الحرارة والضغط الجوفي:</span>
                    <span className="text-foreground font-bold">{rockHeatPressure}%</span>
                  </div>
                  <Slider
                    value={[rockHeatPressure]}
                    min={10}
                    max={100}
                    step={5}
                    onValueChange={([v]) => setRockHeatPressure(v)}
                    className="py-1"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>معدل التجوية والتعرية:</span>
                    <span className="text-foreground font-bold">{weatheringRate}%</span>
                  </div>
                  <Slider
                    value={[weatheringRate]}
                    min={10}
                    max={100}
                    step={5}
                    onValueChange={([v]) => setWeatheringRate(v)}
                    className="py-1"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Live AI Lab CoPilot */}
          <LiveAILabCoPilot
            simName="علوم الأرض والجيولوجيا"
            currentParameters={copilotParameters}
            liveHint={copilotHint}
          />

          {/* Lab Challenge Engine */}
          <LabChallengeEngine
            challenges={earthChallenges}
            currentParams={{
              simulationType,
              magnitude,
              magmaTemp,
              volcanoPressure,
              subductionRate,
              dipAngle,
              rockHeatPressure,
              weatheringRate,
              showWaveforms,
            }}
          />
        </aside>
      </div>
    </div>
  );
};

export default EarthSciencesSimulation;
