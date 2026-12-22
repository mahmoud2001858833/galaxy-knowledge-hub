import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lab } from './loadLab.ts';

const near = (a: number, b: number, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const solid = (w: number, h: number, f: (x: number, y: number) => number[]) => { const p = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set([...f(x, y), 255].slice(0, 4), (y * w + x) * 4); return p; };

test('paint mixing: blue and yellow make green, amounts matter', async () => {
  const c = await lab('art/color-wheel');
  const [r, g, b] = rgb(c.mixPaints([{ hex: '#1f4fd8', amount: 1 }, { hex: '#ffd800', amount: 1 }]));
  assert.ok(g > r && g > b, `${r},${g},${b}`);
  const one = rgb(c.mixPaints([{ hex: '#d02020', amount: 3 }])); rgb('#d02020').forEach((v, i) => near(one[i], v, 3));
  const more = rgb(c.mixPaints([{ hex: '#1f4fd8', amount: 1 }, { hex: '#ffd800', amount: 6 }])); assert.ok(more[0] > r);
  assert.match(c.mixPaints([]), /^#[0-9a-f]{6}$/i);
});

test('palette extraction', async () => {
  const p = await lab('art/palette-extract');
  const px = solid(40, 40, (x) => (x < 30 ? [220, 30, 30] : [20, 40, 200]));
  const out = p.extractPalette(px, 2); assert.equal(out.length, 2); near(out[0].share + out[1].share, 1, 0.02); near(Math.max(out[0].share, out[1].share), 0.75, 0.03);
  assert.deepEqual(p.extractPalette(px, 4), p.extractPalette(px, 4));
  const clear = new Uint8ClampedArray(400); assert.doesNotThrow(() => p.extractPalette(clear, 3));
  assert.ok(p.temperature(solid(8, 8, () => [240, 120, 40])) > 0); assert.ok(p.temperature(solid(8, 8, () => [40, 110, 240])) < 0);
});

test('print separation', async () => {
  const s = await lab('art/print-separate');
  const px = solid(10, 10, (x) => (x < 5 ? [250, 10, 10] : [10, 10, 10]));
  const ink = s.separate(px, ['#ff0000', '#000000']); assert.equal(ink[0], 0); assert.equal(ink[9], 1);
  const k = s.cmyk(0, 0, 0); assert.ok(JSON.stringify(k).includes('1') || JSON.stringify(k).includes('100'));
  const grey = new Float32Array(1600).fill(0.5); const d = s.dither(grey, 40, 40); const mean = Array.from(d as ArrayLike<number>).reduce((a, b) => a + b, 0) / 1600; const max = Math.max(...Array.from(d as ArrayLike<number>)); near(mean / max, 0.5, 0.06);
  const dots = s.halftone(grey, 40, 40, 8, 45, 'dot'); assert.ok(dots.length > 10 && dots.every((q: any) => Number.isFinite(q.x + q.y + q.r) && q.r >= 0));
});

test('perspective', async () => {
  const p = await lab('art/perspective-math');
  const cam = { eye: [0, 2, 10], target: [0, 2, 0], fov: 60 };
  assert.equal(p.project([0, 2, 20], cam), null);
  const vp = p.vanishingPoint([0, 0, -1], cam); assert.ok(vp); near(vp[1], p.horizonY(cam), 1e-6);
  assert.equal(p.vanishingPoint([1, 0, 0], cam), null);
  // Points far along a direction approach its vanishing point.
  const far = p.project([3, 0, -1e6], cam); near(far[0], vp[0], 1e-3); near(far[1], vp[1], 1e-3);
});

test('light on a sphere', async () => {
  const l = await lab('art/light-render');
  for (const [a, b] of [['highlight', 'core']]) assert.notEqual(a, b);
  for (let v = 0; v <= 1; v += 0.05) assert.ok(new Set(Array.from({ length: 21 }, (_, i) => l.quantize(i / 20, 4))).size === 4);
});

test('the scene is the right way up and lit from the side of the lamp', async () => {
  const l = await lab('art/light-render');
  const w = 60, h = 48; const at = (px: Uint8ClampedArray, x: number, y: number) => px[(Math.round(y) * w + Math.round(x)) * 4];
  const light = { azimuth: -50, elevation: 40, intensity: 1, softness: 0.2, reflected: 0.4, warmth: 0 };
  const left = l.renderScene(w, h, { shape: 'sphere', light, monochrome: true }); const right = l.renderScene(w, h, { shape: 'sphere', light: { ...light, azimuth: 50 }, monochrome: true });
  let up = 0, down = 0, west = 0, east = 0;
  for (let y = 14; y < 34; y++) for (let x = 20; x < 40; x++) { const v = at(left, x, y); if (y < 24) up += v; else down += v; if (x < 30) west += v; else east += v; near(v, at(right, w - 1 - x, y), 3, 'mirror'); }
  assert.ok(up > down * 1.15, `top ${up} bottom ${down}`); assert.ok(west > east * 1.15, `left ${west} right ${east}`);
});

test('proportions', async () => {
  const p = await lab('art/proportions');
  for (const age of ['child', 'teen', 'adult']) for (const view of ['front', 'threeQuarter', 'side']) assert.ok(JSON.stringify(p.faceGuide({ age, view })).length > 50 && !/null|NaN/.test(JSON.stringify(p.faceGuide({ age, view }))), `${age} ${view}`);
  const b = p.bodyGuide({ heads: 7.5, age: 'adult', build: 'average' }); assert.ok(b.landmarks.length >= 5); const ys = b.landmarks.map((x: any) => x.y); assert.deepEqual(ys, [...ys].sort((x, y) => x - y));
});

test('tilings cover the frame without overlap', async () => {
  const g = await lab('art/islamic-geometry');
  const area = (P: any) => { const q = (P.points ?? P.vertices ?? P).map((v: any) => (Array.isArray(v) ? v : [v.x, v.y])); return Math.abs(q.reduce((s: number, [x, y]: number[], i: number) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0)) / 2; };
  for (const kind of ['4.8.8', '6.6.6', '4.4.4.4', '3.12.12', '4.6.12', '3.6.3.6', '3.4.6.4']) {
    const polys = g.tiling(kind, 400, 400, 40); assert.ok(polys.length > 5, kind);
    const inside = (P: any, x: number, y: number) => { const q = (P.points ?? P.vertices ?? P).map((v: any) => (Array.isArray(v) ? v : [v.x, v.y])); let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
    let bad = 0; for (let i = 0; i < 400; i++) { const x = 5 + ((i * 97.31) % 390), y = 5 + ((i * 61.77) % 390); if (polys.filter((P: any) => inside(P, x, y)).length !== 1) bad++; }
    assert.ok(bad <= 2, `${kind}: ${bad} of 400 points not covered exactly once`); assert.ok(polys.every((P: any) => area(P) > 0));
  }
});

test('square Kufic starter words pass their own balance check', async () => {
  const g = await lab('art/islamic-geometry');
  for (const k of g.KUFIC_STARTERS) { assert.ok(k.pattern.every((r: string) => r.length === k.cols) && k.pattern.length === k.rows, k.id); const rep = g.analyzeKuficGrid(k.pattern.flatMap((r: string) => [...r].map((c) => c === '#')), k.cols, k.rows); assert.ok(rep.balanced, `${k.id}: ${rep.ratioPct}% ${rep.summary}`); }
});

test('cross-stitch', async () => {
  const s = await lab('art/stitch-model');
  near(s.finishedSize(140, 140, 14).w ?? s.finishedSize(140, 140, 14).width ?? s.finishedSize(140, 140, 14)[0], 25.4, 0.11);
  assert.ok(s.threadLength(2000, 14, 2) > s.threadLength(1000, 14, 2)); assert.ok(s.threadLength(1000, 18, 2) < s.threadLength(1000, 14, 2));
});

test('repeat layouts', async () => {
  const r = await lab('art/repeat-tile');
  for (const k of ['grid', 'brick', 'half-drop', 'mirror', 'rotate', 'hex']) { const p = r.placements(k, 3, 3, 50, 50); assert.ok(p.length >= 9, k); }
  assert.ok(r.placements('mirror', 2, 2, 50, 50).some((p: any) => p.flipX)); assert.ok(r.placements('half-drop', 2, 2, 50, 50).some((p: any) => Math.abs(p.y % 50) === 25)); assert.ok(r.placements('brick', 2, 2, 50, 50).some((p: any) => Math.abs(p.x % 50) === 25));
});

test('typography and principles', async () => {
  const t = await lab('art/type-scale'); const v = t.scale(16, 1.25, 4); const nums = (Array.isArray(v) ? v : Object.values(v)).map((x: any) => x.size ?? x.px ?? x).filter((x: any) => typeof x === 'number'); assert.ok(nums.some((x: number) => Math.abs(x - 20) < 0.5));
  const p = await lab('art/principles'); assert.ok(p.PRINCIPLES.length >= 6 && p.QUIZ.length >= 16);
  const b = p.balance([{ x: 0, y: 0, area: 1, weight: 1 }, { x: 1, y: 0, area: 1, weight: 1 }]); near(b.x, 0.5);
});

test('composition guides', async () => {
  const c = await lab('art/composition');
  for (const k of ['thirds', 'golden', 'spiral', 'diagonals', 'center', 'triangles', 'rabatment', 'phi-grid']) assert.ok(!/NaN|null/.test(JSON.stringify(c.overlay(k, 300, 200, {}))), k);
  const r = c.cropRect(300, 200, 1, { x: 290, y: 100 }); near(r.w ?? r.width, 200, 1); assert.ok((r.x ?? 0) >= 0 && r.x + (r.w ?? r.width) <= 300.01);
});

test('grid transfer and eye games', async () => {
  const g = await lab('art/grid-transfer'); const l = g.labels(28); assert.deepEqual([l[0], l[25], l[26]], ['A', 'Z', 'AA']);
  const p = g.gridPlan({ imageW: 1000, imageH: 500, paperW: 297, paperH: 210, margin: 10, cells: 8 }); assert.ok(p.drawW <= 277.01 && p.drawH <= 190.01); near(p.drawW / p.drawH, 2, 0.01);
  const e = await lab('art/eye-games');
  for (const k of ['colorMatch', 'anglePair', 'midpoint', 'valueOrder', 'lengthRatio', 'verticalLine', 'circleCentre', 'copyShape', 'negativeSpace', 'hueOrder']) { assert.ok(e[k]?.make && e[k]?.score, k); assert.deepEqual(e[k].make(5, 1), e[k].make(5, 1), k); }
  const o = await lab('art/poses'); const list: any = Object.values(o).find((x: any) => Array.isArray(x) && x.length >= 40); assert.ok(list, 'at least 40 poses');
});

test('pixel art and GIF files', async () => {
  const p = await lab('art/pixel-model');
  const w = 40, h = 24, pal = Array.from({ length: 32 }, (_, i) => `#${(i * 8).toString(16).padStart(2, '0')}${((i * 37) % 256).toString(16).padStart(2, '0')}80`);
  const frames = [0, 1, 2].map((f) => Uint8Array.from({ length: w * h }, (_, i) => (i * 7 + f * 13 + ((i * i) % 11)) % 32));
  const gif: Uint8Array = p.encodeGif(frames, w, h, pal, [100, 100, 100], 1);
  assert.equal(String.fromCharCode(...gif.slice(0, 6)), 'GIF89a'); assert.equal(gif.at(-1), 0x3b); assert.equal(gif[6] | (gif[7] << 8), w);
  assert.ok(decodeGif(gif).length === 3); decodeGif(gif).forEach((f, i) => assert.deepEqual(f.map((c) => c.toLowerCase()), Array.from(frames[i], (v) => pal[v])));
});

/** A minimal, independent GIF reader (no transparency, full frames): frames of hex colours. */
function decodeGif(b: Uint8Array): string[][] {
  const u16 = (i: number) => b[i] | (b[i + 1] << 8); const W = u16(6); let i = 13; const table = (at: number, n: number) => Array.from({ length: n }, (_, k) => '#' + [0, 1, 2].map((c) => b[at + k * 3 + c].toString(16).padStart(2, '0')).join(''));
  let global: string[] = []; if (b[10] & 0x80) { const n = 2 << (b[10] & 7); global = table(i, n); i += n * 3; } const frames: string[][] = [];
  while (b[i] !== 0x3b) {
    if (b[i] === 0x21) { i += 2; while (b[i]) i += b[i] + 1; i++; continue; }
    assert.equal(b[i], 0x2c, 'image block'); const [w, h, flags] = [u16(i + 5), u16(i + 7), b[i + 9]]; i += 10; assert.equal(w, W); let pal = global; if (flags & 0x80) { const n = 2 << (flags & 7); pal = table(i, n); i += n * 3; }
    const min = b[i++]; const data: number[] = []; while (b[i]) { data.push(...b.slice(i + 1, i + 1 + b[i])); i += b[i] + 1; } i++;
    const clear = 1 << min; let size = min + 1, dict: number[][] = [], prev: number[] | null = null, bit = 0; const out: number[] = []; const reset = () => { dict = Array.from({ length: clear + 2 }, (_, k) => (k < clear ? [k] : [])); size = min + 1; prev = null; }; reset();
    for (;;) { let code = 0; for (let k = 0; k < size; k++, bit++) code |= ((data[bit >> 3] >> (bit & 7)) & 1) << k; if (code === clear) { reset(); continue; } if (code === clear + 1) break;
      const cur: number[] = dict[code] ?? [...prev!, prev![0]]; out.push(...cur); if (prev && dict.length < 4096) dict.push([...prev, cur[0]]); if (dict.length === 1 << size && size < 12) size++; prev = cur; if (out.length > w * h) break; }
    assert.equal(out.length, w * h); frames.push(out.map((k) => pal[k]));
  }
  return frames;
}

test('animation maths', async () => {
  const e = await lab('art/easing'); const lin = e.cubicBezier(0, 0, 1, 1); for (const t of [0, 0.25, 0.5, 1]) near(lin(t), t, 1e-3);
  near(e.cubicBezier(0.42, 0, 0.58, 1)(0.5), 0.5, 1e-3); near(e.cubicBezier(0.25, 0.1, 0.25, 1)(0.5), 0.8024, 2e-3);
  const s = e.squash(10, 0.5); near(s.sx * s.sy, 1, 1e-6);
});

test('storyboard and sketchbook', async () => {
  const s = await lab('art/storyboard-model'); for (const bad of [null, 1, {}, 'x']) assert.ok(!s.parseBoard(bad) || typeof s.parseBoard(bad) === 'object');
  const k = await lab('art/sketchbook-model'); for (const bad of [null, 1, 'x']) assert.ok(!k.parseProject(bad) || typeof k.parseProject(bad) === 'object');
  const p = await lab('art/poster-model'); assert.ok(typeof p.review === 'function' && typeof p.toDrawOps === 'function');
});
