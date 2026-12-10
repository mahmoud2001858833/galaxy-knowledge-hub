import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { ArrowLeft, Compass, Copy, Maximize2, Mic, MicOff, Minimize2, RotateCcw, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { resilientStreamingService } from '@/services/resilientStreamingService';
import { cn } from '@/lib/utils';
import {
  currentPage, isKnownPath, labGuideIndex, normalizeAr, searchGuide, staticGuideIndex, type GuideLink,
} from '@/features/guide/guideIndex';

/**
 * «مرشد آفاق»: the corner guide on every page.
 * - Knows the page the student is on and builds its map from the platform's own config + published experiments,
 *   so every «افتح» button is a real page (the model may only link with [[/path|label]] from that map).
 * - "Where is X?" questions are answered instantly from the map, no AI call.
 * - Lessons/homework go to the AI with a short, step-by-step brief; when the AI is unreachable, the map still answers.
 * - The chat survives page changes (sessionStorage).
 */

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  links?: GuideLink[];
  suggestions?: string[];
}

const STORE_KEY = 'afaq-guide:chat:v2';
const NAV_WORDS = ['وين', 'فين', 'افتح', 'انتقل', 'اذهب', 'خذني', 'وديني', 'رابط', 'كيف اوصل', 'كيف ادخل', 'بدي اروح', 'وين بلاقي', 'وين الاقي'];
const PAGE_Q = 'شو بقدر أعمل بهاي الصفحة؟';

const loadChat = (): Message[] => {
  try { return JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]') as Message[]; } catch { return []; }
};

/** Minimal markdown → sanitized HTML with design tokens only. */
function renderMarkdown(text: string) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = esc
    .replace(/^### (.*)$/gm, '<p class="mt-2 font-black text-primary">$1</p>')
    .replace(/^## (.*)$/gm, '<p class="mt-2 text-base font-black text-foreground">$1</p>')
    .replace(/^# (.*)$/gm, '<p class="mt-2 text-base font-black text-foreground">$1</p>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-foreground">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="rounded bg-secondary px-1 font-mono text-xs" dir="ltr">$1</code>')
    .replace(/\$([^$\n]+)\$/g, '<span class="rounded bg-primary/10 px-1 font-mono text-xs text-primary" dir="ltr">$1</span>')
    .replace(/^\s*(?:([-•*])|(\d+)[.)])\s+(.*)(?:\n|$)/gm, (_m, _b, n, body) =>
      `<span class="my-1 flex gap-1.5"><span class="shrink-0 font-bold text-primary">${n ? `${n}.` : '•'}</span><span>${body}</span></span>`)
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\n/g, '<br/>');
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['br', 'p', 'strong', 'code', 'span'], ALLOWED_ATTR: ['class', 'dir'] });
}

/** Pull [[/path|label]] links out of the model's text; keep only real pages. */
function extractLinks(text: string, index: GuideLink[]): { text: string; links: GuideLink[] } {
  const links: GuideLink[] = [];
  const clean = text.replace(/\[\[\s*(\/[^\]|\s]*)\s*(?:\|\s*([^\]]+?))?\s*\]\]/g, (_m, path: string, label?: string) => {
    const hit = index.find((l) => l.path === path) ?? (isKnownPath(path, index) ? { title: label || path, path, description: '', group: '' } : null);
    if (hit && !links.some((l) => l.path === hit.path)) links.push(hit);
    return hit ? `**${label?.trim() || hit.title}**` : (label?.trim() ?? '');
  });
  return { text: clean, links };
}

export const PlatformGuideAssistant: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const [messages, setMessages] = useState<Message[]>(loadChat);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [labs, setLabs] = useState<GuideLink[]>([]);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const recognitionRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const staticIndex = useMemo(() => staticGuideIndex(), []);
  const index = useMemo(() => [...staticIndex, ...labs], [staticIndex, labs]);
  const here = useMemo(() => currentPage(location.pathname, index), [location.pathname, index]);

  useEffect(() => { sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30))); }, [messages]);
  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, open, busy]);

  // name + experiment list, only once the guide is first opened
  useEffect(() => {
    if (!open) return;
    let alive = true;
    labGuideIndex().then((l) => { if (alive) setLabs(l); });
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user || !alive) return;
      const { data } = await supabase.from('profiles').select('full_name, username').eq('id', user.id).maybeSingle();
      const n = (data?.full_name || data?.username || '').trim().split(/\s+/)[0];
      if (alive && n) setName(n);
    });
    return () => { alive = false; };
  }, [open]);

  const speak = useCallback((text: string, id: string) => {
    const synth = window.speechSynthesis;
    if (!synth) { toast.error('القراءة الصوتية مش مدعومة بهالمتصفح'); return; }
    if (speakingId === id) { synth.cancel(); setSpeakingId(null); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[#*`$]/g, '').replace(/\[\[[^\]]*\]\]/g, ''));
    u.lang = 'ar-SA';
    const v = synth.getVoices().find((x) => x.lang.startsWith('ar'));
    if (v) u.voice = v;
    u.onend = u.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    synth.speak(u);
  }, [speakingId]);

  const add = (m: Message) => setMessages((prev) => [...prev, m]);
  const patch = (id: string, p: Partial<Message>) => setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...p } : m)));

  const send = async (raw?: string) => {
    const q = (raw ?? input).trim();
    if (!q || busy) return;
    setInput('');
    add({ id: `u${Date.now()}`, text: q, isUser: true });
    const botId = `b${Date.now()}`;
    const nq = normalizeAr(q);

    // 1) "What can I do on this page?": answered from the map.
    if (q === PAGE_Q) {
      const siblings = here ? index.filter((l) => l.group === here.group && l.path !== here.path).slice(0, 3) : [];
      add({
        id: botId, isUser: false,
        text: here
          ? `أنت الآن بصفحة **${here.title}**.\n${here.description || ''}\n\nإذا علقت بأي إشي فيها اسألني عنه مباشرة. وهاي صفحات قريبة منها ممكن تفيدك:`
          : 'هاي الصفحة مش من الأقسام الرئيسية، بس بقدر أدلّك على أي قسم. هاي أهم الأقسام:',
        links: here ? siblings : staticIndex.filter((l) => l.group === 'الأقسام').slice(0, 4),
        suggestions: ['وين ألاقي تجارب صفي؟', 'اشرحلي مفهوم بطريقة بسيطة'],
      });
      return;
    }

    // 2) "Where is X?": instant answer from the map.
    const matches = searchGuide(q, index, 4);
    if (matches.length && NAV_WORDS.some((w) => nq.includes(normalizeAr(w)))) {
      add({ id: botId, isUser: false, text: 'لقيتلك هدول، اضغط «افتح» وبوصلك:', links: matches });
      return;
    }

    // 3) Everything else: the AI, with the page and a map it may link to.
    setBusy(true);
    add({ id: botId, isUser: false, text: '' });
    const relatedLabs = searchGuide(q, labs, 6);
    const map = [...staticIndex, ...relatedLabs].map((l) => `- ${l.title}: ${l.path}${l.description ? ` (${l.description.slice(0, 70)})` : ''}`).join('\n');
    const systemInstruction = `أنت «مرشد آفاق»، المرشد الذكي داخل منصة «آفاق العلم»، منصة تعليمية أردنية للطالب والمعلم وولي الأمر على المنهاج الأردني.
الطالب: ${name || 'غير مسجّل الدخول'}.
الصفحة اللي هو فيها الآن: ${here ? `«${here.title}» (${here.path}): ${here.description}` : location.pathname}.

مهمتك:
1. تدلّه على المكان الصحيح بالمنصة.
2. تساعده يفهم درس أو مفهوم: اشرح ببساطة وبخطوات مرقّمة ومثال من الحياة. بالواجبات والمسائل لا تعطِ الجواب النهائي مباشرة: امشِ معه خطوة خطوة واسأله سؤال يقرّبه من الحل، إلا إذا طلب يتأكد من جوابه.
3. تساعده ينظم وقته ويخفف توتر الامتحانات بخطوات عملية.

قواعد:
- اكتب بعربية بسيطة وواضحة، وبتقدر تستعمل لمسة خفيفة من اللهجة الأردنية. خليك مختصر: من 60 لـ 150 كلمة، إلا إذا طلب شرح مفصّل.
- لما تقترح صفحة اكتبها بالضبط بهالشكل: [[المسار|اسم الصفحة]]، ومن القائمة تحت فقط. ممنوع تخترع مسارات. إذا ما في صفحة مناسبة لا تحط رابط.
- لا تخترع معلومات عن المنصة مش موجودة بالقائمة.
- إذا حكى عن إيذاء نفسه أو خطر عليه: ردّ بلطف، وشجّعه يحكي فوراً مع شخص بالغ بثق فيه، واذكر خط مساندة الطفل والأسرة في الأردن 110، وصفحة [[/psychological-guide|المرشد النفسي]].
- اختم بسؤال قصير واحد يساعده يكمل.

صفحات المنصة:
${map}`;

    const history = messages.slice(-6).filter((m) => m.text).map((m) => ({ role: (m.isUser ? 'user' : 'model') as 'user' | 'model', content: m.text }));
    try {
      await resilientStreamingService.streamAI({
        prompt: q,
        systemInstruction,
        chatHistory: history,
        temperature: 0.5,
        maxOutputTokens: 900,
        onChunk: (_d, full) => patch(botId, { text: full.replace(/\[\[[^\]]*$/, '') }),
        onComplete: (full) => {
          const { text, links } = extractLinks(full, index);
          const extra = matches.filter((m) => !links.some((l) => l.path === m.path)).slice(0, Math.max(0, 2 - links.length));
          patch(botId, { text, links: [...links, ...extra], suggestions: ['وضّحلي أكثر بمثال', 'اعطيني سؤال أتدرب عليه'] });
          if (autoSpeak) speak(text, botId);
        },
      });
    } catch {
      patch(botId, {
        text: matches.length
          ? 'ما قدرت أوصل للمساعد الذكي هلأ، بس هاي صفحات بالمنصة مرتبطة بسؤالك:'
          : 'ما قدرت أوصل للمساعد الذكي هلأ. جرّب كمان شوي، أو سجّل دخولك إذا مش مسجّل.',
        links: matches,
      });
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    type SR = new () => { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void };
    const W = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) { toast.error('الإدخال الصوتي مش مدعوم بهالمتصفح'); return; }
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const r = new Ctor();
    r.lang = 'ar-JO';
    r.interimResults = false;
    r.onresult = (e) => { const t = e.results[0]?.[0]?.transcript; if (t) send(t); };
    r.onend = r.onerror = () => setListening(false);
    recognitionRef.current = r;
    try { r.start(); setListening(true); } catch { setListening(false); }
  };

  const go = (path: string) => { setOpen(false); navigate(path); };

  const greeting = `أهلاً${name ? ` ${name}` : ''}! أنا مرشد آفاق.\n${here ? `أنت الآن بـ **${here.title}**. ` : ''}بقدر أدلّك على أي مكان بالمنصة، أشرحلك درس خطوة خطوة، أو أساعدك ترتّب دراستك.`;
  const starters = [PAGE_Q, 'وين ألاقي تجارب صفي؟', 'اشرحلي مفهوم بطريقة بسيطة', 'بدي خطة مراجعة لامتحان', 'عندي توتر من الامتحانات'];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => { setOpen(true); window.setTimeout(() => inputRef.current?.focus(), 150); }}
          className="afaq-panel-in fixed bottom-[calc(1.25rem+var(--bottom-nav))] start-5 z-40 flex items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2.5 text-foreground shadow-xl transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="افتح مرشد آفاق"
        >
          <span className="relative grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground">
            <Compass className="h-4 w-4" />
            <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-card" />
          </span>
          <span className="text-start leading-tight">
            <span className="block text-xs font-black">مرشد آفاق</span>
            <span className="block max-w-[9rem] truncate text-[10px] text-muted-foreground">{here ? `مساعدة في ${here.title}` : 'اسألني أي إشي'}</span>
          </span>
        </button>
      )}

      {open && (
        <>
          <div className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm sm:hidden" onClick={() => setOpen(false)} aria-hidden />
          <section
            role="dialog"
            aria-label="مرشد آفاق"
            className={cn(
              'afaq-panel-in fixed z-50 flex flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl',
              wide ? 'inset-4 md:inset-10' : 'bottom-4 end-4 start-4 h-[620px] max-h-[86vh] sm:end-auto sm:w-[420px]',
            )}
          >
            {/* header */}
            <header className="afaq-on-color relative flex shrink-0 items-center gap-3 overflow-hidden bg-gradient-to-l from-brand-from to-brand-to px-4 py-3 text-white">
              <span aria-hidden className="pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent)]"><span className="afaq-mosaic afaq-mosaic-light block h-full w-full" /></span>
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30"><Compass className="h-5 w-5" /></span>
              <div className="relative min-w-0 flex-1">
                <p className="font-brand text-lg font-black leading-tight">مرشد آفاق</p>
                <p className="truncate text-[11px] text-white/85">{here ? `أنت الآن في: ${here.title}` : 'دليلك بالمنصة ومساعدك بالدراسة'}</p>
              </div>
              <div className="relative flex items-center gap-0.5">
                <button type="button" onClick={() => setAutoSpeak((v) => !v)} title={autoSpeak ? 'إيقاف القراءة التلقائية' : 'اقرأ الردود بصوت'} aria-pressed={autoSpeak} className={cn('grid h-8 w-8 place-items-center rounded-xl transition hover:bg-white/15', autoSpeak && 'bg-white/25')}>
                  {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button type="button" onClick={() => { window.speechSynthesis?.cancel(); setMessages([]); }} title="محادثة جديدة" className="grid h-8 w-8 place-items-center rounded-xl transition hover:bg-white/15"><RotateCcw className="h-4 w-4" /></button>
                <button type="button" onClick={() => setWide((v) => !v)} title={wide ? 'تصغير' : 'تكبير'} className="hidden h-8 w-8 place-items-center rounded-xl transition hover:bg-white/15 sm:grid">{wide ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</button>
                <button type="button" onClick={() => setOpen(false)} title="إغلاق" className="grid h-8 w-8 place-items-center rounded-xl transition hover:bg-white/15"><X className="h-4 w-4" /></button>
              </div>
            </header>

            {/* messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              <Bubble text={greeting} />
              {messages.length === 0 && (
                <div className="flex flex-wrap gap-1.5 ps-1">
                  {starters.map((s) => <Chip key={s} onClick={() => send(s)}>{s}</Chip>)}
                </div>
              )}
              {messages.map((m) => (
                m.isUser ? (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-ee-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground shadow-sm">{m.text}</p>
                  </div>
                ) : (
                  <div key={m.id} className="space-y-2">
                    {m.text ? <Bubble text={m.text} /> : <Typing />}
                    {!!m.links?.length && (
                      <ul className="space-y-1.5 ps-1">
                        {m.links.map((l) => (
                          <li key={l.path}>
                            <button type="button" onClick={() => go(l.path)} className="group flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-2.5 text-start shadow-sm transition hover:border-primary/40 hover:bg-secondary/50">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Sparkles className="h-4 w-4" /></span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-black text-foreground">{l.title}</span>
                                {l.description && <span className="block truncate text-[11px] text-muted-foreground">{l.description}</span>}
                              </span>
                              <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-primary">افتح <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" /></span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {m.text && !busy && (
                      <div className="flex flex-wrap items-center gap-1.5 ps-1">
                        <button type="button" onClick={() => speak(m.text, m.id)} className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"><Volume2 className="h-3.5 w-3.5" />{speakingId === m.id ? 'إيقاف' : 'اسمع'}</button>
                        <button type="button" onClick={() => { navigator.clipboard?.writeText(m.text); toast.success('تم النسخ'); }} className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"><Copy className="h-3.5 w-3.5" />نسخ</button>
                        {m.suggestions?.map((s) => <Chip key={s} onClick={() => send(s)}>{s}</Chip>)}
                      </div>
                    )}
                  </div>
                )
              ))}
              <div ref={endRef} />
            </div>

            {/* input */}
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex shrink-0 items-center gap-2 border-t border-border bg-card p-3">
              <button type="button" onClick={toggleMic} title={listening ? 'إيقاف الاستماع' : 'احكي بصوتك'} aria-pressed={listening}
                className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition', listening ? 'animate-pulse border-destructive bg-destructive text-destructive-foreground' : 'border-border bg-secondary text-foreground hover:bg-secondary/70')}>
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={busy}
                placeholder={listening ? 'عم بسمعك…' : 'اسأل عن درس، أو اكتب «وين…» لألاقيلك صفحة'}
                className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30 disabled:opacity-60"
                aria-label="سؤالك للمرشد"
              />
              <button type="submit" disabled={!input.trim() || busy} title="إرسال" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow transition hover:opacity-90 disabled:opacity-40">
                <Send className="h-4 w-4 -scale-x-100" />
              </button>
            </form>
          </section>
        </>
      )}
    </>
  );
};

const Bubble: React.FC<{ text: string }> = ({ text }) => (
  <div className="max-w-[92%] rounded-2xl rounded-es-sm border border-border bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-sm"
    dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />
);

const Chip: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className="rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/15">{children}</button>
);

const Typing = () => (
  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-es-sm border border-border bg-card px-4 py-3 shadow-sm" aria-label="المرشد يكتب">
    {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${i * 150}ms` }} />)}
  </div>
);

export default PlatformGuideAssistant;
