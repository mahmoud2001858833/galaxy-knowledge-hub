import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  FISSILE_TARGETS,
  FUSION_CYCLES,
  REACTOR_DESIGNS,
  type FissileTargetSpec,
  type FusionCycleSpec,
  type ReactorDesignSpec,
} from '@/data/nuclear-data';

export type NuclearMode = 'fission' | 'fusion' | 'reactor';
export type FissionStage = 'idle' | 'neutron_fired' | 'excited' | 'split' | 'fragments';
export type FissionOutcome = 'fission' | 'capture' | 'scatter';

export interface NuclearChamber3DProps {
  mode: NuclearMode;
  // Shared 3D options
  cameraPreset: 'overview' | 'core' | 'nucleus' | 'tokamak';
  cutaway?: boolean;
  showVectors?: boolean;
  showLabels?: boolean;
  simSpeed?: number; // 0 = pause, 0.25 = slow-mo, 1 = normal, 2 = fast
  onSelectInspector?: (componentId: string) => void;

  // Fission props
  fissionStage: FissionStage;
  fissionTargetId?: FissileTargetSpec['id'];
  neutronEnergy?: 'thermal' | 'fast';
  fissionOutcome?: FissionOutcome;
  fissionView?: 'single' | 'chain';
  enrichmentPct?: number;

  // Fusion props
  fusionCycleId?: FusionCycleSpec['id'];
  plasmaTempMillionK: number;
  magneticFieldTesla: number;
  plasmaDensity?: number;
  fusionGainQ?: number;
  isFusing: boolean;

  // Reactor props
  reactorDesignId?: ReactorDesignSpec['id'];
  controlRodPosition: number; // 0 (withdrawn) to 100 (fully inserted)
  boronPpm?: number;
  coolantFlow?: number;
  thermalPowerMW?: number;
  coreTempC: number;
  kEff: number;
  isScrammed?: boolean;
}

const setPointer = (on: boolean) => {
  if (typeof document !== 'undefined') {
    document.body.style.cursor = on ? 'pointer' : 'auto';
  }
};

// -------------------------------------------------------------
// Deterministic 3D Quantum Nucleus (Liquid-Drop Deformation Ready)
// -------------------------------------------------------------
function NucleusCluster3D({
  protons,
  neutrons,
  scale = 1,
  colorTheme = 'uranium',
  deformExcited = false,
  simSpeed = 1,
  onClick,
}: {
  protons: number;
  neutrons: number;
  scale?: number;
  colorTheme?: 'uranium' | 'plutonium' | 'barium' | 'krypton' | 'xenon' | 'strontium' | 'cesium' | 'rubidium';
  deformExcited?: boolean;
  simSpeed?: number;
  onClick?: () => void;
}) {
  const clusterRef = useRef<THREE.Group>(null);
  const simTime = useRef(0);

  const nucleons = useMemo(() => {
    const total = Math.min(68, Math.max(12, Math.round((protons + neutrons) * 0.28)));
    const protonTarget = Math.round((protons / Math.max(1, protons + neutrons)) * total);
    const particles: { position: [number, number, number]; isProton: boolean; id: number }[] = [];
    const radiusBase = Math.cbrt(total) * 0.36 * scale;
    const phi = Math.PI * (3 - Math.sqrt(5));

    let pAssigned = 0;
    for (let i = 0; i < total; i++) {
      const y = 1 - (i / Math.max(1, total - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = phi * i;
      const shell = 0.42 + 0.58 * Math.cbrt((i + 1) / total);
      const r = radiusBase * shell;
      const x = Math.cos(theta) * radiusAtY * r;
      const z = Math.sin(theta) * radiusAtY * r;
      const py = y * r;

      // Deterministic interleaving of protons & neutrons (zero render flicker)
      const shouldBeProton =
        pAssigned < protonTarget && ((i * 97) % total < protonTarget || total - i <= protonTarget - pAssigned);
      if (shouldBeProton) pAssigned++;

      particles.push({ position: [x, py, z], isProton: shouldBeProton, id: i });
    }
    return particles;
  }, [protons, neutrons, scale]);

  const palette = useMemo(() => {
    switch (colorTheme) {
      case 'plutonium':
        return { p: '#f43f5e', n: '#818cf8', halo: '#a855f7' };
      case 'barium':
        return { p: '#ec4899', n: '#cbd5e1', halo: '#f472b6' };
      case 'krypton':
        return { p: '#06b6d4', n: '#94a3b8', halo: '#22d3ee' };
      case 'xenon':
        return { p: '#a855f7', n: '#cbd5e1', halo: '#c084fc' };
      case 'strontium':
        return { p: '#14b8a6', n: '#94a3b8', halo: '#2dd4bf' };
      case 'cesium':
        return { p: '#eab308', n: '#cbd5e1', halo: '#facc15' };
      case 'rubidium':
        return { p: '#fb7185', n: '#94a3b8', halo: '#f43f5e' };
      default:
        return { p: '#ef4444', n: '#38bdf8', halo: '#10b981' };
    }
  }, [colorTheme]);

  useFrame((_, delta) => {
    simTime.current += delta * simSpeed;
    const t = simTime.current;
    if (!clusterRef.current) return;
    clusterRef.current.rotation.y = t * 0.45;
    clusterRef.current.rotation.z = Math.sin(t * 0.4) * 0.14;

    if (deformExcited) {
      // Bohr-Wheeler liquid-drop quadrupole oscillation (dumbbell necking)
      const stretch = 1 + 0.44 * Math.abs(Math.sin(t * 7.5));
      const waist = 1 / Math.sqrt(stretch);
      clusterRef.current.scale.set(stretch, waist, waist);
    } else {
      clusterRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.18);
    }
  });

  return (
    <group
      ref={clusterRef}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={() => onClick && setPointer(true)}
      onPointerOut={() => onClick && setPointer(false)}
    >
      {nucleons.map((n) => (
        <mesh key={n.id} position={n.position}>
          <sphereGeometry args={[0.21 * scale, 14, 14]} />
          <meshStandardMaterial
            color={n.isProton ? palette.p : palette.n}
            emissive={n.isProton ? palette.p : palette.n}
            emissiveIntensity={deformExcited ? 0.48 : 0.22}
            roughness={0.22}
            metalness={0.35}
          />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[Math.cbrt(nucleons.length) * 0.44 * scale, 18, 18]} />
        <meshBasicMaterial color={palette.halo} transparent opacity={deformExcited ? 0.22 : 0.11} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component 1A: Single-Nucleus Bohr-Wheeler Fission / Capture
// -------------------------------------------------------------
function SingleFission3D({
  stage,
  target,
  neutronEnergy,
  outcome,
  showVectors,
  showLabels,
  simSpeed,
  onSelectInspector,
}: {
  stage: FissionStage;
  target: FissileTargetSpec;
  neutronEnergy: 'thermal' | 'fast';
  outcome: FissionOutcome;
  showVectors: boolean;
  showLabels: boolean;
  simSpeed: number;
  onSelectInspector?: (id: string) => void;
}) {
  const neutronRef = useRef<THREE.Mesh>(null);
  const fragARef = useRef<THREE.Group>(null);
  const fragBRef = useRef<THREE.Group>(null);
  const promptRefs = useRef<(THREE.Mesh | null)[]>([]);
  const shockRef = useRef<THREE.Mesh>(null);
  const stageClock = useRef(0);

  useEffect(() => {
    stageClock.current = 0;
  }, [stage]);

  const promptDirs = useMemo(
    () => [
      new THREE.Vector3(-0.35, 0.92, 0.35).normalize(),
      new THREE.Vector3(0.42, -0.88, -0.32).normalize(),
      new THREE.Vector3(0.15, 0.65, -0.85).normalize(),
    ],
    []
  );

  useFrame((_, delta) => {
    stageClock.current += delta * simSpeed;
    const st = stageClock.current;

    if (neutronRef.current) {
      if (stage === 'idle') {
        neutronRef.current.visible = true;
        neutronRef.current.position.set(-5.4, Math.sin(st * 2.5) * 0.08, 0);
      } else if (stage === 'neutron_fired') {
        neutronRef.current.visible = true;
        const speed = neutronEnergy === 'fast' ? 8.2 : 5.2;
        const x = Math.min(0, -5.4 + st * speed);
        neutronRef.current.position.set(x, 0, 0);
      } else if ((stage === 'split' || stage === 'fragments') && outcome === 'scatter') {
        // Elastic deflection off target nucleus
        neutronRef.current.visible = true;
        neutronRef.current.position.set(st * 4.0, st * 2.6, -st * 1.2);
      } else {
        neutronRef.current.visible = false;
      }
    }

    if ((stage === 'split' || stage === 'fragments') && outcome === 'fission') {
      const dist = Math.min(4.2, 0.8 + st * 2.2);
      if (fragARef.current) fragARef.current.position.set(-dist, 0.38 * (dist / 3), 0);
      if (fragBRef.current) fragBRef.current.position.set(dist, -0.38 * (dist / 3), 0);

      promptDirs.slice(0, target.promptNeutrons).forEach((dir, idx) => {
        const m = promptRefs.current[idx];
        if (m) {
          const r = Math.min(6.5, 0.5 + st * 3.4);
          m.position.copy(dir).multiplyScalar(r);
        }
      });

      if (shockRef.current) {
        const s = Math.min(6.5, 0.8 + st * 4.5);
        shockRef.current.scale.set(s, s, s);
        const mat = shockRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 0.52 - st * 0.32);
      }
    }
  });

  const isSplitFission = (stage === 'split' || stage === 'fragments') && outcome === 'fission';
  const isCaptured = (stage === 'split' || stage === 'fragments') && outcome === 'capture';
  const isScattered = (stage === 'split' || stage === 'fragments') && outcome === 'scatter';

  return (
    <group>
      {/* Subtle Scientific Reference Grid */}
      <gridHelper args={[14, 14, '#1e293b', '#0f172a']} position={[0, -2.7, 0]} />
      <mesh position={[0, -2.75, 0]}>
        <cylinderGeometry args={[5.5, 5.5, 0.16, 40]} />
        <meshStandardMaterial color="#083344" emissive="#0891b2" emissiveIntensity={0.45} transparent opacity={0.35} />
      </mesh>

      {/* Incident Trajectory Guide Vector */}
      {showVectors && (stage === 'idle' || stage === 'neutron_fired') && (
        <mesh position={[-2.7, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 5.0, 8]} />
          <meshBasicMaterial
            color={neutronEnergy === 'fast' ? '#f59e0b' : '#38bdf8'}
            transparent
            opacity={0.45}
          />
        </mesh>
      )}

      {/* Target or Compound / Transmuted Nucleus */}
      {!isSplitFission && (
        <group position={[0, 0, 0]}>
          <NucleusCluster3D
            protons={isCaptured ? target.protons + 2 : target.protons}
            neutrons={stage === 'excited' || isCaptured ? target.neutrons + 1 : target.neutrons}
            scale={1.32}
            colorTheme={isCaptured || target.id === 'pu239' ? 'plutonium' : 'uranium'}
            deformExcited={stage === 'excited' && outcome === 'fission'}
            simSpeed={simSpeed}
            onClick={() => onSelectInspector?.('target_nucleus')}
          />

          {isCaptured && (
            <mesh>
              <ringGeometry args={[2.1, 2.35, 36]} />
              <meshBasicMaterial color="#c084fc" transparent opacity={0.55} side={THREE.DoubleSide} />
            </mesh>
          )}

          {showLabels && (
            <Html position={[0, 2.45, 0]} center zIndexRange={[10, 0]}>
              <div
                data-preserve-dark
                className="text-xs px-3 py-1 rounded-full border whitespace-nowrap shadow-lg font-semibold"
                style={{
                  backgroundColor: 'rgba(15, 23, 42, 0.92)',
                  borderColor: isCaptured ? '#c084fc' : isScattered ? '#f59e0b' : '#34d399',
                  color: isCaptured ? '#e9d5ff' : isScattered ? '#fde68a' : '#6ee7b7',
                }}
              >
                {isCaptured
                  ? `أسر نيوتروني وتوليد: ${target.captureProductLabel || 'تحوّل نووي'}`
                  : isScattered
                  ? `تشتت مرن للنيوترون السريع عن ${target.isotopeFormula} (يتطلب مُهدّئاً!)`
                  : stage === 'excited'
                  ? `نواة مركبة مثارة (${target.protons + target.neutrons + 1}) — تشوه قطرة السائل`
                  : `النواة الهدف: ${target.label} (${target.isotopeFormula})`}
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Split Daughter Nuclei + Animated Prompt Neutrons */}
      {isSplitFission && (
        <group>
          <group ref={fragARef} position={[-1.4, 0.25, 0]}>
            <NucleusCluster3D
              protons={target.fragmentA.protons}
              neutrons={target.fragmentA.neutrons}
              scale={1.0}
              colorTheme={target.fragmentA.colorTheme}
              simSpeed={simSpeed}
              onClick={() => onSelectInspector?.('fission_fragment')}
            />
            {showLabels && (
              <Html position={[0, 1.75, 0]} center zIndexRange={[10, 0]}>
                <div
                  data-preserve-dark
                  className="text-[11px] px-2.5 py-0.5 rounded-full border border-pink-500/60 whitespace-nowrap font-semibold"
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', color: '#fbcfe8' }}
                >
                  {target.fragmentA.label} (+{target.fragmentA.keMeV} MeV)
                </div>
              </Html>
            )}
          </group>

          <group ref={fragBRef} position={[1.4, -0.25, 0]}>
            <NucleusCluster3D
              protons={target.fragmentB.protons}
              neutrons={target.fragmentB.neutrons}
              scale={0.86}
              colorTheme={target.fragmentB.colorTheme}
              simSpeed={simSpeed}
              onClick={() => onSelectInspector?.('fission_fragment')}
            />
            {showLabels && (
              <Html position={[0, -1.75, 0]} center zIndexRange={[10, 0]}>
                <div
                  data-preserve-dark
                  className="text-[11px] px-2.5 py-0.5 rounded-full border border-cyan-500/60 whitespace-nowrap font-semibold"
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', color: '#a5f3fc' }}
                >
                  {target.fragmentB.label} (+{target.fragmentB.keMeV} MeV)
                </div>
              </Html>
            )}
          </group>

          {/* Outgoing Fast Prompt Neutrons */}
          {promptDirs.slice(0, target.promptNeutrons).map((dir, idx) => (
            <group key={idx}>
              {showVectors && (
                <arrowHelper args={[dir, new THREE.Vector3(0, 0, 0), 3.6, 0x38bdf8, 0.35, 0.2]} />
              )}
              <mesh
                ref={(el) => {
                  promptRefs.current[idx] = el;
                }}
              >
                <sphereGeometry args={[0.19, 14, 14]} />
                <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.1} />
              </mesh>
            </group>
          ))}

          {/* Expanding Gamma-Ray Shockwave Sphere */}
          <mesh ref={shockRef}>
            <sphereGeometry args={[1.0, 28, 28]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.45} wireframe />
          </mesh>
        </group>
      )}

      {/* Incident Neutron */}
      <mesh
        ref={neutronRef}
        position={[-5.4, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectInspector?.('incident_neutron');
        }}
        onPointerOver={() => setPointer(true)}
        onPointerOut={() => setPointer(false)}
      >
        <sphereGeometry args={[0.23, 16, 16]} />
        <meshStandardMaterial
          color={neutronEnergy === 'fast' ? '#fbbf24' : '#38bdf8'}
          emissive={neutronEnergy === 'fast' ? '#d97706' : '#0284c7'}
          emissiveIntensity={1.1}
        />
        {showLabels && (
          <Html position={[0, 0.62, 0]} center zIndexRange={[10, 0]}>
            <div
              data-preserve-dark
              className="text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap font-semibold"
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                borderColor: neutronEnergy === 'fast' ? '#f59e0b' : '#38bdf8',
                color: neutronEnergy === 'fast' ? '#fde68a' : '#bae6fd',
              }}
            >
              {neutronEnergy === 'fast' ? 'نيوترون سريع (2.0 MeV)' : 'نيوترون حراري مهدّأ (0.025 eV)'}
            </div>
          </Html>
        )}
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component 1B: 3-Generation 3D Chain Reaction Cascade
// -------------------------------------------------------------
function ChainReactionCascade3D({
  stage,
  enrichmentPct,
  showVectors,
  showLabels,
  simSpeed,
}: {
  stage: FissionStage;
  enrichmentPct: number;
  showVectors: boolean;
  showLabels: boolean;
  simSpeed: number;
}) {
  const animTime = useRef(0);
  const neutronGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (stage === 'idle') animTime.current = 0;
  }, [stage]);

  // 3 generations: Gen 0 at x=-4.2, Gen 1 (3 nuclei) at x=-0.4, Gen 2 (9 nuclei) at x=+3.6
  const nodes = useMemo(() => {
    const gen1: { id: string; gen: number; pos: THREE.Vector3; fissile: boolean; parentIdx: number }[] = [
      { id: 'g0', gen: 0, pos: new THREE.Vector3(-4.2, 0, 0), fissile: true, parentIdx: -1 },
    ];
    const g1Coords = [
      [0, 1.9, 0.5],
      [0, 0, -1.1],
      [0, -1.9, 0.6],
    ];
    g1Coords.forEach((c, idx) => {
      // Determine whether this site is fissile U-235 based on enrichment %
      const threshold = enrichmentPct >= 75 ? 3 : enrichmentPct >= 18 ? 2 : 1;
      gen1.push({
        id: `g1-${idx}`,
        gen: 1,
        pos: new THREE.Vector3(-0.5, c[1], c[2]),
        fissile: idx < threshold,
        parentIdx: 0,
      });
    });

    for (let p = 0; p < 3; p++) {
      const parent = gen1[1 + p];
      for (let k = 0; k < 3; k++) {
        const yOff = parent.pos.y + (k - 1) * 0.95;
        const zOff = parent.pos.z + ((k % 2 === 0 ? 1 : -1) * 0.85);
        const threshold = enrichmentPct >= 75 ? 3 : enrichmentPct >= 18 ? 2 : k === 1 ? 1 : 0;
        gen1.push({
          id: `g2-${p}-${k}`,
          gen: 2,
          pos: new THREE.Vector3(3.5, yOff, zOff),
          fissile: parent.fissile && k < threshold,
          parentIdx: 1 + p,
        });
      }
    }
    return gen1;
  }, [enrichmentPct]);

  useFrame((_, delta) => {
    if (stage !== 'idle') {
      animTime.current += delta * simSpeed;
    }
    const t = animTime.current;
    if (!neutronGroupRef.current) return;

    neutronGroupRef.current.children.forEach((mesh, idx) => {
      const targetNode = nodes[idx + 1];
      if (!targetNode) return;
      const parentNode = nodes[targetNode.parentIdx];
      const startT = targetNode.gen === 1 ? 0.45 : 1.35;
      const dur = 0.75;
      const parentCanEmit = parentNode.gen === 0 || parentNode.fissile;

      if (!parentCanEmit || t < startT || stage === 'idle') {
        mesh.visible = false;
      } else if (t <= startT + dur) {
        mesh.visible = true;
        const alpha = (t - startT) / dur;
        mesh.position.lerpVectors(parentNode.pos, targetNode.pos, alpha);
      } else {
        mesh.visible = false;
      }
    });
  });

  const activeWave =
    stage === 'idle' ? -1 : stage === 'neutron_fired' ? 0 : stage === 'excited' ? 1 : stage === 'split' ? 2 : 3;

  return (
    <group>
      <gridHelper args={[16, 16, '#1e293b', '#0f172a']} position={[0, -3.4, 0]} />

      {/* Connecting cascade lines */}
      {showVectors &&
        nodes.slice(1).map((nd) => {
          const parent = nodes[nd.parentIdx];
          if (!parent.fissile && parent.gen > 0) return null;
          const mid = parent.pos.clone().add(nd.pos).multiplyScalar(0.5);
          const dir = nd.pos.clone().sub(parent.pos);
          const len = dir.length();
          const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          return (
            <mesh key={`line-${nd.id}`} position={mid} quaternion={quat}>
              <cylinderGeometry args={[0.02, 0.02, len, 6]} />
              <meshBasicMaterial
                color={nd.fissile ? '#34d399' : '#64748b'}
                transparent
                opacity={activeWave >= nd.gen ? 0.55 : 0.16}
              />
            </mesh>
          );
        })}

      {/* Lattice Nuclei */}
      {nodes.map((nd) => {
        const hasSplit = nd.fissile && activeWave > nd.gen;
        const isHitAbsorbed = !nd.fissile && activeWave > nd.gen && nodes[nd.parentIdx]?.fissile;
        return (
          <group key={nd.id} position={nd.pos}>
            <mesh>
              <sphereGeometry args={[nd.gen === 0 ? 0.52 : 0.38, 20, 20]} />
              <meshStandardMaterial
                color={hasSplit ? '#fbbf24' : nd.fissile ? '#10b981' : isHitAbsorbed ? '#a855f7' : '#475569'}
                emissive={hasSplit ? '#f59e0b' : nd.fissile ? '#059669' : isHitAbsorbed ? '#7e22ce' : '#1e293b'}
                emissiveIntensity={hasSplit ? 1.3 : nd.fissile ? 0.45 : 0.2}
                roughness={0.25}
                metalness={0.5}
              />
            </mesh>
            {hasSplit && (
              <mesh>
                <ringGeometry args={[0.52, 0.68, 24]} />
                <meshBasicMaterial color="#fde047" transparent opacity={0.65} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Flying Cascade Neutrons */}
      <group ref={neutronGroupRef}>
        {nodes.slice(1).map((nd) => (
          <mesh key={`n-${nd.id}`} visible={false}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.2} />
          </mesh>
        ))}
      </group>

      {showLabels && (
        <Html position={[0, 2.75, 0]} center zIndexRange={[10, 0]}>
          <div
            data-preserve-dark
            className="text-[11px] px-2.5 py-1 rounded-full border border-emerald-500/50 whitespace-nowrap font-semibold shadow-lg"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', color: '#6ee7b7' }}
          >
            تفاعل متسلسل 3D (تخصيب ²³⁵U: {enrichmentPct}%)
          </div>
        </Html>
      )}
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component 2: Cutaway ITER-Style Fusion Tokamak 3D
// -------------------------------------------------------------
function FusionTokamak3D({
  cycle,
  plasmaTempMillionK,
  magneticFieldTesla,
  fusionGainQ,
  isFusing,
  cutaway,
  showVectors,
  showLabels,
  simSpeed,
  onSelectInspector,
}: {
  cycle: FusionCycleSpec;
  plasmaTempMillionK: number;
  magneticFieldTesla: number;
  fusionGainQ: number;
  isFusing: boolean;
  cutaway: boolean;
  showVectors: boolean;
  showLabels: boolean;
  simSpeed: number;
  onSelectInspector?: (id: string) => void;
}) {
  const plasmaGroupRef = useRef<THREE.Group>(null);
  const neutronsGroupRef = useRef<THREE.Group>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const simTime = useRef(0);

  const plasmaIons = useMemo(() => {
    const pts: { pos: [number, number, number]; type: 'a' | 'b' | 'alpha' }[] = [];
    for (let i = 0; i < 150; i++) {
      const u = (i / 150) * Math.PI * 2 + (i % 7) * 0.2;
      const v = ((i * 37) % 100) * 0.0628;
      const R = 3.2;
      const r = 0.2 + ((i * 19) % 65) * 0.01;
      const x = (R + r * Math.cos(v)) * Math.cos(u);
      const y = r * Math.sin(v) * 1.25; // D-shaped elongation
      const z = (R + r * Math.cos(v)) * Math.sin(u);
      const type = i % 9 === 0 ? 'alpha' : i % 2 === 0 ? 'a' : 'b';
      pts.push({ pos: [x, y, z], type });
    }
    return pts;
  }, []);

  // Helical magnetic field lines wrapping around the torus (safety factor q ≈ 3)
  const helicalCurves = useMemo(() => {
    return [0, 1, 2].map((offsetIdx) => {
      const points: THREE.Vector3[] = [];
      const steps = 160;
      const R = 3.2;
      const r = 0.92;
      const phase = (offsetIdx * Math.PI * 2) / 3;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const v = u * 3 + phase;
        points.push(
          new THREE.Vector3(
            (R + r * Math.cos(v)) * Math.cos(u),
            r * Math.sin(v) * 1.2,
            (R + r * Math.cos(v)) * Math.sin(u)
          )
        );
      }
      return new THREE.CatmullRomCurve3(points, true);
    });
  }, []);

  const arcAngle = cutaway ? Math.PI * 1.45 : Math.PI * 2;

  useFrame((_, delta) => {
    simTime.current += delta * simSpeed;
    const t = simTime.current;

    if (plasmaGroupRef.current) {
      const omega = 0.65 + (plasmaTempMillionK / 180) * 1.65;
      plasmaGroupRef.current.rotation.y = t * omega;
    }

    if (coreLightRef.current) {
      coreLightRef.current.intensity = isFusing ? 4.8 + Math.sin(t * 16) * 1.6 : 1.8;
    }

    // Escaping 14.1 MeV neutrons hitting Lithium blanket (only for neutronic D-T / D-D cycles)
    if (neutronsGroupRef.current) {
      neutronsGroupRef.current.visible = isFusing && !cycle.aneutronic && fusionGainQ > 0.25;
      if (neutronsGroupRef.current.visible) {
        neutronsGroupRef.current.children.forEach((child, idx) => {
          const angle = (idx / 16) * Math.PI * 2 + idx * 0.4;
          const prog = ((t * 1.9 + idx * 0.17) % 1);
          const rad = 3.2 + (prog - 0.5) * 2.5;
          const yOff = Math.sin(idx * 1.7) * prog * 1.35;
          child.position.set(Math.cos(angle) * rad, yOff, Math.sin(angle) * rad);
        });
      }
    }
  });

  const coilIndices = useMemo(() => {
    const total = 16;
    return Array.from({ length: total })
      .map((_, i) => i)
      .filter((i) => !cutaway || (i / total) * Math.PI * 2 <= arcAngle + 0.05);
  }, [cutaway, arcAngle]);

  return (
    <group>
      {/* Outer Vacuum Vessel & Lithium Breeding Blanket (Cutaway Ready) */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectInspector?.('tokamak_coils');
        }}
      >
        <torusGeometry args={[3.2, 1.32, 26, 64, arcAngle]} />
        <meshPhysicalMaterial
          color="#1e293b"
          metalness={0.88}
          roughness={0.28}
          side={THREE.DoubleSide}
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Divertor Ring at bottom of torus */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.08, 0]}>
        <torusGeometry args={[3.2, 0.18, 12, 56, arcAngle]} />
        <meshStandardMaterial color="#b45309" emissive="#78350f" emissiveIntensity={isFusing ? 0.8 : 0.2} metalness={0.85} />
      </mesh>

      {/* Superconducting Toroidal Field (TF) Coils */}
      {coilIndices.map((i) => {
        const angle = (i / 16) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 3.2, 0, Math.sin(angle) * 3.2]}
            rotation={[0, -angle, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectInspector?.('tokamak_coils');
            }}
            onPointerOver={() => setPointer(true)}
            onPointerOut={() => setPointer(false)}
          >
            <torusGeometry args={[1.46, 0.085, 12, 28]} />
            <meshStandardMaterial
              color="#0ea5e9"
              emissive="#0284c7"
              emissiveIntensity={0.25 + (magneticFieldTesla / 12) * 0.95}
              metalness={0.88}
              roughness={0.2}
            />
          </mesh>
        );
      })}

      {/* Outer Poloidal Field (PF) Stabilization Rings */}
      {[-1.35, 1.35].map((yPos, idx) => (
        <mesh key={`pf-${idx}`} position={[0, yPos, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.75, 0.07, 10, 64]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0369a1" emissiveIntensity={0.5} metalness={0.9} />
        </mesh>
      ))}

      {/* Helical Magnetic Confinement Field Vectors */}
      {showVectors &&
        helicalCurves.map((curve, idx) => (
          <mesh key={`helix-${idx}`}>
            <tubeGeometry args={[curve, 140, 0.022, 8, true]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} />
          </mesh>
        ))}

      {/* Burning Plasma Column & Swirling Ions */}
      <group
        ref={plasmaGroupRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelectInspector?.('plasma_torus');
        }}
        onPointerOver={() => setPointer(true)}
        onPointerOut={() => setPointer(false)}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.2]}>
          <torusGeometry args={[3.2, 0.72, 24, 72]} />
          <meshStandardMaterial
            color={isFusing && fusionGainQ >= 1 ? '#fbbf24' : '#a855f7'}
            emissive={isFusing && fusionGainQ >= 1 ? '#f59e0b' : '#7e22ce'}
            emissiveIntensity={isFusing ? Math.min(3.2, 1.2 + fusionGainQ * 0.18) : 0.85}
            transparent
            opacity={0.54}
            roughness={0.1}
          />
        </mesh>

        {plasmaIons.map((p, idx) => {
          if (p.type === 'alpha' && !isFusing) return null;
          const col = p.type === 'alpha' ? '#fde047' : p.type === 'a' ? cycle.reactantA.color : cycle.reactantB.color;
          return (
            <mesh key={idx} position={p.pos}>
              <sphereGeometry args={[p.type === 'alpha' ? 0.11 : 0.075, 8, 8]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.2} />
            </mesh>
          );
        })}
      </group>

      {/* Escaping Fast Neutrons into Blanket */}
      <group ref={neutronsGroupRef}>
        {Array.from({ length: 16 }).map((_, idx) => (
          <mesh key={`fn-${idx}`}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#7dd3fc" emissive="#0284c7" emissiveIntensity={1.4} />
          </mesh>
        ))}
      </group>

      {/* Central Solenoid Transformer Column */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[1.15, 1.15, 3.6, 28]} />
        <meshStandardMaterial color="#0f172a" metalness={0.92} roughness={0.25} />
      </mesh>

      <pointLight
        ref={coreLightRef}
        position={[0, 0, 0]}
        color={isFusing && fusionGainQ >= 1 ? '#fef08a' : '#d8b4fe'}
        intensity={2.4}
        distance={12}
      />

      {showLabels && (
        <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
          <div
            data-preserve-dark
            className="text-[11px] px-2.5 py-1 rounded-full border whitespace-nowrap shadow-xl font-semibold"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              borderColor: isFusing && fusionGainQ >= 1 ? '#f59e0b' : '#a855f7',
              color: isFusing && fusionGainQ >= 1 ? '#fde68a' : '#e9d5ff',
            }}
          >
            {isFusing
              ? `بلازما ${cycle.shortName} (${plasmaTempMillionK} MK | Q = ${fusionGainQ.toFixed(2)})`
              : `توكاماك ${cycle.shortName} (B = ${magneticFieldTesla.toFixed(1)} T)`}
          </div>
        </Html>
      )}
    </group>
  );
}

// -------------------------------------------------------------
// Sub-component 3: Cutaway PWR / CANDU / HTGR Reactor Core 3D
// -------------------------------------------------------------
function ReactorCore3D({
  design,
  controlRodPosition,
  coolantFlow,
  thermalPowerMW,
  coreTempC,
  kEff,
  isScrammed,
  cutaway,
  showVectors,
  showLabels,
  simSpeed,
  onSelectInspector,
}: {
  design: ReactorDesignSpec;
  controlRodPosition: number;
  coolantFlow: number;
  thermalPowerMW: number;
  coreTempC: number;
  kEff: number;
  isScrammed: boolean;
  cutaway: boolean;
  showVectors: boolean;
  showLabels: boolean;
  simSpeed: number;
  onSelectInspector?: (id: string) => void;
}) {
  const rodsGroupRef = useRef<THREE.Group>(null);
  const bubblesRef = useRef<THREE.Group>(null);
  const neutronsRef = useRef<THREE.Group>(null);
  const cherenkovLightRef = useRef<THREE.PointLight>(null);

  // 5x5 lattice minus the 4 corners = 21 realistic cylindrical fuel bundles
  const fuelPins = useMemo(() => {
    const pins: { x: number; z: number; radialFactor: number }[] = [];
    for (let ix = -2; ix <= 2; ix++) {
      for (let iz = -2; iz <= 2; iz++) {
        if (Math.abs(ix) === 2 && Math.abs(iz) === 2) continue;
        const x = ix * 0.72;
        const z = iz * 0.72;
        const r = Math.hypot(x, z);
        // Bessel-like cosine radial flux profile (hottest in center of core!)
        const radialFactor = Math.max(0.35, Math.cos((r / 2.6) * (Math.PI / 2)));
        pins.push({ x, z, radialFactor });
      }
    }
    return pins;
  }, []);

  // 8 interstitial control rod channels
  const controlRodSlots = useMemo(
    () => [
      { x: -0.36, z: -0.36 },
      { x: 0.36, z: -0.36 },
      { x: -0.36, z: 0.36 },
      { x: 0.36, z: 0.36 },
      { x: -1.08, z: 0 },
      { x: 1.08, z: 0 },
      { x: 0, z: -1.08 },
      { x: 0, z: 1.08 },
    ],
    []
  );

  // Live neutron particles state
  const neutronParticles = useMemo(() => {
    return Array.from({ length: 34 }).map((_, i) => ({
      pos: new THREE.Vector3(
        Math.sin(i * 2.1) * 1.4,
        ((i % 10) - 5) * 0.32,
        Math.cos(i * 3.3) * 1.4
      ),
      vel: new THREE.Vector3(
        Math.cos(i * 1.7) * 2.4,
        Math.sin(i * 2.9) * 0.8,
        Math.sin(i * 1.3) * 2.4
      ),
      fast: i % 2 === 0,
    }));
  }, []);

  const targetRodY = 2.35 - (controlRodPosition / 100) * 2.45;

  useFrame((_, delta) => {
    const dt = delta * simSpeed;

    // Smooth hydraulic or rapid gravity SCRAM control-rod motion
    if (rodsGroupRef.current) {
      const lerpRate = isScrammed ? 0.28 : 0.12;
      rodsGroupRef.current.position.y = THREE.MathUtils.lerp(
        rodsGroupRef.current.position.y,
        targetRodY,
        lerpRate
      );
    }

    // Coolant upward flow bubbles proportional to pump flow & thermal power
    if (bubblesRef.current) {
      const flowSpeed = (0.6 + (coolantFlow / 100) * 2.2) * dt;
      bubblesRef.current.children.forEach((child) => {
        child.position.y += flowSpeed;
        if (child.position.y > 2.0) {
          child.position.y = -2.0;
        }
      });
    }

    // Dynamic Cherenkov / Core glow intensity
    if (cherenkovLightRef.current) {
      const normP = Math.min(2.2, thermalPowerMW / 1000);
      cherenkovLightRef.current.intensity = isScrammed ? 0.35 : 0.8 + normP * 2.2;
    }

    // Microscopic neutron transport animation inside core lattice
    if (neutronsRef.current) {
      const activeCount = isScrammed
        ? 3
        : Math.max(4, Math.min(34, Math.round((thermalPowerMW / 1800) * 30)));

      neutronsRef.current.children.forEach((mesh, i) => {
        if (!showVectors || i >= activeCount) {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        const np = neutronParticles[i];
        np.pos.addScaledVector(np.vel, dt * (np.fast ? 1.35 : 0.75));

        // Bounce & thermalize inside core radius 2.1
        if (Math.hypot(np.pos.x, np.pos.z) > 2.0) {
          np.vel.x *= -1;
          np.vel.z *= -1;
          np.fast = false; // moderated by reflector/water!
        }
        if (Math.abs(np.pos.y) > 1.8) {
          np.vel.y *= -1;
          np.fast = !np.fast;
        }
        mesh.position.copy(np.pos);
      });
    }
  });

  const vesselArc = cutaway ? Math.PI * 1.38 : Math.PI * 2;
  const isOverheated = coreTempC >= design.warningTempC;

  return (
    <group>
      {/* Reactor Pressure Vessel (RPV) Steel Cylinder + Cutaway */}
      <mesh
        rotation={[0, cutaway ? -0.55 : 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectInspector?.('pressure_vessel');
        }}
        onPointerOver={() => setPointer(true)}
        onPointerOut={() => setPointer(false)}
      >
        <cylinderGeometry args={[2.75, 2.75, 4.9, 40, 1, true, 0, vesselArc]} />
        <meshPhysicalMaterial
          color="#334155"
          metalness={0.92}
          roughness={0.22}
          side={THREE.DoubleSide}
          transparent
          opacity={cutaway ? 0.72 : 0.35}
        />
      </mesh>

      {/* Bottom RPV Hemisphere Bowl & Support Plate */}
      <mesh position={[0, -2.45, 0]}>
        <cylinderGeometry args={[2.82, 2.5, 0.35, 40]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
      </mesh>

      {/* Cold-Leg Inlet & Hot-Leg Outlet Nozzles */}
      <mesh position={[-2.95, -1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.85, 20]} />
        <meshStandardMaterial color="#0284c7" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[2.95, 1.25, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.85, 20]} />
        <meshStandardMaterial color="#ea580c" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Moderator Pool / Cherenkov Radiation Volume */}
      <mesh
        position={[0, -0.15, 0]}
        rotation={[0, cutaway ? -0.55 : 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectInspector?.('moderator_pool');
        }}
      >
        <cylinderGeometry args={[2.58, 2.58, 4.35, 36, 1, false, 0, cutaway ? Math.PI * 1.55 : Math.PI * 2]} />
        <meshPhysicalMaterial
          color={design.poolColor}
          emissive={design.poolColor}
          emissiveIntensity={
            isScrammed ? 0.12 : Math.min(1.35, 0.25 + (thermalPowerMW / 1400) * (design.hasCherenkovPool ? 0.85 : 0.45))
          }
          transparent
          opacity={design.hasCherenkovPool ? 0.38 : 0.22}
          roughness={0.08}
        />
      </mesh>

      {/* 21 Fuel Rod Assemblies with Spacer Grids & Radial Flux Thermal Profile */}
      {fuelPins.map((pin, idx) => {
        const localHeat = (coreTempC / design.warningTempC) * (0.65 + 0.35 * pin.radialFactor);
        const rodColor = isOverheated && localHeat > 0.85 ? '#ef4444' : localHeat > 0.72 ? '#f59e0b' : '#10b981';
        return (
          <group
            key={`fuel-${idx}`}
            position={[pin.x, -0.1, pin.z]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectInspector?.('fuel_assembly');
            }}
            onPointerOver={() => setPointer(true)}
            onPointerOut={() => setPointer(false)}
          >
            <mesh>
              <cylinderGeometry args={[0.135, 0.135, 3.75, 14]} />
              <meshStandardMaterial
                color={rodColor}
                emissive={rodColor}
                emissiveIntensity={isScrammed ? 0.12 : 0.22 + pin.radialFactor * Math.min(1.1, thermalPowerMW / 1500)}
                metalness={0.75}
                roughness={0.28}
              />
            </mesh>
            {/* Zircaloy Spacer Bands */}
            {[-1.2, 0, 1.2].map((sy, sIdx) => (
              <mesh key={sIdx} position={[0, sy, 0]}>
                <cylinderGeometry args={[0.152, 0.152, 0.08, 12]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.2} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* 8 Movable Control Rods + Upper Spider Drive Mechanism */}
      <group
        ref={rodsGroupRef}
        position={[0, targetRodY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectInspector?.('control_rods');
        }}
        onPointerOver={() => setPointer(true)}
        onPointerOut={() => setPointer(false)}
      >
        {controlRodSlots.map((slot, i) => (
          <mesh key={`ctrl-${i}`} position={[slot.x, 0, slot.z]}>
            <cylinderGeometry args={[0.145, 0.145, 3.4, 14]} />
            <meshStandardMaterial
              color={isScrammed ? '#f43f5e' : '#cbd5e1'}
              emissive={isScrammed ? '#be123c' : '#334155'}
              emissiveIntensity={isScrammed ? 0.45 : 0.15}
              metalness={0.95}
              roughness={0.16}
            />
          </mesh>
        ))}

        {/* Spider Hub & Central Drive Shaft */}
        <mesh position={[0, 1.78, 0]}>
          <cylinderGeometry args={[1.42, 1.42, 0.16, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 2.55, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 1.4, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.95} />
        </mesh>

        {showLabels && (
          <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
            <div
              data-preserve-dark
              className="text-[11px] px-2.5 py-0.5 rounded-full border whitespace-nowrap shadow-lg font-semibold"
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                borderColor: isScrammed ? '#f43f5e' : '#f59e0b',
                color: isScrammed ? '#fda4af' : '#fde68a',
              }}
            >
              {isScrammed
                ? '⚠️ SCRAM: إسقاط كامل لقضبان الأمان (100%)'
                : `منظومة قضبان التحكم — إدخال ${controlRodPosition.toFixed(0)}%`}
            </div>
          </Html>
        )}
      </group>

      {/* Bouncing Fast & Thermalized Neutrons */}
      <group ref={neutronsRef}>
        {neutronParticles.map((np, i) => (
          <mesh key={`np-${i}`}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshStandardMaterial
              color={np.fast ? '#fde047' : '#38bdf8'}
              emissive={np.fast ? '#f59e0b' : '#0284c7'}
              emissiveIntensity={1.3}
            />
          </mesh>
        ))}
      </group>

      {/* Rising Coolant Convection Stream Particles */}
      <group ref={bubblesRef}>
        {Array.from({ length: 28 }).map((_, i) => {
          const angle = (i / 28) * Math.PI * 2;
          const rad = 0.4 + (i % 5) * 0.42;
          return (
            <mesh key={`bub-${i}`} position={[Math.cos(angle) * rad, ((i % 10) - 5) * 0.38, Math.sin(angle) * rad]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial
                color={design.id === 'htgr' ? '#fde68a' : '#e0f2fe'}
                transparent
                opacity={0.62}
              />
            </mesh>
          );
        })}
      </group>

      <pointLight
        ref={cherenkovLightRef}
        position={[0, 0, 0]}
        color={isOverheated ? '#f97316' : design.poolColor}
        intensity={1.8}
        distance={9}
      />

      {showLabels && (
        <>
          <Html position={[-3.3, -1.1, 0]} center zIndexRange={[10, 0]}>
            <div
              data-preserve-dark
              className="text-[10px] px-2 py-0.5 rounded border border-sky-500/50 whitespace-nowrap font-semibold"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', color: '#7dd3fc' }}
            >
              مدخل المبرّد البارد
            </div>
          </Html>
          <Html position={[3.3, 1.25, 0]} center zIndexRange={[10, 0]}>
            <div
              data-preserve-dark
              className="text-[10px] px-2 py-0.5 rounded border border-orange-500/50 whitespace-nowrap font-semibold"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', color: '#fdba74' }}
            >
              مخرج المبرّد الساخن ({coreTempC}°C)
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

// -------------------------------------------------------------
// Non-Fighting Smooth Camera Controller (Yields to User Orbit!)
// -------------------------------------------------------------
function CameraHandler({ cameraPreset }: { cameraPreset: 'overview' | 'core' | 'nucleus' | 'tokamak' }) {
  const controlsRef = useRef<any>(null);
  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(0, 3.8, 9.8));
  const goalTarget = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (cameraPreset === 'nucleus') {
      goalPos.current.set(0, 1.1, 5.2);
      goalTarget.current.set(0, 0, 0);
    } else if (cameraPreset === 'core') {
      goalPos.current.set(3.2, 3.6, 5.8);
      goalTarget.current.set(0, -0.1, 0);
    } else if (cameraPreset === 'tokamak') {
      goalPos.current.set(0, 5.8, 7.2);
      goalTarget.current.set(0, 0, 0);
    } else {
      goalPos.current.set(0, 3.8, 9.8);
      goalTarget.current.set(0, 0, 0);
    }
    animatingRef.current = true;
  }, [cameraPreset]);

  useFrame(({ camera }) => {
    const ctrl = controlsRef.current;
    if (!ctrl || !animatingRef.current) return;

    camera.position.lerp(goalPos.current, 0.09);
    ctrl.target.lerp(goalTarget.current, 0.09);
    ctrl.update();

    if (camera.position.distanceTo(goalPos.current) < 0.08) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={true}
      enableZoom={true}
      enableDamping={true}
      dampingFactor={0.08}
      minDistance={2.6}
      maxDistance={22}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

// -------------------------------------------------------------
// Main NuclearChamber3D Component
// -------------------------------------------------------------
export const NuclearChamber3D: React.FC<NuclearChamber3DProps> = ({
  mode,
  cameraPreset,
  cutaway = true,
  showVectors = true,
  showLabels = true,
  simSpeed = 1,
  onSelectInspector,
  fissionStage,
  fissionTargetId = 'u235',
  neutronEnergy = 'thermal',
  fissionOutcome = 'fission',
  fissionView = 'single',
  enrichmentPct = 4.5,
  fusionCycleId = 'dt',
  plasmaTempMillionK,
  magneticFieldTesla,
  fusionGainQ = 0,
  isFusing,
  reactorDesignId = 'pwr',
  controlRodPosition,
  coolantFlow = 75,
  thermalPowerMW = 1000,
  coreTempC,
  kEff,
  isScrammed = false,
}) => {
  const targetSpec = FISSILE_TARGETS[fissionTargetId] ?? FISSILE_TARGETS.u235;
  const fusionSpec = FUSION_CYCLES[fusionCycleId] ?? FUSION_CYCLES.dt;
  const reactorSpec = REACTOR_DESIGNS[reactorDesignId] ?? REACTOR_DESIGNS.pwr;

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 3.8, 9.8], fov: 45 }}>
      <color attach="background" args={['#020617']} />
      <fog attach="fog" args={['#020617', 14, 28]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[10, 14, 10]} intensity={1.25} />
      <directionalLight position={[-10, -6, -8]} intensity={0.45} color="#38bdf8" />

      {mode === 'fission' &&
        (fissionView === 'chain' ? (
          <ChainReactionCascade3D
            stage={fissionStage}
            enrichmentPct={enrichmentPct}
            showVectors={showVectors}
            showLabels={showLabels}
            simSpeed={simSpeed}
          />
        ) : (
          <SingleFission3D
            stage={fissionStage}
            target={targetSpec}
            neutronEnergy={neutronEnergy}
            outcome={fissionOutcome}
            showVectors={showVectors}
            showLabels={showLabels}
            simSpeed={simSpeed}
            onSelectInspector={onSelectInspector}
          />
        ))}

      {mode === 'fusion' && (
        <FusionTokamak3D
          cycle={fusionSpec}
          plasmaTempMillionK={plasmaTempMillionK}
          magneticFieldTesla={magneticFieldTesla}
          fusionGainQ={fusionGainQ}
          isFusing={isFusing}
          cutaway={cutaway}
          showVectors={showVectors}
          showLabels={showLabels}
          simSpeed={simSpeed}
          onSelectInspector={onSelectInspector}
        />
      )}

      {mode === 'reactor' && (
        <ReactorCore3D
          design={reactorSpec}
          controlRodPosition={controlRodPosition}
          coolantFlow={coolantFlow}
          thermalPowerMW={thermalPowerMW}
          coreTempC={coreTempC}
          kEff={kEff}
          isScrammed={isScrammed}
          cutaway={cutaway}
          showVectors={showVectors}
          showLabels={showLabels}
          simSpeed={simSpeed}
          onSelectInspector={onSelectInspector}
        />
      )}

      <CameraHandler cameraPreset={cameraPreset} />
    </Canvas>
  );
};

export default NuclearChamber3D;
