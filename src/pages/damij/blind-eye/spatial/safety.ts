// What Blind Eye may and may not say about the way ahead. One rule runs through this file: the app
// reports what it recognised; it never says that a direction is clear, because it cannot know that.

import type { DetectedObject } from '../localDetector';
import type { FrameState } from './frameCheck';
import { stepsText, type MapObject } from './worldMap.ts';

type Lang = 'ar' | 'en';
const pick = (lang: string): Lang => (lang === 'ar' ? 'ar' : 'en');

/** Fixed safety sentences (prepared in the natural voice ahead of time). */
export const SAFETY = {
  ar: {
    cane: 'أبقِ عصاك معك، فأنا لا أرى كل شيء.',
    nothingRecognised: 'لم أتعرف على شيء هنا. تحسس بعصاك.',
    sceneUnknown: 'لم أتعرف على شيء واضح أمامك، وهذا لا يعني أن الطريق خالٍ. تحسس بعصاك قبل أن تتقدم.',
    mayMissMore: 'وقد توجد أشياء أخرى لم أتعرف عليها.',
    noDetector: 'التحذير السريع من العوائق لا يعمل الآن. اعتمد على عصاك.',
    detectorBack: 'التحذير السريع من العوائق يعمل الآن.',
    offline: 'انقطع الإنترنت. أنبهك من بعض الأشياء الكبيرة فقط، ولا أرى الدرج ولا الحفر. اعتمد على عصاك.',
    offlineNoDetector: 'انقطع الإنترنت، ولا أستطيع التحذير من العوائق الآن. اعتمد على عصاك.',
    cloudDown: 'التعرف على الدرج والأبواب متوقف الآن. اعتمد على عصاك.',
    cloudBack: 'عاد التعرف على المكان.',
    dailyLimit: 'انتهى حد الاستخدام اليومي، فلا أستطيع التعرف على الدرج والأبواب. اعتمد على عصاك.',
    dark: 'المكان معتم ولا أرى بوضوح. تحسس بعصاك.',
    covered: 'لا أرى شيئاً. قد تكون الكاميرا مغطاة أو أمام حائط قريب.',
    screenMaySleep: 'قد تنطفئ شاشة الهاتف وتتوقف الكاميرا. اجعل مدة إطفاء الشاشة أطول من إعدادات هاتفك.',
    wasHidden: 'كانت الكاميرا متوقفة أثناء خروجك من الصفحة. عدت الآن.',
    groundOn: 'كشف الدرج والحفر يعمل الآن. هو جديد وقد يخطئ، فأبقِ عصاك معك.',
    groundOff: 'كشف الدرج والحفر لا يعمل الآن. اعتمد على عصاك.',
    offlineGround: 'انقطع الإنترنت. ما زلت أنبهك من بعض العوائق والدرج والحفر، وقد أخطئ. اعتمد على عصاك.',
    floorLost: 'انتبه! لا أتبين الأرض أمامك. توقف وتحسس بعصاك.',
    aimDown: 'أمل الهاتف إلى الأسفل قليلاً كي أرى الأرض أمامك.',
    arrivedDrop: 'قف. وصلت إلى حافة الدرج. تحسسها بعصاك قبل أن تخطو.',
  },
  en: {
    cane: "Keep your cane with you: I can't see everything.",
    nothingRecognised: "I didn't recognise anything here. Check with your cane.",
    sceneUnknown: "I didn't recognise anything ahead. That doesn't mean the way is clear: check with your cane before you move.",
    mayMissMore: 'There may be other things I did not recognise.',
    noDetector: 'Quick obstacle warnings are not working right now. Rely on your cane.',
    detectorBack: 'Quick obstacle warnings are working now.',
    offline: "The internet is off. I can only warn about some large objects, and I can't see stairs or holes. Rely on your cane.",
    offlineNoDetector: "The internet is off and I can't warn about obstacles right now. Rely on your cane.",
    cloudDown: 'I cannot recognise stairs and doors right now. Rely on your cane.',
    cloudBack: 'I can recognise the place again.',
    dailyLimit: "Today's usage limit is reached, so I can't recognise stairs and doors. Rely on your cane.",
    dark: "It's dark and I can't see clearly. Check with your cane.",
    covered: "I can't see anything. The camera may be covered, or facing a wall close by.",
    screenMaySleep: 'The phone screen may turn off and stop the camera. Set a longer screen timeout in your phone settings.',
    wasHidden: 'The camera was off while you were away from this page. I am back now.',
    groundOn: 'Stair and hole detection is working now. It is new and can be wrong, so keep your cane with you.',
    groundOff: 'Stair and hole detection is not working right now. Rely on your cane.',
    offlineGround: 'The internet is off. I still warn about some obstacles, stairs and holes, and I can be wrong. Rely on your cane.',
    floorLost: "Careful! I can't make out the floor ahead. Stop and check with your cane.",
    aimDown: 'Tilt the phone down a little so I can see the floor ahead.',
    arrivedDrop: 'Stop. You are at the edge of the stairs. Feel it with your cane before you step.',
  },
} as const;

export const safetyText = (key: keyof (typeof SAFETY)['ar'], lang: string): string => SAFETY[pick(lang)][key];

export const frameText = (state: Exclude<FrameState, 'ok'>, lang: string) => safetyText(state, lang);

// ------------------------------------------------------------------ stairs and steps

const DOWN = /نازل|للأسفل|لأسفل|إلى الأسفل|هابط|\bdown/i;

/** How close stairs or a step must be before we interrupt the user (metres). */
export const DROP_FAR = 3;
export const DROP_NEAR = 1.7;

export function dropWarning(m: Pick<MapObject, 'kind' | 'label'>, dist: number, lang: string): string {
  const l = pick(lang);
  const down = DOWN.test(m.label);
  const steps = stepsText(dist, l);
  if (l === 'ar') {
    const name = m.kind === 'step' ? 'عتبة' : down ? 'درج نازل' : 'درج';
    return `${dist <= DROP_NEAR ? 'قف!' : 'انتبه!'} ${name} أمامك، تقريباً بعد ${steps}. تحسس بعصاك.`;
  }
  const name = m.kind === 'step' ? 'a step' : down ? 'stairs going down' : 'stairs';
  return `${dist <= DROP_NEAR ? 'Stop!' : 'Careful!'} There ${m.kind === 'step' ? 'is' : 'are'} ${name} ahead, about ${steps} away. Check with your cane.`;
}

// ------------------------------------------------------------------ the floor ahead (ground.ts)

/** What was measured, never a name: from one picture stairs, a hole and an edge look alike. */
export function groundWarning(kind: 'drop' | 'end' | 'obstacle', dist: number, lang: string): string {
  const l = pick(lang);
  const steps = stepsText(dist, l);
  if (l === 'ar') {
    if (kind === 'end') return `أمامك حائط أو حافة، تقريباً بعد ${steps}. تحسس بعصاك.`;
    if (kind === 'obstacle') return `انتبه! عائق أمامك، تقريباً بعد ${steps}. تحسس بعصاك.`;
    return `${dist <= DROP_NEAR ? 'قف!' : 'انتبه!'} الأرض أمامك تنخفض، تقريباً بعد ${steps}. قد يكون درجاً نازلاً أو حفرة. تحسس بعصاك.`;
  }
  if (kind === 'end') return `A wall or an edge ahead, about ${steps} away. Check with your cane.`;
  if (kind === 'obstacle') return `Careful! Something is in the way, about ${steps} ahead. Check with your cane.`;
  return `${dist <= DROP_NEAR ? 'Stop!' : 'Careful!'} The floor drops ahead, about ${steps} away. It may be stairs going down or a hole. Check with your cane.`;
}

// ------------------------------------------------------------------ close obstacles

const VEHICLES = ['car', 'truck', 'bus', 'motorcycle', 'bicycle', 'train'];

/** Distance (m) at which an object straight ahead is announced; faster walkers are told earlier. */
export function hazardRange(label: string, walking: boolean, speed: 'slow' | 'normal' | 'fast' = 'normal'): number {
  const base = !walking ? 0.7 : speed === 'slow' ? 1.1 : speed === 'fast' ? 1.8 : 1.3;
  return VEHICLES.includes(label) ? Math.max(3, base) : base;
}

/**
 * The side that looks freer than the other, or null when something recognised is there too. This is
 * only a hint to try with the cane, never an instruction to step that way.
 */
export function sideToTry(hazard: DetectedObject, all: DetectedObject[], distanceOf: (o: DetectedObject) => number | null): 'left' | 'right' | null {
  const side = hazard.x + hazard.w / 2 < 0.5 ? 'right' : 'left';
  const taken = all.some((o) => {
    if (o === hazard) return false;
    const edge = side === 'right' ? o.x + o.w > 0.6 : o.x < 0.4;
    const d = distanceOf(o);
    return edge && (d == null || d < 2.5);
  });
  // the obstacle itself reaches the edge of the picture on that side
  const filled = side === 'right' ? hazard.x + hazard.w > 0.9 : hazard.x < 0.1;
  return taken || filled ? null : side;
}
