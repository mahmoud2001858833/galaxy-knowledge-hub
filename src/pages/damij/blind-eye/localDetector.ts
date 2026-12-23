// On-device object detection using TensorFlow.js + COCO-SSD.
// Loaded lazily so it never blocks initial render.

export type DetectedObject = {
  label: string;
  score: number;
  x: number; // normalized 0..1 (left)
  y: number; // normalized 0..1 (top)
  w: number; // normalized 0..1
  h: number; // normalized 0..1
};

type Detector = { detect: (video: HTMLVideoElement, max: number) => Promise<DetectedObject[]>; close: () => void };
let detectorPromise: Promise<Detector> | null = null;

/** Load the detector once. A failed load is not remembered: the next call tries again. */
export function ensureDetector(): Promise<Detector> {
  if (!detectorPromise) {
    const p = canUseWorker() ? workerDetector() : pageDetector();
    detectorPromise = p;
    p.catch(() => { if (detectorPromise === p) detectorPromise = null; });
  }
  return detectorPromise;
}

/** Drop a detector that stopped answering, so that the next `ensureDetector` starts a new one. */
export function resetDetector() {
  void detectorPromise?.then((d) => d.close()).catch(() => {});
  detectorPromise = null;
}

const canUseWorker = () => {
  try {
    return typeof Worker !== 'undefined' && typeof createImageBitmap === 'function'
      && typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('webgl2');
  } catch { return false; }
};

/** Model and pictures live in a worker, so nothing here can hold up the page. */
async function workerDetector(): Promise<Detector> {
  const worker = new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module' });
  type Reply = { id: number; ok: boolean; error?: string; objects?: DetectedObject[] };
  const waiting = new Map<number, { ok: (r: Reply) => void; fail: (e: Error) => void }>();
  let next = 0;
  const failAll = (why: string) => { waiting.forEach((w) => w.fail(new Error(why))); waiting.clear(); };
  worker.onmessage = (e: MessageEvent<Reply>) => {
    const w = waiting.get(e.data.id);
    waiting.delete(e.data.id);
    if (e.data.ok) w?.ok(e.data); else w?.fail(new Error(e.data.error));
  };
  worker.onerror = (e) => failAll(e.message || 'worker failed');
  const ask = (msg: object, limitMs: number, transfer: Transferable[] = []) => new Promise<Reply>((resolve, reject) => {
    const id = ++next;
    const timer = setTimeout(() => { waiting.delete(id); reject(new Error('detector timeout')); }, limitMs);
    waiting.set(id, {
      ok: (r) => { clearTimeout(timer); resolve(r); },
      fail: (e) => { clearTimeout(timer); reject(e); },
    });
    worker.postMessage({ ...msg, id }, transfer);
  });
  const close = () => { failAll('closed'); worker.terminate(); };
  try {
    await ask({ type: 'load' }, 180_000); // 68 MB on a slow connection
  } catch (e) {
    close();
    throw e;
  }
  return {
    close,
    async detect(video, max) {
      const bitmap = await createImageBitmap(video);
      return (await ask({ type: 'detect', bitmap, max }, 8000, [bitmap])).objects ?? [];
    },
  };
}

/** Browsers without graphics in workers (iPhones before iOS 17): the small model, on the page. */
async function pageDetector(): Promise<Detector> {
  const [tf, , , cocoSsd] = await Promise.all([
    import('@tensorflow/tfjs-core'),
    import('@tensorflow/tfjs-backend-cpu'),
    import('@tensorflow/tfjs-backend-webgl'),
    import('@tensorflow-models/coco-ssd'),
  ]);
  if (!(await tf.setBackend('webgl'))) throw new Error('no webgl');
  await tf.ready();
  const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
  return {
    close: () => model.dispose(),
    async detect(video, max) {
      const vw = video.videoWidth, vh = video.videoHeight;
      return (await model.detect(video, max, 0.55)).map((p) => ({
        label: p.class, score: p.score ?? 0,
        x: p.bbox[0] / vw, y: p.bbox[1] / vh, w: p.bbox[2] / vw, h: p.bbox[3] / vh,
      }));
    },
  };
}

const HAZARD_LABELS = new Set([
  'person', 'car', 'truck', 'bus', 'motorcycle', 'bicycle', 'dog', 'cat',
  'chair', 'bench', 'potted plant', 'traffic light', 'stop sign', 'fire hydrant',
  'dining table', 'couch', 'bed', 'suitcase', 'backpack', 'handbag', 'stairs', 'door'
]);

const LABEL_AR: Record<string, string> = {
  person: 'شخص', car: 'سيارة', truck: 'شاحنة', bus: 'حافلة',
  motorcycle: 'دراجة نارية', bicycle: 'دراجة', dog: 'كلب', cat: 'قطة',
  chair: 'كرسي', bench: 'مقعد', 'potted plant': 'نبتة', 'traffic light': 'إشارة مرور',
  'stop sign': 'لافتة قف', 'fire hydrant': 'صنبور إطفاء', 'dining table': 'طاولة',
  couch: 'أريكة', bed: 'سرير', suitcase: 'حقيبة سفر', backpack: 'حقيبة ظهر',
  handbag: 'حقيبة يد', door: 'باب', wall: 'جدار', stairs: 'درج',
  bottle: 'قارورة', cup: 'كوب', fork: 'شوكة', knife: 'سكين', spoon: 'ملعقة',
  bowl: 'وعاء', banana: 'موزة', apple: 'تفاحة', sandwich: 'شطيرة',
  orange: 'برتقالة', broccoli: 'بروكلي', carrot: 'جزرة', pizza: 'بيتزا',
  donut: 'دونات', cake: 'كعكة', toilet: 'مرحاض', tv: 'شاشة',
  laptop: 'حاسوب محمول', mouse: 'فأرة', remote: 'جهاز تحكم', keyboard: 'لوحة مفاتيح',
  'cell phone': 'هاتف محمول', microwave: 'ميكروويف', oven: 'فرن', toaster: 'محمصة',
  sink: 'مغسلة', refrigerator: 'ثلاجة', book: 'كتاب', clock: 'ساعة',
  vase: 'مزهرية', scissors: 'مقص', 'teddy bear': 'دمية', 'hair drier': 'مجفف شعر',
  toothbrush: 'فرشاة أسنان', umbrella: 'مظلة', horse: 'حصان', sheep: 'خروف', cow: 'بقرة'
};

export function labelToArabic(en: string): string {
  const clean = (en || '').toLowerCase().trim();
  return LABEL_AR[clean] || en;
}

export async function detectFromVideo(
  video: HTMLVideoElement,
  maxObjects = 8,
): Promise<DetectedObject[]> {
  if (!video.videoWidth || !video.videoHeight) return [];
  return (await ensureDetector()).detect(video, maxObjects);
}

/** Critical hazard: large object in the lower-middle of the frame = imminent collision. */
export function detectImmediateHazard(objs: DetectedObject[]): DetectedObject | null {
  let worst: DetectedObject | null = null;
  let worstScore = 0;
  for (const o of objs) {
    if (!HAZARD_LABELS.has(o.label)) continue;
    const cx = o.x + o.w / 2;
    const cy = o.y + o.h / 2;
    // Only the lower 60% of frame and roughly centered (within 25%-75% horizontally).
    if (cy < 0.4) continue;
    if (cx < 0.2 || cx > 0.8) continue;
    // Risk = area * verticality * score.
    const area = o.w * o.h;
    if (area < 0.08) continue; // earlier warning — smaller objects now trigger
    const risk = area * (cy) * (o.score);
    if (risk > worstScore) { worstScore = risk; worst = o; }
  }
  return worst;
}

/** The recognised objects as a sentence, or null when there are none (which is not "the way is clear"). */
export function summarizeScene(objs: DetectedObject[], lang: string): string | null {
  if (!objs || objs.length === 0) return null;
  const counts: Record<string, number> = {};
  for (const o of objs) {
    const name = lang === 'ar' ? labelToArabic(o.label) : o.label;
    counts[name] = (counts[name] || 0) + 1;
  }
  const items = Object.entries(counts).map(([name, count]) => count > 1 ? `${count} ${name}` : name);
  return lang === 'ar' ? `أرى أمامك: ${items.join('، ')}.` : `I can see: ${items.join(', ')}.`;
}
