/// <reference lib="webworker" />
// Depth picture of the camera image, and what it says about the floor ahead (spatial/ground.ts).
// Off the page's thread, and only on the graphics card: on the processor a picture takes over a second
// on a phone, and a smaller one is too coarse to trust.
import * as ort from 'onnxruntime-web/webgpu';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import { readGround, type GroundPose, type GroundReading } from './spatial/ground';

type Ask = { id: number; type: 'load'; model: string } | { id: number; type: 'read'; bitmap: ImageBitmap; pose: GroundPose };
export type DepthReply = { id: number; ok: boolean; error?: string; reading?: GroundReading };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const CACHE = 'blind-eye-depth-v1';
const SHORT_SIDE = 252; // multiples of 14, the model's patch
const LONG_SIDE = 448;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let session: ort.InferenceSession | null = null;
let canvas: OffscreenCanvas | null = null;

/** Kept on the phone after the first time, so that it also works where there is no network. */
async function modelBytes(url: string): Promise<ArrayBuffer> {
  const cache = await caches.open(CACHE).catch(() => null);
  const kept = await cache?.match(url);
  if (kept) return kept.arrayBuffer();
  const res = await fetch(url);
  // a missing file comes back as the app's HTML page
  if (!res.ok || /text\/html/.test(res.headers.get('content-type') ?? '')) throw new Error(`model ${res.status}`);
  await cache?.put(url, res.clone()).catch(() => {}); // no room left: works, but downloads again next time
  return res.arrayBuffer();
}

async function load(url: string) {
  if (session) return;
  const adapter = await (navigator as unknown as { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu?.requestAdapter();
  if (!adapter?.features.has('shader-f16')) throw new Error('unsupported');
  ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, scope.location.href).href };
  ort.env.wasm.numThreads = 1;
  ort.env.logLevel = 'error';
  session = await ort.InferenceSession.create(await modelBytes(url), { executionProviders: ['webgpu'] });
}

async function read(bitmap: ImageBitmap, pose: GroundPose): Promise<GroundReading> {
  if (!session) throw new Error('not ready');
  const ratio = Math.max(bitmap.width, bitmap.height) / Math.min(bitmap.width, bitmap.height);
  const long = Math.min(LONG_SIDE, Math.round((SHORT_SIDE * ratio) / 14) * 14);
  const [w, h] = bitmap.width < bitmap.height ? [SHORT_SIDE, long] : [long, SHORT_SIDE];
  if (!canvas || canvas.width !== w || canvas.height !== h) canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no canvas');
  ctx.drawImage(bitmap, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const input = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) input[c * n + i] = (px[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  const tensor = new ort.Tensor('float32', input, [1, 3, h, w]);
  const out = (await session.run({ [session.inputNames[0]]: tensor }))[session.outputNames[0]];
  try {
    return readGround({ data: out.data as Float32Array, w: Number(out.dims[2]), h: Number(out.dims[1]) }, pose);
  } finally {
    tensor.dispose();
    out.dispose();
  }
}

scope.onmessage = async (e: MessageEvent<Ask>) => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      await load(m.model);
      scope.postMessage({ id: m.id, ok: true } satisfies DepthReply);
      return;
    }
    const reading = await read(m.bitmap, m.pose).finally(() => m.bitmap.close());
    scope.postMessage({ id: m.id, ok: true, reading } satisfies DepthReply);
  } catch (err) {
    scope.postMessage({ id: m.id, ok: false, error: err instanceof Error ? err.message : String(err) } satisfies DepthReply);
  }
};
