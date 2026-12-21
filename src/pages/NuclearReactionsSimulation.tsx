import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Info,
  Zap,
  Flame,
  ShieldAlert,
  RotateCcw,
  Play,
  Pause,
  Award,
  Activity,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Download,
  Eye,
  Layers,
  Tag,
  Cpu,
  Gauge,
  AlertTriangle,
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
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { labSound } from '@/utils/labAudio';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';
import {
  NuclearChamber3D,
  NuclearMode,
  FissionStage,
  FissionOutcome,
} from '@/components/nuclear/NuclearChamber3D';
import { EnergyDisplay } from '@/components/nuclear/EnergyDisplay';
import { NuclearQuiz } from '@/components/nuclear/NuclearQuiz';
import {
  FISSILE_TARGETS,
  FUSION_CYCLES,
  REACTOR_DESIGNS,
  INSPECTOR_COMPONENTS_3D,
  EDUCATIONAL_CONTENT,
  type FissileTargetSpec,
  type FusionCycleSpec,
  type ReactorDesignSpec,
} from '@/data/nuclear-data';

interface TelemetrySample {
  tick: number;
  timeIso: string;
  powerMW: number;
  tempC: number;
  kEff: number;
  electricMWe: number;
}

const NuclearReactionsSimulation: React.FC = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<'fission' | 'fusion' | 'reactor' | 'energy' | 'quiz'>('fission');

  // Audio, Fullscreen & 3D Viewport Controls
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'core' | 'nucleus' | 'tokamak'>('overview');
  const [cutawayView, setCutawayView] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [selectedInspectorId, setSelectedInspectorId] = useState<string>('target_nucleus');

  // --- FISSION STATE ---
  const [fissionView, setFissionView] = useState<'single' | 'chain'>('single');
  const [fissionTargetId, setFissionTargetId] = useState<FissileTargetSpec['id']>('u235');
  const [neutronEnergy, setNeutronEnergy] = useState<'thermal' | 'fast'>('thermal');
  const [enrichmentPct, setEnrichmentPct] = useState<number>(4.5);
  const [autoPulseFission, setAutoPulseFission] = useState<boolean>(false);
  const [fissionStage, setFissionStage] = useState<FissionStage>('idle');
  const [fissionOutcome, setFissionOutcome] = useState<FissionOutcome>('fission');
  const [fissionCount, setFissionCount] = useState(0);
  const [captureCount, setCaptureCount] = useState(0);

  // --- FUSION STATE ---
  const [fusionCycleId, setFusionCycleId] = useState<FusionCycleSpec['id']>('dt');
  const [plasmaTempMillionK, setPlasmaTempMillionK] = useState<number>(150);
  const [magneticFieldTesla, setMagneticFieldTesla] = useState<number>(6.2);
  const [plasmaDensity, setPlasmaDensity] = useState<number>(1.2); // x 10^20 m^-3
  const [isFusing, setIsFusing] = useState<boolean>(false);

  // --- REACTOR CORE & PLANT STATE ---
  const [reactorDesignId, setReactorDesignId] = useState<ReactorDesignSpec['id']>('pwr');
  const [controlRodPosition, setControlRodPosition] = useState<number>(46); // %
  const [boronPpm, setBoronPpm] = useState<number>(650); // 0..2000 ppm soluble boron shim
  const [coolantFlow, setCoolantFlow] = useState<number>(85); // %
  const [turbineLoadPct, setTurbineLoadPct] = useState<number>(80); // %
  const [xenonPoisonPct, setXenonPoisonPct] = useState<number>(12); // %
  const [autoPilotPid, setAutoPilotPid] = useState<boolean>(false);
  const [autoScramArmed, setAutoScramArmed] = useState<boolean>(true);
  const [thermalPowerMW, setThermalPowerMW] = useState<number>(1000);
  const [coreTempC, setCoreTempC] = useState<number>(315);
  const [isScrammed, setIsScrammed] = useState<boolean>(false);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetrySample[]>([]);
  const tickCounterRef = useRef(0);

  const fissionTarget = FISSILE_TARGETS[fissionTargetId];
  const fusionCycle = FUSION_CYCLES[fusionCycleId];
  const reactorDesign = REACTOR_DESIGNS[reactorDesignId];

  // Auto-select relevant 3D inspector card when switching tabs
  useEffect(() => {
    if (activeTab === 'fission') setSelectedInspectorId('target_nucleus');
    else if (activeTab === 'fusion') setSelectedInspectorId('plasma_torus');
    else if (activeTab === 'reactor') setSelectedInspectorId('control_rods');
  }, [activeTab]);

  // Adjust nominal operating temperature smoothly when switching reactor designs
  const handleSelectReactorDesign = (id: ReactorDesignSpec['id']) => {
    const next = REACTOR_DESIGNS[id];
    setReactorDesignId(id);
    setIsScrammed(false);
    setCoreTempC(next.nominalTempC);
    setBoronPpm(id === 'htgr' ? 0 : id === 'candu' ? 200 : 650);
    setControlRodPosition(46);
  };

  // --- REALISTIC REACTOR REACTIVITY & K_EFF MODEL (6-Factor + Doppler + Boron + Xenon) ---
  const { kEff, reactivityPcm, electricMWe, primaryPressureBar, homesPowered } = useMemo(() => {
    if (isScrammed) {
      return {
        kEff: 0.62,
        reactivityPcm: -61290,
        electricMWe: 0,
        primaryPressureBar: Math.round(reactorDesign.nominalPressureBar * 0.78),
        homesPowered: 0,
      };
    }

    const rodWorth = (controlRodPosition / 100) * 0.56;
    const boronWorth = reactorDesignId === 'htgr' ? 0 : (boronPpm / 2000) * 0.16;
    const xenonWorth = (xenonPoisonPct / 100) * 0.065;
    // Negative Doppler Fuel Temperature Feedback (pcm -> Δk)
    const tempDelta = coreTempC - reactorDesign.nominalTempC;
    const dopplerDeltaK = (reactorDesign.dopplerCoeffPcmPerC * tempDelta) / 100000;

    const rawK =
      reactorDesign.baseReactivityExcess -
      rodWorth -
      boronWorth -
      xenonWorth +
      dopplerDeltaK;
    const clampedK = Number(Math.max(0.65, Math.min(1.32, rawK)).toFixed(4));
    const rhoPcm = Math.round(((clampedK - 1) / clampedK) * 100000);

    const grossElectric = thermalPowerMW * reactorDesign.thermalEfficiency * (0.55 + 0.45 * (turbineLoadPct / 100));
    const netMWe = thermalPowerMW < 60 ? 0 : Math.round(grossElectric);
    const pressure = Math.round(
      reactorDesign.nominalPressureBar * (0.88 + 0.12 * (coreTempC / Math.max(100, reactorDesign.nominalTempC)))
    );

    return {
      kEff: clampedK,
      reactivityPcm: rhoPcm,
      electricMWe: netMWe,
      primaryPressureBar: pressure,
      homesPowered: Math.round(netMWe * 780),
    };
  }, [
    isScrammed,
    controlRodPosition,
    boronPpm,
    xenonPoisonPct,
    coreTempC,
    reactorDesign,
    reactorDesignId,
    thermalPowerMW,
    turbineLoadPct,
  ]);

  // --- REALISTIC FUSION LAWSON CRITERION & GAIN Q MODEL ---
  const fusionMetrics = useMemo(() => {
    const tempKeV = plasmaTempMillionK / 11.6045;
    // Confinement time scales positively with B^0.85 and degrades slightly at extreme pressure
    const tauE = (0.36 * Math.pow(magneticFieldTesla / 5.0, 0.88)) / (1 + plasmaTempMillionK / 900);
    // Triple product in 10^21 m^-3 * s * keV (plasmaDensity is in 10^20 m^-3)
    const tripleProduct = Number(((plasmaDensity * 0.1) * tauE * tempKeV * 100).toFixed(2));

    // Reactivity bell curve around cycle.optimalTempMK
    const ratio = plasmaTempMillionK / fusionCycle.optimalTempMK;
    const tempShape =
      plasmaTempMillionK < fusionCycle.ignitionTempMK * 0.45
        ? 0.04
        : Math.exp(-Math.pow(Math.log(Math.max(0.1, ratio)), 2) / 0.55);

    const rawQ = isFusing
      ? Number(((tripleProduct / fusionCycle.lawsonThreshold) * tempShape * 0.18).toFixed(2))
      : 0;

    // Magnetic Beta % = plasma kinetic pressure / magnetic field pressure
    const betaPct = Number(
      (((plasmaDensity * tempKeV) / Math.pow(magneticFieldTesla, 2)) * 4.2).toFixed(2)
    );
    const mhdUnstable = betaPct > 4.8;
    const effectiveQ = mhdUnstable ? Number((rawQ * 0.35).toFixed(2)) : rawQ;
    const fusionThermalMW = isFusing ? Math.round(effectiveQ * 50) : 0;

    return {
      tempKeV: Number(tempKeV.toFixed(1)),
      tauE: Number(tauE.toFixed(2)),
      tripleProduct,
      lawsonMet: tripleProduct >= fusionCycle.lawsonThreshold && plasmaTempMillionK >= fusionCycle.ignitionTempMK,
      gainQ: effectiveQ,
      betaPct,
      mhdUnstable,
      fusionThermalMW,
    };
  }, [plasmaTempMillionK, magneticFieldTesla, plasmaDensity, fusionCycle, isFusing]);

  // --- REACTOR TIME-STEP KINETICS, AUTO-PILOT PID & AUTO-SCRAM ---
  useEffect(() => {
    if (simSpeed === 0) return;
    const intervalMs = Math.max(180, Math.round(400 / simSpeed));

    const timer = setInterval(() => {
      // Auto-Pilot PID trims control rods gently towards 1000 MWth & k_eff = 1.000
      if (activeTab === 'reactor' && autoPilotPid && !isScrammed) {
        setControlRodPosition((prev) => {
          const kError = kEff - 1.0;
          const powerError = (thermalPowerMW - 1000) / 5000;
          const step = (kError * 16 + powerError * 6);
          return Number(Math.max(5, Math.min(95, prev + step)).toFixed(2));
        });
      }

      setThermalPowerMW((prev) => {
        if (isScrammed) {
          // Realistic Wigner-Way decay heat (~6.5% residual dropping gradually)
          return Math.max(18, Math.round(prev * 0.84));
        }
        const factor = 1 + (kEff - 1.0) * 0.42;
        const nextP = Math.round(Math.min(3400, Math.max(15, prev * factor)));
        return nextP;
      });

      setCoreTempC((prev) => {
        const coolingCapacity = (coolantFlow / 85) * (0.6 + 0.4 * (turbineLoadPct / 80));
        const heatRise = (thermalPowerMW / 1000) * (reactorDesignId === 'htgr' ? 230 : 125) / Math.max(0.25, coolingCapacity);
        const baseColdTemp = reactorDesign.nominalTempC - (reactorDesignId === 'htgr' ? 210 : 115);
        const eqTemp = isScrammed ? baseColdTemp + 25 : baseColdTemp + heatRise;
        const nextT = Number(Math.min(1350, Math.max(40, prev + (eqTemp - prev) * 0.14)).toFixed(1));

        if (autoScramArmed && !isScrammed && nextT >= reactorDesign.scramTempC) {
          setIsScrammed(true);
          setAutoPilotPid(false);
          setControlRodPosition(100);
          labSound.playLaserPulse(180);
          toast.error(`🚨 حماية الأمان الآلية (Auto-SCRAM): تجاوزت الحرارة ${reactorDesign.scramTempC}°C فتم إسقاط قضبان التحكم فوراً!`);
        }
        return nextT;
      });

      tickCounterRef.current += 1;
      setTelemetryHistory((hist) => {
        const sample: TelemetrySample = {
          tick: tickCounterRef.current,
          timeIso: new Date().toISOString(),
          powerMW: thermalPowerMW,
          tempC: coreTempC,
          kEff,
          electricMWe,
        };
        return [...hist.slice(-44), sample];
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [
    activeTab,
    simSpeed,
    autoPilotPid,
    autoScramArmed,
    isScrammed,
    kEff,
    thermalPowerMW,
    coreTempC,
    coolantFlow,
    turbineLoadPct,
    reactorDesign,
    reactorDesignId,
    electricMWe,
  ]);

  // Resolve real nuclear physics outcome when firing a neutron
  const computeFissionOutcome = (): FissionOutcome => {
    if (fissionView === 'chain') return 'fission';
    const behavior =
      neutronEnergy === 'thermal' ? fissionTarget.thermalBehavior : fissionTarget.fastBehavior;
    if (behavior === 'capture') return 'capture';
    if (behavior === 'scatter_low_prob') return 'scatter';
    return 'fission';
  };

  const handleFireNeutron = () => {
    if (fissionStage !== 'idle') return;
    const outcome = computeFissionOutcome();
    setFissionOutcome(outcome);
    const speedFactor = simSpeed > 0 ? simSpeed : 1;

    labSound.playLaserPulse(neutronEnergy === 'fast' ? 620 : 400);
    setFissionStage('neutron_fired');

    setTimeout(() => {
      setFissionStage('excited');
      labSound.playLaserPulse(720);
    }, Math.round(680 / speedFactor));

    setTimeout(() => {
      setFissionStage('split');
      if (outcome === 'fission') {
        labSound.playSuccessChime();
        const events =
          fissionView === 'chain'
            ? enrichmentPct >= 75
              ? 13
              : enrichmentPct >= 18
              ? 7
              : 3
            : 1;
        setFissionCount((c) => c + events);
      } else if (outcome === 'capture') {
        labSound.playLaserPulse(520);
        setCaptureCount((c) => c + 1);
      } else {
        labSound.playLaserPulse(260);
      }
    }, Math.round(1500 / speedFactor));

    setTimeout(() => {
      setFissionStage('fragments');
    }, Math.round(2300 / speedFactor));
  };

  // Optional auto-repeat neutron beam
  useEffect(() => {
    if (!autoPulseFission || activeTab !== 'fission') return;
    if (fissionStage === 'idle') {
      handleFireNeutron();
      return;
    }
    if (fissionStage === 'fragments') {
      const t = setTimeout(() => setFissionStage('idle'), 1400);
      return () => clearTimeout(t);
    }
  }, [autoPulseFission, activeTab, fissionStage]);

  const handleResetFission = () => {
    setAutoPulseFission(false);
    setFissionStage('idle');
    labSound.playLaserPulse(300);
  };

  const handleToggleFusion = () => {
    const next = !isFusing;
    setIsFusing(next);
    if (next) {
      labSound.playSuccessChime();
      if (fusionMetrics.tempKeV >= fusionCycle.ignitionTempMK / 11.65) {
        confetti({ particleCount: 65, spread: 75, origin: { y: 0.62 } });
      }
    }
  };

  const handleSCRAM = () => {
    setIsScrammed(true);
    setAutoPilotPid(false);
    setControlRodPosition(100);
    labSound.playLaserPulse(200);
  };

  const handleResetSCRAM = () => {
    setIsScrammed(false);
    setControlRodPosition(46);
    setCoolantFlow(85);
    labSound.playLaserPulse(420);
  };

  const applyReactorScenario = (scenario: 'nominal' | 'startup' | 'loca' | 'xenon') => {
    if (scenario === 'nominal') {
      setIsScrammed(false);
      setControlRodPosition(46);
      setBoronPpm(reactorDesignId === 'htgr' ? 0 : 650);
      setCoolantFlow(85);
      setTurbineLoadPct(80);
      setXenonPoisonPct(12);
      setThermalPowerMW(1000);
      setCoreTempC(reactorDesign.nominalTempC);
      toast.success('تم ضبط المفاعل على نقطة التشغيل القياسية المستقرة (1000 MWth).');
    } else if (scenario === 'startup') {
      setIsScrammed(false);
      setAutoPilotPid(false);
      setControlRodPosition(76);
      setCoolantFlow(70);
      setThermalPowerMW(45);
      setCoreTempC(140);
      toast.info('وضع الإقلاع البارد: اسحب قضبان التحكم تدريجياً للوصول إلى الحرجية k = 1.000.');
    } else if (scenario === 'loca') {
      setIsScrammed(false);
      setAutoPilotPid(false);
      setCoolantFlow(20);
      setControlRodPosition(35);
      toast.warning('⚠️ اختبار فقدان تدفق التبريد (Pump Trip): راقب صعود الحرارة واستجابة معامل دوبلر ونظام SCRAM!');
    } else if (scenario === 'xenon') {
      setIsScrammed(false);
      setXenonPoisonPct(85);
      toast.info('محاكاة ذروة تسمم الزينون-135 بعد خفض القدرة: اسحب القضبان أو خفف البورون لمعادلة الامتصاص.');
    }
  };

  // HUD Metrics per active tab
  const hudMetrics = useMemo(() => {
    if (activeTab === 'reactor') {
      return [
        {
          id: 'power',
          label: 'القدرة الحرارية (Thermal)',
          value: thermalPowerMW,
          unit: 'MWth',
          status: coreTempC >= reactorDesign.warningTempC ? ('warning' as const) : ('nominal' as const),
          min: 0,
          max: 3200,
        },
        {
          id: 'electric',
          label: 'صافي الكهرباء للشبكة',
          value: electricMWe,
          unit: 'MWe',
          status: electricMWe > 200 ? ('nominal' as const) : ('idle' as const),
          min: 0,
          max: 1400,
        },
        {
          id: 'temp',
          label: 'حرارة قلب المفاعل',
          value: coreTempC,
          unit: '°C',
          status: coreTempC >= reactorDesign.warningTempC ? ('danger' as const) : ('nominal' as const),
          min: 100,
          max: reactorDesign.scramTempC,
        },
        {
          id: 'keff',
          label: 'معامل الحرجية (k_eff)',
          value: Number(kEff.toFixed(3)),
          unit: '',
          status: Math.abs(kEff - 1.0) <= 0.015 ? ('nominal' as const) : ('warning' as const),
          min: 0.7,
          max: 1.3,
        },
      ];
    }
    if (activeTab === 'fusion') {
      return [
        {
          id: 'lawson',
          label: 'حاصل لوسون الثلاثي (nτT)',
          value: fusionMetrics.tripleProduct,
          unit: '×10²¹',
          status: fusionMetrics.lawsonMet ? ('nominal' as const) : ('warning' as const),
          min: 0,
          max: Math.max(10, fusionCycle.lawsonThreshold * 1.5),
        },
        {
          id: 'q_gain',
          label: 'معامل الكسب الطاقي (Q)',
          value: fusionMetrics.gainQ,
          unit: 'Q',
          status: fusionMetrics.gainQ >= 1 ? ('nominal' as const) : ('idle' as const),
          min: 0,
          max: 15,
        },
        {
          id: 'beta',
          label: 'معامل ضغط البلازما (β)',
          value: fusionMetrics.betaPct,
          unit: '%',
          status: fusionMetrics.mhdUnstable ? ('danger' as const) : ('nominal' as const),
          min: 0,
          max: 6,
        },
        {
          id: 'fusion_mw',
          label: 'قدرة الاندماج المنتجة',
          value: fusionMetrics.fusionThermalMW,
          unit: 'MW',
          status: isFusing ? ('nominal' as const) : ('idle' as const),
          min: 0,
          max: 600,
        },
      ];
    }
    return [
      {
        id: 'q_fission',
        label: 'طاقة التفاعل (Q-Value)',
        value:
          (fissionStage === 'split' || fissionStage === 'fragments') && fissionOutcome === 'fission'
            ? fissionTarget.energyMeV
            : 0,
        unit: 'MeV',
        status: fissionStage === 'split' && fissionOutcome === 'fission' ? ('nominal' as const) : ('idle' as const),
        min: 0,
        max: 220,
      },
      {
        id: 'sigma',
        label: 'المقطع العرضي الفعال (σ)',
        value:
          neutronEnergy === 'thermal'
            ? fissionTarget.thermalCrossSectionBarns
            : fissionTarget.fastCrossSectionBarns,
        unit: 'barn',
        status: 'nominal' as const,
        min: 0,
        max: 800,
      },
      {
        id: 'fissions_total',
        label: 'الانشطارات المتحققة',
        value: fissionCount,
        unit: 'حدث',
        status: 'nominal' as const,
        min: 0,
        max: 30,
      },
      {
        id: 'captures_total',
        label: 'تفاعلات التوليد والأسر',
        value: captureCount,
        unit: 'نواة',
        status: 'idle' as const,
        min: 0,
        max: 10,
      },
    ];
  }, [
    activeTab,
    thermalPowerMW,
    electricMWe,
    coreTempC,
    reactorDesign,
    kEff,
    fusionMetrics,
    fusionCycle,
    isFusing,
    fissionStage,
    fissionOutcome,
    fissionTarget,
    neutronEnergy,
    fissionCount,
    captureCount,
  ]);

  // Interactive Scientific Challenges
  const challenges: Challenge[] = useMemo(
    () => [
      {
        id: 'critical_core',
        title: 'تحقيق التوازن الحرج الدقيق (k_eff = 1.000)',
        description:
          'اضبط قضبان التحكم وتركيز البورون المذاب ليصل معامل التضاعف النيوتروني الفعال إلى 1.000 (±0.015) دون تفعيل SCRAM.',
        targetMetric: 'معامل الحرجية k_eff',
        targetValue: 1.0,
        unit: '',
        currentValue: kEff,
        holdTimeRequired: 3,
        tolerance: 0.015,
        isCompleted: false,
        hint: 'ضع قضبان التحكم حول 46% في مفاعل PWR أو شغّل الطيار الآلي PID لمراقبة نقطة الاتزان.',
      },
      {
        id: 'iter_q_gain',
        title: 'تحقيق التعادل الطاقي في التوكاماك (Q ≥ 5.0)',
        description:
          'في تبويب اندماج التوكاماك، اضبط حرارة بلازما D-T حول 150 مليون كلفن وارفع المجال المغناطيسي والكثافة لتحقيق كسب طاقي Q ≥ 5.',
        targetMetric: 'معامل كسب البلازما Q',
        targetValue: 7.5,
        unit: 'Q',
        currentValue: fusionMetrics.gainQ,
        holdTimeRequired: 2,
        tolerance: 3.0,
        isCompleted: false,
        hint: 'اختر دورة D-T، ارفع المجال المغناطيسي فوق 8 تسلا والكثافة فوق 1.8 واضغط إشعال البلازما.',
      },
      {
        id: 'breeder_capture',
        title: 'توليد البلوتونيوم من اليورانيوم-238 الخصب',
        description:
          'في تبويب الانشطار، اختر نواة اليورانيوم-238 الخصبة واقذفها بنيوترون حراري بطيء لرصد ظاهرة الأسر النيوتروني والتوليد النووي.',
        targetMetric: 'تفاعلات التوليد النووي',
        targetValue: 1,
        unit: 'نواة',
        currentValue: captureCount,
        holdTimeRequired: 1,
        tolerance: 5,
        isCompleted: false,
        hint: 'اختر ²³⁸U مع نيوترون حراري (0.025 eV) ثم اضغط إطلاق النيوترون.',
      },
    ],
    [kEff, fusionMetrics.gainQ, captureCount]
  );

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleExportCSV = () => {
    const headers =
      'Tick,Timestamp,ActiveMode,ReactorDesign,ThermalPower_MWth,NetElectric_MWe,CoreTemp_C,kEff,Reactivity_pcm,ControlRods_Pct,Boron_ppm,PlasmaTemp_MK,FusionGain_Q\n';
    const rows =
      telemetryHistory.length > 0
        ? telemetryHistory
            .map(
              (s) =>
                `${s.tick},${s.timeIso},${activeTab},${reactorDesignId},${s.powerMW},${s.electricMWe},${s.tempC},${s.kEff},${reactivityPcm},${controlRodPosition},${boronPpm},${plasmaTempMillionK},${fusionMetrics.gainQ}`
            )
            .join('\n')
        : `1,${new Date().toISOString()},${activeTab},${reactorDesignId},${thermalPowerMW},${electricMWe},${coreTempC},${kEff},${reactivityPcm},${controlRodPosition},${boronPpm},${plasmaTempMillionK},${fusionMetrics.gainQ}`;

    const blob = new Blob([headers + rows + '\n'], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nuclear_3d_pro_telemetry_${activeTab}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    labSound.playSuccessChime();
    toast.success(`تم تصدير السجل الزمني العلمي (${Math.max(1, telemetryHistory.length)} قراءة) بصيغة CSV.`);
  };

  const chamberMode: NuclearMode =
    activeTab === 'fusion' ? 'fusion' : activeTab === 'reactor' ? 'reactor' : 'fission';

  const activeInspector =
    INSPECTOR_COMPONENTS_3D[selectedInspectorId] ?? INSPECTOR_COMPONENTS_3D.target_nucleus;

  // Sparkline SVG path for rolling Reactor Telemetry Chart
  const chartSvg = useMemo(() => {
    const samples = telemetryHistory;
    if (samples.length < 2) return { powerPath: '', tempPath: '' };
    const W = 340;
    const H = 86;
    const pPts = samples.map((s, idx) => {
      const x = (idx / (samples.length - 1)) * W;
      const y = H - Math.min(1, Math.max(0, s.powerMW / 3200)) * (H - 10) - 5;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    const tPts = samples.map((s, idx) => {
      const x = (idx / (samples.length - 1)) * W;
      const y = H - Math.min(1, Math.max(0, s.tempC / 1100)) * (H - 10) - 5;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    return { powerPath: pPts.join(' '), tempPath: tPts.join(' ') };
  }, [telemetryHistory]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col" dir="rtl">
      <StarField />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div>
            <Button
              variant="ghost"
              onClick={() => {
                const isGJU = sessionStorage.getItem('gju_mode') === 'true';
                navigate(isGJU ? '/gju-competition' : '/labs');
              }}
              className="text-slate-400 hover:text-white mb-2 p-0 h-auto font-normal flex items-center gap-2"
            >
              <ArrowRight className="w-4 h-4 ml-1" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-center gap-3.5">
              <div className="p-3 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 rounded-2xl shadow-lg shadow-emerald-500/20 afaq-on-color">
                <Radio className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold leading-normal py-0.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 bg-clip-text text-transparent">
                  مختبر الفيزياء النووية والمفاعلات ثلاثي الأبعاد{' '}
                  <span dir="ltr" className="inline-block">(3D Pro)</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                  محاكاة تفاعلية دقيقة لانشطار النظائر والتفاعل المتسلسل، حصر بلازما التوكاماك (معيار لوسون)، وهندسة مفاعلات الطاقة (PWR / CANDU / HTGR)
                </p>
              </div>
            </div>
          </div>

          {/* Quick Global Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSound}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
              title={isMuted ? 'تشغيل المؤثرات الصوتية' : 'كتم الصوت'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
              تصدير السجل الزمني (CSV)
            </Button>
            {activeTab === 'reactor' && (
              <Button
                variant={isScrammed ? 'default' : 'destructive'}
                size="sm"
                onClick={isScrammed ? handleResetSCRAM : handleSCRAM}
                className="font-bold flex items-center gap-1.5 shadow-lg shadow-rose-500/20"
              >
                <ShieldAlert className="w-4 h-4" />
                {isScrammed ? 'إعادة تسليح المفاعل (Reset SCRAM)' : 'إغلاق طوارئ فوري (SCRAM)'}
              </Button>
            )}
          </div>
        </div>

        {/* Live Scientific Telemetry Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          <Card className="bg-slate-900/75 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] text-slate-400">
                {activeTab === 'fusion' ? 'طاقة دورة الاندماج (Q)' : 'طاقة التفاعل النووي'}
              </span>
              <p dir="ltr" className="text-lg font-extrabold text-amber-600 dark:text-amber-400 font-mono mt-0.5">
                {activeTab === 'fusion'
                  ? `${fusionCycle.qValueMeV.toFixed(2)} MeV`
                  : `${fissionTarget.energyMeV.toFixed(1)} MeV`}
              </p>
              <span className="text-[10px] text-slate-500">
                {activeTab === 'fusion' ? fusionCycle.shortName : `Δm = ${fissionTarget.massDefectU} u`}
              </span>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/75 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] text-slate-400">
                {activeTab === 'fusion' ? 'معامل كسب البلازما (Q_gain)' : 'معامل الحرجية (k_eff)'}
              </span>
              <p
                dir="ltr"
                className={`text-lg font-extrabold font-mono mt-0.5 ${
                  activeTab === 'fusion'
                    ? fusionMetrics.gainQ >= 1
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-purple-600 dark:text-purple-400'
                    : Math.abs(kEff - 1.0) <= 0.015
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : kEff > 1
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-sky-600 dark:text-sky-400'
                }`}
              >
                {activeTab === 'fusion' ? `Q = ${fusionMetrics.gainQ.toFixed(2)}` : kEff.toFixed(3)}
              </p>
              <span className="text-[10px] text-slate-500">
                {activeTab === 'fusion'
                  ? fusionMetrics.gainQ >= 10
                    ? 'اشتعال ITER محقق!'
                    : fusionMetrics.gainQ >= 1
                    ? 'فوق نقطة التعادل العلمي'
                    : 'دون التعادل الطاقي'
                  : `التفاعلية: ${reactivityPcm >= 0 ? '+' : ''}${reactivityPcm} pcm`}
              </span>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/75 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] text-slate-400">القدرة الحرارية / الكهربائية</span>
              <p dir="ltr" className="text-lg font-extrabold text-cyan-600 dark:text-cyan-400 font-mono mt-0.5">
                {activeTab === 'fusion'
                  ? `${fusionMetrics.fusionThermalMW} MW`
                  : `${thermalPowerMW} MWth`}
              </p>
              <span className="text-[10px] text-slate-500">
                {activeTab === 'fusion'
                  ? `زمن الحصر τ_E ≈ ${fusionMetrics.tauE} s`
                  : `صافي الشبكة: ${electricMWe} MWe (${homesPowered.toLocaleString('en-US')} منزل)`}
              </span>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/75 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] text-slate-400">درجة حرارة القلب / البلازما</span>
              <p
                dir="ltr"
                className={`text-lg font-extrabold font-mono mt-0.5 ${
                  activeTab !== 'fusion' && coreTempC >= reactorDesign.warningTempC
                    ? 'text-rose-600 dark:text-rose-400 animate-pulse'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {activeTab === 'fusion' ? `${plasmaTempMillionK} MK` : `${coreTempC} °C`}
              </p>
              <span className="text-[10px] text-slate-500">
                {activeTab === 'fusion'
                  ? `طاقة حرارية ≈ ${fusionMetrics.tempKeV} keV`
                  : `الضغط الأولي: ${primaryPressureBar} bar`}
              </span>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/75 border-slate-800 col-span-2 sm:col-span-1">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] text-slate-400">الظاهرة الفيزيائية السائدة</span>
              <p className="text-xs font-bold text-sky-600 dark:text-sky-400 mt-1.5">
                {activeTab === 'fusion'
                  ? fusionCycle.aneutronic
                    ? '✨ اندماج لا-نيوتروني نظيف'
                    : '🧲 حصر مغناطيسي حلزوني'
                  : reactorDesign.hasCherenkovPool
                  ? '💙 إشعاع تشيرينكوف الأزرق نشط'
                  : '🟠 تبريد غاز الهيليوم الخامل'}
              </p>
              <span className="text-[10px] text-slate-500">
                {activeTab === 'fusion'
                  ? `ضغط البلازما β = ${fusionMetrics.betaPct}%`
                  : reactorDesign.shortLabel}
              </span>
            </CardContent>
          </Card>
        </div>

        {/* Main Navigation Tabs */}
        <Tabs dir="rtl" value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-full">
          <TabsList className="bg-slate-900/90 border border-slate-800 p-1.5 mb-6 rounded-xl h-auto w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
            <TabsTrigger
              value="fission"
              className="h-auto py-2.5 px-2.5 text-xs sm:text-sm whitespace-normal text-center flex items-center justify-center gap-1.5 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300"
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span>الانشطار والتفاعل المتسلسل</span>
            </TabsTrigger>
            <TabsTrigger
              value="fusion"
              className="h-auto py-2.5 px-2.5 text-xs sm:text-sm whitespace-normal text-center flex items-center justify-center gap-1.5 data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-300"
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span>اندماج التوكاماك والبلازما</span>
            </TabsTrigger>
            <TabsTrigger
              value="reactor"
              className="h-auto py-2.5 px-2.5 text-xs sm:text-sm whitespace-normal text-center flex items-center justify-center gap-1.5 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>غرفة تحكم المفاعل (3D)</span>
            </TabsTrigger>
            <TabsTrigger
              value="energy"
              className="h-auto py-2.5 px-2.5 text-xs sm:text-sm whitespace-normal text-center flex items-center justify-center gap-1.5 data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-300"
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>منحنى الربط وحاسبة E=mc²</span>
            </TabsTrigger>
            <TabsTrigger
              value="quiz"
              className="h-auto py-2.5 px-2.5 text-xs sm:text-sm whitespace-normal text-center flex items-center justify-center gap-1.5 data-[state=active]:bg-rose-500/20 data-[state=active]:text-rose-300"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>اختبار الفهم التكيفي</span>
            </TabsTrigger>
          </TabsList>

          {/* 3D Interactive Workbench (Fission, Fusion, Reactor) */}
          {(activeTab === 'fission' || activeTab === 'fusion' || activeTab === 'reactor') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left / Main 3D Viewport Column (8 cols) */}
              <div className="lg:col-span-8 space-y-4" ref={containerRef}>
                <Card className="bg-slate-900/90 border-slate-800 overflow-hidden shadow-2xl relative">
                  <CardHeader className="py-3 px-4 bg-slate-900/70 border-b border-slate-800/80 flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-slate-200">
                      <Sparkles className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      <span>
                        {activeTab === 'fission' &&
                          (fissionView === 'chain'
                            ? `شبكة التفاعل المتسلسل ثلاثية الأبعاد (تخصيب ${enrichmentPct}%)`
                            : `الغرفة النووية 3D: ${fissionTarget.label}`)}
                        {activeTab === 'fusion' && `مفاعل التوكاماك ثلاثي الأبعاد: ${fusionCycle.name}`}
                        {activeTab === 'reactor' && `التوأم الرقمي لقلب المفاعل: ${reactorDesign.name}`}
                      </span>
                    </CardTitle>

                    {/* Time-Dilation Speed & Fullscreen Controls */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950/80 p-0.5 text-[11px]">
                        {[
                          { s: 0, label: '⏸' },
                          { s: 0.25, label: '0.25×' },
                          { s: 1, label: '1×' },
                          { s: 2, label: '2×' },
                        ].map((sp) => (
                          <button
                            key={sp.s}
                            type="button"
                            onClick={() => setSimSpeed(sp.s)}
                            className={`px-2 py-0.5 rounded font-mono font-bold transition-all ${
                              simSpeed === sp.s
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                            title="سرعة المحاكاة الزمنية"
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-lg border border-slate-700 transition-all"
                        style={{ backgroundColor: '#1e293b', color: '#e2e8f0' }}
                        title="ملء الشاشة"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>

                  {/* Dedicated Non-Overlapping 3D Viewport Toolbar */}
                  <div
                    data-preserve-dark
                    className="px-3.5 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                    style={{ backgroundColor: '#0b1120' }}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'overview', label: 'منظور شامل' },
                          { id: 'nucleus', label: 'بؤرة النواة' },
                          { id: 'core', label: 'مقطع القلب' },
                          { id: 'tokamak', label: 'علوي حلقي' },
                        ] as const
                      ).map((preset) => {
                        const isActive = cameraPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setCameraPreset(preset.id)}
                            className="px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer border text-[11px]"
                            style={
                              isActive
                                ? {
                                    backgroundColor: '#059669',
                                    color: '#ffffff',
                                    borderColor: '#34d399',
                                  }
                                : {
                                    backgroundColor: '#1e293b',
                                    color: '#cbd5e1',
                                    borderColor: 'rgba(148, 163, 184, 0.3)',
                                  }
                            }
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {activeTab !== 'fission' && (
                        <button
                          type="button"
                          onClick={() => setCutawayView((v) => !v)}
                          className="px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 border transition-all"
                          style={{
                            backgroundColor: cutawayView ? '#0284c7' : '#1e293b',
                            color: '#ffffff',
                            borderColor: cutawayView ? '#38bdf8' : 'rgba(148,163,184,0.3)',
                          }}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          مقطع تشريحي
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowVectors((v) => !v)}
                        className="px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 border transition-all"
                        style={{
                          backgroundColor: showVectors ? '#0d9488' : '#1e293b',
                          color: '#ffffff',
                          borderColor: showVectors ? '#2dd4bf' : 'rgba(148,163,184,0.3)',
                        }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {activeTab === 'fusion' ? 'خطوط المجال' : 'مسارات النيوترونات'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLabels((v) => !v)}
                        className="px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 border transition-all"
                        style={{
                          backgroundColor: showLabels ? '#4f46e5' : '#1e293b',
                          color: '#ffffff',
                          borderColor: showLabels ? '#818cf8' : 'rgba(148,163,184,0.3)',
                        }}
                      >
                        <Tag className="w-3.5 h-3.5" />
                        التسميات
                      </button>
                    </div>
                  </div>

                  {/* 3D WebGL Canvas */}
                  <CardContent
                    data-preserve-dark
                    className="p-0 h-[460px] sm:h-[520px] relative overflow-hidden"
                    style={{ backgroundColor: '#020617' }}
                  >
                    <NuclearChamber3D
                      mode={chamberMode}
                      cameraPreset={cameraPreset}
                      cutaway={cutawayView}
                      showVectors={showVectors}
                      showLabels={showLabels}
                      simSpeed={simSpeed}
                      onSelectInspector={(id) => setSelectedInspectorId(id)}
                      fissionStage={fissionStage}
                      fissionTargetId={fissionTargetId}
                      neutronEnergy={neutronEnergy}
                      fissionOutcome={fissionOutcome}
                      fissionView={fissionView}
                      enrichmentPct={enrichmentPct}
                      fusionCycleId={fusionCycleId}
                      plasmaTempMillionK={plasmaTempMillionK}
                      magneticFieldTesla={magneticFieldTesla}
                      plasmaDensity={plasmaDensity}
                      fusionGainQ={fusionMetrics.gainQ}
                      isFusing={isFusing}
                      reactorDesignId={reactorDesignId}
                      controlRodPosition={controlRodPosition}
                      boronPpm={boronPpm}
                      coolantFlow={coolantFlow}
                      thermalPowerMW={thermalPowerMW}
                      coreTempC={coreTempC}
                      kEff={kEff}
                      isScrammed={isScrammed}
                    />

                    {/* Bottom Physics Equation & Interactive Guidance Overlay */}
                    <div
                      data-preserve-dark
                      className="absolute bottom-3 left-3 right-3 backdrop-blur-md px-3.5 py-2.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 z-20"
                      style={{
                        backgroundColor: 'rgba(15, 23, 42, 0.92)',
                        borderColor: 'rgba(71, 85, 105, 0.65)',
                        color: '#e2e8f0',
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span dir="ltr" className="font-mono text-emerald-300 font-bold">
                          {activeTab === 'fission' &&
                            (neutronEnergy === 'thermal'
                              ? fissionTarget.equationThermal
                              : fissionTarget.equationFast)}
                          {activeTab === 'fusion' && fusionCycle.equation}
                          {activeTab === 'reactor' &&
                            `${reactorDesign.shortLabel} | k_eff = ${kEff.toFixed(3)} | ρ = ${reactivityPcm} pcm`}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        اسحب للتدوير 360° • عجلة الماوس للتكبير • انقر أي عنصر لفحصه
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Interactive 3D Engineering Component Inspector Card */}
                <Card className="bg-slate-900/90 border-slate-800 shadow-lg">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                        <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
                          فاحص المكونات الهندسية ثلاثي الأبعاد (انقر على المجسم أو اختر أدناه):
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(activeTab === 'fission'
                          ? ['target_nucleus', 'incident_neutron', 'fission_fragment']
                          : activeTab === 'fusion'
                          ? ['plasma_torus', 'tokamak_coils']
                          : ['control_rods', 'fuel_assembly', 'moderator_pool', 'pressure_vessel']
                        ).map((cid) => {
                          const item = INSPECTOR_COMPONENTS_3D[cid];
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => setSelectedInspectorId(cid)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                                selectedInspectorId === cid
                                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {item.title.split('(')[0].trim()}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs">
                      <div>
                        <div className="font-bold text-slate-100 text-sm">{activeInspector.title}</div>
                        <div className="text-slate-400 mt-0.5">{activeInspector.subtitle}</div>
                        <div className="mt-2 inline-block px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                          {activeInspector.keyMetric}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400 font-semibold block mb-1">التركيب المادي والنووي:</span>
                        <p className="text-slate-200 leading-relaxed">{activeInspector.material}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 font-semibold block mb-1">الوظيفة الفيزيائية في المنظومة:</span>
                        <p className="text-slate-200 leading-relaxed">{activeInspector.physicsRole}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Live Cyber Telemetry HUD */}
                <CyberLabHUD
                  title={
                    activeTab === 'fission'
                      ? 'قياسات غرفة الانشطار النووي'
                      : activeTab === 'fusion'
                      ? 'قياسات بلازما التوكاماك ومعيار لوسون'
                      : 'قياسات غرفة تحكم المفاعل الذري'
                  }
                  metrics={hudMetrics}
                  waveformMode="pulse"
                  status={
                    (activeTab === 'reactor' && coreTempC >= reactorDesign.warningTempC) ||
                    (activeTab === 'fusion' && fusionMetrics.mhdUnstable)
                      ? 'danger'
                      : isScrammed
                      ? 'warning'
                      : 'nominal'
                  }
                />

                {/* Interactive Lab Challenges */}
                <LabChallengeEngine challenges={challenges} />
              </div>

              {/* Right Column: Rich Scientific Controls (4 cols) */}
              <div className="lg:col-span-4 space-y-4">
                {/* ==================== TAB 1: FISSION CONTROLS ==================== */}
                {activeTab === 'fission' && (
                  <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                    <CardHeader className="py-3 px-4 border-b border-slate-800">
                      <CardTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
                        <Radio className="w-4 h-4 text-emerald-400" />
                        إعدادات الانشطار والنظائر والنيوترونات
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                      {/* View Toggle: Single vs Chain */}
                      <div>
                        <label className="text-xs font-bold text-slate-300 block mb-1.5">نمط المحاكاة ثلاثية الأبعاد:</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFissionView('single');
                              setFissionStage('idle');
                            }}
                            className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all ${
                              fissionView === 'single'
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                                : 'border-slate-800 bg-slate-950/60 text-slate-400'
                            }`}
                          >
                            نواة مفردة (قطرة السائل)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFissionView('chain');
                              setFissionStage('idle');
                            }}
                            className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all ${
                              fissionView === 'chain'
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                                : 'border-slate-800 bg-slate-950/60 text-slate-400'
                            }`}
                          >
                            تفاعل متسلسل (3 أجيال)
                          </button>
                        </div>
                      </div>

                      {fissionView === 'single' ? (
                        <>
                          {/* Isotope Target Selector */}
                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1.5">اختر النظير النووي الهدف:</label>
                            <div className="grid grid-cols-2 gap-1.5">
                              {Object.values(FISSILE_TARGETS).map((iso) => (
                                <button
                                  key={iso.id}
                                  type="button"
                                  onClick={() => {
                                    setFissionTargetId(iso.id);
                                    setFissionStage('idle');
                                  }}
                                  className={`p-2.5 rounded-xl border text-right transition-all ${
                                    fissionTargetId === iso.id
                                      ? 'border-emerald-500 bg-emerald-500/15'
                                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span dir="ltr" className="font-mono font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                                      {iso.isotopeFormula}
                                    </span>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                                      {iso.id === 'u238' ? 'خصب' : 'انشطاري'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-300 mt-1 truncate">{iso.label.split('(')[0]}</div>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Neutron Energy Selector */}
                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1.5">طاقة النيوترون القاذف:</label>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setNeutronEnergy('thermal');
                                  setFissionStage('idle');
                                }}
                                className={`p-2.5 rounded-xl border text-right text-xs transition-all ${
                                  neutronEnergy === 'thermal'
                                    ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-bold'
                                    : 'border-slate-800 bg-slate-950/60 text-slate-400'
                                }`}
                              >
                                <div>حراري مُهدّأ</div>
                                <div dir="ltr" className="font-mono text-[10px] opacity-80">0.025 eV (بطيء)</div>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setNeutronEnergy('fast');
                                  setFissionStage('idle');
                                }}
                                className={`p-2.5 rounded-xl border text-right text-xs transition-all ${
                                  neutronEnergy === 'fast'
                                    ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold'
                                    : 'border-slate-800 bg-slate-950/60 text-slate-400'
                                }`}
                              >
                                <div>سريع غير مُهدّأ</div>
                                <div dir="ltr" className="font-mono text-[10px] opacity-80">2.0 MeV (سريع)</div>
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        /* Chain Reaction Enrichment Control */
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
                          <div className="flex justify-between items-center">
                            <label className="text-xs font-bold text-slate-300">نسبة تخصيب الوقود (²³⁵U):</label>
                            <span dir="ltr" className="text-xs font-mono font-extrabold text-emerald-500">
                              {enrichmentPct.toFixed(1)}%
                            </span>
                          </div>
                          <Slider
                            value={[enrichmentPct]}
                            min={0.7}
                            max={90}
                            step={0.5}
                            onValueChange={(v) => {
                              setEnrichmentPct(v[0]);
                              setFissionStage('idle');
                            }}
                          />
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {[
                              { v: 0.7, l: '0.7% طبيعي' },
                              { v: 4.5, l: '4.5% مفاعل PWR' },
                              { v: 20, l: '20% بحثي' },
                              { v: 85, l: '85% فوق حرج' },
                            ].map((p) => (
                              <button
                                key={p.v}
                                type="button"
                                onClick={() => {
                                  setEnrichmentPct(p.v);
                                  setFissionStage('idle');
                                }}
                                className="px-2 py-1 rounded-lg text-[11px] border border-slate-800 bg-slate-900 text-slate-300 hover:border-emerald-500/50"
                              >
                                {p.l}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Fire & Auto-Beam Controls */}
                      <div className="flex gap-2">
                        <Button
                          onClick={handleFireNeutron}
                          disabled={fissionStage !== 'idle'}
                          className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-2.5 shadow-lg shadow-emerald-500/20"
                        >
                          <Play className="w-4 h-4 ml-1.5" />
                          إطلاق النيوترون
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setAutoPulseFission((a) => !a)}
                          className={`border-slate-700 text-xs ${
                            autoPulseFission ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-slate-800 text-slate-300'
                          }`}
                          title="تشغيل حزمة نيوترونات متكررة تلقائياً"
                        >
                          {autoPulseFission ? <Pause className="w-4 h-4" /> : 'نبض آلي'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleResetFission}
                          disabled={fissionStage === 'idle' && !autoPulseFission}
                          className="border-slate-700 bg-slate-800 text-slate-300 px-3"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                      </div>

                      {/* Physics Readout Box */}
                      <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">التصنيف النووي:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {fissionTarget.classification}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">المقطع العرضي (σ_f):</span>
                          <span dir="ltr" className="font-mono font-bold text-sky-600 dark:text-sky-400">
                            {neutronEnergy === 'thermal'
                              ? `${fissionTarget.thermalCrossSectionBarns} barns`
                              : `${fissionTarget.fastCrossSectionBarns} barns`}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">عمر النصف للنظير:</span>
                          <span className="font-semibold text-slate-200">{fissionTarget.halfLife}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-2 leading-relaxed">
                          💡 {fissionTarget.scientificNote}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ==================== TAB 2: FUSION TOKAMAK CONTROLS ==================== */}
                {activeTab === 'fusion' && (
                  <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                    <CardHeader className="py-3 px-4 border-b border-slate-800">
                      <CardTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
                        <Flame className="w-4 h-4 text-purple-400" />
                        فيزياء بلازما التوكاماك ومعيار لوسون
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                      {/* Fuel Cycle Selector */}
                      <div>
                        <label className="text-xs font-bold text-slate-300 block mb-1.5">اختر دورة وقود الاندماج:</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.values(FUSION_CYCLES).map((cyc) => (
                            <button
                              key={cyc.id}
                              type="button"
                              onClick={() => setFusionCycleId(cyc.id)}
                              className={`p-2.5 rounded-xl border text-right transition-all ${
                                fusionCycleId === cyc.id
                                  ? 'border-purple-500 bg-purple-500/20'
                                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span dir="ltr" className="font-mono font-extrabold text-xs text-purple-600 dark:text-purple-300">
                                  {cyc.shortName}
                                </span>
                                {cyc.aneutronic && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                    لا-نيوتروني
                                  </span>
                                )}
                              </div>
                              <div dir="ltr" className="text-[11px] font-mono text-amber-500 mt-0.5">
                                Q = {cyc.qValueMeV} MeV
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 1-Click Benchmark Presets */}
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFusionCycleId('dt');
                            setPlasmaTempMillionK(150);
                            setMagneticFieldTesla(11.8);
                            setPlasmaDensity(2.1);
                            setIsFusing(true);
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-purple-500/40 bg-purple-500/10 text-purple-600 dark:text-purple-300"
                        >
                          ⚡ معايرة ITER (Q≥10)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFusionCycleId('dhe3');
                            setPlasmaTempMillionK(540);
                            setMagneticFieldTesla(12.5);
                            setPlasmaDensity(2.6);
                            setIsFusing(true);
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"
                        >
                          🚀 اندماج فضائي D-³He
                        </button>
                      </div>

                      {/* Plasma Temperature */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-300">حرارة البلازما (T)</label>
                          <span dir="ltr" className="text-xs font-mono font-bold text-purple-500 dark:text-purple-300">
                            {plasmaTempMillionK} MK ({fusionMetrics.tempKeV} keV)
                          </span>
                        </div>
                        <Slider
                          value={[plasmaTempMillionK]}
                          min={20}
                          max={680}
                          step={10}
                          onValueChange={(v) => setPlasmaTempMillionK(v[0])}
                        />
                        <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                          <span>20 MK</span>
                          <span>عتبة الدورة: {fusionCycle.ignitionTempMK} MK</span>
                          <span>680 MK</span>
                        </div>
                      </div>

                      {/* Toroidal Magnetic Field */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-300">المجال المغناطيسي الحاصر (B)</label>
                          <span dir="ltr" className="text-xs font-mono font-bold text-sky-500 dark:text-sky-300">
                            {magneticFieldTesla.toFixed(1)} Tesla
                          </span>
                        </div>
                        <Slider
                          value={[magneticFieldTesla]}
                          min={2.0}
                          max={13.0}
                          step={0.2}
                          onValueChange={(v) => setMagneticFieldTesla(v[0])}
                        />
                      </div>

                      {/* Plasma Ion Density */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-300">كثافة أيونات البلازما (n)</label>
                          <span dir="ltr" className="text-xs font-mono font-bold text-amber-500 dark:text-amber-300">
                            {plasmaDensity.toFixed(1)} × 10²⁰ m⁻³
                          </span>
                        </div>
                        <Slider
                          value={[plasmaDensity]}
                          min={0.3}
                          max={3.0}
                          step={0.1}
                          onValueChange={(v) => setPlasmaDensity(v[0])}
                        />
                      </div>

                      <Button
                        onClick={handleToggleFusion}
                        className={`w-full font-bold py-2.5 shadow-lg transition-all ${
                          isFusing
                            ? 'bg-amber-600 hover:bg-amber-500 text-white'
                            : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white'
                        }`}
                      >
                        <Flame className="w-4 h-4 ml-1.5" />
                        {isFusing ? 'إيقاف حقن التسخين والاندماج' : `إشعال بلازما ${fusionCycle.shortName}`}
                      </Button>

                      {/* Lawson & Stability Telemetry */}
                      <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">الحاصل الثلاثي (n·τ_E·T):</span>
                          <span
                            dir="ltr"
                            className={`font-mono font-bold ${
                              fusionMetrics.lawsonMet ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {fusionMetrics.tripleProduct} / {fusionCycle.lawsonThreshold} (×10²¹)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">استقرار البلازما المغناطيسي:</span>
                          <span
                            className={`font-bold ${
                              fusionMetrics.mhdUnstable ? 'text-rose-400' : 'text-emerald-400'
                            }`}
                          >
                            {fusionMetrics.mhdUnstable
                              ? '⚠️ تجاوز حد ترويون (β مرتفع — ارفع B!)'
                              : `مستقر مغناطيسياً (β = ${fusionMetrics.betaPct}%)`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-2 leading-relaxed">
                          💡 {fusionCycle.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ==================== TAB 3: REACTOR OPERATOR CONTROLS ==================== */}
                {activeTab === 'reactor' && (
                  <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                    <CardHeader className="py-3 px-4 border-b border-slate-800">
                      <CardTitle className="text-base font-bold text-slate-100 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <Gauge className="w-4 h-4 text-cyan-400" />
                          وحدة تحكم مشغّل المفاعل
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            isScrammed
                              ? 'border-rose-500 text-rose-400 bg-rose-500/10'
                              : Math.abs(kEff - 1) <= 0.015
                              ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                              : 'border-amber-500 text-amber-400 bg-amber-500/10'
                          }
                        >
                          {isScrammed ? 'SCRAM' : Math.abs(kEff - 1) <= 0.015 ? 'حرج مستقر' : kEff > 1 ? 'فوق حرج' : 'تحت حرج'}
                        </Badge>
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="p-4 space-y-3.5">
                      {/* Reactor Design Architecture Selector */}
                      <div>
                        <label className="text-xs font-bold text-slate-300 block mb-1.5">طراز المفاعل والمُهدّئ:</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {Object.values(REACTOR_DESIGNS).map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => handleSelectReactorDesign(d.id)}
                              className={`p-2 rounded-xl border text-center transition-all ${
                                reactorDesignId === d.id
                                  ? 'border-cyan-500 bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 font-bold'
                                  : 'border-slate-800 bg-slate-950/60 text-slate-400'
                              }`}
                            >
                              <div dir="ltr" className="text-xs font-mono font-extrabold">
                                {d.id.toUpperCase()}
                              </div>
                              <div className="text-[10px] truncate mt-0.5">
                                {d.id === 'pwr' ? 'ماء خفيف' : d.id === 'candu' ? 'ماء ثقيل' : 'غرافيت/هيليوم'}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 1-Click Engineering Scenarios & Auto-Pilot */}
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyReactorScenario('nominal')}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                        >
                          ✓ تشغيل قياسي
                        </button>
                        <button
                          type="button"
                          onClick={() => applyReactorScenario('startup')}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300"
                        >
                          إقلاع بارد
                        </button>
                        <button
                          type="button"
                          onClick={() => applyReactorScenario('loca')}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                        >
                          عطل مضخة تبريد
                        </button>
                        <button
                          type="button"
                          onClick={() => applyReactorScenario('xenon')}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold border border-purple-500/40 bg-purple-500/10 text-purple-600 dark:text-purple-300"
                        >
                          تسمم زينون-135
                        </button>
                      </div>

                      {/* Auto-Pilot PID & Auto-SCRAM Safety Interlock Switches */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isScrammed}
                          onClick={() => setAutoPilotPid((p) => !p)}
                          className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                            autoPilotPid
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                              : 'border-slate-800 bg-slate-950/60 text-slate-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          طيار التوازن PID
                        </button>
                        <button
                          type="button"
                          onClick={() => setAutoScramArmed((a) => !a)}
                          className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                            autoScramArmed
                              ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                              : 'border-slate-800 bg-slate-950/60 text-slate-400'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          حماية SCRAM آلية
                        </button>
                      </div>

                      {/* Control Rods */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-300">قضبان التحكم (Ag-In-Cd / B₄C)</label>
                          <span dir="ltr" className="text-xs font-mono font-bold text-amber-500 dark:text-amber-400">
                            {controlRodPosition.toFixed(0)}%
                          </span>
                        </div>
                        <Slider
                          value={[controlRodPosition]}
                          min={0}
                          max={100}
                          step={1}
                          disabled={isScrammed}
                          onValueChange={(v) => {
                            setAutoPilotPid(false);
                            setControlRodPosition(v[0]);
                          }}
                        />
                      </div>

                      {/* Soluble Boron Shim (for water reactors) */}
                      {reactorDesignId !== 'htgr' && (
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="text-xs font-semibold text-slate-300">تركيز البورون المذاب (Boron Shim)</label>
                            <span dir="ltr" className="text-xs font-mono font-bold text-emerald-500 dark:text-emerald-400">
                              {boronPpm} ppm
                            </span>
                          </div>
                          <Slider
                            value={[boronPpm]}
                            min={0}
                            max={2000}
                            step={25}
                            onValueChange={(v) => setBoronPpm(v[0])}
                          />
                        </div>
                      )}

                      {/* Primary Coolant Flow */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-300">تدفق مضخات التبريد الأولية</label>
                          <span dir="ltr" className="text-xs font-mono font-bold text-cyan-500 dark:text-cyan-400">
                            {coolantFlow}%
                          </span>
                        </div>
                        <Slider
                          value={[coolantFlow]}
                          min={15}
                          max={120}
                          step={5}
                          onValueChange={(v) => setCoolantFlow(v[0])}
                        />
                      </div>

                      {/* Steam Turbine Electrical Demand */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-300">حمل التوربين والمولد الكهربائي</label>
                          <span dir="ltr" className="text-xs font-mono font-bold text-sky-500 dark:text-sky-400">
                            {turbineLoadPct}% ({electricMWe} MWe)
                          </span>
                        </div>
                        <Slider
                          value={[turbineLoadPct]}
                          min={20}
                          max={100}
                          step={5}
                          onValueChange={(v) => setTurbineLoadPct(v[0])}
                        />
                      </div>

                      {/* Live Rolling Oscilloscope Chart */}
                      <div
                        data-preserve-dark
                        className="rounded-xl border border-slate-800 p-2.5 space-y-1.5"
                        style={{ backgroundColor: '#020617' }}
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span style={{ color: '#94a3b8' }}>راسم الإشارة الزمني الحي (آخر 45 قراءة)</span>
                          <div className="flex items-center gap-2 font-mono">
                            <span style={{ color: '#22d3ee' }}>● القدرة MWth</span>
                            <span style={{ color: '#fb7185' }}>● الحرارة °C</span>
                          </div>
                        </div>
                        <svg viewBox="0 0 340 86" className="w-full h-20">
                          <line x1="0" y1="43" x2="340" y2="43" stroke="rgba(148,163,184,0.14)" strokeDasharray="3 3" />
                          {chartSvg.powerPath && (
                            <path d={chartSvg.powerPath} fill="none" stroke="#22d3ee" strokeWidth="2.2" />
                          )}
                          {chartSvg.tempPath && (
                            <path d={chartSvg.tempPath} fill="none" stroke="#fb7185" strokeWidth="2" />
                          )}
                        </svg>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        💡 {reactorDesign.description} (معامل دوبلر الحراري:{' '}
                        <b dir="ltr">{reactorDesign.dopplerCoeffPcmPerC} pcm/°C</b>).
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Scientific Quick Summary Card */}
                <Card className="bg-slate-900/90 border-slate-800 shadow-lg">
                  <CardContent className="p-4 space-y-2 text-xs">
                    <div className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      {activeTab === 'fusion' ? EDUCATIONAL_CONTENT.fusion.title : EDUCATIONAL_CONTENT.fission.title}
                    </div>
                    <ul className="space-y-1 text-slate-400 list-disc pr-4 leading-relaxed">
                      {(activeTab === 'fusion'
                        ? EDUCATIONAL_CONTENT.fusion.facts
                        : EDUCATIONAL_CONTENT.fission.facts
                      ).map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Live AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentName="مختبر الفيزياء النووية والمفاعلات ثلاثي الأبعاد (3D Pro)"
                  currentMetrics={{
                    'القسم النشط':
                      activeTab === 'fission'
                        ? `الانشطار (${fissionTarget.isotopeFormula})`
                        : activeTab === 'fusion'
                        ? `التوكاماك (${fusionCycle.shortName})`
                        : `المفاعل (${reactorDesign.shortLabel})`,
                    'معامل الحرجية (k_eff)': Number(kEff.toFixed(3)),
                    'التفاعلية (pcm)': reactivityPcm,
                    'القدرة الحرارية (MWth)': thermalPowerMW,
                    'الكهرباء الصافية (MWe)': electricMWe,
                    'حرارة القلب (°C)': coreTempC,
                    'حرارة البلازما (MK)': plasmaTempMillionK,
                    'معامل كسب الاندماج (Q)': fusionMetrics.gainQ,
                  }}
                  hint={
                    activeTab === 'reactor'
                      ? 'راقب كيف يكبح معامل دوبلر الحراري السالب ارتفاع التفاعلية تلقائياً عندما تسخن قضبان الوقود.'
                      : activeTab === 'fusion'
                      ? 'قارن بين دورة D-T القياسية ودورة D-³He اللا-نيوترونية من حيث عتبة حرارة الاشتعال وحاصل لوسون الثلاثي.'
                      : 'جرّب قذف ²³⁸U بنيوترون بطيء ثم بنيوترون سريع لتكتشف الفرق الفيزيائي بين النواة الانشطارية والنواة الخصبة.'
                  }
                />
              </div>
            </div>
          )}

          {/* TAB 4: Binding Energy Curve & E=mc² Workbench */}
          {activeTab === 'energy' && <EnergyDisplay />}

          {/* TAB 5: Adaptive Nuclear Quiz */}
          {activeTab === 'quiz' && (
            <Card className="bg-slate-900/90 border-slate-800 p-5 sm:p-8 shadow-xl">
              <NuclearQuiz />
            </Card>
          )}
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default NuclearReactionsSimulation;
