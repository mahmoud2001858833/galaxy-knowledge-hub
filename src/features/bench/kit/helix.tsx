import { useMemo } from 'react';
import * as THREE from 'three';
import { plastic, tissue } from './materials';
import { Swarm } from './props';

export const BASE = { A: '#e2553d', T: '#3f8fe0', U: '#a05ae0', G: '#5fae3f', C: '#e0a526' } as const;
export type Base = keyof typeof BASE;
export const PAIR: Record<string, Base> = { A: 'T', T: 'A', G: 'C', C: 'G', U: 'A' };
export const comp = (s: string) => s.split('').map((c) => PAIR[c]).join('');
export const STEP = 0.2, TURN = (2 * Math.PI) / 10.5;

/** A double helix along x. `open(i)` 0 keeps pair i closed, 1 pulls its strands apart; `lit(i)` brightens it; `gone(i)` removes it. */
export function Helix({ seq, r = 0.55, open = () => 0, lit = () => 0, gone = () => false, other, spin = 0, dx = () => 0 }: { seq: () => string; r?: number; open?: (i: number) => number; lit?: (i: number) => number; gone?: (i: number) => boolean; other?: () => string; spin?: number; dx?: (i: number) => number }) {
  const max = 64, a = useMemo(() => new THREE.Vector3(), []), b = useMemo(() => new THREE.Vector3(), []), up = useMemo(() => new THREE.Vector3(0, 1, 0), []), rod = useMemo(() => new THREE.CylinderGeometry(0.05, 0.05, 1, 12), []);
  const at = (i: number, s: 0 | 1, o: THREE.Vector3) => { const n = seq().length, k = open(Math.round(i)), q = i * TURN + spin + (s ? Math.PI * 0.86 : 0), x = (i - (n - 1) / 2) * STEP + dx(Math.round(i)); return o.set(x, Math.cos(q) * r * (1 - k) + (s ? -1 : 1) * k * r * 1.5, Math.sin(q) * r * (1 - k * 0.9)); };
  return (
    <group>
      {[0, 1].map((s) => <Swarm key={s} count={max * 3} r={0.085} detail={12} material={tissue(s ? '#d9d2c2' : '#8fb4c8', 0.4)} place={(j, o) => { const i = j / 3, n = seq().length; if (i > n - 1 || gone(Math.round(i))) { o.scale.setScalar(0); return; } o.position.copy(at(i, s as 0 | 1, a)); }} />)}
      {[0, 1].map((s) => <Swarm key={`b${s}`} count={max} r={1} geometry={rod} material={plastic('#ffffff', 0.35)} place={(i, o, c) => { const q = seq(); if (i >= q.length || gone(i)) { o.scale.setScalar(0); return; } at(i, 0, a); at(i, 1, b); const k = open(i), m = a.clone().add(b).multiplyScalar(0.5), from = s ? b : a, to = k > 0.05 ? from.clone().lerp(m, 1 - k * 0.5) : m, d = to.clone().sub(from), L = d.length(); o.position.copy(from).add(to).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, d.normalize()); const g = lit(i); o.scale.set(1 + g * 0.7, Math.max(0.01, L), 1 + g * 0.7); c.set(BASE[(s ? (other ? other()[i] : PAIR[q[i]]) : q[i]) as Base] ?? '#ffffff'); if (g) c.multiplyScalar(1 + g * 0.8); }} />)}
    </group>
  );
}
