// Question and answer with a worker: every message has an id, a time limit, and one reply.

export type Reply = { id: number; ok: boolean; error?: string };

export function talkTo<R extends Reply>(worker: Worker) {
  const waiting = new Map<number, { ok: (r: R) => void; fail: (e: Error) => void }>();
  let next = 0;
  const failAll = (why: string) => { waiting.forEach((w) => w.fail(new Error(why))); waiting.clear(); };
  worker.onmessage = (e: MessageEvent<R>) => {
    const w = waiting.get(e.data.id);
    waiting.delete(e.data.id);
    if (e.data.ok) w?.ok(e.data); else w?.fail(new Error(e.data.error));
  };
  worker.onerror = (e) => failAll(e.message || 'worker failed');
  return {
    ask: (msg: object, limitMs: number, transfer: Transferable[] = []) => new Promise<R>((resolve, reject) => {
      const id = ++next;
      const timer = setTimeout(() => { waiting.delete(id); reject(new Error('worker timeout')); }, limitMs);
      waiting.set(id, {
        ok: (r) => { clearTimeout(timer); resolve(r); },
        fail: (e) => { clearTimeout(timer); reject(e); },
      });
      worker.postMessage({ ...msg, id }, transfer);
    }),
    close: () => { failAll('closed'); worker.terminate(); },
  };
}
