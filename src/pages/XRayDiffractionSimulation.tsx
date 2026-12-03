import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Layers, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle, 
  Activity, BookOpen, Zap, Maximize2, Minimize2, Sparkles, Trophy, ChevronLeft,
  Volume2, VolumeX, Download, Lightbulb, Target, CheckSquare 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';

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

      {/* ROTATING CRYSTAL SAMPLE */}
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
          <div className="bg-slate-900/90 text-cyan-300 text-[10px] font-bold px-2 py-0.5 rounded border border-cyan-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            أنبوب الأشعة السينية (Cu Kα)
          </div>
        </Html>
      </group>

      {/* INCIDENT BEAM */}
      <mesh position={[-1.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 3.5, 8]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>

      {/* ROTATING DETECTOR ARM */}
      <group rotation={[0, detectorAngleRad, 0]}>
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

        {isConstructive && (
          <pointLight position={[3.6, 0, 0]} color="#22c55e" intensity={4} distance={4} />
        )}

        <Html position={[3.6, 1.0, 0]} center>
          <div className="bg-slate-900/90 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            كاشف الحيود (2θ = {(2 * thetaDeg).toFixed(1)}°)
          </div>
        </Html>
      </group>
    </group>
  );
}

export default function XRayDiffractionSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States
  const [selectedCrystal, setSelectedCrystal] = useState<CrystalSample>(CRYSTALS[0]);
  const [thetaDeg, setThetaDeg] = useState<number>(15.8);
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

  const isConstructive = Math.abs(thetaDeg - theoreticalPeakTheta) < 0.6;

  const relativeIntensity = useMemo(() => {
    const diff = thetaDeg - theoreticalPeakTheta;
    const peak = 100 / (1 + Math.pow(diff / 0.5, 2));
    return +peak.toFixed(1);
  }, [thetaDeg, theoreticalPeakTheta]);

  const hudMetrics = useMemo(() => {
    return [
      {
        id: 'theta',
        label: 'زاوية السقوط (θ)',
        value: Number(thetaDeg.toFixed(1)),
        unit: '°',
        status: isConstructive ? ('nominal' as const) : ('idle' as const),
        min: 5,
        max: 45,
      },
      {
        id: 'twotheta',
        label: 'زاوية الكاشف (2θ)',
        value: Number((2 * thetaDeg).toFixed(1)),
        unit: '°',
        status: isConstructive ? ('nominal' as const) : ('idle' as const),
        min: 10,
        max: 90,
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
        title: 'رصد قمة حيود ملح الطعام NaCl (100)',
        description: 'اختر بلورة NaCl واضبط زاوية مقياس الزوايا θ إلى 15.8° لتحقيق شرط براغ والحصول على شدة حيود عظمى.',
        targetMetric: 'شدة الحيود',
        targetValue: 95,
        unit: '%',
        currentValue: selectedCrystal.id === 'nacl' ? relativeIntensity : 0,
        holdTimeRequired: 3,
        tolerance: 8,
        isCompleted: false,
        hint: 'اختر عينة NaCl وحرك زاوية θ بالقرب من 15.8° أو اضغط الانتقال التلقائي للقمة.',
      },
      {
        id: 'silicon_lattice',
        title: 'حيود مستويات السيليكون Si (111)',
        description: 'اختر بلورة السيليكون واضبط الزاوية عند قمة براغ الأولى θ = 14.2° (2θ = 28.5°) لدراسة الشبيكة الألماسية.',
        targetMetric: 'شدة حيود السيليكون',
        targetValue: 95,
        unit: '%',
        currentValue: selectedCrystal.id === 'silicon' ? relativeIntensity : 0,
        holdTimeRequired: 3,
        tolerance: 8,
        isCompleted: false,
        hint: 'اختر السيليكون واضبط θ على 14.2°.',
      },
      {
        id: 'gold_fcc',
        title: 'تحليل شبكة الذهب النقي Au (111)',
        description: 'اختر الذهب واضبط زاوية الحيود θ على 19.1° لرصد انعكاس المستويات البلورية كثيفة التراص (FCC).',
        targetMetric: 'شدة حيود الذهب',
        targetValue: 95,
        unit: '%',
        currentValue: selectedCrystal.id === 'gold' ? relativeIntensity : 0,
        holdTimeRequired: 3,
        tolerance: 8,
        isCompleted: false,
        hint: 'اختر الذهب واضبط الزاوية على 19.1°.',
      },
    ];
  }, [selectedCrystal, relativeIntensity]);

  // Mission check
  useEffect(() => {
    // Mission 1: Find Bragg peak of NaCl (approx 15.8°)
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
    for (let t = 8; t <= 45; t += 0.5) {
      const diff1 = t - theoreticalPeakTheta;
      const peak1 = 100 / (1 + Math.pow(diff1 / 0.4, 2));
      const sinTheta2 = (2 * XRAY_WAVELENGTH_ANGSTROM) / (2 * selectedCrystal.dSpacingAngstrom);
      let peak2 = 0;
      if (sinTheta2 <= 1) {
        const theta2 = Math.asin(sinTheta2) * (180 / Math.PI);
        const diff2 = t - theta2;
        peak2 = 45 / (1 + Math.pow(diff2 / 0.4, 2));
      }

      data.push({
        twoTheta: +(2 * t).toFixed(1),
        theta: t,
        intensity: +(peak1 + peak2 + (Math.random() * 2)).toFixed(1),
      });
    }
    return data;
  }, [theoreticalPeakTheta, selectedCrystal]);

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
      controls.object.position.set(5.5, 2.0, 3.5);
      controls.target.set(3.6, 0, 0);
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
    labSound.playSuccessChime();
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col" dir="rtl">
      <StarField />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate('/experiments')}
              className="text-slate-400 hover:text-white mb-2 p-0 h-auto font-normal flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 ml-1" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl shadow-lg shadow-cyan-500/20">
                <Layers className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-cyan-300 via-sky-200 to-blue-400 bg-clip-text text-transparent">
                  حيود الأشعة السينية وقانون براغ ثلاثية الأبعاد (3D Pro)
                </h1>
                <p className="text-sm text-slate-400">
                  تداخل الأشعة السينية على المستويات الذرية وقياس أبعاد الشبكة البلورية بدقة الأنغستروم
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
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDataCSV}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              تصدير البيانات (CSV)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              {isPlaying ? <Pause className="w-4 h-4 ml-1 text-amber-400" /> : <Play className="w-4 h-4 ml-1 text-emerald-400" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCameraView('default')}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              <RotateCcw className="w-4 h-4 ml-1 text-sky-400" />
              إعادة الكاميرا
            </Button>
          </div>
        </div>

        {/* Live Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">زاوية الحيود (θ)</span>
              <p className="text-lg font-bold text-cyan-400 font-mono">{thetaDeg.toFixed(1)}°</p>
              <span className="text-[10px] text-slate-500">زاوية السقوط</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">زاوية الكاشف (2θ)</span>
              <p className="text-lg font-bold text-sky-400 font-mono">{(2 * thetaDeg).toFixed(1)}°</p>
              <span className="text-[10px] text-slate-500">ذراع مقياس الزوايا</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">المسافة البينية (d)</span>
              <p className="text-lg font-bold text-amber-400 font-mono">{selectedCrystal.dSpacingAngstrom} Å</p>
              <span className="text-[10px] text-slate-500">{selectedCrystal.nameAr.split(' ')[0]}</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">شدة إشارة الحيود</span>
              <p className={`text-lg font-bold font-mono ${isConstructive ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`}>
                {relativeIntensity}%
              </p>
              <span className="text-[10px] text-slate-500">{isConstructive ? 'قمة تداخل بناء' : 'تداخل هدام'}</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">زاوية القمة النظرية</span>
              <p className="text-lg font-bold text-purple-400 font-mono">{theoreticalPeakTheta}°</p>
              <span className="text-[10px] text-slate-500">2θ = {(2 * theoreticalPeakTheta).toFixed(1)}°</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">الطول الموجي للأشعة</span>
              <p className="text-lg font-bold text-slate-200 font-mono">1.5406 Å</p>
              <span className="text-[10px] text-slate-500">نحاس Cu Kα</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-slate-900/90 border border-slate-800 p-1 mb-6 rounded-xl">
            <TabsTrigger value="simulation" className="flex items-center gap-2 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300">
              <Activity className="w-4 h-4" />
              مقياس الزوايا البلوري ثلاثي الأبعاد (3D Goniometer)
            </TabsTrigger>
            <TabsTrigger value="missions" className="flex items-center gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Target className="w-4 h-4" />
              مهام وتحديات براغ ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)
            </TabsTrigger>
            <TabsTrigger value="diffractogram" className="flex items-center gap-2 data-[state=active]:bg-sky-500/20 data-[state=active]:text-sky-300">
              <Layers className="w-4 h-4" />
              مخطط الحيود (XRD Diffractogram)
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center gap-2 data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-300">
              <BookOpen className="w-4 h-4" />
              قانون براغ والشبكات البلورية
            </TabsTrigger>
            <TabsTrigger value="quiz" className="flex items-center gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Award className="w-4 h-4" />
              اختبار الفهم
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas */}
              <div className="lg:col-span-2 space-y-3" ref={containerRef}>
                <Card className="bg-slate-900/90 border-slate-800 overflow-hidden shadow-2xl relative">
                  <CardHeader className="py-3 px-4 bg-slate-900/60 border-b border-slate-800/80 flex flex-row items-center justify-between">
                    <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-200">
                      <Layers className="w-4 h-4 text-cyan-400" />
                      جهاز حيود الأشعة السينية ثلاثي الأبعاد (3D XRD)
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`${isConstructive ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10' : 'border-slate-700 text-slate-400'}`}>
                        {isConstructive ? '✓ تداخل بناء (nλ = 2d sinθ)' : 'تداخل هدام'}
                      </Badge>
                      <button
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
                        title="ملء الشاشة"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 h-[460px] bg-slate-950 relative">
                    <Canvas camera={{ position: [0, 5.5, 8.5], fov: 45 }}>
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
                        minDistance={4}
                        maxDistance={16}
                      />
                    </Canvas>

                    {/* CyberLabHUD */}
                    <CyberLabHUD
                      title="مقياس الزوايا ومطياف براغ"
                      metrics={hudMetrics}
                      waveformMode="pulse"
                      status={isConstructive ? 'nominal' : 'idle'}
                    />

                    {/* Camera Angle Presets */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-800 text-[11px] z-20">
                      <button
                        onClick={() => setCameraView('default')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        المنظور العام
                      </button>
                      <button
                        onClick={() => setCameraView('crystal')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        البلورة
                      </button>
                      <button
                        onClick={() => setCameraView('detector')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        الكاشف
                      </button>
                      <button
                        onClick={() => setCameraView('top')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        علوي
                      </button>
                    </div>

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center gap-2 z-20">
                      <Lightbulb className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>
                        {isConstructive
                          ? `💡 تحقق شرط براغ (2d sinθ = λ): عند الزاوية θ = ${thetaDeg.toFixed(1)}° تتطابق قمم الموجات المنعكسة فيحدث تداخل بناء وشدة عظمى.`
                          : `💡 الزاوية الحالية (${thetaDeg.toFixed(1)}°) لا تحقق شرط التداخل البناء. حرك المنزلق أو اضغط على زر "الانتقال لقمة الحيود".`}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Cyber Challenge Engine */}
                <LabChallengeEngine challenges={challenges} />
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                  <CardHeader className="py-3 px-4 border-b border-slate-800">
                    <CardTitle className="text-base font-bold text-slate-200 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-cyan-400" />
                      التحكم بزاوية السقوط والبلورة
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Crystal Selector */}
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-2">اختر العينة البلورية</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {CRYSTALS.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              setSelectedCrystal(c);
                              labSound.playLaserPulse(500);
                            }}
                            className={`p-2 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedCrystal.id === c.id
                                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400'
                            }`}
                          >
                            <div className="font-bold text-slate-200">{c.nameAr}</div>
                            <div className="text-[10px] opacity-75 font-mono">d = {c.dSpacingAngstrom} Å</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Theta Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-300">زاوية السقوط (θ)</label>
                        <span className="text-xs font-mono text-cyan-400 font-bold">{thetaDeg.toFixed(1)}° (2θ = {(2 * thetaDeg).toFixed(1)}°)</span>
                      </div>
                      <Slider
                        value={[thetaDeg]}
                        min={5}
                        max={45}
                        step={0.1}
                        onValueChange={(val) => {
                          setThetaDeg(val[0]);
                          if (Math.abs(val[0] - theoreticalPeakTheta) < 0.6) {
                            labSound.playGeigerClick();
                          }
                        }}
                        className="py-1"
                      />
                    </div>

                    {/* Snap to Peak */}
                    <div className="pt-2">
                      <Button
                        onClick={() => {
                          setThetaDeg(theoreticalPeakTheta);
                          labSound.playSuccessChime();
                        }}
                        className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs"
                      >
                        الانتقال التلقائي لقمة الحيود ({theoreticalPeakTheta}°)
                      </Button>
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
                  hint="اضبط زاوية السقوط لتتطابق مع قمة براغ النظرية لتحقيق تداخل بناء وانعكاس للأشعة السينية من المستويات الذرية."
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 shadow-xl space-y-6">
              <div>
                <CardTitle className="text-lg font-bold text-emerald-300 flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  مهام وتحديات حيود براغ المعملية (Bragg XRD Missions)
                </CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  أكمل هذه المهام لتحديد أبعاد الشبكات البلورية المختلفة باستخدام الأشعة السينية.
                </p>
              </div>

              <div className="space-y-4">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission1Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 1: رصد قمة حيود ملح الطعام NaCl عند زاوية 15.8°
                      </div>
                      <p className="text-xs text-slate-400">
                        حرك ذراع مقياس الزوايا حتى تصل زاوية السقوط إلى 15.8° (2θ = 31.6°) لملاحظة حدوث التداخل البناء وإضاءة الكاشف بالأخضر.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission1Completed ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-500'}>
                      {mission1Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 2 */}
                <div className={`p-4 rounded-xl border transition-all ${mission2Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission2Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 2: قياس أبعاد بلورة السيليكون Si (111)
                      </div>
                      <p className="text-xs text-slate-400">
                        اختر عينة السيليكون (d = 3.13 Å) واضبط الزاوية عند 14.2° لرصد قمة الحيود الرئيسية.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission2Completed ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-500'}>
                      {mission2Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 3 */}
                <div className={`p-4 rounded-xl border transition-all ${mission3Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission3Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 3: فحص عينة معدنية (الألمنيوم أو الذهب)
                      </div>
                      <p className="text-xs text-slate-400">
                        اختر عينة الألمنيوم أو الذهب وحقق شرط براغ لرصد انعكاس المستويات الذرية المعدنية.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission3Completed ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-500'}>
                      {mission3Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 3: Diffractogram */}
          <TabsContent value="diffractogram" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 shadow-xl">
              <CardTitle className="text-base font-bold text-sky-300 mb-2">مخطط شدة الحيود مع زاوية الكاشف (XRD Diffractogram)</CardTitle>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={xrdData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="twoTheta" stroke="#94a3b8" label={{ value: '2θ (درجات)', position: 'bottom', fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis stroke="#94a3b8" label={{ value: 'الشدة النسبية (a.u.)', angle: -90, position: 'left', fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8 }} />
                    <ReferenceLine x={+(2 * theoreticalPeakTheta).toFixed(1)} stroke="#22c55e" strokeDasharray="4 4" label={{ value: 'قمة الحيود n=1', fill: '#22c55e', fontSize: 10 }} />
                    <Line type="monotone" dataKey="intensity" stroke="#38bdf8" strokeWidth={2} dot={false} name="الشدة" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-4 text-slate-300 leading-relaxed">
              <h3 className="text-xl font-bold text-cyan-300">قانون براغ وحيود الأشعة السينية (جائزة نوبل 1915)</h3>
              <p>
                استنتج ويليام هنري براغ وابنه ويليام لورنس براغ القانون الأساسي لحيود الأشعة السينية على البلورات، والذي مكّن العلماء من معرفة التركيب الذري ثلاثي الأبعاد للمواد والمركبات الحيوية بما فيها الـ DNA.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">1. معادلة براغ للحيود</h4>
                  <p className="text-sm font-mono text-cyan-300">n · λ = 2 · d · sin(θ)</p>
                </div>
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">2. شرط تطبيق القانون</h4>
                  <p className="text-xs text-slate-400">
                    يجب أن يكون الطول الموجي للأشعة السينية مقارباً للمسافة بين الذرات (λ ≈ d ≈ 1 Å = 0.1 nm).
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 5: Quiz */}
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
                        اختبار الفهم – مفاهيم حيود الأشعة السينية وقانون براغ
                      </h3>
                      <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 bg-cyan-500/10 text-[11px] flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        الجولة {quizRound.roundNumber}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      بنك أسئلة متنوع ({XRD_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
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
                    تم استكشاف {quizRound.seenIds.length} من {XRD_QUIZ_BANK.length} سؤالاً في البنك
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
                          ? 'إتقان كامل لمفاهيم حيود الأشعة السينية وقانون براغ!'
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
                        {quizRound.seenIds.length < XRD_QUIZ_BANK.length
                          ? `لا يزال أمامك ${XRD_QUIZ_BANK.length - quizRound.seenIds.length} سؤالاً جديداً لم تشاهده بعد في بنك الأسئلة.`
                          : `أحسنت! استكشفت جميع الأسئلة الـ ${XRD_QUIZ_BANK.length} في بنك الأسئلة، ويمكنك بدء دورة جديدة بترتيب وخيارات متجددة.`}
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
