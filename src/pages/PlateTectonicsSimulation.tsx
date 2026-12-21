import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Globe2,
  Compass,
  Layers,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  ZoomIn,
  ZoomOut,
  Flame,
  Activity,
  Award,
  Eye,
  Tag,
  Sparkles,
  Mountain,
  ArrowUpRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { toast } from 'sonner';
import { labSound } from '@/utils/labAudio';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { type Challenge } from '@/components/simulations/LabChallengeEngine';
import { PlateTectonicsGlobe3D } from '@/components/earth/PlateTectonicsGlobe3D';
import { TectonicsDeductionLab, TectonicsQuiz } from '@/components/earth/TectonicsDeductionLab';
import {
  TECTONIC_PLATES,
  GLOBAL_PLATE_BOUNDARIES,
  GLOBE_CAMERA_PRESETS,
  type TectonicPlateSpec,
  type BoundaryKind,
  type CameraHotspotPreset,
} from '@/data/plate-tectonics-data';

type MainTab = 'globe' | 'boundary' | 'deduction' | 'quiz';

const BOUNDARY_META: Record<
  BoundaryKind,
  {
    labelAr: string;
    shortAr: string;
    exampleAr: string;
    colorCls: string;
    mechanismAr: string;
  }
> = {
  divergent: {
    labelAr: 'حد متباعد (بناء قشرة محيطية جديدة)',
    shortAr: 'متباعد (بنائي)',
    exampleAr: 'البحر الأحمر وظهر المحيط الأطلسي',
    colorCls: 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-300',
    mechanismAr:
      'تصعد تيارات الحمل الحراري من الستار العلوي فتدفع الصفيحتين للتباعد، وتتدفق الماغما البازلتية لتبني قشرة محيطية فتية متماثلة مغناطيسياً على الجانبين.',
  },
  convergent_subduction: {
    labelAr: 'حد تقاربي اندساسي (خندق وقوس بركاني)',
    shortAr: 'تقاربي اندساسي',
    exampleAr: 'اندساس نازكا تحت أمريكا الجنوبية (جبال الأنديز)',
    colorCls: 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300',
    mechanismAr:
      'تغوص الصفيحة المحيطية الأعلى كثافة (≈ 3.0 غ/سم³) تحت الصفيحة الأقل كثافة على طول نطاق واداتي-بينيوف الزلزالي، وتتحرر المياه عند عمق 100–150 كم خافضةً درجة انصهار الستار فتثور الأقواس البركانية.',
  },
  convergent_collision: {
    labelAr: 'حد تقاربي تصادمي قاري (سلاسل جبلية التوائية)',
    shortAr: 'تصادمي قاري',
    exampleAr: 'جبال الهيمالايا وجبال زاغروس وطوروس',
    colorCls: 'border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300',
    mechanismAr:
      'عندما تتلاقى صفيحتان قاريتان خفيفتان (≈ 2.7 غ/سم³)، تمنع قوى الطفو كلاً منهما من الغوص في الستار الكثيف، فتنضغط الطبقات الصخرية وتلتوي صعوداً مشكّلةً أعلى السلاسل الجبلية وجذوراً قشرية سميكة.',
  },
  transform: {
    labelAr: 'حد تحويلي انزلاقي (صدع مضربي جانبي)',
    shortAr: 'تحويلي انزلاقي',
    exampleAr: 'صدع البحر الميت ووادي عربة والأردن · صدع سان أندرياس',
    colorCls: 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300',
    mechanismAr:
      'تنزلق الصفيحتان أفقياً بمحاذاة بعضهما دون بناء أو استهلاك للقشرة؛ يتراكم الإجهاد المرن عند مناطق القفل الصخري ثم يتحرر فجأة على هيئة زلازل ضحلة قوية دون نشاط بركاني يُذكر.',
  },
};

const PlateTectonicsSimulation: React.FC = () => {
  const navigate = useNavigate();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<MainTab>('globe');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // 3D Globe State
  const [selectedPlateId, setSelectedPlateId] = useState<TectonicPlateSpec['id']>('arabian');
  const [autoZoomSplit, setAutoZoomSplit] = useState<boolean>(true);
  const [manualSplitPct, setManualSplitPct] = useState<number>(0);
  const [effectiveSplitPct, setEffectiveSplitPct] = useState<number>(0);
  const [geologicalTimeMyr, setGeologicalTimeMyr] = useState<number>(0); // -200 .. +50 Myr
  const [animateDrift, setAnimateDrift] = useState<boolean>(true);
  const [driftSpeedMultiplier, setDriftSpeedMultiplier] = useState<number>(1);
  const [showVelocityVectors, setShowVelocityVectors] = useState<boolean>(true);
  const [showBoundaryArcs, setShowBoundaryArcs] = useState<boolean>(true);
  const [showPlateTint, setShowPlateTint] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showInteriorCutaway, setShowInteriorCutaway] = useState<boolean>(false);
  const [activeHotspot, setActiveHotspot] = useState<CameraHotspotPreset | null>(
    GLOBE_CAMERA_PRESETS[0]
  );
  const [zoomCommand, setZoomCommand] = useState<{ id: number; delta: number } | null>(null);
  const [selectedBoundaryArcId, setSelectedBoundaryArcId] = useState<string>(
    GLOBAL_PLATE_BOUNDARIES[0].id
  );

  // 3D Boundary Cross-Section State
  const [boundaryKind, setBoundaryKind] = useState<BoundaryKind>('convergent_subduction');
  const [plateSpeedCmYr, setPlateSpeedCmYr] = useState<number>(6.5);
  const [slabDensityGcm3, setSlabDensityGcm3] = useState<number>(3.02);
  const [faultFrictionPct, setFaultFrictionPct] = useState<number>(55);

  const selectedPlate = useMemo(
    () => TECTONIC_PLATES.find((p) => p.id === selectedPlateId) ?? TECTONIC_PLATES[0],
    [selectedPlateId]
  );

  const selectedBoundaryArc = useMemo(
    () =>
      GLOBAL_PLATE_BOUNDARIES.find((b) => b.id === selectedBoundaryArcId) ??
      GLOBAL_PLATE_BOUNDARIES[0],
    [selectedBoundaryArcId]
  );

  // Derived Geophysical Metrics for the 3D Boundary Cross-Section Lab
  const boundaryPhysics = useMemo(() => {
    const canSubduct = boundaryKind === 'convergent_subduction' && slabDensityGcm3 >= 2.9;
    const dipAngleDeg =
      boundaryKind === 'convergent_subduction'
        ? canSubduct
          ? Math.round(22 + (slabDensityGcm3 - 2.9) * 165)
          : 8
        : 0;

    const maxQuakeDepthKm =
      boundaryKind === 'convergent_subduction'
        ? canSubduct
          ? Math.round(180 + (slabDensityGcm3 - 2.9) * 1950)
          : 55
        : boundaryKind === 'convergent_collision'
        ? 75
        : boundaryKind === 'transform'
        ? 25
        : 15;

    const baseMw =
      boundaryKind === 'convergent_subduction'
        ? canSubduct
          ? 7.8
          : 6.9
        : boundaryKind === 'convergent_collision'
        ? 7.4
        : boundaryKind === 'transform'
        ? 6.8
        : 5.4;

    const expectedMw = Number(
      Math.min(
        9.4,
        baseMw + (faultFrictionPct - 50) * 0.015 + (plateSpeedCmYr - 5) * 0.06
      ).toFixed(1)
    );

    const volcanismStatusAr =
      boundaryKind === 'divergent'
        ? 'نشط مستمر (بازلت ثوليتي MORB على محور الخسف)'
        : boundaryKind === 'convergent_subduction'
        ? canSubduct
          ? 'نشط جداً (قوس بركاني أنديزيتي نتيجة انصهار الستار بالماء)'
          : 'متوقف! كثافة الصفيحة منخفضة (< 2.90) فتطفو بدلاً من الغوص العميق'
        : boundaryKind === 'convergent_collision'
        ? 'نادر سطحياً (سماكة القشرة ~70 كم تحبس الصهارة في الأعماق)'
        : 'معدوم تقريباً (انزلاق أفقي لا يفتح الستار ولا يغوص فيه)';

    const crustRateKmPerMyr = Number((plateSpeedCmYr * 10).toFixed(0));

    return {
      canSubduct,
      dipAngleDeg,
      maxQuakeDepthKm,
      expectedMw,
      volcanismStatusAr,
      crustRateKmPerMyr,
    };
  }, [boundaryKind, slabDensityGcm3, faultFrictionPct, plateSpeedCmYr]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    labSound.setMuted(!next);
    toast.info(next ? 'تم تفعيل المؤثرات الصوتية للمختبر' : 'تم كتم المؤثرات الصوتية');
  };

  const handleResetGlobe = () => {
    labSound.click();
    setAutoZoomSplit(true);
    setManualSplitPct(0);
    setGeologicalTimeMyr(0);
    setAnimateDrift(true);
    setDriftSpeedMultiplier(1);
    setShowInteriorCutaway(false);
    setShowVelocityVectors(true);
    setShowBoundaryArcs(true);
    setShowPlateTint(true);
    setActiveHotspot({ ...GLOBE_CAMERA_PRESETS[0] });
    toast.success('أُعيد ضبط كوكب الأرض إلى العصر الحالي والمدار الكامل');
  };

  const handleZoomStep = (delta: number) => {
    labSound.click();
    setZoomCommand({ id: Date.now() + Math.random(), delta });
  };

  const handleHotspotSelect = (preset: CameraHotspotPreset) => {
    labSound.click();
    setSelectedPlateId(preset.plateId);
    setActiveHotspot({ ...preset });
  };

  const handleExportCSV = () => {
    labSound.click();
    const headers = [
      'Plate_ID',
      'Plate_Name_EN',
      'Crust_Type',
      'Density_g_cm3',
      'Thickness_km',
      'Velocity_cm_yr',
      'Direction',
      'Euler_Lat',
      'Euler_Lon',
      'Omega_deg_Myr',
    ];
    const rows = TECTONIC_PLATES.map((p) => [
      p.id,
      `"${p.nameEn}"`,
      `"${p.crustType}"`,
      p.avgDensityGcm3,
      p.thicknessKm,
      p.speedCmPerYr,
      `"${p.directionAr}"`,
      p.eulerPole.lat,
      p.eulerPole.lon,
      p.eulerPole.degPerMyr,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plate-tectonics-telemetry-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('تم تصدير جدول القياسات الحركية للصفائح التكتونية (CSV)');
  };

  // CyberLabHUD metrics
  const hudMetrics = useMemo(() => {
    if (activeTab === 'boundary') {
      return [
        {
          id: 'b_speed',
          label: 'سرعة الصفيحة النسبية',
          value: plateSpeedCmYr,
          unit: 'سم/سنة',
          color: 'text-cyan-400',
          progressPercent: (plateSpeedCmYr / 14) * 100,
        },
        {
          id: 'b_density',
          label: 'كثافة اللوح الصخري',
          value: slabDensityGcm3.toFixed(2),
          unit: 'g/cm³',
          color: boundaryPhysics.canSubduct ? 'text-rose-400' : 'text-amber-400',
          progressPercent: ((slabDensityGcm3 - 2.65) / 0.5) * 100,
        },
        {
          id: 'b_depth',
          label: 'أقصى عمق لبؤر الزلازل',
          value: boundaryPhysics.maxQuakeDepthKm,
          unit: 'كم',
          color: 'text-emerald-400',
          progressPercent: Math.min(100, (boundaryPhysics.maxQuakeDepthKm / 660) * 100),
        },
        {
          id: 'b_mw',
          label: 'العزم الزلزالي المتوقع',
          value: boundaryPhysics.expectedMw,
          unit: 'Mw',
          color: boundaryPhysics.expectedMw >= 8 ? 'text-rose-400' : 'text-amber-300',
          progressPercent: ((boundaryPhysics.expectedMw - 4.5) / 5) * 100,
        },
      ];
    }

    return [
      {
        id: 'split_pct',
        label: 'تفكك الصفائح بالتقريب',
        value: effectiveSplitPct,
        unit: '%',
        color: effectiveSplitPct >= 50 ? 'text-emerald-400' : 'text-sky-400',
        progressPercent: effectiveSplitPct,
      },
      {
        id: 'plate_v',
        label: 'سرعة الصفيحة المختارة',
        value: selectedPlate.speedCmPerYr,
        unit: 'سم/سنة',
        color: 'text-amber-400',
        progressPercent: (selectedPlate.speedCmPerYr / 10) * 100,
      },
      {
        id: 'euler_w',
        label: 'السرعة الزاوية حول قطب أويلر',
        value: selectedPlate.eulerPole.degPerMyr,
        unit: '°/Myr',
        color: 'text-cyan-400',
        progressPercent: Math.min(100, (selectedPlate.eulerPole.degPerMyr / 1.2) * 100),
      },
      {
        id: 'geo_time',
        label: 'الزمن الجيولوجي المحاكى',
        value: geologicalTimeMyr,
        unit: 'Myr',
        color: 'text-fuchsia-400',
        progressPercent: ((geologicalTimeMyr + 200) / 250) * 100,
      },
    ];
  }, [
    activeTab,
    plateSpeedCmYr,
    slabDensityGcm3,
    boundaryPhysics,
    effectiveSplitPct,
    selectedPlate,
    geologicalTimeMyr,
  ]);

  // Interactive Inquiry Challenges
  const challenges: Challenge[] = useMemo(
    () => [
      {
        id: 'zoom-arabia-split',
        title: 'استكشاف تفكك الصفيحة العربية بالتقريب',
        description:
          'قرّب الكاميرا من كوكب الأرض (Zoom-In) حتى تتفكك القشرة الأرضية بنسبة ≥ 65% واختر الصفيحة العربية لمراقبة انفتاح البحر الأحمر وانزلاق صدع الأردن.',
        targetDescription: 'تفكيك ≥ 65% + اختيار الصفيحة العربية',
        durationSeconds: 75,
        requiredHoldSeconds: 2,
        points: 150,
        checkSuccess: () =>
          activeTab === 'globe' && effectiveSplitPct >= 65 && selectedPlateId === 'arabian',
      },
      {
        id: 'pangaea-rewind',
        title: 'إعادة تجميع القارة العظمى بانجيا',
        description:
          'استخدم آلة الزمن الجيولوجي للعودة بالزمن إلى ≤ -150 مليون سنة لمشاهدة انغلاق المحيط الأطلسي وتقارب أمريكا الجنوبية من إفريقيا.',
        targetDescription: 'الزمن الجيولوجي ≤ -150 Myr',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 150,
        checkSuccess: () => activeTab === 'globe' && geologicalTimeMyr <= -150,
      },
      {
        id: 'subduction-density-threshold',
        title: 'برهان شرط الكثافة للاندساس المحيطي',
        description:
          'افتح «مختبر المقاطع الحدودية 3D»، اختر الحد التقاربي الاندساسي، وارفع كثافة اللوح المحيطي إلى ≥ 3.00 g/cm³ لتفعيل الغوص العميق والقوس البركاني.',
        targetDescription: 'حد اندساسي + كثافة لوح ≥ 3.00 g/cm³',
        durationSeconds: 90,
        requiredHoldSeconds: 2,
        points: 200,
        checkSuccess: () =>
          activeTab === 'boundary' &&
          boundaryKind === 'convergent_subduction' &&
          slabDensityGcm3 >= 3.0,
      },
    ],
    [activeTab, effectiveSplitPct, selectedPlateId, geologicalTimeMyr, boundaryKind, slabDensityGcm3]
  );

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-950 text-slate-100 relative overflow-x-hidden selection:bg-emerald-500/30"
    >
      <SEO
        title="مختبر نظرية الصفائح التكتونية وكوكب الأرض ثلاثي الأبعاد"
        description="محاكاة علمية استنتاجية ثلاثية الأبعاد لنظرية الصفائح التكتونية: قرّب نحو كوكب الأرض لتتفكك القشرة إلى صفائح متحركة، واستكشف صدع البحر الميت وتوسع المحيطات."
      />
      <StarField />
      <Navbar />

      <main className="relative z-10 container mx-auto px-3 sm:px-6 pt-24 pb-28 max-w-[1440px]">
        {/* Top Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 rounded-2xl border border-slate-800/90 bg-slate-900/85 backdrop-blur-md p-4 sm:p-5 shadow-xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-bold">
                <Globe2 className="w-3.5 h-3.5 ml-1" />
                علوم الأرض والفيزياء الجيولوجية · 3D Pro
              </Badge>
              <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 font-bold">
                <Sparkles className="w-3.5 h-3.5 ml-1" />
                تقريب ذكي يفكك الكوكب لصفائح + مختبر استنتاجي
              </Badge>
            </div>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight text-slate-100">
              مختبر نظرية الصفائح التكتونية وكوكب الأرض ثلاثي الأبعاد
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              اعمل تقريب (Zoom-In) نحو كوكب الأرض لتتفكك القشرة الصخرية تلقائياً إلى{' '}
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                10 صفائح تكتونية ثلاثية الأبعاد
              </span>{' '}
              تتحرك بدقة حول أقطاب أويلر الكروية فوق الغلاف المائع المتوهج، ثم قِس الأدلة المغناطيسية
              والزلزالية لتستنتج قوانين الحركة بنفسك.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleSound}
              className="border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800 gap-1.5"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="text-xs font-bold">{soundEnabled ? 'الصوت مفعّل' : 'صامت'}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800 gap-1.5"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold">تصدير البيانات CSV</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetGlobe}
              className="border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800 gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold">إعادة الضبط</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/labs')}
              className="border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800 gap-1.5"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="text-xs font-bold">المختبرات</span>
            </Button>
          </div>
        </div>

        {/* 5 Live Geophysical Telemetry Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-3 shadow">
            <div className="text-[11px] text-slate-400 font-semibold">تفكك الصفائح بالتقريب (Zoom)</div>
            <div className="mt-1 flex items-baseline justify-between gap-1">
              <span
                dir="ltr"
                className={`text-xl font-black font-mono ${
                  effectiveSplitPct >= 20
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-sky-600 dark:text-sky-400'
                }`}
              >
                {effectiveSplitPct}%
              </span>
              <span className="text-[10px] font-bold text-slate-300">
                {effectiveSplitPct >= 20 ? 'صفائح مفككة حية' : 'قرّب لتقسيم الأرض'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-3 shadow">
            <div className="text-[11px] text-slate-400 font-semibold">الصفيحة المختارة</div>
            <div className="mt-1 text-sm font-extrabold text-amber-600 dark:text-amber-300 truncate">
              {selectedPlate.nameAr.split('(')[0].trim()}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{selectedPlate.crustType}</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-3 shadow">
            <div className="text-[11px] text-slate-400 font-semibold">سرعة واتجاه الزحف</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span dir="ltr" className="text-lg font-black font-mono text-cyan-600 dark:text-cyan-400">
                {selectedPlate.speedCmPerYr} cm/yr
              </span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">{selectedPlate.directionAr}</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-3 shadow">
            <div className="text-[11px] text-slate-400 font-semibold">الزمن الجيولوجي المحاكى</div>
            <div
              dir="ltr"
              className="mt-1 text-lg font-black font-mono text-fuchsia-600 dark:text-fuchsia-400"
            >
              {geologicalTimeMyr === 0
                ? '0 Myr'
                : geologicalTimeMyr > 0
                ? `+${geologicalTimeMyr} Myr`
                : `${geologicalTimeMyr} Myr`}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {geologicalTimeMyr <= -140
                ? 'حقبة قارة بانجيا العظمى'
                : geologicalTimeMyr < 0
                ? 'تاريخ انجراف القارات'
                : geologicalTimeMyr === 0
                ? 'العصر الهولوسيني الحالي'
                : 'توقعات شكل الأرض مستقبلاً'}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-800 bg-slate-900/85 p-3 shadow">
            <div className="text-[11px] text-slate-400 font-semibold">كثافة وسماكة الغلاف الصخري</div>
            <div dir="ltr" className="mt-1 text-base font-black font-mono text-slate-100">
              {selectedPlate.avgDensityGcm3} g/cm³ · {selectedPlate.thicknessKm} km
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {selectedPlate.avgDensityGcm3 >= 2.95
                ? 'غلاف محيطي كثيف قابل للاندساس'
                : 'غلاف قاري طافٍ مقاوم للاندساس'}
            </div>
          </div>
        </div>

        {/* Main 4-Mode Navigation Tabs */}
        <Tabs
          dir="rtl"
          value={activeTab}
          onValueChange={(v) => {
            labSound.click();
            setActiveTab(v as MainTab);
          }}
          className="space-y-5"
        >
          <TabsList className="grid grid-cols-2 lg:grid-cols-4 h-auto p-1.5 bg-slate-900/95 border border-slate-800 rounded-2xl gap-1.5">
            <TabsTrigger
              value="globe"
              className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold data-[state=active]:bg-emerald-600 data-[state=active]:text-white gap-1.5"
            >
              <Globe2 className="w-4 h-4 shrink-0" />
              <span>كوكب الأرض وتفكك الصفائح 3D</span>
            </TabsTrigger>
            <TabsTrigger
              value="boundary"
              className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold data-[state=active]:bg-rose-600 data-[state=active]:text-white gap-1.5"
            >
              <Mountain className="w-4 h-4 shrink-0" />
              <span>مختبر المقاطع الحدودية 3D</span>
            </TabsTrigger>
            <TabsTrigger
              value="deduction"
              className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold data-[state=active]:bg-amber-600 data-[state=active]:text-white gap-1.5"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>المختبر الاستنتاجي والأدلة</span>
            </TabsTrigger>
            <TabsTrigger
              value="quiz"
              className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold data-[state=active]:bg-indigo-600 data-[state=active]:text-white gap-1.5"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>اختبار الاستقصاء الجيولوجي</span>
            </TabsTrigger>
          </TabsList>

          {/* ===================================================================== */}
          {/* TABS 1 & 2: 3D WEBGL SIMULATION + GEOPHYSICAL CONTROLS                */}
          {/* ===================================================================== */}
          {(activeTab === 'globe' || activeTab === 'boundary') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 8 Columns: Dedicated Non-Overlapping 3D Toolbar + WebGL Stage + Dossier */}
              <div className="lg:col-span-8 space-y-4">
                <Card className="bg-slate-900/95 border-slate-800 shadow-2xl overflow-hidden">
                  {/* Dedicated Top Toolbar (Zero overlap on any viewport width!) */}
                  <div
                    data-preserve-dark
                    className="border-b border-slate-800 px-3.5 py-2.5 space-y-2"
                    style={{ backgroundColor: '#090f1d', color: '#f1f5f9' }}
                  >
                    {activeTab === 'globe' ? (
                      <>
                        {/* Row 1: Direct Zoom-Split Action Buttons + Layer Toggles */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleZoomStep(-1.55)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold border border-emerald-400/60 bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 transition-colors"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              قرّب لتقسيم الصفائح (Zoom In)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleZoomStep(1.75)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-slate-200 transition-colors"
                            >
                              <ZoomOut className="w-3.5 h-3.5" />
                              بعّد لكوكب كامل
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setShowVelocityVectors((v) => !v)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                showVelocityVectors
                                  ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              أسهم السرعة
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowBoundaryArcs((v) => !v)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                showBoundaryArcs
                                  ? 'border-orange-500/60 bg-orange-500/20 text-orange-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              الحدود والصدوع
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowPlateTint((v) => !v)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                showPlateTint
                                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              <Eye className="w-3 h-3 inline ml-1" />
                              تلوين الصفائح
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowInteriorCutaway((v) => !v)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                showInteriorCutaway
                                  ? 'border-rose-500/70 bg-rose-500/25 text-rose-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              <Layers className="w-3 h-3 inline ml-1" />
                              طبقات باطن الأرض
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowLabels((v) => !v)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                showLabels
                                  ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              <Tag className="w-3 h-3 inline ml-1" />
                              التسميات
                            </button>
                          </div>
                        </div>

                        {/* Row 2: Camera Hotspot Presets (including Jordan & Arabian Plate Zoom-Split!) */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                          <span className="text-[11px] text-slate-400 font-bold ml-1">
                            انتقال بؤري سريع:
                          </span>
                          {GLOBE_CAMERA_PRESETS.map((preset) => {
                            const isAct = activeHotspot?.id === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleHotspotSelect(preset)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                                  isAct
                                    ? 'border-amber-400 bg-amber-500/25 text-amber-200 shadow-sm'
                                    : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                {preset.labelAr}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      /* Tab 2 Toolbar: 4 Tectonic Boundary Cross-Sections */
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(Object.keys(BOUNDARY_META) as BoundaryKind[]).map((kind) => {
                            const active = boundaryKind === kind;
                            return (
                              <button
                                key={kind}
                                type="button"
                                onClick={() => {
                                  labSound.click();
                                  setBoundaryKind(kind);
                                  if (kind === 'convergent_subduction' && slabDensityGcm3 < 2.95) {
                                    setSlabDensityGcm3(3.02);
                                  }
                                  if (kind === 'convergent_collision') {
                                    setSlabDensityGcm3(2.72);
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                  active
                                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                {BOUNDARY_META[kind].shortAr}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowLabels((v) => !v)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            showLabels
                              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                              : 'border-slate-700 bg-slate-900 text-slate-400'
                          }`}
                        >
                          التسميات التوضيحية
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 3D WebGL Viewport */}
                  <div className="h-[470px] sm:h-[545px] w-full relative">
                    <PlateTectonicsGlobe3D
                      sceneMode={activeTab === 'globe' ? 'globe' : 'boundary'}
                      selectedPlateId={selectedPlateId}
                      onSelectPlate={(id) => {
                        labSound.click();
                        setSelectedPlateId(id);
                      }}
                      autoZoomSplit={autoZoomSplit}
                      manualSplitPct={manualSplitPct}
                      onEffectiveSplitChange={setEffectiveSplitPct}
                      geologicalTimeMyr={geologicalTimeMyr}
                      animateDrift={animateDrift}
                      driftSpeedMultiplier={driftSpeedMultiplier}
                      showVelocityVectors={showVelocityVectors}
                      showBoundaryArcs={showBoundaryArcs}
                      showPlateTint={showPlateTint}
                      showLabels={showLabels}
                      showInteriorCutaway={showInteriorCutaway}
                      activeHotspot={activeHotspot}
                      zoomCommand={zoomCommand}
                      boundaryKind={boundaryKind}
                      plateSpeedCmYr={plateSpeedCmYr}
                      slabDensityGcm3={slabDensityGcm3}
                      faultFrictionPct={faultFrictionPct}
                    />
                  </div>

                  {/* Bottom Scientific Legend & Interactive Dossier Strip */}
                  <CardContent className="p-4 border-t border-slate-800 bg-slate-900/95 space-y-3.5">
                    {activeTab === 'globe' ? (
                      <>
                        {/* Selected Plate Geophysical Dossier */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40"
                                style={{ backgroundColor: selectedPlate.accentHex }}
                              />
                              <h3 className="text-sm sm:text-base font-extrabold text-slate-100">
                                {selectedPlate.nameAr}
                              </h3>
                            </div>
                            <span
                              dir="ltr"
                              className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-cyan-600 dark:text-cyan-300"
                            >
                              Euler Pole: ({selectedPlate.eulerPole.lat}°, {selectedPlate.eulerPole.lon}°) · ω ={' '}
                              {selectedPlate.eulerPole.degPerMyr}°/Myr
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            {selectedPlate.scientificSummaryAr}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-400">أبرز المعالم التكتونية:</span>
                            {selectedPlate.landmarksAr.map((lm, i) => (
                              <span
                                key={i}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-200"
                              >
                                {lm}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Interactive Global Fault Boundaries Inspector */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-200 flex items-center gap-1.5">
                              <Flame className="w-4 h-4 text-orange-400" />
                              تشريح الحدود الزلزالية والبركانية العالمية (اختر حداً لفحص الدليل الاستنتاجي):
                            </span>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                              <span className="text-orange-500">● متباعد</span>
                              <span className="text-rose-500">● اندساس</span>
                              <span className="text-fuchsia-500">● تصادم قاري</span>
                              <span className="text-amber-400">● تحويلي</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {GLOBAL_PLATE_BOUNDARIES.map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  labSound.click();
                                  setSelectedBoundaryArcId(b.id);
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                  selectedBoundaryArc.id === b.id
                                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {b.nameAr}
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
                            <div className="rounded-lg border border-slate-800/90 bg-slate-900/70 p-2.5">
                              <div className="text-[11px] text-slate-400 font-semibold">الصفائح المتفاعلة والسرعة:</div>
                              <div className="font-bold text-slate-100 mt-0.5">{selectedBoundaryArc.platesAr}</div>
                              <div className="text-[11px] text-cyan-600 dark:text-cyan-300 font-mono mt-1">
                                معدل الحركة: {selectedBoundaryArc.rateCmYr} سم/سنة
                              </div>
                            </div>
                            <div className="rounded-lg border border-slate-800/90 bg-slate-900/70 p-2.5">
                              <div className="text-[11px] text-slate-400 font-semibold">أعماق الزلازل والبراكين:</div>
                              <div className="text-slate-200 mt-0.5">الزلازل: {selectedBoundaryArc.earthquakeDepthAr}</div>
                              <div className="text-slate-300 text-[11px] mt-0.5">
                                البراكين: {selectedBoundaryArc.volcanismAr}
                              </div>
                            </div>
                            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2.5 flex flex-col justify-between gap-2">
                              <p className="text-[11px] text-slate-200 leading-relaxed">
                                <strong className="text-emerald-600 dark:text-emerald-400">الدليل الاستنتاجي: </strong>
                                {selectedBoundaryArc.deductiveClueAr}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  labSound.click();
                                  setBoundaryKind(selectedBoundaryArc.kind);
                                  setPlateSpeedCmYr(selectedBoundaryArc.rateCmYr);
                                  setActiveTab('boundary');
                                }}
                                className="self-start inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-600 dark:text-amber-300 hover:underline"
                              >
                                افحص المقطع الصخري 3D لهذا الحد
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      /* Tab 2 Deductive Readout Strip */
                      <div className="space-y-3">
                        <div className={`rounded-xl border p-3.5 ${BOUNDARY_META[boundaryKind].colorCls}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-extrabold text-sm">{BOUNDARY_META[boundaryKind].labelAr}</div>
                            <span className="text-xs font-bold opacity-90">
                              مثال حقيقي: {BOUNDARY_META[boundaryKind].exampleAr}
                            </span>
                          </div>
                          <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
                            {BOUNDARY_META[boundaryKind].mechanismAr}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                            <div className="text-slate-400 text-[11px]">عمق البؤر الزلزالية وزاوية الغوص</div>
                            <div className="text-base font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                              حتى {boundaryPhysics.maxQuakeDepthKm} كم
                              {boundaryKind === 'convergent_subduction' &&
                                ` (ميل ${boundaryPhysics.dipAngleDeg}°)`}
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                            <div className="text-slate-400 text-[11px]">أقصى عزم زلزالي متوقع (Mw)</div>
                            <div className="text-base font-black text-amber-600 dark:text-amber-400 mt-0.5 font-mono">
                              {boundaryPhysics.expectedMw} Mw
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                            <div className="text-slate-400 text-[11px]">الاستجابة الصهارية والبركانية</div>
                            <div className="text-xs font-bold text-slate-200 mt-0.5 leading-snug">
                              {boundaryPhysics.volcanismStatusAr}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Live Cyber Telemetry HUD */}
                <CyberLabHUD
                  title={
                    activeTab === 'globe'
                      ? 'قياسات حركية الصفائح التكتونية وأقطاب أويلر الكروية'
                      : 'قياسات المقطع التكتوني والإجهاد الزلزالي'
                  }
                  metrics={hudMetrics}
                  status={
                    activeTab === 'boundary' && boundaryPhysics.expectedMw >= 8.2 ? 'warning' : 'nominal'
                  }
                />

                {/* Interactive Lab Challenges */}
                <LabChallengeEngine challenges={challenges} />
              </div>

              {/* Right 4 Columns: Interactive Geophysical Controls */}
              <div className="lg:col-span-4 space-y-4">
                {activeTab === 'globe' ? (
                  <>
                    {/* Card 1: Zoom-In Plate Splitting & Drift Motion Engine */}
                    <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                      <CardHeader className="py-3 px-4 border-b border-slate-800">
                        <CardTitle className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
                          <ZoomIn className="w-4 h-4 text-emerald-400" />
                          محرك تفكيك الصفائح بالتقريب وحركة الغلاف الصخري
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 space-y-4">
                        {/* Auto Zoom-Split Toggle */}
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                              التفكيك التلقائي عند التقريب (Zoom-In)
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                labSound.click();
                                setAutoZoomSplit((v) => !v);
                              }}
                              className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition-colors ${
                                autoZoomSplit
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {autoZoomSplit ? 'مفعّل تلقائياً' : 'يدوي فقط'}
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            عند تقريب عجلة الفأرة أو الضغط على «قرّب لتقسيم الصفائح»، تتلاشى السحب وتنفصل
                            الصفائح الصخرية العشر كاشفةً عن صهارة الغلاف المائع (Asthenosphere) وحركة كل صفيحة.
                          </p>
                          {/* Live Zoom-Split Progress Bar */}
                          <div className="space-y-1 pt-1">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span className="text-slate-400">نسبة تفكك القشرة الحالية:</span>
                              <span className="font-mono text-emerald-600 dark:text-emerald-300">
                                {effectiveSplitPct}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                              <div
                                className="h-full bg-gradient-to-l from-emerald-400 via-amber-400 to-orange-500 transition-all duration-200"
                                style={{ width: `${effectiveSplitPct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Manual Floor / Override Split Slider */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-300">تفكيك الصفائح يدوياً (من المدار البعيد):</span>
                            <span dir="ltr" className="font-mono font-bold text-amber-600 dark:text-amber-400">
                              {manualSplitPct}%
                            </span>
                          </div>
                          <Slider
                            value={[manualSplitPct]}
                            min={0}
                            max={100}
                            step={2}
                            onValueChange={([v]) => setManualSplitPct(v)}
                          />
                        </div>

                        {/* Live Tectonic Drift Animation Controls */}
                        <div className="pt-2 border-t border-slate-800 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-300">حركة الصفائح الحية:</span>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                labSound.click();
                                setAnimateDrift((v) => !v);
                              }}
                              className={`h-8 px-3 text-xs font-bold gap-1.5 ${
                                animateDrift
                                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              }`}
                            >
                              {animateDrift ? (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  إيقاف الحركة مؤقتاً
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" />
                                  تشغيل حركة الصفائح
                                </>
                              )}
                            </Button>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            {[0.5, 1, 2].map((spd) => (
                              <button
                                key={spd}
                                type="button"
                                onClick={() => setDriftSpeedMultiplier(spd)}
                                className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                  driftSpeedMultiplier === spd
                                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-600 dark:text-cyan-300'
                                    : 'border-slate-800 bg-slate-950/60 text-slate-400'
                                }`}
                              >
                                سرعة {spd}×
                              </button>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Card 2: Geological Deep-Time Machine (-200 Myr Pangaea .. +50 Myr Future) */}
                    <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                      <CardHeader className="py-3 px-4 border-b border-slate-800">
                        <CardTitle className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
                          <Clock className="w-4 h-4 text-fuchsia-400" />
                          آلة الزمن الجيولوجي العميق (انجراف القارات)
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 space-y-3.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 font-bold">الزمن عبر التاريخ التكتوني:</span>
                          <span
                            dir="ltr"
                            className="font-mono font-extrabold text-fuchsia-600 dark:text-fuchsia-300"
                          >
                            {geologicalTimeMyr > 0 ? `+${geologicalTimeMyr}` : geologicalTimeMyr} Myr
                          </span>
                        </div>
                        <Slider
                          value={[geologicalTimeMyr]}
                          min={-200}
                          max={50}
                          step={5}
                          onValueChange={([v]) => {
                            setGeologicalTimeMyr(v);
                            if (manualSplitPct < 35 && Math.abs(v) > 10) {
                              setManualSplitPct(45);
                            }
                          }}
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { label: 'بانجيا (-180 Myr)', val: -180 },
                            { label: 'انفتاح الأطلسي (-80 Myr)', val: -80 },
                            { label: 'الحاضر (0 Myr)', val: 0 },
                            { label: 'المستقبل (+50 Myr)', val: 50 },
                          ].map((ep) => (
                            <button
                              key={ep.val}
                              type="button"
                              onClick={() => {
                                labSound.click();
                                setGeologicalTimeMyr(ep.val);
                                if (ep.val !== 0 && manualSplitPct < 40) setManualSplitPct(50);
                                if (ep.val === 0) setManualSplitPct(0);
                              }}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all ${
                                geologicalTimeMyr === ep.val
                                  ? 'border-fuchsia-500 bg-fuchsia-500/20 text-fuchsia-600 dark:text-fuchsia-300'
                                  : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              {ep.label}
                            </button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Card 3: 10 Tectonic Plates Selector */}
                    <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                      <CardHeader className="py-3 px-4 border-b border-slate-800">
                        <CardTitle className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
                          <Activity className="w-4 h-4 text-amber-400" />
                          الصفائح التكتونية العشر (انقر للتحديد والتركيز)
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3.5">
                        <div className="grid grid-cols-2 gap-1.5 max-h-[290px] overflow-y-auto pr-0.5">
                          {TECTONIC_PLATES.map((plate) => {
                            const isSel = plate.id === selectedPlateId;
                            return (
                              <button
                                key={plate.id}
                                type="button"
                                onClick={() => {
                                  labSound.click();
                                  setSelectedPlateId(plate.id);
                                  setActiveHotspot({
                                    id: `plate_${plate.id}`,
                                    labelAr: plate.nameAr,
                                    lat: plate.centerLat,
                                    lon: plate.centerLon,
                                    distance: 4.85,
                                    plateId: plate.id,
                                    badgeAr: plate.crustType,
                                  });
                                }}
                                className={`p-2 rounded-xl border text-right transition-all ${
                                  isSel
                                    ? 'border-emerald-500 bg-emerald-500/15 shadow'
                                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: plate.accentHex }}
                                  />
                                  <span
                                    dir="ltr"
                                    className="text-[10px] font-mono font-bold text-cyan-600 dark:text-cyan-400"
                                  >
                                    {plate.speedCmPerYr} cm/y
                                  </span>
                                </div>
                                <div className="text-[11px] font-bold text-slate-100 mt-1 truncate">
                                  {plate.nameAr.split('(')[0].trim()}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">{plate.directionAr}</div>
                              </button>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  /* Tab 2 Right Column: 3D Boundary Cross-Section Physics Controls */
                  <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                    <CardHeader className="py-3 px-4 border-b border-slate-800">
                      <CardTitle className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
                        <Mountain className="w-4 h-4 text-rose-400" />
                        متغيرات المقطع التكتوني والاستنتاج الفيزيائي
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-5">
                      {/* Speed Slider */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-300">سرعة حركة الصفيحة:</span>
                          <span dir="ltr" className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
                            {plateSpeedCmYr.toFixed(1)} cm/yr ({boundaryPhysics.crustRateKmPerMyr} km/Myr)
                          </span>
                        </div>
                        <Slider
                          value={[plateSpeedCmYr]}
                          min={1}
                          max={14}
                          step={0.5}
                          onValueChange={([v]) => setPlateSpeedCmYr(v)}
                        />
                      </div>

                      {/* Density Slider — crucial deductive variable! */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-300">كثافة الصفيحة المتقدمة:</span>
                          <span dir="ltr" className="font-mono font-bold text-rose-600 dark:text-rose-400">
                            {slabDensityGcm3.toFixed(2)} g/cm³
                          </span>
                        </div>
                        <Slider
                          value={[slabDensityGcm3]}
                          min={2.65}
                          max={3.15}
                          step={0.02}
                          onValueChange={([v]) => setSlabDensityGcm3(v)}
                        />
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          جرّب خفض الكثافة دون <code className="text-amber-400">2.90 g/cm³</code> في وضع
                          الاندساس لتكتشف عملياً لماذا ترفض القشرة القارية الغوص في الستار!
                        </p>
                      </div>

                      {/* Fault Friction Slider */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-300">معامل قفل واحتكاك الصدع:</span>
                          <span dir="ltr" className="font-mono font-bold text-amber-600 dark:text-amber-400">
                            {faultFrictionPct}%
                          </span>
                        </div>
                        <Slider
                          value={[faultFrictionPct]}
                          min={10}
                          max={95}
                          step={5}
                          onValueChange={([v]) => setFaultFrictionPct(v)}
                        />
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          كلما زاد احتكاك الصدع احتُجزت الطاقة المرنة لفترات أطول ثم انطلقت بارتداد زلزالي أعنف
                          (راقب الحلقة الزلزالية في وضع الحد التحويلي).
                        </p>
                      </div>

                      {/* Deductive Summary Checklist */}
                      <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2 text-xs">
                        <div className="font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          قاعدة التمييز الجيوفيزيائي السريع:
                        </div>
                        <ul className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                          <li>• زلازل عميقة (300–670 كم) + قوس بركاني = حد تقاربي اندساسي حصراً.</li>
                          <li>• جبال شاهقة + قشرة سميكة (70 كم) بلا قوس بركاني = تصادم قاري-قاري.</li>
                          <li>• زلازل ضحلة خطية + إزاحة أودية بلا براكين = صدع تحويلي انزلاقي.</li>
                          <li>• أشرطة مغناطيسية متماثلة حول وادٍ بركاني = حد متباعد محيطي.</li>
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Live AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentName="مختبر نظرية الصفائح التكتونية وكوكب الأرض ثلاثي الأبعاد (3D)"
                  currentMetrics={{
                    'وضع المختبر': activeTab === 'globe' ? 'كوكب الأرض وتفكك الصفائح' : BOUNDARY_META[boundaryKind].shortAr,
                    'تفكك الصفائح بالتقريب (%)': effectiveSplitPct,
                    'الصفيحة المختارة': selectedPlate.nameAr,
                    'سرعة الصفيحة (سم/سنة)': selectedPlate.speedCmPerYr,
                    'الزمن الجيولوجي (Myr)': geologicalTimeMyr,
                    'كثافة اللوح (g/cm³)': activeTab === 'globe' ? selectedPlate.avgDensityGcm3 : slabDensityGcm3,
                    'العزم الزلزالي المتوقع (Mw)': boundaryPhysics.expectedMw,
                  }}
                  hint={
                    activeTab === 'globe'
                      ? 'قرّب الكاميرا نحو الصفيحة العربية لملاحظة كيف يديرها قطب أويلر عكس عقارب الساعة فينفتح البحر الأحمر وينزلق صدع البحر الميت والأردن شمالاً.'
                      : 'قارن في المقطع ثلاثي الأبعاد بين كثافة اللوح المحيطي البازلتي (3.02 g/cm³) وكثافة القشرة القارية الجرانيتية (2.70 g/cm³) لتستنتج سبب بقاء القارات طافية لمليارات السنين.'
                  }
                />
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 3: DEDUCTIVE INQUIRY WORKBENCH & PALEOMAGNETIC SEAFLOOR SCANNER   */}
          {/* ===================================================================== */}
          {activeTab === 'deduction' && (
            <TectonicsDeductionLab
              onJumpTo3DBoundary={(kind) => {
                setBoundaryKind(kind);
                setActiveTab('boundary');
              }}
            />
          )}

          {/* ===================================================================== */}
          {/* TAB 4: GEOLOGICAL INQUIRY QUIZ                                        */}
          {/* ===================================================================== */}
          {activeTab === 'quiz' && (
            <Card className="bg-slate-900/90 border-slate-800 p-5 sm:p-8 shadow-xl">
              <TectonicsQuiz />
            </Card>
          )}
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default PlateTectonicsSimulation;
