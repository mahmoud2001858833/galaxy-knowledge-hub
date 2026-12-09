import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card } from '@/components/ui/card';
import {
  Play,
  Pause,
  RotateCcw,
  Activity,
  FlaskConical,
  BookOpen,
  HelpCircle,
  RefreshCw,
  Camera,
} from 'lucide-react';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import CinematicCameraController, { CameraPreset } from '@/components/simulations/CinematicCameraController';
import LabChallengeEngine, { ChallengeDef } from '@/components/simulations/LabChallengeEngine';

type AnalyticalMode = 'titration' | 'spectroscopy' | 'chromatography' | 'phmeter';

const MODE_LABELS: Record<AnalyticalMode, string> = {
  titration: 'المعايرة الحجمية',
  spectroscopy: 'التحليل الطيفي',
  chromatography: 'الكروماتوغرافيا',
  phmeter: 'مسبار الـ pH',
};

const KW = 1e-14;

/**
 * Exact strong-acid / strong-base titration pH:
 * 25.0 mL of 0.10 M HCl titrated with 0.10 M NaOH (including water autoionization Kw).
 * Gives pH = 1.00 at 0.0 mL, strictly increasing across 0..50 mL, pH = 7.00 at 25.0 mL.
 */
const calculateTitrationPH = (volAddedMl: number): number => {
  const cNet = (0.1 * (25.0 - volAddedMl)) / (25.0 + volAddedMl);
  const hPlus = (cNet + Math.sqrt(cNet * cNet + 4 * KW)) / 2;
  return Math.max(0, Math.min(14, -Math.log10(Math.max(hPlus, 1e-14))));
};

/**
 * Wavelength-dependent molar absorptivity ε(λ) for a blue CuSO4-like chromophore
 * peaking near λ_max = 620 nm (absorbs orange-red light strongly).
 */
const calculateEffectiveEpsilon = (wavelengthNm: number, peakEpsilon: number): number => {
  const lambdaMax = 620;
  const sigma = 65;
  const spectralFactor = Math.exp(-0.5 * Math.pow((wavelengthNm - lambdaMax) / sigma, 2));
  return peakEpsilon * (0.08 + 0.92 * spectralFactor);
};

/**
 * Nernst Equation temperature-compensated slope and EMF:
 * slope(T) = (2.303 * R * T_K / F) * 1000 ≈ 0.19842 * (T_C + 273.15) mV/pH (59.16 mV/pH at 25°C)
 */
const calculateNernstSlope = (tempC: number): number => 0.19842 * (tempC + 273.15);
const calculateNernstEMF = (phValue: number, tempC: number): number =>
  (7.0 - phValue) * calculateNernstSlope(tempC);

// Mode 1: 3D Titration Rig
const TitrationRig3D: React.FC<{
  titrantVol: number;
  isPlaying: boolean;
}> = ({ titrantVol, isPlaying }) => {
  const stirRef = useRef<THREE.Mesh>(null);
  const dropRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (stirRef.current && isPlaying) {
      stirRef.current.rotation.y += dt * 12;
    }
    if (dropRef.current && isPlaying && titrantVol < 48) {
      const dropCycle = (state.clock.elapsedTime * 4) % 1;
      dropRef.current.position.y = 1.3 - dropCycle * 1.5;
      dropRef.current.scale.setScalar(dropCycle > 0.95 ? 0.01 : 1);
    }
  });

  const pH = calculateTitrationPH(titrantVol);
  const solutionColor = useMemo(() => {
    if (pH < 8.2) return new THREE.Color('#38bdf8').multiplyScalar(0.45);
    const intensity = Math.min(1, (pH - 8.2) / 2.0);
    return new THREE.Color('#e0e7ff').lerp(new THREE.Color('#ec4899'), intensity);
  }, [pH]);

  const buretteLiquidHeight = Math.max(0.1, ((50 - titrantVol) / 50) * 2.2);

  return (
    <group position={[0, -0.4, 0]}>
      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry args={[1.5, 1.6, 0.4, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -1.28, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.05, 24]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.1} />
      </mesh>

      <group position={[0, -0.4, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.35, 1.1, 1.6, 24, 1, true]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.25} roughness={0.1} metalness={0.1} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 0.5, 24, 1, true]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.25} roughness={0.1} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.85, 1.05, 0.85, 24]} />
          <meshStandardMaterial color={solutionColor} transparent opacity={0.78} roughness={0.2} metalness={0.1} />
        </mesh>

        <mesh ref={stirRef} position={[0, -0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.4, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.1} />
        </mesh>

        {isPlaying && (
          <mesh position={[0, 0.05, 0]}>
            <coneGeometry args={[0.38, 0.45, 16]} />
            <meshStandardMaterial color={solutionColor} transparent opacity={0.4} />
          </mesh>
        )}
      </group>

      <mesh position={[-1.2, 0.8, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 4.4, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[-1.0, -1.45, 0]}>
        <boxGeometry args={[1.0, 0.15, 0.8]} />
        <meshStandardMaterial color="#334155" metalness={0.8} />
      </mesh>
      <mesh position={[-0.6, 2.0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.2, 12]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} />
      </mesh>

      <group position={[0, 2.5, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 2.6, 20, 1, true]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.28} roughness={0.1} />
        </mesh>
        <mesh position={[0, -1.3 + buretteLiquidHeight / 2, 0]}>
          <cylinderGeometry args={[0.12, 0.12, buretteLiquidHeight, 20]} />
          <meshStandardMaterial color="#f43f5e" transparent opacity={0.85} roughness={0.1} />
        </mesh>
        <mesh position={[0, -1.4, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.45, 12]} />
          <meshStandardMaterial color="#3b82f6" metalness={0.6} />
        </mesh>
        <mesh position={[0, -1.65, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.1, 0.4, 14]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.3} roughness={0.1} />
        </mesh>
      </group>

      <mesh ref={dropRef} position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.065, 12, 12]} />
        <meshStandardMaterial color="#f43f5e" transparent opacity={0.85} roughness={0.1} />
      </mesh>
    </group>
  );
};

// Mode 2: 3D UV-Vis Spectrophotometer & Wavelength-Dependent Beer-Lambert Cuvette
const SpectroscopyRig3D: React.FC<{
  wavelength: number;
  concentration: number;
  absorbance: number;
}> = ({ wavelength, concentration, absorbance }) => {
  const transmittance = Math.pow(10, -absorbance);

  const beamColor = useMemo(() => {
    let r = 0;
    let g = 0;
    let b = 0;
    if (wavelength >= 380 && wavelength < 440) {
      r = -(wavelength - 440) / (440 - 380);
      b = 1.0;
    } else if (wavelength >= 440 && wavelength < 490) {
      g = (wavelength - 440) / (490 - 440);
      b = 1.0;
    } else if (wavelength >= 490 && wavelength < 510) {
      g = 1.0;
      b = -(wavelength - 510) / (510 - 490);
    } else if (wavelength >= 510 && wavelength < 580) {
      r = (wavelength - 510) / (580 - 510);
      g = 1.0;
    } else if (wavelength >= 580 && wavelength < 645) {
      r = 1.0;
      g = -(wavelength - 645) / (645 - 580);
    } else if (wavelength >= 645 && wavelength <= 780) {
      r = 1.0;
    }
    return new THREE.Color(r, g, b);
  }, [wavelength]);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[-2.8, 0, 0]}>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[-2.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.1, 20]} />
        <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={1.4} />
      </mesh>

      <mesh position={[-1.5, 0, 0]} rotation={[0, Math.PI / 6, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.7, 3]} />
        <meshStandardMaterial color="#a5f3fc" transparent opacity={0.45} roughness={0.1} />
      </mesh>

      <mesh position={[-0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.2, 12]} />
        <meshBasicMaterial color={beamColor} transparent opacity={0.95} />
      </mesh>

      <group position={[0, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 1.6, 0.6]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.22} roughness={0.08} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.5, 1.4, 0.5]} />
          <meshStandardMaterial
            color="#0284c7"
            transparent
            opacity={0.22 + concentration * 0.72}
            roughness={0.12}
          />
        </mesh>
      </group>

      <mesh position={[1.0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.4, 12]} />
        <meshBasicMaterial color={beamColor} transparent opacity={Math.max(0.06, transmittance * 0.95)} />
      </mesh>

      <mesh position={[2.0, 0, 0]}>
        <boxGeometry args={[0.6, 1.2, 0.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[1.68, 0, 0]}>
        <boxGeometry args={[0.05, 0.4, 0.1]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.8} />
      </mesh>

      <pointLight position={[-0.75, 0, 0]} color={beamColor} intensity={0.8} distance={2.5} />
      <pointLight position={[1.0, 0, 0]} color={beamColor} intensity={transmittance * 0.8} distance={2.5} />
    </group>
  );
};

// Mode 3: 3D Chromatography Column & Separation Chamber
const ChromatographyRig3D: React.FC<{
  elutionProgress: number;
}> = ({ elutionProgress }) => {
  const bands = [
    { name: 'كاروتين', color: '#f59e0b', rf: 0.82 },
    { name: 'كلوروفيل أ', color: '#10b981', rf: 0.55 },
    { name: 'زانثوفيل', color: '#ef4444', rf: 0.32 },
  ];

  return (
    <group position={[0, -0.3, 0]}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 3.2, 24, 1, true]} />
        <meshStandardMaterial color="#e2e8f0" transparent opacity={0.24} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 2.6, 24]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} transparent opacity={0.62} />
      </mesh>
      <mesh position={[0, 1.7 - elutionProgress * 2.5, 0]}>
        <cylinderGeometry args={[0.275, 0.275, 0.04, 24]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
      </mesh>

      {bands.map((band, idx) => {
        const bandY = 1.6 - elutionProgress * 2.4 * band.rf;
        return (
          <mesh key={idx} position={[0, bandY, 0]}>
            <cylinderGeometry args={[0.272, 0.272, 0.18, 24]} />
            <meshStandardMaterial
              color={band.color}
              emissive={band.color}
              emissiveIntensity={0.3}
              transparent
              opacity={0.85}
              roughness={0.4}
            />
          </mesh>
        );
      })}

      <mesh position={[0, -1.2, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.4, 14]} />
        <meshStandardMaterial color="#64748b" metalness={0.7} />
      </mesh>
      <mesh position={[0, -1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 0.35, 14]} />
        <meshStandardMaterial color="#0284c7" metalness={0.5} />
      </mesh>

      <mesh position={[0, -2.1, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 1.2, 20, 1, true]} />
        <meshStandardMaterial color="#e2e8f0" transparent opacity={0.26} roughness={0.1} />
      </mesh>
      <mesh position={[0, -2.4 + elutionProgress * 0.4, 0]}>
        <cylinderGeometry args={[0.16, 0.16, Math.max(0.05, elutionProgress * 0.8), 20]} />
        <meshStandardMaterial color="#f59e0b" transparent opacity={0.75} />
      </mesh>
    </group>
  );
};

// Mode 4: 3D Combination pH Glass Electrode Meter with live Nernst mV readout
const PHMeterRig3D: React.FC<{
  phValue: number;
  temperature: number;
}> = ({ phValue, temperature }) => {
  const cellVoltageMV = calculateNernstEMF(phValue, temperature);

  const solColor = useMemo(() => {
    if (phValue < 3) return '#ef4444';
    if (phValue < 6) return '#f97316';
    if (phValue < 8) return '#22c55e';
    if (phValue < 11) return '#06b6d4';
    return '#8b5cf6';
  }, [phValue]);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[1.2, 1.2, 1.8, 24, 1, true]} />
        <meshStandardMaterial color="#e2e8f0" transparent opacity={0.24} roughness={0.1} />
      </mesh>
      <mesh position={[0, -0.8, 0]}>
        <cylinderGeometry args={[1.15, 1.15, 1.3, 24]} />
        <meshStandardMaterial color={solColor} transparent opacity={0.72} roughness={0.15} />
      </mesh>

      <group position={[0, 0.5, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 2.2, 20]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, -1.15, 0]}>
          <sphereGeometry args={[0.18, 20, 20]} />
          <meshStandardMaterial color="#67e8f9" emissive="#06b6d4" emissiveIntensity={0.3} transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.6, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.3, 14]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>

        {/* Live 3D Electrode Nernst Readout */}
        <Html position={[0, 1.75, 0]} center>
          <div
            data-preserve-dark="true"
            className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-700 text-xs font-mono whitespace-nowrap shadow-md"
            style={{ color: '#e2e8f0' }}
            dir="ltr"
          >
            {cellVoltageMV >= 0 ? `+${cellVoltageMV.toFixed(1)}` : cellVoltageMV.toFixed(1)} mV • pH {phValue.toFixed(2)}
          </div>
        </Html>
      </group>
    </group>
  );
};

// Inner adaptive 3D Canvas respecting SimQualityGate
const AnalyticalCanvas3D: React.FC<{
  activeMode: AnalyticalMode;
  cameraPreset: CameraPreset;
  titrantVolume: number;
  isPlaying: boolean;
  wavelength: number;
  concentration: number;
  absorbance: number;
  elutionTime: number;
  solutionPH: number;
  temperature: number;
}> = ({
  activeMode,
  cameraPreset,
  titrantVolume,
  isPlaying,
  wavelength,
  concentration,
  absorbance,
  elutionTime,
  solutionPH,
  temperature,
}) => {
  const { quality } = useSimQuality();
  return (
    <Canvas
      dpr={quality === 'low' ? [1, 1] : [1, 1.5]}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ position: [0, 1.2, 5.5], fov: 45 }}
      className="w-full h-full block"
    >
      <ambientLight intensity={0.75} />
      <pointLight position={[8, 8, 8]} intensity={1.2} />
      <pointLight position={[-8, -5, -4]} intensity={0.6} color="#06b6d4" />
      <directionalLight position={[0, 6, 4]} intensity={0.8} />

      <CinematicCameraController preset={cameraPreset} />

      <Float speed={0.8} rotationIntensity={0.04} floatIntensity={0.08}>
        {activeMode === 'titration' && (
          <TitrationRig3D titrantVol={titrantVolume} isPlaying={isPlaying} />
        )}
        {activeMode === 'spectroscopy' && (
          <SpectroscopyRig3D
            wavelength={wavelength}
            concentration={concentration}
            absorbance={absorbance}
          />
        )}
        {activeMode === 'chromatography' && (
          <ChromatographyRig3D elutionProgress={elutionTime} />
        )}
        {activeMode === 'phmeter' && (
          <PHMeterRig3D phValue={solutionPH} temperature={temperature} />
        )}
      </Float>

      <OrbitControls enablePan enableZoom enableRotate />
    </Canvas>
  );
};

const QUIZ_QUESTIONS = [
  {
    question: 'ما هي نقطة التكافؤ (Equivalence Point) في معايرة حمض وقاعدة؟',
    options: [
      'النقطة التي يتغير عندها لون الكاشف فقط',
      'النقطة التي تتساوى عندها مكافئات الحمض مع مكافئات القاعدة تماماً وفق المعاملات المتكافئة',
      'النقطة التي يغلي عندها المحلول في الدورق',
      'بداية خروج القطرات من السحاحة',
    ],
    correctIndex: 1,
    explanation:
      'نقطة التكافؤ هي النقطة الكيميائية الدقيقة لتكافؤ أيونات الهيدروجين والهيدروكسيد، بينما نقطة النهاية (End Point) هي النقطة التجريبية لتغير لون الكاشف.',
  },
  {
    question: 'وفق قانون بير-لامبرت (A = ε × c × l)، ماذا يحدث للامتصاص الضوئي إذا تضاعف تركيز العينة مرتين؟',
    options: [
      'يقل الامتصاص إلى النصف',
      'يتضاعف الامتصاص الضوئي إلى الضعف خطياً',
      'يزداد الامتصاص بمقدار 10 أضعاف لوغاريتمياً',
      'يبقى ثابتاً ولا يتأثر بالتركيز',
    ],
    correctIndex: 1,
    explanation:
      'العلاقة خطية طردية ومباشرة بين الامتصاص الضوئي والتركيز المولي للمادة الماصة وفق قانون بير-لامبرت.',
  },
  {
    question: 'ما هو معامل الاحتجاز أو الاستبقاء (Rf) في الكروماتوغرافيا؟',
    options: [
      'المسافة التي قطعتها المادة مقسومة على المسافة التي قطعتها جبهة المذيب',
      'سرعة تدفق السائل من قاع العمود',
      'الوزن الجزيئي للصبغة المفصولة',
      'درجة حرارة حجرة الفصل',
    ],
    correctIndex: 0,
    explanation:
      'معامل Rf هو النسبة بين المسافة التي قطعها المركب إلى المسافة الكلية التي قطعتها جبهة المذيب.',
  },
  {
    question: 'لماذا يتطلب قطب الـ pH الزجاجي تعويضاً حرارياً أوتوماتيكياً (ATC)؟',
    options: [
      'لأن الزجاج ينكسر عند تغير الحرارة',
      'لأن ميل استجابة نيرنست (Nernst Slope = 2.303 RT/F) يتناسب طردياً مع درجة الحرارة المطلقة بالكلفن',
      'لأن الماء يتبخر بسرعة',
      'لتغيير لون القطب',
    ],
    correctIndex: 1,
    explanation:
      'معادلة نيرنست تتضمن درجة الحرارة المطلقة T، مما يغيّر ميل جهد المسبار لكل وحدة pH بنحو 0.198 mV لكل درجة مئوية.',
  },
  {
    question: 'ما قيمة الأس الهيدروجيني (pH) المتوقّعة عند نقطة التكافؤ في معايرة حمض قوي (HCl) مع قاعدة قوية (NaOH) عند 25°C؟',
    options: [
      'أقل من 5 لأن الملح الناتج حمضي',
      'تساوي 7.0 لأن الملح الناتج متعادل ولا يتميّه في الماء',
      'أكبر من 9 لأن القاعدة أقوى دائماً من الحمض',
      'تساوي صفراً تماماً عند التعادل',
    ],
    correctIndex: 1,
    explanation:
      'ينتج عن تفاعل حمض قوي مع قاعدة قوية ملح متعادل وماء، فتتساوى تراكيز [H⁺] و[OH⁻] عند نقطة التكافؤ وتكون قيمة pH مساوية لـ 7.0.',
  },
  {
    question: 'إذا استُهلِك 25 mL من محلول NaOH بتركيز 0.1 M لمعايرة 25 mL من محلول HCl تماماً، فما تركيز حمض HCl؟',
    options: ['0.05 M', '0.20 M', '0.10 M', '0.50 M'],
    correctIndex: 2,
    explanation:
      'بما أن نسبة التفاعل بين HCl وNaOH هي 1:1، فإن M₁V₁ = M₂V₂؛ وبالتعويض (0.1 × 25) / 25 = 0.10 M.',
  },
  {
    question: 'ما التغيّر اللوني الذي يُظهره كاشف الفينولفثالين عند الانتقال من وسط حمضي إلى وسط قاعدي (pH > 8.2)؟',
    options: [
      'من الأزرق إلى الأصفر',
      'من عديم اللون إلى الوردي (القرنفلي)',
      'من الأحمر إلى الأخضر',
      'من البرتقالي إلى البنفسجي',
    ],
    correctIndex: 1,
    explanation:
      'يكون الفينولفثالين عديم اللون في الأوساط الحمضية والمتعادلة، ويتحول إلى اللون الوردي عند تجاوز pH قيمة 8.2.',
  },
  {
    question: 'ما العلاقة بين الامتصاص الضوئي (A) والنفاذية الضوئية (T) في التحليل الطيفي؟',
    options: [
      'كلما زاد الامتصاص الضوئي للعينة قلّت النفاذية الضوئية وفق العلاقة A = -log₁₀(T)',
      'كلما زاد الامتصاص الضوئي زادت النفاذية الضوئية بنفس المقدار',
      'لا توجد أي علاقة رياضية بين الامتصاص والنفاذية',
      'النفاذية تساوي حاصل ضرب الامتصاص في الطول الموجي',
    ],
    correctIndex: 0,
    explanation:
      'عندما تمتص العينة قدراً أكبر من الضوء الساقط، تقل شدة الضوء النافذ إلى الكاشف، ويرتبطان لوغاريتمياً بالعلاقة A = -log₁₀(T).',
  },
];

export const AnalyticalChemistrySimulation: React.FC = () => {
  const [activeMode, setActiveMode] = useState<AnalyticalMode>('titration');
  const [isPlaying, setIsPlaying] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');

  // Mode 1: Titration State
  const [titrantVolume, setTitrantVolume] = useState(20.0); // mL added

  // Mode 2: Spectroscopy State
  const [wavelength, setWavelength] = useState(620); // nm (starts near absorption peak λ_max = 620 nm)
  const [concentration, setConcentration] = useState(0.4); // mol/L
  const peakExtinctionCoeff = 2.8; // L/(mol·cm) at λ_max
  const pathLength = 1.0; // cm

  // Mode 3: Chromatography State
  const [elutionTime, setElutionTime] = useState(0.45); // 0 to 1

  // Mode 4: pH Meter State
  const [solutionPH, setSolutionPH] = useState(7.0);
  const [temperature, setTemperature] = useState(25); // °C

  // Native design-token quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Dynamic scientific calculations
  const titrationPH = useMemo(() => calculateTitrationPH(titrantVolume), [titrantVolume]);
  const effectiveEpsilon = useMemo(
    () => calculateEffectiveEpsilon(wavelength, peakExtinctionCoeff),
    [wavelength]
  );
  const absorbance = useMemo(
    () => effectiveEpsilon * concentration * pathLength,
    [effectiveEpsilon, concentration]
  );
  const transmittancePercent = useMemo(() => Math.pow(10, -absorbance) * 100, [absorbance]);
  const nernstSlope = useMemo(() => calculateNernstSlope(temperature), [temperature]);
  const cellEmfMv = useMemo(() => calculateNernstEMF(solutionPH, temperature), [solutionPH, temperature]);

  // Ref for live challenge checking without stale closures
  const liveRef = useRef({
    activeMode,
    titrationPH,
    titrantVolume,
    absorbance,
    elutionTime,
  });

  useEffect(() => {
    liveRef.current = {
      activeMode,
      titrationPH,
      titrantVolume,
      absorbance,
      elutionTime,
    };
  }, [activeMode, titrationPH, titrantVolume, absorbance, elutionTime]);

  // Properly typed challenges for LabChallengeEngine (checkSuccess, durationSeconds, targetDescription)
  const challenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'titration_equivalence',
        title: 'نقطة التكافؤ التامة في المعايرة',
        description:
          'اضبط حجم المعاير NaOH في تبويب «المعايرة الحجمية» للوصول بدقة إلى نقطة التكافؤ والتعادل (pH = 7.0 ± 0.5) عند 25.0 mL.',
        targetDescription: 'الأس الهيدروجيني pH = 7.0 ± 0.5 عند حجم 25.0 mL',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 120,
        checkSuccess: () =>
          liveRef.current.activeMode === 'titration' &&
          Math.abs(liveRef.current.titrationPH - 7.0) <= 0.5,
      },
      {
        id: 'beer_lambert_ideal',
        title: 'معايرة الامتصاص الضوئي المثالي (Beer-Lambert)',
        description:
          'في تبويب «التحليل الطيفي»، اضبط الطول الموجي (λ) وتركيز المحلول (c) ليقع الامتصاص الضوئي (A) بين 0.78 و0.90 وحدة امتصاص.',
        targetDescription: 'الامتصاص الضوئي A بين 0.78 AU و0.90 AU',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 130,
        checkSuccess: () =>
          liveRef.current.activeMode === 'spectroscopy' &&
          liveRef.current.absorbance >= 0.78 &&
          liveRef.current.absorbance <= 0.9,
      },
      {
        id: 'chromatography_separation',
        title: 'فصل صبغات العمود الكروماتوغرافي',
        description:
          'في تبويب «الكروماتوغرافيا»، اسمح بتقدم سريان المذيب حتى تتجاوز جبهة المذيب مسافة 9.0 cm لتحقيق فصل تام للصبغات.',
        targetDescription: 'جبهة المذيب ≥ 9.0 cm (تقدم سريان ≥ 75%)',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 110,
        checkSuccess: () =>
          liveRef.current.activeMode === 'chromatography' &&
          liveRef.current.elutionTime * 12.0 >= 9.0,
      },
    ],
    []
  );

  // Live telemetry cards (100% design tokens, every value has its unit)
  const telemetryCards = useMemo(() => {
    switch (activeMode) {
      case 'titration':
        return [
          {
            label: 'الأس الهيدروجيني (pH)',
            value: `${titrationPH.toFixed(2)} pH`,
            sub: titrationPH < 6.8 ? 'وسط حمضي' : titrationPH > 7.2 ? 'وسط قاعدي' : 'نقطة التكافؤ المتعادلة',
          },
          {
            label: 'حجم المعايِر (NaOH)',
            value: `${titrantVolume.toFixed(1)} mL`,
            sub: 'نقطة التكافؤ: 25.0 mL',
          },
          {
            label: 'القرب من التكافؤ',
            value: `${Math.max(0, 100 - Math.abs(titrantVolume - 25) * 8).toFixed(0)}%`,
            sub: 'معايرة 25.0 mL من HCl (0.1 M)',
          },
          {
            label: 'سرعة التحريك المغناطيسي',
            value: `${isPlaying ? 450 : 0} RPM`,
            sub: isPlaying ? 'التحريك فعّال' : 'متوقف مؤقتاً',
          },
        ];
      case 'spectroscopy':
        return [
          {
            label: 'الامتصاص الضوئي (A)',
            value: `${absorbance.toFixed(3)} AU`,
            sub: `ε(λ) = ${effectiveEpsilon.toFixed(2)} L/(mol·cm)`,
          },
          {
            label: 'النفاذية الضوئية (T%)',
            value: `${transmittancePercent.toFixed(1)}%`,
            sub: 'وفق العلاقة T = 10⁻ᴬ',
          },
          {
            label: 'الطول الموجي (λ)',
            value: `${wavelength} nm`,
            sub: 'ذروة الامتصاص: 620 nm',
          },
          {
            label: 'تركيز العينة (c)',
            value: `${concentration.toFixed(2)} M`,
            sub: `طول المسار l = ${pathLength.toFixed(1)} cm`,
          },
        ];
      case 'chromatography':
        return [
          {
            label: 'جبهة المذيب',
            value: `${(elutionTime * 12.0).toFixed(1)} cm`,
            sub: `تقدم الفصل: ${Math.round(elutionTime * 100)}%`,
          },
          {
            label: 'معامل Rf للكاروتين',
            value: '0.82 Rf',
            sub: `المسافة: ${(elutionTime * 12.0 * 0.82).toFixed(1)} cm`,
          },
          {
            label: 'معامل Rf للكلوروفيل أ',
            value: '0.55 Rf',
            sub: `المسافة: ${(elutionTime * 12.0 * 0.55).toFixed(1)} cm`,
          },
          {
            label: 'معدل سريان العمود',
            value: `${isPlaying ? 1.4 : 0.0} mL/min`,
            sub: 'الزانثوفيل: 0.32 Rf',
          },
        ];
      case 'phmeter':
        return [
          {
            label: 'قراءة المسبار الرقمي',
            value: `${solutionPH.toFixed(2)} pH`,
            sub: solutionPH < 6.8 ? 'محلول حمضي' : solutionPH > 7.2 ? 'محلول قاعدي' : 'محلول متعادل',
          },
          {
            label: 'القوة الدافعة للمسبار (EMF)',
            value: `${cellEmfMv >= 0 ? '+' : ''}${cellEmfMv.toFixed(1)} mV`,
            sub: `ميل نيرنست: ${nernstSlope.toFixed(2)} mV/pH`,
          },
          {
            label: 'التعويض الحراري (ATC)',
            value: `${temperature} °C`,
            sub: `${(temperature + 273.15).toFixed(2)} K`,
          },
          {
            label: 'تركيز أيونات [H⁺]',
            value: `${(Math.pow(10, -solutionPH) * 1e6).toExponential(2)} μM`,
            sub: `pOH = ${(14 - solutionPH).toFixed(2)}`,
          },
        ];
    }
  }, [
    activeMode,
    titrationPH,
    titrantVolume,
    isPlaying,
    absorbance,
    effectiveEpsilon,
    transmittancePercent,
    wavelength,
    concentration,
    elutionTime,
    solutionPH,
    cellEmfMv,
    nernstSlope,
    temperature,
  ]);

  const handleReset = () => {
    setTitrantVolume(0);
    setWavelength(620);
    setConcentration(0.4);
    setElutionTime(0.1);
    setSolutionPH(7.0);
    setTemperature(25);
    setCameraPreset('overview');
  };

  const answeredCount = Object.keys(quizAnswers).length;
  const quizScore = useMemo(
    () =>
      QUIZ_QUESTIONS.reduce(
        (acc, q, idx) => (quizAnswers[idx] === q.correctIndex ? acc + 1 : acc),
        0
      ),
    [quizAnswers]
  );

  const webglFallback = (
    <div
      data-preserve-dark="true"
      className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 gap-3"
    >
      <FlaskConical className="w-10 h-10 text-cyan-400" />
      <p className="text-sm font-bold" style={{ color: '#f8fafc' }}>
        العرض ثلاثي الأبعاد (WebGL) غير متاح على هذا الجهاز
      </p>
      <p className="text-xs max-w-md leading-relaxed" style={{ color: '#cbd5e1' }}>
        يمكنك متابعة التجربة بالكامل عبر القراءات اللحظية والمنزلقات والتحديات المعملية أدناه؛ جميع
        المعادلات الكيميائية (المعايرة، بير-لامبرت، الكروماتوغرافيا، ونيرنست) تعمل بدقة فورية.
      </p>
    </div>
  );

  return (
    <PageShell>
      <PageHeader
        title="مختبر الكيمياء التحليلية والمطيافية 3D"
        description="أجرِ المعايرة الحجمية، والتحليل الطيفي وفق قانون بير-لامبرت، والفصل الكروماتوغرافي، وقياسات قطب الـ pH مع تعويض نيرنست الحراري."
        icon={FlaskConical}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'الكيمياء التحليلية والمطيافية 3D' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
            aria-label="إعادة ضبط قيم المختبر"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة ضبط المختبر</span>
          </Button>
        }
      />

      {/* Live Telemetry Cards Strip */}
      <section aria-label="القراءات المخبرية اللحظية" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {telemetryCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
            <div className="text-[11px] text-muted-foreground">{card.label}</div>
            <div className="mt-1 text-sm sm:text-base font-bold text-primary break-words" dir="ltr">
              {card.value}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground leading-snug break-words">{card.sub}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main 3D Viewport & Controls Column */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            {/* Non-overlapping Camera Presets & Playback Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 ml-1">
                  <Camera className="w-3.5 h-3.5 text-primary" />
                  <span>زاوية العرض:</span>
                </span>
                {(
                  [
                    { id: 'overview', label: 'شامل' },
                    { id: 'microscopic', label: 'مجهري دقيق' },
                    { id: 'flow', label: 'تدفق الحزمة' },
                    { id: 'orbit360', label: 'دوران 360°' },
                  ] as { id: CameraPreset; label: string }[]
                ).map((preset) => (
                  <Button
                    key={preset.id}
                    size="sm"
                    variant={cameraPreset === preset.id ? 'default' : 'outline'}
                    onClick={() => setCameraPreset(preset.id)}
                    className="min-h-[38px] text-xs px-3 rounded-xl"
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={isPlaying ? 'default' : 'outline'}
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="min-h-[38px] text-xs px-3 rounded-xl gap-1.5"
                  aria-label={isPlaying ? 'إيقاف الحركة' : 'تشغيل الحركة'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  className="min-h-[38px] text-xs px-3 rounded-xl gap-1.5"
                  aria-label="إعادة ضبط التجربة"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة</span>
                </Button>
              </div>
            </div>

            {/* 3D Viewport protected by SimQualityGate + data-preserve-dark */}
            <div
              data-preserve-dark="true"
              className="relative w-full h-[300px] sm:h-[440px] rounded-2xl overflow-hidden border border-border bg-[#030712]"
            >
              <SimQualityGate fallback={webglFallback}>
                <AnalyticalCanvas3D
                  activeMode={activeMode}
                  cameraPreset={cameraPreset}
                  titrantVolume={titrantVolume}
                  isPlaying={isPlaying}
                  wavelength={wavelength}
                  concentration={concentration}
                  absorbance={absorbance}
                  elutionTime={elutionTime}
                  solutionPH={solutionPH}
                  temperature={temperature}
                />
              </SimQualityGate>
            </div>
          </Card>

          {/* Analytical Mode Selector & Parameter Controls */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Activity className="w-4 h-4 text-primary shrink-0" />
              <span>اختر المنظومة التحليلية واضبط المتغيرات</span>
            </div>

            <Tabs value={activeMode} onValueChange={(val) => setActiveMode(val as AnalyticalMode)}>
              <TabsList className="w-full grid grid-cols-2 sm:grid-cols-4 h-auto gap-1 p-1 bg-background border border-border rounded-2xl">
                <TabsTrigger value="titration" className="min-h-[40px] text-xs rounded-xl">
                  المعايرة الحجمية
                </TabsTrigger>
                <TabsTrigger value="spectroscopy" className="min-h-[40px] text-xs rounded-xl">
                  التحليل الطيفي
                </TabsTrigger>
                <TabsTrigger value="chromatography" className="min-h-[40px] text-xs rounded-xl">
                  الكروماتوغرافيا
                </TabsTrigger>
                <TabsTrigger value="phmeter" className="min-h-[40px] text-xs rounded-xl">
                  مسبار الـ pH
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Mode-specific Controls */}
            {activeMode === 'titration' && (
              <div className="space-y-3 p-3.5 rounded-2xl bg-background border border-border">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground">
                    حجم المحلول القياسي المضاف من السحاحة (NaOH 0.1 M):
                  </span>
                  <span className="font-mono text-primary font-bold">{titrantVolume.toFixed(1)} mL</span>
                </div>
                <Slider
                  value={[titrantVolume]}
                  onValueChange={(val) => setTitrantVolume(val[0])}
                  min={0}
                  max={50}
                  step={0.1}
                  aria-label="حجم المحلول القياسي المضاف بالمليلتر"
                />
                <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>0.0 mL (pH = 1.00)</span>
                  <span className="text-primary font-semibold">نقطة التكافؤ: 25.0 mL (pH = 7.00)</span>
                  <span>50.0 mL (pH = 12.52)</span>
                </div>
              </div>
            )}

            {activeMode === 'spectroscopy' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-2xl bg-background border border-border">
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="font-semibold text-foreground">الطول الموجي للضوء (λ):</span>
                    <span className="font-mono text-primary font-bold">{wavelength} nm</span>
                  </div>
                  <Slider
                    value={[wavelength]}
                    onValueChange={(val) => setWavelength(val[0])}
                    min={380}
                    max={780}
                    step={5}
                    aria-label="الطول الموجي بالنانومتر"
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>380 nm (بنفسجي)</span>
                    <span>620 nm (ذروة الامتصاص)</span>
                    <span>780 nm (أحمر)</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="font-semibold text-foreground">تركيز المادة الماصة (c):</span>
                    <span className="font-mono text-primary font-bold">{concentration.toFixed(2)} M</span>
                  </div>
                  <Slider
                    value={[concentration]}
                    onValueChange={(val) => setConcentration(val[0])}
                    min={0.05}
                    max={1.0}
                    step={0.02}
                    aria-label="تركيز المادة الماصة بالمولارية"
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>0.05 M</span>
                    <span>ε(λ) = {effectiveEpsilon.toFixed(2)} L/(mol·cm)</span>
                    <span>1.00 M</span>
                  </div>
                </div>
              </div>
            )}

            {activeMode === 'chromatography' && (
              <div className="space-y-3 p-3.5 rounded-2xl bg-background border border-border">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground">تقدم سريان المذيب في العمود:</span>
                  <span className="font-mono text-primary font-bold">
                    {Math.round(elutionTime * 100)}% ({(elutionTime * 12.0).toFixed(1)} cm)
                  </span>
                </div>
                <Slider
                  value={[elutionTime]}
                  onValueChange={(val) => setElutionTime(val[0])}
                  min={0.05}
                  max={1.0}
                  step={0.01}
                  aria-label="تقدم سريان المذيب في العمود الكروماتوغرافي"
                />
                <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>0.6 cm (بداية الفصل)</span>
                  <span>9.0 cm (فصل واضح)</span>
                  <span>12.0 cm (نهاية العمود)</span>
                </div>
              </div>
            )}

            {activeMode === 'phmeter' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-2xl bg-background border border-border">
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="font-semibold text-foreground">الأس الهيدروجيني للمحلول (pH):</span>
                    <span className="font-mono text-primary font-bold">{solutionPH.toFixed(2)} pH</span>
                  </div>
                  <Slider
                    value={[solutionPH]}
                    onValueChange={(val) => setSolutionPH(val[0])}
                    min={0}
                    max={14}
                    step={0.1}
                    aria-label="الأس الهيدروجيني للمحلول"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="font-semibold text-foreground">درجة الحرارة للتعويض (ATC):</span>
                    <span className="font-mono text-primary font-bold">{temperature} °C</span>
                  </div>
                  <Slider
                    value={[temperature]}
                    onValueChange={(val) => setTemperature(val[0])}
                    min={5}
                    max={60}
                    step={1}
                    aria-label="درجة حرارة المحلول بالمئوي"
                  />
                  <div className="text-[11px] text-muted-foreground">
                    ميل نيرنست المحسوب: <span className="font-semibold text-foreground">{nernstSlope.toFixed(2)} mV/pH</span>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Gamified Laboratory Challenges */}
          <LabChallengeEngine challenges={challenges} />

          {/* Educational Formulas & Facts (Pure Design Tokens) */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">القوانين الأساسية وحقائق الكيمياء التحليلية</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">معايرة حمض قوي بقاعدة قوية</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  M₁V₁ = M₂V₂ • pH = −log₁₀[H⁺]
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  تبلغ نقطة التكافؤ pH = 7.00 عند تساوي مولات الحمض مع مولات القاعدة عند 25°C.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">قانون بير–لامبرت</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  A = ε(λ) · c · l • T = 10⁻ᴬ
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  يعتمد معامل الامتصاص المولي ε(λ) على الطول الموجي، ويبلغ ذروته عند λ_max = 620 nm.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">معامل الاحتجاز الكروماتوغرافي</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  Rf = d_analyte / d_solvent
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  نسبة المسافة التي تقطعها الصبغة إلى مسافة جبهة المذيب (قيمة بين 0 و1).
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">معادلة نيرنست لمسبار الـ pH</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  E = (7 − pH) × (2.303 RT / F)
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  يزداد الميل الحراري للقطب من 55.19 mV/pH عند 5°C إلى 66.10 mV/pH عند 60°C.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1.5">
              <h3 className="text-xs font-bold text-foreground">حقائق علمية وتطبيقية</h3>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside leading-relaxed">
                <li>ينحرف قانون بير–لامبرت عن الخطية عند التراكيز المرتفعة جداً بسبب التفاعلات بين الجزيئات وتغير معامل الانكسار.</li>
                <li>ابتكر عالم النبات ميخائيل تسفيت تقنية الكروماتوغرافيا عام 1900م لفصل أصباغ أوراق النبات كالكلوروفيل والكاروتين.</li>
                <li>تُستخدم أجهزة التعويض الحراري التلقائي (ATC) في مسبارات الـ pH الحديثة لتصحيح تغيّر ميل نيرنست لحظياً.</li>
              </ul>
            </div>
          </Card>
        </div>

        {/* Right Pedagogical, CoPilot & Native Design-Token Quiz Column */}
        <div className="space-y-5 min-w-0">
          <LiveAILabCoPilot
            experimentContext={{
              title: 'الكيمياء التحليلية والمطيافية',
              currentStep: `تشغيل المنظومة: ${MODE_LABELS[activeMode]}`,
              userAction:
                activeMode === 'titration'
                  ? `إضافة حجم ${titrantVolume.toFixed(1)} mL من NaOH وقراءة pH = ${titrationPH.toFixed(2)}`
                  : activeMode === 'spectroscopy'
                  ? `قياس الامتصاص الضوئي A = ${absorbance.toFixed(3)} AU عند ${wavelength} nm وتركيز ${concentration.toFixed(2)} M`
                  : activeMode === 'chromatography'
                  ? `فصل الصبغات بجبهة مذيب ${(elutionTime * 12.0).toFixed(1)} cm`
                  : `معايرة مسبار نيرنست عند ${temperature} °C وجهد ${cellEmfMv.toFixed(1)} mV`,
              activeMetrics: {
                المنظومة: MODE_LABELS[activeMode],
                pH: activeMode === 'titration' ? titrationPH.toFixed(2) : solutionPH.toFixed(2),
                الامتصاص: `${absorbance.toFixed(3)} AU`,
                النفاذية: `${transmittancePercent.toFixed(1)}%`,
                'جبهة المذيب': `${(elutionTime * 12.0).toFixed(1)} cm`,
                'جهد المسبار': `${cellEmfMv.toFixed(1)} mV`,
              },
            }}
            suggestions={[
              'كيف تختلف نقطة النهاية (End Point) عن نقطة التكافؤ الحقيقية؟',
              'كيف يؤثر تغيّر الطول الموجي λ على قيمة الامتصاص الضوئي؟',
              'كيف يؤثر استقطاب المذيب في قيم معاملات الاحتجاز Rf؟',
              'لماذا يتغير جهد مسبار الـ pH بتغير درجة الحرارة وفق نيرنست؟',
            ]}
          />

          {/* Interactive Comprehension Quiz (100% Design Tokens for Perfect Light & Dark Contrast) */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-foreground">اختبار الفهم السريع</h2>
                  <p className="text-[11px] text-muted-foreground">{QUIZ_QUESTIONS.length} أسئلة تطبيقية</p>
                </div>
              </div>
              {quizSubmitted && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="min-h-[38px] text-xs gap-1.5 rounded-xl"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة الاختبار</span>
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {QUIZ_QUESTIONS.map((q, qIdx) => (
                <div key={qIdx} className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
                  <h3 className="text-xs font-bold text-foreground leading-relaxed">
                    {qIdx + 1}. {q.question}
                  </h3>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = quizAnswers[qIdx] === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let btnStyle =
                        'bg-card border-border text-foreground hover:bg-accent hover:text-accent-foreground';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          btnStyle = 'bg-success/10 border-success text-foreground font-semibold';
                        } else if (isSelected) {
                          btnStyle = 'bg-destructive/10 border-destructive text-foreground';
                        } else {
                          btnStyle = 'bg-card border-border text-muted-foreground opacity-80';
                        }
                      } else if (isSelected) {
                        btnStyle = 'bg-primary text-primary-foreground border-primary font-semibold';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`w-full min-h-[44px] text-right px-3 py-2.5 text-xs rounded-xl border transition-colors leading-relaxed ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="p-2.5 rounded-xl bg-card border border-border text-[11px] text-muted-foreground leading-relaxed">
                      <span className="font-bold text-primary">التفسير العلمي: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {!quizSubmitted ? (
              <Button
                onClick={() => setQuizSubmitted(true)}
                disabled={answeredCount < QUIZ_QUESTIONS.length}
                className="w-full min-h-[44px] text-xs font-bold rounded-xl"
              >
                {answeredCount < QUIZ_QUESTIONS.length
                  ? `أجب عن جميع الأسئلة أولاً (${answeredCount}/${QUIZ_QUESTIONS.length})`
                  : 'تسليم الإجابات وتقييم الفهم'}
              </Button>
            ) : (
              <div className="rounded-2xl border border-primary/40 bg-background p-4 text-center space-y-2">
                <div className="text-sm font-bold text-foreground">
                  النتيجة: {quizScore} من {QUIZ_QUESTIONS.length}
                </div>
                <p className="text-xs text-muted-foreground">
                  {quizScore === QUIZ_QUESTIONS.length
                    ? 'أداء ممتاز! لقد أتقنت مبادئ الكيمياء التحليلية والمطيافية.'
                    : 'راجع التفسيرات العلمية أعلاه ثم أعد المحاولة لتحسين نتيجتك.'}
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageShell>
  );
};

export default AnalyticalChemistrySimulation;
