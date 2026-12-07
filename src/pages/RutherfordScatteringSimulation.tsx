import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Target, Play, Pause, RotateCcw, Award, CheckCircle2, HelpCircle, 
  Activity, BookOpen, Atom, Maximize2, Minimize2, 
  Volume2, VolumeX, Download, Lightbulb, CheckSquare
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';

interface FoilMaterial {
  id: string;
  nameAr: string;
  nameEn: string;
  atomicNumberZ: number;
  symbol: string;
  color: string;
}

const FOIL_MATERIALS: FoilMaterial[] = [
  { id: 'gold', nameAr: 'الذهب (Au - Z=79)', nameEn: 'Gold', atomicNumberZ: 79, symbol: 'Au', color: '#fbbf24' },
  { id: 'silver', nameAr: 'الفضة (Ag - Z=47)', nameEn: 'Silver', atomicNumberZ: 47, symbol: 'Ag', color: '#cbd5e1' },
  { id: 'copper', nameAr: 'النحاس (Cu - Z=29)', nameEn: 'Copper', atomicNumberZ: 29, symbol: 'Cu', color: '#f97316' },
  { id: 'aluminum', nameAr: 'الألمنيوم (Al - Z=13)', nameEn: 'Aluminum', atomicNumberZ: 13, symbol: 'Al', color: '#94a3b8' },
];

export interface RutherfordQuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export const RUTHERFORD_QUIZ_BANK: RutherfordQuizQuestion[] = [
  {
    id: 1,
    question: 'ما هو الاستنتاج الفيزيائي المباشر من ارتداد نسبة ضئيلة جداً (حوالي 1 من كل 8000) من جسيمات ألفا بزوايا منفرجة أكبر من 90°؟',
    options: [
      'أن الشحنة الموجبة موزعة بانتظام في كامل حجم الذرة.',
      'أن معظم كتلة الذرة وشحنتها الموجبة متمركزة في حيز متناهي الصغر ذي كثافة هائلة يسمى النواة.',
      'أن جسيمات ألفا سالبة الشحنة وتنجذب للإلكترونات المحيطة.',
      'أن الذرة صلبة ومصمتة بالكامل ولا يوجد أي فراغ بداخلها.',
    ],
    correctAnswer: 1,
    explanation: 'الارتداد الخلفي الحاد مستحيل الحدوث إلا إذا واجه جسيم ألفا قوة كولومية هائلة ناجمة عن تركيز شحنة وكتلة الذرة في حيز بالغ الصغر وعالي الكثافة (النواة).',
  },
  {
    id: 2,
    question: 'ما دلالة عبور الغالبية الساحقة (أكثر من 98%) من جسيمات ألفا خلال رقيقة الذهب دون أن تعاني أي انحراف يُذكر؟',
    options: [
      'أن الذرة معظم حجمها فراغ هائل وتتحرك الإلكترونات بعيداً عن المركز.',
      'أن كتلة جسيم ألفا مساوية تماماً لكتلة الإلكترون.',
      'أن رقيقة الذهب كانت مشحونة بجهد كهربائي سالب جاذب.',
      'أن جسيمات ألفا فقدت شحنتها الموجبة بالكامل أثناء اختراق الرقيقة.',
    ],
    correctAnswer: 0,
    explanation: 'مرور معظم الجسيمات في خط مستقيم دون أي انحراف أثبت خطأ النماذج المصمتة وأكد أن الفراغ يشكل الجزء الأعظم من حجم الذرة.',
  },
  {
    id: 3,
    question: 'ما هي طبيعة جسيمات ألفا (α) المستخدمة كقذائف في تجربة رذرفورد؟',
    options: [
      'فوتونات كهرومغناطيسية عالية التردد وعديمة الكتلة.',
      'إلكترونات مفردة سالبة الشحنة وسريعة جداً.',
      'أنوية ذرات الهيليوم (⁴He²⁺) المكونة من بروتونين ونيوترونين بشحنة +2e.',
      'نيوترونات متعادلة الشحنة تنبعث من تفكك عنصر البولونيوم.',
    ],
    correctAnswer: 2,
    explanation: 'جسيمات ألفا هي أنوية هيليوم متأينة ثنائياً (+2e) تتألف من بروتونين ونيوترونين، وهي ذات كتلة وشحنة موجبة كافية لسبر باطن الذرة وتوليد قوى كولومية ملحوظة.',
  },
  {
    id: 4,
    question: 'ما القوة الفيزيائية المسؤولة أساساً عن انحراف وتشتت مسار جسيمات ألفا عند اقترابها من النواة؟',
    options: [
      'قوة التنافر الكهروستاتيكي (قوة كولوم) بين شحنتي ألفا والنواة الموجبتين.',
      'قوة التجاذب التثاقلي لنيوتن بين الكتل الذرية.',
      'قوة لورنتز المغناطيسية الناتجة عن دوران الإلكترونات.',
      'القوة النووية القوية المؤثرة خارج حدود النواة.',
    ],
    correctAnswer: 0,
    explanation: 'يخضع التشتت لقانون كولوم للتنافر الكهروستاتيكي بين الشحنة الموجبة لجسيم ألفا (+2e) والشحنة الموجبة للنواة (+Ze)، وتزداد القوة بشكل هائل كلما اقترب الجسيم.',
  },
  {
    id: 5,
    question: 'ماذا تنبأ نموذج طومسون الذري (نموذج فطيرة البرقوق) لمسار جسيمات ألفا قبل إجراء تجربة رذرفورد؟',
    options: [
      'ارتداد جميع جسيمات ألفا للخلف بزاوية 180° نحو مصدر الإشعاع.',
      'عبور جميع جسيمات ألفا بانحرافات طفيفة جداً لا تتعدى أجزاء من الدرجة.',
      'انحراف نصف الجسيمات بزاوية قائمة (90°) وامتصاص النصف الآخر.',
      'تحلل جسيمات ألفا إلى بروتونات منفصلة عند ملامسة سطح الذرة.',
    ],
    correctAnswer: 1,
    explanation: 'افترض طومسون أن الشحنة الموجبة موزعة بالتساوي على كامل حجم الذرة، مما يجعل المجال الكهربائي ضعيفاً جداً وغير قادر على إحداث انحرافات كبيرة لجسيمات ألفا السريعة.',
  },
  {
    id: 6,
    question: 'عند زيادة العدد الذري (Z) لمادة الرقيقة المعدنية (كالتبديل من الألمنيوم Z=13 إلى الذهب Z=79)، كيف يتأثر معدل تشتت جسيمات ألفا بزوايا كبيرة؟',
    options: [
      'يزداد معدل التشتت لأن قوة التنافر الكولومي تزداد بزيادة شحنة النواة الموجبة (+Ze).',
      'يقل معدل التشتت لأن الذرات الأثقل تصبح أكثر شفافية أمام الجسيمات.',
      'يبقى معدل التشتت ثابتاً لأن التشتت يعتمد فقط على طاقة جسيم ألفا.',
      'تتوقف الجسيمات عن العبور وتتحول إلى إشعاع بيتا السريع.',
    ],
    correctAnswer: 0,
    explanation: 'تتناسب قوة التنافر الكولومي مع شحنة النواة (+Ze)، ووفق صيغة رذرفورد للتشتت، يتناسب عدد الجسيمات المتشتتة عند زاوية معينة طردياً مع مربع العدد الذري (Z²).',
  },
  {
    id: 7,
    question: 'عند حدوث تصادم رأسي مباشر لجسيم ألفا باتجاه النواة (زاوية التشتت θ = 180°)، ما الذي يحدد أقرب مسافة اقتراب (d_min)؟',
    options: [
      'اللحظة التي تتحول فيها كامل الطاقة الحركية لجسيم ألفا إلى طاقة وضع كهربائية كولومية.',
      'نصف قطر المدار الإلكتروني الخارجي لذرة الذهب.',
      'المسافة التي تتساوى عندها القوة الكهرومغناطيسية مع الجاذبية الأرضية.',
      'طول الموجة الضوئية لوميض شاشة كبريتيد الخارصين.',
    ],
    correctAnswer: 0,
    explanation: 'عند نقطة الانعكاس التام، تتوقف حركة الجسيم لحظياً فتتحول طاقته الحركية كاملة إلى طاقة وضع كهربائية: Ek = (1/4πε₀) · (2Ze² / d_min).',
  },
  {
    id: 8,
    question: 'كيف تؤثر زيادة الطاقة الحركية (Ek) لحزمة جسيمات ألفا على أقرب مسافة اقتراب (d_min) من النواة؟',
    options: [
      'تقل مسافة الاقتراب، فيقترب الجسيم أكثر من سطح النواة قبل أن يرتد.',
      'تزداد مسافة الاقتراب لأن الجسيم يتنافر عند مسافات أبعد.',
      'تبقى مسافة الاقتراب ثابتة لأن شحنة النواة لا تتغير.',
      'يتلاشى حاجز كولوم فوراً وتلتحم الجسيمات بالنواة عند أي طاقة.',
    ],
    correctAnswer: 0,
    explanation: 'العلاقة عكسية بين طاقة الجسيم ومسافة الاقتراب (d_min ∝ 1/Ek)؛ فالجسيم الأسرع والأعلى طاقة يمتلك زخماً أكبر يمكنه من التوغل لمسافة أقرب للنواة ضد قوة التنافر.',
  },
  {
    id: 9,
    question: 'لماذا وقع اختيار رذرفورد وفريقه على رقيقة الذهب تحديداً في التجربة الأصلية؟',
    options: [
      'لقابلية الذهب الفائقة للطرق والسحب مما سمح بصنع رقيقة بالغة الرقة (بضعة آلاف ذرة) مع امتلاكه عدداً ذرياً عالياً (Z=79).',
      'لأن الذهب معدن مشع بطبيعته يطلق جسيمات مساعدة تكشف النواة.',
      'لأن الذهب لا يحتوي على إلكترونات مدارية تعيق مسار الجسيمات.',
      'لأن ذرات الذهب تملك شحنة كهربائية سالبة في نواتها تجذب جسيمات ألفا.',
    ],
    correctAnswer: 0,
    explanation: 'مكّنت مرونة الذهب من درفلة رقائق بسماكة نحو 400 نانومتر لضمان حدوث تشتت مفرد مع نواة واحدة، مع توفير شحنة نووية قوية (Z=79) كافية لرصد ارتدادات واضحة.',
  },
  {
    id: 10,
    question: 'ما الوظيفة الأساسية لشاشة كبريتيد الخارصين (ZnS) الأسطوانية المستخدمة ككاشف في التجربة؟',
    options: [
      'إصدار ومضات ضوئية خافتة (Scintillations) عند اصطدام كل جسيم ألفا بها لتحديد زوايا التشتت.',
      'تبريد رقيقة الذهب وحمايتها من الانصهار بفعل طاقة الحزمة.',
      'توليد مجال كهرومغناطيسي لحبس الجسيمات داخل الجهاز.',
      'امتصاص الشحنات الكهربائية وتحويلها إلى تيار كهربائي مستمر.',
    ],
    correctAnswer: 0,
    explanation: 'كبريتيد الخارصين مادة وميضية تشع ومضة ضوئية مجهرية لحظية عند ارتطام جسيم ألفا بها، وكان الباحثان جيجر ومارسدن يعدّان هذه الومضات بالمجهر في الظلام.',
  },
];

type ParticlePhase = 'idle' | 'approaching' | 'interacting' | 'scattering' | 'completed';

interface AlphaParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  initialDirX: number;
  initialDirY: number;
  initialDirZ: number;
  phase: ParticlePhase;
  hasInteracted: boolean;
  counted: boolean;
  spawnDelay: number;
}

interface Rutherford3DProps {
  modelType: 'rutherford' | 'thomson';
  selectedFoil: FoilMaterial;
  beamEnergyMeV: number;
  beamIntensity: number;
  isPlaying: boolean;
  resetToken: number;
  onRecordStats: (forward: number, medium: number, back: number, token: number) => void;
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

function RutherfordFallback2D({
  modelType,
  selectedFoil,
}: {
  modelType: 'rutherford' | 'thomson';
  selectedFoil: FoilMaterial;
}) {
  return (
    <div
      dir="rtl"
      className="w-full h-full flex flex-col items-center justify-center bg-slate-950 p-4 text-center gap-3"
    >
      <svg
        viewBox="0 0 600 260"
        className="w-full max-w-xl h-52 rounded-xl border border-slate-800 bg-slate-900/70"
        role="img"
        aria-label="مخطط ثنائي الأبعاد لتجربة تشتت رذرفورد"
      >
        {/* Detector ring */}
        <circle cx="330" cy="130" r="108" fill="none" stroke="#15803d" strokeWidth="6" strokeDasharray="6 3" />
        {/* Alpha gun */}
        <rect x="28" y="106" width="66" height="48" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        <rect x="94" y="122" width="24" height="16" fill="#64748b" />
        <text x="61" y="96" fill="#fde047" fontSize="11" textAnchor="middle">مدفع ألفا α</text>
        {/* Metal foil */}
        <rect x="326" y="42" width="8" height="176" fill={selectedFoil.color} opacity="0.85" />
        {modelType === 'rutherford' ? (
          <>
            <circle cx="330" cy="130" r="10" fill="#ef4444" />
            {/* Straight forward rays */}
            <line x1="118" y1="86" x2="436" y2="86" stroke="#fde047" strokeWidth="2" />
            <line x1="118" y1="174" x2="436" y2="174" stroke="#fde047" strokeWidth="2" />
            {/* Side deflected rays */}
            <path d="M 118 114 Q 320 114 398 52" fill="none" stroke="#fbbf24" strokeWidth="2" />
            <path d="M 118 146 Q 320 146 398 208" fill="none" stroke="#fbbf24" strokeWidth="2" />
            {/* Backscattered ray */}
            <path d="M 118 130 Q 312 130 236 68" fill="none" stroke="#f87171" strokeWidth="2.2" />
          </>
        ) : (
          <>
            <circle cx="330" cy="130" r="42" fill="#38bdf8" opacity="0.22" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="118" y1="90" x2="436" y2="88" stroke="#fde047" strokeWidth="2" />
            <line x1="118" y1="115" x2="436" y2="114" stroke="#fde047" strokeWidth="2" />
            <line x1="118" y1="130" x2="436" y2="130" stroke="#fde047" strokeWidth="2" />
            <line x1="118" y1="145" x2="436" y2="146" stroke="#fde047" strokeWidth="2" />
            <line x1="118" y1="170" x2="436" y2="172" stroke="#fde047" strokeWidth="2" />
          </>
        )}
      </svg>
      <p className="text-xs text-slate-300 max-w-md leading-relaxed">
        العرض ثلاثي الأبعاد (WebGL) غير متاح على هذا الجهاز حالياً؛ يُعرض بديل تخطيطي ثنائي الأبعاد مع استمرار عمل بقية أقسام التجربة والمهام والاختبار.
      </p>
    </div>
  );
}

function createInitialParticles(count: number): AlphaParticle[] {
  return Array.from({ length: count }, (_, idx) => ({
    x: -4.05,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    initialDirX: 1,
    initialDirY: 0,
    initialDirZ: 0,
    phase: 'idle',
    hasInteracted: false,
    counted: false,
    spawnDelay: idx * 2,
  }));
}

function RutherfordChamber3D({
  modelType,
  selectedFoil,
  beamEnergyMeV,
  beamIntensity,
  isPlaying,
  resetToken,
  onRecordStats,
}: Rutherford3DProps) {
  const particlesRef = useRef<THREE.Group>(null);
  const maxParticles = 40;

  const statsRef = useRef({
    forward: 0,
    medium: 0,
    back: 0,
    lastReport: 0,
    token: resetToken,
  });

  const particles = useRef<AlphaParticle[]>([]);
  if (particles.current.length === 0) {
    particles.current = createInitialParticles(maxParticles);
  }

  useEffect(() => {
    statsRef.current = {
      forward: 0,
      medium: 0,
      back: 0,
      lastReport: performance.now(),
      token: resetToken,
    };
    particles.current = createInitialParticles(maxParticles);
    if (particlesRef.current) {
      for (let i = 0; i < particlesRef.current.children.length; i++) {
        particlesRef.current.children[i].visible = false;
      }
    }
  }, [resetToken]);

  useFrame(() => {
    if (!isPlaying) return;

    const activeCountTarget = Math.max(5, Math.round((beamIntensity / 100) * maxParticles));
    const speed = 0.11 + (beamEnergyMeV / 10) * 0.07;

    for (let i = 0; i < maxParticles; i++) {
      const p = particles.current[i];
      const mesh = particlesRef.current?.children[i] as THREE.Mesh;
      if (!mesh) continue;

      if (i >= activeCountTarget) {
        mesh.visible = false;
        continue;
      }

      if (p.phase === 'idle' || p.phase === 'completed') {
        if (p.spawnDelay > 0) {
          p.spawnDelay -= 1;
          mesh.visible = false;
          continue;
        }
        p.x = -4.05;
        p.y = (Math.random() - 0.5) * 1.35;
        p.z = (Math.random() - 0.5) * 1.35;
        p.vx = speed;
        p.vy = 0;
        p.vz = 0;
        p.initialDirX = 1;
        p.initialDirY = 0;
        p.initialDirZ = 0;
        p.phase = 'approaching';
        p.hasInteracted = false;
        p.counted = false;
        mesh.position.set(p.x, p.y, p.z);
        mesh.visible = true;
        continue;
      }

      mesh.visible = true;

      // Advance particle position
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;

      const distSq = p.x * p.x + p.y * p.y + p.z * p.z;
      const dist = Math.sqrt(distSq);

      // Phase 1: Approaching the foil at x = 0 (never count before reaching foil zone)
      if (p.phase === 'approaching') {
        if (p.x >= -1.5) {
          p.phase = 'interacting';
          p.hasInteracted = true;
        }
      }

      // Phase 2: Interacting with the target foil/atom
      if (p.phase === 'interacting') {
        if (modelType === 'rutherford') {
          if (dist < 1.5) {
            const safeDist = Math.max(dist, 0.06);
            const coulombAccel = (selectedFoil.atomicNumberZ * 0.000024) / (distSq + 0.004);
            const clampedAccel = Math.min(coulombAccel, speed * 0.85);
            p.vx += (p.x / safeDist) * clampedAccel;
            p.vy += (p.y / safeDist) * clampedAccel;
            p.vz += (p.z / safeDist) * clampedAccel;
          }
        } else {
          // Thomson plum-pudding model: diffuse positive charge produces only a tiny deflection
          if (dist < 1.2) {
            const thomsonAccel = 0.00018 * (dist / 1.2);
            const safeDist = Math.max(dist, 0.05);
            p.vy += (p.y / safeDist) * thomsonAccel;
            p.vz += (p.z / safeDist) * thomsonAccel;
          }
        }

        // Transition to post-interaction scattering once past the foil zone or turned back
        if (p.x > 0.8 || (p.vx < 0 && dist > 1.35) || dist > 1.7) {
          p.phase = 'scattering';
        }
      }

      // Phase 3: Traveling to the cylindrical ZnS detector screen after interaction
      if (p.phase === 'scattering' && p.hasInteracted && !p.counted) {
        const radFromCenter = Math.sqrt(p.x * p.x + p.z * p.z);
        const hitDetector = radFromCenter >= 3.85 || Math.abs(p.y) >= 1.65 || Math.abs(p.x) >= 4.2;

        if (hitDetector) {
          const vMag = Math.hypot(p.vx, p.vy, p.vz);
          const dot =
            vMag > 1e-6
              ? (p.vx * p.initialDirX + p.vy * p.initialDirY + p.vz * p.initialDirZ) / vMag
              : 1;
          const cosTheta = THREE.MathUtils.clamp(dot, -1, 1);
          const angleDeg = Math.acos(cosTheta) * (180 / Math.PI);

          if (angleDeg < 45) {
            statsRef.current.forward += 1;
          } else if (angleDeg <= 90) {
            statsRef.current.medium += 1;
          } else {
            statsRef.current.back += 1;
          }

          p.counted = true;
          p.phase = 'completed';
          p.spawnDelay = 2;
        }
      }

      mesh.position.set(p.x, p.y, p.z);
    }

    const now = performance.now();
    if (now - statsRef.current.lastReport > 250) {
      statsRef.current.lastReport = now;
      onRecordStats(
        statsRef.current.forward,
        statsRef.current.medium,
        statsRef.current.back,
        statsRef.current.token
      );
    }
  });

  return (
    <group>
      {/* CYLINDRICAL ZINC SULFIDE DETECTOR SCREEN */}
      <mesh rotation={[0, 0, 0]}>
        <cylinderGeometry args={[4.0, 4.0, 3.2, 48, 1, true]} />
        <meshStandardMaterial
          color="#15803d"
          emissive="#166534"
          emissiveIntensity={0.3}
          side={THREE.DoubleSide}
          roughness={0.5}
        />
      </mesh>

      {/* Screen Rings */}
      <mesh position={[0, -1.65, 0]}>
        <cylinderGeometry args={[4.08, 4.08, 0.15, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.8} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <cylinderGeometry args={[4.08, 4.08, 0.15, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.8} />
      </mesh>

      {/* ALPHA EMITTER GUN */}
      <group position={[-5.2, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.4, 1.1, 1.1]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.8, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.7, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
        </mesh>
        <Html position={[0, 0.9, 0]} center>
          <div className="bg-slate-900/90 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            مدفع ألفا α
          </div>
        </Html>
      </group>

      {/* TARGET FOIL AND NUCLEUS */}
      <group position={[0, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.06, 2.6, 2.6]} />
          <meshStandardMaterial
            color={selectedFoil.color}
            metalness={0.9}
            roughness={0.15}
            opacity={0.65}
            transparent
          />
        </mesh>

        {modelType === 'rutherford' ? (
          <group>
            <mesh>
              <sphereGeometry args={[0.26, 24, 24]} />
              <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.9} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.85, 16, 16]} />
              <meshBasicMaterial color="#f87171" opacity={0.2} transparent wireframe />
            </mesh>
            <Html position={[0, 0.55, 0]} center>
              <div className="bg-slate-900/90 text-red-400 text-[9px] font-bold px-1.5 py-0.5 rounded border border-red-500/40 pointer-events-none whitespace-nowrap shadow-lg">
                النواة (Z={selectedFoil.atomicNumberZ}+)
              </div>
            </Html>
          </group>
        ) : (
          <group>
            <mesh>
              <sphereGeometry args={[1.2, 24, 24]} />
              <meshBasicMaterial color="#38bdf8" opacity={0.25} transparent />
            </mesh>
            {[-0.4, 0, 0.4].map((off, idx) => (
              <mesh key={`elec-${idx}`} position={[off * 0.7, off * 0.5, off * 0.3]}>
                <sphereGeometry args={[0.07, 12, 12]} />
                <meshStandardMaterial color="#eab308" emissive="#ca8a04" emissiveIntensity={0.5} />
              </mesh>
            ))}
            <Html position={[0, 0.7, 0]} center>
              <div className="bg-slate-900/90 text-sky-300 text-[9px] font-bold px-1.5 py-0.5 rounded border border-sky-500/40 pointer-events-none whitespace-nowrap shadow-lg">
                نموذج طومسون (شحنة موزعة)
              </div>
            </Html>
          </group>
        )}
      </group>

      {/* ALPHA PARTICLES */}
      <group ref={particlesRef}>
        {particles.current.map((_, i) => (
          <mesh key={`alpha-${i}`} visible={false}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#eab308"
              emissiveIntensity={0.8}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function RutherfordScatteringSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States
  const [modelType, setModelType] = useState<'rutherford' | 'thomson'>('rutherford');
  const [selectedFoil, setSelectedFoil] = useState<FoilMaterial>(FOIL_MATERIALS[0]);
  const [beamEnergyMeV, setBeamEnergyMeV] = useState<number>(5.5);
  const [beamIntensity, setBeamIntensity] = useState<number>(75);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Missions
  const [mission1Completed, setMission1Completed] = useState<boolean>(false);
  const [mission2Completed, setMission2Completed] = useState<boolean>(false);
  const [mission3Completed, setMission3Completed] = useState<boolean>(false);

  // Scattering Counters
  const [forwardDeflected, setForwardDeflected] = useState<number>(0);
  const [mediumDeflected, setMediumDeflected] = useState<number>(0);
  const [backScattered, setBackScattered] = useState<number>(0);
  const [resetToken, setResetToken] = useState<number>(0);
  const resetTokenRef = useRef<number>(0);

  // Quiz State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [seenQuestionIds, setSeenQuestionIds] = useState<number[]>([RUTHERFORD_QUIZ_BANK[0].id]);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);

  const totalFired = forwardDeflected + mediumDeflected + backScattered;

  const closestApproachFm = useMemo(() => {
    const dmin = (1.44 * 2 * selectedFoil.atomicNumberZ) / beamEnergyMeV;
    return +dmin.toFixed(2);
  }, [selectedFoil, beamEnergyMeV]);

  const handleRecordStats = (forward: number, medium: number, back: number, token: number) => {
    if (token !== resetTokenRef.current) return;
    setForwardDeflected(forward);
    setMediumDeflected(medium);
    setBackScattered(back);
  };

  useEffect(() => {
    // Mission 1: Fire beam and observe forward deflection
    if (forwardDeflected > 30 && !mission1Completed) {
      setMission1Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 2: Observe rare backscattering in Rutherford model
    if (modelType === 'rutherford' && backScattered >= 1 && !mission2Completed) {
      setMission2Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 3: Test low atomic number foil (Aluminum)
    if (selectedFoil.id === 'aluminum' && totalFired > 40 && !mission3Completed) {
      setMission3Completed(true);
      labSound.playSuccessChime();
    }
  }, [forwardDeflected, backScattered, modelType, selectedFoil, totalFired, mission1Completed, mission2Completed, mission3Completed]);

  const handleResetCounters = () => {
    resetTokenRef.current += 1;
    setResetToken(resetTokenRef.current);
    setForwardDeflected(0);
    setMediumDeflected(0);
    setBackScattered(0);
  };

  const setCameraView = (view: 'default' | 'top' | 'nucleus' | 'gun') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 6.0, 9.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 11.0, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'nucleus') {
      controls.object.position.set(0, 0.5, 2.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'gun') {
      controls.object.position.set(-6.5, 1.0, 2.0);
      controls.target.set(0, 0, 0);
    }
    controls.update();
    labSound.playGeigerClick();
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const headers = 'Foil,AtomicNumber(Z),BeamEnergy(MeV),TotalFired,ForwardDeflected(<45deg),MediumDeflected(45-90deg),BackScattered(>90deg),ClosestApproach(fm)\n';
    const row = `${selectedFoil.nameEn},${selectedFoil.atomicNumberZ},${beamEnergyMeV},${totalFired},${forwardDeflected},${mediumDeflected},${backScattered},${closestApproachFm}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rutherford_scattering_${selectedFoil.id}.csv`;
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

  const currentQuestion = RUTHERFORD_QUIZ_BANK[currentQuestionIndex] ?? RUTHERFORD_QUIZ_BANK[0];

  const handleQuizSubmit = (selected: number) => {
    if (quizSubmitted) return;
    setQuizAnswer(selected);
    setQuizSubmitted(true);
    if (selected === currentQuestion.correctAnswer) {
      setQuizScore((prev) => prev + 1);
      labSound.playSuccessChime();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleResetQuestions = () => {
    const unseen = RUTHERFORD_QUIZ_BANK.filter((q) => !seenQuestionIds.includes(q.id));

    let nextQ: RutherfordQuizQuestion;
    let nextSeen: number[];

    if (unseen.length > 0) {
      const randomIndex = Math.floor(Math.random() * unseen.length);
      nextQ = unseen[randomIndex];
      nextSeen = [...seenQuestionIds, nextQ.id];
    } else {
      // All questions seen: cycle restarts but exclude current question so it never repeats immediately
      const pool = RUTHERFORD_QUIZ_BANK.filter((q) => q.id !== currentQuestion.id);
      const randomIndex = Math.floor(Math.random() * pool.length);
      nextQ = pool[randomIndex];
      nextSeen = [nextQ.id];
    }

    const nextIndex = RUTHERFORD_QUIZ_BANK.findIndex((q) => q.id === nextQ.id);
    setCurrentQuestionIndex(nextIndex >= 0 ? nextIndex : 0);
    setSeenQuestionIds(nextSeen);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    labSound.playGeigerClick();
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
              <div className="p-3 bg-gradient-to-br from-yellow-500 via-amber-600 to-red-600 rounded-2xl shadow-lg shadow-yellow-500/20">
                <Target className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-yellow-300 via-amber-200 to-red-400 bg-clip-text text-transparent">
                  تشتت رذرفورد واكتشاف النواة الذرية ثلاثية الأبعاد (3D Pro)
                </h1>
                <p className="text-sm text-slate-400">
                  إطلاق جسيمات ألفا (α) نحو رقائق المعادن وكشف النواة الذرية ذات الكثافة والشحنة المركزة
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
              <span className="text-xs text-slate-400">إجمالي الجسيمات المطلقة</span>
              <p className="text-lg font-bold text-slate-200">{totalFired}</p>
              <span className="text-[10px] text-slate-500">جسيمات ألفا α</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">عبور مباشر (0° - 45°)</span>
              <p className="text-lg font-bold text-sky-400">{forwardDeflected}</p>
              <span className="text-[10px] text-slate-500">
                {totalFired > 0 ? `${((forwardDeflected / totalFired) * 100).toFixed(1)}%` : '0%'}
              </span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">انحراف متوسط (45° - 90°)</span>
              <p className="text-lg font-bold text-amber-400">{mediumDeflected}</p>
              <span className="text-[10px] text-slate-500">
                {totalFired > 0 ? `${((mediumDeflected / totalFired) * 100).toFixed(1)}%` : '0%'}
              </span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">ارتداد خلفي (&gt; 90°)</span>
              <p className="text-lg font-bold text-red-400 font-mono">{backScattered}</p>
              <span className="text-[10px] text-slate-500">
                {totalFired > 0 ? `${((backScattered / totalFired) * 100).toFixed(2)}%` : '0%'} (دليل النواة)
              </span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">أقرب مسافة اقتراب (d_min)</span>
              <p className="text-lg font-bold text-purple-400">{closestApproachFm} fm</p>
              <span className="text-[10px] text-slate-500 font-mono">1 fm = 10⁻¹⁵ m</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">النموذج الذري المفعل</span>
              <p className="text-xs font-bold text-emerald-400 mt-1">
                {modelType === 'rutherford' ? 'نموذج رذرفورد النووي' : 'نموذج طومسون'}
              </p>
              <span className="text-[10px] text-slate-500">{selectedFoil.nameAr}</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-slate-900/90 border border-slate-800 p-1 mb-6 rounded-xl">
            <TabsTrigger value="simulation" className="flex items-center gap-2 data-[state=active]:bg-yellow-500/20 data-[state=active]:text-yellow-300">
              <Activity className="w-4 h-4" />
              المختبر والغرفة الاسطوانية ثلاثية الأبعاد (3D Chamber)
            </TabsTrigger>
            <TabsTrigger value="missions" className="flex items-center gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Target className="w-4 h-4" />
              المهام والتحديات ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center gap-2 data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-300">
              <BookOpen className="w-4 h-4" />
              الاشتقاق وقانون كولوم للتشتت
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
                      <Atom className="w-4 h-4 text-yellow-400" />
                      شاشة كبريتيد الخارصين الأسطوانية وتشتت ألفا ثلاثية الأبعاد (3D)
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-yellow-500/50 text-yellow-400 bg-yellow-500/10">
                        {selectedFoil.nameAr}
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
                    <SimQualityGate
                      fallback={<RutherfordFallback2D modelType={modelType} selectedFoil={selectedFoil} />}
                    >
                      <WebGLErrorBoundary
                        fallback={<RutherfordFallback2D modelType={modelType} selectedFoil={selectedFoil} />}
                      >
                        <Canvas camera={{ position: [0, 6.0, 9.5], fov: 45 }}>
                          <ambientLight intensity={0.6} />
                          <directionalLight position={[10, 12, 10]} intensity={1.2} />
                          <directionalLight position={[-10, -5, -10]} intensity={0.4} color="#fde047" />
                          <RutherfordChamber3D
                            modelType={modelType}
                            selectedFoil={selectedFoil}
                            beamEnergyMeV={beamEnergyMeV}
                            beamIntensity={beamIntensity}
                            isPlaying={isPlaying}
                            resetToken={resetToken}
                            onRecordStats={handleRecordStats}
                          />
                          <OrbitControls
                            ref={controlsRef}
                            enablePan={true}
                            enableZoom={true}
                            minDistance={4}
                            maxDistance={18}
                          />
                        </Canvas>
                      </WebGLErrorBoundary>
                    </SimQualityGate>

                    {/* Camera Angle Presets */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-800 text-[11px]">
                      <button
                        onClick={() => setCameraView('default')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        المنظور العام
                      </button>
                      <button
                        onClick={() => setCameraView('nucleus')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        النواة
                      </button>
                      <button
                        onClick={() => setCameraView('gun')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        المدفع
                      </button>
                      <button
                        onClick={() => setCameraView('top')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        علوي
                      </button>
                    </div>

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-yellow-400 shrink-0" />
                      <span>
                        {modelType === 'rutherford'
                          ? `💡 رذرفورد: ترتد جسيمات ألفا بزوايا حادة نادرة (${backScattered} ارتداد) عند مواجهتها للنواة الموجبة المركزة مباشرة (Z=${selectedFoil.atomicNumberZ}).`
                          : `💡 طومسون: تعبر جميع جسيمات ألفا في خطوط مستقيمة دون أي ارتداد خلفي بسبب انتشار الشحنة الموجبة في كامل الحجم.`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                  <CardHeader className="py-3 px-4 border-b border-slate-800">
                    <CardTitle className="text-base font-bold text-slate-200 flex items-center gap-2">
                      <Target className="w-4 h-4 text-yellow-400" />
                      التحكم بالمدفع والرقائق المعدنية
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Model Switcher */}
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-2">النموذج الذري للمقارنة</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            setModelType('rutherford');
                            handleResetCounters();
                            labSound.playGeigerClick();
                          }}
                          className={`p-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                            modelType === 'rutherford'
                              ? 'bg-yellow-500/20 border-yellow-500 text-yellow-300 shadow-md shadow-yellow-500/10'
                              : 'bg-slate-800/60 border-slate-700 text-slate-400'
                          }`}
                        >
                          نموذج رذرفورد النووي
                        </button>
                        <button
                          onClick={() => {
                            setModelType('thomson');
                            handleResetCounters();
                            labSound.playGeigerClick();
                          }}
                          className={`p-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                            modelType === 'thomson'
                              ? 'bg-sky-500/20 border-sky-500 text-sky-300 shadow-md shadow-sky-500/10'
                              : 'bg-slate-800/60 border-slate-700 text-slate-400'
                          }`}
                        >
                          نموذج طومسون
                        </button>
                      </div>
                    </div>

                    {/* Foil Material Selector */}
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-2">اختر مادة الرقيقة المعدنية</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {FOIL_MATERIALS.map((foil) => (
                          <button
                            key={foil.id}
                            onClick={() => {
                              setSelectedFoil(foil);
                              handleResetCounters();
                              labSound.playGeigerClick();
                            }}
                            className={`p-2 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedFoil.id === foil.id
                                ? 'bg-yellow-500/20 border-yellow-500 text-yellow-300'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400'
                            }`}
                          >
                            <div className="font-bold text-slate-200">{foil.nameAr}</div>
                            <div className="text-[10px] opacity-75 font-mono">العدد الذري: {foil.atomicNumberZ}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Beam Energy Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-300">طاقة جسيمات ألفا (Energy)</label>
                        <span className="text-xs font-mono text-yellow-400 font-bold">{beamEnergyMeV.toFixed(1)} MeV</span>
                      </div>
                      <Slider
                        value={[beamEnergyMeV]}
                        min={2.0}
                        max={10.0}
                        step={0.1}
                        onValueChange={(val) => setBeamEnergyMeV(val[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Beam Intensity Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-300">كثافة حزمة الجسيمات (Intensity)</label>
                        <span className="text-xs font-mono text-amber-400 font-bold">{beamIntensity}%</span>
                      </div>
                      <Slider
                        value={[beamIntensity]}
                        min={10}
                        max={100}
                        step={5}
                        onValueChange={(val) => setBeamIntensity(val[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Clear Button */}
                    <div className="pt-2">
                      <Button
                        variant="outline"
                        onClick={handleResetCounters}
                        className="w-full border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs"
                      >
                        تصفير عدادات التشتت
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 shadow-xl space-y-6">
              <div>
                <CardTitle className="text-lg font-bold text-emerald-300 flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  مهام وتحديات استكشاف النواة الذرية (Rutherford Missions)
                </CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  أكمل هذه المهام لتكرار التجربة التاريخية التي أثبتت وجود النواة المركزية للذرة عام 1911.
                </p>
              </div>

              <div className="space-y-4">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission1Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 1: رصد العبور المباشر لغالبية جسيمات ألفا (&gt; 98%)
                      </div>
                      <p className="text-xs text-slate-400">
                        أطلق حزمة ألفا ولاحظ كيف أن الغالبية الساحقة من الجسيمات تعبر دون انحراف، مما يثبت أن معظم حجم الذرة فراغ.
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
                        المهمة 2: رصد الارتداد الخلفي الحاسم بزاوية منفرجة (&gt; 90°)
                      </div>
                      <p className="text-xs text-slate-400">
                        اختر رقيقة الذهب (Z=79) ونموذج رذرفورد وراقب تسجيل ارتداد خلفي للجسيمات التي تواجه النواة مباشرة.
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
                        المهمة 3: مقارنة قوة التنافر الكولومي مع تغير العدد الذري (Z)
                      </div>
                      <p className="text-xs text-slate-400">
                        غير مادة الرقيقة إلى الألمنيوم (Z=13) ولاحظ انخفاض قوة التنافر مقارنة بالذهب بسبب صغر شحنة النواة.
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

          {/* TAB 3: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-4 text-slate-300 leading-relaxed">
              <h3 className="text-xl font-bold text-yellow-300">تشتت جسيمات ألفا واكتشاف النواة الذرية (1911)</h3>
              <p>
                قام إرنست رذرفورد بمعاونة جيجر ومارسدن بإطلاق جسيمات ألفا الموجبة نحو رقيقة ذهب بالغة الرقة، وكانت المفاجأة التاريخية بارتداد عدد ضئيل جداً من الجسيمات بزوايا تفوق 90°، مما أثبت أن معظم كتلة الذرة وشحنتها الموجبة متمركزة في حيز متناهي الصغر يُدعى <strong>النواة</strong>.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-sky-400">1. قانون رذرفورد للتشتت التفاضلي</h4>
                  <p className="text-sm font-mono text-yellow-300">dσ/dΩ ∝ (z² Z² e⁴) / (Ek² sin⁴(θ/2))</p>
                </div>
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-sky-400">2. أقرب مسافة اقتراب للنواة</h4>
                  <p className="text-sm font-mono text-yellow-300">d_min = (1 / 4πε₀) · (2 Z e² / Ek)</p>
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
                    <h3 className="text-lg font-bold text-emerald-300">
                      اختبار الفهم واستنتاجات تجربة رذرفورد
                    </h3>
                    <p className="text-xs text-slate-400">
                      أسئلة علمية متجددة حول تشتت جسيمات ألفا واكتشاف النواة الذرية
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="border-slate-700 text-slate-300 bg-slate-800/60 text-xs">
                    السؤال {seenQuestionIds.length} من {RUTHERFORD_QUIZ_BANK.length}
                  </Badge>
                  <Badge variant="outline" className="text-emerald-400 border-emerald-500/30 bg-emerald-500/10 text-xs">
                    النقاط: {quizScore}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetQuestions}
                    className="border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 ml-1 text-emerald-400" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              <div className="p-5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-4">
                <p className="font-semibold text-slate-200 text-base leading-relaxed">
                  سؤال: {currentQuestion.question}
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
                            : 'bg-slate-900/80 border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <span className="flex-1">{option}</span>
                        {quizSubmitted && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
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
                          <span>إجابة غير صحيحة. التفسير العلمي:</span>
                        )}
                      </div>
                      <p className="opacity-95 text-slate-300">{currentQuestion.explanation}</p>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-1">
                      <Button
                        onClick={handleResetQuestions}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4 ml-1" />
                        إعادة الأسئلة
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
