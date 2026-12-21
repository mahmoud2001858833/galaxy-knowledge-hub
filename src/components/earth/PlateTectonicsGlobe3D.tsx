import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  TECTONIC_PLATES,
  GLOBAL_PLATE_BOUNDARIES,
  CONTINENT_OUTLINES,
  type TectonicPlateSpec,
  type BoundaryKind,
  type CameraHotspotPreset,
} from '@/data/plate-tectonics-data';

const EARTH_RADIUS = 2.4;

export interface PlateTectonicsGlobe3DProps {
  sceneMode: 'globe' | 'boundary';
  // Globe props
  selectedPlateId: TectonicPlateSpec['id'];
  onSelectPlate: (id: TectonicPlateSpec['id']) => void;
  autoZoomSplit: boolean;
  manualSplitPct: number; // 0..100 when autoZoomSplit is false (or minimum floor)
  onEffectiveSplitChange?: (pct: number) => void;
  geologicalTimeMyr: number; // -200 (Pangaea) .. 0 (Present) .. +50 (Future)
  animateDrift: boolean;
  driftSpeedMultiplier: number; // 0.5x, 1x, 2x
  showVelocityVectors: boolean;
  showBoundaryArcs: boolean;
  showPlateTint: boolean;
  showLabels: boolean;
  showInteriorCutaway: boolean;
  activeHotspot: CameraHotspotPreset | null;
  zoomCommand?: { id: number; delta: number } | null;

  // 3D Boundary Cross-Section props
  boundaryKind: BoundaryKind;
  plateSpeedCmYr: number;
  slabDensityGcm3: number;
  faultFrictionPct: number;
}

const setCursorPointer = (on: boolean) => {
  if (typeof document !== 'undefined') {
    document.body.style.cursor = on ? 'pointer' : 'auto';
  }
};

/** Canonical spherical coordinates: (lat, lon) in deg -> Vector3 (lon=0 faces +Z) */
export function latLonToVec3(latDeg: number, lonDeg: number, radius = EARTH_RADIUS): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(latDeg);
  const lam = THREE.MathUtils.degToRad(lonDeg);
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.sin(lam),
    radius * Math.sin(phi),
    radius * Math.cos(phi) * Math.cos(lam)
  );
}

function vec3ToLatLon(v: THREE.Vector3): { lat: number; lon: number } {
  const r = v.length() || 1;
  const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(v.y / r, -1, 1)));
  const lon = THREE.MathUtils.radToDeg(Math.atan2(v.x, v.z));
  return { lat, lon };
}

/** Ray-casting 2D point-in-polygon for [lon, lat] */
function pointInPoly(lon: number, lat: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Priority order: check crisp regional plates first, then large surrounding plates */
const PLATE_CHECK_ORDER: TectonicPlateSpec['id'][] = [
  'arabian',
  'caribbean_cocos',
  'nazca',
  'antarctic',
  'indo_australian',
  'south_american',
  'north_american',
  'african',
  'eurasian',
  'pacific',
];

function classifyPlateId(lat: number, lon: number): TectonicPlateSpec['id'] {
  if (lat <= -55) return 'antarctic';
  for (const pid of PLATE_CHECK_ORDER) {
    const spec = TECTONIC_PLATES.find((p) => p.id === pid);
    if (!spec) continue;
    for (const poly of spec.polygons) {
      if (pointInPoly(lon, lat, poly)) return pid;
    }
  }
  // Nearest polygon vertex on sphere fallback so zero triangles are unassigned
  const pt = latLonToVec3(lat, lon, 1);
  let bestId: TectonicPlateSpec['id'] = 'pacific';
  let bestDot = -2;
  for (const spec of TECTONIC_PLATES) {
    for (const poly of spec.polygons) {
      for (let i = 0; i < poly.length; i += 2) {
        const v = latLonToVec3(poly[i][1], poly[i][0], 1);
        const d = pt.dot(v);
        if (d > bestDot) {
          bestDot = d;
          bestId = spec.id;
        }
      }
    }
  }
  return bestId;
}

/** Procedural 2048x1024 Earth Relief & Bathymetry CanvasTexture (100% offline, instant, crisp) */
function createProceduralEarthTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Deep Ocean Bathymetry Gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, '#0c2d48');
  oceanGrad.addColorStop(0.2, '#07223b');
  oceanGrad.addColorStop(0.5, '#0a3356');
  oceanGrad.addColorStop(0.8, '#07223b');
  oceanGrad.addColorStop(1, '#0c2d48');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  const toXY = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * W,
    ((90 - lat) / 180) * H,
  ];

  // 2. Subtle Mid-Ocean Ridge Bathymetric Glow on Seafloor
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  GLOBAL_PLATE_BOUNDARIES.forEach((b) => {
    ctx.beginPath();
    b.points.forEach(([lon, lat], idx) => {
      const [x, y] = toXY(lon, lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = b.kind === 'divergent' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(14, 116, 144, 0.2)';
    ctx.lineWidth = 14;
    ctx.stroke();
  });

  // 3. Continental Shelf Halo + Landmasses with Biome Shading
  CONTINENT_OUTLINES.forEach((cont) => {
    ctx.beginPath();
    cont.poly.forEach(([lon, lat], idx) => {
      const [x, y] = toXY(lon, lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    // Shallow turquoise continental shelf glow
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 12;
    ctx.stroke();

    if (cont.biome === 'ice') {
      ctx.fillStyle = '#e2e8f0';
    } else if (cont.biome === 'desert') {
      const g = ctx.createLinearGradient(0, H * 0.25, 0, H * 0.72);
      g.addColorStop(0, '#c29b61');
      g.addColorStop(0.45, '#d4af73');
      g.addColorStop(0.75, '#4d7c4f');
      g.addColorStop(1, '#658c58');
      ctx.fillStyle = g;
    } else if (cont.biome === 'tropical') {
      ctx.fillStyle = '#2f6f44';
    } else {
      const g = ctx.createLinearGradient(0, H * 0.1, 0, H * 0.55);
      g.addColorStop(0, '#94a3b8');
      g.addColorStop(0.28, '#3f734c');
      g.addColorStop(0.7, '#5a8751');
      g.addColorStop(1, '#b89762');
      ctx.fillStyle = g;
    }
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  // 4. Mountain Belts Relief Highlights (Himalayas, Zagros, Andes, Rockies, Levant)
  const mountainBelts: [number, number][][] = [
    [[72, 35], [78, 33], [86, 28], [95, 28]], // Himalayas
    [[44, 37], [49, 33], [55, 28]], // Zagros
    [[-78, 2], [-76, -12], [-70, -24], [-71, -42]], // Andes
    [[-122, 55], [-114, 45], [-107, 35]], // Rockies
  ];
  mountainBelts.forEach((belt) => {
    ctx.beginPath();
    belt.forEach(([lon, lat], idx) => {
      const [x, y] = toXY(lon, lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.48)';
    ctx.lineWidth = 7;
    ctx.stroke();
  });

  // Polar ice cap soft blend
  const northCap = ctx.createLinearGradient(0, 0, 0, 52);
  northCap.addColorStop(0, 'rgba(241, 245, 249, 0.92)');
  northCap.addColorStop(1, 'rgba(241, 245, 249, 0)');
  ctx.fillStyle = northCap;
  ctx.fillRect(0, 0, W, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface SegmentedPlateMeshData {
  spec: TectonicPlateSpec;
  surfaceGeo: THREE.BufferGeometry;
  wallGeo: THREE.BufferGeometry;
  borderPositions: Float32Array;
  centroidNormal: THREE.Vector3;
  eulerAxis: THREE.Vector3;
  velocityStart: THREE.Vector3;
  velocityDir: THREE.Vector3;
}

/**
 * Partitions a geodesic sphere into 10 exact interlocking 3D Lithospheric Plate Meshes
 * with extruded 3D crust side-walls along every tectonic fault!
 */
function buildSegmentedPlates(): SegmentedPlateMeshData[] {
  const baseSphere = new THREE.IcosahedronGeometry(EARTH_RADIUS, 21);
  const nonIndexed = baseSphere.index ? baseSphere.toNonIndexed() : baseSphere;
  const posAttr = nonIndexed.getAttribute('position');
  const triCount = Math.floor(posAttr.count / 3);

  const plateMap = new Map<
    TectonicPlateSpec['id'],
    {
      surfPos: number[];
      surfNorm: number[];
      surfUv: number[];
      wallPos: number[];
      wallNorm: number[];
      borderLines: number[];
      centroidSum: THREE.Vector3;
      count: number;
    }
  >();

  TECTONIC_PLATES.forEach((p) => {
    plateMap.set(p.id, {
      surfPos: [],
      surfNorm: [],
      surfUv: [],
      wallPos: [],
      wallNorm: [],
      borderLines: [],
      centroidSum: new THREE.Vector3(),
      count: 0,
    });
  });

  // Step 1: Classify every triangle & build edge adjacency key to detect inter-plate boundaries
  const triPlates: TectonicPlateSpec['id'][] = new Array(triCount);
  const edgeOwner = new Map<string, { plateId: TectonicPlateSpec['id']; a: THREE.Vector3; b: THREE.Vector3 }[]>();

  const vKey = (v: THREE.Vector3) =>
    `${Math.round(v.x * 1000)},${Math.round(v.y * 1000)},${Math.round(v.z * 1000)}`;
  const eKey = (a: THREE.Vector3, b: THREE.Vector3) => {
    const ka = vKey(a);
    const kb = vKey(b);
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const centroid = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    vA.fromBufferAttribute(posAttr, t * 3);
    vB.fromBufferAttribute(posAttr, t * 3 + 1);
    vC.fromBufferAttribute(posAttr, t * 3 + 2);
    centroid.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);

    const { lat, lon } = vec3ToLatLon(centroid);
    const pid = classifyPlateId(lat, lon);
    triPlates[t] = pid;

    const bucket = plateMap.get(pid)!;
    bucket.centroidSum.add(centroid);
    bucket.count += 1;

    const verts = [vA.clone(), vB.clone(), vC.clone()];
    // Compute spherical UVs with Dateline wrap fix
    const uvs = verts.map((v) => {
      const ll = vec3ToLatLon(v);
      return { u: (ll.lon + 180) / 360, v: (ll.lat + 90) / 180 };
    });
    const minU = Math.min(uvs[0].u, uvs[1].u, uvs[2].u);
    const maxU = Math.max(uvs[0].u, uvs[1].u, uvs[2].u);
    if (maxU - minU > 0.5) {
      uvs.forEach((uv) => {
        if (uv.u < 0.5) uv.u += 1.0;
      });
    }

    verts.forEach((v, idx) => {
      bucket.surfPos.push(v.x, v.y, v.z);
      const n = v.clone().normalize();
      bucket.surfNorm.push(n.x, n.y, n.z);
      bucket.surfUv.push(uvs[idx].u, uvs[idx].v);
    });

    // Register directed edges for boundary wall extrusion
    const pairs: [THREE.Vector3, THREE.Vector3][] = [
      [verts[0], verts[1]],
      [verts[1], verts[2]],
      [verts[2], verts[0]],
    ];
    for (const [p1, p2] of pairs) {
      const k = eKey(p1, p2);
      const arr = edgeOwner.get(k);
      if (arr) arr.push({ plateId: pid, a: p1, b: p2 });
      else edgeOwner.set(k, [{ plateId: pid, a: p1, b: p2 }]);
    }
  }

  // Step 2: Extrude 3D Lithospheric Crust Side-Walls wherever an edge separates two different plates
  const INNER_SCALE = 0.922; // ~190 km exaggerated lithospheric thickness
  edgeOwner.forEach((entries) => {
    if (entries.length === 2 && entries[0].plateId !== entries[1].plateId) {
      entries.forEach(({ plateId, a, b }) => {
        const bucket = plateMap.get(plateId)!;
        const aIn = a.clone().multiplyScalar(INNER_SCALE);
        const bIn = b.clone().multiplyScalar(INNER_SCALE);
        const edgeDir = b.clone().sub(a);
        const radial = a.clone().normalize();
        const wallNormal = new THREE.Vector3().crossVectors(edgeDir, radial).normalize();

        // Two triangles forming the crust side-wall quad: (a, bIn, aIn) and (a, b, bIn)
        const quad = [a, bIn, aIn, a, b, bIn];
        quad.forEach((qv) => {
          bucket.wallPos.push(qv.x, qv.y, qv.z);
          bucket.wallNorm.push(wallNormal.x, wallNormal.y, wallNormal.z);
        });

        // Raised border line segment along outer crust margin
        bucket.borderLines.push(
          a.x * 1.003,
          a.y * 1.003,
          a.z * 1.003,
          b.x * 1.003,
          b.y * 1.003,
          b.z * 1.003
        );
      });
    }
  });

  baseSphere.dispose();

  return TECTONIC_PLATES.map((spec) => {
    const b = plateMap.get(spec.id)!;
    const surfaceGeo = new THREE.BufferGeometry();
    surfaceGeo.setAttribute('position', new THREE.Float32BufferAttribute(b.surfPos, 3));
    surfaceGeo.setAttribute('normal', new THREE.Float32BufferAttribute(b.surfNorm, 3));
    surfaceGeo.setAttribute('uv', new THREE.Float32BufferAttribute(b.surfUv, 2));

    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(b.wallPos, 3));
    wallGeo.setAttribute('normal', new THREE.Float32BufferAttribute(b.wallNorm, 3));

    const centroidNormal =
      b.count > 0
        ? b.centroidSum.clone().normalize()
        : latLonToVec3(spec.centerLat, spec.centerLon, 1).normalize();

    const eulerAxis = latLonToVec3(spec.eulerPole.lat, spec.eulerPole.lon, 1).normalize();
    const centerPos = latLonToVec3(spec.centerLat, spec.centerLon, EARTH_RADIUS * 1.025);
    // Tangent velocity vector on sphere: v = ω × r
    const velocityDir = new THREE.Vector3().crossVectors(eulerAxis, centerPos).normalize();
    if (spec.eulerPole.degPerMyr < 0) velocityDir.negate();

    return {
      spec,
      surfaceGeo,
      wallGeo,
      borderPositions: new Float32Array(b.borderLines),
      centroidNormal,
      eulerAxis,
      velocityStart: centerPos,
      velocityDir,
    };
  });
}

/** Horizon-aware 3D Plate HTML Badge: stays crisp fixed size (no zoom overscaling) and fades out near globe limbs/backside */
function GlobePlateBadge({
  localPos,
  isSelected,
  accentHex,
  label,
  onClick,
}: {
  localPos: THREE.Vector3;
  isSelected: boolean;
  accentHex: string;
  label: string;
  onClick: () => void;
}) {
  const anchorRef = useRef<THREE.Group>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }) => {
    if (!anchorRef.current || !btnRef.current) return;
    anchorRef.current.getWorldPosition(worldPos);
    const normal = worldPos.clone().normalize();
    camDir.copy(camera.position).normalize();
    const facing = normal.dot(camDir);
    // Only show badges comfortably inside the front-facing hemisphere so limb badges never clip at canvas edges
    const visible = isSelected ? facing > 0.14 : facing > 0.38;
    btnRef.current.style.opacity = visible ? '1' : '0';
    btnRef.current.style.pointerEvents = visible ? 'auto' : 'none';
  });

  return (
    <group ref={anchorRef} position={localPos}>
      <Html center zIndexRange={[10, 0]}>
        <button
          ref={btnRef}
          type="button"
          dir="rtl"
          data-preserve-dark
          onClick={onClick}
          className="px-2.5 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap shadow-md transition-opacity duration-200 hover:scale-105 cursor-pointer"
          style={{
            backgroundColor: isSelected ? 'rgba(6, 78, 59, 0.95)' : 'rgba(15, 23, 42, 0.88)',
            borderColor: isSelected ? '#34d399' : accentHex,
            color: isSelected ? '#ecfdf5' : '#e2e8f0',
          }}
        >
          {label}
        </button>
      </Html>
    </group>
  );
}

// -------------------------------------------------------------
// Scene 1: 3D Spherical Earth & Zoom-Splitting Tectonic Plates
// -------------------------------------------------------------
function SphericalTectonicEarth3D({
  selectedPlateId,
  onSelectPlate,
  autoZoomSplit,
  manualSplitPct,
  onEffectiveSplitChange,
  geologicalTimeMyr,
  animateDrift,
  driftSpeedMultiplier,
  showVelocityVectors,
  showBoundaryArcs,
  showPlateTint,
  showLabels,
  showInteriorCutaway,
}: {
  selectedPlateId: TectonicPlateSpec['id'];
  onSelectPlate: (id: TectonicPlateSpec['id']) => void;
  autoZoomSplit: boolean;
  manualSplitPct: number;
  onEffectiveSplitChange?: (pct: number) => void;
  geologicalTimeMyr: number;
  animateDrift: boolean;
  driftSpeedMultiplier: number;
  showVelocityVectors: boolean;
  showBoundaryArcs: boolean;
  showPlateTint: boolean;
  showLabels: boolean;
  showInteriorCutaway: boolean;
}) {
  const platesData = useMemo(() => buildSegmentedPlates(), []);
  const earthTexture = useMemo(() => createProceduralEarthTexture(), []);

  const plateGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const asthenosphereRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);
  const splitSmoothRef = useRef(0);
  const lastReportedPct = useRef(-1);
  const [splitRevealed, setSplitRevealed] = useState(false);
  const driftCycleRef = useRef(0);

  // Precompute 3D polylines for classified global tectonic boundaries
  const boundaryPolylines = useMemo(() => {
    return GLOBAL_PLATE_BOUNDARIES.map((b) => ({
      ...b,
      pts3d: b.points.map(([lon, lat]) => latLonToVec3(lat, lon, EARTH_RADIUS * 1.012)),
      color:
        b.kind === 'divergent'
          ? '#fb923c'
          : b.kind === 'transform'
          ? '#facc15'
          : b.kind === 'convergent_collision'
          ? '#e879f9'
          : '#f43f5e',
    }));
  }, []);

  useFrame(({ camera, clock }, delta) => {
    const t = clock.getElapsedTime();
    const camDist = camera.position.length();

    // Zoom-driven automatic plate division:
    // At distance >= 7.5 -> 0% split (unified Earth); as user zooms in to <= 4.6 -> 100% split!
    const zoomDriven = THREE.MathUtils.clamp((7.5 - camDist) / (7.5 - 4.6), 0, 1);
    const targetSplit = autoZoomSplit
      ? Math.max(zoomDriven, manualSplitPct / 100)
      : manualSplitPct / 100;

    splitSmoothRef.current = THREE.MathUtils.lerp(splitSmoothRef.current, targetSplit, 0.12);
    const split = splitSmoothRef.current;

    const pctRounded = Math.round(split * 100);
    if (pctRounded > 8 !== splitRevealed) {
      setSplitRevealed(pctRounded > 8);
    }
    if (onEffectiveSplitChange && Math.abs(pctRounded - lastReportedPct.current) >= 2) {
      lastReportedPct.current = pctRounded;
      onEffectiveSplitChange(pctRounded);
    }

    // Gentle cyclical drift animation when split > 0.08 so plate motion is visibly alive!
    if (animateDrift && (split > 0.06 || Math.abs(geologicalTimeMyr) > 0.5)) {
      driftCycleRef.current += delta * driftSpeedMultiplier * 0.55;
    }
    const oscMyr = animateDrift && split > 0.06 ? Math.sin(driftCycleRef.current) * 14 * split : 0;
    const effectiveMyr = geologicalTimeMyr + oscMyr;

    // Update each of the 10 3D Tectonic Plate Slabs
    platesData.forEach((pd, idx) => {
      const grp = plateGroupRefs.current[idx];
      if (!grp) return;

      const isSelected = pd.spec.id === selectedPlateId;
      // Radial separation reveals the molten Asthenosphere cracks + highlights selected plate
      const radialLift = split * 0.135 + (isSelected && split > 0.04 ? 0.065 : 0);
      grp.position.copy(pd.centroidNormal).multiplyScalar(radialLift);

      // True spherical Euler-Pole rotation: q = AxisAngle(eulerPole, ω * effectiveMyr)
      const angleDeg = pd.spec.eulerPole.degPerMyr * effectiveMyr * 0.42;
      grp.quaternion.setFromAxisAngle(pd.eulerAxis, THREE.MathUtils.degToRad(angleDeg));
    });

    // Pulse molten Asthenosphere & fade clouds smoothly on zoom-in
    if (asthenosphereRef.current) {
      const mat = asthenosphereRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.85 + Math.sin(t * 2.6) * 0.22 + split * 0.65;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y = t * 0.025;
      const cMat = cloudsRef.current.material as THREE.MeshStandardMaterial;
      cMat.opacity = Math.max(0, 0.22 * (1 - split * 1.45));
      cloudsRef.current.visible = cMat.opacity > 0.01 && !showInteriorCutaway;
    }
    if (atmosphereRef.current) {
      const aMat = atmosphereRef.current.material as THREE.MeshBasicMaterial;
      aMat.opacity = 0.13 * (1 - split * 0.45);
    }
  });

  const isSplitVisible = splitRevealed || manualSplitPct > 8;

  return (
    <group>
      {/* Molten Convective Asthenosphere Layer beneath the cracking Lithospheric Plates */}
      <mesh
        ref={asthenosphereRef}
        visible={!showInteriorCutaway}
      >
        <sphereGeometry args={[EARTH_RADIUS * 0.968, 48, 48]} />
        <meshStandardMaterial
          color="#7c2d12"
          emissive="#ea580c"
          emissiveIntensity={1.1}
          roughness={0.55}
        />
      </mesh>

      {/* Deep Earth Concentric Interior Cutaway (Inner Core, Outer Core, Lower Mantle) */}
      {showInteriorCutaway && (
        <group>
          {/* Solid Iron-Nickel Inner Core (5400°C) */}
          <mesh>
            <sphereGeometry args={[0.56, 32, 32]} />
            <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.8} roughness={0.2} />
          </mesh>
          {/* Liquid Outer Core (Geodynamo) */}
          <mesh>
            <sphereGeometry args={[1.18, 32, 32, 0, Math.PI * 1.45]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#ea580c"
              emissiveIntensity={1.1}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Convective Silicate Mantle */}
          <mesh>
            <sphereGeometry args={[2.16, 36, 36, 0, Math.PI * 1.32]} />
            <meshStandardMaterial
              color="#991b1b"
              emissive="#dc2626"
              emissiveIntensity={0.55}
              side={THREE.DoubleSide}
            />
          </mesh>
          {showLabels && (
            <Html position={[0, -0.1, 0.7]} center zIndexRange={[10, 0]}>
              <div
                dir="rtl"
                data-preserve-dark
                className="text-[11px] px-3 py-1 rounded-full border border-amber-400/60 font-bold whitespace-nowrap shadow-lg"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)', color: '#fef08a' }}
              >
                اللب الداخلي (5400°C) ← اللب الخارجي ← تيارات الستار
              </div>
            </Html>
          )}
        </group>
      )}

      {/* The 10 Independent 3D Lithospheric Tectonic Plate Meshes */}
      {platesData.map((pd, idx) => {
        const isSelected = pd.spec.id === selectedPlateId;
        if (showInteriorCutaway && (pd.spec.id === 'african' || pd.spec.id === 'south_american')) {
          // Open window into Earth's deep core when Interior Cutaway is active
          return null;
        }

        const arrowEnd = pd.velocityStart
          .clone()
          .addScaledVector(pd.velocityDir, 0.25 + (pd.spec.speedCmPerYr / 10) * 0.42);

        return (
          <group
            key={pd.spec.id}
            ref={(el) => {
              plateGroupRefs.current[idx] = el;
            }}
          >
            {/* Outer Earth Surface Shell for this Plate */}
            <mesh
              geometry={pd.surfaceGeo}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlate(pd.spec.id);
              }}
              onPointerOver={() => setCursorPointer(true)}
              onPointerOut={() => setCursorPointer(false)}
            >
              <meshStandardMaterial
                map={earthTexture}
                color={showPlateTint ? pd.spec.accentHex : '#ffffff'}
                emissive={isSelected ? pd.spec.color : showPlateTint ? pd.spec.color : '#000000'}
                emissiveIntensity={isSelected ? 0.32 : showPlateTint ? 0.14 : 0}
                roughness={0.58}
                metalness={0.08}
              />
            </mesh>

            {/* Extruded 3D Solid Lithospheric Crust Side-Wall */}
            <mesh geometry={pd.wallGeo}>
              <meshStandardMaterial
                color={isSelected ? '#fbbf24' : '#78350f'}
                emissive={isSelected ? '#f59e0b' : '#b45309'}
                emissiveIntensity={0.45}
                roughness={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Plate Margin Fracture Highlight Wireframe (emerges on zoom-in) */}
            {isSplitVisible && pd.borderPositions.length > 0 && (
              <lineSegments>
                <bufferGeometry>
                  <bufferAttribute
                    attach="attributes-position"
                    count={pd.borderPositions.length / 3}
                    array={pd.borderPositions}
                    itemSize={3}
                  />
                </bufferGeometry>
                <lineBasicMaterial
                  color={isSelected ? '#fef08a' : pd.spec.accentHex}
                  transparent
                  opacity={isSelected ? 0.95 : 0.65}
                />
              </lineSegments>
            )}

            {/* Real Spherical Euler Velocity Vector Arrow (v = ω × r) */}
            {showVelocityVectors && isSplitVisible && (
              <group>
                <Line
                  points={[pd.velocityStart, arrowEnd]}
                  color={isSelected ? '#fef08a' : '#38bdf8'}
                  lineWidth={isSelected ? 3 : 2}
                />
                <mesh position={arrowEnd}>
                  <sphereGeometry args={[0.042, 10, 10]} />
                  <meshBasicMaterial color={isSelected ? '#fef08a' : '#38bdf8'} />
                </mesh>
              </group>
            )}

            {/* 3D Plate Name & Speed Badge when split or selected */}
            {showLabels && (isSelected || (isSplitVisible && pd.spec.id !== 'antarctic')) && (
              <GlobePlateBadge
                localPos={latLonToVec3(pd.spec.centerLat, pd.spec.centerLon, EARTH_RADIUS * 1.06)}
                isSelected={isSelected}
                accentHex={pd.spec.accentHex}
                label={`${pd.spec.nameAr.split('(')[0].trim()} (${pd.spec.speedCmPerYr} سم/س)`}
                onClick={() => onSelectPlate(pd.spec.id)}
              />
            )}
          </group>
        );
      })}

      {/* Classified Global Fault Boundary Arcs (Divergent, Subduction, Collision, Transform) */}
      {showBoundaryArcs &&
        !showInteriorCutaway &&
        boundaryPolylines.map((b) => (
          <Line
            key={b.id}
            points={b.pts3d}
            color={b.color}
            lineWidth={2.4}
            transparent
            opacity={isSplitVisible ? 0.92 : 0.42}
          />
        ))}

      {/* Subtle Orbital Cloud Layer (fades away automatically as you zoom in to split plates!) */}
      <mesh ref={cloudsRef}>
        <sphereGeometry args={[EARTH_RADIUS * 1.018, 48, 48]} />
        <meshStandardMaterial color="#f8fafc" transparent opacity={0.18} wireframe={false} depthWrite={false} />
      </mesh>

      {/* Rayleigh Blue Atmospheric Halo */}
      <mesh ref={atmosphereRef}>
        <sphereGeometry args={[EARTH_RADIUS * 1.075, 48, 48]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.12} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// Scene 2: Interactive 3D Tectonic Boundary Block Cross-Section
// -------------------------------------------------------------
function BoundaryCrossSection3D({
  boundaryKind,
  plateSpeedCmYr,
  slabDensityGcm3,
  faultFrictionPct,
  showLabels,
}: {
  boundaryKind: BoundaryKind;
  plateSpeedCmYr: number;
  slabDensityGcm3: number;
  faultFrictionPct: number;
  showLabels: boolean;
}) {
  const leftPlateRef = useRef<THREE.Group>(null);
  const rightPlateRef = useRef<THREE.Group>(null);
  const plumeGroupRef = useRef<THREE.Group>(null);
  const quakeRingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const speedNorm = plateSpeedCmYr / 6;
    const cycle = (t * 0.38 * speedNorm) % 1;

    if (leftPlateRef.current && rightPlateRef.current) {
      leftPlateRef.current.position.set(0, 0, 0);
      rightPlateRef.current.position.set(0, 0, 0);

      if (boundaryKind === 'divergent') {
        const spread = 0.25 + cycle * 0.85;
        leftPlateRef.current.position.x = -2.0 - spread * 0.45;
        rightPlateRef.current.position.x = 2.0 + spread * 0.45;
      } else if (boundaryKind === 'convergent_subduction') {
        leftPlateRef.current.position.x = -2.15 + cycle * 0.35;
        rightPlateRef.current.position.x = 2.05;
      } else if (boundaryKind === 'convergent_collision') {
        const squeeze = cycle * 0.38;
        leftPlateRef.current.position.x = -2.0 + squeeze;
        rightPlateRef.current.position.x = 2.0 - squeeze;
      } else {
        // Transform Elastic Rebound stick-slip!
        const stickFactor = faultFrictionPct / 100;
        const slip = stickFactor > 0.65 ? Math.floor(cycle * 3) / 3 : cycle;
        leftPlateRef.current.position.set(-1.55, 0, -0.7 + slip * 1.4);
        rightPlateRef.current.position.set(1.55, 0, 0.7 - slip * 1.4);
      }
    }

    if (plumeGroupRef.current) {
      plumeGroupRef.current.children.forEach((m, idx) => {
        m.position.y = -1.2 + (((t * 0.9 + idx * 0.28) % 1) * 2.1);
      });
    }

    if (quakeRingRef.current) {
      const pulse = (t * (0.8 + faultFrictionPct / 70)) % 1;
      const s = 0.3 + pulse * 2.4;
      quakeRingRef.current.scale.set(s, s, s);
      const mat = quakeRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.75 - pulse * 0.75);
    }
  });

  const subductsDeeply = slabDensityGcm3 >= 2.9;

  return (
    <group position={[0, -0.2, 0]}>
      {/* Underlying Convective Molten Asthenosphere Base Block */}
      <mesh position={[0, -1.35, 0]}>
        <boxGeometry args={[7.4, 1.5, 3.8]} />
        <meshStandardMaterial color="#7c2d12" emissive="#ea580c" emissiveIntensity={0.65} roughness={0.6} />
      </mesh>

      {/* Left Tectonic Plate Block */}
      <group ref={leftPlateRef} position={[-2.0, 0, 0]}>
        {/* Upper Mantle Lithosphere */}
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[3.0, 0.7, 3.7]} />
          <meshStandardMaterial color="#475569" roughness={0.65} />
        </mesh>
        {/* Top Crust (Oceanic dark basalt in subduction/divergent, Continental green-brown in collision/transform) */}
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry
            args={[
              3.0,
              boundaryKind === 'convergent_subduction' || boundaryKind === 'divergent' ? 0.34 : 0.52,
              3.7,
            ]}
          />
          <meshStandardMaterial
            color={
              boundaryKind === 'convergent_subduction' || boundaryKind === 'divergent'
                ? '#0f172a'
                : '#4d7c4f'
            }
            roughness={0.55}
          />
        </mesh>
        {/* Ocean Water Layer if oceanic */}
        {(boundaryKind === 'convergent_subduction' || boundaryKind === 'divergent') && (
          <mesh position={[0, 0.56, 0]}>
            <boxGeometry args={[3.0, 0.24, 3.7]} />
            <meshPhysicalMaterial color="#0284c7" transparent opacity={0.55} roughness={0.1} />
          </mesh>
        )}
      </group>

      {/* Descending Subducting Slab + Wadati-Benioff Earthquakes */}
      {boundaryKind === 'convergent_subduction' && (
        <group position={[-0.25, -0.55, 0]} rotation={[0, 0, subductsDeeply ? -0.62 : -0.28]}>
          <mesh>
            <boxGeometry args={[3.1, 0.42, 3.65]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          {/* Wadati-Benioff Seismic Foci (Shallow -> Intermediate -> Deep) */}
          {[-0.8, 0, 0.85].map((bx, i) => (
            <mesh key={i} position={[bx, 0.24, 0.8 - i * 0.7]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshBasicMaterial color={i === 0 ? '#fde047' : i === 1 ? '#fb923c' : '#f43f5e'} />
            </mesh>
          ))}
        </group>
      )}

      {/* Right Tectonic Plate Block */}
      <group ref={rightPlateRef} position={[2.0, 0, 0]}>
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[3.0, 0.7, 3.7]} />
          <meshStandardMaterial color="#475569" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <boxGeometry
            args={[
              3.0,
              boundaryKind === 'divergent' ? 0.34 : 0.62,
              3.7,
            ]}
          />
          <meshStandardMaterial
            color={boundaryKind === 'divergent' ? '#0f172a' : '#658c58'}
            roughness={0.58}
          />
        </mesh>

        {boundaryKind === 'divergent' && (
          <mesh position={[0, 0.58, 0]}>
            <boxGeometry args={[3.0, 0.24, 3.7]} />
            <meshPhysicalMaterial color="#0284c7" transparent opacity={0.55} roughness={0.1} />
          </mesh>
        )}

        {/* Volcanic Arc on Overriding Continental Plate in Subduction */}
        {boundaryKind === 'convergent_subduction' && subductsDeeply && (
          <group position={[-0.45, 0.95, 0]}>
            {[-0.9, 0.1, 1.0].map((vz, idx) => (
              <group key={idx} position={[0, 0, vz]}>
                <mesh>
                  <coneGeometry args={[0.45, 0.75, 16]} />
                  <meshStandardMaterial color="#57534e" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.38, 0]}>
                  <sphereGeometry args={[0.11, 10, 10]} />
                  <meshBasicMaterial color="#fb923c" />
                </mesh>
              </group>
            ))}
          </group>
        )}
      </group>

      {/* Rising Folded Himalayan Mountain Belt in Continental Collision */}
      {boundaryKind === 'convergent_collision' && (
        <group position={[0, 0.85, 0]}>
          {[-1.1, -0.35, 0.4, 1.15].map((mz, idx) => (
            <group key={idx} position={[(idx % 2 === 0 ? -0.15 : 0.15), 0, mz]}>
              <mesh>
                <coneGeometry args={[0.72, 1.25 + (plateSpeedCmYr / 15) * 0.45, 6]} />
                <meshStandardMaterial color="#78716c" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.45, 0]}>
                <coneGeometry args={[0.32, 0.5, 6]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
            </group>
          ))}
          {/* Thickened Continental Crustal Root */}
          <mesh position={[0, -1.3, 0]}>
            <boxGeometry args={[1.6, 0.85, 3.65]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
        </group>
      )}

      {/* Rising Magma Plumes at Divergent Rift or Subduction Arc */}
      {(boundaryKind === 'divergent' || (boundaryKind === 'convergent_subduction' && subductsDeeply)) && (
        <group ref={plumeGroupRef} position={[boundaryKind === 'divergent' ? 0 : 1.45, 0, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, -1 + i * 0.4, (i - 1.5) * 0.6]}>
              <sphereGeometry args={[0.14, 10, 10]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
          ))}
        </group>
      )}

      {/* Elastic Rebound Seismic Shockwave Ring */}
      <mesh
        ref={quakeRingRef}
        position={[0, 0.55, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.35, 0.48, 32]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {showLabels && (
        <Html position={[0, 2.2, 0]} center zIndexRange={[10, 0]}>
          <div
            dir="rtl"
            data-preserve-dark
            className="text-[11px] sm:text-xs px-3.5 py-1 rounded-full border border-emerald-500/50 whitespace-nowrap font-bold shadow-lg"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)', color: '#6ee7b7' }}
          >
            {boundaryKind === 'divergent' && `حدود متباعدة بنائية — توسع المحيط (${plateSpeedCmYr} سم/سنة)`}
            {boundaryKind === 'convergent_subduction' &&
              (subductsDeeply
                ? `اندساس محيطي-قاري (كثافة ${slabDensityGcm3} غ/سم³) ← خندق + زلازل بينيوف + قوس براكين`
                : `كثافة منخفضة (${slabDensityGcm3} غ/سم³) ← طفو عالٍ يمنع الغوص العميق وتولّد البراكين!`)}
            {boundaryKind === 'convergent_collision' && 'تصادم قاري-قاري — طي القشرة ورفع السلاسل الجبلية بلا براكين'}
            {boundaryKind === 'transform' && `صدع تحويلي انزلاقي — ارتداد مرن وزلازل ضحلة (احتكاك ${faultFrictionPct}%)`}
          </div>
        </Html>
      )}
    </group>
  );
}

// -------------------------------------------------------------
// Smooth Non-Fighting Camera & Zoom Controller
// -------------------------------------------------------------
function GlobeCameraController({
  sceneMode,
  activeHotspot,
  zoomCommand,
}: {
  sceneMode: 'globe' | 'boundary';
  activeHotspot: CameraHotspotPreset | null;
  zoomCommand?: { id: number; delta: number } | null;
}) {
  const controlsRef = useRef<any>(null);
  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(0, 2.2, 8.0));
  const goalTarget = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (sceneMode === 'boundary') {
      goalPos.current.set(0, 3.6, 8.2);
      goalTarget.current.set(0, -0.2, 0);
      animatingRef.current = true;
      return;
    }
    if (activeHotspot) {
      const p = latLonToVec3(activeHotspot.lat, activeHotspot.lon, activeHotspot.distance);
      goalPos.current.copy(p);
      goalTarget.current.set(0, 0, 0);
      animatingRef.current = true;
    }
  }, [sceneMode, activeHotspot]);

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return;
    const cam = controlsRef.current.object as THREE.Camera;
    const curLen = cam.position.length();
    const nextLen = THREE.MathUtils.clamp(curLen + zoomCommand.delta, 3.7, 11.5);
    goalPos.current.copy(cam.position).normalize().multiplyScalar(nextLen);
    goalTarget.current.set(0, 0, 0);
    animatingRef.current = true;
  }, [zoomCommand]);

  useFrame(({ camera }) => {
    const ctrl = controlsRef.current;
    if (!ctrl || !animatingRef.current) return;

    camera.position.lerp(goalPos.current, 0.09);
    ctrl.target.lerp(goalTarget.current, 0.09);
    ctrl.update();

    if (camera.position.distanceTo(goalPos.current) < 0.07) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={sceneMode === 'boundary'}
      enableZoom={true}
      enableDamping={true}
      dampingFactor={0.08}
      minDistance={sceneMode === 'globe' ? 3.65 : 4.2}
      maxDistance={13.5}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

// -------------------------------------------------------------
// Main Exported 3D Canvas Component
// -------------------------------------------------------------
export const PlateTectonicsGlobe3D: React.FC<PlateTectonicsGlobe3DProps> = (props) => {
  return (
    <div dir="ltr" className="w-full h-full relative overflow-hidden">
      <Canvas dpr={[1, 2]} camera={{ position: [1.6, 2.2, 7.8], fov: 44 }}>
        <color attach="background" args={['#020617']} />
        <ambientLight intensity={0.62} />
        <directionalLight position={[9, 10, 11]} intensity={1.35} />
        <directionalLight position={[-9, -5, -8]} intensity={0.42} color="#38bdf8" />

        {props.sceneMode === 'globe' ? (
          <SphericalTectonicEarth3D
            selectedPlateId={props.selectedPlateId}
            onSelectPlate={props.onSelectPlate}
            autoZoomSplit={props.autoZoomSplit}
            manualSplitPct={props.manualSplitPct}
            onEffectiveSplitChange={props.onEffectiveSplitChange}
            geologicalTimeMyr={props.geologicalTimeMyr}
            animateDrift={props.animateDrift}
            driftSpeedMultiplier={props.driftSpeedMultiplier}
            showVelocityVectors={props.showVelocityVectors}
            showBoundaryArcs={props.showBoundaryArcs}
            showPlateTint={props.showPlateTint}
            showLabels={props.showLabels}
            showInteriorCutaway={props.showInteriorCutaway}
          />
        ) : (
          <BoundaryCrossSection3D
            boundaryKind={props.boundaryKind}
            plateSpeedCmYr={props.plateSpeedCmYr}
            slabDensityGcm3={props.slabDensityGcm3}
            faultFrictionPct={props.faultFrictionPct}
            showLabels={props.showLabels}
          />
        )}

        <GlobeCameraController
          sceneMode={props.sceneMode}
          activeHotspot={props.activeHotspot}
          zoomCommand={props.zoomCommand}
        />
      </Canvas>
    </div>
  );
};

export default PlateTectonicsGlobe3D;
