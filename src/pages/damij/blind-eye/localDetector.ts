// On-device object detection using TensorFlow.js + COCO-SSD.
// Loaded lazily so it never blocks initial render.

import type * as cocoSsdNs from '@tensorflow-models/coco-ssd';

export type DetectedObject = {
  label: string;
  score: number;
  x: number; // normalized 0..1 (left)
  y: number; // normalized 0..1 (top)
  w: number; // normalized 0..1
  h: number; // normalized 0..1
};

let modelPromise: Promise<cocoSsdNs.ObjectDetection> | null = null;
let loaded = false;

export function isDetectorLoaded() { return loaded; }

export async function ensureDetector(): Promise<cocoSsdNs.ObjectDetection> {
  if (modelPromise) return modelPromise;
  modelPromise = (async () => {
    const [tf, cocoSsd] = await Promise.all([
      import('@tensorflow/tfjs'),
      import('@tensorflow-models/coco-ssd'),
    ]);
    // Prefer WebGL backend on mobile for speed.
    try { await tf.setBackend('webgl'); } catch {}
    await tf.ready();
    // full mobilenet_v2: noticeably fewer wrong labels than the 'lite' variant, still real-time on phones
    const m = await cocoSsd.load({ base: 'mobilenet_v2' });
    loaded = true;
    return m;
  })();
  // a failed download must not be remembered: the next call tries again
  modelPromise.catch(() => { modelPromise = null; });
  return modelPromise;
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
  const model = await ensureDetector();
  const preds = await model.detect(video, maxObjects, 0.55);
  const vw = video.videoWidth, vh = video.videoHeight;
  return preds.map((p) => ({
    label: p.class,
    score: p.score ?? 0,
    x: p.bbox[0] / vw,
    y: p.bbox[1] / vh,
    w: p.bbox[2] / vw,
    h: p.bbox[3] / vh,
  }));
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
