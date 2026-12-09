import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

export interface BlackHolePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  solarMasses: number;
  typeAr: string;
  description: string;
  color: string;
}

interface BlackHole3DProps {
  probeDistanceMultiplier: number;
  isPlaying: boolean;
  selectedPreset: BlackHolePreset;
  timeDilationFactor: number;
}

export default function BlackHoleChamber3D({
  probeDistanceMultiplier,
  isPlaying,
  selectedPreset,
  timeDilationFactor,
}: BlackHole3DProps) {
  const diskRef = useRef<THREE.Group>(null);
  const probeRef = useRef<THREE.Group>(null);
  const jetInstancedRef = useRef<THREE.InstancedMesh>(null);
  const angleRef = useRef<number>(0);

  const eventHorizonRadius = 1.2;
  const photonSphereRadius = eventHorizonRadius * 1.5;
  const iscoRadius = eventHorizonRadius * 3.0;

  // Polar Relativistic Jets Particles (Single InstancedMesh draw call)
  const jetParticleCount = 56;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const jetParticles = useMemo(() => {
    return Array.from({ length: jetParticleCount }, (_, idx) => ({
      isNorth: idx % 2 === 0,
      distY: 1.2 + Math.random() * 4.2,
      radius: Math.random() * 0.24,
      angle: Math.random() * Math.PI * 2,
      speed: 2.2 + Math.random() * 1.6,
    }));
  }, [jetParticleCount]);

  useEffect(() => {
    const mesh = jetInstancedRef.current;
    if (!mesh) return;
    jetParticles.forEach((p, i) => {
      const yPos = p.isNorth ? p.distY : -p.distY;
      const divergence = (p.distY / 5.4) * 0.55;
      dummy.position.set(
        Math.cos(p.angle) * (p.radius + divergence),
        yPos,
        Math.sin(p.angle) * (p.radius + divergence)
      );
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [jetParticles, dummy]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.05);

    // Relativistic accretion disk spin
    if (diskRef.current) {
      diskRef.current.rotation.z += dt * 0.72;
    }

    // Relativistic polar jets (single InstancedMesh update)
    const jetMesh = jetInstancedRef.current;
    if (jetMesh) {
      for (let i = 0; i < jetParticleCount; i++) {
        const p = jetParticles[i];
        p.distY += p.speed * dt;
        if (p.distY > 5.4) {
          p.distY = 1.2;
        }
        const yPos = p.isNorth ? p.distY : -p.distY;
        const divergence = (p.distY / 5.4) * 0.55;
        const scale = Math.max(0.25, 1 - (p.distY - 1.2) / 4.8);
        dummy.position.set(
          Math.cos(p.angle) * (p.radius + divergence),
          yPos,
          Math.sin(p.angle) * (p.radius + divergence)
        );
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        jetMesh.setMatrixAt(i, dummy.matrix);
      }
      jetMesh.instanceMatrix.needsUpdate = true;
    }

    // Probe relativistic orbit: apparent angular speed for distant observer slows with timeDilationFactor = sqrt(1 - rs/r)
    if (probeRef.current) {
      const keplerFactor = 1.15 / Math.sqrt(Math.max(1.01, probeDistanceMultiplier));
      const apparentAngularSpeed = keplerFactor * Math.max(0.015, timeDilationFactor);
      angleRef.current += dt * apparentAngularSpeed;

      const r3D = probeDistanceMultiplier * eventHorizonRadius;
      const px = Math.cos(angleRef.current) * r3D;
      const pz = Math.sin(angleRef.current) * r3D;
      probeRef.current.position.set(px, 0.15, pz);
      probeRef.current.rotation.y = -angleRef.current;
    }
  });

  return (
    <group>
      {/* 1. Black Hole Event Horizon */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[eventHorizonRadius, 32, 32]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Gravitational Redshift Rim */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[eventHorizonRadius * 1.03, 24, 24]} />
        <meshBasicMaterial color="#ef4444" opacity={0.35} transparent side={THREE.BackSide} />
      </mesh>

      {/* 2. Photon Sphere (r = 1.5 rs) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[photonSphereRadius - 0.025, photonSphereRadius + 0.025, 64]} />
        <meshBasicMaterial color="#fde047" opacity={0.78} transparent side={THREE.DoubleSide} />
      </mesh>

      {/* Einstein Ring Gravitational Lensing Halo */}
      <mesh rotation={[0, 0, 0]}>
        <ringGeometry args={[eventHorizonRadius * 1.8, eventHorizonRadius * 1.86, 64]} />
        <meshBasicMaterial color="#38bdf8" opacity={0.4} transparent side={THREE.DoubleSide} />
      </mesh>

      {/* 3. ISCO Ring (r = 3.0 rs) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[iscoRadius - 0.02, iscoRadius + 0.02, 64]} />
        <meshBasicMaterial color="#22c55e" opacity={0.55} transparent side={THREE.DoubleSide} />
      </mesh>

      {/* 4. Relativistic Accretion Disk */}
      <group ref={diskRef} rotation={[Math.PI / 3.2, 0, 0]}>
        <mesh>
          <ringGeometry args={[eventHorizonRadius * 1.2, iscoRadius * 1.3, 48]} />
          <meshBasicMaterial color="#38bdf8" opacity={0.78} transparent side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <ringGeometry args={[iscoRadius * 1.25, iscoRadius * 2.2, 48]} />
          <meshBasicMaterial color={selectedPreset.color} opacity={0.62} transparent side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <ringGeometry args={[iscoRadius * 2.15, iscoRadius * 3.4, 48]} />
          <meshBasicMaterial color="#ef4444" opacity={0.32} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 5. Polar Astrophysical Jets (Single InstancedMesh) */}
      <instancedMesh ref={jetInstancedRef} args={[undefined, undefined, jetParticleCount]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} />
      </instancedMesh>

      {/* 6. Spacetime Curvature Funnel */}
      <group position={[0, -0.2, 0]}>
        {[-0.2, -0.6, -1.2, -2.0, -2.8].map((depth, idx) => {
          const rad = 5.8 - idx * 1.05;
          return (
            <mesh key={`curvature-${idx}`} position={[0, depth, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[rad - 0.02, rad + 0.02, 40]} />
              <meshBasicMaterial color="#475569" opacity={0.3} transparent side={THREE.DoubleSide} />
            </mesh>
          );
        })}
      </group>

      {/* 7. Relativistic Probe Satellite */}
      <group ref={probeRef} position={[probeDistanceMultiplier * eventHorizonRadius, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[0.3, 0.18, 0.3]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.85} roughness={0.15} />
        </mesh>
        {[-0.45, 0.45].map((sx) => (
          <mesh key={`solar-${sx}`} position={[sx, 0, 0]}>
            <boxGeometry args={[0.45, 0.02, 0.22]} />
            <meshStandardMaterial color="#0284c7" metalness={0.8} />
          </mesh>
        ))}
        {probeDistanceMultiplier <= 1.3 && (
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.5, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        )}
        <pointLight color="#38bdf8" intensity={1.6} distance={2.5} />
        <Html position={[0, 0.55, 0]} center>
          <div
            data-preserve-dark="true"
            className="bg-slate-900/90 text-xs font-mono font-bold px-2 py-0.5 rounded border border-cyan-400/50 pointer-events-none whitespace-nowrap shadow-lg"
            style={{ color: '#bae6fd' }}
          >
            المسبار ({probeDistanceMultiplier.toFixed(2)} rs)
          </div>
        </Html>
      </group>
    </group>
  );
}
