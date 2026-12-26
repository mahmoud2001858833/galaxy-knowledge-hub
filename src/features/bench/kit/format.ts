/** Numbers are always Western digits, left to right, with a real minus sign. */
export function fmt(x: number | string | undefined, digits = 2): string {
  if (x === undefined) return '—';
  if (typeof x === 'string') return x;
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e7 || a < 0.5 * 10 ** -digits)) {
    const [m, e] = x.toExponential(2).split('e');
    const sup = String(Number(e)).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
    return `${m.replace('-', '−')} × 10${sup}`;
  }
  return x.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−');
}

/** Round tick values covering a range. */
export function ticks(lo: number, hi: number, n = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  const step = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + step * 1e-9; t += step) out.push(Math.abs(t) < step * 1e-9 ? 0 : t);
  return out;
}

/** Least-squares straight line, with R². */
export function fitLine(p: [number, number][]): { a: number; b: number; r2: number } | null {
  const n = p.length;
  if (n < 2) return null;
  const mx = p.reduce((s, q) => s + q[0], 0) / n, my = p.reduce((s, q) => s + q[1], 0) / n;
  let xy = 0, xx = 0, yy = 0;
  for (const [x, y] of p) { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; yy += (y - my) ** 2; }
  if (xx < 1e-30) return null;
  const a = xy / xx;
  return { a, b: my - a * mx, r2: yy < 1e-30 ? 1 : (xy * xy) / (xx * yy) };
}
