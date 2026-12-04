import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Zap,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  Award,
  Activity,
  Sliders,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import confetti from 'canvas-confetti';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { CyberLabHUD } from '@/components/simulations/CyberLabHUD';
import { LiveAILabCoPilot } from '@/components/simulations/LiveAILabCoPilot';
import { LabChallengeEngine } from '@/components/simulations/LabChallengeEngine';
import { labSound } from '@/utils/labAudio';

type LaserMediumId = 'ruby' | 'hene' | 'ndyag';
type CameraPresetId = 'overview' | 'cavity' | 'mirror' | 'detector';

interface LaserMediumSpec {
  id: LaserMediumId;
  nameAr: string;
  formula: string;
  levels: 3 | 4;
  wavelengthNm: number;
  photonEnergyEv: number;
  beamColor: string;
  glowColor: string;
  pumpColor: string;
  crystalColor: string;
  smallSignalGainCoeff: number;
  internalLoss: number;
  maxOutputScaleMw: number;
  metastableLifetimeMs: string;
  summaryAr: string;
}

const LASER_MEDIA: LaserMediumSpec[] = [
  {
    id: 'ruby',
    nameAr: 'ليزر الياقوت (Ruby Crystal)',
    formula: 'Cr³⁺ : Al₂O₃',
    levels: 3,
    wavelengthNm: 694.3,
    photonEnergyEv: 1.79,
    beamColor: '#ff1e42',
    glowColor: '#fb7185',
    pumpColor: '#38bdf8',
    crystalColor: '#e11d48',
    smallSignalGainCoeff: 0.95,
    internalLoss: 0.05,
    maxOutputScaleMw: 195,
    metastableLifetimeMs: '3.0 ms',
    summaryAr: 'نظام ثلاثي المستويات؛ يحتاج لضخ عالٍ لتجاوز عتبة معكوس التعداد (N₂ > N₁) ويصدر ضوءاً أحمر عميقاً.',
  },
  {
    id: 'hene',
    nameAr: 'ليزر الهيليوم-نيون (He-Ne Gas)',
    formula: 'He : Ne (10:1)',
    levels: 4,
    wavelengthNm: 632.8,
    photonEnergyEv: 1.96,
    beamColor: '#ff4d2e',
    glowColor: '#fb923c',
    pumpColor: '#f59e0b',
    crystalColor: '#f97316',
    smallSignalGainCoeff: 0.85,
    internalLoss: 0.04,
    maxOutputScaleMw: 110,
    metastableLifetimeMs: '0.1 ms',
    summaryAr: 'نظام رباعي المستويات فائق التماسك الطيفي؛ يسهل فيه تحقيق معكوس التعداد بفضل تفريغ المستوى السفلي بسرعة.',
  },
  {
    id: 'ndyag',
    nameAr: 'ليزر النيوديميوم الأخضر (Nd:YAG SHG)',
    formula: 'Nd³⁺ : Y₃Al₅O₁₂',
    levels: 4,
    wavelengthNm: 532.0,
    photonEnergyEv: 2.33,
    beamColor: '#10b981',
    glowColor: '#34d399',
    pumpColor: '#a855f7',
    crystalColor: '#059669',
    smallSignalGainCoeff: 1.15,
    internalLoss: 0.035,
    maxOutputScaleMw: 220,
    metastableLifetimeMs: '0.23 ms',
    summaryAr: 'نظام رباعي المستويات عالي الكفاءة مع مضاعفة التردد لإنتاج شعاع ليزر أخضر عالي القدرة.',
  },
];

interface LaserPhysicsMetrics {
  n1Fraction: number;
  n2Fraction: number;
  inversionRatio: number; // N2 - N1 in [-1, 1]
  smallSignalGain: number;
  cavityLoss: number;
  thresholdPumpPercent: number;
  isLasing: boolean;
  outputPowerMw: number;
  intracavityPowerMw: number;
  coherencePercent: number;
  stimulatedRateFraction: number;
}

/**
 * Computes physically faithful steady-state population inversion, cavity threshold loss,
 * and coherent laser output power for both 3-level and 4-level optical resonator models.
 */
function computeLaserPhysics(
  medium: LaserMediumSpec,
  pumpPowerPercent: number,
  outputReflectivityPercent: number,
): LaserPhysicsMetrics {
  const pump = Math.max(0, Math.min(100, pumpPowerPercent)) / 100;
  const r2 = Math.max(0.45, Math.min(0.995, outputReflectivityPercent / 100));
  const r1 = 0.999; // Rear High-Reflector mirror

  // Population fractions on ground/lower laser level (n1) and upper metastable level (n2)
  let n2Fraction = 0;
  let n1Fraction = 1;
  if (medium.levels === 3) {
    // 3-level system: pumping excites from ground state 1 -> 3 -> metastable 2
    n2Fraction = pump / (pump + 0.36);
    n1Fraction = 1 - n2Fraction;
  } else {
    // 4-level system: lower laser level empties rapidly, so inversion starts immediately above pump > 0
    n2Fraction = Math.min(0.92, pump * 0.92);
    n1Fraction = Math.max(0.03, 0.14 * (1 - pump * 0.65));
  }

  const inversionFraction = n2Fraction - n1Fraction;
  // Round-trip mirror + internal cavity loss coefficient
  const mirrorLoss = -0.5 * Math.log(r1 * r2);
  const cavityLoss = medium.internalLoss + mirrorLoss;

  // Threshold pump fraction where medium.smallSignalGainCoeff * inversionFraction >= cavityLoss
  const requiredInversion = cavityLoss / medium.smallSignalGainCoeff;
  let thresholdPumpFraction = 1.05;
  if (medium.levels === 3) {
    // n2 - (1 - n2) = 2*n2 - 1 >= reqInv => n2 >= (1 + reqInv)/2 => pump/(pump+0.36) >= n2Req
    const n2Req = (1 + requiredInversion) / 2;
    if (n2Req < 0.96) {
      thresholdPumpFraction = (0.36 * n2Req) / Math.max(0.01, 1 - n2Req);
    }
  } else {
    // Approx threshold where pump*(0.92 + 0.091) - 0.14 >= reqInv
    thresholdPumpFraction = Math.max(0.05, (requiredInversion + 0.14) / 1.011);
  }

  const smallSignalGain = Math.max(0, inversionFraction * medium.smallSignalGainCoeff);
  const excessGain = smallSignalGain - cavityLoss;
  const isLasing = excessGain > 0 && pump > thresholdPumpFraction;

  // Useful output coupling factor T = 1 - R2 (too high R2 = high intracavity power, lower extraction; optimal R2 maximizes output!)
  const transmission = 1 - r2;
  const extractionEfficiency = transmission / Math.max(0.02, transmission + medium.internalLoss);
  const intracavityPowerMw = isLasing ? excessGain * medium.maxOutputScaleMw * 4.5 : 0;
  const outputPowerMw = isLasing
    ? Number((excessGain * medium.maxOutputScaleMw * extractionEfficiency * 1.45).toFixed(1))
    : 0;

  const coherencePercent = isLasing
    ? Math.min(99.8, Math.round(78 + (excessGain / Math.max(0.1, smallSignalGain)) * 21.8))
    : Math.round(pump * 18);

  const stimulatedRateFraction = isLasing
    ? Math.min(0.96, 0.55 + excessGain * 1.3)
    : Math.min(0.28, Math.max(0, n2Fraction * 0.25));

  return {
    n1Fraction: Number(n1Fraction.toFixed(2)),
    n2Fraction: Number(n2Fraction.toFixed(2)),
    inversionRatio: Number(inversionFraction.toFixed(2)),
    smallSignalGain: Number(smallSignalGain.toFixed(3)),
    cavityLoss: Number(cavityLoss.toFixed(3)),
    thresholdPumpPercent: Number(Math.min(100, Math.max(5, thresholdPumpFraction * 100)).toFixed(1)),
    isLasing,
    outputPowerMw,
    intracavityPowerMw: Number(intracavityPowerMw.toFixed(1)),
    coherencePercent,
    stimulatedRateFraction,
  };
}

interface LaserQuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const LASER_QUIZ_BANK: LaserQuizQuestion[] = [
  {
    id: 1,
    question: 'ما الشرط الأساسي الواجب تحققه داخل الوسط الفعّال لبدء التضخيم وإنتاج شعاع الليزر؟',
    options: [
      'أن يكون عدد الذرات في المستوى الأرضي أكبر بكثير من المستوى المتهيج.',
      'تحقيق «معكوس التعداد» بحيث يكون عدد الذرات في المستوى شبه المستقر (N₂) أكبر من المستوى الأدنى (N₁).',
      'رفع درجة حرارة المرآة العاكسة إلى 100% دون وجود وسط فعّال.',
      'إزالة المرآة النصف عاكسة تماماً لمنع ارتداد الفوتونات.',
    ],
    correctIndex: 1,
    explanation: 'عندما تصبح N₂ > N₁ (معكوس التعداد) تغلب احتمالية الانبعاث المستحث على الامتصاص، فتتضاعف الفوتونات المتماثلة بدلاً من امتصاصها.',
  },
  {
    id: 2,
    question: 'كيف يختلف الانبعاث المستحث (Stimulated Emission) عن الانبعاث التلقائي؟',
    options: [
      'ينتج فوتوناً عشوائي الاتجاه والطور مختلف التردد.',
      'يحفّز فيه فوتون ساقط ذرة متهيجة لإصدار فوتون ثانٍ مطابق تماماً في التردد والطور والاتجاه والاستقطاب.',
      'يحدث فقط في الذرات غير المتهيجة عند الصفر المطلق.',
      'يمتص الفوتون الساقط ولا يصدر أي إشعاع ضوئي.',
    ],
    correctIndex: 1,
    explanation: 'في الانبعاث المستحث يولّد الفوتون الساقط (hν = ΔE) فوتوناً نسخةً مطابقةً له تماماً في الطور والاتجاه والتردد، وهو سر التماسك العالي لليزر.',
  },
  {
    id: 3,
    question: 'لماذا يتطلب الليزر ثلاثي المستويات (مثل الياقوت 694.3 nm) طاقة ضخ أعلى من الليزر رباعي المستويات (مثل He-Ne)؟',
    options: [
      'لأن الليزر ثلاثي المستويات لا يحتوي على مرآة خلفية عاكسة.',
      'لأن المستوى السفلي لانتقال الليزر في الثلاثي هو نفسه المستوى الأرضي المزدحم أصلاً بالذرات، فيلزم ضخ أكثر من نصفها.',
      'لأن فوتونات الياقوت تتحرك أبطأ من سرعة الضوء.',
      'لأن الليزر الرباعي لا يحتاج إلى مصدر ضخ نهائياً.',
    ],
    correctIndex: 1,
    explanation: 'في النظام ثلاثي المستويات يجب رفع أكثر من 50% من الذرات من المستوى الأرضي لتحقيق N₂ > N₁، بينما في الرباعي يُفرغ المستوى السفلي سريعاً فتتحقق العتبة بسهولة.',
  },
  {
    id: 4,
    question: 'ما الوظيفة الفيزيائية للمستوى شبه المستقر (Metastable State) في الوسط الفعّال؟',
    options: [
      'تبريد الأنبوب الزجاجي ومنع ارتفاع حرارته.',
      'إبقاء الذرات متهيجة لزمن أطول نسبياً (بالميلي ثانية) لتتراكم ويحدث معكوس التعداد.',
      'تشتيت الفوتونات في جميع الاتجاهات لتقليل الشدة.',
      'تحويل الضوء الأحمر إلى أشعة سينية.',
    ],
    correctIndex: 1,
    explanation: 'يمتلك المستوى شبه المستقر عمر بقاء أطول بآلاف المرات من المستويات العادية، ما يسمح بتكدّس الذرات المتهيجة فوقه قبل هبوطها بالانبعاث المستحث.',
  },
  {
    id: 5,
    question: 'ما دور التجويف الرنيني البصري المكون من مرآة عاكسة 100% وأخرى نصف عاكسة؟',
    options: [
      'جعل الفوتونات الموازية لمحور التجويف ترتد مراراً لمضاعفة الانبعاث المستحث ثم السماح بخروج حزمة متماسكة.',
      'منع دخول الفوتونات للوسط الفعّال تماماً.',
      'تحويل الليزر إلى مصدر ضوء أبيض متعدد الألوان.',
      'تغيير شحنة الإلكترونات إلى شحنة موجبة.',
    ],
    correctIndex: 0,
    explanation: 'يردّ التجويف الفوتونات ذهاباً وإياباً داخل الوسط الفعّال لتتضاعف سلسلة الانبعاث المستحث على طول المحور نفسه ثم يخرج جزء منها عبر المرآة النصف عاكسة.',
  },
  {
    id: 6,
    question: 'أيّ عالم وضع الأساس النظري للانبعاث المستحث عام 1917 قبل اختراع أول ليزر بعقود؟',
    options: [
      'إسحاق نيوتن',
      'ألبرت أينشتاين',
      'روبرت بويل',
      'مايكل فاراداي',
    ],
    correctIndex: 1,
    explanation: 'تنبأ ألبرت أينشتاين عام 1917 بظاهرة الانبعاث المستحث ومعاملاتها (A و B) ضمن دراسته لتوازن الإشعاع الحراري مع الذرات.',
  },
  {
    id: 7,
    question: 'ماذا يحدث إذا جعلنا انعكاسية المرآة الأمامية النصف عاكسة 100% بالكامل نظرياً؟',
    options: [
      'يخرج أعلى شعاع ليزر ممكن نحو الهدف الخارجي.',
      'تتراكم الفوتونات داخل التجويف ولكن لا يخرج أي شعاع ليزر مفيد إلى الخارج.',
      'يتوقف الضخ الضوئي داخل الأنبوب.',
      'ينقلب طول موجة الليزر إلى فوق بنفسجي.',
    ],
    correctIndex: 1,
    explanation: 'المرآة الأمامية يجب أن تكون نصف عاكسة (مثلاً 90–98%) لترتد معظم الفوتونات للتضخيم ويسمح الجزء الباقي بنفاذ شعاع الليزر المفيد.',
  },
  {
    id: 8,
    question: 'ما الذي تعنيه خاصية «التماسك» (Coherence) في ضوء الليزر مقارنةً بمصباح الإضاءة العادي؟',
    options: [
      'أن موجات الليزر تتحرك بسرعات مختلفة في الفراغ.',
      'أن جميع موجات الفوتونات متوافقة في الطور والاتجاه والطول الموجي، ما يمنحها شدة وتركيزاً عالياً.',
      'أن شعاع الليزر ينتشر بسرعة في كل الزوايا بمجرد خروجه.',
      'أن الليزر يتكوّن من جميع ألوان الطيف المرئي معاً.',
    ],
    correctIndex: 1,
    explanation: 'التماسك الزماني والمكاني يعني تطابق الموجات في الطور والتردد والاتجاه، لذلك لا يتشتت شعاع الليزر بسهولة حتى عبر مسافات طويلة.',
  },
  {
    id: 9,
    question: 'ماذا يحدث لشعاع الخرج إذا كانت شدة الضخ أقل من «عتبة الليزر» (Threshold)؟',
    options: [
      'يصدر ليزر مضاعف الطاقة فجأة.',
      'يسود الانبعاث التلقائي وتفوق خسائر التجويف معامل الكسب فلا يتشكل شعاع ليزر متماسك.',
      'تتحول جميع الذرات إلى المستوى الثالث دائماً.',
      'تنكسر المرآة الخلفية تلقائياً.',
    ],
    correctIndex: 1,
    explanation: 'تحت العتبة يغلب الانبعاث التلقائي العشوائي والامتصاص وتكون الخسائر أعلى من الكسب، فلا يتحقق التضخيم الذاتي للشعاع.',
  },
  {
    id: 10,
    question: 'أيهما يمتلك طاقة فوتون أكبر: ليزر Nd:YAG الأخضر (532 nm) أم ليزر الياقوت الأحمر (694.3 nm)؟',
    options: [
      'ليزر الياقوت الأحمر لأن طوله الموجي أطول.',
      'ليزر Nd:YAG الأخضر لأن طاقة الفوتون تتناسب عكسياً مع الطول الموجي (E = hc / λ).',
      'يمتلكان الطاقة نفسها تماماً لأن كليهما ليزر.',
      'كلاهما يمتلك طاقة تساوي صفراً في الفراغ.',
    ],
    correctIndex: 1,
    explanation: 'حسب علاقة بلانك E = hc/λ، كلما قصر الطول الموجي زاد التردد وزادت طاقة الفوتون؛ لذا فوتون 532 nm (2.33 eV) أعلى طاقة من 694.3 nm (1.79 eV).',
  },
  {
    id: 11,
    question: 'ما نوع الضخ المستخدم عادةً لإثارة ذرات النيون في ليزر الهيليوم-نيون (He-Ne)؟',
    options: [
      'مصباح وميض زينون فقط.',
      'التفريغ الكهربائي في خليط الغاز حيث تنقل ذرات الهيليوم المهيجة طاقتها بالتصادم إلى ذرات النيون.',
      'التبريد بالنيتروجين السائل.',
      'إشعاع غاما النووي.',
    ],
    correctIndex: 1,
    explanation: 'يثار الهيليوم بالتفريغ الكهربائي ثم ينقل طاقته بالاصطدام الرنيني إلى ذرات النيون ذات المستويات المتقاربة طاقياً فتنتج خط 632.8 nm.',
  },
  {
    id: 12,
    question: 'لماذا لا تتوهج الفوتونات الخارجة من مخرج الليزر بألوان قوس قزح كضوء المصباح الأبيض؟',
    options: [
      'لأن الليزر «أحادي اللون» (Monochromatic) ناتج عن انتقال كمّي محدد ΔE بين مستويين فقط.',
      'لأن زجاج التجويف يمتص كل الألوان ويمنع أي ضوء.',
      'لأن سرعة الفوتونات تساوي صفراً داخل التجويف.',
      'لأن الذرات تفقد إلكتروناتها نهائياً.',
    ],
    correctIndex: 0,
    explanation: 'تنتج الفوتونات عن انتقال محدد بين مستويي طاقة ثابتين ΔE = hν، فتملك طولاً موجياً واحداً ضيق النطاق الطيفي (أحادي اللون).',
  },
];

const QUIZ_ROUND_SIZE = 4;

function selectNextLaserQuizRound(
  previousRoundIds: number[],
  alreadySeenIds: number[],
  excludedStartId: number | null,
): { nextQuestions: LaserQuizQuestion[]; nextSeenIds: number[] } {
  const unseen = LASER_QUIZ_BANK.filter((q) => !alreadySeenIds.includes(q.id));
  if (unseen.length >= QUIZ_ROUND_SIZE) {
    const batch = unseen.slice(0, QUIZ_ROUND_SIZE);
    return {
      nextQuestions: batch,
      nextSeenIds: [...alreadySeenIds, ...batch.map((q) => q.id)],
    };
  }

  const pool = [...LASER_QUIZ_BANK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const notInPrev = pool.filter((q) => !previousRoundIds.includes(q.id) && q.id !== excludedStartId);
  const inPrevOther = pool.filter((q) => previousRoundIds.includes(q.id) && q.id !== excludedStartId);
  const fallbackStart = pool.filter((q) => q.id === excludedStartId);
  const batch = [...notInPrev, ...inPrevOther, ...fallbackStart].slice(0, QUIZ_ROUND_SIZE);

  return {
    nextQuestions: batch,
    nextSeenIds: batch.map((q) => q.id),
  };
}

// =========================================================================
// 3D OPTICAL CAVITY & QUANTUM EMISSION SCENE
// =========================================================================
interface CavityCameraControllerProps {
  preset: CameraPresetId;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  isTransitioningRef: React.MutableRefObject<boolean>;
}

const CavityCameraController: React.FC<CavityCameraControllerProps> = ({
  preset,
  controlsRef,
  isTransitioningRef,
}) => {
  const targetPosRef = useRef(new THREE.Vector3(0.8, 2.3, 9.2));
  const targetLookAtRef = useRef(new THREE.Vector3(0.8, 0.2, 0));
  const lastPresetRef = useRef<CameraPresetId | null>(null);

  useEffect(() => {
    const pos = new THREE.Vector3(0.8, 2.3, 9.2);
    const look = new THREE.Vector3(0.8, 0.2, 0);

    if (preset === 'overview') {
      pos.set(0.8, 2.3, 9.2);
      look.set(0.8, 0.2, 0);
    } else if (preset === 'cavity') {
      pos.set(-0.6, 1.3, 5.2);
      look.set(-0.6, 0.3, 0);
    } else if (preset === 'mirror') {
      pos.set(2.2, 1.1, 3.8);
      look.set(1.6, 0.3, 0);
    } else if (preset === 'detector') {
      pos.set(4.5, 1.3, 4.4);
      look.set(4.3, 0.3, 0);
    }

    targetPosRef.current.copy(pos);
    targetLookAtRef.current.copy(look);

    if (lastPresetRef.current !== null && lastPresetRef.current !== preset) {
      isTransitioningRef.current = true;
    }
    lastPresetRef.current = preset;
  }, [preset, isTransitioningRef]);

  useFrame(({ camera }) => {
    if (!isTransitioningRef.current) return;
    camera.position.lerp(targetPosRef.current, 0.08);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAtRef.current, 0.08);
      controlsRef.current.update();
    } else {
      camera.lookAt(targetLookAtRef.current);
    }

    const posDone = camera.position.distanceTo(targetPosRef.current) < 0.05;
    const targetDone =
      !controlsRef.current || controlsRef.current.target.distanceTo(targetLookAtRef.current) < 0.05;
    if (posDone && targetDone) {
      camera.position.copy(targetPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLookAtRef.current);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    }
  });

  return null;
};

interface CavityElementsProps {
  medium: LaserMediumSpec;
  metrics: LaserPhysicsMetrics;
  pumpPower: number;
  mirrorReflectivity: number;
  isPlaying: boolean;
}

const ATOM_POSITIONS: Array<[number, number, number]> = Array.from({ length: 24 }, (_, idx) => {
  const t = idx / 24;
  const x = -2.1 + t * 3.1 + (idx % 2 === 0 ? 0.05 : -0.05);
  const angle = idx * 2.39996; // Golden angle spiral inside gain cylinder
  const r = 0.18 + ((idx * 7) % 5) * 0.085;
  return [x, 0.35 + Math.sin(angle) * r, Math.cos(angle) * r];
});

interface PhotonParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  stimulated: boolean;
}

const CavitySimulationMesh: React.FC<CavityElementsProps> = ({
  medium,
  metrics,
  pumpPower,
  mirrorReflectivity,
  isPlaying,
}) => {
  const photonsGroupRef = useRef<THREE.Group>(null);
  const beamCoreRef = useRef<THREE.Mesh>(null);
  const beamHaloRef = useRef<THREE.Mesh>(null);
  const impactSpotRef = useRef<THREE.Mesh>(null);
  const pumpCoilRef = useRef<THREE.Group>(null);

  const photonsState = useRef<PhotonParticle[]>(
    Array.from({ length: 28 }, (_, i) => ({
      x: -2.2 + (i / 28) * 3.8,
      y: 0.35 + (Math.sin(i * 1.7) * 0.32),
      z: Math.cos(i * 2.1) * 0.32,
      vx: i % 2 === 0 ? 0.14 : -0.14,
      vy: (Math.random() - 0.5) * 0.03,
      vz: (Math.random() - 0.5) * 0.03,
      stimulated: false,
    })),
  );

  const pumpIntensity = pumpPower / 100;
  const excitedAtomCount = Math.round(metrics.n2Fraction * ATOM_POSITIONS.length);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // Subtle pump flashlamp glow animation
    if (pumpCoilRef.current) {
      pumpCoilRef.current.children.forEach((child, idx) => {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity = pumpIntensity * (1.2 + Math.sin(t * 6 + idx) * 0.25);
        }
      });
    }

    // Pulse coherent laser beam slightly
    if (metrics.isLasing && beamCoreRef.current && beamHaloRef.current && impactSpotRef.current) {
      const pulse = 1 + Math.sin(t * 14) * 0.06;
      const powerFactor = Math.min(1.6, 0.55 + metrics.outputPowerMw / 120);
      beamCoreRef.current.scale.set(1, pulse * powerFactor, pulse * powerFactor);
      beamHaloRef.current.scale.set(1, pulse * powerFactor * 1.12, pulse * powerFactor * 1.12);
      impactSpotRef.current.scale.setScalar(pulse * (0.9 + powerFactor * 0.35));
    }

    if (!isPlaying || !photonsGroupRef.current) return;

    const stimulatedRatio = metrics.stimulatedRateFraction;
    const activePhotonCount = Math.max(4, Math.round(4 + pumpIntensity * 24));

    photonsState.current.forEach((p, i) => {
      const mesh = photonsGroupRef.current?.children[i] as THREE.Mesh | undefined;
      if (!mesh) return;

      if (i >= activePhotonCount) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;

      const isStimulated = i / activePhotonCount <= stimulatedRatio;
      p.stimulated = isStimulated;

      if (isStimulated) {
        // Coherent horizontal oscillation inside optical resonator [-2.75 .. +1.65]
        const speed = metrics.isLasing ? 0.19 : 0.13;
        p.vx = p.vx >= 0 ? speed : -speed;
        p.x += p.vx;
        p.y += (0.35 + ((i % 5) - 2) * 0.08 - p.y) * 0.14;
        p.z += (Math.sin(i * 1.3) * 0.14 - p.z) * 0.14;

        // Bounce cleanly between rear HR mirror (-2.75) and front Output Coupler (+1.65)
        if (p.x >= 1.65) {
          // Some photons escape out toward detector if lasing!
          if (metrics.isLasing && i % 4 === 0 && p.x < 4.1) {
            p.vx = 0.24;
          } else {
            p.x = 1.65;
            p.vx = -speed;
          }
        }
        if (metrics.isLasing && p.vx > 0.2 && p.x > 4.1) {
          p.x = -2.55;
          p.vx = speed;
        }
        if (p.x <= -2.75) {
          p.x = -2.75;
          p.vx = speed;
        }
      } else {
        // Spontaneous isotropic emission
        p.x += p.vx * 0.55;
        p.y += p.vy;
        p.z += p.vz;

        if (p.x > 1.6 || p.x < -2.6 || Math.hypot(p.y - 0.35, p.z) > 0.72) {
          p.x = -2.1 + Math.random() * 3.2;
          p.y = 0.35 + (Math.random() - 0.5) * 0.45;
          p.z = (Math.random() - 0.5) * 0.45;
          const a = Math.random() * Math.PI * 2;
          p.vx = Math.cos(a) * 0.09;
          p.vy = Math.sin(a) * 0.04;
          p.vz = (Math.random() - 0.5) * 0.04;
        }
      }

      mesh.position.set(p.x, p.y, p.z);
    });
  });

  return (
    <group>
      {/* Optical Precision Breadboard Rail Base */}
      <mesh position={[0.7, -0.95, 0]}>
        <boxGeometry args={[9.4, 0.24, 2.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0.7, -0.82, 0]}>
        <boxGeometry args={[9.0, 0.04, 0.9]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.25} metalness={0.5} />
      </mesh>

      {/* Rear Mirror (100% High Reflector at x = -2.9) */}
      <group position={[-2.9, 0.35, 0]}>
        <mesh position={[0, -0.92, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.75, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.92, 0.92, 0.16, 32]} />
          <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0.09, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.78, 0.78, 0.04, 32]} />
          <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.45} metalness={0.95} roughness={0.08} />
        </mesh>
        <Html position={[0, 1.25, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
          <div
            dir="rtl"
            data-preserve-dark
            className="pointer-events-none select-none px-2 py-0.5 rounded-lg border text-[10px] font-bold whitespace-nowrap"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', borderColor: '#facc15', color: '#fef08a' }}
          >
            مرآة خلفية 99.9%
          </div>
        </Html>
      </group>

      {/* Active Gain Medium Cylinder (Crystal / Gas Tube at x = -0.55) */}
      <group position={[-0.55, 0.35, 0]}>
        {/* Mounting cradle */}
        <mesh position={[-1.1, -0.9, 0]}>
          <cylinderGeometry args={[0.1, 0.14, 0.7, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[1.1, -0.9, 0]}>
          <cylinderGeometry args={[0.1, 0.14, 0.7, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
        </mesh>

        {/* Translucent Optical Medium */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.62, 0.62, 3.6, 32]} />
          <meshStandardMaterial
            color={medium.crystalColor}
            emissive={medium.beamColor}
            emissiveIntensity={0.12 + pumpIntensity * 0.45}
            transparent
            opacity={0.34}
            roughness={0.15}
            metalness={0.1}
          />
        </mesh>

        {/* Helical Optical Pump Coils around Gain Medium */}
        <group ref={pumpCoilRef}>
          {[-1.35, -0.8, -0.25, 0.3, 0.85, 1.35].map((cx, i) => (
            <mesh key={i} position={[cx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.72, 0.045, 12, 32]} />
              <meshStandardMaterial
                color={medium.pumpColor}
                emissive={medium.pumpColor}
                emissiveIntensity={pumpIntensity * 1.4}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>

        <Html position={[0, 1.25, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
          <div
            dir="rtl"
            data-preserve-dark
            className="pointer-events-none select-none px-2.5 py-0.5 rounded-lg border text-[10px] font-bold whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              borderColor: medium.glowColor,
              color: '#ffffff',
            }}
          >
            الوسط الفعّال ({medium.formula})
          </div>
        </Html>
      </group>

      {/* Quantum Atoms inside Crystal (Ground vs Excited Metastable State) */}
      <group>
        {ATOM_POSITIONS.map((pos, idx) => {
          const isExcited = idx < excitedAtomCount;
          return (
            <mesh key={idx} position={pos}>
              <sphereGeometry args={[isExcited ? 0.075 : 0.055, 12, 12]} />
              <meshStandardMaterial
                color={isExcited ? '#facc15' : '#64748b'}
                emissive={isExcited ? medium.glowColor : '#1e293b'}
                emissiveIntensity={isExcited ? 1.4 : 0.15}
              />
            </mesh>
          );
        })}
      </group>

      {/* Photons (Oscillating Stimulated vs Spontaneous) */}
      <group ref={photonsGroupRef}>
        {Array.from({ length: 28 }).map((_, idx) => (
          <mesh key={idx} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.036, 0.16, 6, 12]} />
            <meshBasicMaterial color={medium.glowColor} />
          </mesh>
        ))}
      </group>

      {/* Intracavity Standing Resonance Glow when Lasing */}
      {metrics.isLasing && (
        <mesh position={[-0.6, 0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.11, 0.11, 4.4, 24]} />
          <meshBasicMaterial color={medium.beamColor} transparent opacity={0.48} />
        </mesh>
      )}

      {/* Front Output Coupler Mirror (Partially Reflective at x = 1.75) */}
      <group position={[1.75, 0.35, 0]}>
        <mesh position={[0, -0.92, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.75, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.84, 0.09, 16, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.78, 0.78, 0.05, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.35}
            transparent
            opacity={0.42 + (mirrorReflectivity / 100) * 0.45}
            metalness={0.7}
            roughness={0.05}
          />
        </mesh>
        <Html position={[0, 1.25, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
          <div
            dir="rtl"
            data-preserve-dark
            className="pointer-events-none select-none px-2 py-0.5 rounded-lg border text-[10px] font-bold whitespace-nowrap"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', borderColor: '#38bdf8', color: '#bae6fd' }}
          >
            مرآة خروج ({mirrorReflectivity}%)
          </div>
        </Html>
      </group>

      {/* Output Coherent Laser Beam (x = 1.78 -> x = 4.35) */}
      {metrics.isLasing && (
        <group position={[3.06, 0.35, 0]}>
          <mesh ref={beamCoreRef} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 2.55, 20]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh ref={beamHaloRef} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.13, 0.13, 2.55, 20]} />
            <meshBasicMaterial color={medium.beamColor} transparent opacity={0.42} />
          </mesh>
        </group>
      )}

      {/* Optical Power Meter Target Sensor at x = 4.38 */}
      <group position={[4.38, 0.35, 0]}>
        <mesh position={[0, -0.92, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.75, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.26, 1.5, 1.5]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[-0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.52, 0.52, 0.03, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
        </mesh>

        {/* Glowing Laser Spot on Sensor */}
        <mesh ref={impactSpotRef} position={[-0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]} visible={metrics.isLasing}>
          <cylinderGeometry args={[0.18, 0.18, 0.02, 24]} />
          <meshBasicMaterial color={medium.beamColor} />
        </mesh>

        <Html position={[0, 1.25, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
          <div
            dir="rtl"
            data-preserve-dark
            className="pointer-events-none select-none px-2.5 py-0.5 rounded-lg border text-[10px] font-bold whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.94)',
              borderColor: metrics.isLasing ? medium.beamColor : '#64748b',
              color: metrics.isLasing ? '#ffffff' : '#94a3b8',
            }}
          >
            {metrics.isLasing ? `⚡ ${metrics.outputPowerMw.toFixed(1)} mW` : 'انتظار تجاوز العتبة'}
          </div>
        </Html>
      </group>
    </group>
  );
};

// =========================================================================
// SVG INTERACTIVE ENERGY-LEVEL TRANSITION DIAGRAM
// =========================================================================
const EnergyLevelDiagram: React.FC<{ medium: LaserMediumSpec; metrics: LaserPhysicsMetrics }> = ({
  medium,
  metrics,
}) => {
  const groundBarW = Math.round(metrics.n1Fraction * 130);
  const metaBarW = Math.round(metrics.n2Fraction * 130);

  return (
    <div
      data-preserve-dark
      className="rounded-xl p-4 border"
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        color: '#FFFFFF',
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold" style={{ color: '#7DD3FC' }}>
          مخطط مستويات الطاقة الكمية ({medium.levels} مستويات)
        </span>
        <Badge
          variant="outline"
          className="text-[10px] font-mono"
          style={{
            borderColor: metrics.inversionRatio > 0 ? '#34D399' : '#F59E0B',
            color: metrics.inversionRatio > 0 ? '#6EE7B7' : '#FDE68A',
          }}
        >
          ΔN = {metrics.inversionRatio > 0 ? `+${metrics.inversionRatio}` : metrics.inversionRatio}
        </Badge>
      </div>

      <svg viewBox="0 0 360 220" className="w-full h-auto block">
        {/* Level E3 (Pump Band) */}
        <line x1="40" y1="34" x2="210" y2="34" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 3" />
        <text x="220" y="38" fill="#7dd3fc" fontSize="11" fontWeight="700">
          E₃ (نطاق الضخ)
        </text>

        {/* Level E2 (Metastable Upper Laser Level) */}
        <line x1="40" y1="88" x2="210" y2="88" stroke="#facc15" strokeWidth="3.5" />
        <rect x="42" y="75" width={Math.max(4, metaBarW)} height="9" rx="4" fill="#facc15" opacity="0.88" />
        <text x="220" y="92" fill="#fde047" fontSize="11" fontWeight="700">
          E₂ شبه المستقر ({Math.round(metrics.n2Fraction * 100)}%)
        </text>

        {/* Optional Level E_low in 4-level system */}
        {medium.levels === 4 && (
          <>
            <line x1="40" y1="146" x2="210" y2="146" stroke="#a855f7" strokeWidth="2.5" />
            <text x="220" y="150" fill="#d8b4fe" fontSize="10" fontWeight="600">
              E_low (تفريغ سريع)
            </text>
          </>
        )}

        {/* Ground State E1 */}
        <line x1="40" y1="194" x2="210" y2="194" stroke="#94a3b8" strokeWidth="3.5" />
        <rect x="42" y="181" width={Math.max(4, groundBarW)} height="9" rx="4" fill="#64748b" opacity="0.9" />
        <text x="220" y="198" fill="#cbd5e1" fontSize="11" fontWeight="700">
          E₁ الأرضي ({Math.round(metrics.n1Fraction * 100)}%)
        </text>

        {/* Arrow 1: Optical Pumping E1 -> E3 */}
        <line x1="68" y1="192" x2="68" y2="42" stroke={medium.pumpColor} strokeWidth="2.5" />
        <polygon points="68,35 63,46 73,46" fill={medium.pumpColor} />
        <text x="12" y="118" fill={medium.pumpColor} fontSize="10" fontWeight="700">
          ضخ
        </text>

        {/* Arrow 2: Fast non-radiative decay E3 -> E2 */}
        <line x1="120" y1="36" x2="120" y2="80" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3 2" />
        <polygon points="120,86 116,76 124,76" fill="#94a3b8" />

        {/* Arrow 3: Stimulated Lasing Transition */}
        <line
          x1="168"
          y1="90"
          x2="168"
          y2={medium.levels === 4 ? 138 : 186}
          stroke={medium.beamColor}
          strokeWidth={metrics.isLasing ? '4' : '2'}
        />
        <polygon
          points={medium.levels === 4 ? '168,144 162,133 174,133' : '168,192 162,181 174,181'}
          fill={medium.beamColor}
        />
        <text x="176" y={medium.levels === 4 ? 120 : 142} fill={medium.glowColor} fontSize="11" fontWeight="700">
          {medium.wavelengthNm} nm
        </text>

        {/* Arrow 4: Fast E_low -> E1 in 4-level */}
        {medium.levels === 4 && (
          <>
            <line x1="145" y1="148" x2="145" y2="186" stroke="#c084fc" strokeWidth="2" strokeDasharray="3 2" />
            <polygon points="145,192 141,182 149,182" fill="#c084fc" />
          </>
        )}
      </svg>
    </div>
  );
};

// =========================================================================
// MAIN LASER PHYSICS SIMULATION PAGE
// =========================================================================
export default function LaserPhysicsSimulation() {
  const navigate = useNavigate();

  const [selectedMedium, setSelectedMedium] = useState<LaserMediumSpec>(LASER_MEDIA[2]); // Default Nd:YAG 532nm
  const [pumpPower, setPumpPower] = useState<number>(62);
  const [mirrorReflectivity, setMirrorReflectivity] = useState<number>(92);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [activeTab, setActiveTab] = useState<string>('lab');

  // Rotating non-repeating Quiz State (12-question bank)
  const [quizRoundQuestions, setQuizRoundQuestions] = useState<LaserQuizQuestion[]>(() =>
    LASER_QUIZ_BANK.slice(0, QUIZ_ROUND_SIZE),
  );
  const [seenQuizIds, setSeenQuizIds] = useState<number[]>(() =>
    LASER_QUIZ_BANK.slice(0, QUIZ_ROUND_SIZE).map((q) => q.id),
  );
  const [quizRoundNumber, setQuizRoundNumber] = useState<number>(1);
  const [quizQuestionIndex, setQuizQuestionIndex] = useState<number>(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioningRef = useRef<boolean>(false);

  const handleControlsStart = useCallback(() => {
    isTransitioningRef.current = false;
  }, []);

  const metrics = useMemo(
    () => computeLaserPhysics(selectedMedium, pumpPower, mirrorReflectivity),
    [selectedMedium, pumpPower, mirrorReflectivity],
  );

  // Characteristic Power vs Pump Curve data
  const thresholdCurveData = useMemo(() => {
    const pts: Array<{ pump: number; powerMw: number }> = [];
    for (let p = 0; p <= 100; p += 5) {
      const m = computeLaserPhysics(selectedMedium, p, mirrorReflectivity);
      pts.push({ pump: p, powerMw: m.outputPowerMw });
    }
    return pts;
  }, [selectedMedium, mirrorReflectivity]);

  const handleResetLab = () => {
    setSelectedMedium(LASER_MEDIA[2]);
    setPumpPower(62);
    setMirrorReflectivity(92);
    setCameraPreset('overview');
    setIsPlaying(true);
    labSound.playLaserPulse(520);
  };

  const currentQuizQuestion = quizRoundQuestions[quizQuestionIndex] ?? LASER_QUIZ_BANK[0];

  const handleQuizSubmit = (optIdx: number) => {
    if (quizSubmitted || quizCompleted) return;
    setQuizAnswer(optIdx);
    setQuizSubmitted(true);
    if (optIdx === currentQuizQuestion.correctIndex) {
      setQuizScore((prev) => prev + 1);
      labSound.playSuccessChime();
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
    }
  };

  const handleNextQuizQuestion = () => {
    if (quizQuestionIndex < quizRoundQuestions.length - 1) {
      setQuizQuestionIndex((prev) => prev + 1);
      setQuizAnswer(null);
      setQuizSubmitted(false);
    } else {
      setQuizCompleted(true);
    }
  };

  const handleResetQuiz = () => {
    const prevIds = quizRoundQuestions.map((q) => q.id);
    const startId = quizRoundQuestions[quizQuestionIndex]?.id ?? quizRoundQuestions[0]?.id ?? null;
    const { nextQuestions, nextSeenIds } = selectNextLaserQuizRound(prevIds, seenQuizIds, startId);
    setQuizRoundQuestions(nextQuestions);
    setSeenQuizIds(nextSeenIds);
    setQuizRoundNumber((prev) => prev + 1);
    setQuizQuestionIndex(0);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizScore(0);
    setQuizCompleted(false);
  };

  return (
    <div data-preserve-dark className="min-h-screen bg-slate-950 text-slate-100 flex flex-col" dir="rtl">
      <StarField starCount={70} speed={0.18} />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-24 pb-16 relative z-10 space-y-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate('/experiments')}
              className="mb-2 p-0 h-auto font-normal flex items-center gap-2"
              style={{ color: '#94A3B8' }}
            >
              <ArrowLeft className="w-4 h-4 ml-1" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-center gap-3">
              <div
                className="p-3 rounded-2xl shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${selectedMedium.beamColor}, #0284c7)`,
                  boxShadow: `0 8px 24px ${selectedMedium.beamColor}40`,
                }}
              >
                <Zap className="w-7 h-7" style={{ color: '#FFFFFF' }} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ color: '#FFFFFF' }}>
                    فيزياء الليزر والتجويف الرنيني 3D Pro
                  </h1>
                  <Badge
                    variant="outline"
                    className="font-mono text-xs"
                    style={{
                      borderColor: selectedMedium.glowColor,
                      color: '#FFFFFF',
                      backgroundColor: `${selectedMedium.beamColor}30`,
                    }}
                  >
                    λ = {selectedMedium.wavelengthNm} nm
                  </Badge>
                </div>
                <p className="text-xs sm:text-sm mt-0.5" style={{ color: '#CBD5E1' }}>
                  محاكاة تفاعلية ثلاثية الأبعاد للانبعاث المستحث، معكوس التعداد، وعتبة التضخيم الليزري
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="gap-1.5 font-semibold"
              style={{ backgroundColor: '#1E293B', borderColor: '#38BDF8', color: '#FFFFFF' }}
            >
              {isPlaying ? <Pause className="w-4 h-4 text-amber-400" /> : <Play className="w-4 h-4 text-emerald-400" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetLab}
              className="gap-1.5 font-semibold"
              style={{ backgroundColor: '#1E293B', borderColor: '#64748B', color: '#FFFFFF' }}
            >
              <RotateCcw className="w-4 h-4 text-sky-400" />
              إعادة الضبط
            </Button>
          </div>
        </div>

        {/* CyberLab Live Telemetry HUD */}
        <CyberLabHUD
          title="منصة قياس الرنين البصري ومعكوس التعداد"
          statusBadge={metrics.isLasing ? 'LASING ACTIVE • COHERENT' : 'BELOW THRESHOLD • SPONTANEOUS'}
          showWaveform={true}
          waveformColor={metrics.isLasing ? selectedMedium.beamColor : '#64748b'}
          waveformSpeed={metrics.isLasing ? 2.1 : 0.4}
          metrics={[
            {
              id: 'out-power',
              label: 'قدرة شعاع الليزر',
              value: metrics.outputPowerMw,
              unit: 'mW',
              color: metrics.isLasing ? 'text-emerald-400' : 'text-slate-400',
              progressPercent: Math.min(100, (metrics.outputPowerMw / 180) * 100),
              trend: metrics.isLasing ? 'up' : 'stable',
            },
            {
              id: 'pop-inv',
              label: 'معكوس التعداد (ΔN)',
              value: metrics.inversionRatio > 0 ? `+${metrics.inversionRatio}` : `${metrics.inversionRatio}`,
              unit: '',
              color: metrics.inversionRatio > 0 ? 'text-amber-400' : 'text-rose-400',
              progressPercent: Math.max(0, Math.min(100, (metrics.inversionRatio + 1) * 50)),
              trend: metrics.inversionRatio > 0 ? 'up' : 'down',
            },
            {
              id: 'photon-e',
              label: 'طاقة الفوتون (hν)',
              value: selectedMedium.photonEnergyEv,
              unit: 'eV',
              color: 'text-cyan-400',
              progressPercent: (selectedMedium.photonEnergyEv / 3.0) * 100,
              trend: 'stable',
            },
            {
              id: 'coherence',
              label: 'التماسك الطيفي',
              value: metrics.coherencePercent,
              unit: '%',
              color: metrics.isLasing ? 'text-purple-400' : 'text-slate-400',
              progressPercent: metrics.coherencePercent,
              trend: 'stable',
            },
          ]}
        />

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList
            className="grid w-full grid-cols-2 sm:grid-cols-4 p-1 rounded-xl border border-slate-800"
            style={{ backgroundColor: '#0F172A' }}
          >
            <TabsTrigger
              value="lab"
              className="gap-1.5 text-xs sm:text-sm font-semibold"
              style={
                activeTab === 'lab'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { color: '#CBD5E1' }
              }
            >
              <Eye className="w-4 h-4" />
              التجويف الليزري 3D
            </TabsTrigger>
            <TabsTrigger
              value="curve"
              className="gap-1.5 text-xs sm:text-sm font-semibold"
              style={
                activeTab === 'curve'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { color: '#CBD5E1' }
              }
            >
              <Activity className="w-4 h-4" />
              منحنى العتبة والمستويات
            </TabsTrigger>
            <TabsTrigger
              value="theory"
              className="gap-1.5 text-xs sm:text-sm font-semibold"
              style={
                activeTab === 'theory'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { color: '#CBD5E1' }
              }
            >
              <BookOpen className="w-4 h-4" />
              الفيزياء النظرية لليزر
            </TabsTrigger>
            <TabsTrigger
              value="quiz"
              className="gap-1.5 text-xs sm:text-sm font-semibold"
              style={
                activeTab === 'quiz'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { color: '#CBD5E1' }
              }
            >
              <Award className="w-4 h-4" />
              اختبار الفهم ({LASER_QUIZ_BANK.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Optical Cavity */}
          <TabsContent value="lab" className="mt-4 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left/Main 3D Scene (8 cols) */}
              <div className="lg:col-span-8 space-y-4">
                <Card
                  data-preserve-dark
                  className="overflow-hidden border"
                  style={{
                    backgroundColor: '#0F172A',
                    borderColor: 'rgba(56, 189, 248, 0.45)',
                    boxShadow: '0 0 28px rgba(56, 189, 248, 0.14)',
                  }}
                >
                  <CardHeader
                    className="py-3 px-4 border-b border-slate-800 flex flex-row flex-wrap items-center justify-between gap-2"
                    style={{ backgroundColor: 'rgba(15, 23, 42, 0.95)' }}
                  >
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2" style={{ color: '#FFFFFF' }}>
                      <Sparkles className="w-4 h-4 text-sky-400" />
                      التجويف الرنيني البصري ثلاثي الأبعاد (Optical Cavity)
                    </CardTitle>

                    {/* Camera Presets */}
                    <div className="flex items-center gap-1 p-1 rounded-xl border border-slate-700" style={{ backgroundColor: '#020617' }}>
                      {(
                        [
                          { id: 'overview', label: 'عام' },
                          { id: 'cavity', label: 'الوسط الفعّال' },
                          { id: 'mirror', label: 'مرآة الخروج' },
                          { id: 'detector', label: 'الكاشف' },
                        ] as const
                      ).map((cam) => {
                        const active = cameraPreset === cam.id;
                        return (
                          <Button
                            key={cam.id}
                            size="sm"
                            variant="ghost"
                            onClick={() => setCameraPreset(cam.id)}
                            className="h-7 px-2.5 text-xs rounded-lg font-semibold"
                            style={{
                              backgroundColor: active ? '#0284C7' : 'transparent',
                              color: active ? '#FFFFFF' : '#CBD5E1',
                            }}
                          >
                            {cam.label}
                          </Button>
                        );
                      })}
                    </div>
                  </CardHeader>

                  <CardContent className="p-0 relative">
                    <div
                      dir="ltr"
                      data-preserve-dark
                      className="w-full h-[55vh] lg:h-[500px] relative bg-slate-950 overflow-hidden overscroll-contain touch-none"
                    >
                      <Canvas
                        camera={{ position: [0.8, 2.3, 9.2], fov: 44 }}
                        gl={{ antialias: true, alpha: false }}
                        style={{ width: '100%', height: '100%', display: 'block' }}
                      >
                        <color attach="background" args={['#060916']} />
                        <ambientLight intensity={0.65} />
                        <pointLight position={[6, 8, 8]} intensity={1.3} color="#ffffff" />
                        <pointLight position={[-6, -4, -6]} intensity={0.7} color="#38bdf8" />

                        <CavityCameraController
                          preset={cameraPreset}
                          controlsRef={controlsRef}
                          isTransitioningRef={isTransitioningRef}
                        />
                        <OrbitControls
                          ref={controlsRef}
                          makeDefault
                          enableDamping
                          dampingFactor={0.06}
                          enableZoom
                          zoomSpeed={0.9}
                          minDistance={3.2}
                          maxDistance={16}
                          onStart={handleControlsStart}
                        />

                        <CavitySimulationMesh
                          medium={selectedMedium}
                          metrics={metrics}
                          pumpPower={pumpPower}
                          mirrorReflectivity={mirrorReflectivity}
                          isPlaying={isPlaying}
                        />
                      </Canvas>

                      {/* Bottom status overlay inside 3D frame */}
                      <div
                        dir="rtl"
                        data-preserve-dark
                        className="absolute bottom-3 left-3 right-3 px-3.5 py-2 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 pointer-events-none"
                        style={{
                          backgroundColor: 'rgba(15, 23, 42, 0.9)',
                          borderColor: metrics.isLasing ? selectedMedium.beamColor : 'rgba(148, 163, 184, 0.35)',
                          color: '#F8FAFC',
                        }}
                      >
                        <span>
                          {metrics.isLasing
                            ? `🚀 تم تجاوز العتبة (${metrics.thresholdPumpPercent}%)! التضخيم المستحث يولد شعاعاً متماسكاً بقدرة ${metrics.outputPowerMw.toFixed(1)} mW`
                            : `💡 تحت عتبة الليزر (${metrics.thresholdPumpPercent}%): ارفع شدة الضخ الضوئي لتحقيق معكوس التعداد وتغلب الكسب على خسائر التجويف.`}
                        </span>
                        <span className="font-mono text-[11px]" style={{ color: '#7DD3FC' }}>
                          g₀ = {metrics.smallSignalGain} | α = {metrics.cavityLoss}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Live Energy Diagram right below 3D scene */}
                <EnergyLevelDiagram medium={selectedMedium} metrics={metrics} />
              </div>

              {/* Right Controls & CoPilot & Challenges (4 cols) */}
              <div className="lg:col-span-4 space-y-4">
                <Card
                  data-preserve-dark
                  className="border p-4 space-y-5"
                  style={{
                    backgroundColor: '#0F172A',
                    borderColor: 'rgba(56, 189, 248, 0.4)',
                    color: '#FFFFFF',
                  }}
                >
                  <div className="flex items-center gap-2 font-bold text-sm" style={{ color: '#7DD3FC' }}>
                    <Sliders className="w-4 h-4 text-sky-400" />
                    ضبط الوسط الفعّال والتجويف
                  </div>

                  {/* Medium Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold block" style={{ color: '#E2E8F0' }}>
                      اختر الوسط الفعّال (Gain Medium):
                    </label>
                    <div className="space-y-2">
                      {LASER_MEDIA.map((m) => {
                        const active = selectedMedium.id === m.id;
                        return (
                          <button
                            key={m.id}
                            onClick={() => {
                              setSelectedMedium(m);
                              labSound.playLaserPulse(580);
                            }}
                            className="w-full p-2.5 rounded-xl border text-right transition-all"
                            style={{
                              backgroundColor: active ? 'rgba(30, 58, 95, 0.72)' : 'rgba(30, 41, 59, 0.6)',
                              borderColor: active ? m.glowColor : 'rgba(71, 85, 105, 0.6)',
                              color: '#FFFFFF',
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold">{m.nameAr}</span>
                              <span
                                className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full"
                                style={{ backgroundColor: `${m.beamColor}35`, color: '#FFFFFF', border: `1px solid ${m.glowColor}` }}
                              >
                                {m.wavelengthNm} nm
                              </span>
                            </div>
                            <p className="text-[11px] mt-1 leading-relaxed" style={{ color: '#CBD5E1' }}>
                              {m.levels} مستويات • {m.formula} • عمر شبه مستقر {m.metastableLifetimeMs}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pump Power Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span style={{ color: '#E2E8F0' }}>شدة الضخ البصري / الكهربائي:</span>
                      <span className="font-mono font-bold" style={{ color: '#FACC15' }}>
                        {pumpPower}%
                      </span>
                    </div>
                    <Slider
                      value={[pumpPower]}
                      min={0}
                      max={100}
                      step={1}
                      onValueChange={([v]) => setPumpPower(v)}
                    />
                    <div className="flex justify-between text-[11px]" style={{ color: '#94A3B8' }}>
                      <span>عتبة الليزر: {metrics.thresholdPumpPercent}%</span>
                      <span>{metrics.isLasing ? '✅ حالة انبعاث مستحث' : '⏳ دون العتبة'}</span>
                    </div>
                  </div>

                  {/* Output Coupler Mirror Reflectivity */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span style={{ color: '#E2E8F0' }}>انعكاسية مرآة الخروج (R₂):</span>
                      <span className="font-mono font-bold" style={{ color: '#38BDF8' }}>
                        {mirrorReflectivity}% (نفاذية {100 - mirrorReflectivity}%)
                      </span>
                    </div>
                    <Slider
                      value={[mirrorReflectivity]}
                      min={55}
                      max={99}
                      step={1}
                      onValueChange={([v]) => setMirrorReflectivity(v)}
                    />
                    <p className="text-[11px]" style={{ color: '#94A3B8' }}>
                      إذا كانت R₂ قريبة جداً من 99% تزداد الطاقة الداخلية لكن يقل الشعاع النافذ للخارج!
                    </p>
                  </div>
                </Card>

                {/* Live AI CoPilot */}
                <LiveAILabCoPilot
                  simName="فيزياء الليزر والتجويف الرنيني 3D"
                  subject="physics"
                  liveHint={
                    metrics.isLasing
                      ? `الوسط (${selectedMedium.nameAr}) في حالة ليزر نشطة بقدرة ${metrics.outputPowerMw} mW وتماسك ${metrics.coherencePercent}%؛ لاحظ أن زيادة R₂ إلى 99% تقلل الخسارة لكنها تحجب خروج الشعاع.`
                      : `معامل الكسب (${metrics.smallSignalGain}) ما زال أقل من خسارة التجويف (${metrics.cavityLoss}). ارفع شدة الضخ فوق ${metrics.thresholdPumpPercent}% لتحقيق معكوس التعداد!`
                  }
                  currentParameters={{
                    'الوسط الفعّال': selectedMedium.nameAr,
                    'عدد المستويات': `${selectedMedium.levels} مستويات`,
                    'الطول الموجي': `${selectedMedium.wavelengthNm} nm`,
                    'شدة الضخ': `${pumpPower}%`,
                    'عتبة الليزر': `${metrics.thresholdPumpPercent}%`,
                    'انعكاسية مرآة الخروج': `${mirrorReflectivity}%`,
                    'معكوس التعداد ΔN': `${metrics.inversionRatio}`,
                    'قدرة الشعاع الخارج': `${metrics.outputPowerMw} mW`,
                  }}
                />

                {/* Gamified Challenges */}
                <LabChallengeEngine
                  challenges={[
                    {
                      id: 'ruby-threshold',
                      title: 'تجاوز عتبة ليزر الياقوت ثلاثي المستويات',
                      description: 'اختر «ليزر الياقوت» وارفع الضخ لتوليد شعاع أحمر متماسك بقدرة لا تقل عن 45 mW.',
                      targetDescription: 'ليزر الياقوت بقدرة ≥ 45 mW',
                      checkSuccess: () => selectedMedium.id === 'ruby' && metrics.outputPowerMw >= 45,
                      points: 180,
                      badge: 'مهندس ليزر الياقوت',
                    },
                    {
                      id: 'hene-coherence',
                      title: 'رنين الهيليوم-نيون فائق التماسك',
                      description: 'فعّل ليزر الهيليوم-نيون واضبط الضخ والمرآة لتحقيق تماسك طيفي ≥ 95%.',
                      targetDescription: 'He-Ne بتماسك ≥ 95%',
                      checkSuccess: () => selectedMedium.id === 'hene' && metrics.coherencePercent >= 95,
                      points: 160,
                      badge: 'خبير التجويف الرنيني',
                    },
                    {
                      id: 'ndyag-max-power',
                      title: 'ذروة الكفاءة الكمية (Nd:YAG الأخضر)',
                      description: 'استخدم ليزر Nd:YAG وحقّق توازناً مثالياً لمرآة الخروج لتجاوز قدرة 140 mW.',
                      targetDescription: 'Nd:YAG بقدرة ≥ 140 mW',
                      checkSuccess: () => selectedMedium.id === 'ndyag' && metrics.outputPowerMw >= 140,
                      points: 220,
                      badge: 'رائد البصريات الكمية',
                    },
                  ]}
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Threshold Curve & Population Breakdown */}
          <TabsContent value="curve" className="mt-4 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card
                data-preserve-dark
                className="border p-5 space-y-4"
                style={{ backgroundColor: '#1E293B', borderColor: '#38BDF8', color: '#FFFFFF' }}
              >
                <h3 className="text-base font-bold" style={{ color: '#FFFFFF' }}>
                  منحنى قدرة الليزر مقابل شدة الضخ ({selectedMedium.nameAr})
                </h3>
                <div className="h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={thresholdCurveData} margin={{ top: 18, right: 16, left: 6, bottom: 20 }}>
                      <defs>
                        <linearGradient id="laserPowerFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={selectedMedium.beamColor} stopOpacity={0.55} />
                          <stop offset="100%" stopColor={selectedMedium.beamColor} stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                      <XAxis
                        dataKey="pump"
                        stroke="#7DD3FC"
                        tick={{ fill: '#FFFFFF', fontSize: 11 }}
                        label={{ value: 'شدة الضخ (%)', position: 'insideBottom', offset: -10, fill: '#FFFFFF', fontSize: 12 }}
                      />
                      <YAxis
                        stroke="#7DD3FC"
                        tick={{ fill: '#FFFFFF', fontSize: 11 }}
                        label={{ value: 'القدرة (mW)', angle: -90, position: 'insideLeft', fill: '#FFFFFF', fontSize: 12 }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          border: '1px solid #38BDF8',
                          borderRadius: 10,
                          color: '#FFFFFF',
                        }}
                      />
                      <ReferenceLine
                        x={pumpPower}
                        stroke="#FACC15"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        label={{ value: `الضخ الحالي ${pumpPower}%`, position: 'top', fill: '#FDE047', fontSize: 11 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="powerMw"
                        stroke={selectedMedium.beamColor}
                        strokeWidth={3}
                        fill="url(#laserPowerFill)"
                        name="قدرة الشعاع (mW)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: '#E2E8F0' }}>
                  لاحظ «ركبة العتبة» الحادة عند <strong className="text-yellow-300">{metrics.thresholdPumpPercent}%</strong>:
                  قبلها يكون الخرج قريباً من الصفر (انبعاث تلقائي فقط)، وبمجرد أن يتجاوز الكسب خسائر التجويف تنطلق القدرة خطياً بفعل الانبعاث المستحث.
                </p>
              </Card>

              <EnergyLevelDiagram medium={selectedMedium} metrics={metrics} />
            </div>
          </TabsContent>

          {/* TAB 3: Scientific Theory */}
          <TabsContent value="theory" className="mt-4">
            <Card
              data-preserve-dark
              className="border p-6 space-y-5 leading-relaxed"
              style={{ backgroundColor: '#1E293B', borderColor: '#38BDF8', color: '#FFFFFF' }}
            >
              <h3 className="text-xl font-bold" style={{ color: '#7DD3FC' }}>
                أساسيات فيزياء الليزر (LASER: Light Amplification by Stimulated Emission of Radiation)
              </h3>
              <p className="text-sm" style={{ color: '#E2E8F0' }}>
                {selectedMedium.summaryAr} تقوم فكرة الليزر على ثلاثة أركان رئيسية وضع أساسها النظري ألبرت أينشتاين (1917) وتجسدت عملياً في أول ليزر ياقوتي عام 1960 على يد ثيودور ميمان:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="p-4 rounded-xl border" style={{ backgroundColor: '#0F172A', borderColor: 'rgba(56, 189, 248, 0.35)' }}>
                  <h4 className="font-bold mb-2" style={{ color: '#FACC15' }}>1. الانبعاث المستحث (Stimulated Emission)</h4>
                  <p className="text-xs" style={{ color: '#CBD5E1' }}>
                    عند اصطدام فوتون طاقته تطابق فرق الطاقة بين المستويين (<span className="font-mono">hν = E₂ − E₁</span>) بذرة مثارة، تهبط الذرة وتطلق فوتوناً ثانياً مطابقاً للأول تماماً في الطور والاتجاه والتردد.
                  </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ backgroundColor: '#0F172A', borderColor: 'rgba(56, 189, 248, 0.35)' }}>
                  <h4 className="font-bold mb-2" style={{ color: '#34D399' }}>2. معكوس التعداد (Population Inversion)</h4>
                  <p className="text-xs" style={{ color: '#CBD5E1' }}>
                    في الاتزان الحراري الطبيعي تكون معظم الذرات في المستوى الأرضي. يتطلب الليزر ضخ طاقة خارجية لتصبح ذرات المستوى شبه المستقر أكثر عدداً (<span className="font-mono">N₂ &gt; N₁</span>) ليغلب التضخيم على الامتصاص.
                  </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ backgroundColor: '#0F172A', borderColor: 'rgba(56, 189, 248, 0.35)' }}>
                  <h4 className="font-bold mb-2" style={{ color: '#38BDF8' }}>3. التجويف الرنيني البصري</h4>
                  <p className="text-xs" style={{ color: '#CBD5E1' }}>
                    مرآة خلفية كاملة الانعكاس (99.9%) ومرآة أمامية نصف عاكسة تضاعفان مسار الفوتونات داخل الوسط الفعّال وتصفيان الاتجاهات العشوائية ليخرج شعاع متماسك ضيق الحزمة.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Rotating Non-Repeating Quiz */}
          <TabsContent value="quiz" className="mt-4">
            <Card
              data-preserve-dark
              className="border p-6 space-y-6"
              style={{ backgroundColor: '#0F172A', borderColor: '#38BDF8', color: '#FFFFFF' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold flex items-center gap-2" style={{ color: '#7DD3FC' }}>
                    <HelpCircle className="w-5 h-5 text-sky-400" />
                    اختبار مفاهيم فيزياء الليزر والانبعاث المستحث
                  </h3>
                  <p className="text-xs" style={{ color: '#94A3B8' }}>
                    بنك الأسئلة: {LASER_QUIZ_BANK.length} سؤالاً • الجولة {quizRoundNumber} •{' '}
                    {!quizCompleted ? `السؤال ${quizQuestionIndex + 1} من ${quizRoundQuestions.length}` : 'اكتملت الجولة'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className="font-mono font-bold"
                    style={{ borderColor: '#34D399', color: '#6EE7B7', backgroundColor: 'rgba(6, 78, 59, 0.35)' }}
                  >
                    النتيجة: {quizScore} / {quizRoundQuestions.length}
                  </Badge>
                  <Button
                    size="sm"
                    onClick={handleResetQuiz}
                    className="gap-1.5 font-bold"
                    style={{ backgroundColor: '#0284C7', color: '#FFFFFF', border: '1px solid #38BDF8' }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              {!quizCompleted ? (
                <div className="p-5 rounded-xl border border-slate-800 space-y-4" style={{ backgroundColor: '#020617' }}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold leading-relaxed" style={{ color: '#FFFFFF' }}>
                      سؤال ({quizQuestionIndex + 1}/{quizRoundQuestions.length}): {currentQuizQuestion.question}
                    </p>
                    <Badge variant="outline" className="shrink-0 font-mono text-[11px]" style={{ color: '#7DD3FC', borderColor: '#38BDF8' }}>
                      #{currentQuizQuestion.id}
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    {currentQuizQuestion.options.map((opt, idx) => {
                      const isCorrect = idx === currentQuizQuestion.correctIndex;
                      const isSelected = quizAnswer === idx;
                      let bg = 'rgba(15, 23, 42, 0.85)';
                      let border = 'rgba(51, 65, 85, 0.85)';
                      let textCol = '#E2E8F0';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          bg = 'rgba(16, 185, 129, 0.22)';
                          border = '#10B981';
                          textCol = '#6EE7B7';
                        } else if (isSelected) {
                          bg = 'rgba(239, 68, 68, 0.22)';
                          border = '#EF4444';
                          textCol = '#FCA5A5';
                        } else {
                          bg = 'rgba(15, 23, 42, 0.45)';
                          textCol = '#64748B';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          disabled={quizSubmitted}
                          onClick={() => handleQuizSubmit(idx)}
                          className="w-full text-right p-3.5 rounded-xl border text-sm transition-all flex items-center justify-between gap-2"
                          style={{ backgroundColor: bg, borderColor: border, color: textCol }}
                        >
                          <span>{opt}</span>
                          {quizSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                          {quizSubmitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-red-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {quizSubmitted && (
                    <div className="space-y-3">
                      <div
                        className="p-3.5 rounded-xl text-xs leading-relaxed border"
                        style={
                          quizAnswer === currentQuizQuestion.correctIndex
                            ? { backgroundColor: 'rgba(16, 185, 129, 0.14)', borderColor: '#10B981', color: '#A7F3D0' }
                            : { backgroundColor: 'rgba(239, 68, 68, 0.14)', borderColor: '#EF4444', color: '#FECACA' }
                        }
                      >
                        <strong className="block mb-1" style={{ color: '#FFFFFF' }}>
                          {quizAnswer === currentQuizQuestion.correctIndex
                            ? 'إجابة صحيحة!'
                            : `الإجابة الصحيحة: ${currentQuizQuestion.options[currentQuizQuestion.correctIndex]}`}
                        </strong>
                        <span>{currentQuizQuestion.explanation}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={handleNextQuizQuestion}
                          className="flex-1 font-bold"
                          style={{ backgroundColor: '#059669', color: '#FFFFFF', border: '1px solid #34D399' }}
                        >
                          {quizQuestionIndex < quizRoundQuestions.length - 1 ? 'السؤال التالي' : 'عرض النتيجة'}
                        </Button>
                        <Button
                          onClick={handleResetQuiz}
                          variant="outline"
                          className="gap-1.5 font-semibold"
                          style={{ backgroundColor: '#1E293B', color: '#7DD3FC', border: '1px solid #38BDF8' }}
                        >
                          <RefreshCw className="w-4 h-4" />
                          إعادة الأسئلة
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-sky-500/35 text-center space-y-4" style={{ backgroundColor: '#020617' }}>
                  <Award className="w-12 h-12 mx-auto text-yellow-400" />
                  <h4 className="text-xl font-bold" style={{ color: '#FFFFFF' }}>
                    أتممت الجولة {quizRoundNumber} في مختبر فيزياء الليزر!
                  </h4>
                  <p className="text-sm" style={{ color: '#CBD5E1' }}>
                    النتيجة: <span className="font-mono font-bold text-emerald-400">{quizScore} / {quizRoundQuestions.length}</span>
                  </p>
                  <Button
                    onClick={handleResetQuiz}
                    className="gap-2 font-bold px-6"
                    style={{ backgroundColor: '#0284C7', color: '#FFFFFF', border: '1px solid #38BDF8' }}
                  >
                    <RefreshCw className="w-4 h-4" />
                    إعادة الأسئلة (مجموعة جديدة)
                  </Button>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
