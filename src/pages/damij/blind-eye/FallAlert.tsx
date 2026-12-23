import React from 'react';
import { Check, Phone } from 'lucide-react';

/**
 * Two halves of the screen, each one button. A web page cannot place a call by itself: the phone
 * opens its dialler and someone has to press the green button, so the words here say exactly that.
 */
const FallAlert: React.FC<{ ar: boolean; stage: 'asking' | 'calling'; seconds: number; phone: string; onCancel: () => void }> = ({ ar, stage, seconds, phone, onCancel }) => (
  <div
    role="alertdialog"
    aria-modal="true"
    aria-label={ar ? 'سقوط محتمل' : 'Possible fall'}
    className="fixed inset-0 z-[70] flex flex-col bg-black text-white"
    onTouchStart={(e) => e.stopPropagation()}
    onTouchEnd={(e) => e.stopPropagation()}
  >
    <button type="button" autoFocus onClick={onCancel} className="flex flex-1 flex-col items-center justify-center gap-3 bg-emerald-700 p-6 text-center">
      <Check className="h-16 w-16" aria-hidden />
      <span className="text-4xl font-black">{ar ? 'أنا بخير' : "I'm OK"}</span>
      <span className="text-lg">
        {stage === 'asking'
          ? (ar ? `شعرت بسقوط محتمل. ${seconds}` : `Possible fall detected. ${seconds}`)
          : (ar ? 'اضغط لإيقاف التنبيه' : 'Tap to stop the alarm')}
      </span>
    </button>
    <a href={`tel:${phone}`} className="flex flex-1 flex-col items-center justify-center gap-3 bg-red-700 p-6 text-center">
      <Phone className="h-16 w-16" aria-hidden />
      <span className="text-4xl font-black">{ar ? 'اتصل بالطوارئ' : 'Call for help'}</span>
      <span className="text-lg">{ar ? 'يفتح شاشة الاتصال، ثم اضغط زر الاتصال' : 'Opens the dialler, then press call'}</span>
      <span className="text-lg" dir="ltr">{phone}</span>
    </a>
  </div>
);

export default FallAlert;
