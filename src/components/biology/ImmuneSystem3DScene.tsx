import React, { useRef, useMemo, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';

export interface ImmuneSystem3DSceneProps {
  mode: 'innate' | 'adaptive' | 'memory';
  antibodyCount: number;
  isPlaying?: boolean;
  cameraPreset: 'system' | 'macrophage' | 'antibody' | 'virus';
  cameraTrigger?: number;
}

// 3D Y-Shaped IgG Antibody Component with active motion toward target virus
const Antibody3D: React.FC<{
  basePosition: [number, number, number];
  targetPosition: [number, number, number];
  rotation: [number, number, number];
  phase: number;
  isPlaying: boolean;
  isNeutralized: boolean;
}> = ({ basePosition, targetPosition, rotation, phase, isPlaying, isNeutralized }) => {
  const groupRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const baseVec = useMemo(() => new THREE.Vector3(...basePosition), [basePosition]);
  const targetVec = useMemo(() => new THREE.Vector3(...targetPosition), [targetPosition]);
  const dirVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (isPlaying) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    const t = elapsedRef.current;
    // Move inward toward the virus spikes (tightly bound when neutralized, oscillating inward when active)
    dirVec.subVectors(targetVec, baseVec);
    const pullFactor = isNeutralized
      ? 0.42 + Math.sin(t * 2.2 + phase) * 0.04
      : 0.24 + (Math.sin(t * 1.8 + phase) * 0.5 + 0.5) * 0.24;

    groupRef.current.position.set(
      baseVec.x + dirVec.x * pullFactor,
      baseVec.y + dirVec.y * pullFactor + Math.sin(t * 1.6 + phase) * 0.14,
      baseVec.z + dirVec.z * pullFactor
    );
    groupRef.current.lookAt(targetVec);
  });

  return (
    <group ref={groupRef} position={basePosition} rotation={rotation} scale={[0.45, 0.45, 0.45]}>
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

      {/* Antigen-binding tips */}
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
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    if (virusRef.current) {
      const spinSpeed = isNeutralized ? 0.12 : 0.48;
      virusRef.current.rotation.y += dt * spinSpeed;
      virusRef.current.rotation.x += dt * (spinSpeed * 0.6);
    }
    if (outerGroupRef.current && bobbing) {
      outerGroupRef.current.position.y = position[1] + Math.sin(elapsedRef.current * 2) * 0.35;
    }
  });

  const spikes = useMemo(() => {
    const s: Array<[number, number, number]> = [];
    const phi = (1 + Math.sqrt(5)) / 2;
    const v = [
      [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1],
      [1, 1, -1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1],
      [0, 1 / phi, phi], [0, -1 / phi, phi], [0, 1 / phi, -phi], [0, -1 / phi, -phi],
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
          data-preserve-dark="true"
          className={`pointer-events-none select-none px-2.5 py-0.5 rounded-full border text-xs font-bold whitespace-nowrap shadow-md ${
            isNeutralized ? 'border-slate-500' : 'border-red-400'
          }`}
          style={{
            backgroundColor: isNeutralized ? 'rgba(15, 23, 42, 0.92)' : 'rgba(127, 29, 29, 0.94)',
            color: '#FFFFFF',
          }}
        >
          {isNeutralized ? 'فيروس مُحيَّد بالكامل' : 'فيروس نشط مهاجِم'}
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
    elapsedRef.current += Math.min(delta, 0.05);
    if (macroRef.current) {
      const t = elapsedRef.current;
      const s = 1 + Math.sin(t * 3) * 0.05;
      macroRef.current.scale.set(s, 1 + Math.cos(t * 2.5) * 0.04, s);
    }
  });

  return (
    <group position={[-2.3, 0, 0]}>
      <mesh ref={macroRef}>
        <sphereGeometry args={[2.0, 20, 20]} />
        <meshStandardMaterial color="#d97706" roughness={0.6} metalness={0.1} transparent opacity={0.75} />
      </mesh>

      <mesh position={[0.2, 0.2, 0]}>
        <sphereGeometry args={[0.8, 14, 14]} />
        <meshStandardMaterial color="#92400e" roughness={0.4} />
      </mesh>

      <mesh position={[1.6, 0.4, 0]} rotation={[0, 0, -0.4]}>
        <capsuleGeometry args={[0.35, 1.2, 6, 12]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} />
      </mesh>
      <mesh position={[1.5, -0.6, 0]} rotation={[0, 0, 0.4]}>
        <capsuleGeometry args={[0.35, 1.2, 6, 12]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} />
      </mesh>

      <Html position={[0, 2.5, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div
          dir="rtl"
          data-preserve-dark="true"
          className="pointer-events-none select-none px-2.5 py-1 rounded-xl border border-amber-500 text-xs font-bold shadow-lg whitespace-nowrap"
          style={{ backgroundColor: 'rgba(69, 26, 3, 0.94)', color: '#FEF3C7' }}
        >
          البلعم الكبير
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
  if (preset === 'macrophage' && mode === 'innate') {
    return {
      pos: [-1.8, 1.0, isNarrowViewport ? 9.2 : 7.0],
      target: [-2.3, 0, 0],
    };
  }
  if (preset === 'antibody' && mode !== 'innate') {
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

// Lightweight Interactive 2D Canvas Fallback when WebGL is unavailable
export const ImmuneSystem2DFallback: React.FC<{
  mode: 'innate' | 'adaptive' | 'memory';
  antibodyCount: number;
  isPlaying: boolean;
}> = ({ mode, antibodyCount, isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    let last = performance.now();

    const drawYAntibody = (x: number, y: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, 0);
      ctx.lineTo(-8, -8);
      ctx.moveTo(0, 0);
      ctx.lineTo(8, -8);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(-8, -8, 3, 0, Math.PI * 2);
      ctx.arc(8, -8, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawVirus = (cx: number, cy: number, radius: number, neutralized: boolean) => {
      ctx.fillStyle = neutralized ? '#64748b' : '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + (neutralized ? 0 : t * 0.6);
        const sx = cx + Math.cos(a) * (radius + 9);
        const sy = cy + Math.sin(a) * (radius + 9);
        ctx.strokeStyle = neutralized ? '#94a3b8' : '#f97316';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.fillStyle = neutralized ? '#cbd5e1' : '#fb923c';
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (isPlaying && !document.hidden) t += dt;

      const W = canvas.width;
      const H = canvas.height;
      ctx.fillStyle = '#0a0814';
      ctx.fillRect(0, 0, W, H);

      if (mode === 'innate') {
        const mx = W * 0.36;
        const my = H * 0.52;
        const pulse = 1 + Math.sin(t * 2.5) * 0.04;
        ctx.fillStyle = 'rgba(217, 119, 6, 0.78)';
        ctx.beginPath();
        ctx.arc(mx, my, 68 * pulse, 0.35, Math.PI * 2 - 0.35);
        ctx.lineTo(mx + 22, my);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.arc(mx - 14, my - 10, 24, 0, Math.PI * 2);
        ctx.fill();

        drawVirus(W * 0.66, H * 0.52 + Math.sin(t * 2) * 14, 28, false);
      } else if (mode === 'adaptive') {
        const cx = W / 2;
        const cy = H * 0.52;
        const neutralized = antibodyCount >= 8;
        drawVirus(cx, cy, 34, neutralized);

        for (let i = 0; i < antibodyCount; i++) {
          const a = (i / antibodyCount) * Math.PI * 2 + (isPlaying ? t * 0.25 : 0);
          const dist = neutralized ? 58 : 88 + Math.sin(t * 2 + i) * 14;
          const ax = cx + Math.cos(a) * dist;
          const ay = cy + Math.sin(a) * dist;
          drawYAntibody(ax, ay, a - Math.PI / 2);
        }
      } else {
        const targets: [number, number][] = [
          [W * 0.35, H * 0.52],
          [W * 0.65, H * 0.48],
        ];
        targets.forEach(([vx, vy]) => drawVirus(vx, vy, 28, true));
        const surgeCount = 12;
        for (let i = 0; i < surgeCount; i++) {
          const [vx, vy] = targets[i % 2];
          const a = ((Math.floor(i / 2) / 6) * Math.PI * 2) + t * 0.2;
          const ax = vx + Math.cos(a) * 52;
          const ay = vy + Math.sin(a) * 52;
          drawYAntibody(ax, ay, a - Math.PI / 2);
        }
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [mode, antibodyCount, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={400}
      aria-label="عرض ثنائي الأبعاد تفاعلي للاستجابة المناعية"
      className="w-full h-full block object-contain bg-[#0a0814]"
    />
  );
};

// Inner 3D Scene consuming SimQualityGate
const ImmuneSystemCanvas3D: React.FC<ImmuneSystem3DSceneProps> = ({
  mode,
  antibodyCount,
  isPlaying = true,
  cameraPreset,
  cameraTrigger = 0,
}) => {
  const { quality } = useSimQuality();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioningRef = useRef<boolean>(false);

  const handleControlsStart = useCallback(() => {
    isTransitioningRef.current = false;
  }, []);

  // In memory mode, always show a strong rapid secondary surge of 12 IgG antibodies (independent of adaptive slider)
  const effectiveAntibodyCount = mode === 'memory' ? 12 : antibodyCount;

  const antibodies = useMemo(() => {
    const list: {
      basePos: [number, number, number];
      targetPos: [number, number, number];
      rot: [number, number, number];
      phase: number;
    }[] = [];
    if (mode === 'innate') return list;

    const count = effectiveAntibodyCount;
    const baseRadius = mode === 'memory' ? 2.4 : 2.6;
    for (let i = 0; i < count; i++) {
      const targetPos: [number, number, number] =
        mode === 'memory' ? (i % 2 === 0 ? [-2, 0, 0] : [2, 0.5, 0]) : [0, 0, 0];
      const idxInGroup = mode === 'memory' ? Math.floor(i / 2) : i;
      const groupSize = mode === 'memory' ? Math.ceil(count / 2) : count;
      const angle = (idxInGroup / Math.max(1, groupSize)) * Math.PI * 2;
      const rad = baseRadius + (i % 2) * 0.45;
      list.push({
        basePos: [
          targetPos[0] + Math.cos(angle) * rad,
          targetPos[1] + Math.sin(angle) * 1.45,
          targetPos[2] + Math.sin(angle * 2) * 1.0,
        ],
        targetPos,
        rot: [0, 0, angle + Math.PI / 2],
        phase: i * 0.7,
      });
    }
    return list;
  }, [effectiveAntibodyCount, mode]);

  return (
    <Canvas
      camera={{ position: [0, 1.8, 11.5], fov: 46 }}
      dpr={quality === 'low' ? [1, 1] : [1, 1.5]}
      gl={{ antialias: quality !== 'low', alpha: false, powerPreference: 'high-performance' }}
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

      {mode === 'innate' && (
        <group>
          <Macrophage3D isPlaying={isPlaying} />
          <Virus3D position={[1.8, 0, 0]} isNeutralized={false} isPlaying={isPlaying} bobbing />
        </group>
      )}

      {mode === 'adaptive' && (
        <group>
          <Virus3D position={[0, 0, 0]} isNeutralized={antibodyCount >= 8} isPlaying={isPlaying} />
          {antibodies.map((ab, idx) => (
            <Antibody3D
              key={idx}
              basePosition={ab.basePos}
              targetPosition={ab.targetPos}
              rotation={ab.rot}
              phase={ab.phase}
              isPlaying={isPlaying}
              isNeutralized={antibodyCount >= 8}
            />
          ))}
        </group>
      )}

      {mode === 'memory' && (
        <group>
          <Virus3D position={[-2, 0, 0]} isNeutralized isPlaying={isPlaying} />
          <Virus3D position={[2, 0.5, 0]} isNeutralized isPlaying={isPlaying} />
          {antibodies.map((ab, idx) => (
            <Antibody3D
              key={idx}
              basePosition={ab.basePos}
              targetPosition={ab.targetPos}
              rotation={ab.rot}
              phase={ab.phase}
              isPlaying={isPlaying}
              isNeutralized
            />
          ))}
        </group>
      )}
    </Canvas>
  );
};

export const ImmuneSystem3DScene: React.FC<ImmuneSystem3DSceneProps> = (props) => {
  return (
    <div
      dir="ltr"
      data-preserve-dark="true"
      className="w-full h-full relative bg-[#0a0814] overflow-hidden overscroll-contain touch-none"
    >
      <SimQualityGate
        fallback={
          <ImmuneSystem2DFallback
            mode={props.mode}
            antibodyCount={props.antibodyCount}
            isPlaying={props.isPlaying ?? true}
          />
        }
      >
        <ImmuneSystemCanvas3D {...props} />
      </SimQualityGate>
    </div>
  );
};

export default ImmuneSystem3DScene;
