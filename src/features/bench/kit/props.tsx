import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { glass, glow, liquid, makeLiquid, matte, metal, plastic, woodMat } from './materials';

type V3 = [number, number, number];
type GroupProps = ThreeElements['group'];

const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg);
/** A geometry made once per set of numbers and freed with the component. */
function useGeo<G extends THREE.BufferGeometry>(make: () => G, deps: unknown[]): G {
  const g = useMemo(make, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

/* ------------------------------------------------------------------ labels */

/** A name tag in the scene. Kept short; it never catches the pointer. */
export const Tag = ({ at, children, tone = 'plain', offset }: { at: V3; children: ReactNode; tone?: 'plain' | 'gold' | 'red' | 'blue' | 'green'; offset?: [number, number] }) => (
  <Html position={at} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
    <span dir="rtl" className={`bench-tag bench-tag-${tone}`} style={offset ? { transform: `translate(${offset[0]}px, ${offset[1]}px)` } : undefined}>{children}</span>
  </Html>
);

/** An arrow whose length and direction are read every frame (world units). */
export function Arrow({ from, vec, color, width = 0.035, min = 0.04 }: { from: () => THREE.Vector3; vec: () => THREE.Vector3; color: string; width?: number; min?: number }) {
  const g = useRef<THREE.Group>(null), shaft = useRef<THREE.Mesh>(null), head = useRef<THREE.Mesh>(null);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []), dir = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!g.current || !shaft.current || !head.current) return;
    const v = vec(), n = v.length();
    g.current.visible = n > min;
    if (n <= min) return;
    g.current.position.copy(from());
    g.current.quaternion.setFromUnitVectors(up, dir.copy(v).divideScalar(n));
    const h = Math.min(width * 5, n * 0.5);
    shaft.current.scale.set(1, n - h, 1); shaft.current.position.y = (n - h) / 2;
    head.current.scale.setScalar(h); head.current.position.y = n - h / 2;
  });
  const m = glow(color, 0.55);
  return (
    <group ref={g}>
      <mesh ref={shaft} material={m}><cylinderGeometry args={[width, width, 1, 12]} /></mesh>
      <mesh ref={head} material={m}><coneGeometry args={[0.46, 1, 20]} /></mesh>
    </group>
  );
}

/* --------------------------------------------------------------- glassware */

const GLASS_T = 0.02;
export const Beaker = ({ r = 0.55, h = 1.3, level, color = '#4a9fd6', opacity, children, ...p }: GroupProps & { r?: number; h?: number; level?: number; color?: string; opacity?: number; children?: ReactNode }) => {
  const wall = useGeo(() => lathe([[0, 0], [r - 0.06, 0], [r - 0.015, 0.02], [r, 0.07], [r, h - 0.04], [r + 0.05, h], [r + 0.03, h + 0.012], [r - GLASS_T, h - 0.05], [r - GLASS_T, 0.08], [r - 0.07, 0.035], [0, 0.03]]), [r, h]);
  const marks = useGeo(() => {
    const parts: number[] = [], idx: number[] = [];
    const n = 8;
    for (let i = 1; i <= n; i++) {
      const y = 0.1 + (h - 0.35) * (i / n), a = i % 2 ? 0.16 : 0.28, t = 0.006, b = parts.length / 3;
      for (let k = 0; k <= 6; k++) { const q = -a / 2 + (a * k) / 6; const x = Math.sin(q) * (r + 0.003), z = Math.cos(q) * (r + 0.003); parts.push(x, y - t, z, x, y + t, z); }
      for (let k = 0; k < 6; k++) { const o = b + k * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(parts, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, [r, h]);
  return (
    <group {...p}>
      {level ? <Fill r={r - GLASS_T - 0.004} y0={0.04} h={level} color={color} opacity={opacity} /> : null}
      {children}
      <mesh geometry={wall} material={glass()} castShadow renderOrder={4} />
      <mesh geometry={marks} renderOrder={5}><meshBasicMaterial color="#ffffff" transparent opacity={0.85} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

/** A body of liquid with a flat top. */
export const Fill = ({ r, y0 = 0, h, color = '#4a9fd6', opacity }: { r: number; y0?: number; h: number; color?: string; opacity?: number }) => (
  <group position={[0, y0, 0]}>
    <mesh position={[0, h / 2, 0]} material={liquid(color, opacity)} renderOrder={2}><cylinderGeometry args={[r, r * 0.985, h, 48, 1, false]} /></mesh>
  </group>
);

/** Conical flask; the liquid follows the cone. `tint` is read every frame for reactions that change colour. */
export function Flask({ r = 0.62, h = 1.35, neck = 0.17, level = 0.45, tint, children, ...p }: GroupProps & { r?: number; h?: number; neck?: number; level?: number; tint?: () => THREE.Color; children?: ReactNode }) {
  const bodyH = h * 0.68;
  const at = (y: number) => THREE.MathUtils.lerp(r, neck, THREE.MathUtils.clamp((y - 0.08) / (bodyH - 0.08), 0, 1));
  const wall = useGeo(() => lathe([[0, 0], [r - 0.08, 0], [r - 0.01, 0.03], [r, 0.08], [neck, bodyH], [neck, h - 0.03], [neck + 0.05, h], [neck + 0.02, h + 0.02], [neck - 0.015, h - 0.03], [neck - 0.015, bodyH], [r - 0.03, 0.09], [r - 0.09, 0.03], [0, 0.03]]), [r, h, neck]);
  const fill = useGeo(() => lathe([[0, 0.035], [r - 0.09, 0.035], [at(0.09) - 0.03, 0.09], [at(level) - 0.025, level], [0, level]]), [r, h, neck, level]);
  const mat = useMemo(() => makeLiquid('#dfeef2', 0.55), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => { if (tint) mat.color.copy(tint()); });
  return (
    <group {...p}>
      <mesh geometry={fill} material={mat} renderOrder={2} />
      {children}
      <mesh geometry={wall} material={glass()} castShadow renderOrder={4} />
    </group>
  );
}

/** Open tube of glass: test tubes, burettes, gas columns. */
export const Tube = ({ r = 0.12, h = 1.6, round = true, tint, ...p }: GroupProps & { r?: number; h?: number; round?: boolean; tint?: string }) => {
  const g = useGeo(() => {
    const pts: [number, number][] = [];
    if (round) for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push([Math.sin(a) * r, r - Math.cos(a) * r]); } else pts.push([r, 0]);
    pts.push([r, h - 0.02], [r + 0.025, h], [r - 0.012, h]);
    pts.push([r - 0.012, round ? r : 0.0]);
    return lathe(pts, 32);
  }, [r, h, round]);
  return <group {...p}><mesh geometry={g} material={glass(tint)} castShadow renderOrder={4} /></group>;
};

/* ---------------------------------------------------------- stands, supports */

export const Stand = ({ h = 3.4, arm = 1, armY = 2.6, base = true, children, ...p }: GroupProps & { h?: number; arm?: number; armY?: number; base?: boolean; children?: ReactNode }) => (
  <group {...p}>
    {base && <RoundedBox args={[1.1, 0.12, 0.75]} radius={0.04} position={[0.2, 0.06, 0]} castShadow receiveShadow material={plastic('#26333a', 0.5)} />}
    <mesh position={[0, h / 2 + 0.1, 0]} castShadow material={metal('#d5dadc', 0.2)}><cylinderGeometry args={[0.04, 0.04, h, 20]} /></mesh>
    {arm > 0 && (
      <group position={[0, armY, 0]}>
        <mesh castShadow material={metal('#9aa3a7', 0.35)}><boxGeometry args={[0.19, 0.2, 0.19]} /></mesh>
        <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]} material={plastic('#1f7a63', 0.5)}><cylinderGeometry args={[0.055, 0.055, 0.12, 6]} /></mesh>
        <mesh position={[arm / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={metal('#d5dadc', 0.2)}><cylinderGeometry args={[0.03, 0.03, arm, 16]} /></mesh>
      </group>
    )}
    {children}
  </group>
);

export const Slab = ({ size, color = '#26333a', wood, radius = 0.05, ...p }: GroupProps & { size: V3; color?: string; wood?: boolean; radius?: number }) => (
  <group {...p}><RoundedBox args={size} radius={Math.min(radius, Math.min(...size) * 0.45)} smoothness={3} castShadow receiveShadow material={wood ? woodMat() : plastic(color, 0.5)} /></group>
);

/** A ruler lying along +x, zero at its left end. `per` world units is one numbered mark. */
export function Ruler({ length = 6, per = 1, unit = '', from = 0, step = 1, digits = 0, depth = 0.34, ...p }: GroupProps & { length?: number; per?: number; unit?: string; from?: number; step?: number; digits?: number; depth?: number }) {
  const tex = useMemo(() => {
    const px = 160, c = document.createElement('canvas'); c.width = Math.min(4096, Math.round(length * px)); c.height = Math.round(depth * px * 1.2);
    const k = c.width / length, g = c.getContext('2d')!;
    g.fillStyle = '#f0d98a'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#2a2415'; g.font = `600 ${Math.round(c.height * 0.36)}px Cairo, sans-serif`; g.textAlign = 'center'; g.direction = 'ltr';
    const n = Math.round(length / per);
    for (let i = 0; i <= n * 10; i++) {
      const x = (i * per / 10) * k, tall = i % 10 === 0 ? 0.42 : i % 5 === 0 ? 0.3 : 0.18;
      g.fillRect(x - 1, 0, 2, c.height * tall);
      if (i % 10 === 0 && i > 0 && i < n * 10) g.fillText((from + (i / 10) * step).toFixed(digits) + (i === 10 && unit ? ` ${unit}` : ''), x, c.height * 0.86);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [length, per, unit, from, step, digits, depth]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group {...p}>
      <mesh position={[length / 2, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.05, depth]} />
        {[0, 1, 2, 3, 4, 5].map((i) => i === 2
          ? <meshStandardMaterial key={i} attach={`material-${i}`} map={tex} roughness={0.5} />
          : <meshStandardMaterial key={i} attach={`material-${i}`} color="#d9bf6a" roughness={0.6} />)}
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------- instruments */

/** A screen that shows live text: the reading is on the instrument itself. */
export function Screen({ lines, w = 1, h = 0.42, every = 0.15, ink = '#0f2a20', paper = '#b9d3bd', ...p }: GroupProps & { lines: () => string[]; w?: number; h?: number; every?: number; ink?: string; paper?: string }) {
  const { tex, ctx, c } = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round((512 * h) / w);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return { tex: t, ctx: cv.getContext('2d')!, c: cv };
  }, [w, h]);
  useEffect(() => () => tex.dispose(), [tex]);
  const last = useRef({ t: 1, s: '' });
  useFrame((_, dt) => {
    last.current.t += dt;
    if (last.current.t < every) return;
    last.current.t = 0;
    const l = lines(), key = l.join('|');
    if (key === last.current.s) return;
    last.current.s = key;
    ctx.fillStyle = paper; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
    const main = l[0] ?? '', sub = l[1];
    let size = c.height * (sub ? 0.56 : 0.7);
    ctx.font = `700 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
    const wide = ctx.measureText(main).width; if (wide > c.width * 0.9) size *= (c.width * 0.9) / wide;
    ctx.font = `700 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillText(main, c.width / 2, c.height * (sub ? 0.38 : 0.53));
    if (sub) { ctx.direction = 'rtl'; ctx.font = `600 ${c.height * 0.2}px Cairo, sans-serif`; ctx.fillText(sub, c.width / 2, c.height * 0.82); }
    tex.needsUpdate = true;
  });
  return <group {...p}><mesh><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.28} roughness={0.35} /></mesh></group>;
}

/** Bench meter: sloped front, screen, two sockets. The sockets are at (±0.3, 0.16, 0.36). */
export const Meter = ({ lines, color = '#e0a526', w = 1.5, knob = true, ...p }: GroupProps & { lines: () => string[]; color?: string; w?: number; knob?: boolean }) => (
  <group {...p}>
    <RoundedBox args={[w, 1.0, 0.62]} radius={0.08} smoothness={4} position={[0, 0.5, 0]} castShadow receiveShadow material={plastic(color, 0.42)} />
    <RoundedBox args={[w - 0.16, 0.84, 0.03]} radius={0.012} position={[0, 0.5, 0.31]} material={plastic('#222b2f', 0.5)} />
    <Screen lines={lines} w={w - 0.32} h={0.42} position={[0, 0.66, 0.329]} />
    {knob && <mesh position={[0, 0.27, 0.35]} rotation={[Math.PI / 2, 0, 0]} material={plastic('#3b464b', 0.4)}><cylinderGeometry args={[0.09, 0.1, 0.07, 28]} /></mesh>}
    {[-0.3, 0.3].map((x, i) => (
      <mesh key={x} position={[x, 0.2, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={plastic(i ? '#c43a33' : '#1d2427', 0.35)}><cylinderGeometry args={[0.055, 0.055, 0.07, 20]} /></mesh>
    ))}
  </group>
);

/** Cable through the given points, sagging naturally between them. */
export function Cable({ points, color = '#c43a33', r = 0.028 }: { points: V3[]; color?: string; r?: number }) {
  const key = JSON.stringify(points);
  const g = useGeo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.4), Math.max(24, points.length * 14), r, 10), [key, r]);
  return <mesh geometry={g} castShadow material={plastic(color, 0.45)} />;
}

export const Clip = ({ color = '#c43a33', ...p }: GroupProps & { color?: string }) => (
  <group {...p}>
    <mesh position={[0, 0.12, 0]} material={plastic(color, 0.4)} castShadow><cylinderGeometry args={[0.05, 0.035, 0.24, 14]} /></mesh>
    <mesh position={[0, -0.03, 0]} material={metal('#c7ccd0', 0.3)} castShadow><boxGeometry args={[0.05, 0.12, 0.08]} /></mesh>
  </group>
);

/** Filament lamp. `power` is 0…1 of its rating. */
export function Bulb({ power, ...p }: GroupProps & { power: () => number }) {
  const fil = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a3a2a', emissive: '#ffb347', emissiveIntensity: 0 }), []);
  const halo = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), []);
  useEffect(() => () => { fil.dispose(); halo.dispose(); }, [fil, halo]);
  const light = useRef<THREE.PointLight>(null);
  const coil = useGeo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) { const a = i / 60; pts.push(new THREE.Vector3((a - 0.5) * 0.22, 0.42 + Math.sin(a * Math.PI) * 0.05 + Math.sin(a * 50) * 0.014, Math.cos(a * 50) * 0.014)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.006, 5);
  }, []);
  const envelope = useGeo(() => lathe([[0.13, 0.2], [0.15, 0.27], [0.24, 0.4], [0.25, 0.48], [0.2, 0.62], [0.1, 0.69], [0, 0.71]]), []);
  useFrame(() => {
    const k = Math.max(0, Math.min(1.4, power()));
    fil.emissiveIntensity = k * 9; halo.opacity = Math.min(0.5, k * 0.4);
    if (light.current) light.current.intensity = k * 5;
  });
  return (
    <group {...p}>
      <mesh position={[0, 0.06, 0]} material={plastic('#26333a', 0.45)} castShadow><cylinderGeometry args={[0.26, 0.3, 0.12, 32]} /></mesh>
      <mesh position={[0, 0.18, 0]} material={metal('#c9a75a', 0.32)} castShadow><cylinderGeometry args={[0.13, 0.13, 0.14, 28]} /></mesh>
      {[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 0.33, 0]} material={metal('#aab0b3', 0.3)}><cylinderGeometry args={[0.007, 0.007, 0.2, 6]} /></mesh>)}
      <mesh geometry={coil} material={fil} />
      <mesh position={[0, 0.46, 0]} material={halo}><sphereGeometry args={[0.2, 20, 14]} /></mesh>
      <mesh geometry={envelope} material={glass('#f7faf5', 0.07)} renderOrder={4} />
      <pointLight ref={light} position={[0, 0.46, 0]} color="#ffbe72" distance={5} decay={2} />
    </group>
  );
}

/** Lamp or laser body pointing along +x. */
export const Projector = ({ color = '#26333a', len = 1.1, r = 0.2, foot = 0.6, ...p }: GroupProps & { color?: string; len?: number; r?: number; foot?: number }) => (
  <group {...p}>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[-len / 2, 0, 0]} castShadow material={plastic(color, 0.4)}><cylinderGeometry args={[r, r, len, 36]} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[0.02, 0, 0]} castShadow material={metal('#aeb6ba', 0.25)}><cylinderGeometry args={[r * 0.72, r * 0.95, 0.1, 36]} /></mesh>
    {foot > 0 && <>
      <mesh position={[-len / 2, -r - foot / 2, 0]} castShadow material={metal('#c7ccd0', 0.25)}><cylinderGeometry args={[0.05, 0.05, foot, 18]} /></mesh>
      <mesh position={[-len / 2, -r - foot + 0.04, 0]} castShadow material={plastic('#1d2629', 0.5)}><cylinderGeometry args={[0.3, 0.34, 0.08, 32]} /></mesh>
    </>}
  </group>
);

/** Thermometer standing at its bulb; `level` 0…1. */
export function Thermometer({ level, h = 1.8, ...p }: GroupProps & { level: () => number; h?: number }) {
  const col = useRef<THREE.Mesh>(null);
  useFrame(() => { if (col.current) { const k = Math.max(0.02, Math.min(1, level())); col.current.scale.y = k; col.current.position.y = 0.08 + ((h - 0.25) * k) / 2; } });
  const red = matte('#c8322b', 0.35);
  return (
    <group {...p}>
      <mesh position={[0, 0.05, 0]} material={red}><sphereGeometry args={[0.062, 20, 14]} /></mesh>
      <mesh ref={col} material={red}><cylinderGeometry args={[0.018, 0.018, h - 0.25, 10]} /></mesh>
      <mesh position={[0, h / 2, 0]} material={glass('#ffffff', 0.12)} renderOrder={4}><capsuleGeometry args={[0.065, h - 0.1, 6, 18]} /></mesh>
    </group>
  );
}

/** Many small bodies in one draw call. `place` fills position, radius (0 hides it) and colour each frame. */
export function Swarm({ count, r = 0.05, material, place, detail = 12, geometry, shadow }: {
  count: number; r?: number; material: THREE.Material; detail?: number; geometry?: THREE.BufferGeometry; shadow?: boolean;
  place: (i: number, o: THREE.Object3D, c: THREE.Color) => void;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), []);
  const own = useGeo(() => new THREE.SphereGeometry(r, detail, Math.max(6, Math.round(detail * 0.7))), [r, detail]);
  useFrame(() => {
    const m = ref.current; if (!m) return;
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); c.set('#ffffff');
      place(i, o, c); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c);
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh key={count} ref={ref} args={[geometry ?? own, material, count]} frustumCulled={false} castShadow={shadow} />;
}

/** A line rewritten every frame from `fill`, which returns how many points it wrote. */
export function LiveLine({ max, fill, color, width = 1, opacity = 1, dashed }: { max: number; fill: (a: Float32Array) => number; color: string; width?: number; opacity?: number; dashed?: boolean }) {
  const g = useMemo(() => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage)); return q; }, [max]);
  const line = useMemo(() => {
    const m = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity }) : new THREE.LineBasicMaterial({ color, linewidth: width, transparent: opacity < 1, opacity });
    const l = new THREE.Line(g, m); l.frustumCulled = false; return l;
  }, [g, color, width, opacity, dashed]);
  useEffect(() => () => { g.dispose(); (line.material as THREE.Material).dispose(); }, [g, line]);
  useFrame(() => {
    const at = g.attributes.position as THREE.BufferAttribute, n = fill(at.array as Float32Array);
    g.setDrawRange(0, n); at.needsUpdate = true;
    if (dashed && n > 1) line.computeLineDistances();
  });
  return <primitive object={line} />;
}

/** A ribbon-thick path (a real tube is too costly to rebuild each frame): flat strip facing the camera. */
export function LiveRibbon({ max, fill, color, width = 0.05, opacity = 1, additive }: { max: number; fill: (a: Float32Array) => number; color: string | (() => THREE.ColorRepresentation); width?: number; opacity?: number; additive?: boolean }) {
  const pts = useMemo(() => new Float32Array(max * 3), [max]);
  const { g, m } = useMemo(() => {
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const ix: number[] = []; for (let i = 0; i < max - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    q.setIndex(ix);
    const mt = new THREE.MeshBasicMaterial({ color: typeof color === 'string' ? color : '#ffffff', side: THREE.DoubleSide, transparent: opacity < 1 || !!additive, opacity, depthWrite: opacity >= 1 && !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
    return { g: q, m: mt };
  }, [max, opacity, additive]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { g.dispose(); m.dispose(); }, [g, m]);
  const t = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), e: new THREE.Vector3(), s: new THREE.Vector3() }), []);
  useFrame(({ camera }) => {
    const n = fill(pts), out = (g.attributes.position as THREE.BufferAttribute).array as Float32Array;
    m.color.set(typeof color === 'string' ? color : color());
    for (let i = 0; i < n; i++) {
      const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1);
      t.a.fromArray(pts, p * 3); t.b.fromArray(pts, q * 3); t.d.subVectors(t.b, t.a);
      t.a.fromArray(pts, i * 3); t.e.subVectors(camera.position, t.a); t.s.crossVectors(t.d, t.e);
      const l = t.s.length(); if (l > 1e-9) t.s.multiplyScalar(width / 2 / l);
      out[i * 6] = t.a.x + t.s.x; out[i * 6 + 1] = t.a.y + t.s.y; out[i * 6 + 2] = t.a.z + t.s.z;
      out[i * 6 + 3] = t.a.x - t.s.x; out[i * 6 + 4] = t.a.y - t.s.y; out[i * 6 + 5] = t.a.z - t.s.z;
    }
    g.setDrawRange(0, Math.max(0, n - 1) * 6);
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });
  return <mesh geometry={g} material={m} frustumCulled={false} renderOrder={3} />;
}
export { useGeo, lathe };

/** A display whose picture is drawn by the experiment: scopes, patient monitors, camera views. */
export function Panel({ draw, w = 2, h = 1.2, px = 640, every = 0.05, frame = true, ...p }: GroupProps & { draw: (g: CanvasRenderingContext2D, W: number, H: number) => void; w?: number; h?: number; px?: number; every?: number; frame?: boolean }) {
  const { tex, g, c } = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round((px * h) / w);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return { tex: t, g: cv.getContext('2d')!, c: cv };
  }, [w, h, px]);
  useEffect(() => () => tex.dispose(), [tex]);
  const acc = useRef(9);
  useFrame((_, dt) => { acc.current += dt; if (acc.current < every) return; acc.current = 0; draw(g, c.width, c.height); tex.needsUpdate = true; });
  return (
    <group {...p}>
      {frame && <RoundedBox args={[w + 0.18, h + 0.18, 0.16]} radius={0.06} smoothness={4} position={[0, 0, -0.09]} castShadow material={plastic('#e4e6e2', 0.45)} />}
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

/** Liquid whose height and colour change while the experiment runs. */
export function Pool({ r, y0 = 0.035, h, tint, opacity = 0.62, ...p }: GroupProps & { r: number; y0?: number; h: () => number; tint: (c: THREE.Color) => void; opacity?: number }) {
  const m = useMemo(() => makeLiquid('#ffffff', opacity), [opacity]), ref = useRef<THREE.Mesh>(null);
  useFrame(() => { if (!ref.current) return; const k = Math.max(0.001, h()); ref.current.visible = k > 0.004; ref.current.scale.y = k; ref.current.position.y = y0 + k / 2; tint(m.color); });
  return <group {...p}><mesh ref={ref} material={m} renderOrder={2}><cylinderGeometry args={[r, r * 0.985, 1, 48]} /></mesh></group>;
}
