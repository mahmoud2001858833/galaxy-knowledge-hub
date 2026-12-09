import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Rocket, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle,
  Activity, BookOpen, Globe2, Maximize2, Minimize2,
  Volume2, VolumeX, Download, Target,
  Trophy, ChevronLeft, Sparkles, Layers
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import OrbitalMechanics3DScene from '@/components/astronomy/OrbitalMechanics3DScene';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';
import { SimQualityGate, detectWebGL } from '@/components/sim3d';

const MU_EARTH = 3.986004418e14; // m³/s² (G * M_earth)
const R_EARTH_KM = 6371; // Earth radius in km

interface OrbitPreset {
  id: string;
  nameAr: string;
  nameEn: string;
  perigeeAltKm: number;
  apogeeAltKm: number;
  description: string;
}

const PRESETS: OrbitPreset[] = [
  { id: 'leo', nameAr: 'مدار أرضي منخفض (LEO - محطة ISS)', nameEn: 'LEO', perigeeAltKm: 420, apogeeAltKm: 420, description: 'مدار المحطة الفضائية الدولية ومقر معظم الأقمار' },
  { id: 'geo', nameAr: 'مدار جغرافي ثابت (GEO)', nameEn: 'GEO', perigeeAltKm: 35786, apogeeAltKm: 35786, description: 'مدار أقمار الاتصالات والطقس الثابتة فوق خط الاستواء' },
  { id: 'gto', nameAr: 'مدار النقل الثابت (GTO Transfer)', nameEn: 'GTO', perigeeAltKm: 420, apogeeAltKm: 35786, description: 'مسار هوهمان الإهليلجي للانتقال من LEO إلى GEO' },
  { id: 'molniya', nameAr: 'مدار مولنيا عالي الإهليلجية', nameEn: 'Molniya', perigeeAltKm: 600, apogeeAltKm: 39800, description: 'مدار روسي لتغطية المناطق القطبية الشمالية' },
];

/** Lightweight interactive 2D Keplerian orbit renderer (WebGL fallback & 2D mode). */
const OrbitalFallback2D: React.FC<{
  semiMajorAxisKm: number;
  eccentricity: number;
  trueAnomalyRad: number;
  currentR_Km: number;
  currentVelocityKms: number;
  perigeeAltKm: number;
  apogeeAltKm: number;
  webglUnavailable?: boolean;
}> = ({
  semiMajorAxisKm,
  eccentricity,
  trueAnomalyRad,
  currentR_Km,
  currentVelocityKms,
  perigeeAltKm,
  apogeeAltKm,
  webglUnavailable = false,
}) => {
  const cx = 320;
  const cy = 220;
  const scaleR = (km: number) => 28 + (km / 48000) * 165;

  const pKm = semiMajorAxisKm * (1 - eccentricity * eccentricity);
  const pathD = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const ang = (i / 120) * Math.PI * 2;
      const r = pKm / (1 + eccentricity * Math.cos(ang));
      const rPx = scaleR(r);
      const x = cx + Math.cos(ang) * rPx;
      const y = cy + Math.sin(ang) * rPx;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }, [pKm, eccentricity]);

  const satR = scaleR(currentR_Km);
  const satX = cx + Math.cos(trueAnomalyRad) * satR;
  const satY = cy + Math.sin(trueAnomalyRad) * satR;
  const perigeeX = cx + scaleR(R_EARTH_KM + perigeeAltKm);
  const apogeeX = cx - scaleR(R_EARTH_KM + apogeeAltKm);
  const geoR = scaleR(R_EARTH_KM + 35786);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 relative p-2">
      {webglUnavailable && (
        <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 z-10 px-3 py-1.5 rounded-lg bg-amber-950/90 border border-amber-500/40 text-amber-200 text-[11px] text-center">
          تم تفعيل العرض ثنائي الأبعاد الخفيف تلقائياً لعدم توفر WebGL على هذا الجهاز.
        </div>
      )}
      <svg viewBox="0 0 640 440" className="w-full h-full max-h-[500px]">
        <defs>
          <radialGradient id="earthGrad2d" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </radialGradient>
        </defs>

        {/* GEO reference ring */}
        <circle
          cx={cx}
          cy={cy}
          r={geoR}
          fill="none"
          stroke="#6366f1"
          strokeWidth="1.2"
          strokeDasharray="6 5"
          opacity="0.45"
        />

        {/* Keplerian orbit path */}
        <path
          d={pathD}
          fill="none"
          stroke={eccentricity > 0.4 ? '#f59e0b' : '#38bdf8'}
          strokeWidth="2.5"
          opacity="0.9"
        />

        {/* Earth */}
        <circle cx={cx} cy={cy} r="28" fill="url(#earthGrad2d)" stroke="#7dd3fc" strokeWidth="1.5" />
        <text x={cx} y={cy + 4} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold">
          الأرض
        </text>

        {/* Perigee marker */}
        <circle cx={perigeeX} cy={cy} r="4.5" fill="#10b981" />
        <text x={perigeeX} y={cy + 18} textAnchor="middle" fill="#6ee7b7" fontSize="10">
          الحضيض ({perigeeAltKm} km)
        </text>

        {/* Apogee marker */}
        <circle cx={apogeeX} cy={cy} r="4.5" fill="#ef4444" />
        <text x={apogeeX} y={cy + 18} textAnchor="middle" fill="#fca5a5" fontSize="10">
          الأوج ({apogeeAltKm} km)
        </text>

        {/* Satellite */}
        <g transform={`translate(${satX.toFixed(1)}, ${satY.toFixed(1)})`}>
          <circle r="10" fill="#38bdf8" opacity="0.22" />
          <rect x="-12" y="-2.5" width="24" height="5" rx="1.5" fill="#0284c7" stroke="#7dd3fc" strokeWidth="0.8" />
          <circle r="4.5" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.2" />
          <text y="-12" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="bold">
            v = {currentVelocityKms.toFixed(2)} km/s
          </text>
        </g>
      </svg>
    </div>
  );
};

interface OrbitalQuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const ORBITAL_QUIZ_BANK: OrbitalQuizQuestion[] = [
  {
    id: 1,
    topic: 'قانون كبلر الثاني',
    question: 'في مدار إهليلجي حول الأرض، أين تبلغ السرعة المدارية للقمر الصناعي أعلى قيمة لها؟',
    options: [
      'عند نقطة الأوج (Apogee - أبعد نقطة عن الأرض).',
      'عند نقطة الحضيض (Perigee - أقرب نقطة إلى الأرض).',
      'تبقى السرعة ثابتة تماماً في جميع نقاط المدار الإهليلجي.',
      'عند منتصف المسافة تماماً بين الحضيض والأوج.',
    ],
    correctAnswer: 1,
    explanation:
      'وفقاً لقانون كبلر الثاني (حفظ الزخم الزاوي)، يمسح نصف القطر مساحات متساوية في أزمنة متساوية؛ فتصل السرعة المدارية إلى ذروتها عند الحضيض حيث تكون المسافة r عن مركز الأرض أصغر ما يمكن.',
  },
  {
    id: 2,
    topic: 'مناورة نقل هوهمان',
    question: 'كم دفعة صاروخية (إشعال محرك Δv) تتطلب مناورة نقل هوهمان القياسية لنقل قمر صناعي من مدار دائري منخفض (LEO) إلى مدار دائري أعلى (GEO)؟',
    options: [
      'دفعة واحدة مستمرة طوال الرحلة دون توقف.',
      'دفعتان رئيسيتان: الأولى عند الحضيض للدخول في مدار النقل الإهليلجي، والثانية عند الأوج لتدوير المدار العلوي.',
      'أربع دفعات متساوية عند أربع زوايا قائمة.',
      'لا تحتاج إلى أي دفعة صاروخية بل تعتمد على الرياح الشمسية فقط.',
    ],
    correctAnswer: 1,
    explanation:
      'تتكون مناورة هوهمان القياسية من نبضتين: الدفعة الأولى (Δv₁) ترفع الأوج لإدخال القمر في مدار النقل الإهليلجي (GTO)، والدفعة الثانية (Δv₂) عند الأوج ترفع الحضيض لتثبيت المدار الدائري العلوي (GEO).',
  },
  {
    id: 3,
    topic: 'المدار الجغرافي الثابت (GEO)',
    question: 'لماذا يبدو القمر الصناعي في المدار الجغرافي الثابت (GEO) على ارتفاع 35,786 km فوق خط الاستواء وكأنه متوقف في نقطة ثابتة في السماء؟',
    options: [
      'لأنه يقع خارج نطاق الجاذبية الأرضية تماماً.',
      'لأن زمن دورته المدارية يساوي زمن دوران الأرض حول محورها (حوالي 24 ساعة فلكية) وبنفس الاتجاه.',
      'لأن سرعته المدارية تساوي صفراً بالنسبة لمركز الأرض.',
      'لأنه يثبت نفسه في مكانه بتشغيل محركاته الصاروخية باستمرار.',
    ],
    correctAnswer: 1,
    explanation:
      'عند ارتفاع 35,786 km فوق خط الاستواء يصبح الزمن الدوري للقمر مساوياً لفترة دوران الأرض حول نفسها (نحو 23 ساعة و56 دقيقة)، فيدور متزامناً مع سطح الأرض ويظهر ثابتاً للراصد الأرضي.',
  },
  {
    id: 4,
    topic: 'معامل الإهليلجية (e)',
    question: 'ما قيمة معامل الإهليلجية (e) لمدار دائري تام يتساوى فيه ارتفاع الحضيض مع ارتفاع الأوج (r_p = r_a)؟',
    options: [
      'e = 0',
      'e = 0.5',
      'e = 1',
      'e > 1',
    ],
    correctAnswer: 0,
    explanation:
      'يُحسب معامل الإهليلجية من العلاقة e = (r_a - r_p) / (r_a + r_p)؛ وعندما يكون المدار دائرياً (r_a = r_p) يساوي البسط صفراً فتكون e = 0، بينما تتراوح بين 0 و1 للمدارات الإهليلجية المغلقة.',
  },
  {
    id: 5,
    topic: 'قانون كبلر الثالث',
    question: 'وفقاً لقانون كبلر الثالث (T = 2π√(a³/μ))، ماذا يحدث لزمن الدورة الكاملة (T) لقمر صناعي عندما يزداد نصف المحور الأكبر لمداره (a)؟',
    options: [
      'يقل زمن الدورة لأن القمر يصبح أبعد عن الغلاف الجوي.',
      'يبقى زمن الدورة ثابتاً ولا يتأثر بأبعاد المدار.',
      'يزداد زمن الدورة المدارية، حيث يتناسب مربع الزمن الدوري طردياً مع مكعب نصف المحور الأكبر (T² ∝ a³).',
      'يتناقص زمن الدورة عكسياً مع مربع نصف المحور الأكبر.',
    ],
    correctAnswer: 2,
    explanation:
      'ينص قانون كبلر الثالث على أن T² ∝ a³؛ لذلك يستغرق قمر LEO المنخفض نحو 93 دقيقة لإتمام دورة واحدة، بينما يحتاج قمر GEO الأعلى منه بكثير إلى نحو 24 ساعة.',
  },
  {
    id: 6,
    topic: 'السرعة المدارية في LEO وGEO',
    question: 'عند مقارنة قمر صناعي في مدار دائري منخفض (LEO بارتفاع 420 km) بآخر في مدار جغرافي ثابت (GEO بارتفاع 35,786 km)، أيهما يدور بسرعة خطية أكبر؟',
    options: [
      'القمر في المدار المنخفض (LEO) يدور بسرعة أكبر (نحو 7.66 km/s مقابل 3.07 km/s في GEO).',
      'القمر في المدار الجغرافي الثابت (GEO) يدور بسرعة أكبر لأن محيط مداره أطول.',
      'يدور القمران بالسرعة الخطية نفسها تماماً.',
      'تعتمد السرعة المدارية على كتلة القمر الصناعي فقط وليس على ارتفاعه.',
    ],
    correctAnswer: 0,
    explanation:
      'في المدارات الدائرية تُعطى السرعة بالعلاقة v = √(μ / r)، أي أنها تتناسب عكسياً مع الجذر التربيعي للمسافة عن مركز الأرض؛ لذا تكون السرعة المدارية أعلى كلما اقترب المدار من الأرض.',
  },
  {
    id: 7,
    topic: 'معادلة فيس-فيفا (Vis-Viva)',
    question: 'وفقاً لمعادلة فيس-فيفا v² = μ(2/r - 1/a)، ماذا يحدث لسرعة قمر صناعي في مدار إهليلجي أثناء انتقاله من الحضيض نحو الأوج مع ثبات a؟',
    options: [
      'تزداد سرعته لأن المسافة r عن مركز الأرض تزداد.',
      'تقل سرعته لأن الحد (2/r) يصغر مع ازدياد المسافة r عن مركز الأرض.',
      'تبقى سرعته ثابتة لأن a وμ ثابتان.',
      'تنخفض سرعته إلى الصفر تماماً عند وصوله إلى الأوج.',
    ],
    correctAnswer: 1,
    explanation:
      'مع صعود القمر من الحضيض نحو الأوج تزداد المسافة r فيصغر المقدار (2/r - 1/a) في معادلة فيس-فيفا، حيث يتحول جزء من الطاقة الحركية إلى طاقة وضع ثقالية فتتناقص السرعة المدارية.',
  },
  {
    id: 8,
    topic: 'اتجاه الدفع في مناورة هوهمان',
    question: 'لإجراء الدفعة الصاروخية الأولى (Δv₁) التي ترفع ارتفاع الأوج وتدخل القمر في مدار نقل هوهمان من مدار دائري منخفض، في أي اتجاه يجب توجيه الدفع؟',
    options: [
      'باتجاه معاكس تماماً لاتجاه الحركة المدارية (Retrograde).',
      'بزاوية عمودية متجهة نحو مركز الأرض مباشرة.',
      'بنفس اتجاه الحركة المدارية (Prograde) لزيادة السرعة عند نقطة الإشعال.',
      'بشكل عمودي على مستوى المدار نحو القطب الشمالي.',
    ],
    correctAnswer: 2,
    explanation:
      'الدفع في اتجاه الحركة المدارية (Prograde) يزيد السرعة والطاقة المدارية عند نقطة الإشعال، فترتفع النقطة المقابلة في المدار (الأوج) لتصل إلى ارتفاع المدار المستهدف.',
  },
  {
    id: 9,
    topic: 'مدار مولنيا (Molniya)',
    question: 'لماذا يُصمَّم مدار مولنيا بمعامل إهليلجية مرتفع (e ≈ 0.74) مع جعل نقطة الأوج فوق نصف الكرة الشمالي؟',
    options: [
      'لأن القمر يتحرك ببطء قرب الأوج فيقضي معظم زمن دورته فوق المناطق الشمالية عالية العرض لتوفير تغطية اتصالات طويلة.',
      'لتقليل المسافة بين القمر وسطح الأرض عند الأوج إلى أقل من 100 km.',
      'لأن الأقمار الصناعية لا تستطيع الدوران في مدارات دائرية حول الأرض.',
      'لجعل القمر يغادر جاذبية الأرض ويتجه نحو الكواكب الخارجية.',
    ],
    correctAnswer: 0,
    explanation:
      'حسب قانون كبلر الثاني يتباطأ القمر بشدة قرب الأوج؛ وبوضع أوج مدار مولنيا فوق المناطق الشمالية يقضي القمر معظم دورته (نحو 8 ساعات من أصل 12 ساعة) في تغطية خطوط العرض العليا التي يصعب تغطيتها من GEO.',
  },
  {
    id: 10,
    topic: 'حساب نصف المحور الأكبر (a)',
    question: 'إذا كان نصف قطر مدار قمر صناعي عند الحضيض r_p = 7,000 km وعند الأوج r_a = 13,000 km (مقاسين من مركز الأرض)، فكم يبلغ نصف المحور الأكبر (a)؟',
    options: [
      '6,000 km',
      '10,000 km',
      '20,000 km',
      '9,500 km',
    ],
    correctAnswer: 1,
    explanation:
      'نصف المحور الأكبر هو المتوسط الحسابي لنصفي قطري الحضيض والأوج: a = (r_p + r_a) / 2 = (7,000 + 13,000) / 2 = 10,000 km.',
  },
  {
    id: 11,
    topic: 'الدفعة الثانية عند الأوج (Δv₂)',
    question: 'إذا نفّذ قمر صناعي الدفعة الأولى (Δv₁) بنجاح من مدار LEO فوصل إلى ارتفاع أوج GEO، لكنه فشل في تنفيذ الدفعة الثانية (Δv₂) عند الأوج، فما مصير مداره؟',
    options: [
      'يثبت تلقائياً في المدار الجغرافي الدائري GEO.',
      'يبقى في مدار النقل الإهليلجي (GTO) ويهبط مجدداً نحو ارتفاع الحضيض الأول.',
      'يتوقف في الفضاء ويسقط عمودياً نحو مركز الأرض فوراً.',
      'يفلت من جاذبية الأرض نهائياً نحو الفضاء السحيق.',
    ],
    correctAnswer: 1,
    explanation:
      'عند الوصول إلى الأوج تكون سرعة القمر أقل من السرعة المطلوبة لمدار دائري على ذلك الارتفاع؛ وبدون الدفعة الثانية (Δv₂) لتسريعه وتدوير المدار، يستمر في مسار النقل الإهليلجي ويعود إلى الحضيض.',
  },
  {
    id: 12,
    topic: 'كتلة القمر والسرعة المدارية',
    question: 'إذا وُضع قمران صناعيان في المدار الدائري نفسه حول الأرض وكانت كتلة الأول تساوي 10 أضعاف كتلة الثاني (وكلاهما مهمل الكتلة أمام الأرض)، فكيف تقارن سرعتهما المدارية؟',
    options: [
      'سرعة القمر الأثقل تساوي 10 أضعاف سرعة القمر الأخف.',
      'سرعة القمر الأخف أكبر بـ 10 أضعاف.',
      'تكون سرعتهما المدارية متساوية تماماً لأن كتلة القمر تُختصر من معادلة الحركة المدارية.',
      'لا يمكن للقمر الأثقل البقاء في المدار نفسه.',
    ],
    correctAnswer: 2,
    explanation:
      'من تعادل قوة الجذب المركزي مع الجاذبية (m·v²/r = G·M·m/r²) تُختصر كتلة القمر (m) من الطرفين فتصبح v = √(GM/r) مستقلة عن كتلة القمر ما دامت مهملة أمام كتلة الأرض.',
  },
];

const QUESTIONS_PER_ROUND = 3;
const OPTION_LABELS = ['أ', 'ب', 'ج', 'د'];

const shuffleArray = <T,>(items: T[]): T[] => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const shuffleQuestionOptions = (q: OrbitalQuizQuestion): OrbitalQuizQuestion => {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((o) => o.text),
    correctAnswer: shuffled.findIndex((o) => o.isCorrect),
  };
};

const pickNextQuizRound = (seenIds: number[], lastRoundIds: number[]) => {
  const unseen = ORBITAL_QUIZ_BANK.filter((q) => !seenIds.includes(q.id));

  if (unseen.length >= QUESTIONS_PER_ROUND) {
    const picked = shuffleArray(unseen).slice(0, QUESTIONS_PER_ROUND).map(shuffleQuestionOptions);
    return {
      questions: picked,
      nextSeenIds: [...seenIds, ...picked.map((q) => q.id)],
    };
  }

  // Remaining unseen + fresh pool excluding the immediately preceding round so questions never repeat back-to-back
  const freshPool = shuffleArray(
    ORBITAL_QUIZ_BANK.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id)),
  );
  const combined = shuffleArray([...unseen, ...freshPool].slice(0, QUESTIONS_PER_ROUND)).map(shuffleQuestionOptions);
  return {
    questions: combined,
    nextSeenIds: combined.map((q) => q.id),
  };
};

export default function OrbitalMechanicsSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const webglSupported = useMemo(() => detectWebGL(), []);

  // States
  const [selectedPreset, setSelectedPreset] = useState<OrbitPreset | null>(PRESETS[0]);
  const [perigeeAltKm, setPerigeeAltKm] = useState<number>(420);
  const [apogeeAltKm, setApogeeAltKm] = useState<number>(420);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() => (webglSupported ? '3d' : '2d'));
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [trueAnomalyDeg, setTrueAnomalyDeg] = useState<number>(0);

  // Quiz state (multi-round question bank with unseen-first rotation)
  const [quizRound, setQuizRound] = useState<{
    questions: OrbitalQuizQuestion[];
    seenIds: number[];
    roundNumber: number;
  }>(() => {
    const initial = pickNextQuizRound([], []);
    return {
      questions: initial.questions,
      seenIds: initial.nextSeenIds,
      roundNumber: 1,
    };
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [isQuizComplete, setIsQuizComplete] = useState<boolean>(false);
  const [freshRoundNotice, setFreshRoundNotice] = useState<boolean>(false);

  // Physics Calculations
  const rPerigeeKm = R_EARTH_KM + perigeeAltKm;
  const rApogeeKm = R_EARTH_KM + apogeeAltKm;
  const semiMajorAxisKm = (rPerigeeKm + rApogeeKm) / 2;
  const semiMajorAxisM = semiMajorAxisKm * 1000;

  const eccentricity = (rApogeeKm - rPerigeeKm) / (rApogeeKm + rPerigeeKm);

  // Kepler's Third Law for period: T = 2π √(a³ / μ)
  const orbitalPeriodSec = 2 * Math.PI * Math.sqrt(Math.pow(semiMajorAxisM, 3) / MU_EARTH);
  const orbitalPeriodMin = +(orbitalPeriodSec / 60).toFixed(1);
  const orbitalPeriodHours = +(orbitalPeriodSec / 3600).toFixed(2);

  // Current radius at true anomaly: r = a(1 - e²) / (1 + e cos(ν))
  const trueAnomalyRad = (trueAnomalyDeg * Math.PI) / 180;
  const currentR_Km = (semiMajorAxisKm * (1 - eccentricity * eccentricity)) / (1 + eccentricity * Math.cos(trueAnomalyRad));
  const currentAltKm = +(currentR_Km - R_EARTH_KM).toFixed(0);

  // Vis-Viva Equation: v² = μ(2/r - 1/a)
  const currentR_M = currentR_Km * 1000;
  const currentVelocityMs = Math.sqrt(MU_EARTH * (2 / currentR_M - 1 / semiMajorAxisM));
  const currentVelocityKms = +(currentVelocityMs / 1000).toFixed(2);

  // Dynamic Hohmann Transfer Δv between current perigee & apogee (or LEO→GEO reference when circular)
  const hohmannMetrics = useMemo(() => {
    const isCircular = Math.abs(apogeeAltKm - perigeeAltKm) < 1;
    const h1 = isCircular ? 420 : perigeeAltKm;
    const h2 = isCircular ? 35786 : apogeeAltKm;
    const r1 = (R_EARTH_KM + h1) * 1000;
    const r2 = (R_EARTH_KM + h2) * 1000;
    const vC1 = Math.sqrt(MU_EARTH / r1);
    const vC2 = Math.sqrt(MU_EARTH / r2);
    const vT1 = Math.sqrt(MU_EARTH * (2 / r1 - 2 / (r1 + r2)));
    const vT2 = Math.sqrt(MU_EARTH * (2 / r2 - 2 / (r1 + r2)));
    const dv1 = +(Math.abs(vT1 - vC1) / 1000).toFixed(2);
    const dv2 = +(Math.abs(vC2 - vT2) / 1000).toFixed(2);
    return {
      dv1,
      dv2,
      total: +(dv1 + dv2).toFixed(2),
      isReference: isCircular,
    };
  }, [perigeeAltKm, apogeeAltKm]);

  const deltaV_LEO_to_GTO = hohmannMetrics.dv1;
  const deltaV_GTO_to_GEO = hohmannMetrics.dv2;

  // Keep latest orbital telemetry in a ref so LabChallengeEngine checkSuccess stays fresh without resetting timers
  const challengeStateRef = useRef({
    perigeeAltKm,
    apogeeAltKm,
    eccentricity,
    currentVelocityKms,
  });
  challengeStateRef.current = {
    perigeeAltKm,
    apogeeAltKm,
    eccentricity,
    currentVelocityKms,
  };

  const orbitalChallenges: Challenge[] = useMemo(
    () => [
      {
        id: 'leo_orbit',
        title: 'تحقيق المدار الأرضي المنخفض (LEO)',
        description: 'اضبط مداراً دائرياً منخفضاً (الارتفاع ≤ 500 km والإهليلجية e ≤ 0.05) بسرعة v ≈ 7.66 km/s واثبت 3 ثوانٍ.',
        targetDescription: 'ضبط الحضيض والأوج ≤ 500 km مع إهليلجية e ≤ 0.05 لمدة 3 ثوانٍ متواصلة.',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 500,
        targetMetric: 'الارتفاع LEO',
        checkSuccess: () => {
          const s = challengeStateRef.current;
          return s.perigeeAltKm <= 500 && s.apogeeAltKm <= 500 && s.eccentricity <= 0.05;
        },
      },
      {
        id: 'gto_transfer',
        title: 'مسار هوهمان الانتقالي (GTO)',
        description: 'أنشئ مدار نقل إهليلجي بحضيض LEO (≤ 600 km) وأوج GEO (≥ 34,000 km) واثبت 3 ثوانٍ.',
        targetDescription: 'ضبط الحضيض ≤ 600 km والأوج ≥ 34,000 km لمدة 3 ثوانٍ متواصلة.',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 550,
        targetMetric: 'أوج GTO',
        checkSuccess: () => {
          const s = challengeStateRef.current;
          return s.perigeeAltKm <= 600 && s.apogeeAltKm >= 34000;
        },
      },
      {
        id: 'geo_orbit',
        title: 'المدار الجغرافي المتزامن (GEO)',
        description: 'اضبط ارتفاع المدار على 35,786 km (بفارق أقل من 1,000 km) ليتزامن زمن الدورة مع 24 ساعة أرضية.',
        targetDescription: 'ضبط الحضيض والأوج عند 35,786 ± 1,000 km لمدة 3 ثوانٍ متواصلة.',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 600,
        targetMetric: 'ارتفاع GEO',
        checkSuccess: () => {
          const s = challengeStateRef.current;
          return Math.abs(s.perigeeAltKm - 35786) < 1000 && Math.abs(s.apogeeAltKm - 35786) < 1000;
        },
      },
    ],
    []
  );

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setTrueAnomalyDeg((deg) => {
        const rad = (deg * Math.PI) / 180;
        const rKm = (semiMajorAxisKm * (1 - eccentricity * eccentricity)) / (1 + eccentricity * Math.cos(rad));
        // Kepler's 2nd law: angular speed ∝ (a / r)^2 (faster at perigee, slower at apogee)
        const baseStep = Math.max(0.45, (360 / (orbitalPeriodMin * 60)) * 45) * simSpeed;
        const keplerFactor = Math.min(4.5, Math.max(0.25, (semiMajorAxisKm / rKm) ** 2));
        return (deg + baseStep * keplerFactor) % 360;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [isPlaying, orbitalPeriodMin, semiMajorAxisKm, eccentricity, simSpeed]);

  const syncPresetMatch = (pAlt: number, aAlt: number) => {
    const matched = PRESETS.find((p) => p.perigeeAltKm === pAlt && p.apogeeAltKm === aAlt) ?? null;
    setSelectedPreset(matched);
  };

  const handlePerigeeChange = (nextPerigee: number) => {
    const nextApogee = Math.max(apogeeAltKm, nextPerigee);
    setPerigeeAltKm(nextPerigee);
    if (nextApogee !== apogeeAltKm) {
      setApogeeAltKm(nextApogee);
    }
    syncPresetMatch(nextPerigee, nextApogee);
  };

  const handleApogeeChange = (nextApogee: number) => {
    const nextPerigee = Math.min(perigeeAltKm, nextApogee);
    setApogeeAltKm(nextApogee);
    if (nextPerigee !== perigeeAltKm) {
      setPerigeeAltKm(nextPerigee);
    }
    syncPresetMatch(nextPerigee, nextApogee);
  };

  const handleApplyPreset = (p: OrbitPreset) => {
    setSelectedPreset(p);
    setPerigeeAltKm(p.perigeeAltKm);
    setApogeeAltKm(p.apogeeAltKm);
    labSound.playRocketBurst();
  };

  // Real Hohmann orbital maneuvers
  const handleHohmannBurn1 = () => {
    const targetApogee = Math.max(35786, apogeeAltKm);
    setApogeeAltKm(targetApogee);
    setTrueAnomalyDeg(0);
    syncPresetMatch(perigeeAltKm, targetApogee);
    labSound.playRocketBurst();
  };

  const handleCircularizeAtApogee = () => {
    const targetAlt = Math.min(36000, apogeeAltKm);
    setPerigeeAltKm(targetAlt);
    setApogeeAltKm(targetAlt);
    setTrueAnomalyDeg(180);
    syncPresetMatch(targetAlt, targetAlt);
    labSound.playRocketBurst();
  };

  const handleCircularizeAtPerigee = () => {
    setApogeeAltKm(perigeeAltKm);
    setTrueAnomalyDeg(0);
    syncPresetMatch(perigeeAltKm, perigeeAltKm);
    labSound.playRocketBurst();
  };

  const setCameraView = (view: 'default' | 'top' | 'satellite' | 'earth') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 6.0, 10.0);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 13.0, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'satellite') {
      const r3D = 1.4 + (currentR_Km / 42000) * 4.5;
      const sx = Math.cos(trueAnomalyRad) * r3D;
      const sz = Math.sin(trueAnomalyRad) * r3D;
      controls.object.position.set(sx + 1.8, 1.4, sz + 2.2);
      controls.target.set(sx, 0, sz);
    } else if (view === 'earth') {
      controls.object.position.set(0, 1.0, 3.2);
      controls.target.set(0, 0, 0);
    }
    controls.update();
    labSound.playLaserPulse(650);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const orbitLabel = selectedPreset?.nameEn ?? 'Custom';
    const orbitId = selectedPreset?.id ?? 'custom';
    const headers = 'Orbit,PerigeeAlt(km),ApogeeAlt(km),Eccentricity,Period(min),CurrentAlt(km),Velocity(km/s),DeltaV_Hohmann1(km/s),DeltaV_Hohmann2(km/s)\n';
    const row = `${orbitLabel},${perigeeAltKm},${apogeeAltKm},${eccentricity.toFixed(3)},${orbitalPeriodMin},${currentAltKm},${currentVelocityKms},${deltaV_LEO_to_GTO},${deltaV_GTO_to_GEO}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orbital_telemetry_${orbitId}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    labSound.playSuccessChime();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const currentQuestion = quizRound.questions[currentQuestionIndex] ?? quizRound.questions[0];

  const handleQuizSubmit = (selected: number) => {
    if (quizSubmitted || !currentQuestion) return;
    setQuizAnswer(selected);
    setQuizSubmitted(true);
    setFreshRoundNotice(false);
    if (selected === currentQuestion.correctAnswer) {
      setQuizScore((prev) => prev + 1);
      labSound.playSuccessChime();
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.65 } });
    } else {
      labSound.playLaserPulse(260);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizRound.questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setQuizAnswer(null);
      setQuizSubmitted(false);
      setFreshRoundNotice(false);
      labSound.playLaserPulse(520);
    } else {
      setIsQuizComplete(true);
      if (quizScore >= Math.ceil(quizRound.questions.length * 0.75)) {
        labSound.playSuccessChime();
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      }
    }
  };

  const handleResetQuestions = () => {
    const lastRoundIds = quizRound.questions.map((q) => q.id);
    const next = pickNextQuizRound(quizRound.seenIds, lastRoundIds);
    setQuizRound((prev) => ({
      questions: next.questions,
      seenIds: next.nextSeenIds,
      roundNumber: prev.roundNumber + 1,
    }));
    setCurrentQuestionIndex(0);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizScore(0);
    setIsQuizComplete(false);
    setFreshRoundNotice(true);
    labSound.playLaserPulse(720);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col" dir="rtl">
      <div className="hidden dark:block">
        <StarField />
      </div>
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-4 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate('/experiments')}
              className="text-muted-foreground hover:text-foreground mb-2 p-0 h-auto font-normal flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 ml-1" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-2.5 sm:p-3 bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 rounded-2xl shadow-lg shadow-blue-500/20 shrink-0">
                <Rocket className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 dark:from-blue-300 dark:via-sky-200 dark:to-indigo-300 bg-clip-text text-transparent">
                  ميكانيكا المدارات الفضائية ومناورات هوهمان ثلاثية الأبعاد (3D Pro)
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  حسابات كبلر، مناورات الدفع الصاروخي Δv، والانتقال بين المدارات الأرضية LEO و GEO
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSound}
              className="border-border bg-card hover:bg-muted text-foreground"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-500 dark:text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode((m) => (m === '3d' ? '2d' : '3d'))}
              className="border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
              {viewMode === '3d' ? 'عرض 2D خفيف' : 'عرض 3D'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDataCSV}
              className="border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              تصدير CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="border-border bg-card hover:bg-muted text-foreground text-xs"
            >
              {isPlaying ? <Pause className="w-4 h-4 ml-1 text-amber-500 dark:text-amber-400" /> : <Play className="w-4 h-4 ml-1 text-emerald-600 dark:text-emerald-400" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCameraView('default')}
              className="border-border bg-card hover:bg-muted text-foreground text-xs"
            >
              <RotateCcw className="w-4 h-4 ml-1 text-sky-500 dark:text-sky-400" />
              إعادة الكاميرا
            </Button>
          </div>
        </div>

        {/* Live Flight Telemetry */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 mb-6">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">السرعة المدارية (v)</span>
              <p className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono">{currentVelocityKms} km/s</p>
              <span className="text-[10px] text-muted-foreground font-mono">{(currentVelocityKms * 3600).toFixed(0)} km/h</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">الارتفاع اللحظي</span>
              <p className="text-base sm:text-lg font-bold text-sky-600 dark:text-sky-400 font-mono">{currentAltKm.toLocaleString()} km</p>
              <span className="text-[10px] text-muted-foreground">فوق سطح الأرض</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">زمن الدورة (T)</span>
              <p className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400 font-mono">
                {orbitalPeriodHours >= 2 ? `${orbitalPeriodHours} h` : `${orbitalPeriodMin} m`}
              </p>
              <span className="text-[10px] text-muted-foreground">قانون كبلر الثالث</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">الإهليلجية (e)</span>
              <p className="text-base sm:text-lg font-bold text-purple-600 dark:text-purple-400 font-mono">{eccentricity.toFixed(3)}</p>
              <span className="text-[10px] text-muted-foreground">{eccentricity < 0.01 ? 'دائري' : 'إهليلجي'}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">نصف المحور الأكبر (a)</span>
              <p className="text-base sm:text-lg font-bold text-foreground font-mono">{semiMajorAxisKm.toLocaleString()} km</p>
              <span className="text-[10px] text-muted-foreground">من مركز الأرض</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">دفع هوهمان Δv</span>
              <p className="text-base sm:text-lg font-bold text-cyan-600 dark:text-cyan-400 font-mono">{hohmannMetrics.total.toFixed(2)} km/s</p>
              <span className="text-[10px] text-muted-foreground">
                {hohmannMetrics.isReference ? 'مرجع LEO→GEO' : `Δv₁ ${deltaV_LEO_to_GTO} + Δv₂ ${deltaV_GTO_to_GEO}`}
              </span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto bg-muted/80 border border-border p-1 mb-6 rounded-xl gap-1 w-full">
            <TabsTrigger value="simulation" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>المدار الفضائي 3D</span>
            </TabsTrigger>
            <TabsTrigger value="challenges" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>التحديات المدارية</span>
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>كبلر وفيس-فيفا</span>
            </TabsTrigger>
            <TabsTrigger value="quiz" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>اختبار الفهم</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas + Lightweight 2D Fallback + HUD */}
              <div className="lg:col-span-2 space-y-3" ref={containerRef}>
                <Card className="bg-card border-border overflow-hidden shadow-xl relative">
                  <CardHeader className="py-3 px-4 bg-muted/40 border-b border-border flex flex-row items-center justify-between gap-2">
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-foreground">
                      <Globe2 className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
                      <span>المسار المداري حول الأرض (Keplerian Orbit)</span>
                    </CardTitle>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="border-blue-500/40 text-blue-600 dark:text-blue-300 bg-blue-500/10">
                        {selectedPreset?.nameEn ?? 'Custom'}
                      </Badge>
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground transition-all"
                        title="ملء الشاشة"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent data-preserve-dark className="p-0 h-[340px] sm:h-[440px] lg:h-[520px] bg-slate-950 relative">
                    {viewMode === '2d' ? (
                      <OrbitalFallback2D
                        semiMajorAxisKm={semiMajorAxisKm}
                        eccentricity={eccentricity}
                        trueAnomalyRad={trueAnomalyRad}
                        currentR_Km={currentR_Km}
                        currentVelocityKms={currentVelocityKms}
                        perigeeAltKm={perigeeAltKm}
                        apogeeAltKm={apogeeAltKm}
                      />
                    ) : (
                      <SimQualityGate
                        fallback={
                          <OrbitalFallback2D
                            semiMajorAxisKm={semiMajorAxisKm}
                            eccentricity={eccentricity}
                            trueAnomalyRad={trueAnomalyRad}
                            currentR_Km={currentR_Km}
                            currentVelocityKms={currentVelocityKms}
                            perigeeAltKm={perigeeAltKm}
                            apogeeAltKm={apogeeAltKm}
                            webglUnavailable
                          />
                        }
                      >
                        <Canvas camera={{ position: [0, 6.0, 10.0], fov: 45 }}>
                          <ambientLight intensity={0.5} />
                          <directionalLight position={[10, 10, 10]} intensity={1.5} />
                          <directionalLight position={[-10, -5, -10]} intensity={0.3} color="#38bdf8" />
                          <OrbitalMechanics3DScene
                            currentR_Km={currentR_Km}
                            semiMajorAxisKm={semiMajorAxisKm}
                            eccentricity={eccentricity}
                            trueAnomalyRad={trueAnomalyRad}
                            currentVelocityKms={currentVelocityKms}
                            perigeeAltKm={perigeeAltKm}
                            apogeeAltKm={apogeeAltKm}
                            isPlaying={isPlaying}
                          />
                          <OrbitControls
                            ref={controlsRef}
                            enablePan={true}
                            enableZoom={true}
                            minDistance={3.5}
                            maxDistance={22}
                          />
                        </Canvas>
                      </SimQualityGate>
                    )}

                    {/* Camera Angle Presets (3D only) */}
                    {viewMode === '3d' && (
                      <div className="absolute top-3 right-3 flex flex-wrap items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-800 text-[11px] z-10">
                        <button
                          type="button"
                          onClick={() => setCameraView('default')}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          المنظور العام
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('satellite')}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          القمر الصناعي
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('earth')}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          الأرض
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('top')}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          علوي
                        </button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* CyberLab HUD — placed cleanly outside fixed-height Canvas so it is never clipped or overlapping */}
                <CyberLabHUD
                  title={`القياس المداري المباشر • ${selectedPreset?.nameEn ?? 'مدار مخصص'}`}
                  statusBadge={isPlaying ? `نشط (${simSpeed}×)` : 'متوقف مؤقتاً'}
                  waveformColor="#38bdf8"
                  waveformSpeed={isPlaying ? simSpeed : 0}
                  oscilloscopeWaveform={isPlaying ? 'sine' : 'flat'}
                  metrics={[
                    {
                      id: 'velocity',
                      label: 'السرعة المدارية v',
                      value: currentVelocityKms,
                      unit: 'km/s',
                      color: 'text-emerald-600 dark:text-emerald-400',
                      progressPercent: Math.min(100, Math.round((currentVelocityKms / 11.2) * 100)),
                    },
                    {
                      id: 'altitude',
                      label: 'الارتفاع اللحظي h',
                      value: currentAltKm.toLocaleString(),
                      unit: 'km',
                      color: 'text-sky-600 dark:text-sky-400',
                      progressPercent: Math.min(100, Math.round((currentAltKm / 40000) * 100)),
                    },
                    {
                      id: 'period',
                      label: 'زمن الدورة T',
                      value: orbitalPeriodHours >= 2 ? `${orbitalPeriodHours} h` : `${orbitalPeriodMin} m`,
                      color: 'text-amber-600 dark:text-amber-400',
                      progressPercent: Math.min(100, Math.round((orbitalPeriodHours / 24) * 100)),
                    },
                    {
                      id: 'eccentricity',
                      label: 'الإهليلجية e',
                      value: eccentricity.toFixed(3),
                      color: 'text-purple-600 dark:text-purple-400',
                      progressPercent: Math.min(100, Math.round(eccentricity * 100)),
                    },
                  ]}
                />
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                      <Rocket className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                      إعدادات المدار ومناورات الدفع
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Orbit Presets */}
                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-2">اختر مداراً قياسياً</label>
                      <div className="space-y-1.5">
                        {PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleApplyPreset(p)}
                            className={`w-full p-2.5 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedPreset?.id === p.id
                                ? 'bg-primary/15 border-primary text-primary'
                                : 'bg-muted/50 border-border text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <div className="font-bold text-foreground">{p.nameAr}</div>
                            <div className="text-[10px] opacity-80">{p.perigeeAltKm}×{p.apogeeAltKm} كم • {p.description}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Perigee Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-foreground">ارتفاع نقطة الحضيض (Perigee)</label>
                        <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-bold">{perigeeAltKm.toLocaleString()} km</span>
                      </div>
                      <Slider
                        value={[perigeeAltKm]}
                        min={200}
                        max={36000}
                        step={100}
                        onValueChange={(val) => handlePerigeeChange(val[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Apogee Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-foreground">ارتفاع نقطة الأوج (Apogee)</label>
                        <span className="text-xs font-mono text-amber-600 dark:text-amber-400 font-bold">{apogeeAltKm.toLocaleString()} km</span>
                      </div>
                      <Slider
                        value={[apogeeAltKm]}
                        min={200}
                        max={40000}
                        step={100}
                        onValueChange={(val) => handleApogeeChange(val[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Hohmann Orbital Maneuvers */}
                    <div className="pt-2 border-t border-border space-y-2">
                      <label className="text-xs font-semibold text-foreground block">مناورات الدفع الصاروخي (Hohmann Δv)</label>
                      <div className="grid grid-cols-1 gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleHohmannBurn1}
                          className="justify-between text-xs h-auto py-2 border-border"
                        >
                          <span>الدفعة الأولى Δv₁ (رفع الأوج إلى GEO)</span>
                          <span className="font-mono text-cyan-600 dark:text-cyan-400">+{deltaV_LEO_to_GTO} km/s</span>
                        </Button>
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleCircularizeAtApogee}
                            className="text-[11px] h-auto py-1.5 border-border"
                          >
                            تدوير عند الأوج (Δv₂)
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleCircularizeAtPerigee}
                            className="text-[11px] h-auto py-1.5 border-border"
                          >
                            كبح وتدوير بالحضيض
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Simulation Speed */}
                    <div className="pt-2 border-t border-border">
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-semibold text-foreground">سرعة المحاكاة</label>
                        <span className="text-xs font-mono text-primary font-bold">{simSpeed}×</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0.5, 1, 2, 4].map((spd) => (
                          <Button
                            key={spd}
                            type="button"
                            size="sm"
                            variant={simSpeed === spd ? 'default' : 'outline'}
                            onClick={() => setSimSpeed(spd)}
                            className="h-7 text-xs font-mono"
                          >
                            {spd}×
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentName="الميكانيكا المدارية والفلكية"
                  currentMetrics={{
                    orbit: selectedPreset?.nameEn ?? 'Custom',
                    perigeeKm: perigeeAltKm,
                    apogeeKm: apogeeAltKm,
                    eccentricity: Number(eccentricity.toFixed(3)),
                    velocityKms: currentVelocityKms,
                    altitudeKm: currentAltKm,
                    periodMin: orbitalPeriodMin,
                  }}
                  hint={`قانون كبلر الثاني: سرعة القمر تبلغ ذروتها عند الحضيض (${perigeeAltKm} km) وتصل أدناها عند الأوج (${apogeeAltKm} km). معادلة فيس-فيفا تحكم السرعة في كل نقطة: v² = μ(2/r - 1/a).`}
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Challenges Engine */}
          <TabsContent value="challenges" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <LabChallengeEngine
                challenges={orbitalChallenges}
                currentMetrics={{
                  perigeeAltKm,
                  apogeeAltKm,
                  eccentricity,
                  currentVelocityKms,
                }}
              />
              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="py-3 px-4 border-b border-border">
                  <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                    <Rocket className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                    ضبط المدار أثناء التحدي
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    {PRESETS.map((p) => (
                      <Button
                        key={p.id}
                        type="button"
                        size="sm"
                        variant={selectedPreset?.id === p.id ? 'default' : 'outline'}
                        onClick={() => handleApplyPreset(p)}
                        className="text-xs h-auto py-2"
                      >
                        {p.nameEn}
                      </Button>
                    ))}
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-foreground">الحضيض (Perigee)</label>
                      <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-bold">{perigeeAltKm.toLocaleString()} km</span>
                    </div>
                    <Slider
                      value={[perigeeAltKm]}
                      min={200}
                      max={36000}
                      step={100}
                      onValueChange={(val) => handlePerigeeChange(val[0])}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-foreground">الأوج (Apogee)</label>
                      <span className="text-xs font-mono text-amber-600 dark:text-amber-400 font-bold">{apogeeAltKm.toLocaleString()} km</span>
                    </div>
                    <Slider
                      value={[apogeeAltKm]}
                      min={200}
                      max={40000}
                      step={100}
                      onValueChange={(val) => handleApogeeChange(val[0])}
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-muted/50 border border-border text-xs flex flex-wrap justify-between gap-2">
                    <span>الإهليلجية e: <strong className="font-mono text-primary">{eccentricity.toFixed(3)}</strong></span>
                    <span>السرعة v: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{currentVelocityKms} km/s</strong></span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 3: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-4 text-slate-300 leading-relaxed">
              <h3 className="text-xl font-bold text-sky-300">قوانين كبلر والميكانيكا المدارية الفلكية</h3>
              <p>
                تخضع حركة الأقمار الصناعية والمركبات الفضائية لقوانين يوهانس كبلر وقانون الجاذبية العام لنيوتن ومعادلة الطاقة المدارية (Vis-Viva Equation).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">1. معادلة فيس-فيفا (Vis-Viva Equation)</h4>
                  <p className="text-sm font-mono text-sky-300">v² = GM · (2/r - 1/a)</p>
                  <p className="text-xs text-slate-400">
                    تحدد السرعة المدارية v عند أي مسافة r من مركز الجرم الجاذب كدالة لنصف المحور الأكبر a وثابت الجاذبية القياسي GM.
                  </p>
                </div>
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">2. مناورة نقل هوهمان (Hohmann Transfer)</h4>
                  <p className="text-sm font-mono text-sky-300">Δv_total = Δv₁ + Δv₂</p>
                  <p className="text-xs text-slate-400">
                    أكثر المناورات الفضائية كفاءة في استهلاك الوقود لنقل قمر صناعي بين مدارين دائريين متحدي المركز باستخدام مدار إهليلجي وسيط.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                    <HelpCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-emerald-300">
                        اختبار الفهم – مفاهيم الميكانيكا المدارية ومناورة هوهمان
                      </h3>
                      <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 bg-cyan-500/10 text-[11px] flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        الجولة {quizRound.roundNumber}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      بنك أسئلة متنوع ({ORBITAL_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="border-slate-700 text-slate-300 bg-slate-800/60 text-xs">
                    السؤال {Math.min(currentQuestionIndex + 1, quizRound.questions.length)} من {quizRound.questions.length}
                  </Badge>
                  <Badge variant="outline" className="text-emerald-400 border-emerald-500/30 bg-emerald-500/10 text-xs">
                    النقاط: {quizScore} / {quizRound.questions.length}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetQuestions}
                    className="border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>تقدم الجولة الحالية</span>
                  <span>
                    تم استكشاف {quizRound.seenIds.length} من {ORBITAL_QUIZ_BANK.length} سؤالاً في البنك
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-l from-emerald-400 to-cyan-500"
                    initial={false}
                    animate={{
                      width: `${
                        isQuizComplete
                          ? 100
                          : ((currentQuestionIndex + (quizSubmitted ? 1 : 0)) / quizRound.questions.length) * 100
                      }%`,
                    }}
                    transition={{ duration: 0.35 }}
                  />
                </div>
              </div>

              {freshRoundNotice && !isQuizComplete && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>تم تحميل مجموعة جديدة ومختلفة من الأسئلة للجولة {quizRound.roundNumber}!</span>
                </div>
              )}

              <AnimatePresence mode="wait">
                {!isQuizComplete && currentQuestion ? (
                  <motion.div
                    key={`${quizRound.roundNumber}-${currentQuestion.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="p-5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Badge variant="outline" className="border-sky-500/40 text-sky-300 bg-sky-500/10 text-[11px]">
                        {currentQuestion.topic}
                      </Badge>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Q#{currentQuestion.id}
                      </span>
                    </div>

                    <p className="font-semibold text-slate-100 text-base leading-relaxed">
                      {currentQuestion.question}
                    </p>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((option, idx) => {
                        const isSelected = quizAnswer === idx;
                        const isCorrect = idx === currentQuestion.correctAnswer;

                        return (
                          <button
                            key={idx}
                            disabled={quizSubmitted}
                            onClick={() => handleQuizSubmit(idx)}
                            className={`w-full text-right p-3.5 rounded-xl border text-sm transition-all flex items-center justify-between gap-3 ${
                              quizSubmitted
                                ? isCorrect
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-md shadow-emerald-500/10'
                                  : isSelected
                                  ? 'bg-red-500/20 border-red-500 text-red-300'
                                  : 'bg-slate-900/60 border-slate-800/70 text-slate-500 opacity-60'
                                : 'bg-slate-900/80 border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border ${
                                  quizSubmitted
                                    ? isCorrect
                                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                                      : isSelected
                                      ? 'bg-red-500/30 border-red-400 text-red-200'
                                      : 'bg-slate-900 border-slate-800 text-slate-500'
                                    : 'bg-slate-800 border-slate-700 text-slate-300'
                                }`}
                              >
                                {OPTION_LABELS[idx] ?? idx + 1}
                              </span>
                              <span className="flex-1 leading-relaxed">{option}</span>
                            </div>
                            {quizSubmitted && isCorrect && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                            )}
                            {quizSubmitted && isSelected && !isCorrect && (
                              <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="space-y-4 pt-2">
                        <div
                          className={`p-4 rounded-xl text-xs leading-relaxed border ${
                            quizAnswer === currentQuestion.correctAnswer
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : 'bg-red-500/10 text-red-300 border-red-500/30'
                          }`}
                        >
                          <div className="font-bold mb-1.5 flex items-center gap-1.5 text-sm">
                            {quizAnswer === currentQuestion.correctAnswer ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>إجابة صحيحة ورائعة!</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                                <span>إجابة غير صحيحة. التفسير العلمي:</span>
                              </>
                            )}
                          </div>
                          <p className="text-slate-300 leading-relaxed">{currentQuestion.explanation}</p>
                        </div>

                        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                          <Button
                            variant="outline"
                            onClick={handleResetQuestions}
                            className="border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                            إعادة الأسئلة (مجموعة جديدة)
                          </Button>
                          <Button
                            onClick={handleNextQuestion}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
                          >
                            <span>
                              {currentQuestionIndex < quizRound.questions.length - 1
                                ? 'السؤال التالي'
                                : 'عرض نتيجة الجولة'}
                            </span>
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={`summary-${quizRound.roundNumber}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="p-6 bg-slate-950/80 rounded-xl border border-slate-800 text-center space-y-5"
                  >
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <Trophy className="w-9 h-9 text-amber-400" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xl font-extrabold text-slate-100">
                        {quizScore === quizRound.questions.length
                          ? 'إتقان كامل لمفاهيم الميكانيكا المدارية ومناورة هوهمان!'
                          : quizScore >= Math.ceil(quizRound.questions.length * 0.75)
                          ? 'أداء متميز جداً!'
                          : quizScore >= Math.ceil(quizRound.questions.length * 0.5)
                          ? 'أداء جيد، يمكنك تعزيز فهمك بجولة جديدة!'
                          : 'محاولة جيدة، جرّب جولة جديدة لتثبيت المفاهيم!'}
                      </h4>
                      <p className="text-sm text-slate-300">
                        حصلت على{' '}
                        <span className="font-bold text-emerald-400">
                          {quizScore} من {quizRound.questions.length}
                        </span>{' '}
                        ({Math.round((quizScore / quizRound.questions.length) * 100)}%) في الجولة {quizRound.roundNumber}
                      </p>
                      <p className="text-xs text-slate-400">
                        {quizRound.seenIds.length < ORBITAL_QUIZ_BANK.length
                          ? `لا يزال أمامك ${ORBITAL_QUIZ_BANK.length - quizRound.seenIds.length} سؤالاً جديداً لم تشاهده بعد في بنك الأسئلة.`
                          : `أحسنت! استكشفت جميع الأسئلة الـ ${ORBITAL_QUIZ_BANK.length} في بنك الأسئلة، ويمكنك بدء دورة جديدة بترتيب وخيارات متجددة.`}
                      </p>
                    </div>

                    <div className="max-w-md mx-auto w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          quizScore === quizRound.questions.length
                            ? 'bg-emerald-500'
                            : quizScore >= quizRound.questions.length / 2
                            ? 'bg-amber-500'
                            : 'bg-cyan-500'
                        }`}
                        style={{ width: `${(quizScore / quizRound.questions.length) * 100}%` }}
                      />
                    </div>

                    <div className="pt-2 flex justify-center">
                      <Button
                        onClick={handleResetQuestions}
                        className="bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        إعادة الأسئلة (أسئلة جديدة)
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
