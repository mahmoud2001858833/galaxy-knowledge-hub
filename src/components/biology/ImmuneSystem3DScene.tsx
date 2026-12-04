import React, { useRef, useMemo, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

interface ImmuneSystem3DSceneProps {
  mode: 'innate' | 'adaptive' | 'memory';
  antibodyCount: number;
  isPlaying?: boolean;
  time?: number;
  cameraPreset: 'system' | 'macrophage' | 'antibody' | 'virus';
  cameraTrigger?: number;
}

// 3D Y-Shaped Antibody Component
const Antibody3D: React.FC<{ position: [number, number, number]; rotation?: [number, number, number] }> = ({
  position,
  rotation = [0, 0, 0]
}) => {
  return (
    <group position={position} rotation={rotation} scale={[0.45, 0.45, 0.45]}>
      {/* Stem (Fc Region) */}
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 1.2, 8]} />
        <meshStandardMaterial color="#0284c7" roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Left Fab Arm */}
      <mesh position={[-0.45, 0.35, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <cylinderGeometry args={[0.1, 0.1, 1.0, 8]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Right Fab Arm */}
      <mesh position={[0.45, 0.35, 0]} rotation={[0, 0, Math.PI / 4]}>
        <cylinderGeometry args={[0.1, 0.1, 1.0, 8]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Antigen-binding tips (Paratopes) */}
      <mesh position={[-0.8, 0.7, 0]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.8, 0.7, 0]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
};

// 3D Pathogen (Virus with spikes)
const Virus3D: React.FC<{
  position: [number, number, number];
  isNeutralized?: boolean;
  isPlaying?: boolean;
  bobbing?: boolean;
}> = ({ position, isNeutralized, isPlaying = true, bobbing = false }) => {
  const outerGroupRef = useRef<THREE.Group>(null);
  const virusRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    elapsedRef.current += delta;
    if (virusRef.current) {
      virusRef.current.rotation.y += delta * 0.48;
      virusRef.current.rotation.x += delta * 0.3;
    }
    if (outerGroupRef.current && bobbing) {
      outerGroupRef.current.position.y = position[1] + Math.sin(elapsedRef.current * 2) * 0.4;
    }
  });

  // 12 Spikes on dodecahedron vertices
  const spikes = useMemo(() => {
    const s: Array<[number, number, number]> = [];
    const phi = (1 + Math.sqrt(5)) / 2;
    const v = [
      [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1],
      [1, 1, -1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1],
      [0, 1 / phi, phi], [0, -1 / phi, phi], [0, 1 / phi, -phi], [0, -1 / phi, -phi]
    ];
    for (const p of v) {
      const vec = new THREE.Vector3(p[0], p[1], p[2]).normalize().multiplyScalar(1.3);
      s.push([vec.x, vec.y, vec.z]);
    }
    return s;
  }, []);

  return (
    <group ref={outerGroupRef} position={position}>
      <group ref={virusRef}>
        {/* Central Viral Capsid */}
        <mesh>
          <dodecahedronGeometry args={[0.9, 1]} />
          <meshStandardMaterial
            color={isNeutralized ? '#64748b' : '#ef4444'}
            roughness={0.35}
            metalness={0.1}
            emissive={isNeutralized ? '#334155' : '#b91c1c'}
            emissiveIntensity={0.35}
          />
        </mesh>

        {/* Surface Spikes (Antigens) */}
        {spikes.map((pos, i) => (
          <mesh key={i} position={pos}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshStandardMaterial
              color={isNeutralized ? '#94a3b8' : '#f97316'}
              emissive={isNeutralized ? '#475569' : '#ea580c'}
              emissiveIntensity={0.55}
            />
          </mesh>
        ))}
      </group>

      <Html position={[0, 1.9, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div
          dir="rtl"
          data-preserve-dark
          className={`pointer-events-none select-none px-2.5 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap shadow-md ${
            isNeutralized ? 'border-slate-500' : 'border-red-400 animate-pulse'
          }`}
          style={{
            backgroundColor: isNeutralized ? 'rgba(15, 23, 42, 0.92)' : 'rgba(127, 29, 29, 0.94)',
            color: '#FFFFFF',
          }}
        >
          {isNeutralized ? '🛡️ فيروس تم تحييده (Neutralized)' : '🦠 مستضد فيروسي نشط (Pathogen)'}
        </div>
      </Html>
    </group>
  );
};

// 3D Macrophage (Phagocyte with amoeboid motion)
const Macrophage3D: React.FC<{ isPlaying?: boolean }> = ({ isPlaying = true }) => {
  const macroRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    elapsedRef.current += delta;
    if (macroRef.current) {
      const t = elapsedRef.current;
      const s = 1 + Math.sin(t * 3) * 0.05;
      macroRef.current.scale.set(s, 1 + Math.cos(t * 2.5) * 0.04, s);
    }
  });

  return (
    <group position={[-2.3, 0, 0]}>
      <mesh ref={macroRef}>
        <sphereGeometry args={[2.0, 24, 24]} />
        <meshStandardMaterial
          color="#d97706"
          roughness={0.6}
          metalness={0.1}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Nucleus inside macrophage */}
      <mesh position={[0.2, 0.2, 0]}>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshStandardMaterial color="#92400e" roughness={0.4} />
      </mesh>

      {/* Pseudopodia engulfing arms */}
      <mesh position={[1.6, 0.4, 0]} rotation={[0, 0, -0.4]}>
        <capsuleGeometry args={[0.35, 1.2, 8, 16]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} />
      </mesh>
      <mesh position={[1.5, -0.6, 0]} rotation={[0, 0, 0.4]}>
        <capsuleGeometry args={[0.35, 1.2, 8, 16]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} />
      </mesh>

      <Html position={[0, 2.5, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div
          dir="rtl"
          data-preserve-dark
          className="pointer-events-none select-none px-2.5 py-1 rounded-xl border border-amber-500 text-xs font-bold shadow-lg whitespace-nowrap"
          style={{ backgroundColor: 'rgba(69, 26, 3, 0.94)', color: '#FEF3C7' }}
        >
          🧫 البلعم الكبير (Macrophage)
        </div>
      </Html>
    </group>
  );
};

function getCameraPresetVectors(
  preset: 'system' | 'macrophage' | 'antibody' | 'virus',
  mode: 'innate' | 'adaptive' | 'memory',
  isNarrowViewport: boolean
): { pos: [number, number, number]; target: [number, number, number] } {
  if (preset === 'macrophage') {
    return {
      pos: [-1.8, 1.0, isNarrowViewport ? 9.2 : 7.0],
      target: [-2.3, 0, 0],
    };
  }
  if (preset === 'antibody') {
    return {
      pos: [2.2, 1.0, isNarrowViewport ? 7.8 : 6.0],
      target: [2.0, 0, 0],
    };
  }
  if (preset === 'virus') {
    if (mode === 'innate') {
      return {
        pos: [1.8, 0.6, isNarrowViewport ? 6.8 : 5.2],
        target: [1.8, 0, 0],
      };
    }
    if (mode === 'memory') {
      return {
        pos: [2.0, 0.7, isNarrowViewport ? 6.8 : 5.2],
        target: [2.0, 0.5, 0],
      };
    }
    return {
      pos: [0, 0.6, isNarrowViewport ? 6.8 : 5.2],
      target: [0, 0, 0],
    };
  }
  return {
    pos: [0, 1.8, isNarrowViewport ? 14.5 : 11.5],
    target: [0, 0, 0],
  };
}

// Camera Controller — transitions ONLY on explicit preset change/trigger and yields immediately to user mouse wheel/drag
const CameraPresetController: React.FC<{
  preset: 'system' | 'macrophage' | 'antibody' | 'virus';
  mode: 'innate' | 'adaptive' | 'memory';
  trigger?: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  isTransitioningRef: React.MutableRefObject<boolean>;
}> = ({ preset, mode, trigger = 0, controlsRef, isTransitioningRef }) => {
  const { camera, size } = useThree();
  const initializedRef = useRef<boolean>(false);
  const prevKeyRef = useRef<string>(`${preset}:${trigger}`);
  const targetPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.8, 11.5));
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (initializedRef.current || size.width === 0 || size.height === 0) return;
    initializedRef.current = true;
    const isNarrow = size.width / Math.max(size.height, 1) < 1.15;
    const { pos, target } = getCameraPresetVectors(preset, mode, isNarrow);
    camera.position.set(pos[0], pos[1], pos[2]);
    if (controlsRef.current) {
      controlsRef.current.target.set(target[0], target[1], target[2]);
      controlsRef.current.update();
    } else {
      camera.lookAt(target[0], target[1], target[2]);
    }
    targetPosRef.current.set(pos[0], pos[1], pos[2]);
    lookTargetRef.current.set(target[0], target[1], target[2]);
  }, [camera, controlsRef, mode, preset, size.height, size.width]);

  useEffect(() => {
    const key = `${preset}:${trigger}`;
    if (prevKeyRef.current !== key) {
      prevKeyRef.current = key;
      const isNarrow = size.width / Math.max(size.height, 1) < 1.15;
      const { pos, target } = getCameraPresetVectors(preset, mode, isNarrow);
      targetPosRef.current.set(pos[0], pos[1], pos[2]);
      lookTargetRef.current.set(target[0], target[1], target[2]);
      isTransitioningRef.current = true;
    }
  }, [preset, trigger, mode, size.width, size.height, isTransitioningRef]);

  useFrame(({ camera: activeCamera }) => {
    if (!isTransitioningRef.current) return;

    activeCamera.position.lerp(targetPosRef.current, 0.08);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(lookTargetRef.current, 0.08);
      controlsRef.current.update();
    } else {
      activeCamera.lookAt(lookTargetRef.current);
    }

    const posDone = activeCamera.position.distanceTo(targetPosRef.current) < 0.05;
    const targetDone = !controlsRef.current || controlsRef.current.target.distanceTo(lookTargetRef.current) < 0.05;
    if (posDone && targetDone) {
      activeCamera.position.copy(targetPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(lookTargetRef.current);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    }
  });

  return null;
};

export const ImmuneSystem3DScene: React.FC<ImmuneSystem3DSceneProps> = ({
  mode,
  antibodyCount,
  isPlaying = true,
  cameraPreset,
  cameraTrigger = 0,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioningRef = useRef<boolean>(false);

  const handleControlsStart = useCallback(() => {
    isTransitioningRef.current = false;
  }, []);

  const antibodies = useMemo(() => {
    const list = [];
    const count = mode === 'innate' ? 2 : antibodyCount;
    const baseRadius = mode === 'memory' ? 2.8 : 2.3;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const rad = baseRadius + (i % 2) * 0.65;
      list.push({
        pos: [Math.cos(angle) * rad, Math.sin(angle) * 1.5, Math.sin(angle * 2) * 1.1] as [number, number, number],
        rot: [0, 0, angle + Math.PI / 2] as [number, number, number]
      });
    }
    return list;
  }, [antibodyCount, mode]);

  return (
    <div
      dir="ltr"
      data-preserve-dark
      className="w-full h-full relative bg-slate-950 overflow-hidden overscroll-contain touch-none"
    >
      <Canvas
        camera={{ position: [0, 1.8, 11.5], fov: 46 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <color attach="background" args={['#0a0814']} />

        <ambientLight intensity={0.75} />
        <pointLight position={[10, 10, 10]} intensity={1.4} color="#ffffff" />
        <pointLight position={[-10, -5, -5]} intensity={0.8} color="#38bdf8" />

        <CameraPresetController
          preset={cameraPreset}
          mode={mode}
          trigger={cameraTrigger}
          controlsRef={controlsRef}
          isTransitioningRef={isTransitioningRef}
        />
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.06}
          enableZoom
          zoomSpeed={0.9}
          maxDistance={25}
          minDistance={3}
          onStart={handleControlsStart}
        />

        {/* Mode 1: Innate Immunity (Macrophage Phagocytosis) */}
        {mode === 'innate' && (
          <group>
            <Macrophage3D isPlaying={isPlaying} />
            <Virus3D position={[1.8, 0, 0]} isNeutralized={false} isPlaying={isPlaying} bobbing={true} />
          </group>
        )}

        {/* Mode 2: Adaptive Immunity (Antibodies Neutralization) */}
        {mode === 'adaptive' && (
          <group>
            <Virus3D position={[0, 0, 0]} isNeutralized={antibodyCount >= 8} isPlaying={isPlaying} />
            {antibodies.map((ab, idx) => (
              <Antibody3D key={idx} position={ab.pos} rotation={ab.rot} />
            ))}
          </group>
        )}

        {/* Mode 3: Memory & Secondary Response */}
        {mode === 'memory' && (
          <group>
            <Virus3D position={[-2, 0, 0]} isNeutralized={true} isPlaying={isPlaying} />
            <Virus3D position={[2, 0.5, 0]} isNeutralized={true} isPlaying={isPlaying} />
            {antibodies.map((ab, idx) => (
              <Antibody3D key={idx} position={ab.pos} rotation={ab.rot} />
            ))}
          </group>
        )}
      </Canvas>
    </div>
  );
};

export default ImmuneSystem3DScene;
