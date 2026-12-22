/**
 * Python (Pyodide) in a Web Worker, shared by the Python and SQL labs. The page never freezes: a run that
 * passes its time limit is stopped by ending the worker, and the next run starts a new one.
 */
const VERSION = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/';

const SOURCE = `
let ready;
const load = () => ready ??= (async () => {
  importScripts('${VERSION}pyodide.js');
  return loadPyodide({ indexURL: '${VERSION}' });
})();
self.onmessage = async ({ data }) => {
  const { id, code, packages, stdin } = data;
  try {
    const py = await load();
    if (packages && packages.length) await py.loadPackage(packages);
    self.postMessage({ id, type: 'started' });
    let out = '', cut = false;
    const write = (s) => { if (out.length < 20000) out += s + '\\n'; else cut = true; };
    const lines = [...(stdin || [])];
    py.setStdout({ batched: write });
    py.setStderr({ batched: write });
    py.setStdin({ stdin: () => (lines.length ? lines.shift() : null) });
    const globals = py.globals.get('dict')();
    let error = null, result = null;
    try {
      const r = await py.runPythonAsync(code, { globals, filename: 'program.py' });
      result = r === undefined || r === null ? null : String(r);
      if (r && r.destroy) r.destroy();
    } catch (e) { error = String(e.message || e); }
    py.runPython('import sys; sys.stdout.flush(); sys.stderr.flush()');
    globals.destroy();
    self.postMessage({ id, type: 'done', out, cut, error, result });
  } catch (e) { ready = undefined; self.postMessage({ id, type: 'failed', error: String(e && e.message || e) }); }
};`;

export interface PyResult {
  /** Everything printed. */
  out: string;
  /** The last lines of Python's traceback, or null. */
  error: string | null;
  /** The value of the last expression as text, or null. */
  result: string | null;
  /** Too long: the run was stopped. */
  timedOut: boolean;
  /** Python itself could not be loaded (no internet connection, usually). */
  unavailable: boolean;
  /** Output passed the limit and was cut. */
  cut: boolean;
}

let worker: Worker | null = null;
let queue: Promise<unknown> = Promise.resolve();
let seq = 0;

const stop = () => { worker?.terminate(); worker = null; };

function start(): Worker {
  if (worker) return worker;
  const url = URL.createObjectURL(new Blob([SOURCE], { type: 'text/javascript' }));
  worker = new Worker(url);
  URL.revokeObjectURL(url);
  return worker;
}

const EMPTY: PyResult = { out: '', error: null, result: null, timedOut: false, unavailable: false, cut: false };

/** Runs one program. Runs are queued, so two calls never mix their output. The first call downloads Python (about 10 MB). */
export function runPython(code: string, opts: { packages?: string[]; stdin?: string[]; limitMs?: number; loadLimitMs?: number } = {}): Promise<PyResult> {
  const job = () => new Promise<PyResult>((resolve) => {
    const id = ++seq;
    let w: Worker;
    try { w = start(); } catch { resolve({ ...EMPTY, unavailable: true }); return; }
    let timer = window.setTimeout(() => finish({ ...EMPTY, unavailable: true }, true), opts.loadLimitMs ?? 90_000);
    const finish = (r: PyResult, kill = false) => {
      window.clearTimeout(timer);
      w.removeEventListener('message', onMessage);
      w.removeEventListener('error', onError);
      if (kill) stop();
      resolve(r);
    };
    const onError = () => finish({ ...EMPTY, unavailable: true }, true);
    const onMessage = ({ data }: MessageEvent) => {
      if (data.id !== id) return;
      if (data.type === 'started') {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => finish({ ...EMPTY, timedOut: true }, true), opts.limitMs ?? 8000);
      } else if (data.type === 'done') finish({ ...EMPTY, out: data.out, cut: data.cut, error: data.error, result: data.result });
      else finish({ ...EMPTY, unavailable: true }, true);
    };
    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);
    w.postMessage({ id, code, packages: opts.packages, stdin: opts.stdin });
  });
  const next = queue.then(job, job);
  queue = next;
  return next;
}

/** True once Python has been asked for in this visit, so a tool can say «جارٍ تحميل بايثون» only the first time. */
export const isPythonLoaded = () => worker !== null;
