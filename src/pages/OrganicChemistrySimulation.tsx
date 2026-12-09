import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, RotateCcw, Eye, Atom, Compass, MonitorOff } from 'lucide-react';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';
import { detectWebGL } from '@/components/sim3d';

// Core Framework
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import CinematicCameraController, { CameraPreset } from '@/components/simulations/CinematicCameraController';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';

interface AtomData {
  element: 'C' | 'H' | 'O' | 'N' | 'Cl';
  pos: [number, number, number];
  name?: string;
}

interface BondData {
  from: number;
  to: number;
  type?: 'single' | 'double' | 'triple';
}

interface MoleculeConfig {
  id: string;
  name: string;
  arabicName: string;
  formula: string;
  category: string;
  atoms: AtomData[];
  bonds: BondData[];
  hybridization: string;
  geometry: string;
  bondAngle: number; // degrees
  dipoleMoment: number; // Debye
  molWeight: number; // g/mol
  torsionEnergy: number; // kJ/mol
  irFrequency: number; // cm^-1
  description: string;
}

// Atom color & radius palette according to CPK standards
const ATOM_PROPS = {
  C: { color: '#334155', glow: '#64748b', radiusStick: 0.42, radiusSpace: 0.95, label: 'C' },
  H: { color: '#f8fafc', glow: '#cbd5e1', radiusStick: 0.26, radiusSpace: 0.62, label: 'H' },
  O: { color: '#ef4444', glow: '#f87171', radiusStick: 0.38, radiusSpace: 0.88, label: 'O' },
  N: { color: '#3b82f6', glow: '#60a5fa', radiusStick: 0.40, radiusSpace: 0.90, label: 'N' },
  Cl: { color: '#10b981', glow: '#34d399', radiusStick: 0.46, radiusSpace: 1.05, label: 'Cl' },
};

const MOLECULES: MoleculeConfig[] = [
  {
    id: 'methane',
    name: 'Methane',
    arabicName: 'الميثان (CH₄)',
    formula: 'CH₄',
    category: 'ألكان هيدروكربوني مشبع',
    hybridization: 'sp³',
    geometry: 'رباعي الأوجه منتظم (Tetrahedral)',
    bondAngle: 109.5,
    dipoleMoment: 0.0,
    molWeight: 16.04,
    torsionEnergy: 12.5,
    irFrequency: 3019,
    description: 'أبسط مركب عضوي وهيدروكربون، تتخذ فيه أربع روابط C-H زوايا متساوية 109.5° لتقليل التنافر الإلكتروني.',
    atoms: [
      { element: 'C', pos: [0, 0, 0] },
      { element: 'H', pos: [0, 1.25, 0] },
      { element: 'H', pos: [1.18, -0.42, 0] },
      { element: 'H', pos: [-0.59, -0.42, 1.02] },
      { element: 'H', pos: [-0.59, -0.42, -1.02] },
    ],
    bonds: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 0, to: 4 },
    ]
  },
  {
    id: 'ethene',
    name: 'Ethene',
    arabicName: 'الإيثين (C₂H₄)',
    formula: 'C₂H₄',
    category: 'ألكين غير مشبع (رابطة مزدوجة)',
    hybridization: 'sp²',
    geometry: 'مثلثي مستوٍ (Trigonal Planar)',
    bondAngle: 121.3,
    dipoleMoment: 0.0,
    molWeight: 28.05,
    torsionEnergy: 265.0, // High barrier due to pi bond
    irFrequency: 1623,
    description: 'يحتوي على رابطة تساهمية ثنائية (واحدة سيجما σ وواحدة باي π)، مما يمنع الدوران الحر ويفرض بنية مسطحة تماماً.',
    atoms: [
      { element: 'C', pos: [-0.75, 0, 0] },
      { element: 'C', pos: [0.75, 0, 0] },
      { element: 'H', pos: [-1.4, 0.95, 0] },
      { element: 'H', pos: [-1.4, -0.95, 0] },
      { element: 'H', pos: [1.4, 0.95, 0] },
      { element: 'H', pos: [1.4, -0.95, 0] },
    ],
    bonds: [
      { from: 0, to: 1, type: 'double' },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 4 },
      { from: 1, to: 5 },
    ]
  },
  {
    id: 'ethyne',
    name: 'Ethyne (Acetylene)',
    arabicName: 'الأسيتيلين / الإيثاين (C₂H₂)',
    formula: 'C₂H₂',
    category: 'ألكاين غير مشبع (رابطة ثلاثية)',
    hybridization: 'sp',
    geometry: 'خطي متناظر (Linear)',
    bondAngle: 180.0,
    dipoleMoment: 0.0,
    molWeight: 26.04,
    torsionEnergy: 380.0,
    irFrequency: 2110,
    description: 'يحتوي على رابطة ثلاثية فائقة القوة (رابطة σ ورابطتا π متعامدتان)، بزاوية خطية تامة 180° ونشاط كيميائي عالٍ.',
    atoms: [
      { element: 'C', pos: [-0.65, 0, 0] },
      { element: 'C', pos: [0.65, 0, 0] },
      { element: 'H', pos: [-1.75, 0, 0] },
      { element: 'H', pos: [1.75, 0, 0] },
    ],
    bonds: [
      { from: 0, to: 1, type: 'triple' },
      { from: 0, to: 2 },
      { from: 1, to: 3 },
    ]
  },
  {
    id: 'ethanol',
    name: 'Ethanol',
    arabicName: 'الإيثانول (C₂H₅OH)',
    formula: 'C₂H₅OH',
    category: 'كحول أليفاتي قطبي',
    hybridization: 'sp³',
    geometry: 'مائل حول الأكسجين (Bent / Tetrahedral)',
    bondAngle: 104.5,
    dipoleMoment: 1.69,
    molWeight: 46.07,
    torsionEnergy: 18.2,
    irFrequency: 3350, // O-H broad stretch
    description: 'كحول يحتوي على مجموعة هيدروكسيل (-OH) مانحة لرابطة هيدروجينية، مما يمنحه قطبية عالية وقابلية امتزاج تامة بالماء.',
    atoms: [
      { element: 'C', pos: [-1.2, -0.2, 0] },
      { element: 'C', pos: [0.2, 0.4, 0] },
      { element: 'O', pos: [1.35, -0.45, 0] },
      { element: 'H', pos: [2.15, -0.1, 0] },
      { element: 'H', pos: [-1.25, -1.25, 0] },
      { element: 'H', pos: [-1.65, 0.25, 0.9] },
      { element: 'H', pos: [-1.65, 0.25, -0.9] },
      { element: 'H', pos: [0.25, 1.05, 0.9] },
      { element: 'H', pos: [0.25, 1.05, -0.9] },
    ],
    bonds: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 0, to: 4 },
      { from: 0, to: 5 },
      { from: 0, to: 6 },
      { from: 1, to: 7 },
      { from: 1, to: 8 },
    ]
  },
  {
    id: 'acetic_acid',
    name: 'Acetic Acid',
    arabicName: 'حمض الخليك / الأسيتيك (CH₃COOH)',
    formula: 'CH₃COOH',
    category: 'حمض كربوكسيلي',
    hybridization: 'sp² / sp³',
    geometry: 'مستوٍ عند الكربون الكربونيلي',
    bondAngle: 120.0,
    dipoleMoment: 1.74,
    molWeight: 60.05,
    torsionEnergy: 21.0,
    irFrequency: 1715, // Carbonyl stretch
    description: 'حمض كربوكسيلي يتضمن مجموعة كربونيل (C=O) وهيدروكسيل (-OH) متصلين بنفس الكربون، مما يمنحه خواص حامضية ورنين إلكتروني.',
    atoms: [
      { element: 'C', pos: [-1.25, 0, 0] },
      { element: 'C', pos: [0.25, 0.1, 0] },
      { element: 'O', pos: [0.85, 1.25, 0] }, // carbonyl
      { element: 'O', pos: [0.95, -1.05, 0] }, // hydroxyl
      { element: 'H', pos: [1.88, -0.95, 0] },
      { element: 'H', pos: [-1.65, -0.95, 0] },
      { element: 'H', pos: [-1.55, 0.55, 0.9] },
      { element: 'H', pos: [-1.55, 0.55, -0.9] },
    ],
    bonds: [
      { from: 0, to: 1 },
      { from: 1, to: 2, type: 'double' },
      { from: 1, to: 3 },
      { from: 3, to: 4 },
      { from: 0, to: 5 },
      { from: 0, to: 6 },
      { from: 0, to: 7 },
    ]
  },
  {
    id: 'benzene',
    name: 'Benzene',
    arabicName: 'البنزين العطري (C₆H₆)',
    formula: 'C₆H₆',
    category: 'مركب أروماتي بحلقة رنينية سداسية',
    hybridization: 'sp²',
    geometry: 'حلقي سداسي مستوٍ (Planar Hexagonal)',
    bondAngle: 120.0,
    dipoleMoment: 0.0,
    molWeight: 78.11,
    torsionEnergy: 152.0, // High resonance energy
    irFrequency: 1480,
    description: 'أيقونة الكيمياء العضوية، ست ذرات كربون في حلقة سداسية تتشارك 6 إلكترونات باي متمركزة في سحابة رنينية فوق وتحت مستوى الحلقة.',
    atoms: [
      ...Array.from({ length: 6 }, (_, i) => {
        const angle = (i * Math.PI) / 3;
        return {
          element: 'C' as const,
          pos: [1.45 * Math.cos(angle), 1.45 * Math.sin(angle), 0] as [number, number, number],
        };
      }),
      ...Array.from({ length: 6 }, (_, i) => {
        const angle = (i * Math.PI) / 3;
        return {
          element: 'H' as const,
          pos: [2.55 * Math.cos(angle), 2.55 * Math.sin(angle), 0] as [number, number, number],
        };
      }),
    ],
    bonds: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 0 },
      { from: 0, to: 6 },
      { from: 1, to: 7 },
      { from: 2, to: 8 },
      { from: 3, to: 9 },
      { from: 4, to: 10 },
      { from: 5, to: 11 },
    ]
  },
  {
    id: 'alanine',
    name: 'Alanine (Chiral)',
    arabicName: 'الألانين اللامتناظر (L/D Alanine)',
    formula: 'CH₃CH(NH₂)COOH',
    category: 'حمض أميني كايرالي (Chiral Stereocenter)',
    hybridization: 'sp³',
    geometry: 'مركز تماثل فراغي كايرالي (Stereocenter)',
    bondAngle: 109.5,
    dipoleMoment: 2.15,
    molWeight: 89.09,
    torsionEnergy: 24.5,
    irFrequency: 1680,
    description: 'حمض أميني كايرالي، كربونه المركزي متصل بأربع مجموعات مختلفة (-H, -CH₃, -NH₂, -COOH). لا ينطبق على صورته في المرآة (مركبان فراغيان Enantiomers).',
    atoms: [
      { element: 'C', pos: [0, 0, 0], name: 'Cα' },
      { element: 'H', pos: [0, 0, -1.15] },
      { element: 'N', pos: [-1.2, 0.7, 0.4] },
      { element: 'H', pos: [-1.8, 0.2, 0.95] },
      { element: 'H', pos: [-1.2, 1.6, 0.6] },
      { element: 'C', pos: [1.3, 0.6, 0.2] },
      { element: 'O', pos: [1.8, 1.6, -0.2] },
      { element: 'O', pos: [1.8, -0.4, 0.8] },
      { element: 'H', pos: [2.6, -0.3, 0.9] },
      { element: 'C', pos: [-0.2, -1.4, 0.5] },
      { element: 'H', pos: [-1.15, -1.8, 0.2] },
      { element: 'H', pos: [0.6, -1.9, 0.1] },
      { element: 'H', pos: [-0.2, -1.4, 1.55] },
    ],
    bonds: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 2, to: 3 },
      { from: 2, to: 4 },
      { from: 0, to: 5 },
      { from: 5, to: 6, type: 'double' },
      { from: 5, to: 7 },
      { from: 7, to: 8 },
      { from: 0, to: 9 },
      { from: 9, to: 10 },
      { from: 9, to: 11 },
      { from: 9, to: 12 },
    ]
  }
];

// 3D Cylinder Bond Component
const Bond3D: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  type?: 'single' | 'double' | 'triple';
  color?: string;
}> = ({ start, end, type = 'single', color = '#94a3b8' }) => {
  const p1 = useMemo(() => new THREE.Vector3(...start), [start]);
  const p2 = useMemo(() => new THREE.Vector3(...end), [end]);
  const dir = useMemo(() => new THREE.Vector3().subVectors(p2, p1), [p1, p2]);
  const len = dir.length();
  const mid = useMemo(() => new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5), [p1, p2]);

  const quaternion = useMemo(() => {
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    q.setFromUnitVectors(up, dir.clone().normalize());
    return q;
  }, [dir]);

  const perp = useMemo(() => {
    const p = new THREE.Vector3(0, 0, 1).cross(dir).normalize().multiplyScalar(0.09);
    if (p.lengthSq() < 0.001) {
      p.set(1, 0, 0).cross(dir).normalize().multiplyScalar(0.09);
    }
    return p;
  }, [dir]);

  if (type === 'double') {
    const mid1 = mid.clone().add(perp);
    const mid2 = mid.clone().sub(perp);
    return (
      <group>
        <mesh position={mid1} quaternion={quaternion}>
          <cylinderGeometry args={[0.04, 0.04, len, 12]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={mid2} quaternion={quaternion}>
          <cylinderGeometry args={[0.04, 0.04, len, 12]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (type === 'triple') {
    const mid1 = mid.clone().add(perp);
    const mid2 = mid.clone().sub(perp);
    return (
      <group>
        <mesh position={mid} quaternion={quaternion}>
          <cylinderGeometry args={[0.035, 0.035, len, 12]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={mid1} quaternion={quaternion}>
          <cylinderGeometry args={[0.035, 0.035, len, 12]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={mid2} quaternion={quaternion}>
          <cylinderGeometry args={[0.035, 0.035, len, 12]} />
          <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[0.055, 0.055, len, 16]} />
      <meshStandardMaterial color={color} metalness={0.4} roughness={0.35} />
    </mesh>
  );
};

// 3D Molecular Mesh Viewer
const MolecularEngine3D: React.FC<{
  molecule: MoleculeConfig;
  renderMode: 'ballStick' | 'spaceFill' | 'wireframe';
  showLabels: boolean;
  isChiralFlipped: boolean;
  temperature: number;
  isPlaying: boolean;
}> = ({ molecule, renderMode, showLabels, isChiralFlipped, temperature, isPlaying }) => {
  const groupRef = useRef<THREE.Group>(null);

  // Compute thermal vibration and rotation
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (isPlaying) {
      // Natural thermal tumble
      const rotSpeed = 0.35 + (temperature / 100) * 0.4;
      groupRef.current.rotation.y += delta * rotSpeed;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.8) * 0.15;
    }
  });

  // Calculate coordinates with chirality reflection if enabled
  const atomsTransformed = useMemo(() => {
    return molecule.atoms.map(atom => {
      const x = atom.pos[0];
      const y = atom.pos[1];
      const z = isChiralFlipped ? -atom.pos[2] : atom.pos[2];
      return { ...atom, pos: [x, y, z] as [number, number, number] };
    });
  }, [molecule, isChiralFlipped]);

  return (
    <group ref={groupRef}>
      {/* Benzene pi resonance delocalized rings */}
      {molecule.id === 'benzene' && (
        <group>
          {/* Upper Pi cloud */}
          <mesh position={[0, 0, 0.45]}>
            <torusGeometry args={[1.35, 0.12, 16, 64]} />
            <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.6} transparent opacity={0.65} />
          </mesh>
          {/* Lower Pi cloud */}
          <mesh position={[0, 0, -0.45]}>
            <torusGeometry args={[1.35, 0.12, 16, 64]} />
            <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.6} transparent opacity={0.65} />
          </mesh>
        </group>
      )}

      {/* Render Bonds (Ball & Stick mode or Wireframe) */}
      {renderMode !== 'spaceFill' &&
        molecule.bonds.map((bond, idx) => {
          const start = atomsTransformed[bond.from]?.pos;
          const end = atomsTransformed[bond.to]?.pos;
          if (!start || !end) return null;
          return (
            <Bond3D
              key={`bond-${idx}-${bond.from}-${bond.to}`}
              start={start}
              end={end}
              type={bond.type}
              color={renderMode === 'wireframe' ? '#38bdf8' : '#94a3b8'}
            />
          );
        })}

      {/* Render Atoms */}
      {atomsTransformed.map((atom, idx) => {
        const props = ATOM_PROPS[atom.element];
        const radius = renderMode === 'spaceFill' ? props.radiusSpace : props.radiusStick;

        return (
          <group key={`atom-${idx}-${atom.element}`} position={atom.pos}>
            <mesh>
              <sphereGeometry args={[radius, 32, 32]} />
              <meshStandardMaterial
                color={props.color}
                emissive={props.glow}
                emissiveIntensity={0.2}
                metalness={atom.element === 'C' ? 0.3 : 0.1}
                roughness={0.25}
                wireframe={renderMode === 'wireframe'}
              />
            </mesh>

            {/* Subtle Aura Halo */}
            <mesh scale={1.08}>
              <sphereGeometry args={[radius, 16, 16]} />
              <meshBasicMaterial
                color={props.glow}
                transparent
                opacity={0.12}
                side={THREE.BackSide}
              />
            </mesh>

            {/* In-scene 3D Atom Label */}
            {showLabels && (
              <Html distanceFactor={10} position={[0, radius + 0.25, 0]} center>
                <div className="bg-slate-900/90 text-white border border-slate-700 rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold shadow-lg pointer-events-none select-none whitespace-nowrap">
                  {atom.name || props.label}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
};

const QUIZ_QUESTIONS = [
  {
    question: 'ما هو التهجين المداري لذرات الكربون في جزيء البنزين العطري (C₆H₆)؟',
    options: ['sp³', 'sp²', 'sp', 'dsp²'],
    correctIndex: 1,
    explanation: 'ذرات الكربون الست في البنزين ذات تهجين sp² مستوٍ بزاوية 120°، وتشارك إلكترون p المتبقي لتكوين سحابة رنينية غير متمركزة (delocalized).',
  },
  {
    question: 'لماذا لا يمكن للجزيئات ذات الروابط المزدوجة الدوران بحرية حول محور الرابطة كالألكانات؟',
    options: [
      'بسبب كبر كتلة ذرة الكربون',
      'بسبب تداخل الرابطة باي (π) الجانبي الذي ينكسر عند الالتواء',
      'بسبب التنافر مع الأكسجين',
      'بسبب انخفاض درجة الحرارة دائماً',
    ],
    correctIndex: 1,
    explanation: 'الرابطة باي تنتج من تداخل جانبي بين مدارات p المتوازية؛ وأي دوران يؤدي لكسر هذا التداخل مما يتطلب طاقة هائلة (~265 kJ/mol).',
  },
  {
    question: 'ما الشرط الأساسي لامتلاك الجزيء العضوي خاصية الكايرالية (Chirality) والنشاط الضوئي؟',
    options: [
      'احتوائه على رابطة ثلاثية فقط',
      'اتصال ذرة كربون مركزية بأربع مجموعات كيميائية مختلفة تماماً',
      'أن يكون وزنه المولي أكثر من 200 g/mol',
      'احتوائه على حلقة سداسية مغلقة',
    ],
    correctIndex: 1,
    explanation: 'مركز الكايرالية يتطلب كربوناً غير متناظر (Asymmetric Carbon) مرتبطاً بأربع مجموعات مختلفة بحيث لا ينطبق الجزيء على صورته في المرآة.',
  },
  {
    question: 'ما المجموعة الوظيفية المميزة في الكحولات؟',
    options: ['-COOH كربوكسيل', '-OH هيدروكسيل', '-NH₂ أمين', '-CHO ألدهيد'],
    correctIndex: 1,
    explanation: 'مجموعة الهيدروكسيل (-OH) هي المجموعة الوظيفية المميزة لكافة الكحولات مثل الميثانول والإيثانول.',
  },
  {
    question: 'ما الشكل الهندسي الفراغي وزاوية الرابطة المتوقعة في جزيء الميثان (CH₄)؟',
    options: [
      'خطي بزاوية 180°',
      'مثلثي مستوٍ بزاوية 120°',
      'رباعي الأوجه منتظم بزاوية 109.5°',
      'منحنٍ بزاوية 104.5°',
    ],
    correctIndex: 2,
    explanation: 'في الميثان يكون تهجين الكربون sp³ وترتبط أربع ذرات هيدروجين به لتشكّل رباعي أوجه منتظم (Tetrahedral) بزاوية 109.5° لتقليل التنافر الإلكتروني.',
  },
  {
    question: 'ما نوع التهجين والهندسة الجزيئية لذرتي الكربون في الأسيتيلين / الإيثاين (C₂H₂)؟',
    options: [
      'تهجين sp وهندسة خطية بزاوية 180°',
      'تهجين sp² وهندسة مثلثية مستوية بزاوية 120°',
      'تهجين sp³ وهندسة رباعية الأوجه',
      'تهجين sp² وهندسة حلقية سداسية',
    ],
    correctIndex: 0,
    explanation: 'الرابطة الثلاثية بين ذرتي الكربون في الإيثاين تفرض تهجيناً من نوع sp وهندسة خطية متناظرة بزاوية رابطة تبلغ 180°.',
  },
  {
    question: 'ممّ تتكون الرابطة التساهمية الثلاثية بين ذرتي الكربون في جزيء الإيثاين (C₂H₂)؟',
    options: [
      'ثلاث روابط سيجما (σ)',
      'ثلاث روابط باي (π)',
      'رابطة سيجما (σ) واحدة ورابطتي باي (π) متعامدتين',
      'رابطتي سيجما (σ) ورابطة باي (π) واحدة',
    ],
    correctIndex: 2,
    explanation: 'الرابطة الثلاثية تتكون دائماً من رابطة سيجما محورية واحدة ورابطتي باي جانبيتين متعامدتين، مما يمنحها قوة عالية وطولاً قصيراً.',
  },
  {
    question: 'لماذا يمتلك الإيثانول (C₂H₅OH) عزم ثنائي قطب مرتفعاً (1.69 D) ويذوب تماماً في الماء؟',
    options: [
      'لأنه مركب متناظر تماماً كالميثان',
      'لوجود مجموعة الهيدروكسيل (-OH) القطبية القادرة على تكوين روابط هيدروجينية',
      'لأنه يحتوي على حلقة بنزين أروماتية',
      'لأن كتلته المولية أقل من كتلة الميثان',
    ],
    correctIndex: 1,
    explanation: 'الفرق الكبير في السالبية الكهربائية بين الأكسجين والهيدروجين في مجموعة (-OH) يكسب الإيثانول قطبية واضحة ويسمح له بتكوين روابط هيدروجينية مع جزيئات الماء.',
  },
  {
    question: 'ما المجموعتان المرتبطتان بذرة الكربون الوظيفية في حمض الخليك (CH₃COOH)؟',
    options: [
      'مجموعة أمين (-NH₂) ومجموعة ميثيل (-CH₃)',
      'مجموعة كربونيل (C=O) ومجموعة هيدروكسيل (-OH)',
      'رابطة ثلاثية (C≡C) وذرة كلور (-Cl)',
      'مجموعتا هيدروكسيل فقط دون رابطة مزدوجة',
    ],
    correctIndex: 1,
    explanation: 'مجموعة الكربوكسيل (-COOH) في الأحماض الكربوكسيلية تجمع بين مجموعة كربونيل (C=O) ومجموعة هيدروكسيل (-OH) على ذرة الكربون نفسها.',
  },
  {
    question: 'ما السبب الرئيس وراء الثبات الكيميائي الاستثنائي لحلقة البنزين (طاقة رنين ~152 kJ/mol)؟',
    options: [
      'احتواؤه على روابط أحادية فقط دون إلكترونات باي',
      'عدم تمركز 6 إلكترونات باي (π) في سحابة رنينية مشتركة فوق وتحت الحلقة',
      'امتلاكه عزم ثنائي قطب عالٍ جداً',
      'كونه جزيئاً غير مستوٍ شديد الالتواء',
    ],
    correctIndex: 1,
    explanation: 'تتوزع إلكترونات باي الست بالتساوي حول ذرات الكربون الست في حلقة البنزين، مما يخفض طاقة الجزيء ويمنحه استقراراً أروماتياً فائقاً.',
  },
  {
    question: 'كيف يوصف المتشاكلان المرآويان (L-Alanine و D-Alanine) لحمض الألانين؟',
    options: [
      'لهما صيغتان جزيئيتان مختلفتان تماماً',
      'يمثل كل منهما صورة مرآوية للآخر ولا ينطبقان فراغياً (Enantiomers)',
      'ينطبقان تماماً عند تدوير أحدهما بزاوية 180°',
      'يختلفان في عدد ذرات الكربون والأكسجين',
    ],
    correctIndex: 1,
    explanation: 'الإنانتيومرات (Enantiomers) زوج من المتشاكلات الفراغية يمثل كل منهما صورة مرآوية غير منطبقة للآخر حول مركز كايرالي.',
  },
  {
    question: 'لماذا يساوي عزم ثنائي القطب الكلي صفراً (0.0 D) في كل من الميثان والإيثين والبنزين؟',
    options: [
      'لأنها لا تحتوي على ذرات هيدروجين',
      'بسبب التناظر الهندسي للجزيء بحيث تلغي عزوم الروابط بعضها بعضاً',
      'لأنها جميعاً مركبات أيونية صلبة',
      'لأن درجة حرارتها ثابتة عند 25°C',
    ],
    correctIndex: 1,
    explanation: 'التوزيع الفراغي المتناظر للروابط في الميثان (رباعي أوجه) والإيثين (مستوٍ متناظر) والبنزين (سداسي منتظم) يجعل المحصلة المتجهية لعزوم الروابط تساوي صفراً.',
  },
  {
    question: 'في مطيافية الأشعة تحت الحمراء (IR)، ما الرابطة المسؤولة عن الامتصاص القوي بالقرب من 1715 cm⁻¹ في حمض الخليك؟',
    options: [
      'الرابطة الأحادية C-C',
      'الرابطة المزدوجة للكربونيل C=O',
      'الرابطة الثلاثية C≡C',
      'الرابطة C-H الألكانية فقط',
    ],
    correctIndex: 1,
    explanation: 'تُعد حزمة الامتصاص القوية والحادة حول 1700–1725 cm⁻¹ بصمة طيفية مميزة لتمدد رابطة الكربونيل (C=O) في الأحماض الكربوكسيلية والكيتونات.',
  },
  {
    question: 'ما الظاهرة الفراغية التي تنشأ مباشرة بسبب منع الدوران الحر حول الرابطة المزدوجة في الألكينات؟',
    options: [
      'التماكب الهندسي (Cis / Trans Isomerism)',
      'تحول الألكين تلقائياً إلى ألكان مشبع',
      'انعدام الكتلة المولية للجزيء',
      'اختفاء الرابطة سيجما تماماً',
    ],
    correctIndex: 0,
    explanation: 'تقييد الدوران حول الرابطة المزدوجة (C=C) يثبت مواقع المجموعات المرتبطة في الفراغ، مما ينتج متشاكلات هندسية من نوع سيس (Cis) وترانس (Trans).',
  },
  {
    question: 'ما الميزة الأساسية لطراز العرض «فان دير فالس» (Space-Filling) مقارنة بطراز «العصي والكرات»؟',
    options: [
      'يُظهر الحجم الفراغي الحقيقي الذي تشغله السحب الإلكترونية للذرات والإعاقة الفراغية',
      'يخفي الذرات ويُظهر الروابط الكيميائية فقط',
      'يغير الصيغة الكيميائية للجزيء إلى مركب آخر',
      'يُستخدم فقط مع الجزيئات الخطية مثل الإيثاين',
    ],
    correctIndex: 0,
    explanation: 'نموذج ملء الفراغ (فان دير فالس) يعكس أنصاف الأقطار الحقيقية للذرات وحجم السحابة الإلكترونية، مما يساعد في فهم الإعاقة الفراغية والتلاؤم مع المستقبلات الحيوية.',
  },
];

// Error boundary to gracefully fall back to 2D if WebGL throws during Canvas init
class WebGLErrorBoundary extends React.Component<
  { onError: () => void; fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onError: () => void; fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Interactive 2D Canvas Molecular Viewer (WebGL fallback)
const MolecularFallback2D: React.FC<{
  molecule: MoleculeConfig;
  renderMode: 'ballStick' | 'spaceFill' | 'wireframe';
  showLabels: boolean;
  isChiralFlipped: boolean;
  temperature: number;
  isPlaying: boolean;
  reason?: string;
}> = ({ molecule, renderMode, showLabels, isChiralFlipped, temperature, isPlaying, reason }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef({ y: 0.4, x: 0.25 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const project = (x: number, y: number, z: number, w: number, h: number) => {
      const cosY = Math.cos(rotationRef.current.y);
      const sinY = Math.sin(rotationRef.current.y);
      const cosX = Math.cos(rotationRef.current.x);
      const sinX = Math.sin(rotationRef.current.x);

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y1 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      const fov = 5.5;
      const depth = fov / Math.max(1.5, fov - z2);
      const scale = Math.min(w, h) * 0.145 * depth;

      return {
        sx: w / 2 + x1 * scale,
        sy: h / 2 - y1 * scale,
        z: z2,
        scale,
      };
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlaying && !dragRef.current.active) {
        const rotSpeed = 0.35 + (temperature / 100) * 0.4;
        rotationRef.current.y += dt * rotSpeed;
        rotationRef.current.x = 0.25 + Math.sin(now * 0.0008) * 0.15;
      }

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(300, Math.round(rect.width * dpr));
      const targetH = Math.max(300, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width || 640;
      const h = rect.height || 480;

      // Dark radial lab backdrop
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle grid
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Transform atoms
      const projected = molecule.atoms.map((atom, idx) => {
        const zVal = isChiralFlipped ? -atom.pos[2] : atom.pos[2];
        const p = project(atom.pos[0], atom.pos[1], zVal, w, h);
        return { atom, idx, ...p };
      });

      // Benzene pi-resonance rings (projected ellipse)
      if (molecule.id === 'benzene') {
        [-0.45, 0.45].forEach((zRing) => {
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.55)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const ang = (i / 48) * Math.PI * 2;
            const pt = project(1.35 * Math.cos(ang), 1.35 * Math.sin(ang), zRing, w, h);
            if (i === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.closePath();
          ctx.stroke();
        });
      }

      // Build depth-sorted draw list (bonds + atoms)
      type DrawItem =
        | { kind: 'bond'; z: number; from: (typeof projected)[number]; to: (typeof projected)[number]; type?: 'single' | 'double' | 'triple' }
        | { kind: 'atom'; z: number; item: (typeof projected)[number] };

      const items: DrawItem[] = [];

      if (renderMode !== 'spaceFill') {
        molecule.bonds.forEach((bond) => {
          const from = projected[bond.from];
          const to = projected[bond.to];
          if (!from || !to) return;
          items.push({ kind: 'bond', z: (from.z + to.z) / 2, from, to, type: bond.type });
        });
      }

      projected.forEach((p) => {
        items.push({ kind: 'atom', z: p.z, item: p });
      });

      items.sort((a, b) => a.z - b.z);

      items.forEach((entry) => {
        if (entry.kind === 'bond') {
          const { from, to, type } = entry;
          const dx = to.sx - from.sx;
          const dy = to.sy - from.sy;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 4.5;
          const ny = (dx / len) * 4.5;

          ctx.strokeStyle = renderMode === 'wireframe' ? '#38bdf8' : '#94a3b8';
          ctx.lineCap = 'round';

          const drawLine = (ox: number, oy: number, width: number) => {
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(from.sx + ox, from.sy + oy);
            ctx.lineTo(to.sx + ox, to.sy + oy);
            ctx.stroke();
          };

          if (type === 'double') {
            drawLine(nx, ny, 3.2);
            drawLine(-nx, -ny, 3.2);
          } else if (type === 'triple') {
            drawLine(0, 0, 2.8);
            drawLine(nx * 1.25, ny * 1.25, 2.8);
            drawLine(-nx * 1.25, -ny * 1.25, 2.8);
          } else {
            drawLine(0, 0, 4.5);
          }
        } else {
          const { atom, sx, sy, scale } = entry.item;
          const props = ATOM_PROPS[atom.element];
          const baseRadius = renderMode === 'spaceFill' ? props.radiusSpace : props.radiusStick;
          const r = Math.max(8, baseRadius * scale * 0.72);

          if (renderMode === 'wireframe') {
            ctx.strokeStyle = props.glow;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(sx, sy, r, r * 0.45, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            // Soft halo
            const halo = ctx.createRadialGradient(sx, sy, r * 0.3, sx, sy, r * 1.4);
            halo.addColorStop(0, `${props.glow}44`);
            halo.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(sx, sy, r * 1.4, 0, Math.PI * 2);
            ctx.fill();

            // Shaded 3D-like sphere
            const grad = ctx.createRadialGradient(sx - r * 0.32, sy - r * 0.32, r * 0.08, sx, sy, r);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.32, props.glow);
            grad.addColorStop(0.75, props.color);
            grad.addColorStop(1, '#020617');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
          }

          if (showLabels) {
            const label = atom.name || props.label;
            ctx.font = 'bold 11px monospace';
            const tw = ctx.measureText(label).width + 10;
            const lx = sx - tw / 2;
            const ly = sy - r - 20;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = 'rgba(100, 116, 139, 0.7)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(lx, ly, tw, 17, 4);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, sx, ly + 8.5);
          }
        }
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [molecule, renderMode, showLabels, isChiralFlipped, temperature, isPlaying]);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          const dy = e.clientY - dragRef.current.lastY;
          rotationRef.current.y += dx * 0.01;
          rotationRef.current.x = Math.max(-1.4, Math.min(1.4, rotationRef.current.x + dy * 0.01));
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
      />
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-amber-950/85 text-amber-200 border border-amber-500/40 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] max-w-[260px]">
        <MonitorOff className="w-3.5 h-3.5 shrink-0 text-amber-400" />
        <span>{reason || 'وضع العرض التفاعلي 2D (WebGL غير متاح على هذا الجهاز — اسحب لتدوير الجزيء)'}</span>
      </div>
    </div>
  );
};

export const OrganicChemistrySimulation: React.FC = () => {
  const webglSupported = useMemo(() => detectWebGL(), []);
  const [webglFailed, setWebglFailed] = useState(false);
  const [webglReason, setWebglReason] = useState<string | undefined>(undefined);
  const [selectedMoleculeIdx, setSelectedMoleculeIdx] = useState(0);
  const [renderMode, setRenderMode] = useState<'ballStick' | 'spaceFill' | 'wireframe'>('ballStick');
  const [isPlaying, setIsPlaying] = useState(true);
  const [temperature, setTemperature] = useState(25); // Celsius
  const [showLabels, setShowLabels] = useState(true);
  const [isChiralFlipped, setIsChiralFlipped] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');

  const canUseWebGL = webglSupported && !webglFailed;
  const currentMolecule = MOLECULES[selectedMoleculeIdx];

  // Dynamic telemetry metrics for HUD (aligned with CyberLabHUD's progressPercent & color props)
  const hudMetrics = useMemo(() => {
    const clampPct = (val: number, min: number, max: number) =>
      Math.round(Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)));

    return [
      {
        id: 'angle',
        label: 'زاوية الروابط',
        value: currentMolecule.bondAngle,
        unit: '°',
        color: 'text-emerald-600 dark:text-emerald-400',
        progressPercent: clampPct(currentMolecule.bondAngle, 90, 180),
      },
      {
        id: 'dipole',
        label: 'عزم ثنائي القطب',
        value: currentMolecule.dipoleMoment,
        unit: 'Debye',
        color: currentMolecule.dipoleMoment > 1.5 ? 'text-amber-600 dark:text-amber-400' : 'text-cyan-600 dark:text-cyan-400',
        progressPercent: clampPct(currentMolecule.dipoleMoment, 0, 3.0),
      },
      {
        id: 'molweight',
        label: 'الكتلة المولية',
        value: currentMolecule.molWeight,
        unit: 'g/mol',
        color: 'text-sky-600 dark:text-sky-400',
        progressPercent: clampPct(currentMolecule.molWeight, 10, 100),
      },
      {
        id: 'torsion',
        label: 'طاقة الالتواء والتهجين',
        value: currentMolecule.torsionEnergy,
        unit: 'kJ/mol',
        color: currentMolecule.torsionEnergy > 200 ? 'text-rose-600 dark:text-rose-400' : 'text-teal-600 dark:text-teal-400',
        progressPercent: clampPct(currentMolecule.torsionEnergy, 0, 400),
      },
    ];
  }, [currentMolecule]);

  // Gamified Challenges
  const challenges: Challenge[] = useMemo(() => {
    return [
      {
        id: 'unsaturated_hydrocarbon',
        title: 'استكشاف الهيدروكربونات غير المشبعة (sp² / sp)',
        description: 'انتقل إلى جزيء الإيثين (C₂H₄) أو الأسيتيلين (C₂H₂) وتفحص الرابطة المزدوجة أو الثلاثية لتقييم منع الدوران الحر وزاوية الرابطة.',
        targetDescription: 'اختيار الإيثين (C₂H₄) أو الأسيتيلين (C₂H₂)',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 150,
        checkSuccess: () => currentMolecule.id === 'ethene' || currentMolecule.id === 'ethyne',
      },
      {
        id: 'polar_functional_group',
        title: 'عزل مجموعة وظيفية عالية القطبية',
        description: 'قم باختيار مركب يحتوي على مجموعة كحولية (-OH) أو كربوكسيلية (-COOH) بحيث يتجاوز عزم ثنائي القطب 1.6 ديباي.',
        targetDescription: 'عزم ثنائي القطب ≥ 1.6 Debye (الإيثانول أو حمض الأسيتيك)',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 150,
        checkSuccess: () => currentMolecule.dipoleMoment >= 1.6,
      },
      {
        id: 'chiral_inversion',
        title: 'الكيمياء الفراغية وتماثل الإنانتيومر (Enantiomer)',
        description: 'انتقل إلى حمض الألانين وقم بعكس التماثل الفراغي للمركب لمشاهدة المتشاكل الضوئي المرآوي L-Alanine vs D-Alanine.',
        targetDescription: 'اختيار الألانين وتفعيل عكس التماثل المرآوي (Invert)',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 200,
        checkSuccess: () => currentMolecule.id === 'alanine' && isChiralFlipped,
      },
    ];
  }, [currentMolecule, isChiralFlipped]);

  const fallbackViewport = (
    <MolecularFallback2D
      molecule={currentMolecule}
      renderMode={renderMode}
      showLabels={showLabels}
      isChiralFlipped={isChiralFlipped}
      temperature={temperature}
      isPlaying={isPlaying}
      reason={webglReason}
    />
  );

  return (
    <SimulationLayout
      title="مختبر الكيمياء العضوية والفراغية 3D"
      titleGradient="from-emerald-400 via-teal-300 to-cyan-400"
      backgroundGradient="from-slate-950 via-slate-900 to-emerald-950"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main 3D Canvas Viewport */}
        <div className="lg:col-span-2 space-y-4">
          <div
            data-preserve-dark
            className="relative w-full h-[420px] sm:h-[520px] rounded-2xl overflow-hidden border border-border bg-slate-950 shadow-xl"
          >
            {/* Real-time 3D Scene with automatic WebGL fallback */}
            {canUseWebGL ? (
              <WebGLErrorBoundary
                fallback={fallbackViewport}
                onError={() => {
                  setWebglFailed(true);
                  setWebglReason('تعذّر تشغيل WebGL؛ تم التحويل تلقائياً إلى العرض التفاعلي 2D.');
                }}
              >
                <Canvas
                  camera={{ position: [0, 1.5, 6], fov: 45 }}
                  onCreated={({ gl }) => {
                    gl.domElement.addEventListener('webglcontextlost', (e) => {
                      e.preventDefault();
                      setWebglFailed(true);
                      setWebglReason('فُقد سياق WebGL؛ تم التحويل تلقائياً إلى العرض التفاعلي 2D.');
                    });
                  }}
                >
                  <ambientLight intensity={0.7} />
                  <pointLight position={[10, 10, 10]} intensity={1.2} />
                  <pointLight position={[-10, -10, -5]} intensity={0.6} color="#34d399" />
                  <directionalLight position={[0, 8, 4]} intensity={0.8} />

                  <CinematicCameraController preset={cameraPreset} />

                  <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.3}>
                    <MolecularEngine3D
                      molecule={currentMolecule}
                      renderMode={renderMode}
                      showLabels={showLabels}
                      isChiralFlipped={isChiralFlipped}
                      temperature={temperature}
                      isPlaying={isPlaying}
                    />
                  </Float>

                  <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
                </Canvas>
              </WebGLErrorBoundary>
            ) : (
              fallbackViewport
            )}

            {/* Live Camera Presets Floating Pill (3D mode) */}
            {canUseWebGL && (
              <div className="absolute top-4 left-4 z-20 flex flex-wrap gap-1.5 bg-slate-900/85 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/60 shadow-lg">
                <Button
                  size="sm"
                  variant={cameraPreset === 'overview' ? 'default' : 'ghost'}
                  onClick={() => setCameraPreset('overview')}
                  className="h-7 text-xs px-2.5 text-emerald-300"
                >
                  شامل
                </Button>
                <Button
                  size="sm"
                  variant={cameraPreset === 'microscopic' ? 'default' : 'ghost'}
                  onClick={() => setCameraPreset('microscopic')}
                  className="h-7 text-xs px-2.5 text-emerald-300"
                >
                  ذري دقيق
                </Button>
                <Button
                  size="sm"
                  variant={cameraPreset === 'flow' ? 'default' : 'ghost'}
                  onClick={() => setCameraPreset('flow')}
                  className="h-7 text-xs px-2.5 text-emerald-300"
                >
                  محور الرابطة
                </Button>
                <Button
                  size="sm"
                  variant={cameraPreset === 'orbit360' ? 'default' : 'ghost'}
                  onClick={() => setCameraPreset('orbit360')}
                  className="h-7 text-xs px-2.5 text-emerald-300"
                >
                  دوران 360°
                </Button>
              </div>
            )}

            {/* Quick Render Modes & Playback Overlay */}
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto z-20 flex flex-wrap items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsPlaying(!isPlaying)}
                className="h-8 w-8 p-0 text-emerald-400 hover:text-emerald-300"
                title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setIsChiralFlipped(false);
                  setTemperature(25);
                }}
                className="h-8 w-8 p-0 text-slate-400 hover:text-white"
                title="إعادة ضبط"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <div className="h-4 w-px bg-slate-700 mx-1" />
              <span className="text-[11px] text-slate-400 font-mono">طراز العرض:</span>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant={renderMode === 'ballStick' ? 'default' : 'ghost'}
                  onClick={() => setRenderMode('ballStick')}
                  className={`h-7 text-xs px-2 ${
                    renderMode === 'ballStick'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                      : 'text-emerald-300 hover:bg-emerald-600/30'
                  }`}
                >
                  عصي وكرات
                </Button>
                <Button
                  size="sm"
                  variant={renderMode === 'spaceFill' ? 'default' : 'ghost'}
                  onClick={() => setRenderMode('spaceFill')}
                  className={`h-7 text-xs px-2 ${
                    renderMode === 'spaceFill'
                      ? 'bg-cyan-600 text-white hover:bg-cyan-500'
                      : 'text-cyan-300 hover:bg-cyan-600/30'
                  }`}
                >
                  فان دير فالس
                </Button>
                <Button
                  size="sm"
                  variant={renderMode === 'wireframe' ? 'default' : 'ghost'}
                  onClick={() => setRenderMode('wireframe')}
                  className={`h-7 text-xs px-2 ${
                    renderMode === 'wireframe'
                      ? 'bg-blue-600 text-white hover:bg-blue-500'
                      : 'text-blue-300 hover:bg-blue-600/30'
                  }`}
                >
                  هيكل شبكي
                </Button>
              </div>
            </div>
          </div>

          {/* CyberLab HUD — placed cleanly outside fixed-height Canvas container so it is never clipped */}
          <CyberLabHUD
            metrics={hudMetrics}
            title={`${currentMolecule.arabicName} • ${currentMolecule.hybridization}`}
            statusBadge={isPlaying ? 'رصد طيفي مباشر' : 'متوقف مؤقتاً'}
            waveformColor="#10b981"
            waveformSpeed={isPlaying ? Math.max(0.5, currentMolecule.irFrequency / 1500) : 0}
            oscilloscopeWaveform={isPlaying ? 'sine' : 'flat'}
          />

          {/* Molecule Selection Cards Bar */}
          <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Atom className="w-4 h-4 text-primary" />
                <span>اختر الجزيء العضوي للفحص المجسم:</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant={showLabels ? 'secondary' : 'outline'}
                  onClick={() => setShowLabels(!showLabels)}
                  className="h-7 text-xs rounded-lg gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showLabels ? 'إخفاء أسماء الذرات' : 'إظهار أسماء الذرات'}
                </Button>
                {currentMolecule.id === 'alanine' && (
                  <Button
                    size="sm"
                    variant={isChiralFlipped ? 'default' : 'outline'}
                    onClick={() => setIsChiralFlipped(!isChiralFlipped)}
                    className="h-7 text-xs rounded-lg gap-1"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    عكس التماثل المرآوي (Invert)
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {MOLECULES.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMoleculeIdx(idx);
                    setIsChiralFlipped(false);
                  }}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all ${
                    selectedMoleculeIdx === idx
                      ? 'border-primary bg-primary/10 shadow-sm text-foreground font-bold'
                      : 'border-border bg-muted/40 hover:bg-accent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span className="text-xs font-bold">{m.name}</span>
                  <span className="text-[11px] font-mono text-primary mt-0.5">{m.formula}</span>
                </button>
              ))}
            </div>

            {/* Molecule Detailed Spec Pill */}
            <div className="mt-3 p-3 rounded-xl bg-muted/40 border border-border text-xs flex flex-wrap items-center justify-between gap-3 text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="text-primary font-semibold">{currentMolecule.arabicName}:</span>
                <span className="text-foreground">{currentMolecule.description}</span>
              </div>
              <div className="flex items-center gap-4 font-mono">
                <span>التهجين: <strong className="text-primary">{currentMolecule.hybridization}</strong></span>
                <span>الشكل: <strong className="text-foreground">{currentMolecule.geometry}</strong></span>
              </div>
            </div>

            {/* Temperature Slider for Vibration Simulation */}
            <div className="pt-2 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="whitespace-nowrap">درجة الحرارة (الاهتزاز الحراري):</span>
              <Slider
                value={[temperature]}
                onValueChange={(val) => setTemperature(val[0])}
                min={-50}
                max={150}
                step={5}
                className="flex-1"
              />
              <span className="font-mono text-primary font-bold w-12 text-left">{temperature}°C</span>
            </div>
          </div>

          {/* Gamified Laboratory Challenges */}
          <LabChallengeEngine challenges={challenges} />
        </div>

        {/* Right Pedagogical & Interactive CoPilot Sidebar */}
        <div className="space-y-4">
          {/* AI Lab CoPilot */}
          <LiveAILabCoPilot
            experimentContext={{
              title: 'الكيمياء العضوية والفراغية',
              currentStep: `فحص جزيء ${currentMolecule.arabicName} ذو التهجين ${currentMolecule.hybridization}`,
              userAction: `استكشاف التوزيع الفراغي للروابط والزاوية ${currentMolecule.bondAngle}°`,
              activeMetrics: {
                molecule: currentMolecule.name,
                hybridization: currentMolecule.hybridization,
                bondAngle: `${currentMolecule.bondAngle}°`,
                dipoleMoment: `${currentMolecule.dipoleMoment} D`,
                molWeight: `${currentMolecule.molWeight} g/mol`,
                resonance: currentMolecule.id === 'benzene' ? 'سحابة باي الحلقية' : 'غير أروماتي',
              }
            }}
            suggestions={[
              'ما الفرق بين الرابطة سيجما والرابطة باي في الإيثين؟',
              'كيف يؤثر عزم ثنائي القطب في درجة غليان الإيثانول مقارنة بالميثان؟',
              'اشرح مفهوم عدم التطابق المرآوي (Chirality) في الأحماض الأمينية.',
              'لماذا يمتلك حلقة البنزين ثباتاً غير عادي (طاقة الرنين)؟',
            ]}
          />

          {/* Educational Information & Chemical Data */}
          <InfoSection
            data={[
              { label: 'المركب المحدد', value: currentMolecule.arabicName, color: 'text-emerald-300' },
              { label: 'التهجين المداري', value: currentMolecule.hybridization, color: 'text-cyan-300' },
              { label: 'الهندسة الجزيئية', value: currentMolecule.geometry, color: 'text-teal-300' },
              { label: 'عزم الاستقطاب', value: `${currentMolecule.dipoleMoment} D`, color: 'text-amber-300' },
              { label: 'تردد طيف IR المقدر', value: `${currentMolecule.irFrequency} cm⁻¹`, color: 'text-purple-300' },
            ]}
            formulas={[
              { name: 'الألكانات المشبعة', formula: 'CₙH₂ₙ₊₂', description: 'جميع الروابط أحادية سيجما σ ذات تهجين sp³ بزاوية 109.5°' },
              { name: 'الألكينات غير المشبعة', formula: 'CₙH₂ₙ', description: 'تحتوي رابطة مزدوجة واحدة (σ + π) وتمنع الدوران الحر' },
              { name: 'طاقة الرنين في البنزين', formula: 'ΔH_res ≈ 152 kJ/mol', description: 'ثبات فائق ناتج عن لا تمركز إلكترونات باي 6π في الحلقة' },
            ]}
            explanation="تعتمد الكيمياء العضوية على ذرة الكربون وقدرتها الفريدة على تشكيل أربع روابط تساهمية قوية وسلاسل طويلة وحلقات معقدة. إن التوزيع الفراغي ثلاثي الأبعاد (Stereochemistry) هو الذي يحدد التفاعلية الحيوية، حيث تميز المستقبلات الخلوية والأدوية بين المتشاكلات الفراغية بدقة متناهية."
            facts={[
              'الكربون هو العنصر الوحيد القادر على تكوين ملايين المركبات المتنوعة بفضل قدرته على الارتباط المتكرر (Catenation).',
              'في عام 1865، توصل أوغست كيكولي إلى البنية الحلقية للبنزين بعد أن حلم بحية تعض ذيلها (أوربوروس).',
              'جسم الإنسان يستخدم فقط المتشاكلات الفراغية من النوع L في بناء البروتينات (L-Amino Acids)، بينما يستخدم السكريات من النوع D.',
              'الرابطة باي لا تسمح بالدوران المحوري، مما يؤدي لظاهرة المتشكلات الهندسية (Cis/Trans Isomerism).',
            ]}
          />

          {/* Conceptual Quiz Section */}
          <QuizSection questions={QUIZ_QUESTIONS} />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default OrganicChemistrySimulation;
