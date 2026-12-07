import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Beaker, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle,
  Activity, BookOpen, Layers, Gauge, Thermometer, Plus, Minus, Box, Monitor,
  Volume2, VolumeX, Download, Maximize2, Minimize2, Lightbulb, Target, CheckSquare, RefreshCw, FlaskConical
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import { CyberLabHUD } from '@/components/simulations/CyberLabHUD';
import { LiveAILabCoPilot } from '@/components/simulations/LiveAILabCoPilot';
import { LabChallengeEngine } from '@/components/simulations/LabChallengeEngine';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';
import { ReactorChamber2D } from '@/components/simulations/ReactorChamber2D';
import {
  REACTIONS,
  ReactionSystem,
  MoleState,
  DEFAULT_TEMPERATURE_K,
  DEFAULT_PRESSURE_ATM,
  computeKc,
  computeConcentrations,
  computeReactionQuotient,
  solveEquilibriumExtent,
  stepEquilibriumMoles,
  perturbSpeciesMoles,
  isAtEquilibrium,
  computeProductFraction,
} from '@/utils/chemicalEquilibriumEngine';

interface EquilibriumQuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const EQUILIBRIUM_QUIZ_BANK: EquilibriumQuizQuestion[] = [
  {
    id: 1,
    question: 'في تفاعل تكوين الأمونيا الطارد للحرارة (N₂ + 3H₂ ⇌ 2NH₃ ، ΔH = -92.4 kJ)، ما هي الظروف التي تزيد من إنتاج غاز الأمونيا عند الاتزان؟',
    options: [
      'زيادة الضغط وخفض درجة الحرارة.',
      'خفض الضغط ورفع درجة الحرارة.',
      'سحب غاز النيتروجين من وعاء التفاعل.',
      'زيادة حجم الوعاء مع التسخين المستمر.',
    ],
    correctIndex: 0,
    explanation: 'عدد مولات الغاز الناتج (2 مول) أقل من المتفاعل (4 مول)، لذا زيادة الضغط تزيح الاتزان طردياً، ولأن التفاعل طارد للحرارة فخفض الحرارة يزيحه نحو تكوين الأمونيا.',
  },
  {
    id: 2,
    question: 'ماذا يُقصد بوصول التفاعل الكيميائي المنعكس إلى حالة «الاتزان الكيميائي الديناميكي»؟',
    options: [
      'توقف التفاعلين الطردي والعكسي تماماً عن الحدوث.',
      'تساوي سرعة التفاعل الطردي مع سرعة التفاعل العكسي وثبات التراكيز.',
      'تساوي تركيز المتفاعلات مع تركيز النواتج دائماً.',
      'استهلاك جميع المواد المتفاعلة وتحولها الكامل إلى نواتج.',
    ],
    correctIndex: 1,
    explanation: 'الاتزان الديناميكي يعني استمرار التفاعلين الطردي والعكسي بالسرعة نفسها، ما يحافظ على ثبات تراكيز جميع المواد دون اشتراط تساويها.',
  },
  {
    id: 3,
    question: 'إذا كان حاصل التفاعل اللحظي Q = 0.25 وكانت قيمة ثابت الاتزان Kc = 1.80 عند درجة الحرارة نفسها، فإلى أين ينزاح التفاعل للوصول إلى الاتزان؟',
    options: [
      'ينزاح عكسياً نحو المتفاعلات لتقليل النواتج.',
      'ينزاح طردياً نحو النواتج حتى ترتفع قيمة Q وتساوي Kc.',
      'يبقى النظام ساكناً دون تغيير في التراكيز.',
      'تتناقص قيمة ثابت الاتزان Kc تلقائياً لتصبح 0.25.',
    ],
    correctIndex: 1,
    explanation: 'عندما يكون Q < Kc تكون نسبة النواتج أقل من موضع الاتزان، لذا يتجه التفاعل طردياً نحو النواتج لزيادة البسط حتى يتساوى Q مع Kc.',
  },
  {
    id: 4,
    question: 'في النظام المتزن: 2NO₂(g) [بني محمر] ⇌ N₂O₄(g) [عديم اللون] (ΔH = -57.2 kJ)، ماذا نلاحظ عند تبريد وعاء التفاعل؟',
    options: [
      'يصبح اللون البني أغمق لزيادة تكوّن NO₂.',
      'يبهت اللون البني ويميل الخليط للشفافية لزيادة تكوّن N₂O₄.',
      'لا يتأثر اللون لأن جميع المواد في الحالة الغازية.',
      'يتوقف التفاعل ويتبخر N₂O₄ فقط.',
    ],
    correctIndex: 1,
    explanation: 'لأن التفاعل طارد للحرارة، فإن التبريد يسحب حرارة فيزيح التفاعل طردياً نحو تكوين غاز N₂O₄ عديم اللون فيخف اللون البني المحمر.',
  },
  {
    id: 5,
    question: 'في تفاعل تكوين يوديد الهيدروجين: H₂(g) + I₂(g) ⇌ 2HI(g)، كيف يؤثر زيادة الضغط (تقليل حجم الوعاء) عند ثبوت درجة الحرارة؟',
    options: [
      'يزاح الاتزان طردياً نحو تكوين HI.',
      'يزاح الاتزان عكسياً نحو H₂ و I₂.',
      'لا ينزاح موضع الاتزان لأن عدد مولات الغاز متساوٍ في الطرفين (Δn = 0).',
      'تتضاعف قيمة ثابت الاتزان Kc.',
    ],
    correctIndex: 2,
    explanation: 'يوجد 2 مول غاز في المتفاعلات و2 مول غاز في النواتج (Δn = 0)، لذا فإن تغيير الضغط أو الحجم يؤثر في الطرفين بالتساوي ولا يزيح موضع الاتزان.',
  },
  {
    id: 6,
    question: 'في التفاعل الماص للحرارة: N₂O₄(g) ⇌ 2NO₂(g) (ΔH = +57.2 kJ)، ما أثر رفع درجة الحرارة على قيمة ثابت الاتزان Kc؟',
    options: [
      'تزداد قيمة Kc لأن رفع الحرارة يزيح التفاعل الماص طردياً نحو النواتج.',
      'تقل قيمة Kc لأن التسخين يزيح التفاعل نحو المتفاعلات.',
      'تبقى قيمة Kc ثابتة لا تتغير.',
      'تهبط قيمة Kc إلى الصفر.',
    ],
    correctIndex: 0,
    explanation: 'في التفاعلات الماصة للحرارة (ΔH > 0) تُعامل الحرارة كأنها مع المتفاعلات، فيزيح التسخينُ الاتزانَ نحو النواتج وتزداد القيمة العددية لـ Kc.',
  },
  {
    id: 7,
    question: 'ما التأثير العلمي الصحيح لإضافة عامل حفّاز (مثل الحديد في عملية هابر) إلى نظام كيميائي في حالة اتزان؟',
    options: [
      'يزيح الاتزان نحو النواتج ويزيد من قيمة Kc.',
      'يزيد حصيلة النواتج النهائية فقط.',
      'يسرّع التفاعلين الطردي والعكسي بالتساوي فيقصر زمن الوصول للاتزان دون إزاحته.',
      'يزيد الضغط الجزئي للغازات الناتجة.',
    ],
    correctIndex: 2,
    explanation: 'العامل الحفاز يخفض طاقة التنشيط للتفاعلين الطردي والعكسي بالمقدار نفسه، فلا يغيّر موضع الاتزان ولا Kc بل يسرّع الوصول إليه فقط.',
  },
  {
    id: 8,
    question: 'وفقاً لمبدأ لوشاتلييه، ماذا يحدث عند سحب غاز الأمونيا (NH₃) باستمرار من وعاء التفاعل المتزن؟',
    options: [
      'ينزاح التفاعل عكسياً لتعويض المتفاعلات.',
      'ينزاح التفاعل طردياً نحو النواتج لتعويض النقص في الأمونيا.',
      'تزداد قيمة ثابت الاتزان Kc مباشرة.',
      'يتوقف تفاعل النيتروجين مع الهيدروجين.',
    ],
    correctIndex: 1,
    explanation: 'إزالة أحد النواتج تجعل Q < Kc مؤقتاً، فيستجيب النظام بإزاحة التفاعل طردياً لإنتاج أمونيا جديدة وتعويض النقص مع بقاء Kc ثابتاً.',
  },
  {
    id: 9,
    question: 'أيّ من العوامل التالية هو العامل الوحيد القادر على تغيير القيمة العددية لثابت الاتزان (Kc) لتفاعل كيميائي معين؟',
    options: [
      'إضافة كمية جديدة من إحدى المواد المتفاعلة.',
      'تغيير حجم الوعاء أو الضغط الكلي.',
      'تغيير درجة حرارة النظام.',
      'إضافة عامل حفاز مناسب للتفاعل.',
    ],
    correctIndex: 2,
    explanation: 'تغيّر التراكيز أو الضغط أو الحفاز يعيد التفاعل لنفس نسبة Kc، بينما درجة الحرارة هي العامل الوحيد الذي يغيّر ثابت الاتزان Kc نفسه.',
  },
  {
    id: 10,
    question: 'إذا أُضيفت كمية إضافية من غاز الهيدروجين (H₂) إلى خليط متزن من (N₂ + 3H₂ ⇌ 2NH₃) عند حرارة ثابتة، فما النتيجة عند الاتزان الجديد؟',
    options: [
      'ينخفض تركيز النيتروجين N₂ ويزداد تركيز NH₃ مع ثبات Kc.',
      'يزداد تركيز النيتروجين N₂ وينخفض تركيز NH₃.',
      'تزداد قيمة ثابت الاتزان Kc بزيادة الهيدروجين.',
      'ينزاح التفاعل عكسياً لاستهلاك الأمونيا.',
    ],
    correctIndex: 0,
    explanation: 'زيادة [H₂] تزيح الاتزان طردياً لاستهلاك جزء من الهيدروجين المضاف مع النيتروجين، مما يخفض [N₂] ويرفع [NH₃] وتبقى Kc ثابتة.',
  },
  {
    id: 11,
    question: 'إذا كانت قيمة ثابت الاتزان لتفاعل ما كبيرة جداً (مثل Kc = 50 عند درجة حرارة معينة)، فعلى ماذا يدل ذلك؟',
    options: [
      'أن المواد المتفاعلة هي السائدة في خليط الاتزان والنواتج ضئيلة.',
      'أن التفاعل يميل بقوة نحو تكوين النواتج ويكون تركيزها هو الغالب عند الاتزان.',
      'أن التفاعل لا يصل إلى حالة الاتزان الديناميكي.',
      'أن التفاعل طارد للحرارة بالضرورة.',
    ],
    correctIndex: 1,
    explanation: 'بما أن Kc يساوي تراكيز النواتج مقسومة على تراكيز المتفاعلات، فإن كبر قيمة Kc (أكبر بكثير من 1) يدل على غلبة النواتج عند الاتزان.',
  },
  {
    id: 12,
    question: 'في وعاء مغلق ثابت الحجم يحتوي على غازات في حالة اتزان، ماذا يحدث لموضع الاتزان عند ضخ غاز خامل (مثل الأرجون Ar) لا يشارك في التفاعل؟',
    options: [
      'ينزاح الاتزان نحو الطرف ذي عدد المولات الأقل.',
      'ينزاح الاتزان نحو الطرف ذي عدد المولات الأكبر.',
      'لا يتأثر موضع الاتزان لأن التراكيز والضغوط الجزئية لغازات التفاعل لم تتغير.',
      'ترتفع قيمة ثابت الاتزان Kc فوراً.',
    ],
    correctIndex: 2,
    explanation: 'عند ثبوت الحجم لا يغير الغاز الخامل عدد مولات أو حجوم الغازات المتفاعلة أو الناتجة، فتظل ضغوطها الجزئية وتراكيزها ثابتة ولا ينزاح الاتزان.',
  },
];

const QUIZ_ROUND_SIZE = 4;

function selectNextQuizRound(
  previousRoundIds: number[],
  alreadySeenIds: number[],
  excludedStartId: number | null,
): { nextQuestions: EquilibriumQuizQuestion[]; nextSeenIds: number[] } {
  const unseen = EQUILIBRIUM_QUIZ_BANK.filter((q) => !alreadySeenIds.includes(q.id));
  if (unseen.length >= QUIZ_ROUND_SIZE) {
    const batch = unseen.slice(0, QUIZ_ROUND_SIZE);
    return {
      nextQuestions: batch,
      nextSeenIds: [...alreadySeenIds, ...batch.map((q) => q.id)],
    };
  }

  const pool = [...EQUILIBRIUM_QUIZ_BANK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const notInPrev = pool.filter((q) => !previousRoundIds.includes(q.id) && q.id !== excludedStartId);
  const inPrevOther = pool.filter((q) => previousRoundIds.includes(q.id) && q.id !== excludedStartId);
  const fallbackStart = pool.filter((q) => q.id === excludedStartId);
  const ordered = [...notInPrev, ...inPrevOther, ...fallbackStart];
  const batch = ordered.slice(0, QUIZ_ROUND_SIZE);

  return {
    nextQuestions: batch,
    nextSeenIds: batch.map((q) => q.id),
  };
}

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface MoleculeState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  isProduct: boolean;
}

interface ReactorProps {
  temperatureK: number;
  pressureAtm: number;
  volumeL: number;
  selectedReaction: ReactionSystem;
  ratioProducts: number;
  isPlaying: boolean;
}

function ReactorChamber3D({
  temperatureK,
  pressureAtm,
  volumeL,
  selectedReaction,
  ratioProducts,
  isPlaying,
}: ReactorProps) {
  const moleculesRef = useRef<THREE.Group>(null);
  const cylinderRadius = 2.0;
  const maxMolecules = 50;

  const chamberHeight = Math.max(1.3, 4.2 / (1 + (pressureAtm - 0.5) * 0.35));
  const halfH = chamberHeight / 2;
  const pistonY = halfH;
  const effectiveRadius = cylinderRadius - 0.22;
  const effectiveHalfH = Math.max(0.35, halfH - 0.22);
  const productCount = Math.round(Math.max(0, Math.min(1, ratioProducts)) * maxMolecules);

  const molecules = useRef<MoleculeState[]>([]);
  if (molecules.current.length === 0) {
    molecules.current = Array.from({ length: maxMolecules }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * effectiveRadius * 0.85;
      return {
        x: Math.cos(angle) * r,
        y: (Math.random() - 0.5) * (effectiveHalfH * 1.5),
        z: Math.sin(angle) * r,
        vx: (Math.random() - 0.5) * 0.04,
        vy: (Math.random() - 0.5) * 0.04,
        vz: (Math.random() - 0.5) * 0.04,
        isProduct: i < productCount,
      };
    });
  }

  useFrame(() => {
    const speedScale = Math.sqrt(temperatureK / 300);

    molecules.current.forEach((m, i) => {
      if (isPlaying) {
        m.x += m.vx * speedScale;
        m.y += m.vy * speedScale;
        m.z += m.vz * speedScale;
      }

      const currentR = Math.sqrt(m.x * m.x + m.z * m.z);
      if (currentR > effectiveRadius) {
        const angle = Math.atan2(m.z, m.x);
        m.x = Math.cos(angle) * (effectiveRadius - 0.02);
        m.z = Math.sin(angle) * (effectiveRadius - 0.02);
        m.vx = -m.vx * (0.8 + Math.random() * 0.4);
        m.vz = -m.vz * (0.8 + Math.random() * 0.4);
      }

      if (m.y > effectiveHalfH) {
        m.y = effectiveHalfH - 0.02;
        m.vy = -Math.abs(m.vy);
      } else if (m.y < -effectiveHalfH) {
        m.y = -effectiveHalfH + 0.02;
        m.vy = Math.abs(m.vy);
      }

      const mesh = moleculesRef.current?.children[i] as THREE.Mesh;
      if (mesh) {
        mesh.position.set(m.x, m.y, m.z);
      }
    });
  });

  return (
    <group>
      {/* 3D TRANSPARENT GLASS CYLINDER */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[cylinderRadius, cylinderRadius, chamberHeight, 32, 1, true]} />
        <meshPhysicalMaterial
          color="#94a3b8"
          transmission={0.92}
          opacity={0.3}
          transparent
          roughness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* SOLID BASE */}
      <mesh position={[0, -halfH - 0.15, 0]}>
        <cylinderGeometry args={[cylinderRadius + 0.15, cylinderRadius + 0.15, 0.3, 32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* MOVING PISTON */}
      <group position={[0, pistonY, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[cylinderRadius - 0.02, cylinderRadius - 0.02, 0.22, 32]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 2.2, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.1} />
        </mesh>
        <Html position={[0, 0.45, 0]} center>
          <div className="bg-slate-900/90 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            المكبس ({pressureAtm.toFixed(1)} atm • {volumeL.toFixed(2)} L)
          </div>
        </Html>
      </group>

      {/* INTERNAL GAS MOLECULES */}
      <group ref={moleculesRef}>
        {molecules.current.map((m, idx) => {
          const isProd = idx < productCount;
          return (
            <mesh key={`mol-${idx}`} position={[m.x, m.y, m.z]}>
              <sphereGeometry args={[isProd ? 0.13 : 0.1, 14, 14]} />
              <meshStandardMaterial
                color={isProd ? selectedReaction.productColor : selectedReaction.reactantColor}
                emissive={isProd ? selectedReaction.productColor : selectedReaction.reactantColor}
                emissiveIntensity={0.5}
                metalness={0.2}
                roughness={0.3}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

interface HistoryPoint {
  time: number;
  concA: number;
  concB: number;
  concC: number;
  reactants: number;
  products: number;
  Q: number;
  Kc: number;
}

export default function ChemicalEquilibriumSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<React.ElementRef<typeof OrbitControls>>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Core simulation states
  const [selectedReaction, setSelectedReaction] = useState<ReactionSystem>(REACTIONS[0]);
  const [temperatureK, setTemperatureK] = useState<number>(DEFAULT_TEMPERATURE_K);
  const [pressureAtm, setPressureAtm] = useState<number>(DEFAULT_PRESSURE_ATM);
  const [moles, setMoles] = useState<MoleState>(() => ({ ...REACTIONS[0].initialMoles }));
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [renderMode, setRenderMode] = useState<'3d' | '2d'>('3d');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [lastActionNote, setLastActionNote] = useState<string | null>(null);
  const [didPerturbConcentration, setDidPerturbConcentration] = useState<boolean>(false);

  // Missions
  const [mission1Completed, setMission1Completed] = useState<boolean>(false);
  const [mission2Completed, setMission2Completed] = useState<boolean>(false);
  const [mission3Completed, setMission3Completed] = useState<boolean>(false);

  // History for live curves
  const [historyData, setHistoryData] = useState<HistoryPoint[]>([]);

  // Quiz States (12-question rotating bank, non-repeating rounds on "إعادة الأسئلة")
  const [quizRoundQuestions, setQuizRoundQuestions] = useState<EquilibriumQuizQuestion[]>(() =>
    EQUILIBRIUM_QUIZ_BANK.slice(0, QUIZ_ROUND_SIZE),
  );
  const [seenQuizIds, setSeenQuizIds] = useState<number[]>(() =>
    EQUILIBRIUM_QUIZ_BANK.slice(0, QUIZ_ROUND_SIZE).map((q) => q.id),
  );
  const [quizRoundNumber, setQuizRoundNumber] = useState<number>(1);
  const [quizQuestionIndex, setQuizQuestionIndex] = useState<number>(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);

  // Derived thermodynamic & stoichiometric quantities
  const currentKc = useMemo(
    () => computeKc(selectedReaction, temperatureK),
    [selectedReaction, temperatureK],
  );

  const { concA, concB, concC, volumeL } = useMemo(
    () => computeConcentrations(moles, pressureAtm, selectedReaction),
    [moles, pressureAtm, selectedReaction],
  );

  const Q = useMemo(
    () => computeReactionQuotient(concA, concB, concC, selectedReaction),
    [concA, concB, concC, selectedReaction],
  );

  const xiEq = useMemo(
    () => solveEquilibriumExtent(moles, pressureAtm, currentKc, selectedReaction),
    [moles, pressureAtm, currentKc, selectedReaction],
  );

  const equilibriumReached = useMemo(
    () => isAtEquilibrium(Q, currentKc, xiEq),
    [Q, currentKc, xiEq],
  );

  const ratioProducts = useMemo(
    () => computeProductFraction(moles, selectedReaction),
    [moles, selectedReaction],
  );

  const totalReactantConc = +(concA + (selectedReaction.coeffB > 0 ? concB : 0)).toFixed(2);

  // Keep latest parameters in ref so the simulation loop does not restart every tick
  const simParamsRef = useRef({
    pressureAtm,
    currentKc,
    selectedReaction,
  });
  simParamsRef.current = { pressureAtm, currentKc, selectedReaction };

  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      const { pressureAtm: p, currentKc: kc, selectedReaction: rxn } = simParamsRef.current;

      setMoles((prevMoles) => {
        const { nextMoles } = stepEquilibriumMoles(prevMoles, p, kc, rxn, 0.22);
        const nextConcs = computeConcentrations(nextMoles, p, rxn);
        const nextQ = computeReactionQuotient(nextConcs.concA, nextConcs.concB, nextConcs.concC, rxn);

        setHistoryData((prevHist) => {
          const nextTime = prevHist.length > 0 ? prevHist[prevHist.length - 1].time + 1 : 0;
          const entry: HistoryPoint = {
            time: nextTime,
            concA: +nextConcs.concA.toFixed(2),
            concB: +nextConcs.concB.toFixed(2),
            concC: +nextConcs.concC.toFixed(2),
            reactants: +(nextConcs.concA + (rxn.coeffB > 0 ? nextConcs.concB : 0)).toFixed(2),
            products: +nextConcs.concC.toFixed(2),
            Q: nextQ,
            Kc: kc,
          };
          return [...prevHist.slice(-35), entry];
        });

        return nextMoles;
      });
    }, 280);

    return () => clearInterval(timer);
  }, [isPlaying]);

  // Mission checks
  useEffect(() => {
    // Mission 1: Increase pressure on Haber process (Δn = -2) and observe actual NH3 gain
    if (
      selectedReaction.id === 'haber' &&
      pressureAtm >= 3.5 &&
      moles.c > selectedReaction.initialMoles.c &&
      !mission1Completed
    ) {
      setMission1Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 2: Cool exothermic reaction to increase Kc & products
    if (selectedReaction.deltaH < 0 && temperatureK <= 320 && !mission2Completed) {
      setMission2Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 3: Reach steady dynamic equilibrium state (Q ≈ Kc)
    if (equilibriumReached && historyData.length >= 4 && !mission3Completed) {
      setMission3Completed(true);
      labSound.playSuccessChime();
    }
  }, [
    selectedReaction,
    pressureAtm,
    temperatureK,
    moles.c,
    equilibriumReached,
    historyData.length,
    mission1Completed,
    mission2Completed,
    mission3Completed,
  ]);

  const handleSelectReaction = (rxn: ReactionSystem) => {
    setSelectedReaction(rxn);
    setTemperatureK(DEFAULT_TEMPERATURE_K);
    setPressureAtm(DEFAULT_PRESSURE_ATM);
    setMoles({ ...rxn.initialMoles });
    setHistoryData([]);
    setLastActionNote(`تم تحميل نظام ${rxn.nameAr}`);
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
    labSound.playLaserPulse(450);
  };

  const handleReset = () => {
    setTemperatureK(DEFAULT_TEMPERATURE_K);
    setPressureAtm(DEFAULT_PRESSURE_ATM);
    setMoles({ ...selectedReaction.initialMoles });
    setHistoryData([]);
    setLastActionNote('تمت إعادة ضبط التفاعل إلى الحالة الابتدائية');
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const handlePerturbSpecies = (species: 'a' | 'b' | 'c', deltaMoles: number) => {
    const updated = perturbSpeciesMoles(moles, species, deltaMoles, selectedReaction);
    if (updated[species] === moles[species]) return;

    setMoles(updated);
    setDidPerturbConcentration(true);

    const newConcs = computeConcentrations(updated, pressureAtm, selectedReaction);
    const newQ = computeReactionQuotient(newConcs.concA, newConcs.concB, newConcs.concC, selectedReaction);

    setHistoryData((prev) => {
      const nextTime = prev.length > 0 ? prev[prev.length - 1].time + 1 : 0;
      return [
        ...prev.slice(-35),
        {
          time: nextTime,
          concA: +newConcs.concA.toFixed(2),
          concB: +newConcs.concB.toFixed(2),
          concC: +newConcs.concC.toFixed(2),
          reactants: +(newConcs.concA + (selectedReaction.coeffB > 0 ? newConcs.concB : 0)).toFixed(2),
          products: +newConcs.concC.toFixed(2),
          Q: newQ,
          Kc: currentKc,
        },
      ];
    });

    const speciesInfo =
      species === 'a'
        ? selectedReaction.speciesA
        : species === 'b'
        ? selectedReaction.speciesB
        : selectedReaction.speciesC;
    const actionLabel = deltaMoles > 0 ? `إضافة +${deltaMoles.toFixed(1)} mol` : `سحب ${Math.abs(deltaMoles).toFixed(1)} mol`;
    const shiftText =
      newQ < currentKc
        ? 'ينزاح طردياً نحو النواتج (Q < Kc)'
        : newQ > currentKc
        ? 'ينزاح عكسياً نحو المتفاعلات (Q > Kc)'
        : 'في حالة اتزان';

    setLastActionNote(`تم ${actionLabel} من ${speciesInfo?.symbol ?? ''} ← ${shiftText}`);
    labSound.playLaserPulse(deltaMoles > 0 ? 620 : 380);
  };

  const setCameraView = (view: 'default' | 'top' | 'piston' | 'side') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 2.5, 7.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 8.5, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'piston') {
      controls.object.position.set(0, 3.5, 3.5);
      controls.target.set(0, 1.5, 0);
    } else if (view === 'side') {
      controls.object.position.set(7.5, 0, 0);
      controls.target.set(0, 0, 0);
    }
    controls.update();
    labSound.playLaserPulse(550);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const headers = `Reaction,TimeStep,Temperature(K),Pressure(atm),Volume(L),Kc,Q,[${selectedReaction.speciesA.symbol}](M),${
      selectedReaction.speciesB ? `[${selectedReaction.speciesB.symbol}](M),` : ''
    }[${selectedReaction.speciesC.symbol}](M)\n`;

    const rows =
      historyData.length > 0
        ? historyData
            .map(
              (pt) =>
                `${selectedReaction.id},${pt.time},${temperatureK},${pressureAtm.toFixed(1)},${volumeL.toFixed(2)},${pt.Kc},${pt.Q},${pt.concA},${
                  selectedReaction.speciesB ? `${pt.concB},` : ''
                }${pt.concC}`,
            )
            .join('\n')
        : `${selectedReaction.id},0,${temperatureK},${pressureAtm.toFixed(1)},${volumeL.toFixed(2)},${currentKc},${Q},${concA},${
            selectedReaction.speciesB ? `${concB},` : ''
          }${concC}`;

    const blob = new Blob([headers + rows + '\n'], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chemical_equilibrium_${selectedReaction.id}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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

  const currentQuizQuestion = quizRoundQuestions[quizQuestionIndex] ?? EQUILIBRIUM_QUIZ_BANK[0];

  const handleQuizSubmit = (selected: number) => {
    if (quizSubmitted || quizCompleted) return;
    setQuizAnswer(selected);
    setQuizSubmitted(true);
    if (selected === currentQuizQuestion.correctIndex) {
      setQuizScore((prev) => prev + 1);
      labSound.playSuccessChime();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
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
    const prevRoundIds = quizRoundQuestions.map((q) => q.id);
    const currentStartId = quizRoundQuestions[quizQuestionIndex]?.id ?? quizRoundQuestions[0]?.id ?? null;
    const { nextQuestions, nextSeenIds } = selectNextQuizRound(prevRoundIds, seenQuizIds, currentStartId);

    setQuizRoundQuestions(nextQuestions);
    setSeenQuizIds(nextSeenIds);
    setQuizRoundNumber((prev) => prev + 1);
    setQuizQuestionIndex(0);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizScore(0);
    setQuizCompleted(false);
  };

  const fallback2DView = (
    <ReactorChamber2D
      temperatureK={temperatureK}
      pressureAtm={pressureAtm}
      volumeL={volumeL}
      selectedReaction={selectedReaction}
      ratioProducts={ratioProducts}
      isPlaying={isPlaying}
      isFallback={true}
    />
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-clip" dir="rtl">
      <StarField />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-4 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 sm:mb-8">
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
              <div className="p-2.5 sm:p-3 bg-primary text-primary-foreground rounded-2xl shadow-sm shrink-0">
                <Beaker className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-foreground leading-tight">
                  الاتزان الكيميائي ومبدأ لوشاتيليه ثلاثي الأبعاد
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  محاكاة استجابة التفاعلات الكيميائية المتزنة لتغيرات الحرارة والضغط والتركيز مع حفظ الكتلة والأسس الستوكيومترية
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
              aria-label={isMuted ? 'تفعيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
              title={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
              className="min-h-[40px] min-w-[40px] border-border bg-card hover:bg-muted text-foreground"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-destructive" /> : <Volume2 className="w-4 h-4 text-primary" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDataCSV}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              تصدير البيانات (CSV)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs"
            >
              {isPlaying ? <Pause className="w-4 h-4 ml-1 text-primary" /> : <Play className="w-4 h-4 ml-1 text-primary" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs"
            >
              <RotateCcw className="w-4 h-4 ml-1 text-primary" />
              إعادة الضبط
            </Button>
          </div>
        </div>

        {/* Live Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">ثابت الاتزان (Kc)</span>
              <p className="text-lg font-bold text-primary font-mono">{currentKc}</p>
              <span className="text-[11px] text-muted-foreground">عند {temperatureK} K فقط</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">حاصل التفاعل (Q)</span>
              <p className="text-lg font-bold text-primary font-mono">{Q}</p>
              <span className="text-[11px] text-muted-foreground font-mono block truncate" dir="ltr">
                {selectedReaction.qFormulaText}
              </span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">حرارة التفاعل (ΔH)</span>
              <p className="text-lg font-bold font-mono text-foreground">
                {selectedReaction.deltaH > 0 ? `+${selectedReaction.deltaH}` : selectedReaction.deltaH} kJ
              </p>
              <span className="text-[11px] text-muted-foreground">{selectedReaction.deltaH < 0 ? 'طارد للحرارة' : 'ماص للحرارة'}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">تغير مولات الغاز (Δn)</span>
              <p className="text-lg font-bold text-foreground font-mono">{selectedReaction.deltaMolesGas} mol</p>
              <span className="text-[11px] text-muted-foreground">
                {selectedReaction.deltaMolesGas === 0 ? 'لا يتأثر بالضغط' : 'حساس للضغط'}
              </span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">حالة الاتزان</span>
              <p className="text-xs font-bold text-foreground mt-1">
                {equilibriumReached
                  ? '✓ في حالة اتزان ديناميكي'
                  : Q < currentKc
                  ? '⟶ يزاح نحو النواتج (طردي)'
                  : '⟵ يزاح نحو المتفاعلات (عكسي)'}
              </p>
              <span className="text-[11px] text-muted-foreground">وفق مبدأ لوشاتيليه</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">المتفاعلات / النواتج</span>
              <p className="text-lg font-bold text-foreground font-mono">
                {totalReactantConc.toFixed(2)} / {concC.toFixed(2)}
              </p>
              <span className="text-[11px] text-muted-foreground">mol/L (V = {volumeL.toFixed(2)} L)</span>
            </CardContent>
          </Card>
        </div>

        {/* Cyber-Lab Live Telemetry HUD */}
        <div className="mb-6">
          <CyberLabHUD
            title="محطة الرصد الديناميكي ومخطط انزياح الاتزان"
            statusBadge={equilibriumReached ? 'اتزان ديناميكي مستقر' : Q < currentKc ? 'انزياح طردي ⟶' : 'انزياح عكسي ⟵'}
            showWaveform={true}
            waveformColor={selectedReaction.deltaH < 0 ? '#f59e0b' : '#38bdf8'}
            waveformSpeed={Math.max(0.5, pressureAtm * 0.4)}
            metrics={[
              {
                id: 'kc',
                label: 'ثابت الاتزان (Kc)',
                value: currentKc,
                unit: '',
                color: 'text-primary',
                progressPercent: Math.min(100, (Math.log10(currentKc + 1) / 3) * 100),
                trend: 'stable',
              },
              {
                id: 'q',
                label: 'حاصل التفاعل (Q)',
                value: Q,
                unit: '',
                color: 'text-primary',
                progressPercent: Math.min(100, (Math.log10(Q + 1) / 3) * 100),
                trend: equilibriumReached ? 'stable' : Q < currentKc ? 'up' : 'down',
              },
              {
                id: 'temp',
                label: 'درجة الحرارة (T)',
                value: temperatureK,
                unit: 'K',
                color: 'text-foreground',
                progressPercent: ((temperatureK - 250) / 550) * 100,
                trend: 'stable',
              },
              {
                id: 'press',
                label: 'الضغط (P)',
                value: pressureAtm.toFixed(1),
                unit: 'atm',
                color: 'text-foreground',
                progressPercent: (pressureAtm / 5.0) * 100,
                trend: 'stable',
              },
            ]}
          />
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full bg-card border border-border p-1.5 mb-6 rounded-xl flex flex-wrap gap-1.5 h-auto">
            <TabsTrigger
              value="simulation"
              className="flex-1 min-w-[130px] min-h-[40px] whitespace-normal text-center text-xs sm:text-sm flex items-center justify-center gap-1.5 text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>المفاعل الكيميائي</span>
            </TabsTrigger>
            <TabsTrigger
              value="missions"
              className="flex-1 min-w-[130px] min-h-[40px] whitespace-normal text-center text-xs sm:text-sm flex items-center justify-center gap-1.5 text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
            >
              <Target className="w-4 h-4 shrink-0" />
              <span>مهام لوشاتيليه ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)</span>
            </TabsTrigger>
            <TabsTrigger
              value="curves"
              className="flex-1 min-w-[130px] min-h-[40px] whitespace-normal text-center text-xs sm:text-sm flex items-center justify-center gap-1.5 text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>منحنيات التراكيز</span>
            </TabsTrigger>
            <TabsTrigger
              value="theory"
              className="flex-1 min-w-[130px] min-h-[40px] whitespace-normal text-center text-xs sm:text-sm flex items-center justify-center gap-1.5 text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>الشرح النظري</span>
            </TabsTrigger>
            <TabsTrigger
              value="quiz"
              className="flex-1 min-w-[130px] min-h-[40px] whitespace-normal text-center text-xs sm:text-sm flex items-center justify-center gap-1.5 text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>اختبار الفهم</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D / 2D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas (Protected by SimQualityGate + ErrorBoundary + 2D Toggle) */}
              <div className="lg:col-span-2 space-y-3 min-w-0" ref={containerRef}>
                <Card className="bg-card border-border overflow-hidden shadow-sm relative">
                  <CardHeader className="py-3 px-4 bg-card border-b border-border flex flex-row items-center justify-between flex-wrap gap-2">
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-foreground">
                      <Beaker className="w-4 h-4 text-primary shrink-0" />
                      <span>مفاعل الغازات مع مكبس محكم ({renderMode === '3d' ? 'عرض ثلاثي الأبعاد' : 'عرض ثنائي الأبعاد'})</span>
                    </CardTitle>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="border-primary/40 text-primary bg-primary/10">
                        {selectedReaction.nameAr}
                      </Badge>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRenderMode((m) => (m === '3d' ? '2d' : '3d'))}
                        className="min-h-[36px] border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
                        title="تبديل بين العرض ثلاثي الأبعاد وثنائي الأبعاد"
                      >
                        {renderMode === '3d' ? (
                          <>
                            <Monitor className="w-3.5 h-3.5 text-primary" />
                            <span>عرض ثنائي الأبعاد</span>
                          </>
                        ) : (
                          <>
                            <Box className="w-3.5 h-3.5 text-primary" />
                            <span>عرض ثلاثي الأبعاد</span>
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? 'الخروج من وضع ملء الشاشة' : 'عرض بملء الشاشة'}
                        title={isFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}
                        className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent data-preserve-dark className="p-0 h-[380px] sm:h-[460px] bg-slate-950 relative">
                    {renderMode === '2d' ? (
                      <ReactorChamber2D
                        temperatureK={temperatureK}
                        pressureAtm={pressureAtm}
                        volumeL={volumeL}
                        selectedReaction={selectedReaction}
                        ratioProducts={ratioProducts}
                        isPlaying={isPlaying}
                      />
                    ) : (
                      <SimQualityGate fallback={fallback2DView}>
                        <WebGLErrorBoundary fallback={fallback2DView}>
                          <Canvas dpr={[1, 1.5]} camera={{ position: [0, 2.5, 7.5], fov: 45 }}>
                            <ambientLight intensity={0.6} />
                            <directionalLight position={[8, 10, 8]} intensity={1.2} />
                            <directionalLight position={[-8, -5, -8]} intensity={0.4} color="#38bdf8" />
                            <ReactorChamber3D
                              temperatureK={temperatureK}
                              pressureAtm={pressureAtm}
                              volumeL={volumeL}
                              selectedReaction={selectedReaction}
                              ratioProducts={ratioProducts}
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
                        </WebGLErrorBoundary>
                      </SimQualityGate>
                    )}

                    {/* Camera Angle Presets (only in 3D mode) */}
                    {renderMode === '3d' && (
                      <div className="absolute top-3 right-3 left-3 sm:left-auto flex flex-wrap items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700 text-xs">
                        <button
                          type="button"
                          onClick={() => setCameraView('default')}
                          className="px-2.5 py-1.5 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                        >
                          المنظور العام
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('piston')}
                          className="px-2.5 py-1.5 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                        >
                          المكبس
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('side')}
                          className="px-2.5 py-1.5 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                        >
                          جانبي
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('top')}
                          className="px-2.5 py-1.5 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100"
                        >
                          علوي
                        </button>
                      </div>
                    )}

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700 text-xs text-slate-100 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        {lastActionNote
                          ? `${lastActionNote} • `
                          : ''}
                        {equilibriumReached
                          ? `النظام مستقر في حالة اتزان ديناميكي (Q = ${Q} ≈ Kc = ${currentKc}).`
                          : Q < currentKc
                          ? `التفاعل يزاح طردياً نحو تكوين ${selectedReaction.speciesC.symbol} (Q = ${Q} < Kc = ${currentKc}).`
                          : `التفاعل يزاح عكسياً نحو المتفاعلات (Q = ${Q} > Kc = ${currentKc}).`}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Live Species Concentrations Summary Bar */}
                <Card className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <FlaskConical className="w-4 h-4 text-primary shrink-0" />
                        <span>التراكيز اللحظية وعدد المولات المحفوظة ستوكيومترياً</span>
                      </div>
                      <span className="text-[11px] font-mono text-primary bg-primary/10 border border-primary/30 px-2.5 py-0.5 rounded-lg" dir="ltr">
                        Q = {selectedReaction.qFormulaText} = {Q}
                      </span>
                    </div>

                    <div className={`grid grid-cols-1 ${selectedReaction.speciesB ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                      {/* Species A */}
                      <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: selectedReaction.reactantColor }} />
                            <span className="text-xs font-bold text-foreground truncate">
                              [{selectedReaction.speciesA.symbol}] ({selectedReaction.speciesA.nameAr})
                            </span>
                          </div>
                          <div className="text-xs font-mono text-foreground mt-1">
                            {concA.toFixed(2)} M <span className="text-muted-foreground">({moles.a.toFixed(2)} mol)</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handlePerturbSpecies('a', -0.5)}
                            disabled={moles.a <= 0.05}
                            aria-label={`سحب 0.5 مول من ${selectedReaction.speciesA.nameAr}`}
                            className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                            title={`سحب 0.5 mol من ${selectedReaction.speciesA.symbol}`}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handlePerturbSpecies('a', 0.5)}
                            aria-label={`إضافة 0.5 مول من ${selectedReaction.speciesA.nameAr}`}
                            className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                            title={`إضافة 0.5 mol من ${selectedReaction.speciesA.symbol}`}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Species B (when applicable) */}
                      {selectedReaction.speciesB && (
                        <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: selectedReaction.reactantColor }} />
                              <span className="text-xs font-bold text-foreground truncate">
                                [{selectedReaction.speciesB.symbol}] ({selectedReaction.speciesB.nameAr})
                              </span>
                            </div>
                            <div className="text-xs font-mono text-foreground mt-1">
                              {concB.toFixed(2)} M <span className="text-muted-foreground">({moles.b.toFixed(2)} mol)</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() => handlePerturbSpecies('b', -0.5)}
                              disabled={moles.b <= 0.05}
                              aria-label={`سحب 0.5 مول من ${selectedReaction.speciesB.nameAr}`}
                              className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                              title={`سحب 0.5 mol من ${selectedReaction.speciesB.symbol}`}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() => handlePerturbSpecies('b', 0.5)}
                              aria-label={`إضافة 0.5 مول من ${selectedReaction.speciesB.nameAr}`}
                              className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                              title={`إضافة 0.5 mol من ${selectedReaction.speciesB.symbol}`}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Species C (Product) */}
                      <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: selectedReaction.productColor }} />
                            <span className="text-xs font-bold text-foreground truncate">
                              [{selectedReaction.speciesC.symbol}] ({selectedReaction.speciesC.nameAr})
                            </span>
                          </div>
                          <div className="text-xs font-mono text-foreground mt-1">
                            {concC.toFixed(2)} M <span className="text-muted-foreground">({moles.c.toFixed(2)} mol)</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handlePerturbSpecies('c', -0.5)}
                            disabled={moles.c <= 0.05}
                            aria-label={`سحب 0.5 مول من ${selectedReaction.speciesC.nameAr}`}
                            className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                            title={`سحب 0.5 mol من ${selectedReaction.speciesC.symbol}`}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handlePerturbSpecies('c', 0.5)}
                            aria-label={`إضافة 0.5 مول من ${selectedReaction.speciesC.nameAr}`}
                            className="h-9 w-9 border-border bg-card hover:bg-muted text-foreground"
                            title={`إضافة 0.5 mol من ${selectedReaction.speciesC.symbol}`}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Controls Column */}
              <div className="space-y-4 min-w-0">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-primary" />
                      التحكم بظروف التفاعل
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Reaction Selector */}
                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-2">اختر النظام الكيميائي</label>
                      <div className="space-y-1.5">
                        {REACTIONS.map((rxn) => (
                          <button
                            key={rxn.id}
                            type="button"
                            onClick={() => handleSelectReaction(rxn)}
                            className={`w-full p-3 min-h-[44px] rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedReaction.id === rxn.id
                                ? 'bg-primary/15 border-primary text-foreground'
                                : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            <div className="font-bold text-foreground">{rxn.nameAr}</div>
                            <div className="text-[11px] text-muted-foreground font-mono mt-0.5">{rxn.equationAr}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Temperature Slider */}
                    <div>
                      <div className="flex justify-between items-center gap-2 mb-1">
                        <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5 text-primary" />
                          درجة الحرارة
                        </label>
                        <span className="text-xs font-mono text-primary font-bold">
                          {temperatureK} K ({temperatureK - 273} °C)
                        </span>
                      </div>
                      <Slider
                        value={[temperatureK]}
                        min={250}
                        max={800}
                        step={10}
                        onValueChange={(val) => {
                          setTemperatureK(val[0]);
                          setLastActionNote(null);
                        }}
                        className="py-1"
                      />
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {selectedReaction.deltaH < 0
                          ? 'التفاعل طارد للحرارة: التبريد يرفع Kc ويزيد النواتج.'
                          : 'التفاعل ماص للحرارة: التسخين يرفع Kc ويزيد النواتج.'}
                      </p>
                    </div>

                    {/* Pressure Slider */}
                    <div>
                      <div className="flex justify-between items-center gap-2 mb-1">
                        <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 text-primary" />
                          الضغط الكلي
                        </label>
                        <span className="text-xs font-mono text-primary font-bold">
                          {pressureAtm.toFixed(1)} atm • V = {volumeL.toFixed(2)} L
                        </span>
                      </div>
                      <Slider
                        value={[pressureAtm]}
                        min={0.5}
                        max={5.0}
                        step={0.1}
                        onValueChange={(val) => {
                          setPressureAtm(val[0]);
                          setLastActionNote(
                            selectedReaction.deltaMolesGas === 0
                              ? `تغيير الضغط إلى ${val[0].toFixed(1)} atm لا يزيح الاتزان لأن Δn = 0`
                              : `ضبط الضغط عند ${val[0].toFixed(1)} atm (الحجم ${(1 / val[0]).toFixed(2)} L)`,
                          );
                        }}
                        className="py-1"
                      />
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {selectedReaction.deltaMolesGas < 0
                          ? `رفع الضغط يقلل الحجم ويزيح الاتزان نحو النواتج الأقل مولات (Δn = ${selectedReaction.deltaMolesGas} mol).`
                          : 'عدد مولات الغاز متساوٍ في الطرفين (Δn = 0 mol)؛ الضغط يرفع التراكيز بالتساوي دون إزاحة.'}
                      </p>
                    </div>

                    {/* Quick Add/Remove Actions */}
                    <div className="pt-2 border-t border-border space-y-2">
                      <label className="text-xs font-semibold text-foreground block">
                        إضافة أو سحب المواد (تعديل التركيز اللحظي)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePerturbSpecies('a', 0.5)}
                          className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5 text-primary" />
                          إضافة {selectedReaction.speciesA.symbol}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePerturbSpecies('a', -0.5)}
                          disabled={moles.a <= 0.05}
                          className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs justify-center gap-1"
                        >
                          <Minus className="w-3.5 h-3.5 text-destructive" />
                          سحب {selectedReaction.speciesA.symbol}
                        </Button>
                        {selectedReaction.speciesB && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePerturbSpecies('b', 0.5)}
                              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs justify-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5 text-primary" />
                              إضافة {selectedReaction.speciesB.symbol}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePerturbSpecies('b', -0.5)}
                              disabled={moles.b <= 0.05}
                              className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs justify-center gap-1"
                            >
                              <Minus className="w-3.5 h-3.5 text-destructive" />
                              سحب {selectedReaction.speciesB.symbol}
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePerturbSpecies('c', 0.5)}
                          className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5 text-primary" />
                          إضافة {selectedReaction.speciesC.symbol}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePerturbSpecies('c', -0.5)}
                          disabled={moles.c <= 0.05}
                          className="min-h-[40px] border-border bg-card hover:bg-muted text-foreground text-xs justify-center gap-1"
                        >
                          <Minus className="w-3.5 h-3.5 text-destructive" />
                          سحب {selectedReaction.speciesC.symbol}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Live AI Lab CoPilot */}
                <LiveAILabCoPilot
                  simName="الاتزان الكيميائي ومبدأ لوشاتيليه ثلاثي الأبعاد"
                  subject="chemistry"
                  liveHint={
                    equilibriumReached
                      ? 'التفاعل الآن في حالة اتزان ديناميكي مستقر تماماً (Q ≈ Kc)؛ تتساوى سرعتا التفاعل الطردي والعكسي.'
                      : Q < currentKc
                      ? `حاصل التفاعل Q أقل من Kc؛ يزاح موضع الاتزان طردياً نحو النواتج لتكوين المزيد من ${selectedReaction.productsAr}.`
                      : `حاصل التفاعل Q أكبر من Kc؛ يزاح موضع الاتزان عكسياً نحو المتفاعلات لتكوين المزيد من ${selectedReaction.reactantsAr}.`
                  }
                  currentParameters={{
                    'التفاعل الكيميائي': selectedReaction.nameAr,
                    'المعادلة': selectedReaction.equationAr,
                    'درجة الحرارة': `${temperatureK} K`,
                    'الضغط': `${pressureAtm.toFixed(1)} atm`,
                    'حجم المفاعل': `${volumeL.toFixed(2)} L`,
                    'ثابت الاتزان Kc': currentKc,
                    'حاصل التفاعل Q': Q,
                    'تغير عدد مولات الغاز Δn': `${selectedReaction.deltaMolesGas} mol`,
                    'حرارة التفاعل ΔH': `${selectedReaction.deltaH} kJ`,
                  }}
                />

                {/* Gamified Challenge Engine */}
                <LabChallengeEngine
                  challenges={[
                    {
                      id: 'haber-high-yield',
                      title: 'رفع إنتاج الأمونيا (عملية هابر-بوش)',
                      description: 'ارفع الضغط فوق 3.5 atm واخفض درجة الحرارة تحت 350 K لزيادة حصيلة الأمونيا.',
                      targetDescription: 'P ≥ 3.5 atm و T ≤ 350 K في تفاعل هابر',
                      durationSeconds: 90,
                      requiredHoldSeconds: 3,
                      checkSuccess: () =>
                        selectedReaction.id === 'haber' &&
                        pressureAtm >= 3.5 &&
                        temperatureK <= 350 &&
                        moles.c > selectedReaction.initialMoles.c,
                      points: 200,
                      badge: 'مهندس تخليق الأمونيا',
                    },
                    {
                      id: 'no2-colorless',
                      title: 'توازن ثاني أكسيد النيتروجين الملون',
                      description: 'برّد المفاعل دون 300 K لإزاحة التفاعل نحو تكوين رابع أكسيد ثنائي النيتروجين الشفاف.',
                      targetDescription: 'حرارة ≤ 300 K في تفاعل NO₂',
                      durationSeconds: 60,
                      requiredHoldSeconds: 3,
                      checkSuccess: () => selectedReaction.id === 'no2-dimer' && temperatureK <= 300,
                      points: 150,
                      badge: 'متحكم أطياف الغازات',
                    },
                    {
                      id: 'concentration-perturbation',
                      title: 'اختبار لوشاتيليه بإضافة أو سحب مادة',
                      description: 'استخدم أزرار إضافة أو سحب المتفاعلات/النواتج ثم اترك النظام يعود إلى حالة الاتزان.',
                      targetDescription: 'إضافة/سحب مادة + استقرار الاتزان',
                      durationSeconds: 90,
                      requiredHoldSeconds: 3,
                      checkSuccess: () => didPerturbConcentration && equilibriumReached,
                      points: 160,
                      badge: 'خبير ضبط التراكيز',
                    },
                    {
                      id: 'equilibrium-lock',
                      title: 'تثبيت حالة الاتزان التام',
                      description: 'حافظ على استقرار النظام حتى تتساوى قيمة حاصل التفاعل Q مع ثابت الاتزان Kc.',
                      targetDescription: 'Q ≈ Kc (اتزان ديناميكي)',
                      durationSeconds: 75,
                      requiredHoldSeconds: 3,
                      checkSuccess: () => equilibriumReached && historyData.length >= 4,
                      points: 180,
                      badge: 'خبير اتزان لوشاتيليه',
                    },
                  ]}
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 shadow-sm space-y-6">
              <div>
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary shrink-0" />
                  تحديات ومهام مبدأ لوشاتيليه المعملية
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  طبّق مبدأ لوشاتيليه للتحكم في موضع الاتزان الكيميائي وزيادة إنتاج النواتج أو المتفاعلات.
                </p>
              </div>

              <div className="space-y-4">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission1Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 1: زيادة إنتاج الأمونيا عبر رفع الضغط (≥ 3.5 atm)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        اختر تفاعل هابر (Δn = -2 mol) وارفع الضغط إلى 3.5 atm أو أكثر لمشاهدة انخفاض Q الفوري وإزاحة الاتزان طردياً نحو الأمونيا (NH₃).
                      </p>
                    </div>
                    <Badge variant="outline" className={mission1Completed ? 'border-primary text-primary' : 'border-border text-muted-foreground'}>
                      {mission1Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 2 */}
                <div className={`p-4 rounded-xl border transition-all ${mission2Completed ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission2Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 2: تبريد التفاعل الطارد للحرارة لزيادة ثابت الاتزان Kc (≤ 320 K)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        اختر تفاعلاً طارداً للحرارة (ΔH &lt; 0) وخفض درجة الحرارة تحت 320 K لملاحظة قفزة ثابت الاتزان وتكوين النواتج مع حفظ الكتلة.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission2Completed ? 'border-primary text-primary' : 'border-border text-muted-foreground'}>
                      {mission2Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 3 */}
                <div className={`p-4 rounded-xl border transition-all ${mission3Completed ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission3Completed ? 'text-primary' : 'text-muted-foreground'}`} />
                        المهمة 3: الوصول لحالة الاتزان الديناميكي المستقر (Q ≈ Kc)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        انتظر استقرار النظام حتى يتطابق حاصل التفاعل Q مع ثابت الاتزان Kc وتثبت تركيزات النواتج والمتفاعلات.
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

          {/* TAB 3: Live Curves */}
          <TabsContent value="curves" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  تغير التراكيز الحية لكل مادة مع الزمن ({selectedReaction.equationAr})
                </CardTitle>
                <span className="text-xs font-mono text-muted-foreground">
                  P = {pressureAtm.toFixed(1)} atm • T = {temperatureK} K • Kc = {currentKc}
                </span>
              </div>
              <div className="h-[300px] sm:h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" label={{ value: 'الخطوات الزمنية', position: 'bottom', fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                    <YAxis stroke="hsl(var(--muted-foreground))" label={{ value: 'التركيز (mol/L)', angle: -90, position: 'left', fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))', borderRadius: 8 }} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="concA"
                      stroke="#d97706"
                      strokeWidth={2.2}
                      name={`[${selectedReaction.speciesA.symbol}] (${selectedReaction.speciesA.nameAr})`}
                      dot={false}
                    />
                    {selectedReaction.speciesB && (
                      <Line
                        type="monotone"
                        dataKey="concB"
                        stroke="#db2777"
                        strokeWidth={2.2}
                        name={`[${selectedReaction.speciesB.symbol}] (${selectedReaction.speciesB.nameAr})`}
                        dot={false}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="concC"
                      stroke="#0284c7"
                      strokeWidth={2.5}
                      name={`[${selectedReaction.speciesC.symbol}] (${selectedReaction.speciesC.nameAr})`}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 space-y-5 text-foreground leading-relaxed">
              <h3 className="text-lg sm:text-xl font-bold text-primary">مبدأ لوشاتيليه والاتزان الكيميائي الديناميكي (1884)</h3>
              <p className="text-sm text-muted-foreground">
                ينص مبدأ لوشاتيليه على أنه: <em className="text-foreground">&quot;إذا حدث تغير في أحد العوامل المؤثرة على نظام كيميائي في حالة اتزان (مثل التركيز أو الضغط أو درجة الحرارة)، فإن النظام يعدل من موضعه في الاتجاه الذي يقلل من تأثير هذا التغير&quot;</em>.
              </p>

              <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                <h4 className="font-bold text-foreground text-sm">قانون فعل الكتلة وحاصل التفاعل (Q) بالأسس الستوكيومترية</h4>
                <p className="text-xs text-muted-foreground">
                  للتفاعل العام <span className="font-mono text-foreground" dir="ltr">aA + bB ⇌ cC</span> يُحسب حاصل التفاعل اللحظي برفع كل تركيز إلى أُسّ معامله في المعادلة الموزونة:
                </p>
                <div className="font-mono text-xs sm:text-sm text-primary bg-card px-3 py-2 rounded-lg border border-border text-center overflow-x-auto" dir="ltr">
                  Q = [C]ᶜ / ([A]ᵃ · [B]ᵇ) &nbsp;&nbsp;|&nbsp;&nbsp; [X] = nₓ / V(P)
                </div>
                <p className="text-xs text-muted-foreground">
                  بما أن التركيز يساوي <span className="font-mono text-foreground" dir="ltr">n / V</span> وحجم الوعاء يتناسب عكسياً مع الضغط <span className="font-mono text-foreground" dir="ltr">V ∝ 1/P</span>، فإن تغير الضغط يضرب <span className="font-mono text-foreground">Q</span> في العامل <span className="font-mono text-foreground" dir="ltr">P^(Δn)</span> تلقائياً.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-foreground text-sm">1. درجة الحرارة ومعادلة فانت هوف</h4>
                  <p className="text-xs text-muted-foreground">
                    درجة الحرارة هي <strong className="text-foreground">العامل الوحيد</strong> الذي يغير قيمة ثابت الاتزان <span className="font-mono text-foreground">Kc</span> وفق معادلة فانت هوف:
                  </p>
                  <div className="font-mono text-[11px] text-primary bg-card px-2 py-1.5 rounded border border-border text-center overflow-x-auto" dir="ltr">
                    ln(K₂/K₁) = -(ΔH°/R) · (1/T₂ - 1/T₁)
                  </div>
                  <p className="text-xs text-muted-foreground">
                    في التفاعلات الطاردة (ΔH &lt; 0) التبريد يرفع Kc، وفي الماصة (ΔH &gt; 0) التسخين يرفع Kc.
                  </p>
                </div>
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-foreground text-sm">2. تأثير الضغط والحجم</h4>
                  <p className="text-xs text-muted-foreground">
                    زيادة الضغط (تقليل الحجم) ترفع جميع التراكيز الغازية؛ فإذا كان <strong className="text-foreground">Δn &lt; 0</strong> ينخفض Q فينزاح الاتزان طردياً نحو الطرف ذي المولات الأقل. أما إذا كان <strong className="text-foreground">Δn = 0</strong> (مثل تكوين HI) فلا ينزاح الاتزان.
                  </p>
                </div>
                <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-foreground text-sm">3. إضافة أو سحب المواد</h4>
                  <p className="text-xs text-muted-foreground">
                    إضافة متفاعل (أو سحب ناتج) تجعل <strong className="text-foreground">Q &lt; Kc</strong> فينزاح التفاعل طردياً لاستهلاك الزيادة أو تعويض النقص. وإضافة ناتج (أو سحب متفاعل) تجعل <strong className="text-foreground">Q &gt; Kc</strong> فينزاح عكسياً، مع بقاء Kc ثابتاً.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 5: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-card border-border p-4 sm:p-6 space-y-6 text-foreground">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold flex items-center gap-2 text-foreground">
                    <HelpCircle className="w-5 h-5 text-primary shrink-0" />
                    اختبار مفاهيم مبدأ لوشاتيليه والاتزان الكيميائي
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    بنك الأسئلة: {EQUILIBRIUM_QUIZ_BANK.length} سؤالاً علمياً • الجولة {quizRoundNumber} •{' '}
                    {!quizCompleted
                      ? `السؤال ${quizQuestionIndex + 1} من ${quizRoundQuestions.length}`
                      : 'اكتملت الجولة'}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="font-mono font-bold border-primary/40 text-primary bg-primary/10">
                    النتيجة: {quizScore} / {quizRoundQuestions.length}
                  </Badge>
                  <Button
                    size="sm"
                    onClick={handleResetQuiz}
                    className="min-h-[40px] gap-1.5 font-bold bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              {!quizCompleted ? (
                <div className="p-4 sm:p-5 rounded-xl border border-border bg-muted/30 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold leading-relaxed text-foreground text-sm sm:text-base">
                      سؤال ({quizQuestionIndex + 1}/{quizRoundQuestions.length}): {currentQuizQuestion.question}
                    </p>
                    <Badge variant="outline" className="shrink-0 font-mono text-[11px] border-border text-muted-foreground">
                      #{currentQuizQuestion.id}
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    {currentQuizQuestion.options.map((optionText, optIdx) => {
                      const isCorrectOption = optIdx === currentQuizQuestion.correctIndex;
                      const isSelected = quizAnswer === optIdx;

                      let optionClasses =
                        'bg-card border-border text-foreground hover:bg-muted/70';

                      if (quizSubmitted) {
                        if (isCorrectOption) {
                          optionClasses =
                            'bg-emerald-500/15 border-emerald-500 text-foreground font-bold';
                        } else if (isSelected) {
                          optionClasses =
                            'bg-destructive/15 border-destructive text-foreground';
                        } else {
                          optionClasses =
                            'bg-card/50 border-border text-muted-foreground';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => handleQuizSubmit(optIdx)}
                          className={`w-full text-right p-3.5 min-h-[44px] rounded-xl border text-sm transition-all flex items-center justify-between gap-2 ${optionClasses}`}
                        >
                          <span>{optionText}</span>
                          {quizSubmitted && isCorrectOption && (
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                          )}
                          {quizSubmitted && isSelected && !isCorrectOption && (
                            <XCircle className="w-4 h-4 shrink-0 text-destructive" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {quizSubmitted && (
                    <div className="space-y-3">
                      <div
                        className={`p-3.5 rounded-xl text-xs leading-relaxed border ${
                          quizAnswer === currentQuizQuestion.correctIndex
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-foreground'
                            : 'bg-destructive/10 border-destructive/40 text-foreground'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {quizAnswer === currentQuizQuestion.correctIndex ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-destructive" />
                          )}
                          <div>
                            <strong className="block mb-1 text-foreground">
                              {quizAnswer === currentQuizQuestion.correctIndex
                                ? 'إجابة صحيحة ورائعة!'
                                : `إجابة غير صحيحة — الإجابة الصحيحة: ${currentQuizQuestion.options[currentQuizQuestion.correctIndex]}`}
                            </strong>
                            <span className="text-muted-foreground">{currentQuizQuestion.explanation}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={handleNextQuizQuestion}
                          className="flex-1 min-h-[40px] font-bold bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          {quizQuestionIndex < quizRoundQuestions.length - 1
                            ? 'السؤال التالي'
                            : 'عرض نتيجة الجولة'}
                        </Button>
                        <Button
                          onClick={handleResetQuiz}
                          variant="outline"
                          className="min-h-[40px] gap-1.5 font-semibold border-border bg-card hover:bg-muted text-foreground"
                        >
                          <RefreshCw className="w-4 h-4" />
                          إعادة الأسئلة
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-border bg-muted/30 text-center space-y-4">
                  <Award className="w-12 h-12 mx-auto text-primary" />
                  <h4 className="text-xl font-bold text-foreground">
                    أتممت الجولة {quizRoundNumber} من اختبار الاتزان الكيميائي!
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    النتيجة النهائية:{' '}
                    <span className="font-mono font-bold text-lg text-primary">
                      {quizScore} / {quizRoundQuestions.length}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    اضغط على زر «إعادة الأسئلة» للحصول على مجموعة أسئلة جديدة ومختلفة من بنك الـ{' '}
                    {EQUILIBRIUM_QUIZ_BANK.length} سؤالاً.
                  </p>
                  <Button
                    onClick={handleResetQuiz}
                    className="min-h-[44px] gap-2 font-bold px-6 bg-primary text-primary-foreground hover:bg-primary/90"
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
