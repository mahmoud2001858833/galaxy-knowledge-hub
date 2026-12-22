import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  HelpCircle,
  Loader2,
  Palette,
  RefreshCw,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LabChoice } from '@/features/science-lab/LabKit';
import { supabase } from '@/integrations/supabase/client';
import { FAMOUS_ARTISTS } from '@/data/artistsData';
import { toast } from 'sonner';
import { ArtFormattedReply } from './ArtFormattedReply';

type QuestionTheme = 'artists' | 'movements' | 'drawing' | 'design';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  retryQuery?: string;
}

const QUESTION_THEMES: readonly { id: QuestionTheme; label: string; questions: readonly string[] }[] = [
  {
    id: 'artists',
    label: 'الفنانون وتاريخ الفن',
    questions: [
      'ما الذي يميز تقنية السفوماتو عند ليوناردو دافنشي؟',
      'كيف وظّف مهنا الدرة وفخر النساء زيد التجريد في الفن الأردني؟',
      'كيف استخدم كارافاجيو ورامبرانت الضوء والظل لإبراز التعبير؟',
    ],
  },
  {
    id: 'movements',
    label: 'المدارس الفنية',
    questions: [
      'ما الفرق الأساسي بين الانطباعية وما بعد الانطباعية؟',
      'كيف غيّرت المدرسة التكعيبية نظرة الفنانين إلى المنظور؟',
      'ما السمات البصرية المشتركة في أعمال جماعة بغداد للفن الحديث؟',
    ],
  },
  {
    id: 'drawing',
    label: 'الرسم والظل والمنظور',
    questions: [
      'كيف أحدد مناطق الضوء والظل الخمس عند تظليل جسم كروي؟',
      'متى أستخدم منظور نقطة تلاش واحدة ومتى أحتاج إلى نقطتين؟',
      'كيف أضبط نسب ملامح الوجه عند رسم بورتريه أمامي؟',
    ],
  },
  {
    id: 'design',
    label: 'اللون والتكوين والتصميم',
    questions: [
      'كيف أختار لوحة ألوان متناغمة لملصق مدرسي دون تشتيت القارئ؟',
      'ما دور الفراغ السالب وقاعدة الأثلاث في تقوية التكوين؟',
      'كيف أكتب تأملا فنيا منظما في دفتر الفنان لتوثيق تطور عملي؟',
    ],
  },
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'أهلا بك في المساعد الفني. اسأل عن تاريخ الفن والمدارس التشكيلية وتقنيات الرسم والتظليل واللون والتصميم، أو اختر سؤالا مقترحا حسب الموضوع أدناه. تذكّر أن إجابات المساعد للاستئناس والتعلّم ولا تغني عن بحثك وتجربتك الخاصة.',
};

const AIForArt: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [theme, setTheme] = useState<QuestionTheme>('artists');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const requestSeqRef = useRef(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    window.requestAnimationFrame(() => {
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
    });
  };

  const sendQuestion = async (rawQuery: string, appendUserMessage = true) => {
    const query = rawQuery.trim();
    if (!query || loading) return;

    const seq = ++requestSeqRef.current;

    const contextMessages = messages.filter((m) => m.role !== 'error');
    const recent = contextMessages
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'الطالب' : 'المساعد'}: ${m.content.slice(0, 600)}`)
      .join('\n');

    if (appendUserMessage) {
      setMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: 'user', content: query },
      ]);
      setInput('');
    }
    setLoading(true);
    scrollToBottom();

    try {
      const { data, error } = await supabase.functions.invoke('art-service', {
        body: {
          action: 'ai-assistant',
          question: recent ? `سياق المحادثة السابقة:\n${recent}\n\nالسؤال الحالي: ${query}` : query,
        },
      });

      // Ignore late responses if the student pressed Stop or cleared the chat
      if (requestSeqRef.current !== seq) return;

      if (error || !data?.answer) {
        let reason = '';
        try {
          const j = await (error as { context?: Response } | null)?.context?.json();
          reason = j?.error ?? '';
        } catch {
          /* ignore */
        }
        throw new Error(reason || data?.error || 'لم يصل رد من المساعد الآلي.');
      }

      setMessages((prev) => [
        ...prev,
        { id: `asst-${Date.now()}`, role: 'assistant', content: String(data.answer) },
      ]);
      scrollToBottom();
    } catch (err: unknown) {
      if (requestSeqRef.current !== seq) return;
      const reason = err instanceof Error && err.message ? err.message : '';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          content: reason
            ? `تعذّر الوصول إلى المساعد الآلي حاليا (${reason}). يمكنك إعادة المحاولة بعد لحظات.`
            : 'تعذّر الوصول إلى المساعد الآلي حاليا. تحقق من الاتصال وأعد المحاولة.',
          retryQuery: query,
        },
      ]);
      scrollToBottom();
    } finally {
      if (requestSeqRef.current === seq) {
        setLoading(false);
      }
    }
  };

  const handleStop = () => {
    if (!loading) return;
    requestSeqRef.current += 1;
    setLoading(false);
    setMessages((prev) => [
      ...prev,
      {
        id: `stopped-${Date.now()}`,
        role: 'error',
        content: 'تم إيقاف انتظار الرد بناء على طلبك.',
        retryQuery: [...prev].reverse().find((m) => m.role === 'user')?.content,
      },
    ]);
  };

  const handleRetry = (errorMsgId: string, query: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== errorMsgId));
    void sendQuestion(query, false);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success('تم نسخ الرد.');
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      toast.error('تعذّر النسخ في هذا المتصفح.');
    }
  };

  const handleConfirmClear = () => {
    requestSeqRef.current += 1;
    setLoading(false);
    setMessages([WELCOME_MESSAGE]);
    setConfirmClear(false);
    toast.success('تم مسح المحادثة.');
  };

  const activeTheme = QUESTION_THEMES.find((t) => t.id === theme) ?? QUESTION_THEMES[0];

  return (
    <div className="space-y-5" dir="rtl">
      <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2.5 text-lg font-black text-foreground sm:text-xl">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow-sm">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>اسأل المساعد الفني</span>
            </CardTitle>

            <div className="flex items-center gap-2">
              {messages.length > 1 && !confirmClear && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmClear(true)}
                  className="h-8 gap-1.5 rounded-xl text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مسح المحادثة</span>
                </Button>
              )}

              {confirmClear && (
                <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                  <span className="font-bold text-destructive">مسح جميع الرسائل؟</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={handleConfirmClear}
                    className="h-6 rounded-lg px-2 text-[11px]"
                  >
                    نعم
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmClear(false)}
                    className="h-6 rounded-lg px-2 text-[11px]"
                  >
                    إلغاء
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* Suggested questions grouped by theme */}
          <div className="space-y-3 rounded-2xl border border-border bg-secondary/30 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <HelpCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>أسئلة مقترحة حسب الموضوع</span>
              </span>
              <LabChoice
                label="تصفية الأسئلة المقترحة حسب الموضوع"
                value={theme}
                options={QUESTION_THEMES.map((t) => ({ id: t.id, label: t.label }))}
                onChange={(v) => setTheme(v as QuestionTheme)}
              />
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
              {activeTheme.questions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => setInput(question)}
                  className="rounded-xl border border-border bg-card px-3 py-2.5 text-right text-xs font-medium leading-relaxed text-foreground transition hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {question}
                </button>
              ))}
            </div>

            {/* Quick artist chips */}
            <div className="border-t border-border/60 pt-2.5">
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <Palette className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>فنانون يمكنك الاستفسار عن أساليبهم:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FAMOUS_ARTISTS.slice(0, 10).map((artist) => (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() =>
                      setInput(`ما أبرز ما يميز أسلوب ${artist.nameAr} وكيف أتعلم منه في أعمالي؟`)
                    }
                    className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {artist.nameAr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chat messages list */}
          <div
            ref={listRef}
            aria-live="polite"
            className="max-h-[480px] min-h-[240px] space-y-3 overflow-y-auto rounded-2xl border border-border bg-background/60 p-3.5 sm:p-4"
          >
            {messages.map((message) => {
              if (message.role === 'user') {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground shadow-sm">
                      {message.content}
                    </div>
                  </div>
                );
              }

              if (message.role === 'error') {
                return (
                  <div key={message.id} className="flex justify-start">
                    <div
                      role="alert"
                      className="max-w-[90%] space-y-2.5 rounded-2xl rounded-bl-sm border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{message.content}</span>
                      </div>
                      {message.retryQuery && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={loading}
                          onClick={() => handleRetry(message.id, message.retryQuery!)}
                          className="h-7 gap-1.5 rounded-lg border-destructive/40 px-2.5 text-xs text-destructive hover:bg-destructive/10"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>إعادة المحاولة</span>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={message.id} className="flex justify-start">
                  <div className="max-w-[90%] space-y-2 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 shadow-sm">
                    <ArtFormattedReply text={message.content} />
                    {message.id !== 'welcome' && (
                      <div className="flex items-center justify-end border-t border-border/50 pt-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleCopy(message.id, message.content)}
                          className="h-7 gap-1 rounded-lg px-2 text-[11px] text-muted-foreground hover:text-foreground"
                        >
                          {copiedId === message.id ? (
                            <>
                              <Check className="h-3 w-3 text-success" aria-hidden="true" />
                              <span>تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>نسخ</span>
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                  <span>جار إعداد الإجابة...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input composer */}
          <div className="space-y-2">
            <label htmlFor="ai-art-question" className="sr-only">
              اكتب سؤالك الفني
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Textarea
                id="ai-art-question"
                placeholder="اكتب سؤالك عن فنان أو مدرسة فنية أو تقنية رسم وتصميم..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendQuestion(input);
                  }
                }}
                disabled={loading}
                rows={3}
                className="min-h-[76px] flex-1 resize-none rounded-2xl bg-background text-sm"
              />
              {loading ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleStop}
                  className="h-11 gap-2 rounded-2xl px-5 font-bold sm:h-[76px] sm:flex-col sm:gap-1"
                >
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span className="text-xs">إيقاف</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => void sendQuestion(input)}
                  disabled={!input.trim()}
                  className="h-11 gap-2 rounded-2xl px-6 font-bold sm:h-[76px] sm:flex-col sm:gap-1"
                >
                  <Send className="h-4 w-4 rotate-180" aria-hidden="true" />
                  <span className="text-xs">إرسال</span>
                </Button>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              اضغط Enter للإرسال، أو Shift + Enter لسطر جديد.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIForArt;
