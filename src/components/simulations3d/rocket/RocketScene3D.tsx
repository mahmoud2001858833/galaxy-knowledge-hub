import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Sphere, Trail } from '@react-three/drei';
import * as THREE from 'three';
import { SimStage, SimControls, SimLabel3D, useSimQuality } from '@/components/sim3d';
import type { SimView } from '@/components/sim3d';
import {
  FlightSample,
  G0,
  RocketMode,
  RocketParams,
  RocketStats,
  R_EARTH,
} from '@/lib/sim-physics/rocket';

interface RocketScene3DProps {
  mode: RocketMode;
  params: RocketParams;
  stats: RocketStats;
  flight: FlightSample[];
  playing: boolean;
  timeScale: number;
  showVectors: boolean;
  view: SimView;
  autoRotate: boolean;
  resetKey: number;
}

/** 3D force vector arrow whose visibility and length can be updated directly inside useFrame. */
const VectorArrow3D = ({
  arrowRef,
  color,
  direction = 1,
}: {
  arrowRef: React.RefObject<THREE.Group>;
  color: string;
  /** +1 for upward (+Y), -1 for downward (-Y) */
  direction?: 1 | -1;
}) => (
  <group ref={arrowRef} scale={[1, 1, 1]}>
    <mesh position={[0, direction * 0.42, 0]}>
      <cylinderGeometry args={[0.045, 0.045, 0.84, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
    <mesh position={[0, direction * 0.92, 0]} rotation={[direction === 1 ? 0 : Math.PI, 0, 0]}>
      <coneGeometry args={[0.12, 0.24, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  </group>
);

/** Reusable rocket body with imperative flame refs so useFrame updates visibility & scale at 60fps. */
const RocketBody = ({
  scale = 1,
  legs = false,
  flameGroupRef,
  flameLightRef,
}: {
  scale?: number;
  legs?: boolean;
  flameGroupRef?: React.RefObject<THREE.Group>;
  flameLightRef?: React.RefObject<THREE.PointLight>;
}) => {
  const { settings } = useSimQuality();
  return (
    <group scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow={settings.shadows}>
        <cylinderGeometry args={[0.22, 0.22, 1.8, 20]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.05, 0]} castShadow={settings.shadows}>
        <coneGeometry args={[0.22, 0.5, 20]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.4} roughness={0.35} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[
            Math.cos((i / 3) * Math.PI * 2) * 0.28,
            0.18,
            Math.sin((i / 3) * Math.PI * 2) * 0.28,
          ]}
          rotation={[0, -(i / 3) * Math.PI * 2, 0]}
        >
          <boxGeometry args={[0.05, 0.45, 0.3]} />
          <meshStandardMaterial color="#f97316" />
        </mesh>
      ))}
      {legs && (
        <group>
          {[0, 1, 2, 3].map((i) => (
            <mesh
              key={i}
              position={[
                Math.cos((i / 4) * Math.PI * 2) * 0.34,
                0.12,
                Math.sin((i / 4) * Math.PI * 2) * 0.34,
              ]}
              rotation={[Math.PI / 7, -(i / 4) * Math.PI * 2, 0]}
            >
              <boxGeometry args={[0.06, 0.55, 0.06]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}
      {/* Always mounted; visibility and scale are driven directly by Three.js refs in useFrame */}
      <group ref={flameGroupRef} position={[0, -0.05, 0]} visible={false}>
        <mesh position={[0, -0.7, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.2, 1.4, 16, 1, true]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.88} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.4, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.11, 0.85, 16, 1, true]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.92} side={THREE.DoubleSide} />
        </mesh>
        <pointLight ref={flameLightRef} color="#fb923c" intensity={6} distance={7} />
      </group>
    </group>
  );
};

/** Powered ascent along the integrated trajectory. */
const LaunchScene = ({
  flight,
  params,
  playing,
  timeScale,
  showVectors,
  resetKey,
}: Pick<RocketScene3DProps, 'flight' | 'params' | 'playing' | 'timeScale' | 'showVectors' | 'resetKey'>) => {
  const worldPosGroup = useRef<THREE.Group>(null);
  const bodyRotGroup = useRef<THREE.Group>(null);
  const flameGroupRef = useRef<THREE.Group>(null);
  const flameLightRef = useRef<THREE.PointLight>(null);
  const thrustArrowRef = useRef<THREE.Group>(null);
  const gravityArrowRef = useRef<THREE.Group>(null);

  const t = useRef(0);
  const last = useRef(resetKey);

  // world scale: 1 unit ≈ 2 km
  const S = 1 / 2000;
  const path = useMemo(
    () =>
      flight
        .filter((_, i) => i % 3 === 0)
        .map((s) => [s.downrange * S, s.altitude * S, 0] as [number, number, number]),
    [flight]
  );

  const duration = flight.length ? flight[flight.length - 1].t : 1;
  const refForceN = Math.max(params.wetMass * G0, params.thrust * 1000, 1);

  useFrame((state, delta) => {
    if (last.current !== resetKey) {
      last.current = resetKey;
      t.current = 0;
    }
    if (playing) t.current = (t.current + Math.min(delta, 0.05) * timeScale * 8) % Math.max(duration, 1);
    const idx = Math.min(
      flight.length - 1,
      Math.max(0, Math.round((t.current / Math.max(duration, 1)) * (flight.length - 1)))
    );
    const s = flight[idx];
    if (!s || !worldPosGroup.current || !bodyRotGroup.current) return;

    const next = flight[Math.min(idx + 1, flight.length - 1)];
    worldPosGroup.current.position.set(s.downrange * S, s.altitude * S, 0);

    const dx = (next.downrange - s.downrange) * S;
    const dy = (next.altitude - s.altitude) * S;
    const tiltAngle = Math.hypot(dx, dy) > 1e-6 ? Math.atan2(dx, Math.max(dy, 1e-6)) : 0;
    bodyRotGroup.current.rotation.z = -tiltAngle;

    // Direct Three.js flame update (visible during active burn with subtle flicker)
    const isBurning = s.burning && s.thrustN > 0;
    if (flameGroupRef.current) {
      flameGroupRef.current.visible = isBurning;
      if (isBurning) {
        const flicker = 0.9 + Math.sin(state.clock.elapsedTime * 42) * 0.12;
        const thrustScale = Math.min(1.8, Math.max(0.6, (s.thrustN / refForceN) * 1.3));
        flameGroupRef.current.scale.set(1, thrustScale * flicker, 1);
      }
    }
    if (flameLightRef.current) {
      flameLightRef.current.intensity = isBurning ? 6.5 : 0;
    }

    // Proportional force vectors:
    // - Green thrust vector inside rotated rocket body (follows nozzle axis), visible only when burning
    if (thrustArrowRef.current) {
      const thrustLen = Math.min(4.2, Math.max(0.6, (s.thrustN / refForceN) * 2.8));
      thrustArrowRef.current.visible = showVectors && isBurning;
      thrustArrowRef.current.scale.set(1, thrustLen, 1);
    }
    // - Red gravity vector in world frame (always points straight down regardless of rocket pitch)
    if (gravityArrowRef.current) {
      const gravLen = Math.min(3.5, Math.max(0.45, (s.gravityN / refForceN) * 2.4));
      gravityArrowRef.current.visible = showVectors;
      gravityArrowRef.current.scale.set(1, gravLen, 1);
    }
  });

  return (
    <group>
      <SimStage size={90} ruler rulerLength={40} rulerStep={10} unitScale={2} rulerUnit="كم" />

      {/* launch pad */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[1.2, 1.4, 0.2, 24]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      <SimLabel3D position={[0, 1.4, 0]} variant="muted" distanceFactor={26}>
        منصة الإطلاق
      </SimLabel3D>

      {/* atmosphere layers */}
      {[
        { h: 12000, c: '#38bdf8', n: 'التروبوسفير 12 كم' },
        { h: 50000, c: '#818cf8', n: 'الستراتوسفير 50 كم' },
        { h: 100000, c: '#f472b6', n: 'خط كارمان 100 كم' },
      ].map((l) => (
        <group key={l.h}>
          <Line
            points={[
              [-40, l.h * S, 0],
              [60, l.h * S, 0],
            ]}
            color={l.c}
            lineWidth={1}
            dashed
            dashSize={1.2}
            gapSize={0.8}
          />
          <SimLabel3D position={[-24, l.h * S, 0]} variant="muted" distanceFactor={40}>
            {l.n}
          </SimLabel3D>
        </group>
      ))}

      {path.length > 1 && <Line points={path} color="#f97316" lineWidth={2} transparent opacity={0.7} />}

      {/* World-aligned position group: gravity vector stays strictly vertical downward */}
      <group ref={worldPosGroup}>
        <VectorArrow3D arrowRef={gravityArrowRef} color="#ef4444" direction={-1} />

        {/* Rocket body + thrust vector rotate together along the nozzle axis */}
        <group ref={bodyRotGroup}>
          <RocketBody scale={1.1} flameGroupRef={flameGroupRef} flameLightRef={flameLightRef} />
          <VectorArrow3D arrowRef={thrustArrowRef} color="#22c55e" direction={1} />
        </group>
      </group>
    </group>
  );
};

/** Orbital mechanics around a rendered planet. */
const OrbitScene = ({
  params,
  stats,
  playing,
  timeScale,
  showVectors,
  resetKey,
}: Pick<RocketScene3DProps, 'params' | 'stats' | 'playing' | 'timeScale' | 'showVectors' | 'resetKey'>) => {
  const sat = useRef<THREE.Group>(null);
  const theta = useRef(0);
  const lastReset = useRef(resetKey);
  const planetR = 5;
  const scale = planetR / R_EARTH;
  const a = stats.semiMajorAxis;
  const e = Math.min(Math.max(params.eccentricity, 0), 0.85);
  const aU = a * scale;
  const bU = aU * Math.sqrt(Math.max(1 - e * e, 0.0001));
  const cU = aU * e;

  const ellipse = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 160; i++) {
      const th = (i / 160) * Math.PI * 2;
      pts.push([Math.cos(th) * aU - cU, 0, Math.sin(th) * bU]);
    }
    return pts;
  }, [aU, bU, cU]);

  useFrame((_, delta) => {
    if (lastReset.current !== resetKey) {
      lastReset.current = resetKey;
      theta.current = 0;
    }
    const th = theta.current;
    const x = Math.cos(th) * aU - cU;
    const z = Math.sin(th) * bU;
    if (playing) {
      // Kepler's 2nd law: angular speed increases near periapsis and slows near apoapsis
      const rU = Math.max(Math.hypot(x, z), planetR * 0.5);
      const keplerRate = Math.min(4, Math.max(0.25, Math.pow(aU / rU, 2)));
      theta.current = (theta.current + Math.min(delta, 0.05) * timeScale * 0.45 * keplerRate) % (Math.PI * 2);
    }
    if (!sat.current) return;
    sat.current.position.set(x, 0, z);
    // Align satellite tangent to elliptical motion
    const tx = -Math.sin(th) * aU;
    const tz = Math.cos(th) * bU;
    sat.current.rotation.y = Math.atan2(-tz, tx);
  });

  return (
    <group>
      <Sphere args={[planetR, 48, 48]}>
        <meshStandardMaterial color="#1d4ed8" roughness={0.85} metalness={0.1} />
      </Sphere>
      <Sphere args={[planetR * 1.03, 32, 32]}>
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.12} side={THREE.BackSide} />
      </Sphere>
      <SimLabel3D position={[0, planetR + 0.8, 0]} variant="accent" distanceFactor={26}>
        الأرض — نصف القطر 6371 كم
      </SimLabel3D>

      <Line points={ellipse} color="#facc15" lineWidth={2} />

      <group ref={sat}>
        <Trail width={2} length={6} color="#f472b6" attenuation={(w) => w}>
          <mesh>
            <boxGeometry args={[0.35, 0.25, 0.25]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.25} />
          </mesh>
        </Trail>
        <mesh position={[0, 0, 0.5]}>
          <boxGeometry args={[0.6, 0.02, 0.35]} />
          <meshStandardMaterial color="#1e3a8a" emissive="#1e40af" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0, -0.5]}>
          <boxGeometry args={[0.6, 0.02, 0.35]} />
          <meshStandardMaterial color="#1e3a8a" emissive="#1e40af" emissiveIntensity={0.4} />
        </mesh>
        {showVectors && <Line points={[[0, 0, 0], [1.4, 0, 0]]} color="#22c55e" lineWidth={3} />}
        <SimLabel3D position={[0, 0.9, 0]} distanceFactor={22}>
          الحضيض {(stats.orbitSpeed / 1000).toFixed(2)} كم/ث
        </SimLabel3D>
      </group>

      <SimLabel3D position={[aU * 1.05 - cU, 0, 0]} variant="muted" distanceFactor={30}>
        الحضيض {params.altitude.toFixed(0)} كم
      </SimLabel3D>
      <SimLabel3D position={[-aU - cU - 0.6, 0, 0]} variant="muted" distanceFactor={30}>
        الأوج {((stats.apoapsis - R_EARTH) / 1000).toFixed(0)} كم
      </SimLabel3D>
    </group>
  );
};

/** Retro-propulsive landing with a suicide-burn marker, live flame, and proportional force vectors. */
const LandingScene = ({
  params,
  stats,
  playing,
  timeScale,
  showVectors,
  resetKey,
}: Pick<RocketScene3DProps, 'params' | 'stats' | 'playing' | 'timeScale' | 'showVectors' | 'resetKey'>) => {
  const group = useRef<THREE.Group>(null);
  const flameGroupRef = useRef<THREE.Group>(null);
  const flameLightRef = useRef<THREE.PointLight>(null);
  const thrustArrowRef = useRef<THREE.Group>(null);
  const gravityArrowRef = useRef<THREE.Group>(null);

  const h = useRef(params.landAltitude);
  const v = useRef(params.landSpeed);
  const last = useRef(resetKey);
  const S = 12 / Math.max(params.landAltitude, 1); // world units per metre
  const markerAlt = Math.min(stats.suicideBurnAlt, params.landAltitude);

  const dryWeightN = Math.max(params.dryMass, 1) * G0;
  const activeThrustN = Math.max(params.thrust, 0) * 1000 * Math.max(params.throttle, 0);
  const refForceN = Math.max(dryWeightN, activeThrustN, 1);

  useFrame((state, delta) => {
    if (last.current !== resetKey) {
      last.current = resetKey;
      h.current = params.landAltitude;
      v.current = params.landSpeed;
    }
    const burning = h.current <= markerAlt && activeThrustN > 0;
    if (playing) {
      const dt = Math.min(delta, 0.05) * timeScale * 2;
      // Speed drops while engine burns (if landingDecel > 0), grows during free fall
      v.current = burning
        ? Math.max(v.current - stats.landingDecel * dt, 0)
        : v.current + G0 * dt;
      h.current -= v.current * dt;
      if (h.current <= 0 || (burning && stats.landingDecel > 0 && v.current <= 0.1)) {
        h.current = params.landAltitude;
        v.current = params.landSpeed;
      }
    }
    if (group.current) group.current.position.y = Math.max(h.current, 0) * S + 0.4;

    // Direct Three.js flame update proportional to throttle
    if (flameGroupRef.current) {
      flameGroupRef.current.visible = burning;
      if (burning) {
        const flicker = 0.88 + Math.sin(state.clock.elapsedTime * 48) * 0.14;
        const throttleScale = 0.5 + params.throttle * 1.2;
        flameGroupRef.current.scale.set(1, throttleScale * flicker, 1);
      }
    }
    if (flameLightRef.current) {
      flameLightRef.current.intensity = burning ? 4 + params.throttle * 5 : 0;
    }

    // Proportional gravity (red, downward) & thrust (green, upward when burning) vectors
    if (gravityArrowRef.current) {
      const gravLen = Math.min(3.0, Math.max(0.55, (dryWeightN / refForceN) * 2.2));
      gravityArrowRef.current.visible = showVectors;
      gravityArrowRef.current.scale.set(1, gravLen, 1);
    }
    if (thrustArrowRef.current) {
      const thrustLen = Math.min(3.8, Math.max(0.6, (activeThrustN / refForceN) * 2.6));
      thrustArrowRef.current.visible = showVectors && burning;
      thrustArrowRef.current.scale.set(1, thrustLen, 1);
    }
  });

  return (
    <group>
      <SimStage size={40} showAxes={false} />
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[2.4, 2.6, 0.16, 32]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <torusGeometry args={[1.6, 0.05, 8, 48]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.6} />
      </mesh>
      <SimLabel3D position={[3.2, 0.6, 0]} variant="muted" distanceFactor={22}>
        منصّة الهبوط
      </SimLabel3D>

      <Line
        points={[
          [-6, markerAlt * S + 0.4, 0],
          [6, markerAlt * S + 0.4, 0],
        ]}
        color="#f43f5e"
        lineWidth={2}
        dashed
        dashSize={0.5}
        gapSize={0.35}
      />
      <SimLabel3D position={[-4.5, markerAlt * S + 0.9, 0]} variant="accent" distanceFactor={24}>
        بدء حرق التوقف {markerAlt.toFixed(0)} م
      </SimLabel3D>

      <group ref={group}>
        <RocketBody scale={1.3} legs flameGroupRef={flameGroupRef} flameLightRef={flameLightRef} />
        <VectorArrow3D arrowRef={gravityArrowRef} color="#ef4444" direction={-1} />
        <VectorArrow3D arrowRef={thrustArrowRef} color="#22c55e" direction={1} />
      </group>
    </group>
  );
};

export const RocketScene3D = (props: RocketScene3DProps) => {
  const { mode, view, autoRotate } = props;

  return (
    <>
      <SimControls
        view={view}
        autoRotate={autoRotate}
        scale={mode === 'launch' ? 2.2 : 1.2}
        target={mode === 'launch' ? [8, 14, 0] : [0, 2, 0]}
        maxDistance={160}
      />
      <directionalLight
        position={[12, 20, 10]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <ambientLight intensity={0.4} />
      {mode === 'launch' && <LaunchScene {...props} />}
      {mode === 'orbit' && <OrbitScene {...props} />}
      {mode === 'landing' && <LandingScene {...props} />}
    </>
  );
};

export default RocketScene3D;
