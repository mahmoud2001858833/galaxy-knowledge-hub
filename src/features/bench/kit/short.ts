/** Short forms for writing an experiment's text and controls. */
import * as THREE from 'three';
import type { ChoiceParam, Learn, Mission, QuizItem, RangeParam, ReadingDef, SwitchParam, Values, View } from './types';

type More<T> = Partial<Omit<T, 'kind' | 'id' | 'label'>>;
export const rng = (id: string, label: string, min: number, max: number, step: number, initial: number, unit = '', more: More<RangeParam> = {}): RangeParam => ({ kind: 'range', id, label, min, max, step, initial, unit, ...more });
export const pick = (id: string, label: string, options: [string, string, string?][], initial: string, more: More<ChoiceParam> = {}): ChoiceParam => ({ kind: 'choice', id, label, options: options.map(([value, l, swatch]) => ({ value, label: l, swatch })), initial, ...more });
export const flip = (id: string, label: string, initial: boolean, more: More<SwitchParam> = {}): SwitchParam => ({ kind: 'switch', id, label, initial, ...more });
export const rd = (id: string, label: string, unit = '', digits = 2, show?: (v: Values) => boolean): ReadingDef => ({ id, label, unit, digits, show });
export const ask = (q: string, right: string, wrong: string[], why: string): QuizItem => ({ q, options: [right, ...wrong], answer: 0, why });
export const task = <S,>(id: string, title: string, text: string, found: string, check: Mission<S>['check']): Mission<S> => ({ id, title, text, found, check });
export const say = (title: string, text: string, formula?: string): Learn => ({ title, text, formula });
export const cam = (label: string, pos: [number, number, number], at: [number, number, number]): View => ({ id: label, label, pos, at });

/** Numbers and words out of the settings without casts at every use. */
export const N = (v: Values, id: string) => v[id] as number;
export const T = (v: Values, id: string) => v[id] as string;
export const B = (v: Values, id: string) => v[id] as boolean;

/** Colour of light of a wavelength in nm, as the eye sees it (0–1 linear-ish RGB). */
export function lightRGB(nm: number): [number, number, number] {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  const k = nm < 380 || nm > 780 ? 0 : nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (780 - nm)) / 80 : 1;
  return [Math.min(1, r) * k, Math.min(1, g) * k, Math.min(1, b) * k];
}
export const lightCss = (nm: number, a = 1) => { const [r, g, b] = lightRGB(nm); return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`; };
export const lightHex = (nm: number) => { const [r, g, b] = lightRGB(nm); return `#${new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace).getHexString()}`; };
/** Repeatable random numbers. */
export const dice = (seed = 7) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/** Writes a list of points for LiveRibbon / LiveLine. */
export const line = (a: Float32Array, pts: number[][]) => { pts.forEach((p, i) => { a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2] ?? 0; }); return pts.length; };
/** A path of straight pieces that things can travel along by distance. */
export const track = (pts: number[][]) => {
  const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], (pts[i][2] ?? 0) - (pts[i - 1][2] ?? 0)));
  const len = l[l.length - 1];
  return { len, at: (s: number, o: { set: (x: number, y: number, z: number) => unknown }) => { let i = 1; while (i < l.length - 1 && l[i] < s) i++; const k = (s - l[i - 1]) / (l[i] - l[i - 1] || 1), a = pts[i - 1], b = pts[i]; o.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * k); } };
};
