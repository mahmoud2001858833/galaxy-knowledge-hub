import type { LabDef, Readings, Value, Values } from './types';

/** Longest step handed to a model; a frame longer than MAX_FRAME is cut short instead of exploding. */
const STEP = 1 / 240;
const MAX_FRAME = 0.1;
const TRACE = 360;

/**
 * One running experiment. The state lives outside React: the 3D scene reads `s` and `v` every frame,
 * the panels subscribe and are told about new readings about eight times a second.
 */
export class Sim<S = unknown> {
  v: Values;
  s: S;
  r: Readings;
  rows: Readings[] = [];
  done: Set<string>;
  running: boolean;
  speed = 1;
  /** clock of the experiment and of the page */
  t = 0;
  wall = 0;
  /** counts every reset, so scenes can clear trails */
  epoch = 0;
  traces: Record<string, Float32Array> = {};
  traceLen = 0;
  traceDt = 1 / 30;
  private traceAt = 0;
  private carry = 0;
  private lastPublish = 0;
  private listeners = new Set<() => void>();
  private snap = 0;

  constructor(readonly def: LabDef<S>, saved: string[] = []) {
    this.v = Object.fromEntries(def.params.map((p) => [p.id, p.initial]));
    this.s = def.init(this.v);
    this.r = def.read(this.s, this.v);
    this.running = !!def.timed && def.autoplay !== false;
    this.done = new Set(saved);
    for (const tr of def.trace ?? []) this.traces[tr.id] = new Float32Array(TRACE);
  }

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  version = () => this.snap;
  publish() {
    this.r = this.def.read(this.s, this.v);
    this.snap++;
    this.listeners.forEach((f) => f());
  }

  num(id: string): number { const x = this.v[id]; return typeof x === 'number' ? x : 0; }

  set(id: string, value: Value) {
    if (this.v[id] === value) return;
    this.v = { ...this.v, [id]: value };
    const p = this.def.params.find((q) => q.id === id);
    if (p?.restarts) this.restart(); else this.publish();
  }

  restart() {
    this.s = this.def.init(this.v);
    this.t = 0; this.carry = 0; this.traceLen = 0; this.traceAt = 0; this.epoch++;
    this.publish();
  }

  reset() {
    this.v = Object.fromEntries(this.def.params.map((p) => [p.id, p.initial]));
    this.running = !!this.def.timed && this.def.autoplay !== false;
    this.speed = 1;
    this.restart();
  }

  toggle(on = !this.running) { this.running = on; this.publish(); }
  setSpeed(x: number) { this.speed = x; this.publish(); }
  act() { this.def.action?.run(this.s, this.v, (id, value) => this.set(id, value)); if (this.def.timed) this.running = true; this.publish(); }

  /** a row for the measurement table: parameters and readings together */
  row(): Readings {
    const out: Readings = {};
    for (const [k, x] of Object.entries(this.v)) if (typeof x !== 'boolean') out[k] = x;
    return { ...out, ...this.def.read(this.s, this.v) };
  }
  record() { this.rows = [...this.rows, this.row()].slice(-40); this.publish(); }
  drop(i: number) { this.rows = this.rows.filter((_, k) => k !== i); this.publish(); }
  clearRows() { this.rows = []; this.publish(); }

  frame(dt: number) {
    const d = Math.min(dt, MAX_FRAME);
    this.wall += d;
    if (this.running && this.def.step) {
      this.carry += d * this.speed;
      const h = STEP * Math.max(1, this.speed);
      while (this.carry >= h) {
        this.def.step(this.s, this.v, h);
        this.t += h;
        this.carry -= h;
        this.sample(h);
      }
    }
    if (this.wall - this.lastPublish > 0.12 && (this.running || this.def.step)) {
      this.lastPublish = this.wall;
      this.publish();
    }
  }

  private sample(h: number) {
    if (!this.def.trace?.length) return;
    this.traceAt += h;
    if (this.traceAt < this.traceDt) return;
    this.traceAt -= this.traceDt;
    const now = this.def.read(this.s, this.v);
    for (const tr of this.def.trace) {
      const a = this.traces[tr.id];
      if (this.traceLen >= TRACE) a.copyWithin(0, 1);
      a[Math.min(this.traceLen, TRACE - 1)] = Number(now[tr.id]) || 0;
    }
    if (this.traceLen < TRACE) this.traceLen++;
  }
}
