import * as THREE from 'three';
import { dice } from './short';

/** An irregular stone-like lump. */
export function blobby(seed: number, r = 0.25, rough = 0.3) {
  const g = new THREE.IcosahedronGeometry(r, 3), a = g.attributes.position, R = dice(seed * 97 + 5), dirs = Array.from({ length: 9 }, () => new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize()), v = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = v.clone().normalize(); let k = 1; dirs.forEach((d) => { const q = n.dot(d); if (q > 0.72) k -= (q - 0.72) * rough * 1.8; }); v.multiplyScalar(k); a.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
