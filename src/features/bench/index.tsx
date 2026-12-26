import { lazy, Suspense, useMemo, type ComponentType } from 'react';
import { Loader2 } from 'lucide-react';
import type { LabDef } from './kit/types';

/** Every experiment on the bench: its page address (after /simulation/) and the file that defines it. */
const LABS: Record<string, () => Promise<{ default: LabDef }>> = {
  'projectile-motion': () => import('./labs/projectile'),
  'optics-lab': () => import('./labs/lens'),
  'advanced-optics': () => import('./labs/prism'),
  'interference-diffraction': () => import('./labs/slits'),
  'photoelectric-effect': () => import('./labs/photoelectric'),
  'circular-motion': () => import('./labs/circular'),
  'waves-sound': () => import('./labs/sound'),
  'fluid-mechanics': () => import('./labs/venturi'),
  thermodynamics: () => import('./labs/gas'),
  electromagnetism: () => import('./labs/induction'),
  'rutherford-scattering': () => import('./labs/rutherford'),
  'millikan-oil-drop': () => import('./labs/millikan'),
  'blackbody-radiation': () => import('./labs/blackbody'),
  'circuit-builder': () => import('./labs/circuit'),
  'special-relativity': () => import('./labs/relativity'),
  'quantum-mechanics': () => import('./labs/tunnel'),
  'plasma-physics': () => import('./labs/tokamak'),
  'materials-science': () => import('./labs/tensile'),
  'orbital-mechanics': () => import('./labs/orbit'),
  'nuclear-reactions': () => import('./labs/reactor'),
  'nuclear-applications': () => import('./labs/shield'),
  'advanced-nuclear': () => import('./labs/decay'),
  'superconductivity': () => import('./labs/meissner'),
  'xray-diffraction': () => import('./labs/bragg'),
  'aerodynamics-wind-tunnel': () => import('./labs/tunnelwind'),
  'rocket-science': () => import('./labs/rocket'),
  'lhc-simulation': () => import('./labs/collider'),
  'electromagnetic-waves': () => import('./labs/emwave'),
  'black-hole-relativity': () => import('./labs/blackhole'),
  'advanced-astronomy': () => import('./labs/stars'),
  'solar-system': () => import('./labs/solar'),
  'build-atom': () => import('./labs/atom'),
  'acids-bases': () => import('./labs/titration'),
  'chemical-kinetics': () => import('./labs/kinetics'),
  'chemical-reactions': () => import('./labs/reactions'),
  'organic-chemistry': () => import('./labs/organic'),
  'states-of-matter': () => import('./labs/states'),
  'analytical-chemistry': () => import('./labs/analysis'),
  'chemical-equilibrium': () => import('./labs/balance'),
  'cell-division': () => import('./labs/division'),
  'photosynthesis-respiration': () => import('./labs/photosyn'),
  'immune-system': () => import('./labs/immune'),
  'evolution': () => import('./labs/evolution'),
  'genetics-lab': () => import('./labs/genetics'),
  'ecosystem': () => import('./labs/ecosystem'),
  'molecular-biology': () => import('./labs/molbio'),
  'crispr-gene-editing': () => import('./labs/crispr'),
  'earth-sciences': () => import('./labs/quake'),
  'plate-tectonics': () => import('./labs/plates'),
  'fourier-series': () => import('./labs/fourier'),
  '3d-function-visualizer': () => import('./labs/surface'),
  'probability': () => import('./labs/chance'),
  'spatial-geometry': () => import('./labs/geometry'),
  'living-cell': () => import('./labs/cell'),
  'laser-physics': () => import('./labs/laser'),
  'static-electricity': () => import('./labs/statics'),
  'mechanical-engineering': () => import('./labs/machines'),
  'digital-electronics': () => import('./labs/digital'),
  electrochemistry: () => import('./labs/electrochemistry'),
  'human-body': () => import('./labs/heart'),
};

/** Older addresses that show the same experiment. */
const ALSO: Record<string, string> = {
  'simulation/circuit-builder-advanced': 'circuit-builder', 'special-relativity': 'special-relativity', 'orbital-mechanics': 'orbital-mechanics', 'black-hole': 'black-hole-relativity', 'plate-tectonics': 'plate-tectonics',
  'aerodynamics-wind-tunnel': 'aerodynamics-wind-tunnel', 'aerodynamics-wind-tunnel-simulation': 'aerodynamics-wind-tunnel', 'electromagnetic-waves': 'electromagnetic-waves', 'nuclear-reactions': 'nuclear-reactions',
  'chemical-reactions': 'chemical-reactions', 'fourier-series': 'fourier-series', '3d-function-visualizer': '3d-function-visualizer', 'lhc-simulation': 'lhc-simulation', 'simulation/solar-system-3d': 'solar-system',
};

/** Their pages follow the visitor's own theme and hide the floating helpers. */
export const isBenchPath = (path: string) => {
  const p = path.replace(/^\/|\/$/g, ''), id = ALSO[p] ?? /^simulation\/([\w-]+)$/.exec(p)?.[1];
  return !!id && id in LABS;
};

const made = new Map<string, ComponentType>();
const pageOf = (id: string) => {
  let C = made.get(id);
  if (!C) {
    C = lazy(async () => {
      const [{ BenchLab }, { default: def }] = await Promise.all([import('./kit/BenchLab'), LABS[id]()]);
      return { default: () => <BenchLab def={def} /> };
    });
    made.set(id, C);
  }
  return C;
};

export default function BenchPage({ id }: { id: string }) {
  const Page = useMemo(() => pageOf(id), [id]);
  return (
    <Suspense fallback={<div className="grid h-dvh place-items-center bg-background text-muted-foreground"><span className="inline-flex items-center gap-3"><Loader2 className="h-6 w-6 animate-spin" />نجهّز طاولة المختبر…</span></div>}>
      <Page />
    </Suspense>
  );
}
