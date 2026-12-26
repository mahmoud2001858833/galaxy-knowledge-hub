import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Camera, Check, FileText, Gauge, Maximize2, Minus, Moon, Pause, Play, Plus, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { useSimulationBack } from '@/hooks/useSimulationBack';
import { useTheme } from '@/contexts/ThemeContext';
import { logPractice } from '@/lib/learning/events';
import { Sim } from './sim';
import { Stage } from './Stage';
import { Graph } from './Graph';
import { Trace } from './Trace';
import { Quiz } from './Quiz';
import { Ask } from './Ask';
import { openReport } from './report';
import { columnOf, decimals } from './columns';
import { fmt } from './format';
import type { LabDef, Param, RangeParam } from './types';
import './bench.css';

type Tab = 'set' | 'measure' | 'missions' | 'learn' | 'quiz';
const TABS: [Tab, string][] = [['set', 'التحكّم'], ['measure', 'القياس'], ['missions', 'المهمات'], ['learn', 'الشرح'], ['quiz', 'الاختبار']];
const key = (id: string) => `afaq-bench:${id}`;
const load = (id: string): string[] => { try { const a = JSON.parse(localStorage.getItem(key(id)) ?? '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };

function Range({ p, value, set }: { p: RangeParam; value: number; set: (x: number) => void }) {
  const d = p.digits ?? decimals(p.step);
  const clamp = (x: number) => Math.min(p.max, Math.max(p.min, Number(x.toFixed(6))));
  const btn = 'grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-40';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={`p-${p.id}`} className="font-bold">{p.label}</label>
        <output className="shrink-0"><span className="bench-num text-lg font-semibold">{fmt(value, d)}</span>{p.unit && <span className="ms-1.5 text-sm text-muted-foreground">{p.unit}</span>}</output>
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <button type="button" className={btn} onClick={() => set(clamp(value - p.step))} disabled={value <= p.min} aria-label={`أنقص ${p.label}`}><Minus className="h-4 w-4" /></button>
        <input id={`p-${p.id}`} type="range" dir="rtl" className="bench-range" min={p.min} max={p.max} step={p.step} value={value}
          style={{ ['--at' as string]: `${((value - p.min) / (p.max - p.min)) * 100}%` }} onChange={(e) => set(Number(e.target.value))} />
        <button type="button" className={btn} onClick={() => set(clamp(value + p.step))} disabled={value >= p.max} aria-label={`زد ${p.label}`}><Plus className="h-4 w-4" /></button>
      </div>
      {p.hint && <p className="text-sm leading-relaxed text-muted-foreground">{p.hint}</p>}
    </div>
  );
}

function Control({ p, sim }: { p: Param; sim: Sim }) {
  const x = sim.v[p.id];
  if (p.kind === 'range') return <Range p={p} value={x as number} set={(n) => sim.set(p.id, n)} />;
  if (p.kind === 'switch') return (
    <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
      <span><span className="font-bold">{p.label}</span>{p.hint && <span className="block text-sm text-muted-foreground">{p.hint}</span>}</span>
      <input type="checkbox" role="switch" checked={x as boolean} onChange={(e) => sim.set(p.id, e.target.checked)} className="peer sr-only" />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-border transition-colors after:absolute after:start-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-card after:shadow after:transition-transform peer-checked:bg-primary peer-checked:after:-translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
    </label>
  );
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{p.label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {p.options.map((o) => (
          <button key={o.value} type="button" aria-pressed={x === o.value} onClick={() => sim.set(p.id, o.value)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${x === o.value ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary'}`}>
            {o.swatch && <i className="h-3.5 w-3.5 rounded-full border border-foreground/20" style={{ background: o.swatch }} />}{o.label}
          </button>
        ))}
      </div>
      {p.hint && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.hint}</p>}
    </fieldset>
  );
}

function Measure({ sim }: { sim: Sim }) {
  const d = sim.def;
  const cols = useMemo(() => (d.record ?? []).map((id) => columnOf(d, id)), [d]);
  const graphs = (d.graphs ?? []).filter((g) => !g.show || g.show(sim.v));
  const [gi, setGi] = useState(0);
  const [law, setLaw] = useState(false), [fit, setFit] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const g = graphs[Math.min(gi, graphs.length - 1)];
  const chip = (on: boolean) => `min-h-[36px] rounded-lg border px-3 text-sm font-semibold ${on ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:text-foreground'}`;
  return (
    <div className="space-y-6">
      {!!d.trace?.length && <Trace sim={sim} />}
      {cols.length > 0 && (
        <section>
          <button onClick={() => sim.record()} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-primary font-bold text-primary-foreground"><Gauge className="h-5 w-5" />سجّل هذه القراءة</button>
          {sim.rows.length === 0 ? (
            <p className="mt-3 leading-relaxed text-muted-foreground">غيّر شيئاً واحداً في كل مرة ثم سجّل القراءة. بعد ثلاث قراءات أو أكثر تظهر العلاقة في الرسم.</p>
          ) : (
            <div className="mt-3 max-h-56 overflow-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted"><tr>{cols.map((c) => <th key={c.id} className="px-2 py-2 font-semibold">{c.label}{c.unit && <span className="block text-xs font-normal text-muted-foreground">{c.unit}</span>}</th>)}<th className="w-8" /></tr></thead>
                <tbody>{sim.rows.map((r, i) => (
                  <tr key={i} className="border-t border-border">{cols.map((c) => <td key={c.id} className="px-2 py-1.5 text-center"><span className="bench-num">{c.show(r[c.id])}</span></td>)}
                    <td><button onClick={() => sim.drop(i)} aria-label={`احذف القراءة ${i + 1}`} className="grid h-8 w-8 place-items-center text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button></td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {g && (
        <section>
          {graphs.length > 1 && <div className="mb-3 flex flex-wrap gap-1.5">{graphs.map((x, i) => <button key={x.title} className={chip(x === g)} onClick={() => setGi(i)}>{x.title}</button>)}</div>}
          {graphs.length === 1 && <h3 className="mb-2 font-bold">{g.title}</h3>}
          <div ref={box}><Graph def={g} rows={sim.rows} now={sim.row()} v={sim.v} law={law} fit={fit} /></div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sim.rows.length >= 3 && <button className={chip(fit)} aria-pressed={fit} onClick={() => setFit(!fit)}>أفضل خط مستقيم</button>}
            {g.theory && <button className={chip(law)} aria-pressed={law} onClick={() => setLaw(!law)}>قارن بالقانون</button>}
          </div>
        </section>
      )}
      {sim.rows.length >= 3 && <button onClick={() => openReport(sim, box.current?.querySelector('svg') ?? null)} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-primary font-bold text-primary"><FileText className="h-5 w-5" />تقرير المختبر</button>}
    </div>
  );
}

export function BenchLab({ def }: { def: LabDef }) {
  const { goBack, backLabel } = useSimulationBack();
  const { isDark, toggleTheme } = useTheme();
  const sim = useMemo(() => new Sim(def, load(def.id)), [def]);
  useSyncExternalStore(sim.subscribe, sim.version, sim.version);
  const [tab, setTab] = useState<Tab>('set');
  const [view, setView] = useState(0), [stamp, setStamp] = useState(0);
  const [toast, setToast] = useState<{ title: string; found: string } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);

  useEffect(() => { document.title = `${def.title} | آفاق العلم`; if (import.meta.env.DEV || location.search.includes('probe')) (window as unknown as { __sim: Sim }).__sim = sim; }, [def, sim]);

  // missions are ticked by what actually happened in the experiment
  useEffect(() => sim.subscribe(() => {
    for (const m of def.missions) {
      if (sim.done.has(m.id)) continue;
      let ok = false;
      try { ok = m.check({ r: sim.r, v: sim.v, s: sim.s, rows: sim.rows, running: sim.running }); } catch { ok = false; }
      if (!ok) continue;
      sim.done.add(m.id);
      try { localStorage.setItem(key(def.id), JSON.stringify([...sim.done])); } catch { /* private window */ }
      setToast({ title: m.title, found: m.found });
      void logPractice([{ kind: 'lab', subject: def.subject, unit: def.title, item_ref: `bench:${def.id}:${m.id}`, meta: { done: sim.done.size, total: def.missions.length } }]);
      force((n) => n + 1);
      break;
    }
  }), [sim, def]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 9000); return () => clearTimeout(t); }, [toast]);

  const look = useCallback((i: number) => { setView(i); setStamp((n) => n + 1); }, []);
  const readings = def.readings.filter((r) => !r.show || r.show(sim.v));
  const params = def.params.filter((p) => !p.show || p.show(sim.v));
  const speeds = def.speeds ?? [0.25, 0.5, 1, 2];
  const showAction = def.action && (!def.action.show || def.action.show(sim.v));
  const round = 'grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-card/95 text-foreground hover:border-primary';

  return (
    <div dir="rtl" className="bench bg-background text-foreground">
      <header className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 sm:px-5">
        <button onClick={goBack} className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-2 font-semibold text-muted-foreground hover:text-foreground"><ArrowRight className="h-5 w-5" /><span className="hidden sm:inline">{backLabel}</span></button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold leading-tight sm:text-xl">{def.title}</h1>
          <p className="hidden truncate text-sm text-muted-foreground md:block">{def.aim}</p>
        </div>
        <button onClick={toggleTheme} className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground" aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}>{isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
      </header>

      <div className="bench-body">
        <div ref={stage} className="bench-stage bg-muted">
          <Stage sim={sim} view={def.views[view]} stamp={stamp} />
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="flex max-w-full gap-1.5 overflow-x-auto" role="group" aria-label="زوايا النظر">
              {def.views.length > 1 && def.views.map((q, i) => (
                <button key={q.id} onClick={() => look(i)} aria-pressed={view === i} className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold ${view === i ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card/95 hover:border-primary'}`}>{i === 0 && <Camera className="h-4 w-4" />}{q.label}</button>
              ))}
            </div>
            <button className={`${round} hidden sm:grid`} aria-label="ملء الشاشة" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void stage.current?.requestFullscreen?.(); }}><Maximize2 className="h-5 w-5" /></button>
          </div>

          <div className="absolute inset-x-3 bottom-[74px] flex flex-wrap items-center gap-1.5">
            {def.timed && <button className={round} onClick={() => sim.toggle()} aria-label={sim.running ? 'أوقف الزمن' : 'شغّل الزمن'}>{sim.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>}
            <button className={round} onClick={() => { sim.reset(); look(0); }} aria-label="ابدأ من جديد"><RotateCcw className="h-5 w-5" /></button>
            {def.timed && speeds.length > 1 && (
              <div className="flex h-11 items-center rounded-lg border border-border bg-card/95 p-1" role="group" aria-label="سرعة الزمن">
                {speeds.map((x) => <button key={x} aria-pressed={sim.speed === x} onClick={() => sim.setSpeed(x)} className={`bench-num h-9 min-w-[38px] rounded-md px-1.5 text-sm ${sim.speed === x ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>×{x}</button>)}
              </div>
            )}
            {showAction && <button onClick={() => sim.act()} className="ms-auto min-h-[44px] rounded-lg bg-gold px-6 text-base font-extrabold text-gold-foreground shadow-lg">{def.action!.label(sim.s, sim.v)}</button>}
          </div>

          {toast && (
            <div role="status" className="bench-toast absolute inset-x-3 top-16 mx-auto max-w-md rounded-lg border-2 border-success bg-card p-4 shadow-2xl">
              <p className="flex items-center gap-2 font-extrabold"><Check className="h-5 w-5 text-success" />{toast.title}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">{toast.found}</p>
            </div>
          )}

          <dl className="bench-readings">
            {readings.map((r) => (
              <div key={r.id} className="bench-reading">
                <dt className="truncate text-xs text-muted-foreground">{r.label}</dt>
                <dd className="mt-0.5 whitespace-nowrap"><span className={typeof sim.r[r.id] === 'string' ? 'text-base font-bold' : 'bench-num text-xl font-semibold'}>{fmt(sim.r[r.id], r.digits ?? 2)}</span>{r.unit && <span className="ms-1.5 text-xs text-muted-foreground">{r.unit}</span>}</dd>
              </div>
            ))}
          </dl>
        </div>

        <aside className="flex min-h-0 flex-col border-border bg-card lg:border-s">
          <div role="tablist" aria-label="أقسام التجربة" className="flex shrink-0 overflow-x-auto border-b border-border">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className="bench-tab" onClick={() => setTab(id)}>
                {label}{id === 'missions' && <span className="bench-num ms-1 text-xs">{def.missions.filter((m) => sim.done.has(m.id)).length}/{def.missions.length}</span>}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="bench-panel min-h-0 flex-1 px-4 py-5 sm:px-5">
            {tab === 'set' && <div className="space-y-6">{params.map((p) => <Control key={p.id} p={p} sim={sim} />)}{def.note && <p className="border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">{def.note}</p>}</div>}
            {tab === 'measure' && <Measure sim={sim} />}
            {tab === 'missions' && (
              <ol className="space-y-5">{def.missions.map((m, i) => {
                const ok = sim.done.has(m.id);
                return (
                  <li key={m.id} className="flex gap-3">
                    <span className={`bench-num grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${ok ? 'bg-success text-card' : 'border-2 border-border'}`}>{ok ? <Check className="h-4 w-4" /> : i + 1}</span>
                    <div><h3 className="font-bold leading-8">{m.title}</h3><p className="leading-relaxed text-muted-foreground">{m.text}</p>{ok && <p className="mt-1.5 leading-relaxed">{m.found}</p>}</div>
                  </li>
                );
              })}</ol>
            )}
            {tab === 'learn' && (
              <div className="space-y-6">
                {def.learn.map((l) => (
                  <section key={l.title}><h3 className="text-lg font-bold">{l.title}</h3>{l.formula && <p className="bench-num my-2 border-s-4 border-gold bg-muted px-4 py-2.5 text-center text-lg font-semibold" dir="ltr">{l.formula}</p>}<p className="mt-1 leading-loose text-muted-foreground">{l.text}</p></section>
                ))}
                <div className="border-t border-border pt-5"><Ask sim={sim} /></div>
              </div>
            )}
            {tab === 'quiz' && <Quiz def={def} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
