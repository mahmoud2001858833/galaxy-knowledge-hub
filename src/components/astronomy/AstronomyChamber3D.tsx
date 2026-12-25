import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Html } from '@react-three/drei';
import * as THREE from 'three';

export type AstronomySimulationType = 'solar' | 'lunar' | 'phases' | 'orbits';
export type AstronomyCameraPreset = 'system' | 'earth' | 'moon' | 'top';

export interface AstronomyState {
  sunPos: [number, number, number];
  earthPos: [number, number, number];
  moonPos: [number, number, number];
  orbitRadius: number;
  isSolarTotality: boolean;
  isLunarEclipsed: boolean;
  alignmentDegree: number;
  moonPhaseName: string;
  umbraDiameterKm: number;
}

const MOON_PHASES_AR = [
  'محاق',
  'هلال متزايد',
  'تربيع أول',
  'أحدب متزايد',
  'بدر',
  'أحدب متناقص',
  'تربيع أخير',
  'هلال متناقص',
] as const;

export function computeAstronomyState(
  simulationType: AstronomySimulationType,
  time: number
): AstronomyState {
  if (simulationType === 'solar') {
    const sunPos: [number, number, number] = [-12, 0, 0];
    const earthPos: [number, number, number] = [3.5, 0, 0];
    const orbitRadius = 5.2;
    // Start near solar eclipse alignment (PI) so students observe it promptly
    const moonAngle = Math.PI - 0.65 + time * 0.35;
    const moonX = earthPos[0] + Math.cos(moonAngle) * orbitRadius;
    const moonZ = Math.sin(moonAngle) * orbitRadius;
    const moonY = Math.sin(moonAngle) * 0.25;
    const moonPos: [number, number, number] = [moonX, moonY, moonZ];

    // Sun-Moon-Earth alignment angle (180° when Moon is directly between Sun and Earth)
    const vMS = new THREE.Vector3(
      sunPos[0] - moonPos[0],
      sunPos[1] - moonPos[1],
      sunPos[2] - moonPos[2]
    ).normalize();
    const vME = new THREE.Vector3(
      earthPos[0] - moonPos[0],
      earthPos[1] - moonPos[1],
      earthPos[2] - moonPos[2]
    ).normalize();
    const dot = THREE.MathUtils.clamp(vMS.dot(vME), -1, 1);
    const alignmentDegree = THREE.MathUtils.radToDeg(Math.acos(dot));

    const isSolarTotality = alignmentDegree >= 170;

    return {
      sunPos,
      earthPos,
      moonPos,
      orbitRadius,
      isSolarTotality,
      isLunarEclipsed: false,
      alignmentDegree,
      moonPhaseName: 'محاق',
      umbraDiameterKm: isSolarTotality ? 160 : 0,
    };
  }

  if (simulationType === 'lunar') {
    const sunPos: [number, number, number] = [-12, 0, 0];
    const earthPos: [number, number, number] = [0, 0, 0];
    const orbitRadius = 6.5;
    // Start approaching lunar eclipse (angle = 0 is directly behind Earth)
    const moonAngle = -0.65 + time * 0.4;
    const moonX = earthPos[0] + Math.cos(moonAngle) * orbitRadius;
    const moonZ = Math.sin(moonAngle) * orbitRadius;
    const moonPos: [number, number, number] = [moonX, 0, moonZ];

    // Sun-Earth-Moon elongation angle (180° ONLY when Moon is behind Earth, 0° when in front)
    const vES = new THREE.Vector3(
      sunPos[0] - earthPos[0],
      sunPos[1] - earthPos[1],
      sunPos[2] - earthPos[2]
    ).normalize();
    const vEM = new THREE.Vector3(
      moonPos[0] - earthPos[0],
      moonPos[1] - earthPos[1],
      moonPos[2] - earthPos[2]
    ).normalize();
    const dot = THREE.MathUtils.clamp(vES.dot(vEM), -1, 1);
    const alignmentDegree = THREE.MathUtils.radToDeg(Math.acos(dot));

    const isLunarEclipsed = alignmentDegree >= 168;

    return {
      sunPos,
      earthPos,
      moonPos,
      orbitRadius,
      isSolarTotality: false,
      isLunarEclipsed,
      alignmentDegree,
      moonPhaseName: 'بدر',
      umbraDiameterKm: isLunarEclipsed ? 9200 : 0,
    };
  }

  // Phases or Orbits mode
  const sunPos: [number, number, number] = [-14, 0, 0];
  const earthPos: [number, number, number] = [0, 0, 0];
  const orbitRadius = 5.2;
  const moonAngle = Math.PI + time * 0.5;
  const moonX = Math.cos(moonAngle) * orbitRadius;
  const moonZ = Math.sin(moonAngle) * orbitRadius;
  const moonPos: [number, number, number] = [moonX, 0, moonZ];

  const vES = new THREE.Vector3(
    sunPos[0] - earthPos[0],
    sunPos[1] - earthPos[1],
    sunPos[2] - earthPos[2]
  ).normalize();
  const vEM = new THREE.Vector3(
    moonPos[0] - earthPos[0],
    moonPos[1] - earthPos[1],
    moonPos[2] - earthPos[2]
  ).normalize();
  const dot = THREE.MathUtils.clamp(vES.dot(vEM), -1, 1);
  const alignmentDegree = THREE.MathUtils.radToDeg(Math.acos(dot));

  // Normalize phase angle where 0 = New Moon (moonAngle = PI), PI = Full Moon (moonAngle = 0)
  const phaseAngle = (((moonAngle - Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const phaseIndex = Math.round((phaseAngle / (2 * Math.PI)) * 8) % 8;
  const moonPhaseName = MOON_PHASES_AR[phaseIndex];

  return {
    sunPos,
    earthPos,
    moonPos,
    orbitRadius,
    isSolarTotality: false,
    isLunarEclipsed: false,
    alignmentDegree,
    moonPhaseName,
    umbraDiameterKm: 0,
  };
}

interface AstronomyChamber3DProps {
  simulationType: AstronomySimulationType;
  time: number;
  showShadows: boolean;
  showOrbits: boolean;
  sunIntensity: number;
  cameraPreset: AstronomyCameraPreset;
}

// 3D Sun Component with corona glow
const SunObject: React.FC<{ position: [number, number, number]; intensity: number }> = ({
  position,
  intensity,
}) => {
  const coronaRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (coronaRef.current) {
      coronaRef.current.rotation.z += 0.002;
      const s = 1 + Math.sin(state.clock.getElapsedTime() * 2) * 0.04;
      coronaRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={position}>
      {/* Sun Photosphere */}
      <mesh>
        <sphereGeometry args={[2.8, 28, 28]} />
        <meshBasicMaterial color="#ffaa00" />
      </mesh>

      {/* Emissive Corona Glow Sphere */}
      <mesh ref={coronaRef}>
        <sphereGeometry args={[3.4, 28, 28]} />
        <meshBasicMaterial
          color="#ff7700"
          transparent
          opacity={0.35 * intensity}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Point light emitting from sun center */}
      <pointLight color="#fff4cc" intensity={2.5 * intensity} distance={60} decay={1} />
      <directionalLight position={[0, 0, 0]} target-position={[10, 0, 0]} intensity={1.8 * intensity} />

      <Html position={[0, 3.8, 0]} center distanceFactor={15}>
        <div className="px-2.5 py-1 rounded-full bg-amber-950/90 border border-amber-500/50 text-xs text-amber-100 font-bold whitespace-nowrap shadow-md">
          ☀️ الشمس
        </div>
      </Html>
    </group>
  );
};

// 3D Earth Component with atmosphere and Sun-facing totality shadow spot
const EarthObject: React.FC<{
  position: [number, number, number];
  sunPosition: [number, number, number];
  isTotality?: boolean;
}> = ({ position, sunPosition, isTotality }) => {
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (earthRef.current) earthRef.current.rotation.y += 0.004;
    if (cloudsRef.current) cloudsRef.current.rotation.y += 0.005;
  });

  // Compute Sun-facing position and orientation for the solar eclipse shadow spot
  const { spotPosition, spotQuaternion } = useMemo(() => {
    const toSun = new THREE.Vector3(
      sunPosition[0] - position[0],
      sunPosition[1] - position[1],
      sunPosition[2] - position[2]
    ).normalize();
    const pos = toSun.clone().multiplyScalar(1.64);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), toSun);
    return { spotPosition: pos, spotQuaternion: quat };
  }, [position[0], position[1], position[2], sunPosition[0], sunPosition[1], sunPosition[2]]);

  return (
    <group position={position}>
      {/* Axial tilt group */}
      <group rotation={[0, 0, THREE.MathUtils.degToRad(23.44)]}>
        {/* Earth Surface */}
        <mesh ref={earthRef} castShadow receiveShadow>
          <sphereGeometry args={[1.6, 28, 28]} />
          <meshStandardMaterial
            color="#1e40af"
            roughness={0.6}
            metalness={0.1}
            emissive="#064e3b"
            emissiveIntensity={0.15}
          />
        </mesh>

        {/* Continents overlay approximation */}
        <mesh>
          <sphereGeometry args={[1.61, 24, 24]} />
          <meshStandardMaterial color="#15803d" wireframe transparent opacity={0.3} />
        </mesh>

        {/* Cloud & Atmosphere Layer */}
        <mesh ref={cloudsRef}>
          <sphereGeometry args={[1.66, 24, 24]} />
          <meshStandardMaterial
            color="#93c5fd"
            transparent
            opacity={0.25}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Totality Eclipse Umbra Shadow Spot on Sun-facing side of Earth */}
      {isTotality && (
        <mesh position={spotPosition} quaternion={spotQuaternion}>
          <circleGeometry args={[0.35, 20]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.92} />
        </mesh>
      )}

      <Html position={[0, 2.3, 0]} center distanceFactor={15}>
        <div className="px-2.5 py-1 rounded-full bg-blue-950/90 border border-blue-500/50 text-xs text-blue-100 font-bold whitespace-nowrap shadow-md">
          🌍 الأرض
        </div>
      </Html>
    </group>
  );
};

// 3D Moon Component with crater tint & eclipse coloration
const MoonObject: React.FC<{
  position: [number, number, number];
  isLunarEclipsed?: boolean;
  phaseLabel?: string;
  showPhaseLabel?: boolean;
}> = ({ position, isLunarEclipsed, phaseLabel, showPhaseLabel }) => {
  const moonRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (moonRef.current) moonRef.current.rotation.y += 0.003;
  });

  return (
    <group position={position}>
      <mesh ref={moonRef} castShadow receiveShadow>
        <sphereGeometry args={[0.65, 24, 24]} />
        <meshStandardMaterial
          color={isLunarEclipsed ? '#991b1b' : '#cbd5e1'}
          emissive={isLunarEclipsed ? '#7f1d1d' : '#000000'}
          emissiveIntensity={isLunarEclipsed ? 0.6 : 0}
          roughness={0.9}
        />
      </mesh>

      <Html position={[0, 1.15, 0]} center distanceFactor={15}>
        <div
          className={`px-2.5 py-1 rounded-full border text-xs font-bold whitespace-nowrap shadow-md ${
            isLunarEclipsed
              ? 'bg-red-950/90 border-red-500 text-red-100 animate-pulse'
              : 'bg-slate-900/90 border-slate-600 text-slate-100'
          }`}
        >
          {isLunarEclipsed
            ? '🌑 القمر الدموي'
            : showPhaseLabel && phaseLabel
              ? `🌙 القمر (${phaseLabel})`
              : '🌙 القمر'}
        </div>
      </Html>
    </group>
  );
};

// Volumetric Umbra and Penumbra Shadow Cones properly aligned along shadow direction
const ShadowGeometry: React.FC<{
  sourcePos: [number, number, number];
  occluderPos: [number, number, number];
  type: 'solar' | 'lunar';
}> = ({ sourcePos, occluderPos, type }) => {
  const length = type === 'solar' ? 6.2 : 9.0;
  const occluderRadius = type === 'solar' ? 0.65 : 1.6;
  const umbraTipRadius = type === 'solar' ? 0.08 : 0.35;
  const penumbraFarRadius = type === 'solar' ? 1.35 : 2.8;

  const { targetPos, quaternion } = useMemo(() => {
    const dir = new THREE.Vector3(
      occluderPos[0] - sourcePos[0],
      occluderPos[1] - sourcePos[1],
      occluderPos[2] - sourcePos[2]
    ).normalize();

    const pos = new THREE.Vector3(...occluderPos).add(dir.clone().multiplyScalar(length / 2));
    // CylinderGeometry axis is +Y; rotate +Y onto shadow direction vector
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    return { targetPos: pos, quaternion: quat };
  }, [
    sourcePos[0],
    sourcePos[1],
    sourcePos[2],
    occluderPos[0],
    occluderPos[1],
    occluderPos[2],
    length,
  ]);

  return (
    <group>
      {/* Dark Converging Umbra Cone */}
      <mesh position={targetPos} quaternion={quaternion}>
        <cylinderGeometry args={[umbraTipRadius, occluderRadius, length, 20, 1, true]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.48} side={THREE.DoubleSide} />
      </mesh>

      {/* Expanding Penumbra Cone */}
      <mesh position={targetPos} quaternion={quaternion}>
        <cylinderGeometry args={[penumbraFarRadius, occluderRadius, length, 20, 1, true]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// Alignment Light Ray Guide
const AlignmentLine: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
}> = ({ start, end }) => {
  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array([...start, ...end]);
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geom;
  }, [start[0], start[1], start[2], end[0], end[1], end[2]]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#fef08a" transparent opacity={0.2} />
    </lineSegments>
  );
};

// Camera Controller Preset
const CameraPresetController: React.FC<{
  preset: AstronomyCameraPreset;
  earthPos: [number, number, number];
}> = ({ preset, earthPos }) => {
  const { camera, controls } = useThree();
  const prevPresetRef = useRef<string>(preset);
  const isTransitioningRef = useRef<boolean>(false);
  const targetPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 8, 20));
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (prevPresetRef.current !== preset) {
      prevPresetRef.current = preset;
      isTransitioningRef.current = true;

      if (preset === 'system') {
        targetPosRef.current.set(0, 8, 20);
        lookTargetRef.current.set(0, 0, 0);
      } else if (preset === 'earth') {
        targetPosRef.current.set(earthPos[0] + 3, 2.5, 7);
        lookTargetRef.current.set(earthPos[0], 0, 0);
      } else if (preset === 'moon') {
        targetPosRef.current.set(earthPos[0] - 2, 2, 8);
        lookTargetRef.current.set(earthPos[0] - 2, 0, 0);
      } else if (preset === 'top') {
        targetPosRef.current.set(0, 24, 0.1);
        lookTargetRef.current.set(0, 0, 0);
      }
    }
  }, [preset, earthPos]);

  useEffect(() => {
    const orbitControls = controls as any;
    if (!orbitControls?.addEventListener) return;

    const onStart = () => {
      isTransitioningRef.current = false;
    };
    orbitControls.addEventListener('start', onStart);
    return () => {
      orbitControls.removeEventListener('start', onStart);
    };
  }, [controls]);

  useFrame(() => {
    if (!isTransitioningRef.current) return;

    camera.position.lerp(targetPosRef.current, 0.06);

    const orbitControls = controls as any;
    if (orbitControls?.target) {
      orbitControls.target.lerp(lookTargetRef.current, 0.06);
      orbitControls.update();
    } else {
      camera.lookAt(lookTargetRef.current);
    }

    if (camera.position.distanceTo(targetPosRef.current) < 0.08) {
      camera.position.copy(targetPosRef.current);
      if (orbitControls?.target) {
        orbitControls.target.copy(lookTargetRef.current);
        orbitControls.update();
      }
      isTransitioningRef.current = false;
    }
  });

  return null;
};

export const AstronomyChamber3D: React.FC<AstronomyChamber3DProps> = ({
  simulationType,
  time,
  showShadows,
  showOrbits,
  sunIntensity,
  cameraPreset,
}) => {
  const { sunPos, earthPos, moonPos, orbitRadius, isSolarTotality, isLunarEclipsed, moonPhaseName } =
    useMemo(() => computeAstronomyState(simulationType, time), [simulationType, time]);

  return (
    <div data-preserve-dark className="w-full h-full relative bg-slate-950 overflow-hidden">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 8, 20], fov: 45 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'default' }}
      >
        <color attach="background" args={['#030712']} />

        {/* Starfield */}
        <Stars radius={120} depth={50} count={1500} factor={4} saturation={0.4} fade speed={0.8} />

        {/* Ambient celestial lighting */}
        <ambientLight intensity={0.14} />

        <CameraPresetController preset={cameraPreset} earthPos={earthPos} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.06} maxDistance={40} minDistance={4} />

        {/* 3D Sun */}
        <SunObject position={sunPos} intensity={sunIntensity} />

        {/* 3D Earth */}
        <EarthObject position={earthPos} sunPosition={sunPos} isTotality={isSolarTotality} />

        {/* 3D Moon */}
        <MoonObject
          position={moonPos}
          isLunarEclipsed={isLunarEclipsed}
          phaseLabel={moonPhaseName}
          showPhaseLabel={simulationType === 'phases'}
        />

        {/* Moon Orbit Trajectory Ring matching active mode's orbitRadius */}
        {showOrbits && (
          <mesh rotation={[Math.PI / 2, 0, 0]} position={earthPos}>
            <ringGeometry args={[orbitRadius - 0.05, orbitRadius + 0.05, 64]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.32} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Umbra & Penumbra Volumetric Cones */}
        {showShadows && simulationType === 'solar' && (
          <ShadowGeometry sourcePos={sunPos} occluderPos={moonPos} type="solar" />
        )}

        {showShadows && simulationType === 'lunar' && (
          <ShadowGeometry sourcePos={sunPos} occluderPos={earthPos} type="lunar" />
        )}

        {/* Alignment Light Ray Guides */}
        <AlignmentLine start={sunPos} end={earthPos} />
      </Canvas>

      {/* In-Canvas Dynamic Event Banner */}
      <div className="absolute top-3 left-3 right-3 sm:right-auto z-10 pointer-events-none flex flex-col gap-2">
        {isSolarTotality && (
          <div className="px-3 py-1.5 rounded-xl bg-amber-950/85 border border-amber-400/70 backdrop-blur-md text-amber-100 text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span>كسوف كلي نشط: ظاهرة خاتم الماس والهالة الشمسية</span>
          </div>
        )}

        {isLunarEclipsed && (
          <div className="px-3 py-1.5 rounded-xl bg-red-950/85 border border-red-500/70 backdrop-blur-md text-red-100 text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
            <span>خسوف كلي نشط: القمر في ظل الأرض بسبب تشتت رايلي</span>
          </div>
        )}

        {simulationType === 'phases' && (
          <div className="px-3 py-1.5 rounded-xl bg-slate-900/85 border border-sky-400/50 backdrop-blur-md text-sky-100 text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
            <span>الطور القمري الحالي: {moonPhaseName}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default AstronomyChamber3D;
