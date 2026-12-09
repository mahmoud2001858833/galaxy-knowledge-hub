import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Droplets, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle,
  Activity, Sparkles, BookOpen, Layers, Zap, Maximize2, Minimize2,
  Volume2, VolumeX, Download, Lightbulb, Target, CheckSquare, RefreshCw, ChevronLeft, Trophy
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
import { SimQualityGate, detectWebGL } from '@/components/sim3d';

// Physical Constants
const E_TRUE = 1.602176634e-19; // Elementary charge in Coulombs
const G_CONST = 9.80665; // m/s²
const OIL_DENSITY = 886; // kg/m³
const AIR_DENSITY = 1.204; // kg/m³
const EFFECTIVE_DENSITY = OIL_DENSITY - AIR_DENSITY; // ρ_oil - ρ_air
const AIR_VISCOSITY = 1.81e-5; // Pa·s (η)
const PLATE_DISTANCE_M = 0.016; // 16 mm between plates
const MAX_VOLTAGE = 4000; // Volts (covers all 5 droplets across 1e..8e)
const INITIAL_VOLTAGE = 600; // Volts
const BALANCE_FORCE_TOLERANCE = 0.015; // 1.5% relative net-force tolerance
const CHAMBER_HALF_HEIGHT = 1.65; // 3D world units between plates (±1.65 => 3.3 units = 16 mm)
const WORLD_UNITS_PER_METER = (CHAMBER_HALF_HEIGHT * 2) / PLATE_DISTANCE_M;
const VISUAL_TIME_SCALE = 15; // Smooth microscope observation speed

// Unified physics helpers (shared by balance voltage, motion integration, and measurement log)
function getDropletVolume(radiusM: number): number {
  return (4 / 3) * Math.PI * Math.pow(radiusM, 3);
}

function getDropletEffectiveMass(radiusM: number): number {
  return getDropletVolume(radiusM) * EFFECTIVE_DENSITY;
}

function getDropletEffectiveWeight(radiusM: number): number {
  return getDropletEffectiveMass(radiusM) * G_CONST;
}

function getDropletBalanceVoltage(radiusM: number, chargeC: number): number {
  return (getDropletEffectiveWeight(radiusM) * PLATE_DISTANCE_M) / chargeC;
}

/**
 * Unconditionally stable analytical exponential integrator for overdamped Stokes flow:
 *   m * dv/dt = (Fe - Fg_eff) - b * v
 *   v(t + dt) = v_term + (v(t) - v_term) * exp(-dt / tau),  where tau = m / b
 */
function stepDropletPhysics(d: Droplet3D, electricField: number, dtSec: number): void {
  const safeDt = Math.min(Math.max(dtSec, 0), 0.05);
  if (safeDt <= 0) return;

  const fgEffective = getDropletEffectiveWeight(d.radiusM);
  const fe = d.chargeC * electricField;
  const stokesCoeff = 6 * Math.PI * AIR_VISCOSITY * d.radiusM; // b = 6π η r

  // Exact Stokes terminal velocity (m/s): positive upward when Fe > Fg_eff, negative downward when Fe < Fg_eff
  const vTerminalMs = (fe - fgEffective) / stokesCoeff;
  const tau = d.massKg / stokesCoeff; // Stokes relaxation time (~10^-5 s)
  const decay = Math.exp(-safeDt / Math.max(tau, 1e-9));

  d.vy = vTerminalMs + (d.vy - vTerminalMs) * decay;
  // Convert physical displacement (m) to chamber world units with microscope time scaling
  const dyWorld = d.vy * safeDt * WORLD_UNITS_PER_METER * VISUAL_TIME_SCALE;
  d.y += dyWorld;

  if (d.y >= CHAMBER_HALF_HEIGHT) {
    d.y = CHAMBER_HALF_HEIGHT;
    if (d.vy > 0) d.vy = 0;
  } else if (d.y <= -CHAMBER_HALF_HEIGHT) {
    d.y = -CHAMBER_HALF_HEIGHT;
    if (d.vy < 0) d.vy = 0;
  }
}

interface MillikanQuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const MILLIKAN_QUIZ_BANK: MillikanQuizQuestion[] = [
  {
    id: 1,
    question:
      'إذا تم قياس شحنات 3 قطرات زيت مختلفة وكانت: 3.2 × 10⁻¹⁹ C، و 4.8 × 10⁻¹⁹ C، و 8.0 × 10⁻¹⁹ C، فما هي قيمة الشحنة الأساسية الأولية e؟',
    options: [
      '3.2 × 10⁻¹⁹ C',
      '1.6 × 10⁻¹⁹ C (القاسم المشترك الأكبر)',
      '4.8 × 10⁻¹⁹ C',
      '0.8 × 10⁻¹⁹ C',
    ],
    correctAnswer: 1,
    explanation:
      'القاسم المشترك الأكبر لجميع الشحنات المقاسة هو 1.6 × 10⁻¹⁹ C، إذ تمثّل القيم الثلاث 2e و 3e و 5e على التوالي، ما يثبت مبدأ تكميم الشحنة.',
  },
  {
    id: 2,
    question:
      'ما الشرط الفيزيائي اللازم لكي تتوقف قطرة زيت مشحونة ومعلّقة بين لوحي المكثف عن الصعود والهبوط (حالة الاتزان الساكن)؟',
    options: [
      'أن تتساوى القوة الكهربائية للأعلى مع وزن القطرة الفعّال للأسفل (Fe = Fg)',
      'أن ينعدم الجهد الكهربائي بين لوحي المكثف (V = 0)',
      'أن تكون شحنة القطرة مساوية للصفر تماماً',
      'أن تتساوى قوة اللزوجة مع الجهد الكهربائي',
    ],
    correctAnswer: 0,
    explanation:
      'عند الاتزان الساكن تكون سرعة القطرة صفراً فتختفي قوة مقاومة الهواء (ستوكس)، وتتعادل القوة الكهربائية المتجهة للأعلى (qE = qV/d) مع الوزن الفعّال للقطرة للأسفل (mg).',
  },
  {
    id: 3,
    question:
      'ما الوظيفة الأساسية لإطلاق ومضة من الأشعة السينية (X-Ray) داخل غرفة قطرة الزيت في تجربة ميليكان؟',
    options: [
      'تسخين قطرات الزيت لتقليل كثافتها',
      'تأيين جزيئات الهواء لتوليد إلكترونات وأيونات تغيّر شحنة قطرات الزيت',
      'قياس المسافة بين لوحي المكثف بدقة',
      'إلغاء تأثير الجاذبية الأرضية على القطرات',
    ],
    correctAnswer: 1,
    explanation:
      'تؤيّن الأشعة السينية الهواء داخل الغرفة، فتلتقط قطرات الزيت إلكترونات أو تفقدها، مما يغيّر شحنتها بمضاعفات صحيحة من شحنة الإلكترون e.',
  },
  {
    id: 4,
    question:
      'لكي تدفع القوة الكهربائية قطرة زيت سالبة الشحنة إلى الأعلى لموازنة وزنها، كيف يجب أن تكون قطبية لوحي المكثف الأفقيين؟',
    options: [
      'اللوح العلوي موجباً (+) واللوح السفلي سالباً (−)',
      'اللوح العلوي سالباً (−) واللوح السفلي موجباً (+)',
      'كلا اللوحين موجباً بالجهد نفسه',
      'لا تؤثر قطبية اللوحين في اتجاه القوة الكهربائية',
    ],
    correctAnswer: 0,
    explanation:
      'القطرة سالبة الشحنة تنجذب نحو اللوح الموجب وتتنافر مع اللوح السالب؛ لذا يجب أن يكون اللوح العلوي موجباً والسفلي سالباً لتؤثر القوة الكهربائية نحو الأعلى عكس الجاذبية.',
  },
  {
    id: 5,
    question:
      'إذا كانت قطرة زيت سالبة الشحنة متزنة تماماً عند جهد V = 400 V، ثم رفعنا الجهد بين اللوحين إلى V = 550 V، فماذا يحدث للقطرة؟',
    options: [
      'تبقى ساكنة في مكانها دون تغيير',
      'تتحرك نحو الأعلى لأن القوة الكهربائية أصبحت أكبر من الوزن',
      'تسقط نحو الأسفل بسرعة أكبر',
      'تفقد شحنتها الكهربائية تلقائياً',
    ],
    correctAnswer: 1,
    explanation:
      'رفع الجهد يزيد شدة المجال الكهربائي E = V/d، فتصبح القوة الكهربائية Fe = qE أكبر من قوة الجاذبية Fg وتندفع القطرة صعوداً نحو اللوح العلوي.',
  },
  {
    id: 6,
    question:
      'قطرة زيت متزنة عند جهد V₁ = 600 V، وبعد تعرّضها للأشعة السينية تضاعفت شحنتها الكهربائية (أصبحت 2q) مع بقاء كتلتها ثابتة. ما جهد الاتزان الجديد V₂؟',
    options: ['1200 V', '600 V', '300 V', '150 V'],
    correctAnswer: 2,
    explanation:
      'من معادلة الاتزان qV/d = mg نجد أن V = mgd/q، أي أن جهد الاتزان يتناسب عكسياً مع الشحنة q؛ فعند مضاعفة الشحنة يقلّ الجهد اللازم للاتزان إلى النصف (300 V).',
  },
  {
    id: 7,
    question:
      'في غرفة ميليكان إذا كانت المسافة بين اللوحين d = 16 mm (أي 0.016 m) وطُبّق فرق جهد V = 320 V، فما مقدار شدة المجال الكهربائي المنتظم E بين اللوحين؟',
    options: ['200 V/m', '2000 V/m', '20000 V/m', '5120 V/m'],
    correctAnswer: 2,
    explanation:
      'شدة المجال الكهربائي المنتظم بين لوحين متوازيين هي E = V / d = 320 / 0.016 = 20000 V/m (أي 20 kV/m).',
  },
  {
    id: 8,
    question:
      'بناءً على مبدأ تكميم الشحنة الكهربائية (q = n·e حيث e = 1.6 × 10⁻¹⁹ C)، أيّ من القيم التالية لا يمكن أن تكون شحنة لقطرة زيت في تجربة ميليكان؟',
    options: [
      '1.6 × 10⁻¹⁹ C',
      '4.8 × 10⁻¹⁹ C',
      '2.4 × 10⁻¹⁹ C',
      '6.4 × 10⁻¹⁹ C',
    ],
    correctAnswer: 2,
    explanation:
      'القيمة 2.4 × 10⁻¹⁹ C تساوي 1.5e وهو عدد غير صحيح؛ بينما الشحنة الكهربائية مكممة ولا توجد في الطبيعة الحرة إلا بمضاعفات صحيحة لـ e (مثل 1e و 3e و 4e).',
  },
  {
    id: 9,
    question:
      'كيف تمكّن ميليكان من تحديد نصف قطر قطرة الزيت وكتلتها بدقة قبل موازنتها بالمجال الكهربائي؟',
    options: [
      'بقياس سرعتها الحدية أثناء السقوط الحر في الهواء عند إطفاء المجال الكهربائي باستخدام قانون ستوكس',
      'بوزن القطرة المفردة على ميزان رقمي حساس',
      'بقياس لون الضوء المنبعث من القطرة',
      'بتبخير القطرة وقياس ضغط البخار الناتج',
    ],
    correctAnswer: 0,
    explanation:
      'عند إطفاء المجال الكهربائي (V = 0) تسقط القطرة وتصل سريعاً إلى سرعة حدّية ثابتة تتعادل عندها الجاذبية مع قوة لزوجة الهواء (قانون ستوكس F_d = 6πηrv)، ومنها يُحسب نصف القطر r ثم الكتلة m.',
  },
  {
    id: 10,
    question:
      'لماذا فضّل ميليكان استخدام قطرات من الزيت منخفض الضغط البخاري بدلاً من قطرات الماء في تجربته؟',
    options: [
      'لأن الزيت موصل ممتاز للتيار الكهربائي',
      'لأن قطرات الزيت لا تتبخر بسرعة فتحافظ على كتلتها ونصف قطرها ثابتين أثناء القياس',
      'لأن كثافة الزيت أكبر بعشر مرات من كثافة الماء',
      'لأن الماء لا يمكن شحنه كهربائياً إطلاقاً',
    ],
    correctAnswer: 1,
    explanation:
      'استخدم ميليكان زيتاً خاصاً منخفض التبخر لأن قطرات الماء تتبخر بسرعة تحت إضاءة المجهر فتتغير كتلتها باستمرار ويتعذر قياس شحنتها بدقة.',
  },
  {
    id: 11,
    question:
      'تتزن قطرة زيت وزنها الفعّال mg = 9.6 × 10⁻¹⁵ N في مجال كهربائي شدته E = 2.0 × 10⁴ V/m. ما شحنة القطرة q وعدد الإلكترونات الفائضة n عليها (علماً أن e = 1.6 × 10⁻¹⁹ C)؟',
    options: [
      'q = 4.8 × 10⁻¹⁹ C (أي 3 إلكترونات)',
      'q = 3.2 × 10⁻¹⁹ C (أي إلكترونان)',
      'q = 1.6 × 10⁻¹⁹ C (أي إلكترون واحد)',
      'q = 6.4 × 10⁻¹⁹ C (أي 4 إلكترونات)',
    ],
    correctAnswer: 0,
    explanation:
      'من شرط الاتزان q = mg / E = (9.6 × 10⁻¹⁵) / (2.0 × 10⁴) = 4.8 × 10⁻¹⁹ C، وبقسمتها على e = 1.6 × 10⁻¹⁹ C نجد n = 3 إلكترونات.',
  },
  {
    id: 12,
    question:
      'بعد أن قاس طومسون النسبة بين شحنة الإلكترون وكتلته (e/m)، ما النتيجة العلمية الكبرى التي أتاحها قياس ميليكان لقيمة شحنة الإلكترون (e) منفردة؟',
    options: [
      'إمكانية حساب كتلة الإلكترون نفسه (m = e / (e/m)) بدقة عالية',
      'إثبات أن الإلكترون لا يمتلك كتلة على الإطلاق',
      'تحديد سرعة الضوء في الفراغ',
      'إثبات أن البروتونات سالبة الشحنة',
    ],
    correctAnswer: 0,
    explanation:
      'قاس ج. ج. طومسون النسبة النوعية (e/m) فقط، فلما قاس ميليكان الشحنة e بدقة أمكن مباشرة حساب كتلة الإلكترون m ≈ 9.11 × 10⁻³¹ kg.',
  },
];

function shuffleIndices(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface Droplet3D {
  id: number;
  radiusM: number;
  radiusUm: number;
  massKg: number;
  numCharges: number;
  chargeC: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  color: string;
}

interface Millikan3DProps {
  voltage: number;
  isPlaying: boolean;
  isXRayOn: boolean;
  droplets: Droplet3D[];
  selectedDropletId: number;
  onSelectDroplet: (id: number) => void;
}

function MillikanChamber3D({
  voltage,
  isPlaying,
  isXRayOn,
  droplets,
  selectedDropletId,
  onSelectDroplet,
}: Millikan3DProps) {
  const dropletsRef = useRef<THREE.Group>(null);
  const electricField = voltage / PLATE_DISTANCE_M;

  useFrame((_, delta) => {
    if (!isPlaying) return;

    droplets.forEach((d) => {
      stepDropletPhysics(d, electricField, delta);
    });

    if (dropletsRef.current) {
      droplets.forEach((d, i) => {
        const mesh = dropletsRef.current?.children[i] as THREE.Mesh;
        if (mesh) {
          mesh.position.set(d.x, d.y, d.z);
        }
      });
    }
  });

  return (
    <group>
      {/* 3D Glass Cylindrical Chamber */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[3.2, 3.2, 4.4, 32, 1, true]} />
        <meshPhysicalMaterial
          color="#93c5fd"
          transmission={0.9}
          opacity={0.3}
          transparent
          roughness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* TOP CAPACITOR PLATE (+) */}
      <group position={[0, 1.85, 0]}>
        <mesh>
          <cylinderGeometry args={[3.0, 3.0, 0.25, 32]} />
          <meshStandardMaterial color={voltage > 0 ? '#ef4444' : '#475569'} metalness={0.9} roughness={0.2} />
        </mesh>
        <Html position={[0, 0.5, 0]} center>
          <div className="bg-slate-900/90 text-red-400 text-[10px] font-bold px-2 py-0.5 rounded border border-red-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            لوح علوي (+ موجب)
          </div>
        </Html>
      </group>

      {/* BOTTOM CAPACITOR PLATE (-) */}
      <group position={[0, -1.85, 0]}>
        <mesh>
          <cylinderGeometry args={[3.0, 3.0, 0.25, 32]} />
          <meshStandardMaterial color={voltage > 0 ? '#3b82f6' : '#475569'} metalness={0.9} roughness={0.2} />
        </mesh>
        <Html position={[0, -0.5, 0]} center>
          <div className="bg-slate-900/90 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            لوح سفلي (- سالب)
          </div>
        </Html>
      </group>

      {/* X-RAY TUBE */}
      <group position={[3.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.4, 0.55, 1.4, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
        </mesh>
        {isXRayOn && (
          <pointLight color="#a855f7" intensity={5} distance={6} decay={1.5} />
        )}
      </group>

      {/* X-Ray Ionizing Beam */}
      {isXRayOn && (
        <mesh position={[1.8, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[1.5, 3.2, 24, 1, true]} />
          <meshBasicMaterial color="#c084fc" opacity={0.35} transparent side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 3D OIL DROPLETS */}
      <group ref={dropletsRef}>
        {droplets.map((d) => {
          const isSelected = d.id === selectedDropletId;
          return (
            <mesh
              key={`drop-${d.id}`}
              position={[d.x, d.y, d.z]}
              onClick={() => onSelectDroplet(d.id)}
            >
              <sphereGeometry args={[isSelected ? 0.18 : 0.12, 16, 16]} />
              <meshStandardMaterial
                color={isSelected ? '#38bdf8' : d.color}
                emissive={isSelected ? '#0284c7' : '#000000'}
                emissiveIntensity={isSelected ? 0.6 : 0}
                roughness={0.1}
                metalness={0.3}
              />
              {isSelected && (
                <Html position={[0, 0.4, 0]} center>
                  <div className="bg-sky-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap pointer-events-none">
                    القطرة {d.id} ({d.numCharges}e)
                  </div>
                </Html>
              )}
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

// Realistic Millikan oil droplet radii (0.70–1.02 µm) so all 5 initial droplets
// AND every ionization state (1e..8e) balance cleanly within 0–4000 V (d = 16 mm)
const createInitialDroplets = (): Droplet3D[] => [
  { id: 1, radiusUm: 0.88, radiusM: 0.88e-6, massKg: getDropletVolume(0.88e-6) * OIL_DENSITY, numCharges: 3, chargeC: 3 * E_TRUE, x: 0, y: 0.2, z: 0, vy: 0, color: '#fbbf24' },
  { id: 2, radiusUm: 0.78, radiusM: 0.78e-6, massKg: getDropletVolume(0.78e-6) * OIL_DENSITY, numCharges: 2, chargeC: 2 * E_TRUE, x: -0.9, y: 0.6, z: 0.4, vy: 0, color: '#f59e0b' },
  { id: 3, radiusUm: 1.02, radiusM: 1.02e-6, massKg: getDropletVolume(1.02e-6) * OIL_DENSITY, numCharges: 5, chargeC: 5 * E_TRUE, x: 0.8, y: -0.4, z: -0.3, vy: 0, color: '#f97316' },
  { id: 4, radiusUm: 0.70, radiusM: 0.70e-6, massKg: getDropletVolume(0.70e-6) * OIL_DENSITY, numCharges: 1, chargeC: 1 * E_TRUE, x: 0.3, y: -0.8, z: 0.6, vy: 0, color: '#fbbf24' },
  { id: 5, radiusUm: 0.95, radiusM: 0.95e-6, massKg: getDropletVolume(0.95e-6) * OIL_DENSITY, numCharges: 4, chargeC: 4 * E_TRUE, x: -0.6, y: -0.1, z: -0.5, vy: 0, color: '#f59e0b' },
];

/** Lightweight interactive 2D SVG Millikan chamber (used as WebGL fallback and 2D mode). */
const MillikanChamber2D: React.FC<Millikan3DProps & { webglUnavailable?: boolean }> = ({
  voltage,
  isPlaying,
  isXRayOn,
  droplets,
  selectedDropletId,
  onSelectDroplet,
  webglUnavailable = false,
}) => {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    const electricField = voltage / PLATE_DISTANCE_M;
    const interval = setInterval(() => {
      droplets.forEach((d) => {
        stepDropletPhysics(d, electricField, 0.033);
      });
      setTick((t) => (t + 1) % 1000);
    }, 33);
    return () => clearInterval(interval);
  }, [voltage, isPlaying, droplets]);

  const mapX = (x: number) => 320 + x * 135;
  const mapY = (y: number) => 195 - y * 75;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 relative p-2">
      {webglUnavailable && (
        <div className="absolute top-3 left-3 right-3 sm:left-auto sm:right-3 z-10 px-3 py-1.5 rounded-lg bg-amber-950/90 border border-amber-500/40 text-amber-200 text-[11px] text-center">
          تم تفعيل العرض ثنائي الأبعاد الخفيف تلقائياً لعدم توفر WebGL على هذا الجهاز.
        </div>
      )}
      <svg viewBox="0 0 640 390" className="w-full h-full max-h-[420px]">
        {/* Chamber glass outline */}
        <rect x="95" y="42" width="450" height="306" rx="16" fill="#0f172a" stroke="#334155" strokeWidth="2" />

        {/* Electric field lines */}
        {voltage > 0 &&
          [160, 240, 320, 400, 480].map((fx) => (
            <line
              key={fx}
              x1={fx}
              y1="66"
              x2={fx}
              y2="324"
              stroke="#38bdf8"
              strokeWidth="1"
              strokeDasharray="5 5"
              opacity={Math.min(0.45, 0.12 + (voltage / MAX_VOLTAGE) * 0.35)}
            />
          ))}

        {/* Top Positive Plate (+) */}
        <rect x="115" y="48" width="410" height="16" rx="4" fill={voltage > 0 ? '#ef4444' : '#475569'} />
        <text x="320" y="36" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="bold">
          لوح علوي (+ موجب) • V = {voltage} V
        </text>

        {/* Bottom Negative Plate (-) */}
        <rect x="115" y="326" width="410" height="16" rx="4" fill={voltage > 0 ? '#3b82f6' : '#475569'} />
        <text x="320" y="362" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="bold">
          لوح سفلي (− سالب) • d = 16 mm
        </text>

        {/* X-Ray beam when active */}
        {isXRayOn && (
          <polygon points="565,195 140,120 140,270" fill="#a855f7" opacity="0.25" />
        )}

        {/* Droplets */}
        {droplets.map((d) => {
          const cx = mapX(d.x);
          const cy = mapY(d.y);
          const isSelected = d.id === selectedDropletId;
          return (
            <g key={d.id} onClick={() => onSelectDroplet(d.id)} className="cursor-pointer">
              {isSelected && (
                <circle cx={cx} cy={cy} r="18" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 10 : 7}
                fill={isSelected ? '#38bdf8' : d.color}
                stroke="#ffffff"
                strokeWidth={isSelected ? 1.5 : 0.6}
              />
              <text
                x={cx}
                y={cy - (isSelected ? 16 : 11)}
                textAnchor="middle"
                fill={isSelected ? '#7dd3fc' : '#fde68a'}
                fontSize={isSelected ? '11' : '9'}
                fontWeight="bold"
              >
                قطرة {d.id} ({d.numCharges}e)
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default function MillikanOilDropSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const webglSupported = useMemo(() => detectWebGL(), []);

  // States
  const [voltage, setVoltage] = useState<number>(INITIAL_VOLTAGE);
  const [isXRayOn, setIsXRayOn] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() => (webglSupported ? '3d' : '2d'));
  const [selectedDropletId, setSelectedDropletId] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [calculationLog, setCalculationLog] = useState<Array<{ id: number; radiusUm: number; vBalance: number; qExp: number; nEstimated: number; eCalculated: number }>>([]);

  // Missions
  const [mission1Completed, setMission1Completed] = useState<boolean>(false);
  const [mission2Completed, setMission2Completed] = useState<boolean>(false);
  const [mission3Completed, setMission3Completed] = useState<boolean>(false);

  // Quiz states (full 12-question ordered cycle with Next button & completion summary)
  const [quizOrder, setQuizOrder] = useState<number[]>(() =>
    Array.from({ length: MILLIKAN_QUIZ_BANK.length }, (_, i) => i)
  );
  const [questionStep, setQuestionStep] = useState<number>(0);
  const [optionOrder, setOptionOrder] = useState<number[]>(() =>
    shuffleIndices(MILLIKAN_QUIZ_BANK[0].options.length)
  );
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [isQuizComplete, setIsQuizComplete] = useState<boolean>(false);

  const [droplets, setDroplets] = useState<Droplet3D[]>(createInitialDroplets);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const selectedDroplet = useMemo(() => {
    return droplets.find((d) => d.id === selectedDropletId) || droplets[0];
  }, [droplets, selectedDropletId]);

  const exactBalanceVoltage = useMemo(
    () => getDropletBalanceVoltage(selectedDroplet.radiusM, selectedDroplet.chargeC),
    [selectedDroplet]
  );

  const balanceVoltage = Math.round(exactBalanceVoltage);

  // Force-based equilibrium check with physically appropriate relative tolerance (1.5%)
  const isBalanced = useMemo(() => {
    if (voltage <= 0) return false;
    const fgEffective = getDropletEffectiveWeight(selectedDroplet.radiusM);
    const fe = selectedDroplet.chargeC * (voltage / PLATE_DISTANCE_M);
    return Math.abs(fe - fgEffective) / fgEffective <= BALANCE_FORCE_TOLERANCE;
  }, [voltage, selectedDroplet]);

  useEffect(() => {
    // Mission 1: Balance any droplet
    if (isBalanced && !mission1Completed) {
      setMission1Completed(true);
      labSound.playSuccessChime();
    }
    // Mission 3: Record 3 balanced droplet readings
    if (calculationLog.length >= 3 && !mission3Completed) {
      setMission3Completed(true);
      labSound.playSuccessChime();
    }
  }, [isBalanced, calculationLog, mission1Completed, mission3Completed]);

  const handleXRayPulse = () => {
    setIsXRayOn(true);
    labSound.playElectricZap();
    if (!mission2Completed) {
      setMission2Completed(true);
    }
    setTimeout(() => setIsXRayOn(false), 1200);

    setDroplets((prev) =>
      prev.map((d) => {
        const deltaN = Math.floor(Math.random() * 3) - 1;
        const newN = Math.max(1, Math.min(8, d.numCharges + deltaN));
        return {
          ...d,
          numCharges: newN,
          chargeC: newN * E_TRUE,
        };
      })
    );
  };

  const handleRecordMeasurement = () => {
    if (!isBalanced) return;
    const safeVoltage = Math.max(voltage, 1);
    const effectiveWeight = getDropletEffectiveWeight(selectedDroplet.radiusM);
    const qExp = (effectiveWeight * PLATE_DISTANCE_M) / safeVoltage;
    const nEst = Math.max(1, Math.round(qExp / E_TRUE));
    const eCalc = qExp / nEst;

    setCalculationLog((prev) => [
      ...prev,
      {
        id: selectedDroplet.id,
        radiusUm: selectedDroplet.radiusUm,
        vBalance: voltage,
        qExp,
        nEstimated: nEst,
        eCalculated: eCalc,
      },
    ]);

    labSound.playSuccessChime();
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
  };

  const handleResetExperiment = () => {
    setVoltage(INITIAL_VOLTAGE);
    setDroplets(createInitialDroplets());
    setSelectedDropletId(1);
    setCalculationLog([]);
    setMission1Completed(false);
    setMission2Completed(false);
    setMission3Completed(false);
    setIsXRayOn(false);
    setIsPlaying(true);
    setCameraView('default');
    labSound.playGeigerClick();
  };

  const setCameraView = (view: 'default' | 'top' | 'microscope') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 0, 7.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 8.5, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'microscope') {
      controls.object.position.set(0, 0, 4.2);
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
    const headers = 'DropletID,Radius(um),BalanceVoltage(V),CalculatedCharge(C),NumCharges(n),Estimated_e(C)\n';
    const rows = calculationLog
      .map((l) => `${l.id},${l.radiusUm},${l.vBalance},${l.qExp.toExponential(3)},${l.nEstimated},${l.eCalculated.toExponential(3)}`)
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `millikan_oil_drop_measurements.csv`;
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

  const currentQuestion = MILLIKAN_QUIZ_BANK[quizOrder[questionStep]] ?? MILLIKAN_QUIZ_BANK[0];
  const isLastQuestion = questionStep === quizOrder.length - 1;
  const displayedOptions = useMemo(
    () => optionOrder.map((originalIdx) => currentQuestion.options[originalIdx]),
    [currentQuestion, optionOrder]
  );
  const displayedCorrectIndex = optionOrder.indexOf(currentQuestion.correctAnswer);

  const handleQuizSubmit = (selected: number) => {
    if (quizSubmitted || isQuizComplete) return;
    setQuizAnswer(selected);
    setQuizSubmitted(true);
    if (selected === displayedCorrectIndex) {
      setQuizScore((prev) => Math.min(MILLIKAN_QUIZ_BANK.length, prev + 1));
      labSound.playSuccessChime();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleNextQuestion = () => {
    if (!quizSubmitted) return;
    if (questionStep < quizOrder.length - 1) {
      const nextStep = questionStep + 1;
      const nextQ = MILLIKAN_QUIZ_BANK[quizOrder[nextStep]];
      setQuestionStep(nextStep);
      setOptionOrder(shuffleIndices(nextQ.options.length));
      setQuizAnswer(null);
      setQuizSubmitted(false);
      labSound.playGeigerClick();
    } else {
      setIsQuizComplete(true);
      if (quizScore >= Math.ceil(MILLIKAN_QUIZ_BANK.length * 0.75)) {
        labSound.playSuccessChime();
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      }
    }
  };

  const handleResetQuestions = () => {
    const newOrder = shuffleIndices(MILLIKAN_QUIZ_BANK.length);
    const firstQ = MILLIKAN_QUIZ_BANK[newOrder[0]];
    setQuizOrder(newOrder);
    setQuestionStep(0);
    setOptionOrder(shuffleIndices(firstQ.options.length));
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizScore(0);
    setIsQuizComplete(false);
    labSound.playGeigerClick();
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
              <div className="p-2.5 sm:p-3 bg-gradient-to-br from-amber-500 via-orange-500 to-amber-700 rounded-2xl shadow-lg shadow-amber-500/20 shrink-0">
                <Droplets className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-amber-600 via-orange-500 to-amber-700 dark:from-amber-300 dark:via-yellow-200 dark:to-orange-400 bg-clip-text text-transparent">
                  تجربة قطرة الزيت لميليكان وتكميم الشحنة (3D Pro)
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  موازنة قطرات الزيت في المجال الكهربائي واستنتاج شحنة الإلكترون الأساسية e = 1.602 × 10⁻¹⁹ C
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
              aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-500 dark:text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
              <span>{isMuted ? 'الصوت مكتوم' : 'الصوت'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode((m) => (m === '3d' ? '2d' : '3d'))}
              className="border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>{viewMode === '3d' ? 'عرض 2D خفيف' : 'عرض 3D'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportDataCSV}
              disabled={calculationLog.length === 0}
              className="border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              تصدير السجل (CSV)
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
              onClick={handleResetExperiment}
              className="border-border bg-card hover:bg-muted text-foreground text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 ml-1 text-rose-500 dark:text-rose-400" />
              إعادة التجربة
            </Button>
            {viewMode === '3d' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCameraView('default')}
                className="border-border bg-card hover:bg-muted text-foreground text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5 ml-1 text-sky-500 dark:text-sky-400" />
                إعادة الكاميرا
              </Button>
            )}
          </div>
        </div>

        {/* Live Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 mb-6">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">الجهد المطبق (V)</span>
              <p className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400 font-mono">{voltage} V</p>
              <span className="text-[10px] text-muted-foreground">جهد التوازن: {balanceVoltage} V</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">شدة المجال (E)</span>
              <p className="text-base sm:text-lg font-bold text-sky-600 dark:text-sky-400 font-mono">{(voltage / PLATE_DISTANCE_M).toFixed(0)} V/m</p>
              <span className="text-[10px] text-muted-foreground">d = 16 mm</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">نصف القطر (r)</span>
              <p className="text-base sm:text-lg font-bold text-foreground font-mono">{selectedDroplet.radiusUm} µm</p>
              <span className="text-[10px] text-muted-foreground">ميكرومتر</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">شحنة القطرة (q)</span>
              <p className="text-base sm:text-lg font-bold text-purple-600 dark:text-purple-400 font-mono">{(selectedDroplet.chargeC * 1e19).toFixed(2)} × 10⁻¹⁹ C</p>
              <span className="text-[10px] text-muted-foreground">{selectedDroplet.numCharges} شحنات ({selectedDroplet.numCharges}e)</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">حالة اتزان القطرة</span>
              <p className={`text-xs sm:text-sm font-bold mt-1 ${isBalanced ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {isBalanced ? '✓ متزنة تماماً (Fe = Fg)' : 'حركة غير متزنة'}
              </p>
              <span className="text-[10px] text-muted-foreground">{isBalanced ? 'جاهزة للتسجيل' : 'اضبط الجهد'}</span>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <span className="text-[11px] sm:text-xs text-muted-foreground">القياسات المسجلة</span>
              <p className="text-base sm:text-lg font-bold text-cyan-600 dark:text-cyan-400 font-mono">{calculationLog.length}</p>
              <span className="text-[10px] text-muted-foreground">في سجل التجارب</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 h-auto gap-1 w-full bg-muted/80 border border-border p-1 mb-6 rounded-xl">
            <TabsTrigger value="simulation" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>المجهر والمكثف 3D</span>
            </TabsTrigger>
            <TabsTrigger value="missions" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>المهام ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)</span>
            </TabsTrigger>
            <TabsTrigger value="logbook" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>سجل القياسات</span>
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center justify-center gap-1.5 text-xs py-2">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>النظرية والاشتقاق</span>
            </TabsTrigger>
            <TabsTrigger value="quiz" className="flex items-center justify-center gap-1.5 text-xs py-2 col-span-2 sm:col-span-1">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>اختبار الفهم</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas + 2D Fallback */}
              <div className="lg:col-span-2 space-y-3" ref={containerRef}>
                <Card className="bg-card border-border overflow-hidden shadow-xl relative">
                  <CardHeader className="py-3 px-4 bg-muted/40 border-b border-border flex flex-row items-center justify-between gap-2">
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-foreground">
                      <Droplets className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                      <span>غرفة قطرات الزيت ومجال ميليكان</span>
                    </CardTitle>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-400 bg-amber-500/10">
                        قطرة {selectedDroplet.id} مختارة
                      </Badge>
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                        className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground transition-all"
                        title="ملء الشاشة"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent data-preserve-dark className="p-0 h-[340px] sm:h-[420px] lg:h-[460px] bg-slate-950 relative">
                    {viewMode === '2d' ? (
                      <MillikanChamber2D
                        voltage={voltage}
                        isPlaying={isPlaying}
                        isXRayOn={isXRayOn}
                        droplets={droplets}
                        selectedDropletId={selectedDropletId}
                        onSelectDroplet={(id) => {
                          setSelectedDropletId(id);
                          labSound.playGeigerClick();
                        }}
                      />
                    ) : (
                      <SimQualityGate
                        fallback={
                          <MillikanChamber2D
                            voltage={voltage}
                            isPlaying={isPlaying}
                            isXRayOn={isXRayOn}
                            droplets={droplets}
                            selectedDropletId={selectedDropletId}
                            onSelectDroplet={(id) => {
                              setSelectedDropletId(id);
                              labSound.playGeigerClick();
                            }}
                            webglUnavailable
                          />
                        }
                      >
                        <Canvas camera={{ position: [0, 0, 7.5], fov: 45 }}>
                          <ambientLight intensity={0.7} />
                          <directionalLight position={[8, 10, 8]} intensity={1.2} />
                          <directionalLight position={[-8, -5, -8]} intensity={0.4} color="#f59e0b" />
                          <MillikanChamber3D
                            voltage={voltage}
                            isPlaying={isPlaying}
                            isXRayOn={isXRayOn}
                            droplets={droplets}
                            selectedDropletId={selectedDropletId}
                            onSelectDroplet={(id) => {
                              setSelectedDropletId(id);
                              labSound.playGeigerClick();
                            }}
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
                    )}

                    {/* Camera Angle Presets (3D only) */}
                    {viewMode === '3d' && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-800 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setCameraView('default')}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          المنظور العام
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraView('microscope')}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          المجهر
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

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-[11px] sm:text-xs text-slate-200 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>
                        {isBalanced
                          ? `أحسنت! قطرة ${selectedDroplet.id} متزنة تماماً عند ${voltage}V. اضغط على «تسجيل قراءة الاتزان» لحساب شحنتها.`
                          : voltage < balanceVoltage
                          ? `الجهد (${voltage}V) ضعيف؛ قوة الجاذبية للأسفل تفوق القوة الكهربائية. ارفع الجهد نحو ${balanceVoltage}V.`
                          : `الجهد (${voltage}V) مرتفع جداً؛ القوة الكهربائية تدفع القطرة للأعلى. خفّض الجهد نحو ${balanceVoltage}V.`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="py-3 px-4 border-b border-border">
                    <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                      لوحة موازنة وتأيين القطرة
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Droplet Selection */}
                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-2">اختر القطرة المستهدفة</label>
                      <div className="grid grid-cols-5 gap-1">
                        {droplets.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setSelectedDropletId(d.id);
                              labSound.playGeigerClick();
                            }}
                            className={`p-2 rounded-xl text-xs font-bold border transition-all text-center ${
                              selectedDropletId === d.id
                                ? 'bg-amber-500/20 border-amber-500 text-amber-700 dark:text-amber-300'
                                : 'bg-muted/50 border-border text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            قطرة {d.id}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Voltage Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-foreground">جهد المكثف (Voltage)</label>
                        <span className="text-xs font-mono text-amber-600 dark:text-amber-400 font-bold">{voltage} V</span>
                      </div>
                      <Slider
                        value={[voltage]}
                        min={0}
                        max={MAX_VOLTAGE}
                        step={1}
                        onValueChange={(val) => setVoltage(val[0])}
                        className="py-1"
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                        <span>0 V</span>
                        <span className="text-amber-600 dark:text-amber-400 font-bold">التوازن ≈ {balanceVoltage} V</span>
                        <span>{MAX_VOLTAGE} V</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 mt-2">
                        {[-50, -5, 5, 50].map((delta) => (
                          <Button
                            key={delta}
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setVoltage((v) => Math.max(0, Math.min(MAX_VOLTAGE, v + delta)))}
                            className="h-7 text-[11px] font-mono border-border"
                          >
                            {delta > 0 ? `+${delta}V` : `${delta}V`}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-2">
                      <Button
                        onClick={handleXRayPulse}
                        className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <Sparkles className="w-4 h-4" />
                        إطلاق ومضة أشعة سينية X-Ray (تأيين)
                      </Button>

                      <Button
                        disabled={!isBalanced}
                        onClick={handleRecordMeasurement}
                        className={`w-full font-bold text-xs flex items-center justify-center gap-2 ${
                          isBalanced
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-muted text-muted-foreground cursor-not-allowed'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        تسجيل قراءة الاتزان في السجل
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 shadow-sm space-y-6">
              <div>
                <CardTitle className="text-lg font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  مهام وتحديات الاكتشاف المعملي لميليكان (Lab Challenges)
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  أكمل هذه التحديات العملية داخل المختبر لاكتشاف شحنة الإلكترون وتكميم الكهرباء.
                </p>
              </div>

              <div className="space-y-4">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission1Completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                        المهمة 1: موازنة إحدى قطرات الزيت في الهواء (Fe = Fg)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        اختر أي قطرة واضبط منزلق الجهد بدقة حتى تتوقف القطرة عن الصعود أو الهبوط وتصبح متزنة تماماً.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission1Completed ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 shrink-0' : 'border-border text-muted-foreground shrink-0'}>
                      {mission1Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 2 */}
                <div className={`p-4 rounded-xl border transition-all ${mission2Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission2Completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                        المهمة 2: تأيين هواء الغرفة بواسطة الأشعة السينية (X-Ray Ionization)
                      </div>
                      <p className="text-xs text-muted-foreground">
                        اضغط على زر «إطلاق ومضة أشعة سينية» لمشاهدة اكتساب أو فقدان القطرة لإلكترونات وتغير عدد شحناتها.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission2Completed ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 shrink-0' : 'border-border text-muted-foreground shrink-0'}>
                      {mission2Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 3 */}
                <div className={`p-4 rounded-xl border transition-all ${mission3Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'bg-muted/40 border-border text-foreground'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 shrink-0 ${mission3Completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                        المهمة 3: تسجيل 3 قراءات اتزان مختلفة في السجل واستنتاج قيمة e
                      </div>
                      <p className="text-xs text-muted-foreground">
                        سجل 3 قطرات متزنة على الأقل في السجل المعملي ولاحظ كيف أن كل الشحنات هي مضاعفات صحيحة لـ 1.6 × 10⁻¹⁹ كولوم.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission3Completed ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 shrink-0' : 'border-border text-muted-foreground shrink-0'}>
                      {mission3Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 3: Logbook */}
          <TabsContent value="logbook" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                <CardTitle className="text-lg font-bold text-sky-600 dark:text-sky-300">سجل قياسات الشحنة واستنتاج شحنة الإلكترون e</CardTitle>
                {calculationLog.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExportDataCSV}
                    className="border-border text-xs flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    تصدير CSV
                  </Button>
                )}
              </div>
              {calculationLog.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  لم تقم بتسجيل أي قراءة بعد. قم بموازنة إحدى القطرات في المختبر واضغط على زر «تسجيل قراءة الاتزان».
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground bg-muted/50">
                        <th className="p-3">رقم القطرة</th>
                        <th className="p-3">نصف القطر (µm)</th>
                        <th className="p-3">جهد الاتزان V</th>
                        <th className="p-3">الشحنة المحسوبة q (C)</th>
                        <th className="p-3">عدد الشحنات n</th>
                        <th className="p-3">قيمة e المستنتجة (C)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calculationLog.map((log, idx) => (
                        <tr key={idx} className="border-b border-border/60 font-mono text-foreground">
                          <td className="p-3 text-amber-600 dark:text-amber-300 font-semibold">قطرة {log.id}</td>
                          <td className="p-3">{log.radiusUm}</td>
                          <td className="p-3">{log.vBalance} V</td>
                          <td className="p-3 text-purple-600 dark:text-purple-300">{(log.qExp * 1e19).toFixed(3)} × 10⁻¹⁹</td>
                          <td className="p-3 text-sky-600 dark:text-sky-300">{log.nEstimated}</td>
                          <td className="p-3 text-emerald-600 dark:text-emerald-400 font-bold">{(log.eCalculated * 1e19).toFixed(3)} × 10⁻¹⁹</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* TAB 4: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 space-y-4 text-muted-foreground leading-relaxed">
              <h3 className="text-xl font-bold text-amber-600 dark:text-amber-300">الأسس الفيزيائية لتجربة قطرة الزيت لروبرت ميليكان (1909)</h3>
              <p>
                نال الفيزيائي الأمريكي روبرت ميليكان جائزة نوبل في الفيزياء عام 1923 لقياسه الدقيق لشحنة الإلكترون وإثباته أن الشحنة الكهربائية كمية مكممة ومضاعف صحيح للشحنة الأساسية <strong className="text-foreground font-mono">e = 1.602 × 10⁻¹⁹ C</strong>.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-muted/50 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-sky-600 dark:text-sky-400">1. معادلة اتزان القطرة في المجال الكهربائي</h4>
                  <p className="text-sm font-mono text-amber-700 dark:text-amber-300" dir="ltr">Fe = Fg  ⟹  q · (V / d) = m · g</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-xl border border-border space-y-2">
                  <h4 className="font-bold text-sky-600 dark:text-sky-400">2. مبدأ تكميم الشحنة الكهربائية</h4>
                  <p className="text-sm font-mono text-amber-700 dark:text-amber-300" dir="ltr">q = n · e    (n = ±1, ±2, ±3, ...)</p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 5: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-card border-border p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5" />
                  اختبار فهم تجربة ميليكان
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="border-border text-muted-foreground bg-muted/60 text-xs">
                    السؤال {Math.min(questionStep + 1, MILLIKAN_QUIZ_BANK.length)} من {MILLIKAN_QUIZ_BANK.length}
                  </Badge>
                  <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs">
                    النقاط: {quizScore} / {MILLIKAN_QUIZ_BANK.length}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetQuestions}
                    className="border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${
                      isQuizComplete
                        ? 100
                        : ((questionStep + (quizSubmitted ? 1 : 0)) / MILLIKAN_QUIZ_BANK.length) * 100
                    }%`,
                  }}
                />
              </div>

              {!isQuizComplete ? (
                <div className="p-4 sm:p-5 bg-muted/40 rounded-xl border border-border space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-muted-foreground">
                      سؤال {questionStep + 1} من {MILLIKAN_QUIZ_BANK.length}
                    </span>
                    {isLastQuestion && (
                      <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10 text-[11px]">
                        السؤال الأخير
                      </Badge>
                    )}
                  </div>

                  <p className="font-semibold text-foreground leading-relaxed">
                    {currentQuestion.question}
                  </p>

                  <div className="space-y-2">
                    {displayedOptions.map((optionText, idx) => {
                      const isCorrect = idx === displayedCorrectIndex;
                      const isSelected = quizAnswer === idx;

                      return (
                        <button
                          key={`${currentQuestion.id}-${idx}`}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => handleQuizSubmit(idx)}
                          className={`w-full text-right p-3 rounded-xl border text-sm transition-all flex items-center justify-between gap-3 ${
                            quizSubmitted
                              ? isCorrect
                                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold'
                                : isSelected
                                ? 'bg-red-500/15 border-red-500 text-red-700 dark:text-red-300'
                                : 'bg-card border-border text-muted-foreground'
                              : 'bg-card border-border hover:bg-muted text-foreground cursor-pointer'
                          }`}
                        >
                          <span className="flex-1">{optionText}</span>
                          {quizSubmitted && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          {quizSubmitted && isSelected && !isCorrect && (
                            <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {quizSubmitted && (
                    <div className="space-y-3">
                      <div
                        className={`p-3 rounded-xl text-xs leading-relaxed border ${
                          quizAnswer === displayedCorrectIndex
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30'
                        }`}
                      >
                        {quizAnswer === displayedCorrectIndex ? (
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>إجابة صحيحة تماماً! {currentQuestion.explanation}</span>
                          </div>
                        ) : (
                          <span>إجابة غير صحيحة. {currentQuestion.explanation}</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          onClick={handleResetQuestions}
                          className="border-border text-xs flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          إعادة الدورة من البداية
                        </Button>
                        <Button
                          onClick={handleNextQuestion}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5"
                        >
                          <span>{isLastQuestion ? 'عرض النتيجة النهائية' : 'السؤال التالي'}</span>
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 bg-muted/40 rounded-xl border border-border text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <Trophy className="w-8 h-8 text-amber-500" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-lg font-extrabold text-foreground">
                      {quizScore === MILLIKAN_QUIZ_BANK.length
                        ? 'ممتاز! إتقان كامل لتجربة قطرة الزيت لميليكان!'
                        : quizScore >= Math.ceil(MILLIKAN_QUIZ_BANK.length * 0.75)
                        ? 'أداء متميز جداً في اختبار الفهم!'
                        : quizScore >= Math.ceil(MILLIKAN_QUIZ_BANK.length * 0.5)
                        ? 'أداء جيد، يمكنك إعادة الدورة لتحسين نتيجتك!'
                        : 'محاولة جيدة، راجع التجربة وأعد الاختبار لتثبيت المفاهيم!'}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      نتيجتك النهائية:{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400 font-mono">
                        {quizScore} / {MILLIKAN_QUIZ_BANK.length}
                      </strong>{' '}
                      ({Math.round((quizScore / MILLIKAN_QUIZ_BANK.length) * 100)}%)
                    </p>
                  </div>
                  <Button
                    onClick={handleResetQuestions}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    بدء دورة جديدة (إعادة الأسئلة)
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
