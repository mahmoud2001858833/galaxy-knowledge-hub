import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';

export interface EarthSciences3DSceneProps {
  simulationType: 'earthquake' | 'volcano' | 'plates' | 'rocks';
  magnitude: number;
  magmaTemp?: number;
  volcanoPressure?: number;
  subductionRate?: number;
  dipAngle?: number;
  rockHeatPressure?: number;
  weatheringRate?: number;
  time: number;
  isPlaying: boolean;
  showWaveforms: boolean;
  cutawayView: boolean;
  cameraPreset: 'front' | 'top' | 'cross-section' | 'hypocenter';
  presetTrigger?: number;
}

// 3D Earthquake Hypocenter & Seismic Waves Component
const Earthquake3D: React.FC<{
  magnitude: number;
  time: number;
  isPlaying: boolean;
  showWaves: boolean;
  sphereSegments: number;
}> = ({ magnitude, time, isPlaying, showWaves, sphereSegments }) => {
  const shakeRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!shakeRef.current) return;
    if (!isPlaying) {
      shakeRef.current.position.x = 0;
      shakeRef.current.position.y = 0;
      return;
    }
    const logScale = Math.min(1, Math.pow(10, (magnitude - 6) * 0.28) * 0.35);
    const intensity = logScale * 0.22;
    shakeRef.current.position.x = Math.sin(time * 25) * intensity;
    shakeRef.current.position.y = Math.cos(time * 30) * intensity * 0.5;
  });

  // Expanding P-wave (faster, 6.2 km/s) and S-wave (slower, 3.6 km/s) spheres
  const waveCount = 3;
  const pWaves = useMemo(() => {
    return Array.from({ length: waveCount }).map((_, i) => (time * 4.2 + i * 3.5) % 11);
  }, [time]);

  const sWaves = useMemo(() => {
    return Array.from({ length: waveCount }).map((_, i) => (time * 2.4 + i * 3.5) % 11);
  }, [time]);

  return (
    <group>
      {/* Ground Layers */}
      <group ref={shakeRef}>
        {/* Surface Soil Layer */}
        <mesh position={[0, 1.8, 0]}>
          <boxGeometry args={[14, 0.6, 8]} />
          <meshStandardMaterial color="#2d5016" roughness={0.9} />
        </mesh>

        {/* Sedimentary Crust */}
        <mesh position={[0, 0.9, 0]}>
          <boxGeometry args={[14, 1.2, 8]} />
          <meshStandardMaterial color="#854d0e" roughness={0.8} />
        </mesh>

        {/* Hard Bedrock / Mantle */}
        <mesh position={[0, -1.2, 0]}>
          <boxGeometry args={[14, 3, 8]} />
          <meshStandardMaterial color="#3f2e1e" roughness={0.7} />
        </mesh>

        {/* Geological Fault Line Plane */}
        <mesh position={[-0.5, 0.2, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.08, 4.5, 8.1]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.8} />
        </mesh>

        {/* Surface Buildings */}
        {[-4, -2, 2, 4.5].map((x, idx) => (
          <mesh key={idx} position={[x, 2.7 + (idx % 2) * 0.5, 0]}>
            <boxGeometry args={[1.2, 1.4 + (idx % 2) * 1.0, 1.2]} />
            <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Underground Focus / Hypocenter */}
      <mesh position={[-1.2, -1.2, 0]}>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      <Html position={[-1.2, -0.5, 0]} center distanceFactor={12}>
        <div
          data-preserve-dark
          className="px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-500 text-xs text-red-100 font-bold whitespace-nowrap shadow-lg"
        >
          بؤرة الزلزال (Hypocenter)
        </div>
      </Html>

      {/* Expanding Primary (P) Waves - Longitudinal */}
      {showWaves &&
        pWaves.map((r, i) => (
          <mesh key={`p-${i}`} position={[-1.2, -1.2, 0]}>
            <sphereGeometry args={[Math.max(0.2, r), sphereSegments, sphereSegments]} />
            <meshBasicMaterial
              color="#eab308"
              wireframe
              transparent
              opacity={Math.max(0, 0.6 - r / 11)}
            />
          </mesh>
        ))}

      {/* Expanding Secondary (S) Waves - Transverse Shear */}
      {showWaves &&
        sWaves.map((r, i) => (
          <mesh key={`s-${i}`} position={[-1.2, -1.2, 0]}>
            <sphereGeometry args={[Math.max(0.2, r), sphereSegments, sphereSegments]} />
            <meshBasicMaterial
              color="#38bdf8"
              wireframe
              transparent
              opacity={Math.max(0, 0.7 - r / 11)}
            />
          </mesh>
        ))}
    </group>
  );
};

// 3D Volcano & Magma Reservoir Component
const Volcano3D: React.FC<{
  time: number;
  isPlaying: boolean;
  magmaTemp: number;
  volcanoPressure: number;
  particleCount: number;
}> = ({ time, isPlaying, magmaTemp, volcanoPressure, particleCount }) => {
  const particlesRef = useRef<THREE.Points>(null);

  const pressureFactor = Math.max(0.4, Math.min(2.0, volcanoPressure / 350));
  const maxPlumeY = 4.5 + pressureFactor * 2.2;
  const emissiveBoost = 0.5 + ((magmaTemp - 800) / 500) * 0.9;

  const positions = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.8;
      pos[i * 3 + 1] = 2.5 + Math.random() * 4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    }
    return pos;
  }, [particleCount]);

  useFrame(() => {
    if (!isPlaying || !particlesRef.current) return;
    const pos = particlesRef.current.geometry.attributes.position.array as Float32Array;
    const riseSpeed = 0.045 * pressureFactor;
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3 + 1] += riseSpeed;
      pos[i * 3] += (Math.random() - 0.5) * 0.04 * pressureFactor;
      pos[i * 3 + 2] += (Math.random() - 0.5) * 0.04 * pressureFactor;
      if (pos[i * 3 + 1] > maxPlumeY) {
        pos[i * 3 + 1] = 2.4;
        pos[i * 3] = (Math.random() - 0.5) * 0.4;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      }
    }
    particlesRef.current.geometry.attributes.position.needsUpdate = true;
  });

  const chamberScale = 1 + Math.sin(time * 2.5) * 0.04 * pressureFactor;

  return (
    <group>
      {/* Stratovolcano Cone */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.8, 5.5, 3.2, 32, 1, false]} />
        <meshStandardMaterial color="#443425" roughness={0.9} />
      </mesh>

      {/* Caldera / Crater Rim */}
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.82, 0.7, 0.3, 32, 1, true]} />
        <meshStandardMaterial color="#1f1811" roughness={0.9} />
      </mesh>

      {/* Subterranean Magma Reservoir Chamber */}
      <mesh position={[0, -2, 0]} scale={[chamberScale, chamberScale, chamberScale]}>
        <sphereGeometry args={[1.8, 24, 24]} />
        <meshStandardMaterial color="#ea580c" emissive="#f97316" emissiveIntensity={emissiveBoost} />
      </mesh>

      {/* Central Magma Conduit Tube */}
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.3, 0.5, 3.5, 16]} />
        <meshStandardMaterial color="#ea580c" emissive="#ef4444" emissiveIntensity={emissiveBoost} />
      </mesh>

      {/* Lava flow on mountain side */}
      <mesh position={[0.7, 1.4, 1.2]} rotation={[0.4, 0.2, -0.3]}>
        <boxGeometry args={[0.4, 2.2, 0.1]} />
        <meshStandardMaterial color="#f97316" emissive="#f59e0b" emissiveIntensity={emissiveBoost} />
      </mesh>

      {/* Erupting Ash & Pyroclastic Smoke Particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.22}
          color="#f97316"
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <Html position={[0, -2, 0]} center distanceFactor={14}>
        <div
          data-preserve-dark
          className="px-2.5 py-0.5 rounded-full bg-orange-950/90 border border-orange-500 text-xs text-orange-100 font-bold shadow-lg whitespace-nowrap"
        >
          غرفة الصهارة ({magmaTemp} °C)
        </div>
      </Html>
    </group>
  );
};

// 3D Tectonic Plates Subduction Component
const Plates3D: React.FC<{
  time: number;
  subductionRate: number;
  dipAngle: number;
}> = ({ time, subductionRate, dipAngle }) => {
  const angleRad = -(dipAngle * Math.PI) / 180;
  // Continuous cyclic sliding motion driven by time & subductionRate
  const slideOffset = ((time * (subductionRate / 6)) % 1.4) - 0.7;
  const slabDx = Math.cos(angleRad) * slideOffset * 0.45;
  const slabDy = Math.sin(angleRad) * slideOffset * 0.45;
  const magmaPulse = 1 + Math.sin(time * 3) * 0.12;
  const magmaRiseY = -1.2 + ((time * 0.6) % 2.4);

  return (
    <group>
      {/* Continental Plate (Lighter, higher) */}
      <mesh position={[3.2, 1.2, 0]}>
        <boxGeometry args={[6, 2, 7]} />
        <meshStandardMaterial color="#57534e" roughness={0.8} />
      </mesh>

      {/* Oceanic Plate sliding toward trench */}
      <mesh position={[-3.2 + slideOffset * 0.25, 0.8, 0]}>
        <boxGeometry args={[6, 1.4, 7]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.7} />
      </mesh>

      {/* Subduction Slab diving under dipAngle */}
      <mesh position={[0.2 + slabDx, -0.6 + slabDy, 0]} rotation={[0, 0, angleRad]}>
        <boxGeometry args={[3.8, 1.2, 7]} />
        <meshStandardMaterial color="#1e40af" roughness={0.7} />
      </mesh>

      {/* Melting Trench Magma Generation */}
      <mesh position={[1.4, -1.2, 0]} scale={[magmaPulse, magmaPulse, magmaPulse]}>
        <sphereGeometry args={[0.7, 16, 16]} />
        <meshStandardMaterial color="#ef4444" emissive="#f97316" emissiveIntensity={0.85} />
      </mesh>

      {/* Rising Magma Plume from Subduction Melting */}
      <mesh position={[2.0, magmaRiseY, 0]}>
        <sphereGeometry args={[0.32, 14, 14]} />
        <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.9} />
      </mesh>

      {/* Mantle Beneath */}
      <mesh position={[0, -3, 0]}>
        <boxGeometry args={[14, 2.5, 7.5]} />
        <meshStandardMaterial color="#7c2d12" emissive="#431407" emissiveIntensity={0.3} />
      </mesh>

      <Html position={[3.2, 2.5, 0]} center distanceFactor={14}>
        <div
          data-preserve-dark
          className="px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-slate-500 text-xs text-slate-100 font-bold shadow-md whitespace-nowrap"
        >
          صفيحة قارية (Continental)
        </div>
      </Html>

      <Html position={[-3.2, 2.5, 0]} center distanceFactor={14}>
        <div
          data-preserve-dark
          className="px-2.5 py-0.5 rounded-full bg-blue-950/90 border border-blue-400 text-xs text-blue-100 font-bold shadow-md whitespace-nowrap"
        >
          صفيحة محيطية ({subductionRate.toFixed(1)} سم/سنة)
        </div>
      </Html>
    </group>
  );
};

// 3D Rock Cycle Transformation Component
const RockCycle3D: React.FC<{
  time: number;
  rockHeatPressure: number;
  weatheringRate: number;
}> = ({ time, rockHeatPressure, weatheringRate }) => {
  const cycleSpeed = 0.25 + (rockHeatPressure + weatheringRate) / 300;
  const phase = (time * cycleSpeed) % 3;

  // Compute traveling transformation orb along triangle edges:
  // Top [0, 3, 0] -> Bottom Left [-3.5, -1.8, 0] -> Bottom Right [3.5, -1.8, 0] -> Top [0, 3, 0]
  const vertices = useMemo(
    () => [
      new THREE.Vector3(0, 3, 0),
      new THREE.Vector3(-3.5, -1.8, 0),
      new THREE.Vector3(3.5, -1.8, 0),
    ],
    []
  );

  const segIdx = Math.floor(phase) % 3;
  const segT = phase - Math.floor(phase);
  const orbPos = new THREE.Vector3().lerpVectors(vertices[segIdx], vertices[(segIdx + 1) % 3], segT);

  const orbColors = ['#f59e0b', '#a855f7', '#ef4444'];
  const orbColor = orbColors[segIdx];

  return (
    <group>
      {/* 1. Igneous Rocks (Top) */}
      <mesh position={[0, 3 + Math.sin(time * 1.5) * 0.12, 0]} rotation={[time * 0.4, time * 0.6, 0]}>
        <octahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial
          color="#dc2626"
          roughness={0.4}
          metalness={0.2}
          emissive="#7f1d1d"
          emissiveIntensity={0.3 + (rockHeatPressure / 100) * 0.5}
        />
      </mesh>

      {/* 2. Sedimentary Rocks (Bottom Left) */}
      <mesh
        position={[-3.5, -1.8 + Math.cos(time * 1.3) * 0.12, 0]}
        rotation={[0, time * 0.35, 0]}
      >
        <boxGeometry args={[2, 1.5, 1.8]} />
        <meshStandardMaterial color="#d97706" roughness={0.9} />
      </mesh>

      {/* 3. Metamorphic Rocks (Bottom Right) */}
      <mesh
        position={[3.5, -1.8 + Math.sin(time * 1.4 + 1) * 0.12, 0]}
        rotation={[time * 0.3, time * 0.5, 0]}
      >
        <dodecahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial
          color="#475569"
          roughness={0.3}
          metalness={0.6}
          emissive="#6366f1"
          emissiveIntensity={(rockHeatPressure / 100) * 0.4}
        />
      </mesh>

      {/* Animated Transformation Energy Orb */}
      <mesh position={[orbPos.x, orbPos.y, orbPos.z]}>
        <sphereGeometry args={[0.32, 16, 16]} />
        <meshStandardMaterial color={orbColor} emissive={orbColor} emissiveIntensity={1.2} />
      </mesh>

      {/* Labels */}
      <Html position={[0, 4.6, 0]} center distanceFactor={14}>
        <div
          data-preserve-dark
          className="px-2.5 py-1 rounded-xl bg-red-950/90 border border-red-500 text-xs font-bold text-red-100 shadow-md whitespace-nowrap"
        >
          صخور نارية (Igneous)
        </div>
      </Html>

      <Html position={[-3.5, -3.3, 0]} center distanceFactor={14}>
        <div
          data-preserve-dark
          className="px-2.5 py-1 rounded-xl bg-amber-950/90 border border-amber-500 text-xs font-bold text-amber-100 shadow-md whitespace-nowrap"
        >
          صخور رسوبية (Sedimentary)
        </div>
      </Html>

      <Html position={[3.5, -3.3, 0]} center distanceFactor={14}>
        <div
          data-preserve-dark
          className="px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-500 text-xs font-bold text-slate-100 shadow-md whitespace-nowrap"
        >
          صخور متحولة (Metamorphic)
        </div>
      </Html>
    </group>
  );
};

// One-shot Camera Preset Controller that yields immediately to OrbitControls
const CameraPresetController: React.FC<{
  preset: string;
  presetTrigger: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}> = ({ preset, presetTrigger, controlsRef }) => {
  const { camera } = useThree();
  const isTransitioningRef = useRef(false);
  const targetPosRef = useRef(new THREE.Vector3(0, 2, 14));
  const targetLookAtRef = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    const pos = new THREE.Vector3(0, 2, 14);
    const look = new THREE.Vector3(0, 0, 0);

    if (preset === 'front') {
      pos.set(0, 2, 14);
    } else if (preset === 'top') {
      pos.set(0, 16, 0.1);
    } else if (preset === 'cross-section') {
      pos.set(8, 3, 10);
    } else if (preset === 'hypocenter') {
      pos.set(-2, -0.5, 6);
      look.set(-1.2, -1.2, 0);
    }

    targetPosRef.current.copy(pos);
    targetLookAtRef.current.copy(look);
    isTransitioningRef.current = true;
  }, [preset, presetTrigger]);

  // Cancel transition immediately if user starts orbiting/zooming
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleStart = () => {
      isTransitioningRef.current = false;
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, [controlsRef]);

  useFrame(() => {
    if (!isTransitioningRef.current) return;
    camera.position.lerp(targetPosRef.current, 0.08);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAtRef.current, 0.08);
      controlsRef.current.update();
    } else {
      camera.lookAt(targetLookAtRef.current);
    }

    if (camera.position.distanceTo(targetPosRef.current) < 0.08) {
      camera.position.copy(targetPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLookAtRef.current);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    }
  });

  return null;
};

// 2D Fallback when WebGL is unavailable
const EarthSciences2DFallback: React.FC<{
  simulationType: 'earthquake' | 'volcano' | 'plates' | 'rocks';
  magnitude: number;
  magmaTemp: number;
  volcanoPressure: number;
  subductionRate: number;
  dipAngle: number;
  rockHeatPressure: number;
}> = ({
  simulationType,
  magnitude,
  magmaTemp,
  volcanoPressure,
  subductionRate,
  dipAngle,
  rockHeatPressure,
}) => {
  return (
    <div
      dir="rtl"
      className="w-full h-full min-h-[300px] flex flex-col items-center justify-center gap-4 p-6 bg-muted/40 text-foreground text-center"
    >
      <div className="max-w-md space-y-2">
        <h2 className="text-base font-bold text-foreground">
          وضع العرض ثنائي الأبعاد البديل (WebGL غير متاح)
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {simulationType === 'earthquake' &&
            `محاكاة زلزال بشدة ${magnitude.toFixed(1)} ريختر: تنتشر موجات P التضاغطية أولاً تليها موجات S القصية من البؤرة نحو السطح.`}
          {simulationType === 'volcano' &&
            `محاكاة بركان طبقي: حرارة الصهارة ${magmaTemp} °C والضغط الجوفي ${volcanoPressure} MPa يدفعان الصهارة والرماد نحو الفوهة.`}
          {simulationType === 'plates' &&
            `نطاق الانغراز التكتوني: تغوص الصفيحة المحيطية بمعدل ${subductionRate.toFixed(1)} سم/سنة وبزاوية ${dipAngle}° تحت الصفيحة القارية.`}
          {simulationType === 'rocks' &&
            `دورة الصخور الجيولوجية: تتحول الصخور بين النارية والرسوبية والمتحولة بفعل الحرارة والضغط (${rockHeatPressure}%) والتجوية.`}
        </p>
      </div>
    </div>
  );
};

// Inner 3D Canvas that consumes SimQualityGate settings
const EarthSciencesCanvas: React.FC<EarthSciences3DSceneProps> = ({
  simulationType,
  magnitude,
  magmaTemp = 1150,
  volcanoPressure = 420,
  subductionRate = 7.2,
  dipAngle = 45,
  rockHeatPressure = 55,
  weatheringRate = 50,
  time,
  isPlaying,
  showWaveforms,
  cameraPreset,
  presetTrigger = 0,
}) => {
  const { quality, settings } = useSimQuality();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const sphereSegments = quality === 'low' ? 12 : quality === 'medium' ? 18 : 24;
  const particleCount = quality === 'low' ? 70 : quality === 'medium' ? 140 : 200;

  return (
    <div data-preserve-dark className="w-full h-full relative bg-slate-950 overflow-hidden">
      <Canvas
        dpr={[1, settings.dpr]}
        camera={{ position: [0, 4, 14], fov: 48 }}
        gl={{ antialias: quality !== 'low', alpha: false }}
      >
        <color attach="background" args={['#090d16']} />

        <ambientLight intensity={0.45} />
        <directionalLight position={[10, 15, 10]} intensity={1.2} />
        <directionalLight position={[-10, 5, -10]} intensity={0.4} />

        <CameraPresetController
          preset={cameraPreset}
          presetTrigger={presetTrigger}
          controlsRef={controlsRef}
        />
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.05}
          maxDistance={28}
          minDistance={3}
        />

        {simulationType === 'earthquake' && (
          <Earthquake3D
            magnitude={magnitude}
            time={time}
            isPlaying={isPlaying}
            showWaves={showWaveforms}
            sphereSegments={sphereSegments}
          />
        )}

        {simulationType === 'volcano' && (
          <Volcano3D
            time={time}
            isPlaying={isPlaying}
            magmaTemp={magmaTemp}
            volcanoPressure={volcanoPressure}
            particleCount={particleCount}
          />
        )}

        {simulationType === 'plates' && (
          <Plates3D time={time} subductionRate={subductionRate} dipAngle={dipAngle} />
        )}

        {simulationType === 'rocks' && (
          <RockCycle3D
            time={time}
            rockHeatPressure={rockHeatPressure}
            weatheringRate={weatheringRate}
          />
        )}
      </Canvas>
    </div>
  );
};

export const EarthSciences3DScene: React.FC<EarthSciences3DSceneProps> = (props) => {
  return (
    <SimQualityGate
      fallback={
        <EarthSciences2DFallback
          simulationType={props.simulationType}
          magnitude={props.magnitude}
          magmaTemp={props.magmaTemp ?? 1150}
          volcanoPressure={props.volcanoPressure ?? 420}
          subductionRate={props.subductionRate ?? 7.2}
          dipAngle={props.dipAngle ?? 45}
          rockHeatPressure={props.rockHeatPressure ?? 55}
        />
      }
    >
      <EarthSciencesCanvas {...props} />
    </SimQualityGate>
  );
};

export default EarthSciences3DScene;
