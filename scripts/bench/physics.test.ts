import test from 'node:test';
import assert from 'node:assert/strict';
import { fly, idealRange, launch } from '../../src/features/bench/models/projectile.ts';
import { discharge, emf, makeCell, METALS } from '../../src/features/bench/models/electro.ts';
import { beat, makeHeart } from '../../src/features/bench/models/heart.ts';
import * as E from '../../src/features/bench/models/earth.ts';
import * as W from '../../src/features/bench/models/maths.ts';
import * as L from '../../src/features/bench/models/life.ts';
import * as A from '../../src/features/bench/models/applied.ts';
import * as G from '../../src/features/bench/models/logic.ts';

const near = (a: number, b: number, tol: number, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} ≈ ${b} ± ${tol}`);

test('projectile: matches the vacuum range and falls short in air', () => {
  for (const [v, a, h] of [[15, 45, 0], [18, 30, 0], [12, 60, 2]]) {
    const s = launch(v, a, h); while (s.flying) fly(s, 1 / 240, 9.81, 'iron', false);
    near(s.x, idealRange(v, a, h, 9.81), 0.02, 'range');
  }
  const s = launch(18, 45, 0); while (s.flying) fly(s, 1 / 240, 9.81, 'beach', true);
  assert.ok(s.x < 0.5 * idealRange(18, 45, 0, 9.81));
});
test('galvanic cell: Daniell cell 1.10 V, Nernst shift, Faraday mass', () => {
  near(emf(makeCell('Zn', 'Cu', 1, 1), 298.15), 1.1, 0.001);
  near(emf(makeCell('Zn', 'Cu', 1, 0.01), 298.15), 1.1 - 0.0592, 0.001);
  near(emf(makeCell('Cu', 'Ag', 1, 1), 298.15), 0.46, 0.001);
  const s = makeCell('Zn', 'Cu', 1, 1); for (let i = 0; i < 1000; i++) discharge(s, 298.15, 1.1, 1);
  near(s.dmR, (s.q / (2 * 96485)) * METALS.Cu.M, 1e-9); assert.ok(s.dmL < 0 && s.cL > 1 && s.cR < 1);
});
test('heart: rest values are physiological and respond the right way', () => {
  const run = (o: object) => { const h = makeHeart(), q = { hr: 72, squeeze: 1, filling: 1, resistance: 1, stenosis: 0, ...o }; for (let i = 0; i < 240 * 30; i++) beat(h, q, 1 / 240); return h; };
  const r = run({});
  console.log('rest', r.sys.toFixed(0), r.dia.toFixed(0), 'EDV', r.edv.toFixed(0), 'SV', r.sv.toFixed(0), 'stenosis', run({ stenosis: 1 }).sv.toFixed(0), 'hr150', run({ hr: 150 }).sv.toFixed(0), 'bleed', run({ filling: 0.5 }).sys.toFixed(0));
  near(r.sys, 120, 12, 'systolic'); near(r.dia, 80, 10, 'diastolic'); near(r.sv, 70, 12, 'stroke volume');
  assert.ok(run({ filling: 0.5 }).sys < r.sys - 10); assert.ok(run({ squeeze: 1.6 }).sv > r.sv); assert.ok(run({ resistance: 1.5 }).dia > r.dia); assert.ok(run({ stenosis: 1 }).sv < r.sv);
});

import * as O from '../../src/features/bench/models/optics.ts';
import * as M from '../../src/features/bench/models/matter.ts';
test('optics: lens, prism minimum deviation, slits, photoelectric, sound', () => {
  near(O.imageAt(30, 10), 15, 1e-9); assert.ok(O.imageAt(5, 10) < 0);
  const n = O.index('crown', 589), min = Math.min(...Array.from({ length: 400 }, (_, i) => O.prism(n, 35 + i * 0.1, 2.4, 9)).filter((p) => p.out !== null).map((p) => p.dev));
  near(min, (2 * Math.asin(n / 2) * 180) / Math.PI - 60, 0.02, 'min deviation'); near(n, 1.517, 0.002);
  near(O.slitPattern(Math.asin(600e-9 / 3e-4), 600e-9, 2, 3e-4, 1e-6), 1, 0.01); near(O.slitPattern(Math.asin(300e-9 / 3e-4), 600e-9, 2, 3e-4, 1e-6), 0, 0.001);
  near(O.kmax(400, 'Na'), 0.74, 0.01); assert.ok(O.kmax(700, 'Na') < 0); near(O.soundSpeed(20), 343.2, 0.3);
});
test('matter: Bernoulli, first law, radiation, scattering, oil drop, induction', () => {
  const f = M.venturi(4, 4, 2, 1000, 30); near(f.v2 / f.v1, 4, 1e-9); near((f.p1 - f.p2) * 1000, 500 * (f.v2 ** 2 - f.v1 ** 2), 1e-6);
  const g = { n: 1, V: 24, T: 300, W: 0, Q: 0 }; for (let i = 0; i < 1000; i++) M.squeeze(g, -0.012, 'adiabatic'); near(g.T, 300 * 2 ** (2 / 3), 0.01); near(g.Q, 0, 1e-9); near(g.W, 1.5 * M.R * (300 - g.T), 0.01);
  const b = { n: 1, V: 24, T: 300, W: 0, Q: 0 }; M.warm(b, 100, 'isobaric'); near(b.Q, 2.5 * M.R * 100, 1e-6); near(b.V, 32, 1e-9);
  near(M.wien(5770), 502, 1); near(M.stefan(5770) / 1e6, 62.8, 0.3); near(M.closest(5.5, 79), 41.4, 0.1); near(M.rutherford(M.closest(5.5, 79) / 2, 5.5, 79), 90, 0.01);
  const r = 0.8, V = (M.dropMass(r) * M.G * 0.006) / (3 * M.QE); near(M.drift(r, 3, V, 6), 0, 1e-9);
  near((M.flux(0.0301, 5, 0.05) - M.flux(0.0299, 5, 0.05)) / 0.0002, M.dflux(0.03, 5, 0.05), 1e-7);
});

import * as Q from '../../src/features/bench/models/modern.ts';
test('modern: circuits, tunnelling, fusion, tensile test, orbits', () => {
  const c = Q.circuit('mixed', 12, 0, [10, 20, 20]); near(c.I, 0.6, 1e-9); near(c.u[0] + c.u[1], 12, 1e-9); near(Q.circuit('parallel', 6, 0, [10, 10, Infinity]).I, 1.2, 1e-9); near(Q.circuit('series', 6, 0, [10, Infinity, 5]).I, 0, 1e-9);
  const w = Q.packet(900, 60, -10, 2.4, 0.3, 0.4, 0.8); for (let i = 0; i < 1300; i++) Q.evolve(w, 0.05); near(Q.share(w, 0, 1), 1, 1e-6, 'probability');
  const T = Q.share(w, 0.52, 1); near(T, Q.transmission(0.3, 0.4, 0.8), 0.06, 'tunnelling'); assert.ok(T > 0.02);
  near(Q.reactivity(10) / 1e-22, 1.136, 0.03, 'D-T 10 keV'); near(Q.reactivity(20) / 1e-22, 4.33, 0.1);
  near(Q.stress(Q.STUFF.steel, 0.001), 200, 1e-9); near(Q.stress(Q.STUFF.steel, 0.2), 420, 1e-6);
  const s = { x: 6771, y: 0, vx: 0, vy: Q.circularSpeed(6771) }, o = Q.orbitOf(s.x, s.y, s.vx, s.vy); near(o.T / 60, 92.4, 0.3); near(o.e, 0, 1e-6); for (let i = 0; i < 5544; i++) Q.coast(s, 1); near(Math.hypot(s.x, s.y), 6771, 1);
});

import * as K from '../../src/features/bench/models/cosmos.ts';
test('cosmos: reactor, shielding, crystals, wing, rocket, stars', () => {
  const c = K.cold(); for (let i = 0; i < 6000; i++) K.burn(c, 3.5, 0.542, 1, 0.05); console.log('reactor', c.P.toFixed(0), 'MW', c.T.toFixed(0), 'K k', c.k.toFixed(4), 'nat', K.kEff(0.72, 0, 1, 300).toFixed(2)); near(c.k, 1, 0.003); assert.ok(c.P > 200 && !c.tripped); assert.ok(K.kEff(0.72, 0, 1, 300) < 1);
  near(K.pass('gamma', 'lead', Math.LN2 / 1.25), 0.5, 1e-9); near(K.pass('alpha', 'paper', 0.02), 0, 0);
  near(K.peaks('nacl', 1.5406)[1].two, 31.7, 0.1, 'NaCl 200'); near(K.peaks('si', 1.5406)[0].two, 28.44, 0.05); near(K.peaks('cu', 1.5406)[0].two, 43.3, 0.05); near(K.peaks('fe', 1.5406)[0].two, 44.67, 0.05);
  const w = K.wing(0.12, 0.04), u = K.wind(w, 5, -40, 3); near(Math.hypot(u[0], u[1]), 1, 0.05, 'far wind'); near(K.liftCoef(K.wing(0.12, 0), 0), 0, 1e-9);
  const te = K.wind(w, 5, w.cx + (w.R + 1e-3) * Math.cos(Math.PI / 2), w.cy + (w.R + 1e-3) * Math.sin(Math.PI / 2)), lo = K.wind(w, 5, w.cx, w.cy - w.R - 1e-3); assert.ok(Math.hypot(te[0], te[1]) > Math.hypot(lo[0], lo[1]), 'faster over the top');
  for (const [l, f] of [[12, 1], [22, 1], [12, 0.8]]) { const s = K.newShip(f); s.on = true; while (s.t < 900 && (s.stage === 0 || s.f2 > 0) && Math.hypot(s.vx, s.vy) < 7.8) K.ascend(s, l, 70, 1, 0.1); console.log('rocket', l, f, 'v', Math.hypot(s.vx, s.vy).toFixed(2), 'h', s.h.toFixed(0), 't', s.t.toFixed(0), 'dv', K.ideal(l, f).toFixed(2)); }
  near(K.hover(1.2, 5), 23.6, 0.2, 'hover mm'); console.log('hover', K.hover(1.2, 5).toFixed(1)); near(K.radius(K.star(1, 4.6).L, K.star(1, 4.6).T), 1, 0.05); near(K.starLife(1), 10, 1e-9);
  const p = K.kepler(1, 0.0167, 1, 0); near(p[0], 0.9833, 1e-4);
});

import * as H from '../../src/features/bench/models/chem.ts';
test('chemistry: pH, equilibrium, heating, atoms', () => {
  near(H.pH({ Ca: 0.1, Ka: 0, Cb: 0, Kb: 0 }), 1, 0.01, 'HCl 0.1'); near(H.pH({ Ca: 0.1, Ka: 1.75e-5, Cb: 0, Kb: 0 }), 2.88, 0.02, 'acetic 0.1'); near(H.pH({ Ca: 0.05, Ka: 1.75e-5, Cb: 0.05, Kb: 0 }), 8.73, 0.03, 'acetate 0.05'); near(H.pH({ Ca: 0.05, Ka: 0, Cb: 0.05, Kb: 0 }), 7, 0.01, 'salt'); near(H.pH({ Ca: 0, Ka: 0, Cb: 0.1, Kb: 1.8e-5 }), 11.13, 0.03, 'ammonia');
  near(H.Kp(298.15), 0.148, 0.02, 'Kp 298'); const e = H.no2(0.08, 1, 298); near(e.NO2 + 2 * e.N2O4, 0.08, 1e-6, 'N kept'); assert.ok(H.no2(0.08, 1, 340).NO2 > e.NO2); near((e.NO2 ** 2 / e.N2O4) * 0.083145 * 298, H.Kp(298), 1e-3, 'at equilibrium');
  near(H.heated('water', 1, -20, 42).T, 0, 0.01, 'ice'); near(H.heated('water', 1, -20, 42 + 334 + 209).T, 50, 0.1, 'water'); assert.equal(H.heated('water', 1, -20, 5000).boil, 1);
  assert.deepEqual(H.shells(26), [2, 8, 14, 2]); assert.deepEqual(H.shells(19), [2, 8, 8, 1]); near(H.binding(26, 30) / 56, 8.79, 0.1, 'Fe-56'); near(H.molar(H.atomsOf('alcohol', 2)), 46.07, 0.05, 'ethanol'); near(H.molar(H.atomsOf('acid', 2)), 60.05, 0.05, 'acetic acid');
});

test('earth: seismic rays, shadow zone, S through a liquid core', () => {
  // P at 90° arrives in about 13 minutes, as the real travel-time curves say
  const p90 = E.arrival(90, 'P');
  assert.ok(p90 !== null && p90 > 740 && p90 < 830, `P at 90° took ${p90}`);
  assert.ok(E.arrival(30, 'P')! < E.arrival(60, 'P')! && E.arrival(60, 'P')! < p90!);
  // the liquid core casts a shadow on the far side, starting near 103°
  const sh = E.shadow('P');
  assert.ok(sh && sh[0] > 95 && sh[0] < 112, `P shadow starts at ${sh?.[0]}`);
  // S never crosses the liquid core, so nothing direct arrives beyond it
  assert.equal(E.arrival(140, 'S'), null);
  assert.ok(E.arrival(40, 'S')! > E.arrival(40, 'P')! * 1.6);
  // were the core solid, S would reach as far as P
  assert.ok(E.arrival(140, 'S', false) !== null);
  assert.ok(E.vs(2500) === 0 && E.vs(2500, false) > 0 && E.vp(2500) > 8);
  // energy: one step up the scale is about 32 times
  assert.ok(E.energy(7) / E.energy(6) > 30 && E.energy(7) / E.energy(6) < 33);
});

test('earth: plate boundaries move at the rates the rocks record', () => {
  // the Dead Sea transform: about 105 km of offset over some 18 million years
  near(E.moved(0.58, 18), 105, 10, 'Dead Sea offset');
  // the Himalaya: tens of millions of years of collision raise kilometres of mountain
  assert.ok(E.mountain(5, 50) > 3 && E.mountain(5, 50) <= 9.2);
  assert.ok(E.mountain(5, 500) <= 9.2, 'mountains cannot grow for ever');
  // volcanoes appear once the slab passes 100 km down
  assert.equal(E.arcAlive(8, 1), false);
  assert.ok(E.arcAlive(8, 2));
  assert.ok(E.deepest('ocean', 8, 10) > 400 && E.deepest('slide', 8, 10) < 30);
  assert.ok(E.trench(8, 5) > 5 && E.trench(8, 50) < 11.1);
});

test('maths: solids, conic sections, dice, Fourier, surfaces', () => {
  // Archimedes: a cone is a third of its cylinder, a sphere two thirds of the one around it
  near(W.solid('cone', 2, 5).v * 3, W.solid('cylinder', 2, 5).v, 1e-9, 'cone×3 = cylinder');
  near(W.solid('sphere', 2, 4).v, (2 / 3) * W.solid('cylinder', 2, 4).v, 1e-9, 'sphere = ⅔ cylinder');
  near(W.solid('sphere', 2, 4).a, (2 / 3) * W.solid('cylinder', 2, 4).a, 1e-9, 'and the same for area');
  // slicing a cone halfway up gives a quarter of the base
  near(W.slice('cone', 2, 4, 2), W.slice('cone', 2, 4, 0) / 4, 1e-9, 'half-height slice');
  // cutting a 30° cone: flat gives a circle, steep gives a hyperbola
  assert.equal(W.conic(30, 0).name, 'دائرة');
  assert.equal(W.conic(30, 40).name, 'قطع ناقص');
  near(W.conic(30, 60).e, 1, 0.02, 'parabola at 90° − θ');
  assert.equal(W.conic(30, 85).name, 'قطع زائد');
  // two dice: seven comes up six times in thirty-six
  const d2 = W.dice(2); near(d2[5], 6 / 36, 1e-12, 'P(7), index 0 being a total of two');
  near(d2.reduce((a, b) => a + b, 0), 1, 1e-12, 'probabilities add to one');
  near(W.binom(10, 5), 252 / 1024, 1e-12, 'ten coins, five heads');
  // Fourier: more harmonics get closer, and Gibbs leaves about 9% overshoot at the jump
  const err = (sh: 'square' | 'saw' | 'triangle' | 'pulse', N: number) => { let e = 0, k = 0; for (let t = 0.12; t < 6.1; t += 0.01) { e += Math.abs(W.partial(sh, N, t) - W.exact(sh, t)); k++; } return e / k; };
  for (const sh of ['square', 'saw', 'triangle', 'pulse'] as const) { assert.ok(err(sh, 31) < err(sh, 5), `${sh}: more harmonics, less error`); assert.ok(err(sh, 61) < 0.07, `${sh}: 61 harmonics are close`); }
  let top = 0; for (let t = 0.001; t < 1; t += 0.002) top = Math.max(top, W.partial('square', 41, t));
  near(top, 1.179, 0.02, 'Gibbs overshoot: about 9% of the jump');
  // the saddle climbs in x and falls in y at the same spot
  const [gx, gy] = W.grad('saddle', 1, 1); assert.ok(gx > 1.9 && gy < -1.9);
  assert.equal(W.grad('bowl', 0, 0)[0].toFixed(6), '0.000000');
});

test('life: osmosis, carriers, respiration and why cells stay small', () => {
  // water follows the salt: a cell in strong brine shrinks, in pure water it swells
  const shrink = L.osmose(1, 300, 600, 1), swell = L.osmose(1, 300, 50, 1);
  assert.ok(shrink < 1 && swell > 1, 'water crosses toward the stronger side');
  assert.equal(L.tonic(300, 300), 'محلول متساوي التركيز');
  assert.equal(L.tonic(300, 600), 'محلول مرتفع التركيز');
  near(L.osmose(1, 300, 300, 1), 1, 1e-9, 'equal strengths, no net flow');
  // Fick: twice the difference, twice the flow; the carrier instead saturates
  near(L.fick(20, 10, 1) * 2, L.fick(30, 10, 1), 1e-12, 'diffusion is linear');
  assert.ok(L.carrier(100) < L.carrier(50) * 1.3, 'the carrier saturates');
  near(L.carrier(5), 6, 1e-9, 'half of vmax at km');
  assert.equal(L.pump(0), 0, 'no ATP, no pumping');
  // respiration: with oxygen a cell gets about fifteen times the ATP
  const air = L.respire(1, 6, 100), none = L.respire(1, 0, 100);
  near(air.atp / none.atp, 15, 0.01, 'aerobic beats fermentation');
  assert.equal(none.mode, 'تخمّر لاهوائي');
  near(air.co2, 6, 1e-9, 'six CO₂ per glucose');
  // photosynthesis peaks near 28 °C and stalls in the dark
  assert.ok(L.photo(100, 400, 28) > L.photo(100, 400, 5));
  assert.ok(L.photo(0, 400) < 1);
  // surface to volume falls as the cell grows
  assert.ok(L.sizeLimit(1).ratio > L.sizeLimit(4).ratio, 'bigger cell, less surface per volume');
  near(L.sizeLimit(3).ratio, 1, 1e-9, '3/r');
});

test('applied: laser threshold, gear trains and Coulomb', () => {
  // below threshold there is almost no light; above it the beam climbs fast
  const th = A.threshold(0.6);
  const dim = A.laserSteady(th * 0.5, 0.6), bright = A.laserSteady(th * 4, 0.6);
  assert.ok(dim.n < 0.01, 'below threshold, no beam');
  assert.ok(bright.n > 0.8, 'above threshold, a beam');
  assert.ok(bright.n > dim.n * 100, 'the turn-on is sharp');
  // the inversion clamps at the threshold value once lasing starts
  near(A.laserSteady(th * 6, 0.6).N, 0.6 / 2.4, 0.03, 'gain locks to the loss');
  near(A.photonEV(620), 2.0, 0.01, 'red photon ≈ 2 eV');
  // gears: a small wheel driving a big one turns slower and pulls harder
  const g = A.gears([10, 40]); near(g.ratio, 4, 1e-12); assert.equal(g.sameWay, false);
  near(A.outSpeed(1200, g.ratio), 300, 1e-12, 'four times slower');
  near(A.outTorque(5, g.ratio), 20, 1e-12, 'four times the torque');
  near(A.gears([10, 30, 10]).ratio, 1, 1e-12, 'an idler changes only the direction');
  assert.equal(A.gears([10, 30, 10]).sameWay, true);
  // machines trade force for distance, and friction takes its cut
  near(A.effortNeeded(600, A.pulley(3)), 200, 1e-12, 'three ropes, a third of the pull');
  near(A.lever(120, 30), 4, 1e-12);
  near(A.ramp(5, 1), 5, 1e-12);
  assert.ok(A.machineEff(8) < A.machineEff(2), 'more advantage, more friction');
  assert.ok(A.efficiency(80, 100) === 80);
  // Coulomb: double the distance, a quarter of the force; like charges repel
  const f1 = A.coulomb(5, 5, 10), f2 = A.coulomb(5, 5, 20);
  near(f1 / f2, 4, 1e-9, 'inverse square');
  assert.ok(A.coulomb(5, -5, 10) < 0, 'opposite charges attract');
  assert.equal(A.rub('زجاج', 'حرير').aCharge > 0, true, 'glass gives electrons away');
  assert.equal(A.rub('مطاط', 'صوف').aCharge < 0, true, 'rubber takes them');
  assert.ok(A.leaves(18) > A.leaves(4), 'more charge, wider leaves');
  assert.equal(A.sparks(1, 10), false);
});

test('logic: gates, adders, De Morgan and NAND alone', () => {
  assert.deepEqual(G.table('AND').map((r) => r.y), [false, false, false, true]);
  assert.deepEqual(G.table('XOR').map((r) => r.y), [false, true, true, false]);
  assert.deepEqual(G.table('NOT').map((r) => r.y), [true, false]);
  assert.equal(G.table('NOR').length, 4);
  // 7 + 6 = 13, and 9 + 9 overflows four bits
  const r = G.add4(7, 6); assert.equal(r.sum, 13); assert.equal(r.carry, false);
  assert.deepEqual(r.bits, [true, false, true, true]);
  const o = G.add4(9, 9); assert.equal(o.carry, true); assert.equal(o.sum, 2);
  assert.equal(G.full(true, true, true).sum, true);
  assert.equal(G.full(true, true, true).carry, true);
  // the flip-flop only latches on the rising edge
  assert.equal(G.dff(false, true, true, false), true, 'rising edge latches');
  assert.equal(G.dff(false, true, true, true), false, 'a high clock alone does nothing');
  // De Morgan holds on every line, and NAND builds the rest
  for (const a of [false, true]) for (const b of [false, true]) {
    assert.ok(G.deMorgan(a, b));
    assert.equal(G.nandAnd(a, b), G.gate('AND', a, b));
    assert.equal(G.nandOr(a, b), G.gate('OR', a, b));
  }
  assert.deepEqual(G.segments(8), [true, true, true, true, true, true, true]);
  assert.equal(G.segments(1).filter(Boolean).length, 2);
});
