import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { detectQuality, detectWebGL, type SimQuality } from '@/components/sim3d/quality';
import { useTheme } from '@/contexts/ThemeContext';
import type { Sim } from './sim';
import type { StageKind, View } from './types';
import { worktop } from './materials';

/**
 * The room the experiment stands in. Nothing is fetched: the reflections come from a small studio
 * (soft boxes and a window) rendered once on the visitor's own machine.
 */
function studio(kind: StageKind): THREE.Scene {
  const s = new THREE.Scene();
  const dim = kind === 'dark' || kind === 'space';
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }),
  );
  const top = new THREE.Color(dim ? '#1b2a38' : '#cfd8da'), low = new THREE.Color(dim ? '#05080c' : '#6d6a62');
  const pos = room.geometry.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.lerpColors(low, top, THREE.MathUtils.smoothstep(pos.getY(i), -8, 10)); c.toArray(col, i * 3); }
  room.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  s.add(room);
  const box = (w: number, h: number, x: number, y: number, z: number, k: number, tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  const k = dim ? 0.55 : 1;
  box(9, 5, -3, 13, 2, 9 * k);
  box(4, 9, -14, 5, 5, 7 * k, '#dfeeff');
  box(4, 9, -14, 5, -2, 7 * k, '#dfeeff');
  box(3, 7, 14, 4, 6, 4 * k, '#ffe6c4');
  box(12, 1.2, 0, 6, -15, 3 * k);
  // a broad soft panel behind the visitor, so flat metal facing them shows its own colour
  box(22, 12, 2, 4, 17, 1.35 * k);
  return s;
}

function Surroundings({ kind, dark }: { kind: StageKind; dark: boolean }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const src = studio(kind);
    const rt = pm.fromScene(src, 0.03);
    scene.environment = rt.texture;
    scene.environmentIntensity = kind === 'bench' ? (dark ? 0.5 : 0.62) : kind === 'field' ? 0.5 : kind === 'micro' ? 0.62 : 0.42;
    src.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
    pm.dispose();
    return () => { scene.environment = null; rt.dispose(); };
  }, [gl, scene, kind, dark]);

  // a painted backdrop rather than a flat colour: light falls off away from the subject
  const back = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d')!;
    const tones: Record<StageKind, [string, string, string]> = {
      bench: dark ? ['#2b444a', '#182a30', '#0d181c'] : ['#f3f1ea', '#dcdcd3', '#b3bab4'],
      field: dark ? ['#33424f', '#1a2833', '#0e171e'] : ['#e9f1f3', '#bcd6e2', '#7fb0cd'],
      dark: ['#16222b', '#0b1218', '#05080b'],
      space: ['#0d1626', '#060a14', '#020409'],
      micro: dark ? ['#1d3b40', '#10252b', '#081317'] : ['#eef5f1', '#cfe0da', '#a3bcb6'],
    };
    const [a, b, d] = tones[kind];
    const r = g.createRadialGradient(256, 210, 20, 256, 256, 390);
    r.addColorStop(0, a); r.addColorStop(0.55, b); r.addColorStop(1, d);
    g.fillStyle = r; g.fillRect(0, 0, 512, 512);
    if (kind === 'field') { const v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, d); v.addColorStop(0.5, b); v.addColorStop(0.72, a); g.fillStyle = v; g.fillRect(0, 0, 512, 512); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [kind, dark]);
  useEffect(() => { scene.background = back; return () => { back.dispose(); }; }, [back, scene]);
  return null;
}

const Lights = ({ kind, dark, reach, shadows }: { kind: StageKind; dark: boolean; reach: number; shadows: boolean }) => {
  const key = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const l = key.current; if (!l) return;
    const c = l.shadow.camera; c.left = c.bottom = -reach; c.right = c.top = reach; c.near = 0.5; c.far = reach * 6;
    c.updateProjectionMatrix(); l.shadow.needsUpdate = true;
  }, [reach]);
  const dim = kind === 'dark' || kind === 'space';
  return (
    <>
      <hemisphereLight args={['#f4f8fa', '#8b8578', dim ? 0.12 : dark ? 0.3 : 0.42]} />
      <directionalLight
        ref={key} position={[-reach * 1.1, reach * 2.1, reach * 1.2]} intensity={dim ? 0.7 : dark ? 1.7 : 1.95} color="#fff6e8"
        castShadow={shadows} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={5}
      />
      <directionalLight position={[reach * 1.6, reach * 0.8, -reach]} intensity={dim ? 0.25 : 0.5} color="#bcdcff" />
    </>
  );
};

/** The worktop the apparatus stands on; its top is y = 0. */
export const Bench = ({ w = 16, d = 8 }: { w?: number; d?: number }) => {
  const { isDark } = useStageTheme();
  return (
    <group>
      <mesh position={[0, -0.16, 0]} receiveShadow material={worktop(isDark)}><boxGeometry args={[w, 0.32, d]} /></mesh>
      <mesh position={[0, -0.42, 0]}><boxGeometry args={[w - 0.12, 0.2, d - 0.12]} /><meshStandardMaterial color={isDark ? '#111b1f' : '#7f8a86'} roughness={0.8} /></mesh>
    </group>
  );
};

export function useStageTheme() {
  return { isDark: useTheme().isDark };
}

export const StageQuality = { current: 'high' as SimQuality };

const Ticker = ({ sim }: { sim: Sim }) => { useFrame((_, dt) => sim.frame(dt), -10); return null; };

/** Moves the camera to a named view; a hand on the controls takes over at once. */
function Rig({ view, stamp, reach, fit }: { view: View; stamp: number; reach: number; fit: number }) {
  const { camera, controls, size } = useThree();
  const goal = useRef<{ p: THREE.Vector3; t: THREE.Vector3 } | null>(null);
  const first = useRef(true);
  useEffect(() => {
    // narrow screens see less sideways: step back so the apparatus still fits
    const back = Math.min(2.6, Math.max(1, fit / Math.max(0.55, size.width / size.height)));
    const t = new THREE.Vector3(...view.at), p = new THREE.Vector3(...view.pos).sub(t).multiplyScalar(back).add(t);
    const o = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (first.current && o) { camera.position.copy(p); o.target.copy(t); o.update(); first.current = false; goal.current = null; return; }
    goal.current = { p, t };
  }, [view, stamp, camera, controls, size.width, size.height, fit]);
  useEffect(() => {
    const o = controls as unknown as THREE.EventDispatcher<{ start: object }> | null;
    const stop = () => { goal.current = null; };
    o?.addEventListener('start', stop);
    return () => o?.removeEventListener('start', stop);
  }, [controls]);
  useFrame((_, dt) => {
    const g = goal.current, o = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (!g || !o) return;
    const k = 1 - Math.exp(-dt * 5);
    camera.position.lerp(g.p, k); o.target.lerp(g.t, k); o.update();
    if (camera.position.distanceTo(g.p) < reach * 0.002) goal.current = null;
  });
  return null;
}

/** Lowers the pixel ratio when the machine cannot keep up, and never raises it again. */
function Governor({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const a = useRef({ n: 0, t: 0, dpr: max });
  useFrame((_, dt) => {
    const q = a.current;
    if (dt > 0.25) return;
    q.n++; q.t += dt;
    if (q.t < 2) return;
    const fps = q.n / q.t; q.n = 0; q.t = 0;
    if (fps < 42 && q.dpr > 0.75) { q.dpr = Math.max(0.75, q.dpr * 0.78); setDpr(q.dpr); }
  });
  return null;
}

class SceneBoundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.error('[bench] scene failed', e); }
  render() { return this.state.bad ? null : this.props.children; }
}

export function Stage({ sim, view, stamp, children }: { sim: Sim; view: View; stamp: number; children?: ReactNode }) {
  const { stage: kind, reach = 6, Scene } = sim.def;
  const { isDark } = useStageTheme();
  const quality = useMemo(() => { const q = detectQuality(); StageQuality.current = q; return q; }, []);
  const webgl = useMemo(detectWebGL, []);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const f = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  const max = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
  const dpr = Math.min(max, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);

  if (!webgl) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-muted-foreground">
        هذا المتصفح لا يعرض المشاهد ثلاثية الأبعاد. فعّل تسريع الرسوميات من إعدادات المتصفح أو افتح التجربة من متصفح أحدث.
      </div>
    );
  }
  return (
    <>
      <Canvas
        shadows={quality !== 'low' ? 'soft' : false}
        dpr={dpr}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: view.pos, fov: 34, near: reach * 0.01, far: reach * 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.02 }}
      >
        <Surroundings kind={kind} dark={isDark} />
        <Lights kind={kind} dark={isDark} reach={reach} shadows={quality !== 'low'} />
        <OrbitControls
          makeDefault enableDamping dampingFactor={0.09} enablePan
          minDistance={reach * 0.25} maxDistance={reach * 7}
          maxPolarAngle={kind === 'bench' || kind === 'dark' ? Math.PI * 0.495 : Math.PI}
        />
        <Rig view={view} stamp={stamp} reach={reach} fit={sim.def.wide ? 1.85 : 1.3} />
        <Ticker sim={sim} />
        <Governor max={dpr} />
        <SceneBoundary><Suspense fallback={null}><Scene sim={sim as Sim<unknown>} /></Suspense></SceneBoundary>
      </Canvas>
      {children}
    </>
  );
}
