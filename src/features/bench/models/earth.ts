/** Earth's inside, and the seismic rays that let us read it. Pure maths: no three.js here. */
export const R = 6371, CORE = 3480, INNER = 1221;
/** Speed of the P wave, km/s, at radius r: a coarse but real profile (PREM-like). */
const PROF: [number, number][] = [[6371, 5.8], [6336, 6.8], [6291, 8.05], [6151, 8.1], [5971, 9.0], [5771, 10.0], [5701, 10.8], [5600, 11.1], [4000, 13.0], [3480, 12.9], [3479.9, 8.0], [2000, 9.5], [1221.5, 10.36], [1221.4, 11.03], [0, 11.26]];
export function vp(r: number): number {
  const x = Math.max(0, Math.min(R, r));
  for (let i = 0; i < PROF.length - 1; i++) { const [a, va] = PROF[i], [b, vb] = PROF[i + 1]; if (x <= a && x >= b) return a === b ? vb : va + ((vb - va) * (a - x)) / (a - b); }
  return PROF[PROF.length - 1][1];
}
/** The S wave travels at about vp/1.78 in solid rock, and not at all through the liquid outer core. */
export const vs = (r: number, liquidCore = true) => (r < CORE && r > INNER && liquidCore ? 0 : vp(r) / 1.78);
export type Wave = 'P' | 'S';
export const speed = (r: number, w: Wave, liquidCore = true) => (w === 'P' ? vp(r) : vs(r, liquidCore));

export interface Ray { pts: [number, number][]; ts: number[]; deg: number; time: number; stopped: boolean }
/** One ray shot from the surface at `take` degrees from straight down. Snell's law on a sphere keeps
 *  p = r·sin i / v the same all along, so the path is symmetric about its deepest point. */
export function ray(take: number, w: Wave = 'P', liquidCore = true, steps = 240): Ray {
  const v0 = speed(R - 1, w, liquidCore); if (v0 <= 0) return { pts: [[R, 0]], ts: [0], deg: 0, time: 0, stopped: true };
  const p = (R * Math.sin((take * Math.PI) / 180)) / v0, u = (r: number) => { const v = speed(r, w, liquidCore); return v > 0 ? r / v : Infinity; };
  let shallow = R - 1, deep = -1; // going down, the ray turns at the FIRST radius where r/v falls to p
  for (let x = R - 1; x > 0; x -= 20) { if (u(x) <= p) { deep = x; shallow = Math.min(R - 1, x + 20); break; } }
  if (deep < 0) return { pts: [[R, 0]], ts: [0], deg: 0, time: 0, stopped: true };
  for (let i = 0; i < 44; i++) { const m = (shallow + deep) / 2; if (u(m) > p) shallow = m; else deep = m; }
  const rt = (shallow + deep) / 2, dead = w === 'S' && liquidCore && rt < CORE;
  const xm = Math.sqrt(R - rt), pts: [number, number][] = [], ts: number[] = []; let th = 0, t = 0, bad = false;
  for (let i = steps; i > 0; i--) { // r = rt + x² keeps the steps short where the path curves hardest
    const x1 = (i / steps) * xm, x0 = ((i - 1) / steps) * xm, r1 = rt + x1 * x1, r0 = rt + x0 * x0, r = (r0 + r1) / 2, uu = u(r);
    if (!isFinite(uu)) { bad = true; break; }
    const q = Math.sqrt(Math.max(1e-7, uu * uu - p * p)), dr = r1 - r0;
    if (i % 8 === 0 || i < 4) { pts.push([r1, th]); ts.push(t); }
    th += (p * dr) / (r * q); t += (uu * uu * dr) / (r * q);
  }
  const up = [...pts].reverse().map(([r, a2]) => [r, 2 * th - a2] as [number, number]), upT = [...ts].reverse().map((q) => 2 * t - q);
  const all: [number, number][] = [[R, 0], ...pts, [rt, th], ...up, [R, 2 * th]], allT = [0, ...ts, t, ...upT, 2 * t], deg = (2 * th * 180) / Math.PI;
  return { pts: all, ts: allT, deg: Math.min(180, deg), time: 2 * t, stopped: bad || dead || deg > 181 };
}
/** Fan of rays, one every `d` degrees of take-off angle. */
export const fan = (w: Wave, liquidCore = true, d = 3) => { const o: Ray[] = []; for (let a = d; a <= 89.5; a += d) o.push(ray(a, w, liquidCore)); return o; };
/** Where the direct wave does not arrive: the shadow the liquid core casts. */
export function shadow(w: Wave, liquidCore = true): [number, number] | null {
  const hit = fan(w, liquidCore, 0.5).filter((q) => !q.stopped).map((q) => q.deg).sort((a, b) => a - b);
  if (!hit.length) return null; let lo = hit[hit.length - 1], hi = 180;
  for (let i = 1; i < hit.length; i++) if (hit[i] - hit[i - 1] > hi - lo) { lo = hit[i - 1]; hi = hit[i]; }
  return hi - lo > 8 ? [lo, hi] : null;
}
/** Travel time to a station `deg` away, seconds, or null if the wave never reaches it. */
export function arrival(deg: number, w: Wave, liquidCore = true): number | null {
  let best: Ray | null = null, bd = 2.2;
  for (const q of fan(w, liquidCore, 0.25)) { if (q.stopped) continue; const d = Math.abs(q.deg - deg); if (d < bd) { bd = d; best = q; } }
  return best ? best.time : null;
}
/** Richter-style energy: each step up is about 31.6 times the energy. */
export const energy = (m: number) => 10 ** (1.5 * m + 4.8);
/** How strongly the ground shakes at a distance, a rough attenuation. */
export const shaking = (m: number, km: number) => Math.max(0, m - 1.1 * Math.log10(Math.max(10, km)) - 0.0012 * km + 1.1);

/* ── Plate boundaries ─────────────────────────────────────────────────────── */
export type Edge = 'rift' | 'ocean' | 'collide' | 'slide';
/** How far the plates have moved, in km, after `myr` million years at `rate` cm per year. */
export const moved = (rate: number, myr: number) => rate * 10 * myr; // 1 cm/yr = 10 km per million years
/** Depth of the sinking slab's tip, km, at a dip of `dip` degrees. */
export const slabTip = (rate: number, myr: number, dip = 45) => moved(rate, myr) * Math.sin((dip * Math.PI) / 180);
/** Melting starts where the slab passes about 100 km: that is where the volcanoes stand. */
export const arcAlive = (rate: number, myr: number, dip = 45) => slabTip(rate, myr, dip) >= 100;
/** Thickened crust floats higher: about 1 km of mountain for every 7 km of shortening. */
export const mountain = (rate: number, myr: number) => Math.min(9.2, moved(rate, myr) / 7 / 10);
/** A trench deepens quickly then settles near 8–11 km. */
export const trench = (rate: number, myr: number) => 11 * (1 - Math.exp(-moved(rate, myr) / 220));
/** Deepest earthquake on a boundary: shallow where plates slide or split, deep where one sinks. */
export const deepest = (e: Edge, rate: number, myr: number) => (e === 'ocean' ? Math.min(700, slabTip(rate, myr)) : e === 'collide' ? Math.min(70, 8 + moved(rate, myr) / 14) : 20);
