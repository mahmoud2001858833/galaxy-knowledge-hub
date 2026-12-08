import React, { useRef, useState, useMemo, Component, ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Play, Pause, RotateCcw, Zap } from 'lucide-react';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';

// Core Framework
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import CinematicCameraController, { CameraPreset } from '@/components/simulations/CinematicCameraController';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';

type WireType = 'straight' | 'loop' | 'solenoid' | 'motor';

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const ElectromagnetismFallback2D: React.FC<{
  wireType: WireType;
  current: number;
  currentDirection: 1 | -1;
  showFieldLines: boolean;
  showCompass: boolean;
  fieldMicroTesla: number;
  motorRPM: number;
}> = ({ wireType, current, currentDirection, showFieldLines, showCompass, fieldMicroTesla, motorRPM }) => {
  const dirArrow = currentDirection === 1 ? '↑' : '↓';
  const fieldDirLabel = currentDirection === 1 ? 'عكس عقارب الساعة ↺' : 'مع عقارب الساعة ↻';

  return (
    <div
      dir="rtl"
      data-preserve-dark
      className="w-full h-full flex flex-col justify-between bg-slate-950 p-4 gap-3 overflow-y-auto"
    >
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 leading-relaxed">
        العرض ثلاثي الأبعاد (WebGL) غير متاح حالياً على هذا الجهاز؛ تم تفعيل المخطط التفاعلي ثنائي الأبعاد مع استمرار جميع الحسابات والتحديات.
      </div>

      <svg
        viewBox="0 0 600 260"
        className="w-full flex-1 min-h-[210px] rounded-xl border border-slate-800 bg-slate-900/80"
        role="img"
        aria-label="مخطط تفاعلي ثنائي الأبعاد للكهرومغناطيسية"
      >
        {wireType === 'straight' && (
          <g>
            {showFieldLines &&
              [50, 85, 120].map((r, i) => (
                <ellipse
                  key={i}
                  cx="300"
                  cy="130"
                  rx={r * 1.35}
                  ry={r * 0.45}
                  fill="none"
                  stroke="#c084fc"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  opacity={0.75}
                />
              ))}
            <line x1="300" y1="24" x2="300" y2="236" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            {showCompass && (
              <g transform="translate(415, 130)">
                <circle cx="0" cy="0" r="16" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
                <line x1="0" y1={currentDirection === 1 ? -11 : 11} x2="0" y2="0" stroke="#ef4444" strokeWidth="3" />
                <line x1="0" y1={currentDirection === 1 ? 11 : -11} x2="0" y2="0" stroke="#cbd5e1" strokeWidth="3" />
              </g>
            )}
            <text x="300" y="250" fill="#fde047" fontSize="12" fontWeight="bold" textAnchor="middle">
              سلك مستقيم: {dirArrow} I = {current.toFixed(1)} A • اتجاه المجال: {fieldDirLabel}
            </text>
          </g>
        )}

        {wireType === 'loop' && (
          <g>
            {showFieldLines && (
              <>
                <line x1="300" y1="25" x2="300" y2="235" stroke="#a855f7" strokeWidth="3.5" strokeDasharray="6 3" />
                <ellipse cx="205" cy="130" rx="55" ry="70" fill="none" stroke="#c084fc" strokeWidth="2" opacity="0.6" />
                <ellipse cx="395" cy="130" rx="55" ry="70" fill="none" stroke="#c084fc" strokeWidth="2" opacity="0.6" />
              </>
            )}
            <ellipse cx="300" cy="130" rx="95" ry="34" fill="none" stroke="#f59e0b" strokeWidth="8" />
            <text x="300" y="250" fill="#fde047" fontSize="12" fontWeight="bold" textAnchor="middle">
              ملف دائري: B = {fieldMicroTesla.toFixed(1)} μT عند المركز
            </text>
          </g>
        )}

        {wireType === 'solenoid' && (
          <g>
            <rect x="150" y="102" width="300" height="56" rx="10" fill="#475569" />
            {Array.from({ length: 12 }, (_, i) => (
              <ellipse
                key={i}
                cx={170 + i * 24}
                cy="130"
                rx="8"
                ry="38"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="4"
              />
            ))}
            {showFieldLines &&
              [115, 130, 145].map((y, idx) => (
                <line key={idx} x1="90" y1={y} x2="510" y2={y} stroke="#c084fc" strokeWidth="2.5" strokeDasharray="7 4" />
              ))}
            <text x="300" y="245" fill="#fde047" fontSize="12" fontWeight="bold" textAnchor="middle">
              سولينويد بنواة حديد: B = {fieldMicroTesla.toFixed(1)} μT • التيار {current.toFixed(1)} A
            </text>
          </g>
        )}

        {wireType === 'motor' && (
          <g>
            <rect x="90" y="75" width="70" height="110" rx="10" fill="#dc2626" />
            <text x="125" y="135" fill="#fff" fontSize="18" fontWeight="bold" textAnchor="middle">N</text>
            <rect x="440" y="75" width="70" height="110" rx="10" fill="#2563eb" />
            <text x="475" y="135" fill="#fff" fontSize="18" fontWeight="bold" textAnchor="middle">S</text>
            {showFieldLines &&
              [95, 130, 165].map((y, idx) => (
                <line key={idx} x1="165" y1={y} x2="435" y2={y} stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 4" opacity="0.7" />
              ))}
            <rect x="250" y="88" width="100" height="84" rx="8" fill="none" stroke="#f59e0b" strokeWidth="6" />
            <text x="300" y="245" fill="#fde047" fontSize="12" fontWeight="bold" textAnchor="middle">
              محرك لورنتز DC: {motorRPM} RPM • الاتجاه {currentDirection === 1 ? 'موجب ↻' : 'معكوس ↺'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

// 3D Magnetic Field and Conductor Engine
const ElectromagnetismEngine3D: React.FC<{
  wireType: WireType;
  current: number;
  currentDirection: 1 | -1;
  showFieldLines: boolean;
  showCompass: boolean;
  isPlaying: boolean;
  resetToken: number;
}> = ({ wireType, current, currentDirection, showFieldLines, showCompass, isPlaying, resetToken }) => {
  const motorRotorRef = useRef<THREE.Group>(null);
  const particleGroupRef = useRef<THREE.Group>(null);

  React.useEffect(() => {
    if (motorRotorRef.current) {
      motorRotorRef.current.rotation.set(0, 0, 0);
    }
    if (particleGroupRef.current) {
      particleGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [resetToken, wireType]);

  // Rotate motor armature and animate field circulation respecting current direction (Right-Hand Rule)
  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    if (motorRotorRef.current && isPlaying && wireType === 'motor') {
      const motorRPM = current * 60;
      motorRotorRef.current.rotation.y += clampedDelta * (motorRPM / 60) * Math.PI * 2 * currentDirection;
    }
    if (particleGroupRef.current && isPlaying) {
      particleGroupRef.current.rotation.y += clampedDelta * (current * 0.4) * currentDirection;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Wooden / Slate Workbench Plate */}
      <mesh position={[0, -2.2, 0]}>
        <boxGeometry args={[10, 0.3, 8]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.7} metalness={0.2} />
      </mesh>

      {/* MODE 1: STRAIGHT CONDUCTOR WIRE */}
      {wireType === 'straight' && (
        <group position={[0, 0, 0]}>
          {/* Vertical Heavy Copper Rod */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 4.4, 32]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Terminal Caps */}
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.2, 24]} />
            <meshStandardMaterial color="#ef4444" metalness={0.8} />
          </mesh>
          <mesh position={[0, -2.1, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.2, 24]} />
            <meshStandardMaterial color="#3b82f6" metalness={0.8} />
          </mesh>

          {/* Current Direction Arrow */}
          <Html position={[0.4, 1.2, 0]} center distanceFactor={10}>
            <div className="bg-amber-950/80 text-amber-300 font-mono text-[10px] px-2 py-0.5 rounded border border-amber-500/50 flex items-center gap-1 whitespace-nowrap">
              <span>{currentDirection === 1 ? '↑' : '↓'} التيار I = {current.toFixed(1)}A</span>
            </div>
          </Html>

          {/* Concentric Magnetic Field Rings (Biot-Savart Law) */}
          {showFieldLines && (
            <group ref={particleGroupRef}>
              {[0.9, 1.6, 2.3, 3.0].map((radius, idx) => (
                <group key={`field-ring-${idx}`}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[radius, 0.025, 16, 64]} />
                    <meshStandardMaterial
                      color="#c084fc"
                      emissive="#9333ea"
                      emissiveIntensity={Math.max(0.4, (current / 10) * 1.5)}
                      transparent
                      opacity={0.75}
                    />
                  </mesh>

                  {/* Compass Needles Orbiting on the Field Line */}
                  {showCompass && (
                    <group
                      position={[
                        radius * Math.cos((idx * Math.PI) / 2),
                        0,
                        radius * Math.sin((idx * Math.PI) / 2),
                      ]}
                      rotation={[0, -(idx * Math.PI) / 2 - Math.PI / 2, 0]}
                    >
                      {/* Compass dial base */}
                      <mesh position={[0, -0.05, 0]}>
                        <cylinderGeometry args={[0.22, 0.22, 0.05, 24]} />
                        <meshStandardMaterial color="#0f172a" />
                      </mesh>
                      {/* North Needle (Red) */}
                      <mesh position={[0.1, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
                        <coneGeometry args={[0.06, 0.2, 8]} />
                        <meshStandardMaterial color="#ef4444" />
                      </mesh>
                      {/* South Needle (Silver) */}
                      <mesh position={[-0.1, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <coneGeometry args={[0.06, 0.2, 8]} />
                        <meshStandardMaterial color="#cbd5e1" />
                      </mesh>
                    </group>
                  )}
                </group>
              ))}
            </group>
          )}
        </group>
      )}

      {/* MODE 2: CIRCULAR WIRE LOOP */}
      {wireType === 'loop' && (
        <group position={[0, 0, 0]}>
          {/* Circular Copper Ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.8, 0.09, 24, 64]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Center Magnetic Dipole Flux Beam */}
          {showFieldLines && (
            <group>
              <mesh position={[0, 0, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 4.0, 16]} />
                <meshStandardMaterial color="#a855f7" emissive="#9333ea" emissiveIntensity={1.2} />
              </mesh>
              {/* Looping field return curves */}
              {[-1.2, 1.2].map((ox) => (
                <mesh key={`loop-curve-${ox}`} position={[ox * 1.8, 0, 0]} rotation={[0, 0, ox > 0 ? 0.3 : -0.3]}>
                  <torusGeometry args={[1.5, 0.03, 16, 48, Math.PI]} />
                  <meshStandardMaterial color="#a855f7" transparent opacity={0.6} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {/* MODE 3: SOLENOID ELECTROMAGNET WITH FERROMAGNETIC CORE */}
      {wireType === 'solenoid' && (
        <group position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          {/* Soft Iron Core Cylinder */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 4.2, 32]} />
            <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.3} />
          </mesh>

          {/* Solenoid Copper Helix Turns (wrapped horizontally around the core) */}
          {Array.from({ length: 18 }, (_, i) => {
            const py = -1.8 + i * 0.21;
            return (
              <mesh key={`solenoid-turn-${i}`} position={[0, py, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.55, 0.06, 16, 32]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
              </mesh>
            );
          })}

          {/* Internal Dense Magnetic Flux Lines */}
          {showFieldLines && (
            <group>
              {[-0.2, 0, 0.2].map((xOffset, idx) => (
                <mesh key={`flux-${idx}`} position={[xOffset, 0, 0]}>
                  <cylinderGeometry args={[0.04, 0.04, 5.5, 16]} />
                  <meshStandardMaterial
                    color="#c084fc"
                    emissive="#a855f7"
                    emissiveIntensity={Math.min(2.5, (current / 5) * 2)}
                  />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {/* MODE 4: DC ELECTRIC MOTOR & LORENTZ TORQUE */}
      {wireType === 'motor' && (
        <group position={[0, 0, 0]}>
          {/* Permanent Stator Magnets */}
          {/* North Pole (Red) */}
          <mesh position={[-2.4, 0, 0]}>
            <boxGeometry args={[1.0, 1.8, 2.5]} />
            <meshStandardMaterial color="#dc2626" metalness={0.3} roughness={0.4} />
          </mesh>
          <Html position={[-2.4, 1.2, 0]} center distanceFactor={10}>
            <div className="bg-red-950 text-red-200 font-bold px-1.5 py-0.5 rounded text-xs border border-red-500">
              قطب شمالي (N)
            </div>
          </Html>

          {/* South Pole (Blue) */}
          <mesh position={[2.4, 0, 0]}>
            <boxGeometry args={[1.0, 1.8, 2.5]} />
            <meshStandardMaterial color="#2563eb" metalness={0.3} roughness={0.4} />
          </mesh>
          <Html position={[2.4, 1.2, 0]} center distanceFactor={10}>
            <div className="bg-blue-950 text-blue-200 font-bold px-1.5 py-0.5 rounded text-xs border border-blue-500">
              قطب جنوبي (S)
            </div>
          </Html>

          {/* Stator Uniform Magnetic Field Lines (N -> S) */}
          {showFieldLines && (
            <group>
              {[-0.6, 0, 0.6].map((zy, idx) => (
                <mesh key={`stator-field-${idx}`} position={[0, zy * 0.8, zy * 0.8]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.02, 0.02, 3.8, 12]} />
                  <meshBasicMaterial color="#38bdf8" transparent opacity={0.4} />
                </mesh>
              ))}
            </group>
          )}

          {/* Rotating Rotor Armature Coil on Axle */}
          <group ref={motorRotorRef}>
            {/* Central Steel Shaft */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 3.5, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} />
            </mesh>
            {/* Rectangular Copper Coil Loop */}
            <mesh position={[0.9, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 2.2, 16]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.9} />
            </mesh>
            <mesh position={[-0.9, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 2.2, 16]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.9} />
            </mesh>
            <mesh position={[0, 1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 1.8, 16]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.9} />
            </mesh>
            <mesh position={[0, -1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 1.8, 16]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.9} />
            </mesh>

            {/* Split-ring Commutator */}
            <mesh position={[0, -1.4, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.3, 16]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.8} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};

export const ElectromagnetismLabSimulation: React.FC = () => {
  const [wireType, setWireType] = useState<WireType>('straight');
  const [current, setCurrent] = useState(5.0); // Amperes
  const [currentDirection, setCurrentDirection] = useState<1 | -1>(1);
  const [showFieldLines, setShowFieldLines] = useState(true);
  const [showCompass, setShowCompass] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [resetToken, setResetToken] = useState(0);
  const [webglLost, setWebglLost] = useState(false);

  const handleFullReset = () => {
    setCurrent(5.0);
    setCurrentDirection(1);
    setShowFieldLines(true);
    setShowCompass(true);
    setIsPlaying(true);
    setCameraPreset('overview');
    setResetToken((prev) => prev + 1);
  };

  const wireTypeLabel: Record<WireType, string> = {
    straight: 'سلك مستقيم',
    loop: 'ملف دائري',
    solenoid: 'سولينويد',
    motor: 'محرك كهربائي',
  };

  // Physical calculations:
  // mu0 = 4*pi*1e-7 T*m/A
  // Straight wire at r = 5 cm: B = (mu0 * I) / (2 * pi * r) = (2e-7 * I) / 0.05 = 4e-6 * I T = 4 * I microTesla
  const fieldAt5cmMicroTesla = useMemo(() => {
    switch (wireType) {
      case 'straight':
        return current * 4.0; // microTesla
      case 'loop':
        return current * 12.57; // microTesla at center (R = 5 cm)
      case 'solenoid':
        return current * 45.0; // microTesla inside (n = 1000 turns/m)
      case 'motor':
        return current * 15.0; // Torque coefficient proxy
    }
  }, [wireType, current]);

  // Motor RPM calculation
  const motorRPM = useMemo(() => {
    return Math.round(current * 60);
  }, [current]);

  // CyberLab HUD Metrics
  const hudMetrics = useMemo(() => {
    return [
      {
        id: 'current',
        label: 'شدة التيار الكهربائي (I)',
        value: current,
        unit: 'A',
        status: current > 8 ? ('warning' as const) : ('normal' as const),
        min: 0.5,
        max: 10,
      },
      {
        id: 'mag_field',
        label: 'شدة المجال المغناطيسي (B)',
        value: Number(fieldAt5cmMicroTesla.toFixed(1)),
        unit: 'μT',
        status: 'normal' as const,
        min: 1,
        max: 500,
      },
      {
        id: 'rpm',
        label: wireType === 'motor' ? 'سرعة دوران المحرك' : 'عزم ثنائي القطب',
        value: wireType === 'motor' ? motorRPM : Number((current * 0.18).toFixed(2)),
        unit: wireType === 'motor' ? 'RPM' : 'A·m²',
        status: 'normal' as const,
        min: 0,
        max: 600,
      },
      {
        id: 'permeability',
        label: 'نفاذية الفراغ المغناطيسية (μ₀)',
        value: 1.256,
        unit: 'μH/m',
        status: 'normal' as const,
        min: 1.2,
        max: 1.3,
      },
    ];
  }, [current, fieldAt5cmMicroTesla, wireType, motorRPM]);

  // Gamified Challenges
  const challenges: Challenge[] = useMemo(() => {
    return [
      {
        id: 'biot_savart_high',
        title: 'توليد مجال كهرومغناطيسي قوي (بيو-سافار)',
        description: 'في وضع السلك المستقيم، ارفع التيار الكهربائي إلى 8.0A أو أكثر لمشاهدة الانحراف الحاد لإبر البوصلات.',
        targetMetric: 'شدة التيار الكهربائي (I)',
        targetValue: 8.5,
        unit: 'A',
        currentValue: wireType === 'straight' ? current : 0,
        holdTimeRequired: 3,
        tolerance: 1.0,
        isCompleted: false,
        hint: 'اختر السلك المستقيم وارفع التيار إلى أكثر من 8A.',
      },
      {
        id: 'solenoid_flux',
        title: 'مضاعفة التدفق داخل السولينويد',
        description: 'انتقل لوضع السولينويد واضبط التيار لإنتاج كثافة تدفق تتجاوز 300 μTesla داخل النواة الحديدية.',
        targetMetric: 'شدة المجال المغناطيسي (B)',
        targetValue: 315,
        unit: 'μT',
        currentValue: wireType === 'solenoid' ? fieldAt5cmMicroTesla : 0,
        holdTimeRequired: 3,
        tolerance: 50,
        isCompleted: false,
        hint: 'اختر السولينويد وارفع شدة التيار إلى 7A أو أكثر.',
      },
      {
        id: 'lorentz_motor_speed',
        title: 'تسريع محرك لورنتز الكهربائي',
        description: 'انتقل إلى محرك التيار المستمر DC واجعل سرعة الدوران تتجاوز 400 RPM بتطبيق عزم لورنتز فائق.',
        targetMetric: 'سرعة دوران المحرك',
        targetValue: 420,
        unit: 'RPM',
        currentValue: wireType === 'motor' ? motorRPM : 0,
        holdTimeRequired: 2,
        tolerance: 50,
        isCompleted: false,
        hint: 'اختر وضع المحرك الكهربائي وارفع التيار فوق 7A.',
      },
    ];
  }, [wireType, current, fieldAt5cmMicroTesla, motorRPM]);

  const quizQuestions = [
    {
      question: 'وفق قاعدة اليد اليمنى، إذا كان الإبهام يشير إلى اتجاه التيار في سلك مستقيم، فإلى ماذا تشير الأصابع المنحنية؟',
      options: [
        'اتجاه القوة الكهربائية',
        'اتجاه دوائر خطوط المجال المغناطيسي حول السلك',
        'اتجاه حركة الإلكترونات الحقيقية',
        'اتجاه الحرارة المتولدة',
      ],
      correctIndex: 1,
      explanation: 'قاعدة اليد اليمنى تنص على أن دوران الأصابع حول السلك يحدد اتجاه خطوط المجال المغناطيسي الحلقية.',
    },
    {
      question: 'لماذا يعتبر المجال المغناطيسي داخل السولينويد (الملف الحلزوني) منتظماً وقوياً جداً؟',
      options: [
        'لأنه لا يحتوي على أسلاك',
        'بسبب تراكم وتراكب المجالات الناتجة عن جميع الحلقات المتوازية في اتجاه محوري واحد موحد',
        'بسبب انعدام مقاومة النحاس',
        'لأنه يعمل في الفراغ فقط',
      ],
      correctIndex: 1,
      explanation: 'تتحد مجالات الحلقات الفردية داخل الملف لتعطي مجالاً خطياً منتظماً موازياً للمحور بقيمة B = μ₀ n I.',
    },
    {
      question: 'ما هو المبدأ الفيزيائي الذي يرتكز عليه دوران المحرك الكهربائي (DC Motor)؟',
      options: [
        'قوة كولوم الكهروستاتيكية الساكنة فقط',
        'قوة لورنتز المغناطيسية (F = I L × B) المؤثرة على جانبي الملف المتعاكسين بالتيار مولدة عزم ازدواج',
        'التمدد الحراري للأسلاك',
        'تأثير الجاذبية الأرضية',
      ],
      correctIndex: 1,
      explanation: 'التيار يسري في اتجاهين متعاكسين على ضلعي الملف، مما ينتج قوتين مغناطيسيتين متعاكستين تشكلان عزم ازدواج (Torque) يدير العمود.',
    },
    {
      question: 'ما هي وحدة قياس شدة المجال المغناطيسي (كثافة التدفق المغناطيسي B) في النظام الدولي للوحدات (SI)؟',
      options: [
        'التسلا (Tesla - T)',
        'الأمبير (Ampere - A)',
        'الأوم (Ohm - Ω)',
        'الفولت (Volt - V)',
      ],
      correctIndex: 0,
      explanation: 'تُقاس كثافة التدفق المغناطيسي (B) بوحدة التسلا (T)، وتُستخدم أجزاء منها مثل الميكروتسلا (μT) لقياس المجالات الضعيفة.',
    },
    {
      question: 'ماذا أثبتت تجربة العالم هانز كريستيان أورستد عام 1820 عند تقريب بوصلة من سلك يمر فيه تيار كهربائي؟',
      options: [
        'أن المغناطيس يولّد حرارة فقط في الأسلاك',
        'أن الشحنات الساكنة تنحرف نحو القطب الشمالي',
        'أن التيار الكهربائي يولّد مجالاً مغناطيسياً حول الموصل',
        'أن البوصلة تتأثر بالجاذبية الأرضية فقط',
      ],
      correctIndex: 2,
      explanation: 'لاحظ أورستد انحراف إبرة البوصلة فور مرور التيار الكهربائي في السلك، مما أثبت وجود علاقة مباشرة بين الكهرباء والمغناطيسية.',
    },
    {
      question: 'أي العبارات التالية تصف بشكل صحيح خصائص خطوط المجال المغناطيسي؟',
      options: [
        'تتقاطع عند الأقطاب المغناطيسية القوية',
        'تشكل مسارات مغلقة لا تتقاطع أبداً وتزداد كثافتها حيث يقوى المجال',
        'تبدأ من القطب الجنوبي وتنتهي عند القطب الشمالي خارج المغناطيس',
        'خطوط مستقيمة متوازية في جميع الحالات دائماً',
      ],
      correctIndex: 1,
      explanation: 'خطوط المجال المغناطيسي مغلقة دائماً ولا تتقاطع لأن للمجال اتجاهاً واحداً عند كل نقطة، وتدل كثافتها على شدة المجال.',
    },
    {
      question: 'كيف يكون اتجاه خطوط المجال المغناطيسي خارج قضيب مغناطيسي أو بين قطبي مغناطيس المحرك؟',
      options: [
        'من القطب الجنوبي (S) إلى القطب الشمالي (N)',
        'عمودياً على القطبين نحو الخارج فقط',
        'في اتجاه عشوائي يتغير باستمرار',
        'من القطب الشمالي (N) إلى القطب الجنوبي (S)',
      ],
      correctIndex: 3,
      explanation: 'تخرج خطوط المجال المغناطيسي من القطب الشمالي (N) وتدخل في القطب الجنوبي (S) خارج المغناطيس، وتكمل مسارها المغلق داخله من الجنوبي إلى الشمالي.',
    },
    {
      question: 'وفق العلاقة B = (μ₀ × I) / (2π × r) لسلك مستقيم طويل، ماذا يحدث لشدة المجال المغناطيسي عند مضاعفة البعد (r) عن السلك مع ثبات التيار؟',
      options: [
        'تقل إلى النصف',
        'تتضاعف مرتين',
        'تقل إلى الربع',
        'تبقى ثابتة لا تتغير',
      ],
      correctIndex: 0,
      explanation: 'تتناسب شدة المجال المغناطيسي حول سلك مستقيم عكسياً مع المسافة العمودية (r)، لذا فإن مضاعفة المسافة تقلل الشدة إلى النصف.',
    },
    {
      question: 'إذا زادت شدة التيار الكهربائي (I) المار في سلك مستقيم إلى ثلاثة أضعاف قيمتها عند نفس المسافة، فكيف تتغير شدة المجال المغناطيسي؟',
      options: [
        'تقل إلى الثلث',
        'تبقى كما هي',
        'تزداد إلى ثلاثة أضعاف قيمتها',
        'تزداد إلى تسعة أضعاف قيمتها',
      ],
      correctIndex: 2,
      explanation: 'تتناسب شدة المجال المغناطيسي طردياً مع شدة التيار الكهربائي (B ∝ I)، فعند مضاعفة التيار ثلاث مرات تزداد شدة المجال ثلاث مرات.',
    },
    {
      question: 'ماذا يحدث لاتجاه خطوط المجال المغناطيسي الدائرية حول سلك مستقيم إذا عُكس اتجاه التيار الكهربائي المار فيه؟',
      options: [
        'يتلاشى المجال المغناطيسي تماماً',
        'ينعكس اتجاه خطوط المجال المغناطيسي (من مع عقارب الساعة إلى عكسها أو بالعكس)',
        'تتحول الخطوط الدائرية إلى خطوط مستقيمة موازية للسلك',
        'لا يتأثر اتجاه خطوط المجال المغناطيسي',
      ],
      correctIndex: 1,
      explanation: 'بتطبيق قاعدة اليد اليمنى، يؤدي عكس اتجاه الإبهام (التيار) إلى انعكاس اتجاه دوران الأصابع (خطوط المجال المغناطيسي) مباشرة.',
    },
    {
      question: 'إذا مر تيار كهربائي نحو الأعلى في سلك مستقيم رأسي، فكيف يظهر اتجاه خطوط المجال المغناطيسي عند النظر إليه من الأعلى؟',
      options: [
        'في اتجاه عقارب الساعة',
        'بشكل شعاعي خارجاً من السلك',
        'موازياً للسلك نحو الأسفل',
        'عكس اتجاه عقارب الساعة',
      ],
      correctIndex: 3,
      explanation: 'عند توجيه إبهام اليد اليمنى نحو الأعلى (اتجاه التيار)، تلتف الأصابع عكس اتجاه عقارب الساعة عند النظر من الأعلى.',
    },
    {
      question: 'عند تطبيق قاعدة اليد اليمنى على ملف دائري أو حلزوني (سولينويد)، إذا أشارت الأصابع المنحنية إلى اتجاه التيار في اللفات، فإلى ماذا يشير الإبهام؟',
      options: [
        'اتجاه القطب الشمالي (N) للمجال المغناطيسي الناتج',
        'اتجاه القطب الجنوبي (S) فقط',
        'اتجاه حركة الإلكترونات الحرة',
        'مقدار مقاومة السلك الكهربائية',
      ],
      correctIndex: 0,
      explanation: 'في الملف الدائري والحلزوني، عند لف أصابع اليد اليمنى مع اتجاه التيار في اللفات، يشير الإبهام إلى اتجاه المجال المغناطيسي داخل الملف أي نحو القطب الشمالي (N).',
    },
    {
      question: 'لماذا تُوضع نواة من الحديد المطاوع داخل الملف الحلزوني (السولينويد) في المغانط الكهربائية؟',
      options: [
        'لتقليل شدة التيار الكهربائي المار في الملف',
        'لزيادة شدة المجال المغناطيسي بشكل كبير بسبب النفاذية المغناطيسية العالية للحديد',
        'لمنع تكوّن قطبين مغناطيسيين للملف',
        'لعزل الملف كهربائياً عن الهواء المحيط',
      ],
      correctIndex: 1,
      explanation: 'يتميز الحديد المطاوع بنفاذية مغناطيسية عالية جداً، فتصطف مجالاته المغناطيسية مع مجال الملف مما يضاعف كثافة التدفق المغناطيسي مئات المرات.',
    },
    {
      question: 'وفق قانون مجال السولينويد B = μ₀ × n × I، ماذا يمثل الرمز (n) في هذه العلاقة؟',
      options: [
        'العدد الكلي للإلكترونات في السلك',
        'طول السلك النحاسي بالمتر',
        'عدد اللفات في وحدة الطول (لفة لكل متر)',
        'مساحة مقطع الملف الحلزوني',
      ],
      correctIndex: 2,
      explanation: 'يمثل الرمز (n) كثافة اللفات، أي عدد اللفات مقسوماً على طول الملف (n = N / L)، وكلما زادت كثافة اللفات ازدادت شدة المجال.',
    },
    {
      question: 'ما الوظيفة الأساسية للمبدّل ذي الحلقتين النصفيتين (Split-ring Commutator) في محرك التيار المستمر (DC)؟',
      options: [
        'تخزين الطاقة الكهربائية كبطارية احتياطية',
        'تبريد الملف النحاسي أثناء الدوران السريع',
        'إيقاف التيار الكهربائي نهائياً بعد نصف دورة',
        'عكس اتجاه التيار في الملف كل نصف دورة ليواصل الدوران في الاتجاه نفسه',
      ],
      correctIndex: 3,
      explanation: 'يعكس المبدّل اتجاه التيار في ضلعي الملف كل نصف دورة، مما يحافظ على اتجاه عزم الازدواج المغناطيسي ويضمن استمرار الدوران في اتجاه واحد.',
    },
    {
      question: 'وفق قانون قوة لورنتز المغناطيسية F = |q| v B sin(θ)، متى تنعدم القوة المغناطيسية المؤثرة على جسيم مشحون متحرك داخل مجال مغناطيسي؟',
      options: [
        'عندما يتحرك الجسيم عمودياً على خطوط المجال المغناطيسي (θ = 90°)',
        'عندما يتحرك الجسيم موازياً لخطوط المجال المغناطيسي (θ = 0° أو 180°)',
        'عندما تزداد سرعة الجسيم إلى الضعف',
        'عندما تكون الشحنة سالبة',
      ],
      correctIndex: 1,
      explanation: 'لأن sin(0°) = sin(180°) = 0، تنعدم القوة المغناطيسية تماماً عندما تكون سرعة الجسيم موازية لاتجاه المجال المغناطيسي.',
    },
    {
      question: 'كيف يتأثر اتجاه القوة المغناطيسية F = q(v × B) إذا استبدلنا شحنة موجبة بشحنة سالبة تتحرك بنفس السرعة والاتجاه في نفس المجال؟',
      options: [
        'يبقى اتجاه القوة كما هو دون تغيير',
        'ينعكس اتجاه القوة المغناطيسية تماماً (180°)',
        'تصبح القوة موازية لمتجه السرعة',
        'تتضاعف القوة دون تغير اتجاهها',
      ],
      correctIndex: 1,
      explanation: 'إشارة الشحنة السالبة تعكس ناتج الضرب الاتجاهي q(v × B)، فيكون اتجاه القوة المغناطيسية معاكساً لما تعطيه قاعدة اليد اليمنى للشحنة الموجبة.',
    },
    {
      question: 'ما العلاقة الصحيحة لحساب نصف قطر المسار الدائري لجسيم مشحون يدخل مجالاً مغناطيسياً منتظماً بشكل عمودي؟',
      options: [
        'r = (m × v) / (|q| × B)',
        'r = (|q| × B) / (m × v)',
        'r = m × v × |q| × B',
        'r = (m × B) / (|q| × v)',
      ],
      correctIndex: 0,
      explanation: 'بمساواة القوة المركزية (mv²/r) بالقوة المغناطيسية (|q|vB) نجد أن نصف قطر المسار الدائري هو r = mv / (|q|B).',
    },
    {
      question: 'ماذا يحدث لنصف قطر المسار الدائري لجسيم مشحون داخل مجال مغناطيسي منتظم إذا تضاعفت شدة المجال المغناطيسي (B) مع ثبات السرعة والكتلة والشحنة؟',
      options: [
        'يتضاعف نصف القطر مرتين',
        'يقل نصف القطر إلى النصف',
        'يبقى نصف القطر ثابتاً',
        'ينعدم المسار الدائري فوراً',
      ],
      correctIndex: 1,
      explanation: 'وفق العلاقة r = mv / (|q|B)، يتناسب نصف القطر عكسياً مع شدة المجال المغناطيسي B، لذا تضاعف B يقلل نصف القطر إلى النصف.',
    },
    {
      question: 'ما شكل المسار الذي يسلكه جسيم مشحون يدخل مجالاً مغناطيسياً منتظماً بزاوية حادة (ليست 0° ولا 90°)؟',
      options: [
        'خط مستقيم بسرعة متزايدة',
        'مسار حلزوني (لولبي)',
        'مسار متعرج عشوائي',
        'يتوقف الجسيم في مكانه فوراً',
      ],
      correctIndex: 1,
      explanation: 'تسبب المركّبة العمودية للسرعة حركة دائرية بينما تحركه المركّبة الموازية للمجال بسرعة ثابتة على طول خطوط المجال، فينتج مسار حلزوني.',
    },
    {
      question: 'ما الصيغة الكاملة لقانون قوة لورنتز المؤثرة على شحنة (q) تتحرك بسرعة (v) في منطقة يوجد بها مجال كهربائي (E) ومجال مغناطيسي (B) معاً؟',
      options: [
        'F = q(E + v × B)',
        'F = q(E × B)',
        'F = q(E - B) / v',
        'F = m(E + v × B)',
      ],
      correctIndex: 0,
      explanation: 'قوة لورنتز الكاملة هي مجموع القوة الكهربائية (qE) والقوة المغناطيسية (q v × B)، وتُكتب بالصيغة F = q(E + v × B).',
    },
    {
      question: 'كيف يختلف تأثير المجال الكهربائي (E) عن المجال المغناطيسي (B) على شحنة كهربائية ساكنة؟',
      options: [
        'المجال المغناطيسي وحده يحرك الشحنة الساكنة',
        'المجال الكهربائي يؤثر بقوة على الشحنة الساكنة بينما لا يؤثر المجال المغناطيسي إلا على الشحنات المتحركة',
        'كلاهما لا يؤثر على الشحنة الساكنة',
        'كلاهما يؤثر بنفس القوة دائماً على الشحنة الساكنة',
      ],
      correctIndex: 1,
      explanation: 'القوة الكهربائية F = qE لا تعتمد على السرعة، أما القوة المغناطيسية F = q(v × B) فتساوي صفراً عندما تكون سرعة الشحنة v = 0.',
    },
  ];

  return (
    <SimulationLayout
      title="مختبر الكهرومغناطيسية ومحرك لورنتز 3D"
      titleGradient="from-purple-400 via-fuchsia-300 to-blue-400"
      backgroundGradient="from-slate-950 via-slate-900 to-purple-950"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main 3D Canvas Viewport */}
        <div className="lg:col-span-2 space-y-4">
          <div
            data-preserve-dark
            className="relative w-full h-[420px] sm:h-[520px] rounded-2xl overflow-hidden border border-border bg-slate-950 shadow-xl"
          >
            {webglLost ? (
              <ElectromagnetismFallback2D
                wireType={wireType}
                current={current}
                currentDirection={currentDirection}
                showFieldLines={showFieldLines}
                showCompass={showCompass}
                fieldMicroTesla={fieldAt5cmMicroTesla}
                motorRPM={motorRPM}
              />
            ) : (
              <SimQualityGate
                fallback={
                  <ElectromagnetismFallback2D
                    wireType={wireType}
                    current={current}
                    currentDirection={currentDirection}
                    showFieldLines={showFieldLines}
                    showCompass={showCompass}
                    fieldMicroTesla={fieldAt5cmMicroTesla}
                    motorRPM={motorRPM}
                  />
                }
              >
                <WebGLErrorBoundary
                  fallback={
                    <ElectromagnetismFallback2D
                      wireType={wireType}
                      current={current}
                      currentDirection={currentDirection}
                      showFieldLines={showFieldLines}
                      showCompass={showCompass}
                      fieldMicroTesla={fieldAt5cmMicroTesla}
                      motorRPM={motorRPM}
                    />
                  }
                >
                  <Canvas
                    camera={{ position: [0, 2.5, 6], fov: 45 }}
                    onCreated={({ gl }) => {
                      gl.domElement.addEventListener(
                        'webglcontextlost',
                        (e) => {
                          e.preventDefault();
                          setWebglLost(true);
                        },
                        false,
                      );
                    }}
                  >
                    <ambientLight intensity={0.7} />
                    <pointLight position={[10, 10, 10]} intensity={1.2} />
                    <pointLight position={[-10, -5, -6]} intensity={0.6} color="#a855f7" />
                    <directionalLight position={[0, 8, 4]} intensity={0.8} />

                    <CinematicCameraController preset={cameraPreset} />

                    <Float speed={0.5} rotationIntensity={0.03} floatIntensity={0.05}>
                      <ElectromagnetismEngine3D
                        wireType={wireType}
                        current={current}
                        currentDirection={currentDirection}
                        showFieldLines={showFieldLines}
                        showCompass={showCompass}
                        isPlaying={isPlaying}
                        resetToken={resetToken}
                      />
                    </Float>

                    <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
                  </Canvas>
                </WebGLErrorBoundary>
              </SimQualityGate>
            )}

            {/* CyberLab HUD Overlay (positioned inside viewport so it is never clipped) */}
            <div className="pointer-events-none absolute bottom-4 right-4 z-20 w-[235px] sm:w-[310px] max-w-[calc(100%-7.5rem)]">
              <CyberLabHUD
                metrics={hudMetrics}
                title={`الكهرومغناطيسية • ${wireType === 'straight' ? 'سلك بيو-سافار' : wireType === 'loop' ? 'ملف دائري' : wireType === 'solenoid' ? 'سولينويد بنواة حديد' : 'محرك لورنتز DC'}`}
                status="active"
                waveformColor="#a855f7"
                waveformSpeed={isPlaying ? (wireType === 'motor' ? motorRPM / 200 : current / 3) : 0}
                oscilloscopeWaveform={isPlaying ? 'sine' : 'flat'}
                oscilloscopeFrequency={wireType === 'motor' ? motorRPM / 100 : current}
                className="!p-3 !bg-slate-950/85 !border-purple-500/35 !text-slate-100"
              />
            </div>

            {/* Live Camera Presets */}
            {!webglLost && (
              <div className="absolute top-4 left-4 z-20 flex gap-1.5 flex-wrap bg-slate-900/85 backdrop-blur-md p-1.5 rounded-xl border border-white/15 shadow-lg">
                <Button size="sm" variant={cameraPreset === 'overview' ? 'default' : 'ghost'} onClick={() => setCameraPreset('overview')} className="h-7 text-xs px-2.5 text-purple-200">شامل</Button>
                <Button size="sm" variant={cameraPreset === 'microscopic' ? 'default' : 'ghost'} onClick={() => setCameraPreset('microscopic')} className="h-7 text-xs px-2.5 text-purple-200">محور المجال</Button>
                <Button size="sm" variant={cameraPreset === 'flow' ? 'default' : 'ghost'} onClick={() => setCameraPreset('flow')} className="h-7 text-xs px-2.5 text-purple-200">مسار الدوران</Button>
                <Button size="sm" variant={cameraPreset === 'orbit360' ? 'default' : 'ghost'} onClick={() => setCameraPreset('orbit360')} className="h-7 text-xs px-2.5 text-purple-200">دوران 360°</Button>
              </div>
            )}

            {/* Bottom Playback Overlay */}
            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                className="h-8 w-8 p-0 text-purple-300 hover:text-white"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleFullReset}
                aria-label="إعادة ضبط شاملة"
                className="h-8 w-8 p-0 text-slate-300 hover:text-white"
                title="إعادة ضبط شاملة"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Mode Selector & Current Sliders */}
          <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-4">
            <Tabs value={wireType} onValueChange={(val) => setWireType(val as WireType)}>
              <TabsList className="bg-muted/60 border border-border w-full grid grid-cols-2 sm:grid-cols-4 h-auto p-1 gap-1">
                <TabsTrigger value="straight" className="text-xs rounded-lg">سلك مستقيم</TabsTrigger>
                <TabsTrigger value="loop" className="text-xs rounded-lg">ملف دائري</TabsTrigger>
                <TabsTrigger value="solenoid" className="text-xs rounded-lg">سولينويد</TabsTrigger>
                <TabsTrigger value="motor" className="text-xs rounded-lg">محرك كهربائي</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Current Slider */}
            <div className="space-y-2 p-3 rounded-xl bg-muted/40 border border-border">
              <div className="flex justify-between items-center text-xs text-foreground">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Zap className="w-3.5 h-3.5 text-primary" />
                  شدة التيار الكهربائي (Current):
                </span>
                <span className="font-mono text-primary font-bold">{current.toFixed(1)} A</span>
              </div>
              <Slider
                value={[current]}
                onValueChange={(val) => setCurrent(val[0])}
                min={0.5}
                max={10.0}
                step={0.1}
              />
            </div>

            {/* Visual Options Toggles */}
            <div className="flex flex-wrap gap-4 p-2 text-xs text-foreground">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={showFieldLines} onCheckedChange={setShowFieldLines} />
                <span>إظهار خطوط المجال المغناطيسي</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={currentDirection === -1}
                  onCheckedChange={(checked) => setCurrentDirection(checked ? -1 : 1)}
                />
                <span>عكس اتجاه التيار ({currentDirection === 1 ? 'موجب ↑' : 'معكوس ↓'})</span>
              </label>
              {wireType === 'straight' && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showCompass} onCheckedChange={setShowCompass} />
                  <span>إظهار إبر البوصلة المغناطيسية</span>
                </label>
              )}
            </div>
          </div>

          {/* Gamified Laboratory Challenges */}
          <LabChallengeEngine
            challenges={challenges}
            onChallengeComplete={(c) => {
              console.log('Challenge completed:', c.title);
            }}
          />
        </div>

        {/* Right Pedagogical & Live CoPilot Column */}
        <div className="space-y-4">
          {/* AI Lab CoPilot */}
          <LiveAILabCoPilot
            experimentContext={{
              title: 'الكهرومغناطيسية ومحرك لورنتز',
              currentStep: `المنظومة المغناطيسية: ${wireType}`,
              userAction: `تطبيق تيار ${current.toFixed(1)} A ومراقبة الحقل الناتج ${fieldAt5cmMicroTesla.toFixed(1)} μT`,
              activeMetrics: {
                wireType: wireType,
                current: `${current.toFixed(1)} A`,
                magneticField: `${fieldAt5cmMicroTesla.toFixed(1)} μT`,
                motorRPM: wireType === 'motor' ? `${motorRPM} RPM` : 'غير نشط',
              }
            }}
            suggestions={[
              'كيف يفسر قانون بيو-سافار تناقص شدة المجال المغناطيسي مع البعد عن السلك؟',
              'لماذا تزيد النواة الحديدية (Ferromagnetic Core) شدة حقل السولينويد مئات المرات؟',
              'ما دور المبدل (Commutator) وفرش الكربون في استمرار دوران محرك التيار المستمر؟',
              'اشرح كيف تنشأ قوة لورنتز من تفاعل الإلكترونات المتحركة مع المجال الخارجي.',
            ]}
          />

          {/* Educational Information Section */}
          <InfoSection
            data={[
              { label: 'المنظومة النشطة', value: wireTypeLabel[wireType], color: 'text-purple-300' },
              { label: 'كثافة التدفق B', value: `${fieldAt5cmMicroTesla.toFixed(1)} μT`, color: 'text-fuchsia-300' },
              { label: 'شدة التيار I', value: `${currentDirection === -1 ? '-' : ''}${current.toFixed(1)} A`, color: 'text-amber-300' },
              { label: 'سرعة المحرك', value: wireType === 'motor' ? `${motorRPM} RPM` : '-', color: 'text-cyan-300' },
            ]}
            formulas={[
              { name: 'قانون بيو-سافار للسلك المستقيم', formula: 'B = (μ₀ × I) / (2π × r)', description: 'شدة المجال تتناسب طردياً مع التيار وعكسياً مع المسافة r' },
              { name: 'مجال السولينويد المنتظم', formula: 'B = μ₀ × n × I', description: 'حيث n هو عدد اللفات في وحدة الطول (Turns/meter)' },
              { name: 'عزم ازدواج المحرك الكهربائي', formula: 'τ = N × I × A × B × sin(θ)', description: 'العزم الميكانيكي المؤدي لدوران الملف بين القطبين' },
            ]}
            explanation="الكهرومغناطيسية هي إحدى القوى الأساسية الأربع في الكون، وتكشف أن الشحنات الكهربائية المتحركة (التيارات) تولد بالضرورة مجالاً مغناطيسياً يدور حولها. هذا الاكتشاف الثوري هو الأساس الذي بنيت عليه الحضارة الحديثة من محركات كهربائية ومولدات ومحولات وأجهزة الرنين المغناطيسي."
            facts={[
              'في عام 1820، لاحظ هانز كريستيان أورستد بالصدفة انحراف إبرة بوصلة موضوعة بجوار سلك عند مرور تيار كهربائي فيه، رابطاً الكهرباء بالمغناطيسية لأول مرة.',
              'أقوى مغناطيس كهربائي أرضي في مختبر ماغنت لاب يولد مجالاً يصل إلى 45.5 تسلا، أي أقوى بحوالي مليون مرة من مجال الأرض المغناطيسي الطبيعي!',
            ]}
          />

          {/* Interactive Quiz Section */}
          <QuizSection questions={quizQuestions} />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default ElectromagnetismLabSimulation;
