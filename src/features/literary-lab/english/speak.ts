/** English text-to-speech through the browser. No React, no network. */
const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

export const canSpeak = () => synth() !== null;

/** Speaks English text, cancelling anything already playing. rate: 1 = normal, 0.6 = slow. */
export function speak(text: string, rate = 1) {
  const s = synth();
  if (!s) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = s.getVoices();
  const voice = voices.find((v) => v.lang === 'en-US' && v.localService) ?? voices.find((v) => v.lang.startsWith('en'));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-US';
  u.rate = rate;
  s.speak(u);
}
