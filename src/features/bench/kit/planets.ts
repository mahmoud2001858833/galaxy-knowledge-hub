/** Planet and star surfaces painted on the visitor's machine; nothing is fetched. */
import * as THREE from 'three';

const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), m = (a: number, b: number, k: number) => a + (b - a) * k;
  const e = (i: number, j: number) => m(hash(X, Y + i, Z + j), hash(X + 1, Y + i, Z + j), u); return m(m(e(0, 0), e(1, 0), v), m(e(0, 1), e(1, 1), v), w);
}
export const fbm = (x: number, y: number, z: number, n = 5) => { let a = 0.5, s = 0, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; } return s / t; };

/** Coastlines drawn by hand from an atlas, coarse on purpose: lon, lat pairs. */
const LAND = [
  [-168, 66, -156, 71, -128, 70, -110, 68, -95, 72, -82, 73, -78, 63, -94, 60, -82, 55, -79, 52, -77, 62, -65, 60, -56, 52, -66, 45, -70, 42, -76, 36, -81, 31, -80, 25, -83, 30, -97, 28, -97, 20, -90, 21, -87, 21, -88, 16, -83, 10, -78, 8, -85, 10, -95, 16, -105, 20, -112, 28, -117, 33, -124, 40, -124, 48, -134, 58, -150, 60, -164, 55, -165, 62],
  [-78, 8, -72, 12, -60, 9, -50, 0, -35, -6, -39, -17, -48, -27, -58, -37, -65, -43, -69, -53, -74, -50, -72, -30, -71, -18, -81, -5],
  [-17, 15, -16, 24, -9, 32, -5, 36, 10, 37, 20, 32, 32, 31, 37, 21, 43, 12, 51, 12, 41, -3, 40, -15, 35, -24, 28, -33, 18, -34, 12, -17, 9, -1, 9, 4, -8, 4],
  [-9, 37, -9, 43, -2, 44, -4, 48, 4, 52, 8, 57, 11, 54, 22, 55, 24, 60, 30, 60, 22, 64, 24, 66, 17, 62, 16, 56, 12, 56, 5, 59, 6, 62, 15, 69, 28, 71, 42, 67, 60, 69, 73, 72, 105, 78, 130, 72, 160, 70, 180, 68, 178, 63, 163, 60, 162, 52, 156, 58, 140, 54, 141, 47, 129, 41, 127, 35, 121, 40, 118, 38, 122, 31, 114, 22, 108, 21, 109, 12, 103, 9, 104, 2, 98, 9, 97, 17, 90, 22, 80, 14, 77, 8, 73, 19, 67, 25, 57, 26, 50, 30, 48, 30, 56, 25, 60, 22, 52, 16, 43, 13, 35, 29, 34, 32, 36, 36, 27, 37, 27, 41, 36, 42, 41, 42, 31, 46, 23, 40, 23, 37, 19, 42, 13, 45, 18, 40, 16, 38, 8, 44, 3, 42, -2, 37],
  [114, -22, 122, -18, 131, -12, 137, -12, 141, -17, 143, -11, 153, -26, 150, -37, 140, -38, 131, -32, 115, -34],
  [-54, 60, -44, 60, -22, 70, -20, 80, -40, 83, -60, 80, -70, 77, -54, 70], [95, 5, 105, -5, 98, 0], [109, 1, 117, 7, 118, 0, 114, -4], [131, -1, 141, -3, 150, -10, 138, -8], [44, -16, 50, -15, 47, -25, 43, -22], [130, 31, 136, 34, 141, 36, 141, 42, 137, 37], [-5, 50, 1, 51, -2, 58, -6, 58], [173, -35, 178, -38, 172, -46, 167, -46], [-24, 65, -14, 65, -18, 63], [105, -6, 114, -7, 114, -9], [120, 17, 122, 18, 126, 7, 122, 10],
];
const cache = new Map<string, THREE.Texture>();
const paint = (key: string, w: number, f: (x: number, y: number, z: number, lon: number, lat: number, o: number[]) => void) => {
  const had = cache.get(key); if (had) return had;
  const h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, im = g.createImageData(w, h), o = [0, 0, 0, 255];
  for (let j = 0; j < h; j++) { const la = Math.PI / 2 - ((j + 0.5) / h) * Math.PI, cl = Math.cos(la), y = Math.sin(la); for (let i = 0; i < w; i++) { const lo = ((i + 0.5) / w) * Math.PI * 2 - Math.PI; o[3] = 255; f(cl * Math.cos(lo), y, -cl * Math.sin(lo), lo, la, o); im.data.set(o, (j * w + i) * 4); } }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; cache.set(key, t); return t;
};
const ramp = (o: number[], k: number, a: number[], b: number[]) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * Math.max(0, Math.min(1, k)); };
/** Earth with real coastlines; the map runs from 180° W to 180° E as SphereGeometry expects. */
export function earth() {
  const had = cache.get('earth'); if (had) return had;
  const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.filter = 'blur(2px)';
  for (const p of LAND) { g.beginPath(); for (let i = 0; i < p.length; i += 2) { const x = ((p[i] + 180) / 360) * w, y = ((90 - p[i + 1]) / 180) * h; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.fill(); }
  g.filter = 'none'; const m = g.getImageData(0, 0, w, h).data;
  return paint('earth', w, (x, y, z, lo, la, o) => {
    const n = fbm(x * 9, y * 9, z * 9), px = Math.min(w - 1, Math.floor(((lo + Math.PI) / (Math.PI * 2)) * w)), py = Math.min(h - 1, Math.floor((0.5 - la / Math.PI) * h)), land = m[(py * w + px) * 4] / 255 + (n - 0.5) * 0.9 > 0.5, d = Math.abs((la * 180) / Math.PI);
    if ((la * 180) / Math.PI < -69 + n * 6 || d > 78 + n * 8) { ramp(o, n, [214, 224, 230], [250, 252, 255]); return; }
    if (!land) { ramp(o, n * 1.2 - d / 260, [10, 34, 74], [26, 82, 134]); return; }
    const dry = Math.exp(-(((d - 23) / 9) ** 2)) + (n - 0.5) * 0.8; if (d > 58) ramp(o, (d - 58) / 14 + (n - 0.5), [74, 92, 62], [222, 228, 230]); else if (dry > 0.5) ramp(o, n, [164, 128, 78], [214, 186, 132]); else ramp(o, n, [30, 66, 30], [104, 122, 62]);
  });
}
export const clouds = () => paint('clouds', 512, (x, y, z, _lo, _la, o) => { const n = fbm(x * 3 + fbm(x * 5, y * 5, z * 5) * 1.6, y * 7, z * 3, 6); o[0] = o[1] = o[2] = 255; o[3] = Math.max(0, Math.min(1, (n - 0.5) * 5)) * 235; });
export type PlanetName = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'moon' | 'sun';
export const planet = (k: PlanetName) => paint(k, k === 'jupiter' || k === 'sun' ? 768 : 512, (x, y, z, lo, la, o) => {
  const n = fbm(x * 5, y * 5, z * 5), f = fbm(x * 18, y * 18, z * 18, 3);
  if (k === 'jupiter') { const b = Math.sin((y + (fbm(x * 4, y * 16, z * 4) - 0.5) * 0.12) * 24) * 0.5 + 0.5; ramp(o, b, [168, 116, 78], [236, 218, 190]); const s = Math.hypot((lo - 1) * 1.1, (la + 0.38) * 2.4); if (s < 0.3) ramp(o, 1 - s / 0.3, [...o], [186, 78, 48]); return; }
  if (k === 'saturn') { ramp(o, Math.sin(y * 26 + n) * 0.5 + 0.5, [196, 168, 118], [238, 220, 176]); return; }
  if (k === 'uranus') { ramp(o, y * 0.5 + 0.5 + (n - 0.5) * 0.2, [130, 196, 206], [186, 228, 232]); return; }
  if (k === 'neptune') { ramp(o, Math.sin(y * 12 + n * 4) * 0.5 + 0.5, [34, 62, 160], [82, 128, 220]); return; }
  if (k === 'venus') { ramp(o, fbm(x * 3, y * 9, z * 3), [186, 134, 72], [248, 224, 170]); return; }
  if (k === 'mars') { if (Math.abs(la) > 1.42 + n * 0.1) ramp(o, 1, [0, 0, 0], [240, 236, 232]); else ramp(o, n * 1.3 - 0.15 + (f - 0.5) * 0.4, [96, 44, 26], [208, 116, 66]); return; }
  if (k === 'sun') { ramp(o, f * 0.7 + n * 0.5 - 0.1, [255, 118, 10], [255, 236, 150]); return; }
  ramp(o, n * 1.1 - 0.05 + (f - 0.5) * 0.7, k === 'moon' ? [84, 84, 88] : [88, 78, 68], k === 'moon' ? [206, 204, 200] : [196, 180, 160]);
});
/** Soft round light for coronas and glows. */
export const halo = () => { const had = cache.get('halo'); if (had) return had; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.35)'); q.addColorStop(0.6, 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); cache.set('halo', t); return t; };
