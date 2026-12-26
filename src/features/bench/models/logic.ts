/** Digital electronics: gates, adders and a flip-flop. Pure functions, no three.js. */
export type Gate = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';
export const GATES: [Gate, string][] = [['AND', 'و (AND)'], ['OR', 'أو (OR)'], ['NOT', 'نافي (NOT)'], ['NAND', 'نافي و (NAND)'], ['NOR', 'نافي أو (NOR)'], ['XOR', 'أو الحصري (XOR)'], ['XNOR', 'نافي الحصري (XNOR)']];
export function gate(k: Gate, a: boolean, b = false): boolean {
  switch (k) {
    case 'AND': return a && b; case 'OR': return a || b; case 'NOT': return !a;
    case 'NAND': return !(a && b); case 'NOR': return !(a || b); case 'XOR': return a !== b; default: return a === b;
  }
}
export const unary = (k: Gate) => k === 'NOT';
/** Every line of the gate's truth table. */
export function table(k: Gate): { a: boolean; b: boolean; y: boolean }[] {
  return unary(k) ? [false, true].map((a) => ({ a, b: false, y: gate(k, a) }))
    : [[false, false], [false, true], [true, false], [true, true]].map(([a, b]) => ({ a, b, y: gate(k, a, b) }));
}
/** Half adder: XOR gives the digit, AND gives the carry. */
export const half = (a: boolean, b: boolean) => ({ sum: a !== b, carry: a && b });
/** Full adder: two halves and an OR. */
export function full(a: boolean, b: boolean, cin: boolean) {
  const h1 = half(a, b), h2 = half(h1.sum, cin);
  return { sum: h2.sum, carry: h1.carry || h2.carry };
}
/** Four full adders in a row add two four-bit numbers. */
export function add4(x: number, y: number): { bits: boolean[]; sum: number; carry: boolean } {
  const bits: boolean[] = []; let c = false;
  for (let i = 0; i < 4; i++) { const r = full(!!((x >> i) & 1), !!((y >> i) & 1), c); bits[i] = r.sum; c = r.carry; }
  return { bits, sum: (x + y) & 15, carry: c };
}
/** A D flip-flop remembers its input at the rising edge of the clock. */
export function dff(q: boolean, d: boolean, clk: boolean, prevClk: boolean): boolean { return clk && !prevClk ? d : q; }
/** Which of the seven segments light up for a digit (a…g). */
const SEG = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x7c, 0x39, 0x5e, 0x79, 0x71];
export const segments = (d: number) => Array.from({ length: 7 }, (_, i) => !!((SEG[d & 15] >> i) & 1));
/** De Morgan: not(a and b) is the same as (not a) or (not b). */
export const deMorgan = (a: boolean, b: boolean) => gate('NAND', a, b) === gate('OR', !a, !b);
/** Any gate can be built from NAND alone. */
export const nandNot = (a: boolean) => gate('NAND', a, a);
export const nandAnd = (a: boolean, b: boolean) => nandNot(gate('NAND', a, b));
export const nandOr = (a: boolean, b: boolean) => gate('NAND', nandNot(a), nandNot(b));
