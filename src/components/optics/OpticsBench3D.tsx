import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useSimQuality } from '@/components/sim3d/SimQualityGate';

export type OpticsMode = 'prism' | 'lens' | 'interference' | 'polarization';

export interface OpticsBench3DProps {
  mode: OpticsMode;
  prismAngle: number;
  focalLength: number;
  lensType: 'convex' | 'concave';
  slitDistance: number;
  polarizerAngle: number;
  isPlaying: boolean;
  cameraPreset: 'bench' | 'prism' | 'screen' | 'top';
}

// -------------------------------------------------------------
// Sub-component: 3D Dispersive Glass Prism with Snell's Law Rays
// -------------------------------------------------------------
function PrismMode3D({ prismAngle, isPlaying }: { prismAngle: number; isPlaying: boolean }) {
  const pulseRef = useRef<THREE.Mesh>(null);

  const { geometry, rays, entryX, beamLength } = useMemo(() => {
    const angleRad = (prismAngle * Math.PI) / 180;
    const height = 2.2;
    const halfWidth = Math.max(0.55, height * Math.tan(angleRad / 2) * 0.85);
    const depth = 2.6;

    const shape = new THREE.Shape();
    shape.moveTo(0, height / 2);
    shape.lineTo(-halfWidth, -height / 2);
    shape.lineTo(halfWidth, -height / 2);
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth,
      bevelEnabled: false,
    });
    geom.center();

    // Exact Snell's law through triangular prism: rays bend DOWNWARD toward the prism base
    const spectralColors = [
      { name: 'أحمر', color: '#ef4444', n: 1.512 },
      { name: 'برتقالي', color: '#f97316', n: 1.516 },
      { name: 'أصفر', color: '#eab308', n: 1.520 },
      { name: 'أخضر', color: '#22c55e', n: 1.525 },
      { name: 'سماوي', color: '#06b6d4', n: 1.530 },
      { name: 'أزرق', color: '#3b82f6', n: 1.535 },
      { name: 'بنفسجي', color: '#a855f7', n: 1.542 },
    ];

    const eX = -halfWidth * 0.48;
    const eY = 0.05;
    const exitX = halfWidth * 0.52;
    const screenX = 4.55;

    const rayLines = spectralColors.map((sc) => {
      // Incident horizontal ray hits left face (normal tilted by A/2 from horizontal)
      const theta1 = angleRad / 2;
      const theta2 = Math.asin(Math.min(0.98, Math.sin(theta1) / sc.n));
      const theta3 = Math.max(0.05, angleRad - theta2);
      const theta4 = Math.asin(Math.min(0.98, sc.n * Math.sin(theta3)));
      // Total downward deviation angle δ = θ1 + θ4 - A
      const deviation = Math.max(0.12, theta1 + theta4 - angleRad);

      // Inside prism: slight downward tilt (theta1 - theta2)
      const insideSlope = -Math.tan(Math.max(0, theta1 - theta2));
      const exitY = eY + insideSlope * (exitX - eX);

      // After exiting right face: bends further downward toward the base
      const exitSlope = -Math.tan(deviation);
      const screenY = Math.max(-1.45, Math.min(1.45, exitY + exitSlope * (screenX - exitX)));

      const p1 = new THREE.Vector3(eX, eY, 0);
      const p2 = new THREE.Vector3(exitX, exitY, 0);
      const p3 = new THREE.Vector3(screenX, screenY, 0);

      const lineGeom = new THREE.BufferGeometry().setFromPoints([p1, p2, p3]);
      const lineMat = new THREE.LineBasicMaterial({
        color: sc.color,
        transparent: true,
        opacity: 0.92,
      });
      return { line: new THREE.Line(lineGeom, lineMat), geom: lineGeom, mat: lineMat };
    });

    const sourceX = -4.3;
    return {
      geometry: geom,
      rays: rayLines,
      entryX: eX,
      beamLength: Math.max(0.5, eX - sourceX),
    };
  }, [prismAngle]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      rays.forEach((r) => {
        r.geom.dispose();
        r.mat.dispose();
      });
    };
  }, [geometry, rays]);

  useFrame((state) => {
    if (!pulseRef.current || !isPlaying) return;
    const t = (state.clock.elapsedTime * 1.4) % 1;
    pulseRef.current.position.x = -4.3 + t * beamLength;
  });

  return (
    <group>
      {/* 3D Glass Prism */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color="#bae6fd"
          transparent
          opacity={0.34}
          roughness={0.08}
          metalness={0.12}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Incident Horizontal White Laser Beam (rotated along X-axis) */}
      <mesh position={[-4.3 + beamLength / 2, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, beamLength, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
      </mesh>

      {/* Animated Photon Pulse along Incident Beam */}
      <mesh ref={pulseRef} position={[-3.2, 0.05, 0]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>

      {/* Laser Emitter Torch */}
      <group position={[-4.5, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.24, 0.85, 14]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
        </mesh>
        <pointLight color="#ffffff" intensity={2.2} distance={5} />
      </group>

      {/* 7 Dispersed Spectral Rays */}
      {rays.map((ray, i) => (
        <primitive key={i} object={ray.line} />
      ))}

      {/* White Observation Screen */}
      <group position={[4.6, -0.25, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.4, 3.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        <Html position={[0, 1.85, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-amber-400/40 whitespace-nowrap shadow-lg"
            style={{ color: '#fde68a' }}
          >
            شاشة رصد الطيف الضوئي
          </div>
        </Html>
      </group>
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component: 3D Thin Lens Mode (Convex / Concave)
// -------------------------------------------------------------
function LensMode3D({
  focalLength,
  lensType,
  isPlaying,
}: {
  focalLength: number;
  lensType: 'convex' | 'concave';
  isPlaying: boolean;
}) {
  const pulseGroupRef = useRef<THREE.Group>(null);
  const fNorm = focalLength / 40;
  const isConvex = lensType === 'convex';

  const rayLines = useMemo(() => {
    const rayYs = [-1.0, -0.5, 0, 0.5, 1.0];
    return rayYs.map((y) => {
      const pStart = new THREE.Vector3(-4.5, y, 0);
      const pLens = new THREE.Vector3(0, y, 0);
      const xDist = 4.5;
      const slope = isConvex ? -y / fNorm : y / fNorm;
      const pEnd = new THREE.Vector3(xDist, y + slope * xDist, 0);

      const geom = new THREE.BufferGeometry().setFromPoints([pStart, pLens, pEnd]);
      const mat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 });
      return { line: new THREE.Line(geom, mat), geom, mat };
    });
  }, [fNorm, isConvex]);

  useEffect(() => {
    return () => {
      rayLines.forEach((r) => {
        r.geom.dispose();
        r.mat.dispose();
      });
    };
  }, [rayLines]);

  useFrame((state) => {
    if (!pulseGroupRef.current || !isPlaying) return;
    const t = (state.clock.elapsedTime * 0.9) % 1;
    pulseGroupRef.current.position.x = -4.5 + t * 4.5;
  });

  return (
    <group>
      {/* 3D Glass Lens */}
      <group position={[0, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.6, 1.6, isConvex ? 0.32 : 0.14, 28]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.35} roughness={0.08} metalness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[1.64, 0.08, 12, 28]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.2} />
        </mesh>

        <Html position={[0, 2.0, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-cyan-400/40 whitespace-nowrap shadow-lg"
            style={{ color: '#bae6fd' }}
          >
            {isConvex ? `عدسة محدبة مجمّعة (+${focalLength} مم)` : `عدسة مقعرة مفرّقة (-${focalLength} مم)`}
          </div>
        </Html>
      </group>

      {/* Optical Axis Line */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.015, 0.015, 10.0, 8]} />
        <meshBasicMaterial color="#64748b" transparent opacity={0.55} />
      </mesh>

      {/* Animated Photon Pulses */}
      <group ref={pulseGroupRef}>
        {[-1.0, 0, 1.0].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]}>
            <sphereGeometry args={[0.06, 10, 10]} />
            <meshBasicMaterial color="#7dd3fc" />
          </mesh>
        ))}
      </group>

      {/* Focal Point Markers */}
      <mesh position={[fNorm, 0, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" />
        <Html position={[0, -0.4, 0]} center>
          <div data-preserve-dark="true" className="text-xs font-bold font-mono" style={{ color: '#fca5a5' }}>
            F
          </div>
        </Html>
      </mesh>
      <mesh position={[-fNorm, 0, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" />
        <Html position={[0, -0.4, 0]} center>
          <div data-preserve-dark="true" className="text-xs font-bold font-mono" style={{ color: '#fca5a5' }}>
            F'
          </div>
        </Html>
      </mesh>

      {/* Light Rays */}
      {rayLines.map((ray, i) => (
        <primitive key={i} object={ray.line} />
      ))}
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component: 3D Young's Double Slit Interference
// -------------------------------------------------------------
function InterferenceMode3D({ slitDistance, isPlaying }: { slitDistance: number; isPlaying: boolean }) {
  const ripplesGroupRef = useRef<THREE.Group>(null);
  const dNorm = slitDistance / 40;
  const slitSeparationUm = slitDistance * 2;

  useFrame((state) => {
    if (!ripplesGroupRef.current || !isPlaying) return;
    const phase = (state.clock.elapsedTime * 0.7) % 1;
    ripplesGroupRef.current.children.forEach((child, i) => {
      const s = 0.35 + ((i * 0.14 + phase) % 1) * 1.15;
      child.scale.setScalar(s);
    });
  });

  // Physically dependent fringe intensities: Δy ∝ 1 / d (more fringes packed closer as slitDistance grows)
  const fringes = useMemo(() => {
    const count = 23;
    const screenHeight = 2.9;
    return Array.from({ length: count }).map((_, i) => {
      const y = ((i / (count - 1)) - 0.5) * screenHeight;
      const phase = Math.PI * (slitSeparationUm / 100) * y * 2.8;
      const intensity = Math.pow(Math.cos(phase), 2);
      return { y, intensity };
    });
  }, [slitSeparationUm]);

  return (
    <group>
      {/* Laser Light Emitter */}
      <mesh position={[-4.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.8, 14]} />
        <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.6} />
      </mesh>

      {/* Incident Coherent Green Beam */}
      <mesh position={[-2.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 2.6, 12]} />
        <meshBasicMaterial color="#22c55e" transparent opacity={0.85} />
      </mesh>

      {/* Double Slit Barrier Plate */}
      <group position={[-1.2, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.1, 3.2, 2.0]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, dNorm / 2, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.32, 8]} />
          <meshBasicMaterial color="#4ade80" />
        </mesh>
        <mesh position={[0, -dNorm / 2, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.32, 8]} />
          <meshBasicMaterial color="#4ade80" />
        </mesh>

        <Html position={[0, 1.85, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-emerald-400/40 whitespace-nowrap shadow-lg"
            style={{ color: '#a7f3d0' }}
          >
            حاجز الشق المزدوج ({slitSeparationUm} ميكرومتر)
          </div>
        </Html>
      </group>

      {/* Animated Wavefront Arcs from Slits */}
      <group ref={ripplesGroupRef} position={[-1.15, 0, 0]}>
        {Array.from({ length: 6 }).map((_, idx) => (
          <group key={idx}>
            <mesh position={[0, dNorm / 2, 0]}>
              <ringGeometry args={[2.1, 2.18, 24, 1, -Math.PI / 3, (2 * Math.PI) / 3]} />
              <meshBasicMaterial color="#22c55e" transparent opacity={0.22} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -dNorm / 2, 0]}>
              <ringGeometry args={[2.1, 2.18, 24, 1, -Math.PI / 3, (2 * Math.PI) / 3]} />
              <meshBasicMaterial color="#22c55e" transparent opacity={0.22} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Screen with slitDistance-dependent Interference Fringes */}
      <group position={[4.2, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.4, 3.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>

        {fringes.map((fringe, i) => (
          <mesh key={i} position={[-0.02, fringe.y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.8, 0.1]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={Math.max(0.03, fringe.intensity * 0.95)} />
          </mesh>
        ))}

        <Html position={[0, 1.85, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-emerald-400/40 whitespace-nowrap shadow-lg"
            style={{ color: '#a7f3d0' }}
          >
            أهداب التداخل على الشاشة
          </div>
        </Html>
      </group>
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component: 3D Polarization & Malus's Law Mode
// -------------------------------------------------------------
function PolarizationMode3D({ polarizerAngle, isPlaying }: { polarizerAngle: number; isPlaying: boolean }) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const angleRad = (polarizerAngle * Math.PI) / 180;
  const transmittedIntensity = Math.pow(Math.cos(angleRad), 2);

  useFrame((state) => {
    if (!pulseRef.current || !isPlaying) return;
    const t = (state.clock.elapsedTime * 1.2) % 1;
    pulseRef.current.position.x = -1.6 + t * 2.6;
    pulseRef.current.position.y = Math.sin(t * Math.PI * 6) * 0.25;
  });

  return (
    <group>
      {/* Unpolarized Light Source */}
      <mesh position={[-4.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.22, 0.22, 0.8, 14]} />
        <meshStandardMaterial color="#6366f1" emissive="#4f46e5" emissiveIntensity={0.6} />
      </mesh>

      {/* Unpolarized Beam */}
      <mesh position={[-3.0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 2.2, 12]} />
        <meshBasicMaterial color="#818cf8" transparent opacity={0.9} />
      </mesh>

      {/* Polarizer Filter 1 (Fixed Vertical 0°) */}
      <group position={[-1.8, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[1.25, 1.25, 0.1, 24]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.35} roughness={0.12} />
        </mesh>
        {[-0.6, -0.3, 0, 0.3, 0.6].map((z, i) => (
          <mesh key={i} position={[0.06, 0, z]}>
            <boxGeometry args={[0.02, 1.75, 0.02]} />
            <meshBasicMaterial color="#0284c7" />
          </mesh>
        ))}
        <Html position={[0, 1.65, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-sky-400/40 whitespace-nowrap shadow-lg"
            style={{ color: '#bae6fd' }}
          >
            المستقطِب الأول (0°)
          </div>
        </Html>
      </group>

      {/* Linearly Polarized Beam */}
      <mesh position={[-0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 2.8, 12]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
      </mesh>

      {/* Animated Vertical Oscillation Pulse */}
      <mesh ref={pulseRef} position={[-0.4, 0, 0]}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshBasicMaterial color="#7dd3fc" />
      </mesh>

      {/* Analyzer Filter 2 (Rotatable at polarizerAngle) */}
      <group position={[1.2, 0, 0]} rotation={[angleRad, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[1.25, 1.25, 0.1, 24]} />
          <meshStandardMaterial color="#f59e0b" transparent opacity={0.35} roughness={0.12} />
        </mesh>
        {[-0.6, -0.3, 0, 0.3, 0.6].map((z, i) => (
          <mesh key={i} position={[0.06, 0, z]}>
            <boxGeometry args={[0.02, 1.75, 0.02]} />
            <meshBasicMaterial color="#d97706" />
          </mesh>
        ))}
        <Html position={[0, 1.65, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-amber-400/40 whitespace-nowrap shadow-lg"
            style={{ color: '#fde68a' }}
          >
            المحلّل ({polarizerAngle}°)
          </div>
        </Html>
      </group>

      {/* Transmitted Beam according to Malus's Law */}
      <mesh position={[2.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 3.0, 12]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={Math.max(0.04, transmittedIntensity * 0.92)} />
      </mesh>

      {/* Photodetector Target Screen */}
      <group position={[4.4, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.0, 2.0]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
        <Html position={[0, 1.45, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs px-2.5 py-0.5 rounded border border-amber-400/40 whitespace-nowrap shadow-lg font-mono"
            style={{ color: '#fde68a' }}
          >
            الشدة النافذة: {(transmittedIntensity * 100).toFixed(1)}%
          </div>
        </Html>
      </group>
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component: 3D Optical Bench Rail Base
// -------------------------------------------------------------
function OpticalRailBase() {
  return (
    <group position={[0, -1.65, 0]}>
      <mesh position={[0, 0, 0.4]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 10.5, 14]} />
        <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, -0.4]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 10.5, 14]} />
        <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[-4.5, -0.4, 0]}>
        <boxGeometry args={[0.6, 0.8, 1.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>
      <mesh position={[4.5, -0.4, 0]}>
        <boxGeometry args={[0.6, 0.8, 1.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component: Non-fighting Camera Handler (stops lerping once reached or when user interacts)
// -------------------------------------------------------------
function OpticsCameraHandler({ cameraPreset }: { cameraPreset: 'bench' | 'prism' | 'screen' | 'top' }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isTransitioningRef = useRef(true);
  const goalPos = useMemo(() => new THREE.Vector3(0, 2.5, 8.5), []);
  const goalTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useEffect(() => {
    if (cameraPreset === 'prism') {
      goalPos.set(0, 1.2, 4.0);
      goalTarget.set(0, 0, 0);
    } else if (cameraPreset === 'screen') {
      goalPos.set(3.8, 1.2, 2.8);
      goalTarget.set(4.3, -0.1, 0);
    } else if (cameraPreset === 'top') {
      goalPos.set(0, 8.8, 0.2);
      goalTarget.set(0, 0, 0);
    } else {
      goalPos.set(0, 2.5, 8.5);
      goalTarget.set(0, 0, 0);
    }
    isTransitioningRef.current = true;
  }, [cameraPreset, goalPos, goalTarget]);

  useFrame(({ camera }) => {
    if (!isTransitioningRef.current || !controlsRef.current) return;
    const ctrl = controlsRef.current;
    camera.position.lerp(goalPos, 0.09);
    ctrl.target.lerp(goalTarget, 0.09);
    ctrl.update();
    if (camera.position.distanceTo(goalPos) < 0.08 && ctrl.target.distanceTo(goalTarget) < 0.08) {
      isTransitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan
      enableZoom
      minDistance={2.0}
      maxDistance={20}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}

// -------------------------------------------------------------
// Main Component: OpticsBench3D
// -------------------------------------------------------------
export const OpticsBench3D: React.FC<OpticsBench3DProps> = ({
  mode,
  prismAngle,
  focalLength,
  lensType,
  slitDistance,
  polarizerAngle,
  isPlaying,
  cameraPreset,
}) => {
  const { quality } = useSimQuality();

  return (
    <Canvas
      dpr={quality === 'low' ? [1, 1] : [1, 1.5]}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ position: [0, 2.5, 8.5], fov: 45 }}
      className="w-full h-full block"
    >
      <ambientLight intensity={0.48} />
      <directionalLight position={[10, 15, 10]} intensity={1.2} />
      <directionalLight position={[-10, -5, -10]} intensity={0.4} color="#38bdf8" />

      <OpticalRailBase />

      {mode === 'prism' && <PrismMode3D prismAngle={prismAngle} isPlaying={isPlaying} />}
      {mode === 'lens' && <LensMode3D focalLength={focalLength} lensType={lensType} isPlaying={isPlaying} />}
      {mode === 'interference' && <InterferenceMode3D slitDistance={slitDistance} isPlaying={isPlaying} />}
      {mode === 'polarization' && <PolarizationMode3D polarizerAngle={polarizerAngle} isPlaying={isPlaying} />}

      <OpticsCameraHandler cameraPreset={cameraPreset} />
    </Canvas>
  );
};

export default OpticsBench3D;
