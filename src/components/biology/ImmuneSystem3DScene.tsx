import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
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
  const virusRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    elapsedRef.current += delta;
    if (virusRef.current) {
      virusRef.current.rotation.y += delta * 0.48;
      virusRef.current.rotation.x += delta * 0.3;
      if (bobbing) {
        virusRef.current.position.y = position[1] + Math.sin(elapsedRef.current * 2) * 0.4;
      }
    }
  });

  // 12 Spikes on dodecahedron vertices
  const spikes = useMemo(() => {
    const s = [];
    const phi = (1 + Math.sqrt(5)) / 2;
    const v = [
      [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1],
      [1, 1, -1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1],
      [0, 1/phi, phi], [0, -1/phi, phi], [0, 1/phi, -phi], [0, -1/phi, -phi]
    ];
    for (const p of v) {
      const vec = new THREE.Vector3(p[0], p[1], p[2]).normalize().multiplyScalar(1.3);
      s.push([vec.x, vec.y, vec.z] as [number, number, number]);
    }
    return s;
  }, []);

  return (
    <group ref={virusRef} position={position}>
      {/* Central Viral Capsid */}
      <mesh>
        <dodecahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial
          color={isNeutralized ? "#64748b" : "#ef4444"}
          roughness={0.4}
          metalness={0.1}
          emissive={isNeutralized ? "#334155" : "#b91c1c"}
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* Surface Spikes (Antigens) */}
      {spikes.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshStandardMaterial
            color={isNeutralized ? "#94a3b8" : "#f97316"}
            emissive={isNeutralized ? "#475569" : "#ea580c"}
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}

      <Html position={[0, 1.8, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
        <div className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shadow-md select-none ${
          isNeutralized
            ? 'bg-slate-900/90 border-slate-600 text-slate-400'
            : 'bg-red-950/90 border-red-500 text-red-200 animate-pulse'
        }`}>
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

      <Html position={[0, 2.5, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
        <div className="px-2.5 py-1 rounded-xl bg-amber-950/90 border border-amber-500 text-xs font-bold text-amber-200 shadow-lg whitespace-nowrap select-none">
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
  // Default 'system' overview: full natural framing of the entire scene
  return {
    pos: [0, 1.8, isNarrowViewport ? 14.5 : 11.5],
    target: [0, 0, 0],
  };
}

// Camera Controller — transitions ONLY on explicit preset change/trigger,
// and immediately yields control on any user gesture (wheel, drag, touch).
const CameraPresetController: React.FC<{
  preset: 'system' | 'macrophage' | 'antibody' | 'virus';
  mode: 'innate' | 'adaptive' | 'memory';
  trigger?: number;
}> = ({ preset, mode, trigger = 0 }) => {
  const { camera, gl, size } = useThree();
  const initializedRef = useRef<boolean>(false);
  const prevKeyRef = useRef<string>(`${preset}:${trigger}`);
  const isTransitioningRef = useRef<boolean>(false);
  const targetPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.8, 11.5));
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  // Set natural initial framing once on mount without fighting future user zoom
  useEffect(() => {
    if (initializedRef.current || size.width === 0 || size.height === 0) return;
    initializedRef.current = true;
    const isNarrow = size.width / Math.max(size.height, 1) < 1.15;
    const { pos, target } = getCameraPresetVectors(preset, mode, isNarrow);
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    targetPosRef.current.set(pos[0], pos[1], pos[2]);
    lookTargetRef.current.set(target[0], target[1], target[2]);
  }, [camera, mode, preset, size.height, size.width]);

  // Smoothly transition ONLY when the user explicitly selects a camera preset or clicks Reset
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
  }, [preset, trigger, mode, size.width, size.height]);

  // Cancel programmatic camera transition immediately on any user gesture
  useEffect(() => {
    const dom = gl.domElement;
    const cancelTransition = () => {
      isTransitioningRef.current = false;
    };

    dom.addEventListener('wheel', cancelTransition, { passive: true });
    dom.addEventListener('pointerdown', cancelTransition, { passive: true });
    dom.addEventListener('touchstart', cancelTransition, { passive: true });

    return () => {
      dom.removeEventListener('wheel', cancelTransition);
      dom.removeEventListener('pointerdown', cancelTransition);
      dom.removeEventListener('touchstart', cancelTransition);
    };
  }, [gl]);

  useFrame((state) => {
    const orbitControls = state.controls as unknown as {
      state?: number;
      target?: THREE.Vector3;
      update?: () => void;
    } | null;
    if (orbitControls && orbitControls.state !== undefined && orbitControls.state !== -1) {
      isTransitioningRef.current = false;
    }

    if (!isTransitioningRef.current) return;

    camera.position.lerp(targetPosRef.current, 0.08);

    if (orbitControls?.target) {
      orbitControls.target.lerp(lookTargetRef.current, 0.08);
      orbitControls.update?.();
    } else {
      camera.lookAt(lookTargetRef.current);
    }

    const posDone = camera.position.distanceTo(targetPosRef.current) < 0.05;
    const targetDone = !orbitControls?.target || orbitControls.target.distanceTo(lookTargetRef.current) < 0.05;

    if (posDone && targetDone) {
      camera.position.copy(targetPosRef.current);
      if (orbitControls?.target) {
        orbitControls.target.copy(lookTargetRef.current);
        orbitControls.update?.();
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
  // Antibodies dynamic positions symmetrically centered around the active pathogens
  const antibodies = useMemo(() => {
    const list = [];
    const count = mode === 'innate' ? 2 : antibodyCount;
    const baseRadius = mode === 'memory' ? 2.8 : 2.3;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const rad = baseRadius + (i % 2) * 0.65;
      list.push({
        pos: [Math.cos(angle) * rad, Math.sin(angle) * 1.6, Math.sin(angle * 2) * 1.1] as [number, number, number],
        rot: [0, 0, angle + Math.PI / 2] as [number, number, number]
      });
    }
    return list;
  }, [antibodyCount, mode]);

  return (
    <div className="w-full h-full relative bg-slate-950 overflow-hidden">
      <Canvas
        camera={{ position: [0, 1.8, 11.5], fov: 46 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#0a0814']} />

        <ambientLight intensity={0.45} />
        <pointLight position={[10, 10, 10]} intensity={1.3} color="#ffffff" />
        <pointLight position={[-10, -5, -5]} intensity={0.6} color="#38bdf8" />

        <CameraPresetController preset={cameraPreset} mode={mode} trigger={cameraTrigger} />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.06}
          enableZoom={true}
          zoomSpeed={0.9}
          maxDistance={24}
          minDistance={3.5}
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
