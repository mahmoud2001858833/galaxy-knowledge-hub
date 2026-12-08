import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Layers, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle,
  Activity, BookOpen, Zap, Maximize2, Minimize2, Sparkles, Trophy, ChevronLeft,
  Volume2, VolumeX, Download, Lightbulb, Target, CheckSquare, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';

interface CrystalSample {
  id: string;
  nameAr: string;
  nameEn: string;
  dSpacingAngstrom: number;
  crystalSystemAr: string;
  color: string;
}

const CRYSTALS: CrystalSample[] = [
  { id: 'nacl', nameAr: 'ملح الطعام (NaCl)', nameEn: 'Sodium Chloride', dSpacingAngstrom: 2.82, crystalSystemAr: 'مكعب مركزي الوجه (FCC)', color: '#38bdf8' },
  { id: 'silicon', nameAr: 'السيليكون (Si)', nameEn: 'Silicon (111)', dSpacingAngstrom: 3.13, crystalSystemAr: 'بنية الألماس المكعبة', color: '#cbd5e1' },
  { id: 'aluminum', nameAr: 'الألمنيوم (Al)', nameEn: 'Aluminum (200)', dSpacingAngstrom: 2.02, crystalSystemAr: 'مكعب مركزي الأوجه', color: '#94a3b8' },
  { id: 'gold', nameAr: 'الذهب (Au)', nameEn: 'Gold (111)', dSpacingAngstrom: 2.35, crystalSystemAr: 'مكعب مركزي الأوجه', color: '#fbbf24' },
];

const XRAY_WAVELENGTH_ANGSTROM = 1.5406;

interface XRayQuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const XRD_QUIZ_BANK: XRayQuizQuestion[] = [
  {
    id: 1,
    topic: 'شرط الطول الموجي',
    question: 'لماذا تُستخدم الأشعة السينية تحديداً (وليس الضوء المرئي) لدراسة التركيب الذري والشبكة البلورية للمعادن؟',
    options: [
      'لأن الأشعة السينية لا تتأثر بالحرارة.',
      'لأن طولها الموجي (حوالي 1 أنغستروم) يماثل تقريباً المسافات البينية الفاصلة بين الذرات في البلورة.',
      'لأن الأشعة السينية غير مرئية للعين البشرية.',
      'لأن سرعة الأشعة السينية في الفراغ تفوق سرعة الضوء.',
    ],
    correctAnswer: 1,
    explanation: 'لكي يحدث حيود قابل للقياس يجب أن يكون الطول الموجي للأشعة مقارباً لأبعاد المسافات البينية بين المستويات الذرية في البلورة (في حدود 0.1 نانومتر أو 1 أنغستروم)، وهو ما توفره الأشعة السينية بخلاف الضوء المرئي.',
  },
  {
    id: 2,
    topic: 'معادلة براغ',
    question: 'ما الصيغة الرياضية الصحيحة لقانون براغ الذي يحدد شرط حدوث التداخل البنّاء (قمة الحيود) في البلورات؟',
    options: [
      'n · λ = 2 · d · sin(θ)',
      'n · λ = d · cos(θ)',
      '2 · n · λ = d · tan(θ)',
      'λ = 2 · n · d · sin(2θ)',
    ],
    correctAnswer: 0,
    explanation: 'ينص قانون براغ على أن فرق المسار بين شعاعين منعكسين عن مستويين ذريين متجاورين يساوي 2d sin(θ)، ويحدث التداخل البنّاء عندما يساوي هذا الفرق عدداً صحيحاً من الأطوال الموجية (nλ).',
  },
  {
    id: 3,
    topic: 'فرق المسار والتداخل البنّاء',
    question: 'ما الشرط الفيزيائي لحدوث تداخل بنّاء وظهور قمة شدة حيود عالية عند الكاشف في تجربة XRD؟',
    options: [
      'أن تكون زاوية السقوط θ مساوية للصفر تماماً.',
      'أن يساوي فرق المسار بين الأشعة المنعكسة عن المستويات الذرية المتتالية مضاعفاً صحيحاً للطول الموجي (nλ).',
      'أن يساوي فرق المسار نصف طول موجي (λ/2) بالضبط.',
      'أن تمتص البلورة جميع الأشعة السينية الساقطة عليها.',
    ],
    correctAnswer: 1,
    explanation: 'عندما يكون فرق المسار مساوياً لـ nλ تتطابق قمم الموجات المنعكسة من المستويات الذرية المتوازية فتتعزز بتداخل بنّاء يعطي قمة حيود واضحة، بينما يؤدي فرق المسار (n + 1/2)λ إلى تداخل هدّام.',
  },
  {
    id: 4,
    topic: 'المسافة البينية وزاوية الحيود',
    question: 'عند ثبات الطول الموجي للأشعة السينية (λ) ورتبة الحيود (n = 1)، ماذا يحدث لزاوية قمة براغ (θ) عند الانتقال إلى بلورة ذات مسافة بينية (d) أصغر؟',
    options: [
      'تقل زاوية قمة الحيود (θ) لأن العلاقة بين d و sin(θ) طردية.',
      'تبقى زاوية قمة الحيود ثابتة لا تتغير بتغير نوع البلورة.',
      'تزداد زاوية قمة الحيود (θ) لأن العلاقة بين d و sin(θ) علاقة عكسية.',
      'تنعدم ظاهرة الحيود تماماً عند صغر المسافة البينية d.',
    ],
    correctAnswer: 2,
    explanation: 'من قانون براغ sin(θ) = nλ / (2d) نجد أن sin(θ) يتناسب عكسياً مع d؛ لذا فإن السيليكون (d = 3.13 Å) يعطي قمة عند θ = 14.2°، بينما الألمنيوم الأصغر مسافةً (d = 2.02 Å) يعطي قمته عند زاوية أكبر (22.4°).',
  },
  {
    id: 5,
    topic: 'هندسة مقياس الزوايا (Goniometer)',
    question: 'في جهاز مقياس الزوايا البلوري (Goniometer)، إذا كانت زاوية سقوط الأشعة السينية على المستويات البلورية هي θ = 15.8°، فكم تكون زاوية ذراع الكاشف (2θ) بالنسبة لاتجاه الشعاع الساقط؟',
    options: [
      '15.8°',
      '7.9°',
      '31.6°',
      '47.4°',
    ],
    correctAnswer: 2,
    explanation: 'ينحرف الشعاع المنعكس عن امتداد الشعاع الساقط بزاوية تساوي ضعف زاوية براغ أي 2θ؛ لذلك يتحرك ذراع الكاشف بضعف زاوية العينة (2 × 15.8° = 31.6°)، وهو المحور الأفقي القياسي في مخططات XRD.',
  },
  {
    id: 6,
    topic: 'حساب المسافة البينية',
    question: 'إذا سقطت أشعة سينية طولها الموجي λ = 1.5 Å على بلورة وحدثت قمة الحيود الأولى (n = 1) عند زاوية θ = 30° (علماً أن sin(30°) = 0.5)، فكم تبلغ المسافة البينية (d) بين المستويات الذرية؟',
    options: [
      '3.0 Å',
      '1.5 Å',
      '0.75 Å',
      '2.25 Å',
    ],
    correctAnswer: 1,
    explanation: 'بتطبيق قانون براغ: d = nλ / (2 sin θ) = (1 × 1.5) / (2 × 0.5) = 1.5 Å. تُمكّن هذه العلاقة الفيزيائيين من تحديد أبعاد الشبكة البلورية بدقة الأنغستروم.',
  },
  {
    id: 7,
    topic: 'الحد الأقصى للطول الموجي',
    question: 'وفقاً لقانون براغ (nλ = 2d sin θ)، ما الشرط الرياضي الضروري لكي يمكن رصد حيود الرتبة الأولى (n = 1) من بلورة مسافتها البينية d؟',
    options: [
      'أن يكون الطول الموجي λ أكبر من ضعف المسافة البينية (λ > 2d).',
      'أن يكون الطول الموجي λ أقل من أو يساوي ضعف المسافة البينية (λ ≤ 2d).',
      'أن تكون المسافة البينية d مساوية للصفر.',
      'أن يكون الطول الموجي λ أكبر من 100 ضعف المسافة البينية d.',
    ],
    correctAnswer: 1,
    explanation: 'بما أن القيمة العظمى لـ sin(θ) هي 1، فإن sin(θ) = λ / (2d) ≤ 1، مما يفرض الشرط λ ≤ 2d. إذا كان الطول الموجي أكبر من 2d فلن تتحقق معادلة براغ عند أي زاوية.',
  },
  {
    id: 8,
    topic: 'رتب الحيود العليا',
    question: 'في مخطط الحيود (XRD Diffractogram)، إذا ظهرت قمة الحيود الأولى (n = 1) لبلورة عند sin(θ₁) = 0.25، فما قيمة sin(θ₂) المتوقعة لقمة الحيود الثانية (n = 2) لنفس المستويات البلورية؟',
    options: [
      '0.25 (تبقى عند نفس الزاوية)',
      '0.125 (تنخفض إلى النصف)',
      '0.50 (أي عند زاوية θ₂ = 30°)',
      '1.00 (أي عند زاوية 90°)',
    ],
    correctAnswer: 2,
    explanation: 'من قانون براغ sin(θₙ) = nλ / (2d) يتضح أن sin(θ) يتناسب طردياً مع رتبة الحيود n؛ لذا عند n = 2 يتضاعف جيب الزاوية ليصبح 2 × 0.25 = 0.50، وتظهر قمة ثانية عند زاوية أكبر.',
  },
  {
    id: 9,
    topic: 'الأشعة أحادية الطول الموجي',
    question: 'في أجهزة حيود الأشعة السينية يُستخدم غالباً مصدر نحاسي (Cu Kα) بطول موجي ثابت λ = 1.5406 Å. لماذا يُشترط أن تكون الأشعة أحادية الطول الموجي (Monochromatic)؟',
    options: [
      'لأن تثبيت الطول الموجي λ يجعل كل قمة في مخطط الحيود تعبر بوضوح عن مسافة بينية d محددة دون تداخل قمم لأطوال موجية مختلفة.',
      'لزيادة درجة حرارة العينة البلورية أثناء القياس.',
      'لأن الأشعة متعددة الأطوال الموجية لا تستطيع اختراق الهواء.',
      'لتغيير نوع الشبكة البلورية للعينة من مكعبة إلى سداسية.',
    ],
    correctAnswer: 0,
    explanation: 'في معادلة براغ يرتبط الطول الموجي λ بالمسافة البينية d؛ وبتثبيت λ باستخدام حزمة أحادية الطول الموجي مثل Cu Kα، يصبح بالإمكان حساب المسافات البينية d مباشرة ودون لبس من زوايا القمم θ.',
  },
  {
    id: 10,
    topic: 'مقارنة العينات البلورية',
    question: 'بالنظر إلى العينات الأربع في المحاكاة (السيليكون d = 3.13 Å، ملح الطعام d = 2.82 Å، الذهب d = 2.35 Å، الألمنيوم d = 2.02 Å)، أي بلورة تظهر قمتها الأولى (n = 1) عند أصغر زاوية حيود θ؟',
    options: [
      'الألمنيوم (Al) لأن له أصغر مسافة بينية (d = 2.02 Å).',
      'الذهب (Au) لأن كتلته الذرية هي الأكبر.',
      'السيليكون (Si) لأن له أكبر مسافة بينية (d = 3.13 Å).',
      'جميع العينات تظهر قمتها عند نفس الزاوية لأن الطول الموجي واحد.',
    ],
    correctAnswer: 2,
    explanation: 'لأن sin(θ) = λ / (2d) يتناسب عكسياً مع d، فإن العينة ذات المسافة البينية الأكبر وهي السيليكون (d = 3.13 Å) تحقق شرط براغ عند أصغر زاوية سقوط (θ ≈ 14.2°).',
  },
  {
    id: 11,
    topic: 'البصمة البلورية للمواد',
    question: 'كيف يستطيع العلماء التمييز بين مادتين بلوريتين مجهولتين باستخدام مخطط حيود الأشعة السينية (XRD Diffractogram)؟',
    options: [
      'لأن لون الأشعة السينية المنعكسة يتغير حسب لون المعدن.',
      'لأن لكل مادة بلورية ترتيباً ذرياً ومسافات بينية فريدة تنتج مجموعة مميزة من قمم الحيود عند زوايا 2θ محددة تشبه «البصمة».',
      'لأن المواد البلورية لا تُحدث أي قمم حيود إلا إذا كانت منصهرة.',
      'لأن شدة الإشعاع تكون متساوية تماماً عند جميع الزوايا لجميع المواد.',
    ],
    correctAnswer: 1,
    explanation: 'يُعد مخطط XRD بصمة بنيوية فريدة لكل طور بلوري، إذ تحدد مواقع قمم الحيود (2θ) أبعاد الخلية الوحدوية والمسافات البينية، مما يتيح التعرف على المعادن والسبائك والمركبات بدقة.',
  },
  {
    id: 12,
    topic: 'التطبيقات العلمية والتاريخية',
    question: 'ما أحد أعظم الإنجازات العلمية التي اعتمدت بشكل مباشر على تقنية حيود الأشعة السينية وقانون براغ في القرن العشرين؟',
    options: [
      'قياس سرعة الرياح في طبقات الغلاف الجوي العليا.',
      'توليد الطاقة الكهربائية مباشرة من دوران الكواكب.',
      'كشف البنية الحلزونية المزدوجة لجزيء الحمض النووي (DNA) والتركيب ثلاثي الأبعاد للبروتينات والبلورات.',
      'رصد الموجات الزلزالية في باطن الأرض.',
    ],
    correctAnswer: 2,
    explanation: 'أسهمت تقنية حيود الأشعة السينية (التي نال عنها الأب والابن براغ جائزة نوبل 1915) في كشف التركيب الذري للمواد والبلورات، وكانت صورة الحيود الشهيرة (Photo 51) مفتاحاً لاكتشاف البنية الحلزونية المزدوجة للـ DNA.',
  },
];

const QUESTIONS_PER_ROUND = 4;
const OPTION_LABELS = ['أ', 'ب', 'ج', 'د'];

const shuffleArray = <T,>(items: T[]): T[] => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const shuffleQuestionOptions = (q: XRayQuizQuestion): XRayQuizQuestion => {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((o) => o.text),
    correctAnswer: shuffled.findIndex((o) => o.isCorrect),
  };
};

const pickNextQuizRound = (seenIds: number[], lastRoundIds: number[]) => {
  const unseen = XRD_QUIZ_BANK.filter((q) => !seenIds.includes(q.id));

  if (unseen.length >= QUESTIONS_PER_ROUND) {
    const picked = shuffleArray(unseen).slice(0, QUESTIONS_PER_ROUND).map(shuffleQuestionOptions);
    return {
      questions: picked,
      nextSeenIds: [...seenIds, ...picked.map((q) => q.id)],
    };
  }

  // Remaining unseen + fresh pool excluding the immediately preceding round so questions never repeat back-to-back
  const freshPool = shuffleArray(
    XRD_QUIZ_BANK.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id)),
  );
  const combined = shuffleArray([...unseen, ...freshPool].slice(0, QUESTIONS_PER_ROUND)).map(shuffleQuestionOptions);
  return {
    questions: combined,
    nextSeenIds: combined.map((q) => q.id),
  };
};

interface XRD3DProps {
  thetaDeg: number;
  selectedCrystal: CrystalSample;
  isConstructive: boolean;
  isPlaying: boolean;
}

function Goniometer3DScene({
  thetaDeg,
  selectedCrystal,
  isConstructive,
  isPlaying,
}: XRD3DProps) {
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const detectorAngleRad = ((2 * thetaDeg) * Math.PI) / 180;
  const incidentPulseRef = useRef<THREE.Mesh>(null);
  const diffractedPulseRef = useRef<THREE.Mesh>(null);
  const pulsePhaseRef = useRef<number>(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    pulsePhaseRef.current = (pulsePhaseRef.current + delta * 1.4) % 1;
    const phase = pulsePhaseRef.current;
    if (incidentPulseRef.current) {
      incidentPulseRef.current.position.x = -3.3 + phase * 3.3;
    }
    if (diffractedPulseRef.current) {
      diffractedPulseRef.current.position.x = phase * 3.4;
    }
  });

  const latticePoints = useMemo(() => {
    const points: Array<[number, number, number, boolean]> = [];
    for (let x = -2; x <= 2; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -2; z <= 2; z++) {
          const isIonA = (x + y + z) % 2 === 0;
          points.push([x * 0.45, y * 0.45, z * 0.45, isIonA]);
        }
      }
    }
    return points;
  }, []);

  return (
    <group>
      {/* BASE GONIOMETER PLATTER */}
      <mesh position={[0, -1.6, 0]}>
        <cylinderGeometry args={[3.8, 4.0, 0.4, 48]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* ROTATING CRYSTAL SAMPLE (-theta) */}
      <group rotation={[0, -thetaRad, 0]}>
        {latticePoints.map((pt, idx) => (
          <mesh key={`atom-${idx}`} position={[pt[0], pt[1], pt[2]]}>
            <sphereGeometry args={[pt[3] ? 0.09 : 0.06, 12, 12]} />
            <meshStandardMaterial
              color={pt[3] ? selectedCrystal.color : '#f1f5f9'}
              metalness={0.7}
              roughness={0.2}
            />
          </mesh>
        ))}
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 1.0, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} />
        </mesh>
      </group>

      {/* X-RAY TUBE */}
      <group position={[-3.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.3, 0.45, 1.5, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.8, 16]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} />
        </mesh>
        <Html position={[0, 1.8, 0]} center>
          <div className="bg-slate-900/95 text-cyan-200 text-xs font-bold px-2.5 py-1 rounded-md border border-cyan-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            أنبوب الأشعة السينية (Cu Kα)
          </div>
        </Html>
      </group>

      {/* INCIDENT BEAM */}
      <mesh position={[-1.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 3.5, 8]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh ref={incidentPulseRef} position={[-3.3, 0, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color="#7dd3fc" />
      </mesh>

      {/* ROTATING DETECTOR ARM (-2theta matching crystal -theta rotation) */}
      <group rotation={[0, -detectorAngleRad, 0]}>
        <mesh position={[2.2, -1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 3.2, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.8} />
        </mesh>
        <mesh position={[3.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.4, 0.5, 1.4, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>

        <mesh position={[1.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 3.6, 8]} />
          <meshBasicMaterial
            color={isConstructive ? '#22c55e' : '#64748b'}
            opacity={isConstructive ? 0.9 : 0.25}
            transparent
          />
        </mesh>

        <mesh ref={diffractedPulseRef} position={[0, 0, 0]} visible={isConstructive}>
          <sphereGeometry args={[0.1, 12, 12]} />
          <meshBasicMaterial color="#4ade80" />
        </mesh>

        {isConstructive && (
          <pointLight position={[3.6, 0, 0]} color="#22c55e" intensity={4} distance={4} />
        )}

        <Html position={[3.6, 1.0, 0]} center>
          <div className="bg-slate-900/95 text-emerald-200 text-xs font-bold px-2.5 py-1 rounded-md border border-emerald-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            كاشف الحيود (2θ = {(2 * thetaDeg).toFixed(1)}°)
          </div>
        </Html>
      </group>
    </group>
  );
}

function Goniometer2DFallback({
  thetaDeg,
  selectedCrystal,
  isConstructive,
}: Omit<XRD3DProps, 'isPlaying'>) {
  const twoThetaRad = ((2 * thetaDeg) * Math.PI) / 180;
  const cx = 200;
  const cy = 140;
  const armLen = 110;
  const detX = cx + armLen * Math.cos(twoThetaRad);
  const detY = cy - armLen * Math.sin(twoThetaRad);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-slate-950 text-slate-100">
      <svg viewBox="0 0 400 260" className="w-full max-w-md h-auto" role="img" aria-label="مخطط ثنائي الأبعاد لمقياس الزوايا البلوري">
        <circle cx={cx} cy={cy} r={115} fill="none" stroke="#334155" strokeDasharray="4 4" strokeWidth={1.5} />
        {/* X-ray tube */}
        <rect x={30} y={cy - 14} width={48} height={28} rx={6} fill="#334155" stroke="#64748b" />
        <text x={54} y={cy - 22} textAnchor="middle" fill="#7dd3fc" fontSize={11} fontWeight="bold">أنبوب الأشعة</text>
        {/* Incident beam */}
        <line x1={78} y1={cy} x2={cx} y2={cy} stroke="#38bdf8" strokeWidth={3} />
        {/* Crystal sample rotated by -theta */}
        <g transform={`translate(${cx}, ${cy}) rotate(${-thetaDeg})`}>
          <rect x={-18} y={-10} width={36} height={20} rx={4} fill={selectedCrystal.color} fillOpacity={0.35} stroke={selectedCrystal.color} strokeWidth={2} />
        </g>
        {/* Diffracted beam to detector at -2theta */}
        <line
          x1={cx}
          y1={cy}
          x2={detX}
          y2={detY}
          stroke={isConstructive ? '#22c55e' : '#64748b'}
          strokeWidth={isConstructive ? 3.5 : 2}
          strokeDasharray={isConstructive ? undefined : '5 4'}
        />
        {/* Detector */}
        <circle cx={detX} cy={detY} r={12} fill="#1e293b" stroke={isConstructive ? '#22c55e' : '#94a3b8'} strokeWidth={2.5} />
        <text x={detX} y={detY - 18} textAnchor="middle" fill={isConstructive ? '#4ade80' : '#cbd5e1'} fontSize={11} fontWeight="bold">
          الكاشف (2θ = {(2 * thetaDeg).toFixed(1)}°)
        </text>
        <text x={cx} y={cy + 36} textAnchor="middle" fill="#e2e8f0" fontSize={11}>
          {selectedCrystal.nameAr} • θ = {thetaDeg.toFixed(1)}°
        </text>
      </svg>
      <p className="text-xs text-slate-400 text-center mt-2">
        وضع العرض ثنائي الأبعاد (بديل WebGL) — يعرض هندسة السقوط والحيود بزاوية 2θ بدقة.
      </p>
    </div>
  );
}

export default function XRayDiffractionSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States
  const [selectedCrystal, setSelectedCrystal] = useState<CrystalSample>(CRYSTALS[0]);
  const [thetaDeg, setThetaDeg] = useState<number>(10.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Missions
  const [mission1Completed, setMission1Completed] = useState<boolean>(false);
  const [mission2Completed, setMission2Completed] = useState<boolean>(false);
  const [mission3Completed, setMission3Completed] = useState<boolean>(false);

  // Dynamic Quiz States
  const [quizRound, setQuizRound] = useState<{
    questions: XRayQuizQuestion[];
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

  const theoreticalPeakTheta = useMemo(() => {
    const sinTheta = XRAY_WAVELENGTH_ANGSTROM / (2 * selectedCrystal.dSpacingAngstrom);
    const rad = Math.asin(sinTheta);
    return +(rad * (180 / Math.PI)).toFixed(1);
  }, [selectedCrystal]);

  const theoreticalPeak2Theta = useMemo(() => {
    const sinTheta2 = (2 * XRAY_WAVELENGTH_ANGSTROM) / (2 * selectedCrystal.dSpacingAngstrom);
    if (sinTheta2 > 1) return null;
    const rad = Math.asin(sinTheta2);
    return +(rad * (180 / Math.PI)).toFixed(1);
  }, [selectedCrystal]);

  const isConstructiveFirst = Math.abs(thetaDeg - theoreticalPeakTheta) < 0.6;
  const isConstructiveSecond =
    theoreticalPeak2Theta !== null && Math.abs(thetaDeg - theoreticalPeak2Theta) < 0.6;
  const isConstructive = isConstructiveFirst || isConstructiveSecond;
  const activeBraggOrder = isConstructiveFirst ? 1 : isConstructiveSecond ? 2 : null;

  const relativeIntensity = useMemo(() => {
    const diff1 = thetaDeg - theoreticalPeakTheta;
    const peak1 = 100 / (1 + Math.pow(diff1 / 0.5, 2));
    let peak2 = 0;
    if (theoreticalPeak2Theta !== null) {
      const diff2 = thetaDeg - theoreticalPeak2Theta;
      peak2 = 45 / (1 + Math.pow(diff2 / 0.5, 2));
    }
    return +Math.min(100, peak1 + peak2).toFixed(1);
  }, [thetaDeg, theoreticalPeakTheta, theoreticalPeak2Theta]);

  const liveStateRef = useRef({
    crystalId: selectedCrystal.id,
    thetaDeg,
    relativeIntensity,
    isConstructive,
  });
  liveStateRef.current = {
    crystalId: selectedCrystal.id,
    thetaDeg,
    relativeIntensity,
    isConstructive,
  };

  const hudMetrics = useMemo(() => {
    return [
      {
        id: 'theta',
        label: 'زاوية السقوط (θ)',
        value: Number(thetaDeg.toFixed(1)),
        unit: '°',
        status: isConstructive ? ('nominal' as const) : ('idle' as const),
        min: 5,
        max: 55,
      },
      {
        id: 'twotheta',
        label: 'زاوية الكاشف (2θ)',
        value: Number((2 * thetaDeg).toFixed(1)),
        unit: '°',
        status: isConstructive ? ('nominal' as const) : ('idle' as const),
        min: 10,
        max: 110,
      },
      {
        id: 'intensity',
        label: 'شدة الحيود النسبية',
        value: relativeIntensity,
        unit: '%',
        status: isConstructive ? ('nominal' as const) : ('idle' as const),
        min: 0,
        max: 100,
      },
      {
        id: 'spacing',
        label: 'المسافة البينية (d)',
        value: selectedCrystal.dSpacingAngstrom,
        unit: 'Å',
        status: 'nominal' as const,
        min: 1.5,
        max: 4.0,
      },
    ];
  }, [thetaDeg, relativeIntensity, selectedCrystal, isConstructive]);

  const challenges: Challenge[] = useMemo(() => {
    return [
      {
        id: 'nacl_peak',
        title: 'رصد قمة حيود ملح الطعام NaCl (200)',
        description: 'اختر بلورة NaCl واضبط زاوية مقياس الزوايا θ إلى 15.9° (2θ = 31.8°) لتحقيق شرط براغ للمستوى (200) والحصول على شدة حيود عظمى.',
        targetDescription: 'عينة NaCl • شدة الحيود ≥ 87% عند θ ≈ 15.9° لمدة 3 ثوانٍ',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        targetMetric: 'شدة الحيود',
        checkSuccess: () =>
          liveStateRef.current.crystalId === 'nacl' &&
          liveStateRef.current.relativeIntensity >= 87,
      },
      {
        id: 'silicon_lattice',
        title: 'حيود مستويات السيليكون Si (111)',
        description: 'اختر بلورة السيليكون واضبط الزاوية عند قمة براغ الأولى θ = 14.2° (2θ = 28.4°) لدراسة الشبيكة الألماسية.',
        targetDescription: 'عينة السيليكون (Si) • شدة الحيود ≥ 87% عند θ ≈ 14.2° لمدة 3 ثوانٍ',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 120,
        targetMetric: 'شدة حيود السيليكون',
        checkSuccess: () =>
          liveStateRef.current.crystalId === 'silicon' &&
          liveStateRef.current.relativeIntensity >= 87,
      },
      {
        id: 'gold_fcc',
        title: 'تحليل شبكة الذهب النقي Au (111)',
        description: 'اختر الذهب واضبط زاوية الحيود θ على 19.1° (2θ = 38.2°) لرصد انعكاس المستويات البلورية كثيفة التراص (FCC).',
        targetDescription: 'عينة الذهب (Au) • شدة الحيود ≥ 87% عند θ ≈ 19.1° لمدة 3 ثوانٍ',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 150,
        targetMetric: 'شدة حيود الذهب',
        checkSuccess: () =>
          liveStateRef.current.crystalId === 'gold' &&
          liveStateRef.current.relativeIntensity >= 87,
      },
    ];
  }, []);

  // Mission check
  useEffect(() => {
    // Mission 1: Find Bragg peak of NaCl (200) (approx 15.8°)
    if (selectedCrystal.id === 'nacl' && isConstructive && !mission1Completed) {
      setMission1Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 2: Find Silicon (111) peak
    if (selectedCrystal.id === 'silicon' && isConstructive && !mission2Completed) {
      setMission2Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 3: Test Aluminum or Gold
    if ((selectedCrystal.id === 'aluminum' || selectedCrystal.id === 'gold') && isConstructive && !mission3Completed) {
      setMission3Completed(true);
      labSound.playSuccessChime();
    }
  }, [selectedCrystal, isConstructive, mission1Completed, mission2Completed, mission3Completed]);

  const xrdData = useMemo(() => {
    const data = [];
    for (let t = 5; t <= 55; t += 0.5) {
      const diff1 = t - theoreticalPeakTheta;
      const peak1 = 100 / (1 + Math.pow(diff1 / 0.4, 2));
      let peak2 = 0;
      if (theoreticalPeak2Theta !== null) {
        const diff2 = t - theoreticalPeak2Theta;
        peak2 = 45 / (1 + Math.pow(diff2 / 0.4, 2));
      }
      const baseline = 1.2 + 0.35 * Math.sin(t * 2.7);
      data.push({
        twoTheta: +(2 * t).toFixed(1),
        theta: t,
        intensity: +Math.min(100, peak1 + peak2 + baseline).toFixed(1),
      });
    }
    return data;
  }, [theoreticalPeakTheta, theoreticalPeak2Theta]);

  const setCameraView = (view: 'default' | 'top' | 'crystal' | 'detector') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 5.5, 8.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 9.5, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'crystal') {
      controls.object.position.set(0, 1.2, 3.2);
      controls.target.set(0, 0, 0);
    } else if (view === 'detector') {
      const detRad = ((2 * thetaDeg) * Math.PI) / 180;
      const detX = 3.6 * Math.cos(detRad);
      const detZ = 3.6 * Math.sin(detRad);
      controls.object.position.set(detX + 2.2, 2.2, detZ + 3.2);
      controls.target.set(detX, 0, detZ);
    }
    controls.update();
    labSound.playLaserPulse(650);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const headers = 'Crystal,dSpacing(Angstrom),Theta(deg),TwoTheta(deg),RelativeIntensity(%),IsBraggPeak\n';
    const row = `${selectedCrystal.nameEn},${selectedCrystal.dSpacingAngstrom},${thetaDeg.toFixed(1)},${(2 * thetaDeg).toFixed(1)},${relativeIntensity},${isConstructive}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `xrd_diffraction_${selectedCrystal.id}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    labSound.playSuccessChime();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleResetExperiment = () => {
    setSelectedCrystal(CRYSTALS[0]);
    setThetaDeg(10.0);
    setIsPlaying(true);
    setCameraView('default');
    labSound.playLaserPulse(520);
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
      labSound.playGeigerClick();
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
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6">
          <div className="min-w-0 w-full lg:w-auto">
            <Button
              variant="ghost"
              onClick={() => navigate('/experiments')}
              className="text-muted-foreground hover:text-foreground mb-2 px-0 h-9 font-normal flex items-center gap-2 text-xs sm:text-sm"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-2.5 sm:p-3 bg-primary text-primary-foreground rounded-2xl shadow-sm shrink-0">
                <Layers className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-extrabold text-foreground leading-tight">
                  حيود الأشعة السينية وقانون براغ ثلاثي الأبعاد
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  تداخل الأشعة السينية على المستويات الذرية وقياس أبعاد الشبكة البلورية بدقة الأنغستروم
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleSound}
              aria-label={isMuted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
              title={isMuted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
              className="h-10 w-10 rounded-xl border-border bg-card text-foreground hover:bg-muted shrink-0"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-destructive" /> : <Volume2 className="w-4 h-4 text-primary" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDataCSV}
              className="h-10 px-3 rounded-xl border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-primary shrink-0" />
              تصدير البيانات
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="h-10 px-3 rounded-xl border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="w-4 h-4 text-primary shrink-0" /> : <Play className="w-4 h-4 text-primary shrink-0" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetExperiment}
              className="h-10 px-3 rounded-xl border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4 text-primary shrink-0" />
              إعادة ضبط التجربة
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCameraView('default')}
              className="h-10 px-3 rounded-xl border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-primary shrink-0" />
              إعادة الكاميرا
            </Button>
          </div>
        </div>

        {/* Live Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-0.5">
              <span className="text-xs text-muted-foreground block">زاوية السقوط (θ)</span>
              <p className="text-lg font-bold text-primary font-mono">{thetaDeg.toFixed(1)}°</p>
              <span className="text-xs text-muted-foreground block">زاوية البلورة</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-0.5">
              <span className="text-xs text-muted-foreground block">زاوية الكاشف (2θ)</span>
              <p className="text-lg font-bold text-foreground font-mono">{(2 * thetaDeg).toFixed(1)}°</p>
              <span className="text-xs text-muted-foreground block">ذراع مقياس الزوايا</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-0.5">
              <span className="text-xs text-muted-foreground block">المسافة البينية (d)</span>
              <p className="text-lg font-bold text-foreground font-mono">{selectedCrystal.dSpacingAngstrom} Å</p>
              <span className="text-xs text-muted-foreground block">{selectedCrystal.nameAr.split(' ')[0]}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-0.5">
              <span className="text-xs text-muted-foreground block">شدة إشارة الحيود</span>
              <p className={`text-lg font-bold font-mono ${isConstructive ? 'text-primary' : 'text-muted-foreground'}`}>
                {relativeIntensity}%
              </p>
              <span className="text-xs text-muted-foreground block">
                {isConstructive ? `تداخل بنّاء (n=${activeBraggOrder})` : 'تداخل هدّام'}
              </span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-0.5">
              <span className="text-xs text-muted-foreground block">القمة النظرية (n=1)</span>
              <p className="text-lg font-bold text-foreground font-mono">{theoreticalPeakTheta}°</p>
              <span className="text-xs text-muted-foreground block">2θ = {(2 * theoreticalPeakTheta).toFixed(1)}°</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-0.5">
              <span className="text-xs text-muted-foreground block">الطول الموجي (λ)</span>
              <p className="text-lg font-bold text-foreground font-mono">1.5406 Å</p>
              <span className="text-xs text-muted-foreground block">نحاس Cu Kα</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full flex flex-wrap sm:inline-flex h-auto bg-muted/60 border border-border p-1.5 mb-6 rounded-xl gap-1.5">
            <TabsTrigger
              value="simulation"
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>مقياس الزوايا</span>
            </TabsTrigger>
            <TabsTrigger
              value="missions"
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Target className="w-4 h-4 shrink-0" />
              <span>المهام ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)</span>
            </TabsTrigger>
            <TabsTrigger
              value="diffractogram"
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>مخطط الحيود</span>
            </TabsTrigger>
            <TabsTrigger
              value="theory"
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>قانون براغ</span>
            </TabsTrigger>
            <TabsTrigger
              value="quiz"
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>اختبار الفهم</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas + HUD + Challenge Engine */}
              <div className="lg:col-span-2 space-y-4" ref={containerRef}>
                <Card className="bg-card border-border overflow-hidden shadow-sm">
                  <CardHeader className="py-3 px-4 bg-muted/40 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-foreground">
                      <Layers className="w-4 h-4 text-primary shrink-0" />
                      جهاز حيود الأشعة السينية ثلاثي الأبعاد
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={
                          isConstructive
                            ? 'border-primary/50 text-primary bg-primary/10 text-xs'
                            : 'border-border text-muted-foreground bg-muted/40 text-xs'
                        }
                      >
                        {isConstructive ? `✓ تداخل بنّاء (n=${activeBraggOrder})` : 'تداخل هدّام'}
                      </Badge>
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="h-9 w-9 rounded-lg border border-border bg-background hover:bg-muted text-foreground flex items-center justify-center transition-colors"
                        title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                        aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 h-[360px] sm:h-[460px] bg-slate-950 relative" data-preserve-dark>
                    <SimQualityGate
                      fallback={
                        <Goniometer2DFallback
                          thetaDeg={thetaDeg}
                          selectedCrystal={selectedCrystal}
                          isConstructive={isConstructive}
                        />
                      }
                    >
                      <Canvas camera={{ position: [0, 5.5, 8.5], fov: 45 }} dpr={[1, 1.5]}>
                        <ambientLight intensity={0.6} />
                        <directionalLight position={[10, 10, 10]} intensity={1.2} />
                        <directionalLight position={[-10, -5, -10]} intensity={0.4} color="#38bdf8" />
                        <Goniometer3DScene
                          thetaDeg={thetaDeg}
                          selectedCrystal={selectedCrystal}
                          isConstructive={isConstructive}
                          isPlaying={isPlaying}
                        />
                        <OrbitControls
                          ref={controlsRef}
                          enablePan={true}
                          enableZoom={true}
                          minDistance={2.5}
                          maxDistance={16}
                        />
                      </Canvas>
                    </SimQualityGate>

                    {/* Camera Angle Presets */}
                    <div className="absolute top-3 right-3 flex flex-wrap items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700 text-xs z-20">
                      <button
                        type="button"
                        onClick={() => setCameraView('default')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                      >
                        عام
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('crystal')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                      >
                        البلورة
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('detector')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                      >
                        الكاشف
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('top')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                      >
                        علوي
                      </button>
                    </div>

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700 text-xs text-slate-100 flex items-center gap-2 z-20">
                      <Lightbulb className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="leading-relaxed">
                        {isConstructive
                          ? `تحقق شرط براغ (nλ = 2d sinθ، الرتبة n = ${activeBraggOrder}): عند الزاوية θ = ${thetaDeg.toFixed(1)}° تتطابق قمم الموجات المنعكسة فيحدث تداخل بنّاء وشدة عظمى.`
                          : `الزاوية الحالية (${thetaDeg.toFixed(1)}°) لا تحقق شرط التداخل البنّاء. حرّك المنزلق أو اضغط على زر «الانتقال التلقائي لقمة الحيود».`}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* CyberLabHUD placed cleanly outside the fixed-height canvas so it is never clipped */}
                <CyberLabHUD
                  title="مقياس الزوايا ومطياف براغ"
                  statusBadge={isConstructive ? `قمة تداخل بنّاء (n=${activeBraggOrder})` : 'رصد مباشر'}
                  metrics={hudMetrics}
                  waveformColor={isConstructive ? '#22c55e' : '#06b6d4'}
                  waveformSpeed={isPlaying ? 1 : 0}
                />

                {/* Cyber Challenge Engine */}
                <LabChallengeEngine challenges={challenges} />
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="py-3 px-4 border-b border-border bg-muted/40">
                    <CardTitle className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary shrink-0" />
                      التحكم بزاوية السقوط والبلورة
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Crystal Selector */}
                    <div>
                      <label className="text-xs sm:text-sm font-semibold text-foreground block mb-2">
                        اختر العينة البلورية
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {CRYSTALS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedCrystal(c);
                              labSound.playLaserPulse(500);
                            }}
                            className={`min-h-[56px] p-2.5 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedCrystal.id === c.id
                                ? 'bg-primary/15 border-primary text-foreground'
                                : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <div className="font-bold text-foreground">{c.nameAr}</div>
                            <div className="text-xs text-muted-foreground font-mono mt-0.5">
                              d = {c.dSpacingAngstrom} Å
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Theta Slider */}
                    <div>
                      <div className="flex justify-between items-center gap-2 mb-2 flex-wrap">
                        <label className="text-xs sm:text-sm font-semibold text-foreground">زاوية السقوط (θ)</label>
                        <span className="text-xs font-mono text-primary font-bold">
                          {thetaDeg.toFixed(1)}° (2θ = {(2 * thetaDeg).toFixed(1)}°)
                        </span>
                      </div>
                      <Slider
                        value={[thetaDeg]}
                        min={5}
                        max={55}
                        step={0.1}
                        onValueChange={(val) => {
                          setThetaDeg(val[0]);
                          if (
                            Math.abs(val[0] - theoreticalPeakTheta) < 0.6 ||
                            (theoreticalPeak2Theta !== null && Math.abs(val[0] - theoreticalPeak2Theta) < 0.6)
                          ) {
                            labSound.playGeigerClick();
                          }
                        }}
                        className="py-1"
                      />
                    </div>

                    {/* Snap to Peaks */}
                    <div className="space-y-2 pt-1">
                      <Button
                        type="button"
                        onClick={() => {
                          setThetaDeg(theoreticalPeakTheta);
                          labSound.playSuccessChime();
                        }}
                        className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm rounded-xl"
                      >
                        الانتقال التلقائي لقمة الحيود الأولى ({theoreticalPeakTheta}°)
                      </Button>
                      {theoreticalPeak2Theta !== null && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setThetaDeg(theoreticalPeak2Theta);
                            labSound.playSuccessChime();
                          }}
                          className="w-full h-10 border-border bg-background hover:bg-muted text-foreground font-semibold text-xs sm:text-sm rounded-xl"
                        >
                          الانتقال لقمة الرتبة الثانية ({theoreticalPeak2Theta}°)
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Live AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentName="حيود الأشعة السينية وقانون براغ"
                  currentMetrics={{
                    crystal: selectedCrystal.nameAr,
                    dSpacing: selectedCrystal.dSpacingAngstrom,
                    theta: Number(thetaDeg.toFixed(1)),
                    twoTheta: Number((2 * thetaDeg).toFixed(1)),
                    relativeIntensity,
                    isConstructive,
                  }}
                  hint="اضبط زاوية السقوط لتتطابق مع قمة براغ النظرية لتحقيق تداخل بنّاء وانعكاس للأشعة السينية من المستويات الذرية."
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 shadow-sm space-y-5">
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary shrink-0" />
                  مهام وتحديات حيود براغ المعملية
                </CardTitle>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  أكمل هذه المهام لتحديد أبعاد الشبكات البلورية المختلفة باستخدام الأشعة السينية.
                </p>
              </div>

              <div className="space-y-3">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-primary/10 border-primary/40' : 'bg-muted/40 border-border'}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission1Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 1: رصد قمة حيود ملح الطعام NaCl (200) عند زاوية 15.9°
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        حرّك ذراع مقياس الزوايا حتى تصل زاوية السقوط إلى 15.9° (2θ = 31.8°) لملاحظة حدوث التداخل البنّاء وإضاءة الكاشف بالأخضر.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission1Completed ? 'border-primary text-primary bg-primary/10' : 'border-border text-muted-foreground'}>
                      {mission1Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 2 */}
                <div className={`p-4 rounded-xl border transition-all ${mission2Completed ? 'bg-primary/10 border-primary/40' : 'bg-muted/40 border-border'}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission2Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 2: قياس أبعاد بلورة السيليكون Si (111)
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        اختر عينة السيليكون (d = 3.13 Å) واضبط الزاوية عند 14.2° (2θ = 28.4°) لرصد قمة الحيود الرئيسية.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission2Completed ? 'border-primary text-primary bg-primary/10' : 'border-border text-muted-foreground'}>
                      {mission2Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 3 */}
                <div className={`p-4 rounded-xl border transition-all ${mission3Completed ? 'bg-primary/10 border-primary/40' : 'bg-muted/40 border-border'}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission3Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 3: فحص عينة معدنية (الألمنيوم أو الذهب)
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        اختر عينة الألمنيوم (d = 2.02 Å) أو الذهب (d = 2.35 Å) وحقق شرط براغ لرصد انعكاس المستويات الذرية المعدنية.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission3Completed ? 'border-primary text-primary bg-primary/10' : 'border-border text-muted-foreground'}>
                      {mission3Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 3: Diffractogram */}
          <TabsContent value="diffractogram" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm sm:text-base font-bold text-foreground">
                  مخطط شدة الحيود بدلالة زاوية الكاشف (2θ) — {selectedCrystal.nameAr}
                </CardTitle>
                <span className="text-xs text-muted-foreground font-mono">
                  قمة n=1: 2θ = {(2 * theoreticalPeakTheta).toFixed(1)}°
                  {theoreticalPeak2Theta !== null ? ` • قمة n=2: 2θ = ${(2 * theoreticalPeak2Theta).toFixed(1)}°` : ''}
                </span>
              </div>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={xrdData} margin={{ top: 16, right: 16, left: 8, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="twoTheta"
                      type="number"
                      domain={[10, 110]}
                      tickCount={11}
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fontSize: 12 }}
                      label={{
                        value: 'زاوية الكاشف 2θ (درجة)',
                        position: 'insideBottom',
                        offset: -14,
                        fill: 'hsl(var(--muted-foreground))',
                        fontSize: 12,
                      }}
                    />
                    <YAxis
                      domain={[0, 105]}
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fontSize: 12 }}
                      label={{
                        value: 'الشدة النسبية (%)',
                        angle: -90,
                        position: 'insideLeft',
                        fill: 'hsl(var(--muted-foreground))',
                        fontSize: 12,
                      }}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value}%`, 'الشدة النسبية']}
                      labelFormatter={(label) => `زاوية الكاشف 2θ = ${label}°`}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        color: 'hsl(var(--foreground))',
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                    />
                    <ReferenceLine
                      x={+(2 * theoreticalPeakTheta).toFixed(1)}
                      stroke="#16a34a"
                      strokeDasharray="4 4"
                      label={{ value: 'قمة n=1', fill: '#16a34a', fontSize: 12, position: 'top' }}
                    />
                    {theoreticalPeak2Theta !== null && (
                      <ReferenceLine
                        x={+(2 * theoreticalPeak2Theta).toFixed(1)}
                        stroke="#d97706"
                        strokeDasharray="4 4"
                        label={{ value: 'قمة n=2', fill: '#d97706', fontSize: 12, position: 'top' }}
                      />
                    )}
                    <ReferenceLine
                      x={+(2 * thetaDeg).toFixed(1)}
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      label={{ value: 'الحالي', fill: 'hsl(var(--primary))', fontSize: 12, position: 'insideTopRight' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="intensity"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2.5}
                      dot={false}
                      name="الشدة النسبية"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 space-y-4 text-foreground leading-relaxed shadow-sm">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">
                قانون براغ وحيود الأشعة السينية (جائزة نوبل 1915)
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                استنتج ويليام هنري براغ وابنه ويليام لورنس براغ القانون الأساسي لحيود الأشعة السينية على البلورات، والذي مكّن العلماء من معرفة التركيب الذري ثلاثي الأبعاد للمواد والمركبات الحيوية بما فيها الحمض النووي (DNA).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h3 className="font-bold text-sm text-foreground">1. معادلة براغ للحيود</h3>
                  <p className="text-base font-mono font-bold text-primary" dir="ltr">
                    n · λ = 2 · d · sin(θ)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    حيث n رتبة الحيود (1، 2، ...)، وλ الطول الموجي (Å)، وd المسافة البينية بين المستويات الذرية (Å)، وθ زاوية السقوط (درجة).
                  </p>
                </div>
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h3 className="font-bold text-sm text-foreground">2. شرط تطبيق القانون</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    يجب أن يكون الطول الموجي للأشعة السينية مقارباً للمسافة بين الذرات (λ ≈ d ≈ 1 Å = 0.1 nm) وألا يتجاوز ضعف المسافة البينية (λ ≤ 2d).
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 5: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl shrink-0">
                    <HelpCircle className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base sm:text-lg font-bold text-foreground">
                        اختبار الفهم — حيود الأشعة السينية وقانون براغ
                      </h2>
                      <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-xs flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        الجولة {quizRound.roundNumber}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      بنك أسئلة متنوع ({XRD_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="border-border text-foreground bg-muted/50 text-xs">
                    السؤال {Math.min(currentQuestionIndex + 1, quizRound.questions.length)} من {quizRound.questions.length}
                  </Badge>
                  <Badge variant="outline" className="text-primary border-primary/30 bg-primary/10 text-xs">
                    النقاط: {quizScore} / {quizRound.questions.length}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetQuestions}
                    className="h-9 px-3 border-border bg-background hover:bg-muted text-foreground text-xs flex items-center gap-1.5 rounded-lg"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-primary" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground flex-wrap">
                  <span>تقدم الجولة الحالية</span>
                  <span>
                    تم استكشاف {quizRound.seenIds.length} من {XRD_QUIZ_BANK.length} سؤالاً في البنك
                  </span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-primary"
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
                <div className="px-3.5 py-2.5 rounded-xl bg-primary/10 border border-primary/30 text-foreground text-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 text-primary" />
                  <span>تم تحميل مجموعة جديدة ومختلفة من الأسئلة للجولة {quizRound.roundNumber}.</span>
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
                    className="p-4 sm:p-5 bg-muted/40 rounded-xl border border-border space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-xs">
                        {currentQuestion.topic}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-mono">
                        سؤال #{currentQuestion.id}
                      </span>
                    </div>

                    <p className="font-semibold text-foreground text-sm sm:text-base leading-relaxed">
                      {currentQuestion.question}
                    </p>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((option, idx) => {
                        const isSelected = quizAnswer === idx;
                        const isCorrect = idx === currentQuestion.correctAnswer;

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => handleQuizSubmit(idx)}
                            className={`w-full min-h-[48px] text-right p-3.5 rounded-xl border text-xs sm:text-sm transition-all flex items-center justify-between gap-3 ${
                              quizSubmitted
                                ? isCorrect
                                  ? 'bg-primary/15 border-primary text-foreground font-bold'
                                  : isSelected
                                  ? 'bg-destructive/15 border-destructive text-foreground'
                                  : 'bg-card border-border text-muted-foreground opacity-65'
                                : 'bg-card border-border hover:bg-muted text-foreground cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border ${
                                  quizSubmitted
                                    ? isCorrect
                                      ? 'bg-primary text-primary-foreground border-primary'
                                      : isSelected
                                      ? 'bg-destructive text-destructive-foreground border-destructive'
                                      : 'bg-muted border-border text-muted-foreground'
                                    : 'bg-muted border-border text-foreground'
                                }`}
                              >
                                {OPTION_LABELS[idx] ?? idx + 1}
                              </span>
                              <span className="flex-1 leading-relaxed">{option}</span>
                            </div>
                            {quizSubmitted && isCorrect && (
                              <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                            )}
                            {quizSubmitted && isSelected && !isCorrect && (
                              <XCircle className="w-5 h-5 text-destructive shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="space-y-4 pt-2">
                        <div
                          className={`p-4 rounded-xl text-xs sm:text-sm leading-relaxed border ${
                            quizAnswer === currentQuestion.correctAnswer
                              ? 'bg-primary/10 text-foreground border-primary/30'
                              : 'bg-destructive/10 text-foreground border-destructive/30'
                          }`}
                        >
                          <div className="font-bold mb-1.5 flex items-center gap-1.5 text-sm">
                            {quizAnswer === currentQuestion.correctAnswer ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                                <span>إجابة صحيحة ورائعة!</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-destructive shrink-0" />
                                <span>إجابة غير صحيحة. التفسير العلمي:</span>
                              </>
                            )}
                          </div>
                          <p className="text-muted-foreground leading-relaxed">{currentQuestion.explanation}</p>
                        </div>

                        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                          <Button
                            variant="outline"
                            onClick={handleResetQuestions}
                            className="h-10 border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm flex items-center gap-1.5 rounded-xl"
                          >
                            <RotateCcw className="w-4 h-4 text-primary" />
                            إعادة الأسئلة (مجموعة جديدة)
                          </Button>
                          <Button
                            onClick={handleNextQuestion}
                            className="h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-5 rounded-xl flex items-center gap-2 text-xs sm:text-sm"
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
                    className="p-6 bg-muted/40 rounded-xl border border-border text-center space-y-5"
                  >
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                      <Trophy className="w-9 h-9 text-primary" />
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-lg sm:text-xl font-extrabold text-foreground">
                        {quizScore === quizRound.questions.length
                          ? 'إتقان كامل لمفاهيم حيود الأشعة السينية وقانون براغ!'
                          : quizScore >= Math.ceil(quizRound.questions.length * 0.75)
                          ? 'أداء متميز جداً!'
                          : quizScore >= Math.ceil(quizRound.questions.length * 0.5)
                          ? 'أداء جيد، يمكنك تعزيز فهمك بجولة جديدة!'
                          : 'محاولة جيدة، جرّب جولة جديدة لتثبيت المفاهيم!'}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        حصلت على{' '}
                        <span className="font-bold text-primary">
                          {quizScore} من {quizRound.questions.length}
                        </span>{' '}
                        ({Math.round((quizScore / quizRound.questions.length) * 100)}%) في الجولة {quizRound.roundNumber}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {quizRound.seenIds.length < XRD_QUIZ_BANK.length
                          ? `لا يزال أمامك ${XRD_QUIZ_BANK.length - quizRound.seenIds.length} سؤالاً جديداً لم تشاهده بعد في بنك الأسئلة.`
                          : `أحسنت! استكشفت جميع الأسئلة الـ ${XRD_QUIZ_BANK.length} في بنك الأسئلة، ويمكنك بدء دورة جديدة بترتيب وخيارات متجددة.`}
                      </p>
                    </div>

                    <div className="max-w-md mx-auto w-full bg-muted rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${(quizScore / quizRound.questions.length) * 100}%` }}
                      />
                    </div>

                    <div className="pt-2 flex justify-center">
                      <Button
                        onClick={handleResetQuestions}
                        className="h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6 rounded-xl flex items-center gap-2 text-sm"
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
