/// <reference lib="webworker" />
// The obstacle detector, off the page's thread: preparing the model keeps the graphics card and the
// thread busy for seconds (much longer on a weak phone), and on the page that froze the whole site.
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-cpu'; // coco-ssd picks the final boxes on the processor
import '@tensorflow/tfjs-backend-webgl';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

type Ask = { id: number; type: 'load' } | { id: number; type: 'detect'; bitmap: ImageBitmap; max: number };

const scope = self as unknown as DedicatedWorkerGlobalScope;
let model: cocoSsd.ObjectDetection | null = null;
let canvas: OffscreenCanvas | null = null;

async function load() {
  if (model) return;
  // without the graphics card one picture takes many seconds: a warning that late is worse than none
  if (!(await tf.setBackend('webgl'))) throw new Error('no webgl in worker');
  await tf.ready();
  // full mobilenet_v2: noticeably fewer wrong labels than the 'lite' variant, still real-time on phones
  model = await cocoSsd.load({ base: 'mobilenet_v2' });
}

scope.onmessage = async (e: MessageEvent<Ask>) => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      await load();
      scope.postMessage({ id: m.id, ok: true });
      return;
    }
    // the model looks at 300×300 anyway: a smaller picture is quicker to hand over and loses nothing
    const scale = Math.min(1, 640 / Math.max(m.bitmap.width, m.bitmap.height));
    const width = Math.round(m.bitmap.width * scale);
    const height = Math.round(m.bitmap.height * scale);
    if (!canvas || canvas.width !== width || canvas.height !== height) canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || !model) throw new Error('not ready');
    ctx.drawImage(m.bitmap, 0, 0, width, height);
    m.bitmap.close();
    const found = await model.detect(ctx.getImageData(0, 0, width, height), m.max, 0.55);
    // boxes as shares of the picture
    const objects = found.map((p) => ({
      label: p.class, score: p.score ?? 0,
      x: p.bbox[0] / width, y: p.bbox[1] / height, w: p.bbox[2] / width, h: p.bbox[3] / height,
    }));
    scope.postMessage({ id: m.id, ok: true, objects });
  } catch (err) {
    scope.postMessage({ id: m.id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
