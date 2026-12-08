import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Magnet, Play, Pause, RotateCcw, Award, CheckCircle2, HelpCircle, 
  Activity, BookOpen, Thermometer, Maximize2, Minimize2, 
  Volume2, VolumeX, Download, Lightbulb, Target, CheckSquare, Zap 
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
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';

interface SuperconductorMaterial {
  id: string;
  nameAr: string;
  nameEn: string;
  tcKelvin: number;
  typeAr: string;
  description: string;
  color: string;
}

const MATERIALS: SuperconductorMaterial[] = [
  { id: 'ybco', nameAr: 'مركب YBCO (YBa₂Cu₃O₇)', nameEn: 'YBCO', tcKelvin: 93.0, typeAr: 'فائق توصيل عالي الحرارة (HTS)', description: 'يعمل بالنيتروجين السائل (77 K)', color: '#38bdf8' },
  { id: 'bscco', nameAr: 'مركب BSCCO', nameEn: 'BSCCO', tcKelvin: 108.0, typeAr: 'فائق توصيل فائق القدرة', description: 'يستخدم في كابلات نقل الطاقة الخارقة', color: '#a855f7' },
  { id: 'nb3sn', nameAr: 'سبيكة النيوبيوم والقصدير (Nb₃Sn)', nameEn: 'Nb3Sn', tcKelvin: 18.3, typeAr: 'فائق توصيل تقليدي (LTS)', description: 'مغناطيسات مصادم الهادرونات الكبير LHC ومفاعلات ITER', color: '#fbbf24' },
  { id: 'mercury', nameAr: 'الزئبق (Hg) - أونيس 1911', nameEn: 'Mercury', tcKelvin: 4.2, typeAr: 'أول فائق توصيل مكتشف', description: 'اكتشفه كامرلنغ أونس في الهيليوم السائل', color: '#94a3b8' },
];

// ===================== Quiz Bank =====================
interface QuizBankItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  correct: number; // index of the correct option in `options`
  explanation: string;
}

interface QuizRoundQuestion {
  id: string;
  question: string;
  options: { text: string; isCorrect: boolean }[];
  explanation: string;
}

const QUIZ_BANK: QuizBankItem[] = [
  {
    id: 'meissner_vs_perfect_conductor',
    question: 'ما الذي يميز فائق التوصيل الحقيقي عن موصل مثالي ذي مقاومة صفرية فقط؟',
    options: [
      'أنه يوصل الحرارة بسرعة الضوء.',
      'طرد المجال المغناطيسي من داخله (تأثير مايسنر B = 0) بغض النظر عن ترتيب تطبيق المجال والتبريد.',
      'أنه يفقد كتلته عند التبريد.',
      'أنه يعمل فقط في الفضاء الخارجي.',
    ],
    correct: 1,
    explanation: 'تأثير مايسنر (الطرد التلقائي للمجال المغناطيسي) هو السمة الجوهرية التي تميز فائق التوصيل عن أي موصل مثالي كلاسيكي؛ فالموصل المثالي يحبس المجال الموجود قبل التبريد ولا يطرده.',
  },
  {
    id: 'zero_resistance',
    question: 'ماذا يحدث للمقاومة الكهربائية (للتيار المستمر) لمادة فائقة التوصيل عندما تُبرَّد تحت درجة حرارتها الحرجة Tc؟',
    options: [
      'تتضاعف المقاومة.',
      'تنخفض تدريجيًا وتبقى قيمة صغيرة ثابتة.',
      'تهبط فجأة إلى الصفر.',
      'لا تتغير المقاومة إطلاقًا.',
    ],
    correct: 2,
    explanation: 'عند Tc تهبط المقاومة الكهربائية للتيار المستمر فجأة إلى الصفر، وهذا هو الانتقال إلى الطور فائق التوصيل.',
  },
  {
    id: 'cooper_pairs',
    question: 'ما المقصود بـ «أزواج كوبر» في الموصلات الفائقة التقليدية؟',
    options: [
      'زوج من البروتونات يتحرك داخل النواة.',
      'زوج من الإلكترونات يرتبطان عبر تفاعلهما مع اهتزازات الشبكة البلورية (الفونونات).',
      'زوج من الذرات المغناطيسية المتجاورة.',
      'إلكترون وفجوة يتحدان فيصدران ضوءًا.',
    ],
    correct: 1,
    explanation: 'يتجاذب إلكترونان بشكل غير مباشر عبر تشوه الشبكة البلورية (الفونونات) فيكوّنان زوج كوبر الذي يتحرك عبر البلورة دون تبعثر.',
  },
  {
    id: 'bcs_theory',
    question: 'ما النظرية التي فسّرت الآلية المجهرية للموصلية الفائقة التقليدية عام 1957؟',
    options: [
      'النظرية النسبية الخاصة لأينشتاين.',
      'نظرية الأوتار.',
      'نظرية BCS لباردين وكوبر وشريفر.',
      'نموذج رذرفورد للذرة.',
    ],
    correct: 2,
    explanation: 'نظرية BCS (باردين – كوبر – شريفر) فسّرت تكوّن أزواج كوبر والفجوة الطاقية، ونال أصحابها جائزة نوبل في الفيزياء عام 1972.',
  },
  {
    id: 'ybco_liquid_nitrogen',
    question: 'لماذا يمكن تبريد مركب YBCO بالنيتروجين السائل للوصول إلى حالة الموصلية الفائقة؟',
    options: [
      'لأن درجته الحرجة (≈ 93 K) أعلى من درجة غليان النيتروجين السائل (≈ 77 K).',
      'لأن النيتروجين السائل أبرد من الهيليوم السائل.',
      'لأن YBCO يصبح فائق التوصيل عند درجة حرارة الغرفة.',
      'لأن النيتروجين يتفاعل كيميائيًا مع YBCO.',
    ],
    correct: 0,
    explanation: 'درجة YBCO الحرجة نحو 93 K، وهي أعلى من 77 K (غليان النيتروجين السائل)، لذلك يكفي النيتروجين الرخيص لتبريده بدل الهيليوم السائل.',
  },
  {
    id: 'critical_field',
    question: 'ماذا يحدث إذا زادت شدة المجال المغناطيسي المؤثر على فائق توصيل (من النوع الأول) عن قيمة المجال الحرج Hc؟',
    options: [
      'تزداد قوة الطرد المغناطيسي بلا حدود.',
      'ترتفع درجة الحرارة الحرجة Tc.',
      'تنصهر المادة فورًا.',
      'تنهار الموصلية الفائقة وتعود المادة إلى حالتها العادية ذات المقاومة.',
    ],
    correct: 3,
    explanation: 'لكل فائق توصيل مجال حرج؛ إذا تجاوزه المجال المؤثر يخترق المجال المادة وتفقد خاصية الموصلية الفائقة وتعود إلى الحالة العادية.',
  },
  {
    id: 'type_two',
    question: 'بماذا تتميز الموصلات الفائقة من النوع الثاني عن النوع الأول؟',
    options: [
      'ليس لها درجة حرارة حرجة.',
      'لها مجالان حرجان Hc1 وHc2، وبينهما حالة مختلطة يخترق فيها الفيض المادة على شكل دوّامات مكمّاة.',
      'تطرد المجال المغناطيسي كليًا مهما بلغت شدته.',
      'مقاومتها لا تصل إلى الصفر أبدًا.',
    ],
    correct: 1,
    explanation: 'في النوع الثاني، بين Hc1 وHc2 تدخل خطوط الفيض على شكل دوّامات (فورتكسات) مكمّاة بينما يبقى باقي المادة فائق التوصيل.',
  },
  {
    id: 'flux_pinning',
    question: 'ما الظاهرة التي تجعل قرص YBCO المبرَّد «يُقفل» في موضعه فوق المغناطيس أو حتى معلّقًا أسفله؟',
    options: [
      'تثبيت (تعليق) خطوط الفيض المغناطيسي داخل عيوب المادة (Flux Pinning).',
      'الجاذبية المعكوسة داخل المادة.',
      'التيارات الهوائية الناتجة عن تبخر النيتروجين.',
      'الشحنات الكهروستاتيكية على سطح القرص.',
    ],
    correct: 0,
    explanation: 'في موصلات النوع الثاني تُحبس دوّامات الفيض في عيوب البلورة، فتقاوم أي حركة للقرص وتثبته في موضعه — وهو ما يُسمى «الإقفال الكمي».',
  },
  {
    id: 'perfect_diamagnet',
    question: 'في حالة مايسنر الكاملة، ما قيمة القابلية المغناطيسية χ لفائق التوصيل؟',
    options: [
      'χ = +1 (مادة مغناطيسية حديدية).',
      'χ = 0 (لا تتأثر بالمجال).',
      'χ = −1 (مادة دايامغناطيسية مثالية).',
      'χ = ∞',
    ],
    correct: 2,
    explanation: 'لأن B = μ₀(H + M) = 0 داخل المادة، فإن M = −H أي χ = −1، وهذا يعني دايامغناطيسية مثالية.',
  },
  {
    id: 'penetration_depth',
    question: 'هل يتوقف المجال المغناطيسي فجأة عند سطح فائق التوصيل تمامًا؟',
    options: [
      'نعم، يصبح صفرًا عند السطح بالضبط.',
      'لا، بل يخترق المادة بالكامل بالتساوي.',
      'لا، بل يتضاعف داخل المادة.',
      'لا، بل يتلاشى أسيًّا خلال طبقة رقيقة تُسمى عمق اختراق لندن (عشرات إلى مئات النانومترات).',
    ],
    correct: 3,
    explanation: 'تسري تيارات حجب في طبقة سطحية رقيقة، ويضمحل المجال أسيًّا داخلها خلال عمق اختراق لندن λ_L.',
  },
  {
    id: 'persistent_current',
    question: 'إذا أُطلق تيار كهربائي في حلقة مغلقة فائقة التوصيل ثم فُصل مصدر الجهد، فماذا يحدث للتيار؟',
    options: [
      'يتوقف فورًا.',
      'يستمر في السريان لفترات طويلة جدًا دون تناقص ملحوظ (تيار مستمر دائم).',
      'يتناقص إلى النصف كل ثانية.',
      'ينعكس اتجاهه بشكل دوري.',
    ],
    correct: 1,
    explanation: 'لانعدام المقاومة لا يُفقد أي طاقة على شكل حرارة، لذلك يستمر التيار لسنوات دون تناقص يُقاس — وهذا مبدأ عمل مغناطيسات MRI في «الوضع الدائم».',
  },
  {
    id: 'mri_application',
    question: 'أي من التطبيقات التالية يعتمد بشكل رئيس على المغناطيسات فائقة التوصيل؟',
    options: [
      'المصباح المتوهج المنزلي.',
      'البطارية القلوية.',
      'أجهزة التصوير بالرنين المغناطيسي (MRI) في المستشفيات.',
      'الميزان الزنبركي.',
    ],
    correct: 2,
    explanation: 'تستخدم أجهزة MRI ملفات فائقة التوصيل (غالبًا من NbTi مبرّدة بالهيليوم السائل) لتوليد مجالات مغناطيسية قوية ومستقرة.',
  },
  {
    id: 'discovery_mercury',
    question: 'من اكتشف الموصلية الفائقة لأول مرة، وفي أي مادة؟',
    options: [
      'هايكه كامرلنغ أونس عام 1911 في الزئبق عند نحو 4.2 K.',
      'ألبرت أينشتاين عام 1905 في النحاس.',
      'مايكل فاراداي عام 1831 في الحديد.',
      'ماري كوري عام 1898 في الراديوم.',
    ],
    correct: 0,
    explanation: 'لاحظ كامرلنغ أونس عام 1911 أن مقاومة الزئبق تختفي فجأة عند نحو 4.2 K بعد أن نجح في تسييل الهيليوم.',
  },
];

const QUIZ_ROUND_SIZE = 5;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks a new round of questions, preferring questions that have not been seen yet.
 * When the unseen pool runs out, the pool is reset but questions from the last round are avoided,
 * so two consecutive rounds never repeat the same question.
 */
function buildQuizRound(usedIds: string[], lastRoundIds: string[]) {
  let unseen = QUIZ_BANK.filter((q) => !usedIds.includes(q.id));
  let picked: QuizBankItem[] = shuffleArray(unseen).slice(0, QUIZ_ROUND_SIZE);
  let nextUsed = [...usedIds, ...picked.map((q) => q.id)];

  if (picked.length < QUIZ_ROUND_SIZE) {
    // Pool exhausted: start a new cycle, avoiding the last round and the ones already picked.
    const excluded = new Set([...lastRoundIds, ...picked.map((q) => q.id)]);
    unseen = QUIZ_BANK.filter((q) => !excluded.has(q.id));
    const fill = shuffleArray(unseen).slice(0, QUIZ_ROUND_SIZE - picked.length);
    picked = [...picked, ...fill];
    nextUsed = fill.map((q) => q.id);
  }

  const questions: QuizRoundQuestion[] = picked.map((q) => ({
    id: q.id,
    question: q.question,
    explanation: q.explanation,
    options: shuffleArray(q.options.map((text, idx) => ({ text, isCorrect: idx === q.correct }))),
  }));

  return { questions, usedIds: nextUsed };
}

interface Superconductor3DProps {
  temperatureK: number;
  selectedMaterial: SuperconductorMaterial;
  isSuperconducting: boolean;
  isPlaying: boolean;
}

function Meissner3DScene({
  temperatureK,
  selectedMaterial,
  isSuperconducting,
  isPlaying,
}: Superconductor3DProps) {
  const magnetRef = useRef<THREE.Group>(null);
  const diskRef = useRef<THREE.Group>(null);

  const levitationHeight = isSuperconducting ? 1.4 : 0.25;

  useFrame((state) => {
    if (!isPlaying) return;

    if (magnetRef.current) {
      magnetRef.current.position.y = THREE.MathUtils.lerp(
        magnetRef.current.position.y,
        levitationHeight,
        0.05
      );

      if (isSuperconducting) {
        magnetRef.current.rotation.y += 0.015;
        magnetRef.current.position.y += Math.sin(state.clock.elapsedTime * 4) * 0.003;
      }
    }
  });

  return (
    <group>
      {/* CRYOSTAT CONTAINER / DISH */}
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[3.2, 3.0, 0.8, 32]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* LIQUID NITROGEN / HELIUM POOL */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[2.9, 2.9, 0.15, 32]} />
        <meshPhysicalMaterial
          color="#93c5fd"
          transmission={0.8}
          opacity={0.6}
          transparent
          roughness={0.1}
        />
      </mesh>

      {/* SUPERCONDUCTING CERAMIC PELLET */}
      <group ref={diskRef} position={[0, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[1.8, 1.8, 0.35, 32]} />
          <meshStandardMaterial
            color={selectedMaterial.color}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
        <Html position={[0, -0.4, 1.9]} center>
          <div className="bg-slate-900/90 text-sky-300 text-xs font-bold px-2.5 py-1 rounded border border-sky-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            قرص: {selectedMaterial.nameAr} (Tc = {selectedMaterial.tcKelvin} K)
          </div>
        </Html>
      </group>

      {/* LEVITATING NEODYMIUM MAGNET */}
      <group ref={magnetRef} position={[0, 0.25, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.2, 24]} />
          <meshStandardMaterial color="#ef4444" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.2, 24]} />
          <meshStandardMaterial color="#3b82f6" metalness={0.9} roughness={0.1} />
        </mesh>
        <Html position={[0, 0.55, 0]} center>
          <div className="bg-slate-900/90 text-amber-300 text-xs font-bold px-2 py-0.5 rounded border border-amber-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            مغناطيس نيوديميوم (N/S)
          </div>
        </Html>
      </group>

      {/* MAGNETIC EXPULSION FIELD LINES */}
      {isSuperconducting && (
        <group position={[0, 0.6, 0]}>
          {[-1.5, -0.9, 0.9, 1.5].map((x, idx) => (
            <mesh key={`field-${idx}`} position={[x, 0.2, 0]} rotation={[0, 0, x > 0 ? -Math.PI / 4 : Math.PI / 4]}>
              <cylinderGeometry args={[0.02, 0.02, 1.4, 8]} />
              <meshBasicMaterial color="#38bdf8" opacity={0.6} transparent />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

export default function SuperconductivitySimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States — start at 120.0 K (above YBCO Tc = 93 K) so missions do not auto-complete on load
  const [selectedMaterial, setSelectedMaterial] = useState<SuperconductorMaterial>(MATERIALS[0]);
  const [temperatureK, setTemperatureK] = useState<number>(120.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Missions
  const [mission1Completed, setMission1Completed] = useState<boolean>(false);
  const [mission2Completed, setMission2Completed] = useState<boolean>(false);
  const [mission3Completed, setMission3Completed] = useState<boolean>(false);

  // Quiz States
  const [quizRound, setQuizRound] = useState(() => buildQuizRound([], []));
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizRoundScore, setQuizRoundScore] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [quizRoundNumber, setQuizRoundNumber] = useState<number>(1);
  const currentQuizQuestion = quizRound.questions[quizIndex];

  const isSuperconducting = temperatureK <= selectedMaterial.tcKelvin;

  const electricalResistanceOhms = useMemo(() => {
    if (isSuperconducting) return 0.0;
    const diff = temperatureK - selectedMaterial.tcKelvin;
    return +(0.05 + diff * 0.008).toFixed(4);
  }, [temperatureK, isSuperconducting, selectedMaterial]);

  // CyberLab HUD Metrics
  const hudMetrics = useMemo(() => {
    return [
      {
        id: 'temp',
        label: 'درجة حرارة العينة (T)',
        value: temperatureK,
        unit: 'K',
        status: isSuperconducting ? ('normal' as const) : ('warning' as const),
        min: 0,
        max: 150,
      },
      {
        id: 'tc',
        label: 'الحرارة الحرجة (Tc)',
        value: selectedMaterial.tcKelvin,
        unit: 'K',
        status: 'normal' as const,
        min: 0,
        max: 150,
      },
      {
        id: 'resistance',
        label: 'المقاومة الكهربائية (R)',
        value: electricalResistanceOhms,
        unit: 'Ω',
        status: isSuperconducting ? ('normal' as const) : ('critical' as const),
        min: 0,
        max: 1.0,
      },
      {
        id: 'lev_height',
        label: 'ارتفاع الطفو المغناطيسي (h)',
        value: isSuperconducting ? 14.0 : 0.0,
        unit: 'mm',
        status: isSuperconducting ? ('normal' as const) : ('idle' as const),
        min: 0,
        max: 20,
      },
    ];
  }, [temperatureK, selectedMaterial, electricalResistanceOhms, isSuperconducting]);

  // Gamified Challenges
  const challenges: Challenge[] = useMemo(() => {
    return [
      {
        id: 'meissner_ybco',
        title: 'تحقيق ظاهرة مايسنر',
        description:
          'برّد قرص YBCO بالنيتروجين السائل إلى 93 K أو أقل لمراقبة طرد خطوط الفيض المغناطيسي وطفو مغناطيس النيوديميوم.',
        targetDescription: 'اختيار YBCO وخفض الحرارة إلى 93 K أو أقل مع مقاومة 0.0000 Ω لمدة 3 ثوانٍ.',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 500,
        checkSuccess: () => selectedMaterial.id === 'ybco' && isSuperconducting && electricalResistanceOhms === 0,
      },
      {
        id: 'lts_liquid_helium',
        title: 'الموصلية الفائقة منخفضة الحرارة',
        description:
          'اختر سبيكة النيوبيوم والقصدير (Nb₃Sn) أو الزئبق (Hg) وبرّدها بالهيليوم السائل (4.2 K) لتفعيل التوصيل الفائق.',
        targetDescription: 'اختيار الزئبق أو Nb₃Sn وخفض الحرارة إلى 4.2 K أو أقل لمدة 3 ثوانٍ.',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 600,
        checkSuccess: () =>
          (selectedMaterial.id === 'nb3sn' || selectedMaterial.id === 'mercury') &&
          isSuperconducting &&
          temperatureK <= 4.2,
      },
      {
        id: 'zero_resistance_stability',
        title: 'استقرار المقاومة الصفرية',
        description:
          'حافظ على استقرار حالة التوصيل الفائق وانعدام المقاومة الكهربائية تماماً (R = 0.0000 Ω) لمدة 5 ثوانٍ متواصلة.',
        targetDescription: 'إبقاء المقاومة الكهربائية عند 0.0000 Ω لمدة 5 ثوانٍ متواصلة.',
        durationSeconds: 60,
        requiredHoldSeconds: 5,
        points: 700,
        checkSuccess: () => isSuperconducting && electricalResistanceOhms === 0,
      },
    ];
  }, [selectedMaterial, isSuperconducting, electricalResistanceOhms, temperatureK]);

  // Mission check
  useEffect(() => {
    // Mission 1: Cool YBCO below 93K with liquid nitrogen
    if (selectedMaterial.id === 'ybco' && isSuperconducting && !mission1Completed) {
      setMission1Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 2: Observe resistance drop to exact 0.0000 Ω
    if (electricalResistanceOhms === 0 && !mission2Completed) {
      setMission2Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 3: Test low temperature superconductor (Mercury or Nb3Sn) below 18K
    if ((selectedMaterial.id === 'nb3sn' || selectedMaterial.id === 'mercury') && isSuperconducting && !mission3Completed) {
      setMission3Completed(true);
      labSound.playSuccessChime();
    }
  }, [selectedMaterial, isSuperconducting, electricalResistanceOhms, mission1Completed, mission2Completed, mission3Completed]);

  const resistanceCurveData = useMemo(() => {
    const tc = selectedMaterial.tcKelvin;
    const temps = new Set<number>([0, tc, +(tc + 0.1).toFixed(2)]);
    for (let t = 2; t <= 150; t += 4) {
      temps.add(t);
    }
    return Array.from(temps)
      .sort((a, b) => a - b)
      .map((t) => {
        const isSC = t <= tc;
        const res = isSC ? 0 : 0.05 + (t - tc) * 0.008;
        return {
          temperature: t,
          resistance: +res.toFixed(4),
        };
      });
  }, [selectedMaterial]);

  const handleResetExperiment = () => {
    setSelectedMaterial(MATERIALS[0]);
    setTemperatureK(120.0);
    setIsPlaying(true);
    setMission1Completed(false);
    setMission2Completed(false);
    setMission3Completed(false);
    setCameraView('default');
    labSound.playGeigerClick();
  };

  const setCameraView = (view: 'default' | 'top' | 'levitation' | 'side') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 3.5, 7.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 8.5, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'levitation') {
      controls.object.position.set(0, 0.8, 3.2);
      controls.target.set(0, 0.6, 0);
    } else if (view === 'side') {
      controls.object.position.set(7.5, 0, 0);
      controls.target.set(0, 0, 0);
    }
    controls.update();
    labSound.playLaserPulse(600);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const headers = 'Material,CriticalTemp(K),CurrentTemp(K),Resistance(Ohms),IsSuperconducting,MagneticState\n';
    const row = `${selectedMaterial.nameEn},${selectedMaterial.tcKelvin},${temperatureK},${electricalResistanceOhms},${isSuperconducting},${isSuperconducting ? 'Meissner Levitation' : 'Normal State'}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `superconductivity_${selectedMaterial.id}.csv`;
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

  const handleQuizSubmit = (selected: number) => {
    if (quizSubmitted || !currentQuizQuestion) return;
    setQuizAnswer(selected);
    setQuizSubmitted(true);
    if (currentQuizQuestion.options[selected]?.isCorrect) {
      setQuizRoundScore((prev) => prev + 1);
      labSound.playSuccessChime();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleQuizNext = () => {
    if (quizIndex + 1 < quizRound.questions.length) {
      setQuizIndex((prev) => prev + 1);
      setQuizAnswer(null);
      setQuizSubmitted(false);
    } else {
      setQuizFinished(true);
    }
  };

  const handleQuizRestart = () => {
    const lastRoundIds = quizRound.questions.map((q) => q.id);
    setQuizRound(buildQuizRound(quizRound.usedIds, lastRoundIds));
    setQuizIndex(0);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizRoundScore(0);
    setQuizFinished(false);
    setQuizRoundNumber((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden" dir="rtl">
      <StarField />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div className="min-w-0">
            <Button
              variant="ghost"
              onClick={() => navigate('/experiments')}
              className="text-muted-foreground hover:text-foreground mb-2 p-0 h-auto font-normal flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 ml-1" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-brand-from to-brand-to rounded-2xl shadow-lg shrink-0">
                <Magnet className="w-7 h-7 sm:w-8 sm:h-8 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground leading-tight">
                  الموصلية الفائقة وتأثير مايسنر ثلاثي الأبعاد
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  انعدام المقاومة الكهربائية، طرد خطوط المجال المغناطيسي، وظاهرة الطفو المغناطيسي الكمي
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSound}
              aria-label={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
              title={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-destructive" /> : <Volume2 className="w-4 h-4 text-primary" />}
              <span>{isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDataCSV}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-primary" />
              تصدير البيانات
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="w-4 h-4 text-primary" /> : <Play className="w-4 h-4 text-primary" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCameraView('default')}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-primary" />
              إعادة الكاميرا
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetExperiment}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-primary" />
              إعادة ضبط التجربة
            </Button>
          </div>
        </div>

        {/* Live Cryo Telemetry */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-1">
              <span className="text-xs text-muted-foreground block">درجة الحرارة (T)</span>
              <p className="text-lg font-bold text-primary font-mono" dir="ltr">{temperatureK.toFixed(1)} K</p>
              <span className="text-xs text-muted-foreground font-mono block" dir="ltr">{(temperatureK - 273.15).toFixed(1)} °C</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-1">
              <span className="text-xs text-muted-foreground block">الحرارة الحرجة (Tc)</span>
              <p className="text-lg font-bold text-foreground font-mono" dir="ltr">{selectedMaterial.tcKelvin} K</p>
              <span className="text-xs text-muted-foreground block">عتبة الموصلية الفائقة</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-1">
              <span className="text-xs text-muted-foreground block">المقاومة الكهربائية (R)</span>
              <p className={`text-lg font-bold font-mono ${isSuperconducting ? 'text-primary' : 'text-foreground'}`} dir="ltr">
                {electricalResistanceOhms.toFixed(4)} Ω
              </p>
              <span className="text-xs text-muted-foreground block">{isSuperconducting ? 'مقاومة صفرية (0.0000 Ω)' : 'مقاومة عادية'}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-1">
              <span className="text-xs text-muted-foreground block">تأثير مايسنر</span>
              <p className={`text-xs font-bold mt-1 ${isSuperconducting ? 'text-primary' : 'text-muted-foreground'}`}>
                {isSuperconducting ? '✓ طرد كامل للمجال (B = 0)' : 'نفاذ المجال المغناطيسي'}
              </p>
              <span className="text-xs text-muted-foreground block">{isSuperconducting ? 'طفو مغناطيسي نشط' : 'استقرار على السطح'}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-1">
              <span className="text-xs text-muted-foreground block">الحالة الكمية للمادة</span>
              <p className={`text-xs font-bold mt-1 ${isSuperconducting ? 'text-primary' : 'text-muted-foreground'}`}>
                {isSuperconducting ? 'أزواج كوبر متماسكة' : 'إلكترونات حرة عادية'}
              </p>
              <span className="text-xs text-muted-foreground block">{selectedMaterial.nameAr.split(' ')[0]}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center space-y-1">
              <span className="text-xs text-muted-foreground block">سائل التبريد المناسب</span>
              <p className="text-xs font-bold text-primary mt-1">
                {selectedMaterial.tcKelvin > 77 ? 'نيتروجين سائل (77 K)' : 'هيليوم سائل (4.2 K)'}
              </p>
              <span className="text-xs text-muted-foreground block">حمام التبريد الفائق</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl" className="w-full">
          <TabsList className="w-full h-auto flex flex-wrap justify-start gap-1.5 bg-card border border-border p-1.5 mb-6 rounded-xl">
            <TabsTrigger value="simulation" className="min-h-[40px] flex items-center gap-1.5 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Activity className="w-4 h-4 shrink-0" />
              <span>الطفو المغناطيسي ثلاثي الأبعاد</span>
            </TabsTrigger>
            <TabsTrigger value="missions" className="min-h-[40px] flex items-center gap-1.5 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Target className="w-4 h-4 shrink-0" />
              <span>المهام ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)</span>
            </TabsTrigger>
            <TabsTrigger value="curve" className="min-h-[40px] flex items-center gap-1.5 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Zap className="w-4 h-4 shrink-0" />
              <span>منحنى المقاومة والحرارة</span>
            </TabsTrigger>
            <TabsTrigger value="theory" className="min-h-[40px] flex items-center gap-1.5 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>نظرية BCS وأزواج كوبر</span>
            </TabsTrigger>
            <TabsTrigger value="quiz" className="min-h-[40px] flex items-center gap-1.5 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Award className="w-4 h-4 shrink-0" />
              <span>اختبار الفهم</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas */}
              <div className="lg:col-span-2 space-y-4" ref={containerRef}>
                <Card className="bg-card border-border overflow-hidden shadow-lg relative">
                  <CardHeader className="py-3 px-4 bg-card border-b border-border flex flex-row items-center justify-between gap-2 flex-wrap">
                    <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                      <Magnet className="w-4 h-4 text-primary shrink-0" />
                      وعاء التبريد والطفو المغناطيسي ثلاثي الأبعاد
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`${isSuperconducting ? 'border-primary/50 text-primary bg-primary/10' : 'border-border text-muted-foreground'}`}>
                        {isSuperconducting ? '✓ موصلية فائقة (0 Ω)' : 'حالة توصيل عادية'}
                      </Badge>
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-muted hover:bg-muted/80 text-foreground border border-border transition-all"
                        title="ملء الشاشة"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent data-preserve-dark className="p-0 h-[420px] sm:h-[460px] bg-slate-950 relative">
                    <SimQualityGate
                      fallback={
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-100 gap-4">
                          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900/90 p-5 space-y-3">
                            <p className="text-sm font-bold text-cyan-300">
                              العرض المبسط ثنائي الأبعاد لتأثير مايسنر
                            </p>
                            <div className="flex flex-col items-center justify-center gap-3 py-4 px-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                              <div className={`px-3 py-1.5 rounded border font-bold transition-all ${isSuperconducting ? 'border-amber-400 bg-amber-500/20 text-amber-200 -translate-y-2' : 'border-slate-600 bg-slate-800 text-slate-300'}`}>
                                مغناطيس النيوديميوم ({isSuperconducting ? 'يطفو على ارتفاع 14 mm' : 'مستقر على القرص'})
                              </div>
                              <div className="px-4 py-2 rounded-lg border border-sky-500/50 bg-sky-500/10 text-sky-300 font-bold">
                                قرص {selectedMaterial.nameAr} (Tc = {selectedMaterial.tcKelvin} K)
                              </div>
                            </div>
                            <p className="text-xs text-slate-300">
                              الحرارة: {temperatureK.toFixed(1)} K | المقاومة: {electricalResistanceOhms.toFixed(4)} Ω
                            </p>
                            <p className="text-xs text-slate-400">
                              جهازك أو متصفحك لا يدعم العرض ثلاثي الأبعاد (WebGL)، ويمكنك متابعة جميع القياسات والتحديات بسلاسة من هنا.
                            </p>
                          </div>
                        </div>
                      }
                    >
                      <Canvas camera={{ position: [0, 3.5, 7.5], fov: 45 }}>
                        <ambientLight intensity={0.6} />
                        <directionalLight position={[10, 10, 10]} intensity={1.2} />
                        <directionalLight position={[-10, -5, -10]} intensity={0.4} color="#38bdf8" />
                        <Meissner3DScene
                          temperatureK={temperatureK}
                          selectedMaterial={selectedMaterial}
                          isSuperconducting={isSuperconducting}
                          isPlaying={isPlaying}
                        />
                        <OrbitControls
                          ref={controlsRef}
                          enablePan={true}
                          enableZoom={true}
                          minDistance={3.5}
                          maxDistance={14}
                        />
                      </Canvas>
                    </SimQualityGate>

                    {/* Camera Angle Presets */}
                    <div className="absolute top-3 right-3 left-3 sm:left-auto flex items-center gap-1.5 flex-wrap bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-700 text-xs z-20">
                      <button
                        type="button"
                        onClick={() => setCameraView('default')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
                      >
                        المنظور العام
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('levitation')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
                      >
                        الطفو
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('side')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
                      >
                        جانبي
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('top')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
                      >
                        علوي
                      </button>
                    </div>

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/90 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-100 flex items-center gap-2 z-20">
                      <Lightbulb className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>
                        {isSuperconducting
                          ? `تأثير مايسنر نشط (T = ${temperatureK.toFixed(1)} K ≤ Tc = ${selectedMaterial.tcKelvin} K): طُردت خطوط المجال المغناطيسي بالكامل (B = 0)، ويطفو المغناطيس في الهواء بلا احتكاك.`
                          : `المادة في الحالة العادية (T = ${temperatureK.toFixed(1)} K > Tc = ${selectedMaterial.tcKelvin} K): اخفض درجة الحرارة بواسطة المنزلق أو أزرار التبريد لتفعيل التوصيل الفائق.`}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* CyberLab HUD — placed outside fixed-height Canvas container so it is never clipped */}
                <CyberLabHUD
                  metrics={hudMetrics}
                  title={`الموصلية الفائقة • ${selectedMaterial.nameAr}`}
                  status={isSuperconducting ? 'active' : 'idle'}
                  oscilloscopeWaveform={isSuperconducting ? 'sine' : 'flat'}
                  oscilloscopeFrequency={isSuperconducting ? 4 : 0.5}
                />

                {/* Gamified Laboratory Challenges */}
                <LabChallengeEngine challenges={challenges} />
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                {/* AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentContext={{
                    title: 'الموصلية الفائقة وتأثير مايسنر',
                    currentStep: `مادة العينة: ${selectedMaterial.nameAr}`,
                    userAction: `مراقبة السلوك الكمي عند ${temperatureK.toFixed(1)} K ومقاومة كهربائية ${electricalResistanceOhms.toFixed(4)} Ω`,
                    activeMetrics: {
                      material: selectedMaterial.nameEn,
                      temperature: `${temperatureK.toFixed(1)} K`,
                      criticalTemp: `${selectedMaterial.tcKelvin} K`,
                      resistance: `${electricalResistanceOhms.toFixed(4)} Ω`,
                      meissnerEffect: isSuperconducting ? 'نشط (طرد تام B=0)' : 'غير نشط',
                    }
                  }}
                  suggestions={[
                    'كيف تتشكل أزواج كوبر عبر التفاعل مع اهتزازات الشبكة البلورية (الفونونات)؟',
                    'ما الفرق الجوهري بين فائق التوصيل من النوع الأول والنوع الثاني؟',
                    'كيف يفسر تأثير مايسنر ظاهرة حبس التدفق الكمي؟',
                    'لماذا يُعد اكتشاف موصل فائق في درجة حرارة الغرفة هدفاً رئيسياً للفيزياء التطبيقية؟',
                  ]}
                />

                <Card className="bg-card border-border shadow-md">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                      <Thermometer className="w-4 h-4 text-primary" />
                      التحكم بدرجة الحرارة ومادة الفائق
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Material Selector */}
                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-2">اختر مادة فائق التوصيل</label>
                      <div className="space-y-2">
                        {MATERIALS.map((mat) => (
                          <button
                            type="button"
                            key={mat.id}
                            onClick={() => {
                              setSelectedMaterial(mat);
                              labSound.playLaserPulse(450);
                            }}
                            className={`w-full min-h-[52px] p-2.5 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedMaterial.id === mat.id
                                ? 'bg-primary/15 border-primary text-foreground font-bold'
                                : 'bg-muted/50 border-border text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                          >
                            <div className="font-bold text-foreground">{mat.nameAr}</div>
                            <div className="text-xs text-muted-foreground font-mono" dir="ltr">الحرارة الحرجة Tc = {mat.tcKelvin} K</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Temperature Slider */}
                    <div>
                      <div className="flex justify-between items-center gap-2 mb-1">
                        <label className="text-xs font-semibold text-foreground">درجة حرارة العينة</label>
                        <span className="text-xs font-mono font-bold text-primary" dir="ltr">
                          {temperatureK.toFixed(1)} K ({(temperatureK - 273.15).toFixed(1)} °C)
                        </span>
                      </div>
                      <Slider
                        value={[temperatureK]}
                        min={2}
                        max={150}
                        step={0.2}
                        onValueChange={(val) => setTemperatureK(val[0])}
                        className="py-2"
                      />
                    </div>

                    {/* Quick Cool Buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <Button
                        onClick={() => {
                          setTemperatureK(77);
                          labSound.playSuccessChime();
                        }}
                        className="min-h-[42px] bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs"
                      >
                        نيتروجين سائل (77 K)
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setTemperatureK(4.2);
                          labSound.playSuccessChime();
                        }}
                        className="min-h-[42px] border-primary/50 bg-card hover:bg-muted text-foreground font-bold text-xs"
                      >
                        هيليوم سائل (4.2 K)
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 shadow-md space-y-6">
              <div>
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary shrink-0" />
                  مهام وتحديات الموصلية الفائقة
                </CardTitle>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  أكمل هذه المهام لاكتشاف أسرار الطفو الكمي وانعدام المقاومة الكهربائية.
                </p>
              </div>

              <div className="space-y-4">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission1Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 1: تبريد مركب YBCO بالنيتروجين السائل (77 K) وتفعيل الطفو
                      </div>
                      <p className="text-xs text-muted-foreground">
                        اختر مركب YBCO (حرارته الحرجة 93 K) واضبط الحرارة عند 77 K لمشاهدة طفو المغناطيس الدائم في الهواء.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission1Completed ? 'border-primary text-primary' : 'border-border text-muted-foreground'}>
                      {mission1Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 2 */}
                <div className={`p-4 rounded-xl border transition-all ${mission2Completed ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission2Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 2: رصد هبوط المقاومة الكهربائية إلى الصفر (0.0000 Ω)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        راقب مؤشر المقاومة الكهربائية عند النزول إلى الحرارة الحرجة Tc أو أقل لتأكيد انتقال التيار دون أي فقد طاقي.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission2Completed ? 'border-primary text-primary' : 'border-border text-muted-foreground'}>
                      {mission2Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 3 */}
                <div className={`p-4 rounded-xl border transition-all ${mission3Completed ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission3Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 3: اختبار فائقات التوصيل التقليدية بالهيليوم السائل (4.2 K)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        اختر عينة الزئبق أو النيوبيوم-قصدير وبرّدها بالهيليوم السائل (4.2 K) لدراسة فائقات التوصيل الكلاسيكية.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission3Completed ? 'border-primary text-primary' : 'border-border text-muted-foreground'}>
                      {mission3Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 3: Curve */}
          <TabsContent value="curve" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 shadow-md space-y-4">
              <CardTitle className="text-base font-bold text-foreground">
                منحنى المقاومة الكهربائية (R) مقابل درجة الحرارة (T)
              </CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground">
                يهبط المنحنى فجأة إلى 0.0000 Ω عند درجة الحرارة الحرجة Tc = {selectedMaterial.tcKelvin} K لمادة {selectedMaterial.nameAr}.
              </p>
              <div className="h-[320px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={resistanceCurveData} margin={{ top: 16, right: 20, left: 10, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.15} />
                    <XAxis
                      dataKey="temperature"
                      type="number"
                      domain={[0, 150]}
                      stroke="currentColor"
                      label={{ value: 'درجة الحرارة (K)', position: 'insideBottom', offset: -14, fontSize: 12 }}
                    />
                    <YAxis
                      stroke="currentColor"
                      label={{ value: 'المقاومة (Ω)', angle: -90, position: 'insideLeft', fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value} Ω`, 'المقاومة الكهربائية (R)']}
                      labelFormatter={(label) => `درجة الحرارة: ${label} K`}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        color: 'hsl(var(--foreground))',
                        borderRadius: 8,
                      }}
                    />
                    <ReferenceLine
                      x={selectedMaterial.tcKelvin}
                      stroke="hsl(var(--primary))"
                      strokeDasharray="4 4"
                      label={{ value: `Tc = ${selectedMaterial.tcKelvin} K`, position: 'top', fontSize: 11 }}
                    />
                    <Line
                      type="linear"
                      dataKey="resistance"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2.5}
                      dot={false}
                      name="المقاومة الكهربائية"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 space-y-4 text-foreground leading-relaxed">
              <h3 className="text-xl font-bold text-foreground">الفيزياء الكمية للموصلية الفائقة وتأثير مايسنر</h3>
              <p className="text-sm text-muted-foreground">
                تحدث الموصلية الفائقة عندما تترابط الإلكترونات في أزواج تسمى <strong className="text-foreground">أزواج كوبر</strong> عبر التفاعل مع اهتزازات الشبكة البلورية (الفونونات)، فتسري في المادة كحالة كمية واحدة دون أي تصادم أو مقاومة أومية.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-primary">1. تأثير مايسنر-أوكسنفيلد (1933)</h4>
                  <p className="text-xs text-muted-foreground">
                    طرد فائق التوصيل لجميع خطوط المجال المغناطيسي من داخله (B = 0) عبر توليد تيارات سطحية مستمرة تعاكس المجال الخارجي وتسبب الطفو.
                  </p>
                </div>
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-primary">2. نظرية BCS (جائزة نوبل 1972)</h4>
                  <p className="text-xs text-muted-foreground">
                    فسّر باردين وكوبر وشريفر الآلية المجهرية لتشكل الفجوة الطاقية الكمية التي تحمي أزواج كوبر من التبعثر.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 5: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-primary shrink-0" />
                  اختبار مفاهيم الموصلية الفائقة
                </h3>
                <Badge variant="outline" className="text-primary border-primary/40 text-xs">
                  نتيجة الجولة: {quizRoundScore} / {quizRound.questions.length}
                </Badge>
              </div>

              {quizFinished ? (
                <div className="p-6 bg-muted/30 rounded-xl border border-border space-y-4 text-center">
                  <Award className="w-10 h-10 text-primary mx-auto" />
                  <p className="text-lg font-bold text-foreground">
                    انتهت الجولة {quizRoundNumber}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    نتيجتك: {quizRoundScore} من {quizRound.questions.length}
                  </p>
                  <Button
                    onClick={handleQuizRestart}
                    className="min-h-[42px] bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    إعادة الأسئلة (أسئلة جديدة)
                  </Button>
                </div>
              ) : currentQuizQuestion ? (
                <div key={`${quizRoundNumber}-${currentQuizQuestion.id}`} className="p-4 sm:p-5 bg-muted/30 rounded-xl border border-border space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>الجولة {quizRoundNumber}</span>
                    <span>السؤال {quizIndex + 1} من {quizRound.questions.length}</span>
                  </div>
                  <p className="font-semibold text-foreground text-sm sm:text-base leading-relaxed">
                    سؤال: {currentQuizQuestion.question}
                  </p>
                  <div className="space-y-2">
                    {currentQuizQuestion.options.map((option, idx) => (
                      <button
                        type="button"
                        key={idx}
                        disabled={quizSubmitted}
                        onClick={() => handleQuizSubmit(idx)}
                        className={`w-full min-h-[44px] text-right p-3 rounded-xl border text-sm transition-all ${
                          quizSubmitted
                            ? option.isCorrect
                              ? 'bg-primary/15 border-primary text-foreground font-bold'
                              : quizAnswer === idx
                              ? 'bg-destructive/15 border-destructive text-destructive'
                              : 'bg-card border-border text-muted-foreground'
                            : 'bg-card border-border hover:bg-muted text-foreground'
                        }`}
                      >
                        {option.text}
                      </button>
                    ))}
                  </div>

                  {quizSubmitted && quizAnswer !== null && (
                    <>
                      <div className={`p-3.5 rounded-xl text-xs sm:text-sm border ${currentQuizQuestion.options[quizAnswer]?.isCorrect ? 'bg-primary/10 text-foreground border-primary/40' : 'bg-destructive/10 text-destructive border-destructive/40'}`}>
                        <div className="flex items-start gap-2">
                          {currentQuizQuestion.options[quizAnswer]?.isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          )}
                          <span>
                            {currentQuizQuestion.options[quizAnswer]?.isCorrect ? 'إجابة صحيحة! ' : 'إجابة غير صحيحة. '}
                            {currentQuizQuestion.explanation}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button
                          onClick={handleQuizNext}
                          className="min-h-[40px] bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          {quizIndex + 1 < quizRound.questions.length ? 'السؤال التالي' : 'عرض النتيجة'}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
