import { useMemo } from 'react';
import type { GraphDef, Readings, Values } from './types';
import { fitLine, fmt, ticks } from './format';

const W = 340, H = 236, L = 50, R = 12, T = 12, B = 40;

/** Measured points against the law. The student's points are the subject; the law is a thin line. */
export function Graph({ def, rows, now, v, law, fit }: { def: GraphDef; rows: Readings[]; now: Readings; v: Values; law: boolean; fit: boolean }) {
  const pts = useMemo(() => rows.map((r) => [Number(r[def.x]), Number(r[def.y])] as [number, number]).filter((p) => p.every(Number.isFinite)), [rows, def]);
  const here: [number, number] = [Number(now[def.x]), Number(now[def.y])];
  const all = [...pts, here].filter((p) => p.every(Number.isFinite));

  const span = (i: 0 | 1, fixed?: [number, number]): [number, number] => {
    if (fixed) return fixed;
    let lo = Math.min(0, ...all.map((p) => p[i])), hi = Math.max(0, ...all.map((p) => p[i]));
    if (hi - lo < 1e-12) hi = lo + 1;
    const pad = (hi - lo) * 0.12;
    if (hi > 0) hi += pad; if (lo < 0) lo -= pad;
    return [lo, hi];
  };
  const [x0, x1] = span(0, def.xRange), [y0, y1] = span(1, def.yRange);
  const X = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R), Y = (y: number) => H - B - ((y - y0) / (y1 - y0)) * (H - T - B);
  const tx = ticks(x0, x1, 5), ty = ticks(y0, y1, 5);
  const dig = (a: number[]) => { const s = Math.abs((a[1] ?? 1) - (a[0] ?? 0)); return s >= 1 || s === 0 ? 0 : Math.min(4, Math.ceil(-Math.log10(s) - 1e-9)); };

  const curve = useMemo(() => {
    if (!law || !def.theory) return '';
    let d = '', pen = false;
    for (let i = 0; i <= 160; i++) {
      const x = x0 + ((x1 - x0) * i) / 160, y = def.theory(x, v);
      if (y === null || !Number.isFinite(y) || y < y0 - (y1 - y0) || y > y1 + (y1 - y0)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true;
    }
    return d;
  }, [law, def, v, x0, x1, y0, y1]); // eslint-disable-line react-hooks/exhaustive-deps
  const line = fit ? fitLine(pts) : null;
  const clip = `clip-${def.x}-${def.y}`.replace(/[^\w-]/g, '');

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${def.title}: ${pts.length} قراءة`} direction="ltr">
        <defs><clipPath id={clip}><rect x={L} y={T} width={W - L - R} height={H - T - B} /></clipPath></defs>
        {ty.map((t) => <g key={t}><line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="hsl(var(--border))" /><text x={L - 6} y={Y(t) + 3.5} textAnchor="end" fontSize="10" fill="hsl(var(--muted-foreground))" className="bench-num">{fmt(t, dig(ty))}</text></g>)}
        {tx.map((t) => <text key={t} x={X(t)} y={H - B + 14} textAnchor="middle" fontSize="10" fill="hsl(var(--muted-foreground))" className="bench-num">{fmt(t, dig(tx))}</text>)}
        <line x1={L} x2={W - R} y1={Y(Math.max(y0, 0))} y2={Y(Math.max(y0, 0))} stroke="hsl(var(--muted-foreground))" />
        <line x1={L} x2={L} y1={T} y2={H - B} stroke="hsl(var(--muted-foreground))" />
        <g clipPath={`url(#${clip})`}>
          {curve && <path d={curve} fill="none" stroke="hsl(var(--success))" strokeWidth="1.8" />}
          {line && <line x1={X(x0)} y1={Y(line.a * x0 + line.b)} x2={X(x1)} y2={Y(line.a * x1 + line.b)} stroke="hsl(var(--gold))" strokeWidth="1.8" strokeDasharray="6 4" />}
          {here.every(Number.isFinite) && <circle cx={X(here[0])} cy={Y(here[1])} r="6.5" fill="none" stroke="hsl(var(--primary))" strokeWidth="1.8" />}
          {pts.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="4.2" fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth="1.5"><title>{`${fmt(p[0], 3)} ، ${fmt(p[1], 3)}`}</title></circle>)}
        </g>
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="hsl(var(--foreground))" direction="rtl">{def.xLabel}</text>
        <text transform={`translate(12 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="hsl(var(--foreground))" direction="rtl">{def.yLabel}</text>
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-primary" />قراءاتك</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-2 border-primary" />القراءة الآن</span>
        {curve && <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-success" />القانون</span>}
        {line && <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-gold" />أفضل خط: الميل <b className="bench-num text-foreground">{fmt(line.a, 3)}</b></span>}
      </figcaption>
    </figure>
  );
}
