import { useEffect, useRef } from 'react';
import type { Sim } from './sim';

/** Chart recorder: the real readings against time, drawn from the same samples the model produced. */
export function Trace({ sim }: { sim: Sim }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const defs = sim.def.trace ?? [];
  useEffect(() => {
    const c = ref.current, g = c?.getContext('2d'); if (!c || !g) return;
    const css = getComputedStyle(document.documentElement), col = (n: string) => `hsl(${css.getPropertyValue(`--${n}`)})`;
    const draw = () => {
      const k = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
      if (c.width !== w * k || c.height !== h * k) { c.width = w * k; c.height = h * k; }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
      g.strokeStyle = col('border'); g.lineWidth = 1; g.beginPath();
      for (let i = 1; i < 4; i++) { g.moveTo(0, (h * i) / 4); g.lineTo(w, (h * i) / 4); } g.stroke();
      const n = sim.traceLen; if (n < 2) return;
      // one scale for quantities in the same unit, so their sizes can be compared
      const groups = new Map<string, [number, number]>();
      for (const d of defs) {
        const a = sim.traces[d.id], q = groups.get(d.unit ?? d.id) ?? [0, 0];
        for (let i = 0; i < n; i++) { if (a[i] < q[0]) q[0] = a[i]; if (a[i] > q[1]) q[1] = a[i]; }
        groups.set(d.unit ?? d.id, q);
      }
      for (const d of defs) {
        const a = sim.traces[d.id], [lo, hi] = groups.get(d.unit ?? d.id)!, s = hi - lo || 1;
        g.strokeStyle = col(d.tone ?? 'primary'); g.lineWidth = 1.8; g.lineJoin = 'round'; g.beginPath();
        for (let i = 0; i < n; i++) { const x = (i / (a.length - 1)) * w, y = h - 5 - ((a[i] - lo) / s) * (h - 10); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      }
    };
    draw();
    return sim.subscribe(draw);
  }, [sim]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!defs.length) return null;
  return (
    <div>
      <canvas ref={ref} className="h-24 w-full" aria-hidden />
      <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
        {defs.map((d) => <span key={d.id} className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4" style={{ background: `hsl(var(--${d.tone ?? 'primary'}))` }} />{d.label}</span>)}
        <span className="ms-auto">آخر 12 ثانية</span>
      </div>
    </div>
  );
}
