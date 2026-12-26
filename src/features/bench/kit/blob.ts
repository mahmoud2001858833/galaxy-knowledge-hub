import * as THREE from 'three';

/**
 * Organic shapes from distance functions, meshed on the visitor's machine (naive surface nets).
 * Organs and cells are described as blended volumes, so walls, vessels and cavities join smoothly.
 */
export type Sdf = (x: number, y: number, z: number) => number;

export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const ball = (x: number, y: number, z: number, r: number) => Math.hypot(x, y, z) - r;
export const egg = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
/** Round bar between two points with a radius at each end. */
export const bar = (x: number, y: number, z: number, a: number[], b: number[], r1: number, r2 = r1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
};
/** A tube through many points. */
export const path = (x: number, y: number, z: number, p: number[][], r: number) => { let d = 1e9; for (let i = 0; i < p.length - 1; i++) d = Math.min(d, bar(x, y, z, p[i], p[i + 1], r)); return d; };
/** Cheap smooth bumps for natural surfaces. */
export const bumps = (x: number, y: number, z: number, f: number) => Math.sin(x * f + 1.3 * Math.sin(y * f * 0.7)) * Math.sin(y * f + 0.7 * Math.sin(z * f)) * Math.sin(z * f + Math.sin(x * f * 0.9));

export function mesh(f: Sdf, box: { min: [number, number, number]; max: [number, number, number] }, n = 56, color?: (x: number, y: number, z: number, out: THREE.Color) => void): THREE.BufferGeometry {
  const size = [0, 1, 2].map((i) => box.max[i] - box.min[i]), h = Math.max(...size) / n;
  const nx = Math.ceil(size[0] / h) + 1, ny = Math.ceil(size[1] / h) + 1, nz = Math.ceil(size[2] / h) + 1;
  const v = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const [ox, oy, oz] = box.min;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(ox + i * h, oy + j * h, oz + k * h);

  const id = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let q = 0; q < 8; q++) { c[q] = v[at(i + C[q][0], j + C[q][1], k + C[q][2])]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0;
    for (const [a, b] of E) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      x += C[a][0] + t * (C[b][0] - C[a][0]); y += C[a][1] + t * (C[b][1] - C[a][1]); z += C[a][2] + t * (C[b][2] - C[a][2]); w++;
    }
    id[at(i, j, k)] = pos.length / 3;
    pos.push(ox + (i + x / w) * h, oy + (j + y / w) * h, oz + (k + z / w) * h);
  }
  const quad = (a: number, b: number, d: number, e: number, flip: boolean) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (flip) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(), N = new Float32Array(pos.length), e = h * 0.5;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, d) || 1;
    N[i] = a / l; N[i + 1] = b / l; N[i + 2] = d / l;
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (color) {
    const col = new Float32Array(pos.length), q = new THREE.Color();
    for (let i = 0; i < pos.length; i += 3) { color(pos[i], pos[i + 1], pos[i + 2], q); q.toArray(col, i); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  g.setIndex(idx);
  return g;
}
