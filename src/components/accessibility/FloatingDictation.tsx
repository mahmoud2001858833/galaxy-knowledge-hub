import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GlobalVoiceInput } from './GlobalVoiceInput';

/** كبسولة «الإدخال الصوتي» العائمة. كانت تعرض اسم بس (ملاحظة المدقق 2هـ)؛ هلأ فيها ميكروفون
 * بيكتب الكلام بآخر حقل نص ضغط عليه المستخدم (بحث، مساعد، نموذج…).
 * بنستعمل التعرّف على الكلام بالمتصفح إذا موجود (كروم/إيدج/سفاري)، وإلا خدمة التحويل بالخادم. */

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLElement;
const TEXT_INPUTS = new Set(['text', 'search', 'email', 'url', 'tel', '']);

function isTextField(el: Element | null): el is Field {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) return TEXT_INPUTS.has(el.type) && !el.readOnly && !el.disabled;
  return el instanceof HTMLElement && el.isContentEditable;
}

/** إدخال نص بطريقة بتحدّث state تبع React (الـ setter الأصلي + حدث input). */
function insertText(el: Field, text: string) {
  el.focus();
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const before = el.value.slice(0, start);
    const sep = before && !/\s$/.test(before) ? ' ' : '';
    const next = before + sep + text + el.value.slice(end);
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, next);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    const caret = (before + sep + text).length;
    el.setSelectionRange?.(caret, caret);
  } else {
    document.execCommand('insertText', false, text);
  }
}

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
const getRecognitionCtor = (): (new () => Recognition) | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => Recognition) | null;
};

export function FloatingDictation({ onClose }: { onClose: () => void }) {
  const lastField = useRef<Field | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const [fieldLabel, setFieldLabel] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<'ar-JO' | 'en-US'>('ar-JO');
  const Ctor = getRecognitionCtor();

  // تذكّر آخر حقل نص تركّز عليه المستخدم
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element | null;
      if (el?.closest('[data-dictation-pill]')) return;
      if (isTextField(el)) {
        lastField.current = el;
        const label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || 'حقل نص';
        setFieldLabel(label.length > 28 ? label.slice(0, 28) + '…' : label);
      }
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);

  useEffect(() => () => recRef.current?.stop(), []);

  const write = useCallback((text: string) => {
    const el = lastField.current;
    if (!el || !el.isConnected) {
      toast.info('اضغط على مربع الكتابة أولاً، بعدين احكي.');
      return;
    }
    insertText(el, text.trim());
  }, []);

  const toggle = () => {
    if (listening) { recRef.current?.stop(); return; }
    if (!lastField.current?.isConnected) { toast.info('اضغط على مربع الكتابة اللي بدك تكتب فيه، بعدين اضغط الميكروفون.'); return; }
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) write(e.results[i][0].transcript);
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast.error('اسمح للمتصفح باستخدام الميكروفون من شريط العنوان.');
      else if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error('ما قدرنا نسمعك، جرّب مرة ثانية.');
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try { rec.start(); setListening(true); } catch { setListening(false); }
  };

  return (
    <div
      data-dictation-pill
      data-no-tts="true"
      className="fixed bottom-[calc(5rem+var(--bottom-nav))] left-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl border border-border bg-card p-2 text-xs text-card-foreground shadow-xl"
      // ما نسرق التركيز من الحقل لما نضغط على الكبسولة
      onMouseDown={(e) => { if ((e.target as HTMLElement).tagName !== 'SELECT') e.preventDefault(); }}
    >
      {Ctor ? (
        <Button
          size="icon"
          onClick={toggle}
          variant={listening ? 'destructive' : 'default'}
          className={cn('h-10 w-10 shrink-0 rounded-full', listening && 'animate-pulse')}
          aria-label={listening ? 'إيقاف الإملاء الصوتي' : 'ابدأ الإملاء الصوتي'}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </Button>
      ) : (
        <GlobalVoiceInput onTranscript={write} size="md" className="shrink-0" />
      )}
      <div className="min-w-0 px-1 leading-tight">
        <p className="font-bold">{listening ? 'عم نسمعك… احكِ' : 'الإدخال الصوتي'}</p>
        <p className="truncate text-[11px] text-muted-foreground">
          {fieldLabel ? <>بيكتب في: «{fieldLabel}»</> : 'اضغط على أي مربع كتابة، بعدين على الميكروفون'}
        </p>
      </div>
      {Ctor && (
        <button
          type="button"
          onClick={() => setLang((l) => (l === 'ar-JO' ? 'en-US' : 'ar-JO'))}
          className="shrink-0 rounded-lg border border-border px-2 py-1 text-[11px] font-bold hover:bg-muted"
          aria-label="تبديل لغة الإملاء"
          disabled={listening}
        >
          {lang === 'ar-JO' ? 'عربي' : 'EN'}
        </button>
      )}
      <Button size="icon" variant="ghost" onClick={() => { recRef.current?.stop(); onClose(); }} className="h-7 w-7 shrink-0 rounded-lg text-muted-foreground" aria-label="إخفاء الإدخال الصوتي">
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
