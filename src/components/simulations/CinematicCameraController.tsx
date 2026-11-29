import React, { useContext, useEffect, useRef, useState } from 'react';
import { addEffect, context as fiberContext, _roots, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { Eye, Microscope, Zap, RotateCw, Maximize2, Minimize2 } from 'lucide-react';

export type CameraPreset = 'overview' | 'microscopic' | 'flow' | 'orbit' | 'orbit360';

interface CinematicCameraControllerProps {
  currentPreset?: CameraPreset;
  activePreset?: CameraPreset;
  preset?: CameraPreset;
  onSelectPreset?: (preset: CameraPreset) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  className?: string;
}

type FiberStore = { getState: () => RootState };

/* ---------------------------------------------------------------- camera moves
 * Every lab uses this one component, either as the button bar beside its 3D scene or (some labs)
 * inside <Canvas> as a camera rig. Both end up here: the camera glides from the pose it had when the
 * lab opened to the chosen view, around the orbit target (OrbitControls' target, else the origin).
 * The work runs in react-three-fiber's own frame loop (addEffect), before each frame is drawn. */

interface Rig {
  store: FiberStore;
  camera: THREE.Camera;
  /** the pose the lab opened with */
  home: THREE.Vector3;
  target: THREE.Vector3;
  from: THREE.Vector3;
  goal: THREE.Vector3;
  start: number;
  spin: boolean;
  last: THREE.Vector3 | null;
  /** time of the previous frame, for a frame-rate independent spin */
  t: number;
  stop: (() => void) | null;
}

const rigs = new WeakMap<THREE.Camera, Rig>();
const UP = new THREE.Vector3(0, 1, 0);
const GLIDE_MS = 900;

function targetOf(state: RootState): THREE.Vector3 {
  const t = (state.controls as { target?: THREE.Vector3 } | null)?.target;
  return t ? t.clone() : new THREE.Vector3();
}

/** Remember the opening pose of a scene's camera (before the visitor moves anything). */
function rigFor(store: FiberStore): Rig {
  const camera = store.getState().camera;
  let rig = rigs.get(camera);
  if (!rig) {
    const home = camera.position.clone();
    rig = { store, camera, home, target: new THREE.Vector3(), from: home.clone(), goal: home.clone(), start: 0, spin: false, last: null, t: 0, stop: null };
    rigs.set(camera, rig);
  }
  return rig;
}

function tick(rig: Rig) {
  const cam = rig.camera;
  // A lab written as <Canvas camera={{ position: [...] }}> gets that position put back by
  // react-three-fiber every time the page re-renders; keep the view the visitor chose instead.
  if (rig.last && cam.position.equals(rig.home) && !rig.last.equals(rig.home)) cam.position.copy(rig.last);

  const now = performance.now();
  const dt = rig.t ? Math.min(0.1, (now - rig.t) / 1000) : 0;
  rig.t = now;
  const k = rig.start ? Math.min(1, (now - rig.start) / GLIDE_MS) : 1;
  if (rig.start) {
    // on a slow device the first frame can already be past the glide: land on the view anyway
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    cam.position.lerpVectors(rig.from, rig.goal, e);
    cam.lookAt(rig.target);
    if (k >= 1) rig.start = 0;
  } else if (rig.spin) {
    cam.position.sub(rig.target).applyAxisAngle(UP, dt * 0.35).add(rig.target);
    cam.lookAt(rig.target);
  }
  if (rig.start || rig.spin) rig.store.getState().invalidate();
  (rig.last ??= new THREE.Vector3()).copy(cam.position);
}

function driveCamera(store: FiberStore, preset: CameraPreset) {
  const rig = rigFor(store);
  const target = targetOf(store.getState());
  const home = rig.home.clone().sub(target);
  const goal = (() => {
    switch (preset) {
      case 'microscopic':
        return home.clone().multiplyScalar(0.38);
      case 'flow': {
        const side = home.clone().applyAxisAngle(UP, Math.PI / 3.2).multiplyScalar(0.72);
        side.y = home.y * 0.3;
        return side;
      }
      default:
        return home.clone();
    }
  })().add(target);

  Object.assign(rig, { target, from: rig.camera.position.clone(), goal, start: performance.now(), spin: preset === 'orbit' || preset === 'orbit360' });
  rig.stop ??= addEffect(() => tick(rig));
}

function stopCamera(store: FiberStore | null) {
  const rig = store && rigs.get(store.getState().camera);
  if (rig?.stop) {
    rig.stop();
    rig.stop = null;
  }
}

/** The 3D scene next to a button bar: the nearest <canvas> drawn by react-three-fiber. */
function sceneStoreNear(el: HTMLElement | null): FiberStore | null {
  for (let node = el, depth = 0; node && depth < 10; node = node.parentElement, depth++) {
    for (const canvas of Array.from(node.querySelectorAll('canvas'))) {
      const root = _roots.get(canvas);
      if (root) return root.store;
    }
  }
  return null;
}

/* ---------------------------------------------------------------- component */

export const CinematicCameraController: React.FC<CinematicCameraControllerProps> = (props) => {
  // Inside <Canvas> HTML can't render (that used to crash the whole lab): act as the camera rig.
  const store = useContext(fiberContext) as FiberStore | null;
  return store ? <CameraRig store={store} {...props} /> : <CameraBar {...props} />;
};

const resolve = (p: CinematicCameraControllerProps, fallback: CameraPreset): CameraPreset =>
  p.currentPreset ?? p.activePreset ?? p.preset ?? fallback;

const CameraRig: React.FC<CinematicCameraControllerProps & { store: FiberStore }> = ({ store, ...p }) => {
  const preset = resolve(p, 'overview');
  const moved = useRef(false);
  useEffect(() => {
    rigFor(store);
    if (!moved.current && preset === 'overview') return;
    moved.current = true;
    driveCamera(store, preset);
  }, [store, preset]);
  useEffect(() => () => stopCamera(store), [store]);
  return null;
};

const PRESETS: { id: CameraPreset; label: string; icon: React.ReactNode; desc: string }[] = [
  { id: 'overview', label: 'نظرة عامة', icon: <Eye className="w-3.5 h-3.5" />, desc: 'رؤية المنظومة كاملة' },
  { id: 'microscopic', label: 'منظور مجهري', icon: <Microscope className="w-3.5 h-3.5" />, desc: 'تركيز دقيق مقرب' },
  { id: 'flow', label: 'منظور التدفق', icon: <Zap className="w-3.5 h-3.5" />, desc: 'مرافقة الجسيمات' },
  { id: 'orbit', label: 'دوران سينمائي', icon: <RotateCw className="w-3.5 h-3.5 animate-spin-slow" />, desc: 'عرض بانورامي 360°' },
];

const CameraBar: React.FC<CinematicCameraControllerProps> = (p) => {
  const { onSelectPreset, isFullscreen = false, onToggleFullscreen, className = '' } = p;
  const [local, setLocal] = useState<CameraPreset>('overview');
  const preset = resolve(p, local);
  const ref = useRef<HTMLDivElement>(null);
  const storeRef = useRef<FiberStore | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    // the lab opens on the overview: only move once the visitor picks a view
    if (!moved.current && preset === 'overview') return;
    moved.current = true;
    storeRef.current ??= sceneStoreNear(ref.current);
    if (storeRef.current) driveCamera(storeRef.current, preset);
  }, [preset]);
  useEffect(() => {
    // the scene mounts in the same commit: remember its opening pose on the next frame
    const id = requestAnimationFrame(() => {
      storeRef.current = sceneStoreNear(ref.current);
      if (storeRef.current) rigFor(storeRef.current);
    });
    return () => {
      cancelAnimationFrame(id);
      stopCamera(storeRef.current);
    };
  }, []);

  const select = (id: CameraPreset) => {
    setLocal(id);
    onSelectPreset?.(id);
  };

  return (
    <div ref={ref} className={`flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl bg-slate-950/70 border border-white/10 backdrop-blur-xl ${className}`}>
      <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
        <span className="text-[10px] font-bold text-slate-400 px-2 uppercase tracking-wider hidden sm:inline">
          الكاميرا:
        </span>
        {PRESETS.map((x) => {
          const isActive = preset === x.id || (x.id === 'orbit' && preset === 'orbit360');
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => select(x.id)}
              title={x.desc}
              aria-pressed={isActive}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {x.icon}
              <span>{x.label}</span>
            </button>
          );
        })}
      </div>

      {onToggleFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors ml-auto sm:ml-0"
          title={isFullscreen ? 'تصغير الشاشة' : 'ملء الشاشة'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4 text-cyan-400" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
};

export default CinematicCameraController;
