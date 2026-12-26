import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab } from '../kit/types';
import type { Sim } from '../kit/sim';
import { StageQuality } from '../kit/Stage';
import { Panel, Swarm, Tag } from '../kit/props';
import { matte, tissue } from '../kit/materials';
import { ball, bar, bumps, egg, mesh, path, smax, smin, type Sdf } from '../kit/blob';
import { beat, ecg, makeHeart, type Heart, type HeartSettings } from '../models/heart';

/* ------------------------------------------------------------------ anatomy
 * Seen from the front, as in an atlas: the viewer's right is the patient's left. */
const rot = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
const TILT = 0.62;
const lv: Sdf = (x, y, z) => { const [u, w] = rot(x - 0.3, y + 0.42, TILT); return smin(egg(u, w, z + 0.12, 0.66, 1.12, 0.68), ball(u, w + 0.78, z + 0.08, 0.36), 0.35); };
const rv: Sdf = (x, y, z) => { const [u, w] = rot(x + 0.16, y + 0.34, TILT * 0.8); return egg(u, w, z - 0.3, 0.68, 0.95, 0.5); };
const ra: Sdf = (x, y, z) => smin(egg(x + 0.82, y - 0.5, z - 0.02, 0.46, 0.6, 0.48), egg(x + 0.52, y - 0.88, z - 0.4, 0.34, 0.2, 0.2), 0.2);
const la: Sdf = (x, y, z) => smin(egg(x - 0.2, y - 0.62, z + 0.52, 0.66, 0.44, 0.42), egg(x - 0.78, y - 0.66, z - 0.06, 0.22, 0.28, 0.22), 0.2);
const AORTA = [[0.02, 0.42, 0.04], [-0.14, 0.9, 0.1], [-0.18, 1.35, 0.04], [0.0, 1.72, -0.12], [0.34, 1.82, -0.36], [0.62, 1.6, -0.62], [0.68, 1.1, -0.78], [0.66, 0.4, -0.86], [0.6, -0.6, -0.86], [0.56, -1.5, -0.8]];
const PULM = [[-0.02, 0.3, 0.52], [0.16, 0.82, 0.44], [0.3, 1.18, 0.16], [0.34, 1.3, -0.14]];
const PBR = [[-0.75, 1.22, -0.36], [0.34, 1.3, -0.16], [1.12, 1.3, -0.34]];
const BRANCH = [[[-0.1, 1.68, -0.06], [-0.32, 2.14, -0.02]], [[0.1, 1.82, -0.2], [0.08, 2.26, -0.16]], [[0.34, 1.86, -0.38], [0.44, 2.26, -0.34]]];
const SVC = [[-0.72, 2.1, -0.06], [-0.74, 1.4, -0.04], [-0.8, 0.7, 0]], IVC = [[-0.7, 0.1, -0.1], [-0.68, -0.5, -0.22], [-0.66, -1.4, -0.3]];
const PV = [[[0.6, 0.72, -0.62], [1.2, 0.86, -0.7]], [[0.6, 0.5, -0.62], [1.2, 0.46, -0.7]], [[-0.2, 0.7, -0.68], [-0.86, 0.82, -0.72]], [[-0.2, 0.5, -0.68], [-0.86, 0.44, -0.72]]];
const aorta: Sdf = (x, y, z) => { let d = path(x, y, z, AORTA, 0.215); for (const [a, b] of BRANCH) d = smin(d, bar(x, y, z, a, b, 0.09, 0.075), 0.1); return d; };
const pulm: Sdf = (x, y, z) => smin(path(x, y, z, PULM, 0.215), path(x, y, z, PBR, 0.14), 0.14);
const veins: Sdf = (x, y, z) => Math.min(path(x, y, z, SVC, 0.17), path(x, y, z, IVC, 0.185));
const pveins: Sdf = (x, y, z) => { let d = 1e9; for (const [a, b] of PV) d = Math.min(d, bar(x, y, z, a, b, 0.1)); return d; };

const outer: Sdf = (x, y, z) => {
  let d = smin(lv(x, y, z), rv(x, y, z), 0.16);
  d = smin(d, ra(x, y, z), 0.09); d = smin(d, la(x, y, z), 0.09);
  d = smin(d, aorta(x, y, z), 0.06); d = smin(d, pulm(x, y, z), 0.09);
  d = smin(d, veins(x, y, z), 0.12); d = smin(d, pveins(x, y, z), 0.1);
  return d - 0.006 * bumps(x, y, z, 7);
};
const cavLV: Sdf = (x, y, z) => { const [u, w] = rot(x - 0.3, y + 0.36, TILT); return egg(u, w, z + 0.12, 0.38, 0.86, 0.42); };
const cavRV: Sdf = (x, y, z) => { const [u, w] = rot(x + 0.36, y + 0.34, TILT * 0.8); return smax(egg(u, w, z - 0.24, 0.5, 0.82, 0.42), -(lv(x, y, z) - 0.03), 0.06); };
const hollow: Sdf = (x, y, z) => {
  let d = Math.min(cavLV(x, y, z), cavRV(x, y, z), ra(x, y, z) + 0.09, la(x, y, z) + 0.09, aorta(x, y, z) + 0.07, pulm(x, y, z) + 0.065, veins(x, y, z) + 0.055, pveins(x, y, z) + 0.05);
  d = smin(d, bar(x, y, z, [-0.7, 0.2, 0.05], [-0.5, -0.1, 0.12], 0.2), 0.08); // tricuspid
  d = smin(d, bar(x, y, z, [0.26, 0.42, -0.36], [0.36, 0.02, -0.2], 0.19), 0.08); // mitral
  d = smin(d, bar(x, y, z, [0.04, 0.55, 0.02], [0.16, 0.16, -0.06], 0.15), 0.06); // aortic outlet
  return d;
};
/** The slice leans, so it opens both ventricles although the right one lies further forward. */
const cutAt = (x: number) => 0.1 - 0.26 * x;
const cutaway: Sdf = (x, y, z) => Math.max(smax(outer(x, y, z), -hollow(x, y, z), 0.03), (z - cutAt(x)) * 0.96);

const mix = (a: THREE.Color, b: string, k: number) => a.lerp(TMP.set(b), Math.max(0, Math.min(1, k)));
const TMP = new THREE.Color();
const paint = (inside: boolean) => (x: number, y: number, z: number, c: THREE.Color) => {
  const vent = Math.min(lv(x, y, z), rv(x, y, z)), atr = Math.min(ra(x, y, z), la(x, y, z)), ao = aorta(x, y, z), pa = pulm(x, y, z), ve = veins(x, y, z), pv = pveins(x, y, z);
  const m = Math.min(vent, atr, ao, pa, ve, pv), n = 0.5 + 0.5 * bumps(x + 3, y, z, 5);
  if (m === vent) c.set('#a2312b'); else if (m === atr) c.set('#b04a40'); else if (m === ao) c.set('#d0524a'); else if (m === pa) c.set('#5d79b4'); else if (m === ve) c.set('#4c69a8'); else c.set('#cf6a5c');
  if (!inside) {
    // fat follows the groove between the chambers and the coronary arteries
    const groove = Math.abs(vent - atr), front = Math.abs(lv(x, y, z) - rv(x, y, z));
    if (m === vent || m === atr) { mix(c, '#e0b368', (1 - groove / 0.17) * (0.45 + 0.55 * n)); if (y < 0.35) mix(c, '#dba65f', (1 - front / 0.09) * 0.75 * n); }
    mix(c, '#6e1c1a', (1 - n) * 0.25);
    return;
  }
  const cut = z > cutAt(x) - 0.06;
  if (cut && outer(x, y, z) < -0.02) c.set('#c9615a'); // sliced wall
  else if (outer(x, y, z) < -0.03) { const right = Math.min(cavRV(x, y, z), ra(x, y, z), pa, ve) < Math.min(cavLV(x, y, z), la(x, y, z), ao, pv); c.set(right ? '#6b2f49' : '#8d211f'); }
  mix(c, '#541414', (1 - n) * 0.22);
};

/** Vertices know which chamber they belong to, so one shader can squeeze atria and ventricles in turn. */
function weights(g: THREE.BufferGeometry) {
  const p = g.attributes.position, w = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = Math.min(lv(x, y, z), rv(x, y, z)), a = Math.min(ra(x, y, z), la(x, y, z));
    const k = THREE.MathUtils.smoothstep(a - v, -0.12, 0.2) * THREE.MathUtils.smoothstep(0.62 - y, 0, 0.45);
    w[i * 2] = k; w[i * 2 + 1] = (1 - k) * THREE.MathUtils.smoothstep(0.22 - a, 0, 0.2);
  }
  g.setAttribute('aW', new THREE.BufferAttribute(w, 2));
  return g;
}
const uniforms = { uV: { value: 0 }, uA: { value: 0 } };
const SQUEEZE = `
  vec3 cV = vec3(0.12, -0.35, 0.05), cA = vec3(-0.3, 0.6, -0.2);
  vec3 dV = position - cV; float tw = uV * aW.x * (0.35 - position.y) * 0.16;
  dV.xz = mat2(cos(tw), -sin(tw), sin(tw), cos(tw)) * dV.xz;
  transformed = mix(position, cV + dV * vec3(1.0 - 0.2 * uV, 1.0 - 0.1 * uV, 1.0 - 0.2 * uV), aW.x);
  transformed = mix(transformed, cA + (transformed - cA) * (1.0 - 0.13 * uA), aW.y);`;
const beating = (m: THREE.Material) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = `attribute vec2 aW; uniform float uV; uniform float uA;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${SQUEEZE}`)}`;
  };
  return m;
};

/** Coronary arteries: guide points pressed onto the surface, then swept into tubes. */
function coronaries(): THREE.BufferGeometry[] {
  const press = (p: number[]) => { const q = [...p], e = 0.01; for (let k = 0; k < 14; k++) { const d = outer(q[0], q[1], q[2]); const g = [0, 1, 2].map((i) => { const a = [...q], b = [...q]; a[i] += e; b[i] -= e; return outer(a[0], a[1], a[2]) - outer(b[0], b[1], b[2]); }), l = Math.hypot(...g) || 1; for (let i = 0; i < 3; i++) q[i] -= (g[i] / l) * (d - 0.01) * 0.9; } return new THREE.Vector3(...(q as [number, number, number])); };
  const lines: [number[][], number][] = [
    [[[0.32, 0.5, 0.75], [0.4, 0.2, 0.8], [0.42, -0.15, 0.8], [0.52, -0.55, 0.75], [0.72, -0.95, 0.6], [0.86, -1.22, 0.35]], 0.036],
    [[[0.42, 0.1, 0.8], [0.72, -0.15, 0.6], [0.98, -0.5, 0.35]], 0.024], [[[0.46, -0.35, 0.8], [0.78, -0.55, 0.6], [1.0, -0.85, 0.3]], 0.022],
    [[[0.32, 0.5, 0.7], [0.72, 0.36, 0.45], [0.98, 0.12, 0], [0.96, -0.1, -0.4]], 0.03], [[[0.9, 0.2, 0.2], [1.06, -0.2, 0.05], [1.12, -0.6, 0]], 0.022],
    [[[-0.2, 0.52, 0.8], [-0.5, 0.2, 0.8], [-0.78, -0.12, 0.65], [-0.82, -0.5, 0.4], [-0.6, -0.85, 0.1]], 0.036],
    [[[-0.72, -0.05, 0.7], [-0.4, -0.35, 0.95], [-0.1, -0.6, 0.95]], 0.021], [[[-0.82, -0.4, 0.5], [-0.42, -0.72, 0.75], [0.05, -0.95, 0.7]], 0.023],
    [[[0.5, -0.5, 0.8], [0.25, -0.68, 0.85], [0.1, -0.8, 0.85]], 0.017],
  ];
  return lines.map(([p, r]) => {
    const c0 = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...(q as [number, number, number]))));
    return weights(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c0.getPoints(22).map((q) => press(q.toArray()))), 60, r, 8));
  });
}

let built: { whole: THREE.BufferGeometry; cut: THREE.BufferGeometry; vessels: THREE.BufferGeometry[] } | null = null;
const build = () => {
  if (built) return built;
  const n = StageQuality.current === 'low' ? 60 : 96, box = { min: [-1.35, -1.75, -1.25] as [number, number, number], max: [1.4, 2.4, 1.05] as [number, number, number] };
  built = { whole: weights(mesh(outer, box, n, paint(false))), cut: weights(mesh(cutaway, box, Math.round(n * 1.45), paint(true))), vessels: coronaries() };
  return built;
};

/* --------------------------------------------------------------- blood */
const curve = (p: number[][]) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...(q as [number, number, number]))));
const RIGHT = curve([[-0.72, 2.1, -0.06], [-0.76, 1.3, -0.04], [-0.82, 0.6, 0], [-0.6, 0.05, 0.08], [-0.42, -0.62, 0.14], [-0.3, -0.3, 0.2], [-0.04, 0.3, 0.4], [0.16, 0.85, 0.36], [0.32, 1.28, 0], [0.7, 1.3, -0.24], [1.15, 1.3, -0.34]]);
const LEFT = curve([[1.2, 0.8, -0.7], [0.6, 0.66, -0.6], [0.24, 0.5, -0.4], [0.42, -0.1, -0.16], [0.66, -0.9, -0.1], [0.4, -0.4, -0.08], [0.06, 0.5, 0.02], [-0.16, 1.2, 0.06], [0.0, 1.72, -0.12], [0.5, 1.72, -0.5], [0.68, 1.0, -0.8], [0.6, -0.6, -0.86], [0.56, -1.5, -0.8]]);
function Blood({ sim }: { sim: Sim<S> }) {
  const n = 150, v = useMemo(() => new THREE.Vector3(), []);
  const seed = useMemo(() => Array.from({ length: n * 2 }, (_, i) => [(i * 0.618) % 1, Math.sin(i * 12.9) * 0.07, Math.cos(i * 7.7) * 0.07]), []);
  const place = (c: THREE.CatmullRomCurve3, col: string, from: number, open: number, shut: number) => (i: number, o: THREE.Object3D, cc: THREE.Color) => {
    const q = seed[i + from];
    // blood waits at a closed valve: progress is squeezed towards it, then released
    let f = (q[0] + sim.s.moved * 0.16) % 1;
    const gate = sim.s.e > 0.12 ? shut : open; if (f < gate && f > gate - 0.06) f = gate - 0.06 + (f - gate + 0.06) * 0.2;
    c.getPoint(f, v); o.position.set(v.x + q[1], v.y + q[2], v.z + q[1] * 0.4); cc.set(col);
    const p = o.position; o.scale.setScalar(p.z > cutAt(p.x) + 0.12 || (f > 0.05 && f < 0.93 && hollow(p.x, p.y, p.z) > 0.01) ? 0 : 1);
  };
  const m = matte('#ffffff', 0.4);
  return <>
    <Swarm count={n} r={0.032} detail={8} material={m} place={place(RIGHT, '#5f8fe8', 0, 0.62, 0.3)} />
    <Swarm count={n} r={0.032} detail={8} material={m} place={place(LEFT, '#ff5a4d', n, 0.5, 0.24)} />
  </>;
}

const cusp = (r: number) => { const q = new THREE.Shape(); q.moveTo(-r * 0.86, -r * 0.5); q.quadraticCurveTo(-r * 0.5, r * 0.5, 0, r * 0.52); q.quadraticCurveTo(r * 0.5, r * 0.5, r * 0.86, -r * 0.5); q.closePath(); return q; };
/** Valve leaflets: they swing as pressure on the two sides changes. */
function Valve({ at, dir, r, open }: { at: [number, number, number]; dir: [number, number, number]; r: number; open: () => boolean }) {
  const k = useRef(0), parts = useRef<THREE.Group>(null);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...dir).normalize()), [dir]);
  useFrame((_, dt) => { k.current += ((open() ? 1 : 0) - k.current) * Math.min(1, dt * 22); parts.current?.children.forEach((c) => { (c as THREE.Group).children[0].rotation.x = 0.12 + k.current * 1.15; }); });
  const m = matte('#f0d9c4', 0.5);
  return <group position={at} quaternion={q} ref={parts}>{[0, 1, 2].map((i) => <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}><group position={[0, 0, r]}><mesh position={[0, 0, -r * 0.5]} rotation={[-Math.PI / 2, 0, 0]} material={m}><shapeGeometry args={[cusp(r)]} /></mesh></group></group>)}</group>;
}

interface S extends Heart { moved: number }
const set = (v: Record<string, unknown>): HeartSettings => ({ hr: v.hr as number, squeeze: v.squeeze as number, filling: v.filling as number, resistance: v.resistance as number, stenosis: v.stenosis as number });

function monitor(sim: Sim<S>) {
  const N = 420, e = new Float32Array(N), p = new Float32Array(N); let head = 0, last = -1;
  return (g: CanvasRenderingContext2D, W: number, H: number) => {
    const s = sim.s, step = last < 0 ? 1 : Math.min(40, Math.max(0, Math.round((sim.t - last) * 110))); last = sim.t;
    for (let i = 0; i < step; i++) { const f = s.phase - ((step - 1 - i) / 110) * (sim.num('hr') / 60); e[head % N] = ecg(((f % 1) + 1) % 1); p[head % N] = s.Pao; head++; }
    g.fillStyle = '#071013'; g.fillRect(0, 0, W, H);
    const wave = (a: Float32Array, col: string, y0: number, h: number, lo: number, hi: number) => {
      g.strokeStyle = col; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); const at = head % N;
      for (let i = 0; i < N; i++) { const gap = (i - at + N) % N; const x = (i / N) * W * 0.7, y = y0 + h - ((a[i] - lo) / (hi - lo)) * h; if (gap < 14 || i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    };
    wave(e, '#4be38a', H * 0.08, H * 0.38, -0.4, 1.2); wave(p, '#ff6b5e', H * 0.56, H * 0.36, 40, 170);
    g.textAlign = 'right'; g.direction = 'ltr';
    g.fillStyle = '#4be38a'; g.font = `700 ${H * 0.26}px "IBM Plex Mono", monospace`; g.fillText(String(Math.round(sim.num('hr'))), W * 0.97, H * 0.36);
    g.font = `600 ${H * 0.07}px monospace`; g.fillText('ECG  bpm', W * 0.97, H * 0.12);
    g.fillStyle = '#ff6b5e'; g.font = `700 ${H * 0.15}px "IBM Plex Mono", monospace`; g.fillText(`${Math.round(s.sys)}/${Math.round(s.dia)}`, W * 0.97, H * 0.78);
    g.font = `600 ${H * 0.07}px monospace`; g.fillText('mmHg', W * 0.97, H * 0.6);
  };
}

function Scene({ sim }: { sim: Sim<S> }) {
  const g = useMemo(build, []), cut = sim.v.look === 'cut';
  const mats = useMemo(() => {
    const body = beating(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.32, side: THREE.DoubleSide }));
    const vessel = beating(tissue('#c5302a', 0.34).clone());
    return { body, vessel };
  }, []);
  useEffect(() => () => { mats.body.dispose(); mats.vessel.dispose(); }, [mats]);
  const draw = useMemo(() => monitor(sim), [sim]);
  useFrame(() => {
    const s = sim.s; uniforms.uV.value = Math.min(1.25, (s.e * (s.edv > 0 ? Math.max(0.35, s.sv / 72) : 1)));
    uniforms.uA.value = s.phase > 0.86 ? Math.sin(((s.phase - 0.86) / 0.14) * Math.PI) : 0;
  });
  return (
    <group>
      <group position={[-0.3, 0.1, 0]}>
        <mesh key={cut ? 'cut' : 'whole'} geometry={cut ? g.cut : g.whole} material={mats.body} castShadow receiveShadow />
        {!cut && g.vessels.map((v, i) => <mesh key={i} geometry={v} material={mats.vessel} />)}
        {cut && <>
          <Blood sim={sim} />
          <Valve at={[-0.62, 0.1, 0.02]} dir={[0.4, -1, 0.1]} r={0.2} open={() => sim.s.e < 0.08} />
          <Valve at={[0.3, 0.24, -0.26]} dir={[0.25, -1, 0.3]} r={0.19} open={() => sim.s.flowIn > 1} />
          <Valve at={[0.02, 0.56, 0.03]} dir={[-0.2, 1, 0]} r={0.15} open={() => sim.s.flowOut > 1} />
          <Tag at={[-0.86, 0.62, 0.2]} tone="blue">الأذين الأيمن</Tag><Tag at={[-0.42, -0.62, 0.3]} tone="blue">البطين الأيمن</Tag>
          <Tag at={[0.66, 0.74, 0]} tone="red">الأذين الأيسر</Tag><Tag at={[0.62, -0.56, 0.2]} tone="red">البطين الأيسر</Tag>
        </>}
        {sim.v.names && <>
          <Tag at={[0.62, 2.2, -0.2]} tone="red">الأبهر</Tag><Tag at={[1.35, 1.52, -0.3]} tone="blue">الشريان الرئوي</Tag><Tag at={[-0.86, 2.34, 0]} tone="blue">الوريد الأجوف العلوي</Tag>
          {!cut && <><Tag at={[0.86, -0.3, 0.7]} tone="gold">الشريان التاجي الأيسر</Tag><Tag at={[-0.95, -0.42, 0.6]} tone="gold">الشريان التاجي الأيمن</Tag></>}
        </>}
      </group>
      <Panel position={[2.75, 0.55, -0.5]} rotation={[0, -0.34, 0]} w={2.3} h={1.4} draw={draw} />
    </group>
  );
}
const co = (s: Heart, v: Record<string, unknown>) => (s.sv * (v.hr as number)) / 1000;

export default defineLab<S>({
  id: 'heart', subject: 'biology', stage: 'micro', reach: 3.2, timed: true, speeds: [0.1, 0.25, 0.5, 1],
  title: 'القلب ينبض', aim: 'غيّر عمل القلب وراقب ضغط الدم وكمية ما يضخّه في الدقيقة.',
  params: [
    { kind: 'choice', id: 'look', label: 'المشهد', initial: 'whole', options: [{ value: 'whole', label: 'القلب من الخارج' }, { value: 'cut', label: 'مقطع يُظهر الحجرات' }] },
    { kind: 'range', id: 'hr', label: 'معدّل النبض', min: 40, max: 180, step: 1, initial: 72, unit: 'نبضة/دقيقة' },
    { kind: 'range', id: 'squeeze', label: 'قوة انقباض البطين', min: 0.3, max: 2.2, step: 0.05, initial: 1, unit: '×', hint: 'ترتفع مع الأدرينالين والتمرين، وتنخفض في قصور القلب.' },
    { kind: 'range', id: 'filling', label: 'كمية الدم العائد إلى القلب', min: 0.4, max: 1.8, step: 0.05, initial: 1, unit: '×', hint: 'تقلّ مع النزيف أو الجفاف.' },
    { kind: 'range', id: 'resistance', label: 'مقاومة الشرايين الصغيرة', min: 0.4, max: 2, step: 0.05, initial: 1, unit: '×', hint: 'تضيّق الشرايين يرفعها، وتوسّعها أثناء التمرين يخفضها.' },
    { kind: 'range', id: 'stenosis', label: 'تضيّق الصمّام الأبهري', min: 0, max: 1, step: 0.05, initial: 0 },
    { kind: 'switch', id: 'names', label: 'أسماء الأجزاء', initial: true },
  ],
  readings: [
    { id: 'sys', label: 'الضغط الانقباضي', unit: 'mmHg', digits: 0 }, { id: 'dia', label: 'الضغط الانبساطي', unit: 'mmHg', digits: 0 },
    { id: 'sv', label: 'حجم النبضة', unit: 'mL', digits: 0 }, { id: 'co', label: 'نتاج القلب', unit: 'L/min', digits: 1 }, { id: 'ef', label: 'نسبة القذف', unit: '%', digits: 0 },
  ],
  init: () => { const h = makeHeart(); for (let i = 0; i < 240 * 20; i++) beat(h, { hr: 72, squeeze: 1, filling: 1, resistance: 1, stenosis: 0 }, 1 / 240); return { ...h, beats: 0, moved: 0 }; },
  step: (s, v, dt) => { beat(s, set(v), dt); s.moved += dt * Math.min(3, (s.flowOut + s.flowIn) / 130); },
  read: (s, v) => ({ sys: s.sys, dia: s.dia, sv: s.sv, co: co(s, v), ef: s.ef, P: s.P, Pao: s.Pao, V: s.V }),
  trace: [{ id: 'P', label: 'ضغط البطين الأيسر', unit: 'mmHg', tone: 'primary' }, { id: 'Pao', label: 'ضغط الأبهر', unit: 'mmHg', tone: 'destructive' }],
  Scene,
  views: [
    { id: 'front', label: 'من الأمام', pos: [0.9, 1.2, 9.2], at: [0.7, 0.32, 0] }, { id: 'close', label: 'قريب', pos: [-0.2, 0.5, 5.6], at: [-0.25, 0.15, 0] },
    { id: 'back', label: 'من الخلف', pos: [-3.2, 1.4, -6.6], at: [-0.2, 0.3, 0] }, { id: 'top', label: 'الأوعية الكبيرة', pos: [0.4, 4.2, 4.2], at: [0, 1.0, 0] },
  ],
  record: ['hr', 'squeeze', 'sys', 'dia', 'sv', 'co'],
  graphs: [
    { title: 'نتاج القلب مع النبض', x: 'hr', y: 'co', xLabel: 'معدّل النبض (نبضة/دقيقة)', yLabel: 'نتاج القلب (L/min)', xRange: [40, 180] },
    { title: 'حلقة الضغط والحجم', x: 'V', y: 'P', xLabel: 'حجم البطين (mL)', yLabel: 'ضغط البطين (mmHg)', xRange: [0, 200], yRange: [0, 200] },
  ],
  missions: [
    { id: 'rest', title: 'قلب سليم مرتاح', text: 'سجّل قراءة عند الراحة: نبض بين 60 و80 وبقية الإعدادات على 1.', found: 'الضغط قريب من 120/80 ونتاج القلب نحو 5 لترات في الدقيقة، أي أن دم الجسم كله يمر في القلب كل دقيقة.', check: ({ rows }) => rows.some((r) => Number(r.hr) >= 60 && Number(r.hr) <= 80 && r.squeeze === 1 && Number(r.co) > 4.3) },
    { id: 'run', title: 'اركض', text: 'اجعل نتاج القلب أكثر من 11 لتراً في الدقيقة كما في الجري.', found: 'لا يكفي النبض السريع وحده. يلزم انقباض أقوى ودم عائد أكثر وشرايين متوسّعة معاً.', check: ({ r }) => Number(r.co) > 11 },
    { id: 'fast', title: 'النبض وحده لا يكفي', text: 'أبقِ كل شيء على 1 وارفع النبض إلى أكثر من 150. راقب حجم النبضة.', found: 'الوقت بين النبضات يقصر فلا يمتلئ البطين، فينقص حجم النبضة.', check: ({ r, v }) => Number(v.hr) > 150 && v.squeeze === 1 && v.filling === 1 && Number(r.sv) < 50 },
    { id: 'shock', title: 'نزيف', text: 'اخفض الدم العائد حتى ينزل الضغط الانقباضي عن 80.', found: 'هذا ما يحدث في الصدمة النزفية، ولذلك يعوَّض السائل أولاً.', check: ({ r, v }) => Number(v.filling) < 0.8 && Number(r.sys) < 80 },
  ],
  learn: [
    { title: 'مضختان في عضو واحد', text: 'الجانب الأيمن يستقبل دم الجسم ويرسله إلى الرئتين. والجانب الأيسر يستقبل الدم الغني بالأكسجين من الرئتين ويضخّه إلى الجسم كله. لذلك جدار البطين الأيسر أسمك بنحو ثلاث مرات. اختر المقطع وقارن الجدارين.' },
    { title: 'نتاج القلب', formula: 'CO = HR × SV', text: 'عدد النبضات في الدقيقة مضروباً في حجم الدم الخارج مع كل نبضة. عند الراحة: 72 × 70 mL ≈ 5 L/min.' },
    { title: 'لماذا لا يصل الضغط إلى الصفر؟', text: 'جدار الأبهر مرن. يتمدد حين يضخ البطين، ثم يعود فيدفع الدم والبطين مرتاح. لذلك يبقى الضغط الانبساطي نحو 80 مع أن ضغط البطين يهبط قرب الصفر. تراه في تبويب القياس.' },
    { title: 'قانون ستارلنغ', text: 'كلما امتلأ البطين أكثر تمددت أليافه فانقبضت بقوة أكبر. زد الدم العائد وحده وراقب حجم النبضة.' },
    { title: 'صمّامات باتجاه واحد', text: 'تفتح الصمامات وتغلق بفرق الضغط لا بالعضلات. صوت القلب الأول هو إغلاق الصمامين بين الأذينين والبطينين، والثاني إغلاق صمامي الشريانين الكبيرين.' },
  ],
  quiz: [
    { q: 'أي حجرة جدارها الأسمك؟', options: ['البطين الأيسر', 'البطين الأيمن', 'الأذين الأيسر', 'الأذين الأيمن'], answer: 0, why: 'البطين الأيسر يدفع الدم إلى الجسم كله ضد ضغط يقارب خمسة أمثال ضغط الرئة.' },
    { q: 'شخص نبضه 60 نبضة في الدقيقة وحجم نبضته 80 mL. كم نتاج قلبه؟', options: ['4.8 L/min', '7.5 L/min', '1.3 L/min', '48 L/min'], answer: 0, why: '60 × 80 = 4800 mL في الدقيقة، أي 4.8 L.' },
    { q: 'الدم في الشريان الرئوي:', options: ['قليل الأكسجين', 'غني بالأكسجين', 'لا يحوي ثاني أكسيد الكربون', 'عائد من الرئتين'], answer: 0, why: 'هو الشريان الوحيد (بعد الولادة) الذي يحمل دماً قليل الأكسجين، لأنه خارج من القلب إلى الرئة.' },
    { q: 'ماذا تمثّل الموجة العالية الحادة في تخطيط القلب؟', options: ['بدء انقباض البطينين', 'انقباض الأذينين', 'ارتخاء البطينين', 'إغلاق الصمام الأبهري'], answer: 0, why: 'مركّب QRS هو إزالة استقطاب البطينين، ويتبعه انقباضهما مباشرة.' },
    { q: 'لماذا قد ينقص حجم النبضة عند نبض سريع جداً؟', options: ['لا يبقى وقت كافٍ لامتلاء البطين', 'لأن الشرايين تضيق دائماً', 'لأن الدم يصير أثقل', 'لأن الصمامات تتوقف'], answer: 0, why: 'الانبساط هو الذي يقصر أكثر عند تسارع النبض، وفيه يمتلئ البطين.' },
    { q: 'ما الذي يفتح الصمام الأبهري؟', options: ['ضغط البطين الأيسر أعلى من ضغط الأبهر', 'عضلة تشد الصمام', 'إشارة من الدماغ', 'انقباض الأذين الأيسر'], answer: 0, why: 'الصمامات تتبع فرق الضغط فقط.' },
  ],
  note: 'شكل القلب مبني ليطابق مواضع الحجرات والأوعية من الأمام، مع تبسيط التفاصيل الدقيقة. الأرقام من نموذج تعليمي وليست قياساً لشخص ولا تُستخدم للتشخيص.',
});

