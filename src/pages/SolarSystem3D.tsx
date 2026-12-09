import React, { useRef, useState, useMemo, useEffect, Suspense, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Html } from '@react-three/drei';
import * as THREE from 'three';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  Globe,
  Info,
  Maximize2,
  Orbit,
  Sparkles,
  Sun,
  Layers,
} from 'lucide-react';

interface PlanetData {
  name: string;
  nameAr: string;
  /** Visual orbital radius in 3D scene units (scaled for visibility) */
  sceneDistance: number;
  /** Visual sphere radius in 3D scene units (scaled for visibility) */
  sceneRadius: number;
  color: string;
  glowColor: string;
  /** Visual angular speed multiplier in simulation */
  orbitSpeed: number;
  /** Visual axial rotation speed (negative = retrograde) */
  rotationSpeed: number;
  /** Real astronomical properties */
  distanceAU: number;
  distanceMillionKm: number;
  radiusEarth: number;
  radiusKm: number;
  orbitalSpeedKmS: number;
  orbitalPeriod: string;
  rotationPeriod: string;
  isRetrograde?: boolean;
  axialTiltDeg: number;
  moonsCount: number;
  info: string;
  facts: string[];
  hasMoon?: boolean;
  hasRings?: boolean;
  hasStripes?: boolean;
}

const PLANETS: PlanetData[] = [
  {
    name: 'Mercury',
    nameAr: 'عطارد',
    sceneDistance: 5.5,
    sceneRadius: 0.34,
    color: '#b5b5b5',
    glowColor: '#a3a3a3',
    orbitSpeed: 4.15,
    rotationSpeed: 0.08,
    distanceAU: 0.39,
    distanceMillionKm: 57.9,
    radiusEarth: 0.38,
    radiusKm: 2440,
    orbitalSpeedKmS: 47.4,
    orbitalPeriod: '88 يوماً أرضياً',
    rotationPeriod: '58.6 يوماً أرضياً',
    axialTiltDeg: 0.03,
    moonsCount: 0,
    info: 'أصغر كواكب المجموعة الشمسية وأقربها إلى الشمس، يتميز بتباين حراري هائل بين ليله ونهاره.',
    facts: [
      'تصل درجة حرارة سطحه نهاراً إلى 430°C وتنخفض ليلاً إلى ‎-180°C',
      'يُكمل دورة حول الشمس في 88 يوماً أرضياً فقط',
      'لا يمتلك أي أقمار طبيعية ولا غلافاً جوياً كثيفاً',
    ],
  },
  {
    name: 'Venus',
    nameAr: 'الزهرة',
    sceneDistance: 8,
    sceneRadius: 0.52,
    color: '#e6c26e',
    glowColor: '#facc15',
    orbitSpeed: 1.62,
    rotationSpeed: -0.04,
    distanceAU: 0.72,
    distanceMillionKm: 108.2,
    radiusEarth: 0.95,
    radiusKm: 6052,
    orbitalSpeedKmS: 35.0,
    orbitalPeriod: '225 يوماً أرضياً',
    rotationPeriod: '243 يوماً أرضياً',
    isRetrograde: true,
    axialTiltDeg: 177.4,
    moonsCount: 0,
    info: 'ألمع كوكب في السماء وأشدّها حرارة بسبب الاحتباس الحراري، ويدور حول محوره دوراناً تراجعياً بعكس أغلب الكواكب.',
    facts: [
      'يُلقّب بتوأم الأرض لتقارب حجمه وكتلته مع الأرض',
      'تصل حرارة سطحه إلى 465°C بفعل غلافه الكثيف من ثاني أكسيد الكربون',
      'يدور حول محوره ببطء شديد وباتجاه تراجعي (من الشرق إلى الغرب)',
    ],
  },
  {
    name: 'Earth',
    nameAr: 'الأرض',
    sceneDistance: 11,
    sceneRadius: 0.56,
    color: '#3b82f6',
    glowColor: '#60a5fa',
    orbitSpeed: 1.0,
    rotationSpeed: 1.0,
    distanceAU: 1.0,
    distanceMillionKm: 149.6,
    radiusEarth: 1.0,
    radiusKm: 6371,
    orbitalSpeedKmS: 29.8,
    orbitalPeriod: '365.25 يوماً',
    rotationPeriod: '23.9 ساعة',
    axialTiltDeg: 23.4,
    moonsCount: 1,
    info: 'كوكبنا الأم، الكوكب الوحيد المعروف باحتضانه للحياة ووجود الماء السائل المستقر على سطحه.',
    facts: [
      'تغطي المياه نحو 71% من مساحة سطحه',
      'يميل محوره بمقدار 23.4° مما يسبب تعاقب الفصول الأربعة',
      'يحميه مجال مغناطيسي وغلاف جوي غني بالنيتروجين والأكسجين',
    ],
    hasMoon: true,
  },
  {
    name: 'Mars',
    nameAr: 'المريخ',
    sceneDistance: 14,
    sceneRadius: 0.42,
    color: '#cd5c5c',
    glowColor: '#f87171',
    orbitSpeed: 0.53,
    rotationSpeed: 0.97,
    distanceAU: 1.52,
    distanceMillionKm: 227.9,
    radiusEarth: 0.53,
    radiusKm: 3390,
    orbitalSpeedKmS: 24.1,
    orbitalPeriod: '687 يوماً أرضياً',
    rotationPeriod: '24.6 ساعة',
    axialTiltDeg: 25.2,
    moonsCount: 2,
    info: 'الكوكب الأحمر الغني بأكسيد الحديد، يضم أعلى بركان في المجموعة الشمسية (أوليمبوس مونس).',
    facts: [
      'يرتفع بركان أوليمبوس مونس نحو 21.9 كم فوق سطحه',
      'يدور حوله قمران صغيران هما فوبوس وديموس',
      'طول يومه (24.6 ساعة) وميل محوره (25.2°) قريبان جداً من الأرض',
    ],
  },
  {
    name: 'Jupiter',
    nameAr: 'المشتري',
    sceneDistance: 19.5,
    sceneRadius: 1.35,
    color: '#d9a066',
    glowColor: '#f59e0b',
    orbitSpeed: 0.22,
    rotationSpeed: 2.4,
    distanceAU: 5.2,
    distanceMillionKm: 778.5,
    radiusEarth: 11.21,
    radiusKm: 69911,
    orbitalSpeedKmS: 13.1,
    orbitalPeriod: '11.9 سنة أرضية',
    rotationPeriod: '9.9 ساعة',
    axialTiltDeg: 3.1,
    moonsCount: 95,
    info: 'أضخم كواكب المجموعة الشمسية؛ عملاق غازي يتميز بأحزمته السحابية المخططة والبقعة الحمراء العظيمة.',
    facts: [
      'نصف قطره يعادل نحو 11.2 ضعف نصف قطر الأرض',
      'أسرع الكواكب دوراناً حول محوره (أقل من 10 ساعات لليوم)',
      'تتفوّق كتلته على ضعف مجموع كتل بقية الكواكب مجتمعة',
    ],
    hasStripes: true,
  },
  {
    name: 'Saturn',
    nameAr: 'زحل',
    sceneDistance: 25.5,
    sceneRadius: 1.12,
    color: '#e6be8a',
    glowColor: '#eab308',
    orbitSpeed: 0.12,
    rotationSpeed: 2.2,
    distanceAU: 9.58,
    distanceMillionKm: 1433.5,
    radiusEarth: 9.45,
    radiusKm: 58232,
    orbitalSpeedKmS: 9.7,
    orbitalPeriod: '29.5 سنة أرضية',
    rotationPeriod: '10.7 ساعة',
    axialTiltDeg: 26.7,
    moonsCount: 146,
    info: 'عملاق غازي يتألق بنظام حلقات واسعة مكونة من مليارات قطع الجليد والصخور.',
    facts: [
      'متوسط كثافته (0.69 غ/سم³) أقل من كثافة الماء',
      'يميل محوره وحلقاته بمقدار 26.7° بالنسبة لمستوى مداره',
      'يمتلك أكبر عدد معروف من الأقمار (146 قمراً، أكبرها تيتان)',
    ],
    hasRings: true,
  },
  {
    name: 'Uranus',
    nameAr: 'أورانوس',
    sceneDistance: 31,
    sceneRadius: 0.78,
    color: '#5eead4',
    glowColor: '#2dd4bf',
    orbitSpeed: 0.06,
    rotationSpeed: -1.4,
    distanceAU: 19.2,
    distanceMillionKm: 2872.5,
    radiusEarth: 4.01,
    radiusKm: 25362,
    orbitalSpeedKmS: 6.8,
    orbitalPeriod: '84 سنة أرضية',
    rotationPeriod: '17.2 ساعة',
    isRetrograde: true,
    axialTiltDeg: 97.8,
    moonsCount: 28,
    info: 'عملاق جليدي مائل محوره بمقدار 97.8°، فيبدو كأنه يتدحرج على جانبه مع دوران تراجعي.',
    facts: [
      'يميل محوره 97.8° مما يجعل فصوله تدوم نحو 21 سنة لكل فصل',
      'يمنحه غاز الميثان في غلافه الجوي لونه الأزرق المخضر',
      'أول كوكب يُكتشف باستخدام التلسكوب عام 1781م',
    ],
  },
  {
    name: 'Neptune',
    nameAr: 'نبتون',
    sceneDistance: 36,
    sceneRadius: 0.75,
    color: '#3b5bdb',
    glowColor: '#6366f1',
    orbitSpeed: 0.035,
    rotationSpeed: 1.5,
    distanceAU: 30.05,
    distanceMillionKm: 4495.1,
    radiusEarth: 3.88,
    radiusKm: 24622,
    orbitalSpeedKmS: 5.4,
    orbitalPeriod: '164.8 سنة أرضية',
    rotationPeriod: '16.1 ساعة',
    axialTiltDeg: 28.3,
    moonsCount: 16,
    info: 'أبعد كواكب المجموعة الشمسية عن الشمس، تهب في غلافه الجوي أسرع الرياح في النظام الشمسي.',
    facts: [
      'تصل سرعة رياحه العاتية إلى أكثر من 2,000 كم/ساعة',
      'يستغرق نحو 164.8 سنة أرضية لإتمام دورة واحدة حول الشمس',
      'تنبّأ العلماء بوجوده رياضياً قبل رصده بالتلسكوب عام 1846م',
    ],
  },
];

// Procedural CanvasTexture for Jupiter's atmospheric bands + Great Red Spot
function createJupiterTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bands = [
    { y: 0, h: 14, color: '#9c7c5c' },
    { y: 14, h: 16, color: '#e5cda8' },
    { y: 30, h: 14, color: '#c4814d' },
    { y: 44, h: 18, color: '#ecd8b9' },
    { y: 62, h: 16, color: '#b86b3a' },
    { y: 78, h: 16, color: '#e3c79e' },
    { y: 94, h: 16, color: '#b97b4c' },
    { y: 110, h: 18, color: '#8f7256' },
  ];
  bands.forEach((b) => {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, b.y, canvas.width, b.h);
  });

  // Subtle Great Red Spot
  ctx.fillStyle = '#b94a2c';
  ctx.beginPath();
  ctx.ellipse(165, 76, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Enhanced Sun Component with lightweight corona
function Sun3D({ onClick, segments }: { onClick: () => void; segments: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const coronaRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (meshRef.current) {
      meshRef.current.rotation.y += dt * 0.12;
    }
    if (coronaRef.current) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 1.8) * 0.05;
      coronaRef.current.scale.setScalar(scale);
    }
  });

  return (
    <group onClick={onClick}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[2.7, segments, segments]} />
        <meshBasicMaterial color="#FDB813" />
      </mesh>

      <mesh ref={coronaRef}>
        <sphereGeometry args={[3.35, Math.max(16, segments - 8), Math.max(16, segments - 8)]} />
        <meshBasicMaterial color="#FFA726" transparent opacity={0.28} />
      </mesh>

      <pointLight color="#FFF5E0" intensity={3.2} distance={160} decay={0.6} />
    </group>
  );
}

// Planet Component with real axial tilt, retrograde spin, Jupiter bands, and live position tracking
function Planet3D({
  planet,
  initialAngle,
  timeScale,
  showOrbits,
  showLabels,
  segments,
  onClick,
  isSelected,
  positionsRef,
}: {
  planet: PlanetData;
  initialAngle: number;
  timeScale: number;
  showOrbits: boolean;
  showLabels: boolean;
  segments: number;
  onClick: () => void;
  isSelected: boolean;
  positionsRef: React.MutableRefObject<Record<string, [number, number, number]>>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef(initialAngle);
  const moonAngleRef = useRef(0);

  const jupiterTexture = useMemo(() => {
    if (!planet.hasStripes) return null;
    return createJupiterTexture();
  }, [planet.hasStripes]);

  useEffect(() => {
    return () => {
      jupiterTexture?.dispose();
    };
  }, [jupiterTexture]);

  const tiltRad = (planet.axialTiltDeg * Math.PI) / 180;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    angleRef.current += dt * planet.orbitSpeed * timeScale * 0.25;

    const px = Math.cos(angleRef.current) * planet.sceneDistance;
    const pz = Math.sin(angleRef.current) * planet.sceneDistance;

    if (groupRef.current) {
      groupRef.current.position.set(px, 0, pz);
    }
    positionsRef.current[planet.name] = [px, 0, pz];

    if (meshRef.current) {
      // Preserves sign: negative rotationSpeed produces true retrograde spin (Venus & Uranus)
      meshRef.current.rotation.y += dt * planet.rotationSpeed * timeScale * 0.8;
    }

    if (moonRef.current && planet.hasMoon) {
      moonAngleRef.current += dt * 2.2 * timeScale;
      moonRef.current.position.x = Math.cos(moonAngleRef.current) * 1.25;
      moonRef.current.position.z = Math.sin(moonAngleRef.current) * 1.25;
    }
  });

  return (
    <>
      {/* Orbit path */}
      {showOrbits && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[planet.sceneDistance - 0.04, planet.sceneDistance + 0.04, 96]} />
          <meshBasicMaterial
            color={isSelected ? planet.glowColor : '#475569'}
            transparent
            opacity={isSelected ? 0.85 : 0.38}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      <group
        ref={groupRef}
        position={[
          Math.cos(initialAngle) * planet.sceneDistance,
          0,
          Math.sin(initialAngle) * planet.sceneDistance,
        ]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {/* Axial Tilt Wrapper (applies real obliquity to planet & rings) */}
        <group rotation={[0, 0, tiltRad]}>
          <mesh ref={meshRef}>
            <sphereGeometry args={[planet.sceneRadius, segments, segments]} />
            <meshStandardMaterial
              color={jupiterTexture ? '#ffffff' : planet.color}
              map={jupiterTexture ?? undefined}
              roughness={0.72}
              metalness={0.18}
              emissive={planet.color}
              emissiveIntensity={0.12}
            />
          </mesh>

          {/* Subtle atmosphere glow */}
          <mesh>
            <sphereGeometry args={[planet.sceneRadius * 1.18, 16, 16]} />
            <meshBasicMaterial color={planet.glowColor} transparent opacity={0.18} />
          </mesh>

          {/* Saturn's rings tilted with Saturn's 26.7° axis */}
          {planet.hasRings && (
            <group rotation={[Math.PI / 2, 0, 0]}>
              <mesh>
                <ringGeometry args={[planet.sceneRadius * 1.35, planet.sceneRadius * 1.7, 48]} />
                <meshBasicMaterial color="#D4A574" transparent opacity={0.78} side={THREE.DoubleSide} />
              </mesh>
              <mesh>
                <ringGeometry args={[planet.sceneRadius * 1.72, planet.sceneRadius * 2.1, 48]} />
                <meshBasicMaterial color="#B8956F" transparent opacity={0.48} side={THREE.DoubleSide} />
              </mesh>
            </group>
          )}
        </group>

        {/* Earth's Moon */}
        {planet.hasMoon && (
          <mesh ref={moonRef} position={[1.25, 0, 0]}>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color="#cbd5e1" emissive="#64748b" emissiveIntensity={0.2} />
          </mesh>
        )}

        {/* Selection ring */}
        {isSelected && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[planet.sceneRadius * 1.55, planet.sceneRadius * 1.7, 32]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Planet label with data-preserve-dark so light mode CSS never breaks text contrast */}
        {showLabels && (
          <Html position={[0, planet.sceneRadius + 0.7, 0]} center>
            <div
              data-preserve-dark="true"
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap select-none pointer-events-none border ${
                isSelected
                  ? 'bg-emerald-600/95 text-white border-emerald-300'
                  : 'bg-slate-950/85 text-slate-100 border-slate-700/80'
              }`}
              style={{ color: '#ffffff' }}
            >
              {planet.nameAr}
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

// Single-draw-call InstancedMesh Asteroid Belt (replaces 300 individual meshes)
function AsteroidBelt({ count = 180 }: { count?: number }) {
  const instancedRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const distance = 16.0 + Math.random() * 2.1;
      const scale = 0.03 + Math.random() * 0.06;
      dummy.position.set(
        Math.cos(angle) * distance,
        (Math.random() - 0.5) * 0.7,
        Math.sin(angle) * distance
      );
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count]);

  return (
    <instancedMesh ref={instancedRef} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#94a3b8" roughness={0.95} />
    </instancedMesh>
  );
}

// Smooth one-shot Camera Focus Controller that yields back to OrbitControls once focused
function CameraController({
  focusRequest,
  onFocusComplete,
}: {
  focusRequest: { target: [number, number, number]; offset: [number, number, number]; id: number } | null;
  onFocusComplete: () => void;
}) {
  const { camera } = useThree();
  const goalPos = useMemo(() => new THREE.Vector3(), []);
  const goalLook = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (!focusRequest) return;
    goalLook.set(...focusRequest.target);
    goalPos.set(
      focusRequest.target[0] + focusRequest.offset[0],
      focusRequest.target[1] + focusRequest.offset[1],
      focusRequest.target[2] + focusRequest.offset[2]
    );
    camera.position.lerp(goalPos, 0.08);
    camera.lookAt(goalLook);
    if (camera.position.distanceTo(goalPos) < 0.35) {
      onFocusComplete();
    }
  });

  return null;
}

// Inner 3D Scene that adapts geometry, stars, and asteroids to SimQualityGate tier
function SolarSystemSceneContent({
  timeScale,
  showOrbits,
  showLabels,
  selectedPlanet,
  onSelectPlanet,
  onSelectSun,
  positionsRef,
  focusRequest,
  onFocusComplete,
}: {
  timeScale: number;
  showOrbits: boolean;
  showLabels: boolean;
  selectedPlanet: PlanetData | null;
  onSelectPlanet: (planet: PlanetData) => void;
  onSelectSun: () => void;
  positionsRef: React.MutableRefObject<Record<string, [number, number, number]>>;
  focusRequest: { target: [number, number, number]; offset: [number, number, number]; id: number } | null;
  onFocusComplete: () => void;
}) {
  const { quality } = useSimQuality();
  const starCount = quality === 'low' ? 900 : quality === 'medium' ? 1800 : 2800;
  const asteroidCount = quality === 'low' ? 90 : quality === 'medium' ? 160 : 240;
  const segments = quality === 'low' ? 16 : quality === 'medium' ? 24 : 32;

  const initialAngles = useMemo(
    () => PLANETS.map((_, i) => (i * Math.PI * 2) / PLANETS.length + 0.4),
    []
  );

  return (
    <Canvas
      dpr={quality === 'low' ? [1, 1] : [1, 1.5]}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ position: [0, 34, 52], fov: 55 }}
      className="w-full h-full block"
    >
      <Suspense fallback={null}>
        <Stars radius={140} depth={50} count={starCount} factor={4} saturation={0} fade />
        <ambientLight intensity={0.28} />
        <Sun3D onClick={onSelectSun} segments={segments} />

        {PLANETS.map((planet, idx) => (
          <Planet3D
            key={planet.name}
            planet={planet}
            initialAngle={initialAngles[idx]}
            timeScale={timeScale}
            showOrbits={showOrbits}
            showLabels={showLabels}
            segments={segments}
            onClick={() => onSelectPlanet(planet)}
            isSelected={selectedPlanet?.name === planet.name}
            positionsRef={positionsRef}
          />
        ))}

        <AsteroidBelt count={asteroidCount} />
        <CameraController focusRequest={focusRequest} onFocusComplete={onFocusComplete} />

        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          minDistance={6}
          maxDistance={115}
        />
      </Suspense>
    </Canvas>
  );
}

// Lightweight Interactive 2D Canvas Fallback (used automatically when WebGL is unavailable or on user toggle)
function SolarSystem2DFallback({
  timeScale,
  showOrbits,
  showLabels,
  selectedPlanet,
  onSelectPlanet,
  onSelectSun,
}: {
  timeScale: number;
  showOrbits: boolean;
  showLabels: boolean;
  selectedPlanet: PlanetData | null;
  onSelectPlanet: (planet: PlanetData) => void;
  onSelectSun: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const anglesRef = useRef<number[]>(PLANETS.map((_, i) => (i * Math.PI * 2) / PLANETS.length + 0.4));
  const hitTargetsRef = useRef<{ planet: PlanetData | null; x: number; y: number; r: number }[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(1, rect.width);
      const H = Math.max(1, rect.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#030712';
        ctx.fillRect(0, 0, W, H);

        const cx = W / 2;
        const cy = H / 2;
        const maxR = Math.min(W, H) * 0.45;
        const targets: { planet: PlanetData | null; x: number; y: number; r: number }[] = [];

        // Sun
        const sunR = Math.max(11, maxR * 0.09);
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, sunR * 2.1);
        grad.addColorStop(0, '#FDE047');
        grad.addColorStop(0.5, '#F59E0B');
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FDB813';
        ctx.beginPath();
        ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
        ctx.fill();
        targets.push({ planet: null, x: cx, y: cy, r: sunR + 6 });

        PLANETS.forEach((planet, idx) => {
          if (!document.hidden) {
            anglesRef.current[idx] += dt * planet.orbitSpeed * timeScale * 0.25;
          }
          const orbitR = sunR + 12 + ((idx + 1) / PLANETS.length) * (maxR - sunR - 14);
          const isSel = selectedPlanet?.name === planet.name;

          if (showOrbits) {
            ctx.strokeStyle = isSel ? planet.glowColor : 'rgba(148, 163, 184, 0.28)';
            ctx.lineWidth = isSel ? 1.8 : 1;
            ctx.beginPath();
            ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
            ctx.stroke();
          }

          const px = cx + Math.cos(anglesRef.current[idx]) * orbitR;
          const py = cy + Math.sin(anglesRef.current[idx]) * orbitR;
          const pR = Math.max(4, Math.min(11, planet.sceneRadius * 7.5));

          if (planet.hasRings) {
            ctx.strokeStyle = 'rgba(212, 165, 116, 0.8)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(px, py, pR * 1.9, pR * 0.75, 0.35, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = planet.color;
          ctx.beginPath();
          ctx.arc(px, py, pR, 0, Math.PI * 2);
          ctx.fill();

          if (isSel) {
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, pR + 4, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (showLabels) {
            ctx.fillStyle = isSel ? '#86efac' : '#e2e8f0';
            ctx.font = 'bold 11px Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(planet.nameAr, px, py - pR - 6);
          }

          targets.push({ planet, x: px, y: py, r: Math.max(16, pR + 8) });
        });

        hitTargetsRef.current = targets;
      }

      if (timeScale > 0) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [timeScale, showOrbits, showLabels, selectedPlanet]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (const t of hitTargetsRef.current) {
      if (Math.hypot(x - t.x, y - t.y) <= t.r) {
        if (t.planet) onSelectPlanet(t.planet);
        else onSelectSun();
        break;
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      aria-label="محاكاة ثنائية الأبعاد تفاعلية للنظام الشمسي"
      className="w-full h-full block cursor-pointer"
    />
  );
}

export default function SolarSystem3D() {
  const [isPaused, setIsPaused] = useState(false);
  const [timeScale, setTimeScale] = useState(1);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showInfo, setShowInfo] = useState(true);
  const [use2DMode, setUse2DMode] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData | null>(PLANETS[2]); // Earth by default
  const [focusRequest, setFocusRequest] = useState<{
    target: [number, number, number];
    offset: [number, number, number];
    id: number;
  } | null>(null);

  const planetPositionsRef = useRef<Record<string, [number, number, number]>>({});
  const focusIdRef = useRef(0);

  const focusOnPlanet = useCallback((planet: PlanetData) => {
    const pos = planetPositionsRef.current[planet.name] ?? [planet.sceneDistance, 0, 0];
    const dist = Math.max(4.5, planet.sceneRadius * 5.2);
    focusIdRef.current += 1;
    setFocusRequest({
      target: pos,
      offset: [dist, dist * 0.65, dist],
      id: focusIdRef.current,
    });
  }, []);

  const handlePlanetClick = useCallback(
    (planet: PlanetData) => {
      setSelectedPlanet(planet);
      focusOnPlanet(planet);
    },
    [focusOnPlanet]
  );

  const handleSunClick = useCallback(() => {
    setSelectedPlanet(null);
    focusIdRef.current += 1;
    setFocusRequest({
      target: [0, 0, 0],
      offset: [0, 34, 52],
      id: focusIdRef.current,
    });
  }, []);

  const resetCamera = useCallback(() => {
    setSelectedPlanet(null);
    setTimeScale(1);
    setIsPaused(false);
    focusIdRef.current += 1;
    setFocusRequest({
      target: [0, 0, 0],
      offset: [0, 34, 52],
      id: focusIdRef.current,
    });
  }, []);

  const clearFocusRequest = useCallback(() => {
    setFocusRequest(null);
  }, []);

  const effectiveTimeScale = isPaused ? 0 : timeScale;

  const fallback2D = (
    <SolarSystem2DFallback
      timeScale={effectiveTimeScale}
      showOrbits={showOrbits}
      showLabels={showLabels}
      selectedPlanet={selectedPlanet}
      onSelectPlanet={handlePlanetClick}
      onSelectSun={handleSunClick}
    />
  );

  return (
    <PageShell>
      <PageHeader
        title="النظام الشمسي ثلاثي الأبعاد"
        description="استكشف الكواكب الثمانية وحزام الكويكبات والشمس بتحكم حر 360°، مع بيانات فلكية حقيقية وميل المحاور والدوران التراجعي."
        icon={Orbit}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'النظام الشمسي ثلاثي الأبعاد' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUse2DMode((prev) => !prev)}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
              aria-label={use2DMode ? 'التبديل إلى العرض ثلاثي الأبعاد' : 'التبديل إلى الوضع الخفيف ثنائي الأبعاد'}
              aria-pressed={use2DMode}
            >
              <Layers className="w-4 h-4 text-primary" />
              <span>{use2DMode ? 'الوضع ثلاثي الأبعاد (3D)' : 'الوضع الخفيف (2D)'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetCamera}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
              aria-label="إعادة ضبط المشهد والكاميرا"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة ضبط المشهد</span>
            </Button>
          </div>
        }
      />

      {/* Main Responsive Layout: Viewport + Controls on main column, Info Panel on side column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={showInfo ? 'lg:col-span-8 space-y-5 min-w-0' : 'lg:col-span-12 space-y-5 min-w-0'}>
          {/* 3D / 2D Interactive Space Stage */}
          <Card className="rounded-3xl border border-border bg-card p-3.5 sm:p-5 shadow-sm space-y-4">
            {/* Compact Toolbar above Stage (never overlaps on 375px) */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={isPaused ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsPaused((prev) => !prev)}
                  className="min-h-[40px] rounded-xl gap-1.5 px-3.5"
                  aria-label={isPaused ? 'تشغيل حركة الكواكب' : 'إيقاف حركة الكواكب'}
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span>{isPaused ? 'تشغيل' : 'إيقاف'}</span>
                </Button>

                <Button
                  variant={showOrbits ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowOrbits((prev) => !prev)}
                  className="min-h-[40px] rounded-xl gap-1.5 px-3"
                  title="إظهار أو إخفاء المدارات"
                  aria-label={showOrbits ? 'إخفاء المدارات' : 'إظهار المدارات'}
                  aria-pressed={showOrbits}
                >
                  <Globe className="w-4 h-4" />
                  <span>المدارات</span>
                </Button>

                <Button
                  variant={showLabels ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowLabels((prev) => !prev)}
                  className="min-h-[40px] rounded-xl gap-1.5 px-3"
                  title="إظهار أو إخفاء أسماء الكواكب"
                  aria-label={showLabels ? 'إخفاء أسماء الكواكب' : 'إظهار أسماء الكواكب'}
                  aria-pressed={showLabels}
                >
                  {showLabels ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  <span>الأسماء</span>
                </Button>

                <Button
                  variant={showInfo ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowInfo((prev) => !prev)}
                  className="min-h-[40px] rounded-xl gap-1.5 px-3"
                  title="إظهار أو إخفاء بطاقة المعلومات"
                  aria-label={showInfo ? 'إخفاء بطاقة المعلومات' : 'إظهار بطاقة المعلومات'}
                  aria-pressed={showInfo}
                >
                  <Info className="w-4 h-4" />
                  <span>المعلومات</span>
                </Button>
              </div>

              {/* Speed Slider */}
              <div className="flex items-center gap-3 w-full sm:w-auto sm:min-w-[210px] rounded-xl border border-border bg-background px-3 py-2">
                <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                  سرعة الزمن: <span className="text-primary font-bold">{timeScale.toFixed(1)}×</span>
                </span>
                <Slider
                  value={[timeScale]}
                  onValueChange={([v]) => setTimeScale(v)}
                  min={0.1}
                  max={5}
                  step={0.1}
                  aria-label="منزلق سرعة الزمن في المحاكاة"
                  className="flex-1 min-w-[90px]"
                />
              </div>
            </div>

            {/* Space Viewport (data-preserve-dark keeps space background and 3D Html labels crisp in light mode) */}
            <div
              data-preserve-dark="true"
              className="relative w-full h-[300px] sm:h-[460px] rounded-2xl overflow-hidden border border-border bg-[#030712]"
            >
              {use2DMode ? (
                fallback2D
              ) : (
                <SimQualityGate fallback={fallback2D}>
                  <SolarSystemSceneContent
                    timeScale={effectiveTimeScale}
                    showOrbits={showOrbits}
                    showLabels={showLabels}
                    selectedPlanet={selectedPlanet}
                    onSelectPlanet={handlePlanetClick}
                    onSelectSun={handleSunClick}
                    positionsRef={planetPositionsRef}
                    focusRequest={focusRequest}
                    onFocusComplete={clearFocusRequest}
                  />
                </SimQualityGate>
              )}
            </div>

            {/* Responsive Planet Selector Bar (Zero overlap on 375px) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-muted-foreground">اختر الشمس أو أحد الكواكب للاستكشاف:</h2>
                <span className="text-[11px] text-muted-foreground">الأحجام والمسافات البصرية مُقيّسة للعرض</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                <button
                  type="button"
                  onClick={handleSunClick}
                  className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    selectedPlanet === null
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:bg-accent'
                  }`}
                >
                  <Sun className="w-4 h-4 shrink-0" />
                  <span>الشمس</span>
                </button>
                {PLANETS.map((planet) => {
                  const isSel = selectedPlanet?.name === planet.name;
                  return (
                    <button
                      key={planet.name}
                      type="button"
                      onClick={() => handlePlanetClick(planet)}
                      className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        isSel
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-foreground border-border hover:bg-accent'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: planet.color }}
                        aria-hidden
                      />
                      <span className="truncate">{planet.nameAr}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>

        {/* Info Panel Column (Light & Dark Design Tokens, Never Overlaps Viewport) */}
        {showInfo && (
          <div className="lg:col-span-4 space-y-5 min-w-0">
            {selectedPlanet ? (
              <Card className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center border border-border shadow-sm"
                      style={{ backgroundColor: selectedPlanet.color }}
                      aria-hidden
                    >
                      {selectedPlanet.hasRings && <span className="text-xl">🪐</span>}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold text-foreground truncate">{selectedPlanet.nameAr}</h2>
                      <p className="text-xs text-muted-foreground">{selectedPlanet.name}</p>
                    </div>
                  </div>
                  {!use2DMode && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => focusOnPlanet(selectedPlanet)}
                      className="min-h-[38px] rounded-xl gap-1.5 shrink-0 border-border bg-background text-foreground hover:bg-accent"
                      title={`تركيز الكاميرا على كوكب ${selectedPlanet.nameAr}`}
                      aria-label={`تركيز الكاميرا على كوكب ${selectedPlanet.nameAr}`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="text-xs">تركيز</span>
                    </Button>
                  )}
                </div>

                <p className="text-sm text-muted-foreground leading-relaxed">{selectedPlanet.info}</p>

                {/* Scientifically Accurate Astronomical Measurements with Units */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">البعد عن الشمس</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">
                      {selectedPlanet.distanceAU} وحدة فلكية (AU)
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {selectedPlanet.distanceMillionKm} مليون كم
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">نصف القطر الحقيقي</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">
                      {selectedPlanet.radiusEarth}× نصف قطر الأرض
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {selectedPlanet.radiusKm.toLocaleString('en-US')} كم
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">السرعة المدارية</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">
                      {selectedPlanet.orbitalSpeedKmS} كم/ثانية
                    </div>
                    <div className="text-[11px] text-muted-foreground">السنة: {selectedPlanet.orbitalPeriod}</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">الدوران المحوري</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">
                      {selectedPlanet.rotationPeriod}
                    </div>
                    <div className="text-[11px] text-primary font-semibold">
                      {selectedPlanet.isRetrograde ? 'دوران تراجعي (عكسي ↺)' : 'دوران مباشر (طبيعي ↻)'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="border-border bg-background text-foreground text-xs py-1">
                    ميل المحور: {selectedPlanet.axialTiltDeg}°
                  </Badge>
                  <Badge variant="outline" className="border-border bg-background text-foreground text-xs py-1">
                    الأقمار المعروفة: {selectedPlanet.moonsCount} قمر
                  </Badge>
                  {selectedPlanet.hasRings && (
                    <Badge variant="outline" className="border-primary/40 bg-accent text-foreground text-xs py-1">
                      نظام حلقات جليدية
                    </Badge>
                  )}
                  {selectedPlanet.hasStripes && (
                    <Badge variant="outline" className="border-primary/40 bg-accent text-foreground text-xs py-1">
                      أحزمة سحابية مخططة
                    </Badge>
                  )}
                </div>

                {/* Facts */}
                <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2">
                  <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span>حقائق علمية</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-muted-foreground list-disc list-inside leading-relaxed">
                    {selectedPlanet.facts.map((fact, i) => (
                      <li key={i}>{fact}</li>
                    ))}
                  </ul>
                </div>
              </Card>
            ) : (
              <Card className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-accent text-primary flex items-center justify-center shrink-0">
                    <Sun className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">الشمس</h2>
                    <p className="text-xs text-muted-foreground">نجم قزم أصفر (G2V) في مركز المجموعة الشمسية</p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground leading-relaxed">
                  تشكّل الشمس نحو 99.86% من إجمالي كتلة المجموعة الشمسية، وتُنتج طاقتها عبر الاندماج النووي للهيدروجين في لبّها.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">درجة حرارة السطح</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">5,500°C</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">القطر الحقيقي</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">1.39 مليون كم</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">العمر التقريبي</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">4.6 مليار سنة</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <div className="text-[11px] text-muted-foreground">زمن وصول الضوء للأرض</div>
                    <div className="mt-0.5 text-sm font-bold text-foreground">8.3 دقيقة</div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Horizontally Scrollable Astronomical Comparison Table */}
      <section className="mt-6">
        <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-foreground">جدول المقارنة الفلكية للكواكب الثمانية</h2>
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[640px] text-right text-xs border-collapse">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 px-3 font-semibold">الكوكب</th>
                  <th className="py-2.5 px-3 font-semibold">البعد (AU)</th>
                  <th className="py-2.5 px-3 font-semibold">نصف القطر</th>
                  <th className="py-2.5 px-3 font-semibold">السرعة المدارية</th>
                  <th className="py-2.5 px-3 font-semibold">فترة الدوران</th>
                  <th className="py-2.5 px-3 font-semibold">ميل المحور</th>
                </tr>
              </thead>
              <tbody>
                {PLANETS.map((planet) => {
                  const isSel = selectedPlanet?.name === planet.name;
                  return (
                    <tr
                      key={planet.name}
                      onClick={() => handlePlanetClick(planet)}
                      className={`border-b border-border/60 cursor-pointer transition-colors ${
                        isSel ? 'bg-accent/50 font-semibold text-foreground' : 'hover:bg-accent/30 text-foreground'
                      }`}
                    >
                      <td className="py-2.5 px-3 flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: planet.color }}
                          aria-hidden
                        />
                        <span>{planet.nameAr}</span>
                      </td>
                      <td className="py-2.5 px-3">{planet.distanceAU} AU</td>
                      <td className="py-2.5 px-3">
                        {planet.radiusEarth} R⊕ ({planet.radiusKm.toLocaleString('en-US')} كم)
                      </td>
                      <td className="py-2.5 px-3">{planet.orbitalSpeedKmS} كم/ث</td>
                      <td className="py-2.5 px-3">
                        {planet.rotationPeriod} {planet.isRetrograde ? '(تراجعي ↺)' : ''}
                      </td>
                      <td className="py-2.5 px-3">{planet.axialTiltDeg}°</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </PageShell>
  );
}
