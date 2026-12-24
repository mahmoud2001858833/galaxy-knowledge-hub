// Fixed sentences, prepared in the natural voice ahead of time (see blind-eye-voice).

import { SAFETY } from './safety.ts';
import { STEP_M, stepsText } from './worldMap.ts';

/** Safety notices, prepared too: they matter most when the network is already gone. */
export const SAFETY_PHRASES: Record<'ar' | 'en', string[]> = { ar: Object.values(SAFETY.ar), en: Object.values(SAFETY.en) };

// obstacle right in front: fixed sentences so they play instantly in the same voice. A side is only
// ever something to try with the cane: the camera cannot promise that it is free.
export const HAZARD_PHRASES: Record<'ar' | 'en', string[]> = {
  ar: ['قف! يوجد شيء أمامك مباشرة.', 'جرّب جهة اليمين بعصاك.', 'جرّب جهة اليسار بعصاك.', 'تحسس بعصاك قبل أن تكمل.'],
  en: ['Stop! Something is right in front of you.', 'Try the right with your cane.', 'Try the left with your cane.', 'Check with your cane before you go on.'],
};

// said often: fetched in the natural voice before they are needed
export const COMMON_PHRASES: Record<'ar' | 'en', string[]> = {
  ar: [
    'مرحباً، أنا عين الأعمى.',
    'سأتعرف على المكان من حولك. أمسك الهاتف أمام صدرك والكاميرا للأمام، واستدر حول نفسك ببطء دورة كاملة. ستسمع نقرة مع كل لقطة.',
    'استمر بالدوران', 'نصف الدورة، استمر', 'انتهى المسح.', 'تحدث، أنا أستمع...',
    'لحظة، أصف ما أمامك...', 'لحظة، أقرأ النص...', 'لحظة، أتعرف على ما أمامك...', 'تم إلغاء التوجيه',
  ],
  en: [
    'Hello, this is Blind Eye.', 'Keep turning', 'Halfway, keep turning', 'Scan complete.', 'Speak, I am listening...',
  ],
};

// What is ahead, said while moving: the name and the distance are separate sentences, so each is
// prepared once and the whole is heard at once instead of waiting for a new recording.
export const aheadName = (label: string, lang: string) => (lang === 'ar' ? `أمامك ${label}.` : `Ahead: ${label}.`);
export const aheadSteps = (m: number, lang: string) => (lang === 'ar' ? `على بعد ${stepsText(m, 'ar')}.` : `${stepsText(m, 'en')} away.`);

/** A door that opened or closed in front of the user. Open says nothing about what is behind it. */
export const doorText = (open: boolean, lang: string) => (lang === 'ar'
  ? (open ? 'الباب أمامك مفتوح الآن. تحسس حافته بعصاك.' : 'الباب أمامك مغلق الآن.')
  : (open ? 'The door ahead is open now. Find its edge with your cane.' : 'The door ahead is closed now.'));

const STEPS = Array.from({ length: 10 }, (_, i) => (i + 1) * STEP_M);
const live = (l: 'ar' | 'en') => [doorText(true, l), doorText(false, l), ...STEPS.map((m) => aheadSteps(m, l))];
export const LIVE_PHRASES: Record<'ar' | 'en', string[]> = { ar: live('ar'), en: live('en') };
