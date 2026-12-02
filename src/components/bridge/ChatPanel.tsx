import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Loader2, MessageCircle, SendHorizontal, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { deleteMessage, listMessages, sendMessage } from './api';
import { EmptyState } from './BridgeLayout';
import { useConfirm } from './Confirm';
import { classLabel, fmtDate, fmtTime, splitLinks, type BridgeRole, type ChatMessage, type ClassRef } from './model';

const ROLE_BADGE: Record<string, { label: string; tone: string }> = {
  teacher: { label: 'معلم', tone: 'bg-primary/10 text-primary' },
  parent: { label: 'ولي أمر', tone: 'bg-success/10 text-success' },
  student: { label: 'طالب', tone: 'bg-warning/10 text-warning' },
};

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();
const initials = (name: string) => name.replace(/^أ\.\s*/, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(' ');

export function ChatPanel({ role, cls, school, userId, username }: { role: BridgeRole; cls: ClassRef; school: string; userId: string; username: string }) {
  const confirm = useConfirm();
  const [msgs, setMsgs] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  useEffect(() => {
    let alive = true;
    setMsgs(null);
    stick.current = true;
    listMessages(cls, school).then((m) => alive && setMsgs(m)).catch((e) => { if (alive) { toast.error(String(e.message)); setMsgs([]); } });
    const mine = (m: Partial<ChatMessage>) => m.school_name === school && m.grade === cls.grade && m.section === cls.section;
    const channel = supabase
      .channel(`bridge-chat-${school}-${cls.grade}-${cls.section}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'class_chat_messages' }, (p) => {
        const m = p.new as ChatMessage;
        if (mine(m)) setMsgs((list) => (list && !list.some((x) => x.id === m.id) ? [...list, m] : list));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'class_chat_messages' }, (p) => {
        const id = (p.old as { id?: string }).id;
        if (id) setMsgs((list) => list?.filter((x) => x.id !== id) ?? list);
      })
      .subscribe();
    return () => { alive = false; void supabase.removeChannel(channel); };
  }, [cls.grade, cls.section, school]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const onScroll = () => {
    const el = scroller.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const grow = () => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  async function send() {
    if ((!text.trim() && !image) || sending) return;
    setSending(true);
    try {
      const m = await sendMessage({ cls, school, userId, username, role, text, image });
      stick.current = true;
      setMsgs((list) => (list && !list.some((x) => x.id === m.id) ? [...list, m] : list));
      setText(''); setImage(null);
      requestAnimationFrame(grow);
    } catch (e) {
      toast.error(String((e as Error).message).slice(0, 140));
    } finally {
      setSending(false);
    }
  }

  async function remove(m: ChatMessage) {
    if (!(await confirm({ title: 'حذف الرسالة؟' }))) return;
    try { await deleteMessage(m.id); setMsgs((list) => list?.filter((x) => x.id !== m.id) ?? list); }
    catch (e) { toast.error(String((e as Error).message)); }
  }

  return (
    <section className="flex h-[70vh] min-h-[460px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <header className="flex items-center gap-3 border-b border-border px-5 py-3.5">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><MessageCircle className="h-5 w-5" /></span>
        <div className="min-w-0">
          <h2 className="font-bold">دردشة الصف {classLabel(cls)}</h2>
          <p className="truncate text-xs text-muted-foreground">{school} · المعلمون والطلاب وأولياء الأمور</p>
        </div>
      </header>

      <div ref={scroller} onScroll={onScroll} className="flex-1 space-y-1 overflow-y-auto bg-background/60 px-3 py-4 sm:px-5">
        {msgs === null ? (
          <div className="grid h-full place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : msgs.length === 0 ? (
          <div className="grid h-full place-items-center"><EmptyState icon={MessageCircle} title="ابدأ المحادثة" text="أول رسالة بتظهر لكل أعضاء الصف: المعلمين والطلاب وأولياء الأمور." /></div>
        ) : msgs.map((m, i) => {
          const own = m.user_id === userId;
          const prev = msgs[i - 1];
          const newDay = !prev || !sameDay(prev.created_at, m.created_at);
          const grouped = !newDay && prev && prev.user_id === m.user_id && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
          const badge = ROLE_BADGE[m.user_type] ?? ROLE_BADGE.parent;
          return (
            <div key={m.id}>
              {newDay && (
                <div className="my-3 flex justify-center"><span className="rounded-full bg-muted px-3 py-1 text-[11px] font-semibold text-muted-foreground">{fmtDate(m.created_at)}</span></div>
              )}
              <div className={cn('group flex items-end gap-2', own ? 'flex-row-reverse' : 'flex-row', grouped ? 'mt-0.5' : 'mt-3')}>
                {!own && (
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold', badge.tone, grouped && 'invisible')}>{initials(m.username)}</span>
                )}
                <div className={cn('max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[65%]',
                  own ? 'rounded-bl-md bg-primary text-primary-foreground' : 'rounded-br-md border border-border bg-card')}>
                  {!own && !grouped && (
                    <p className="mb-0.5 flex items-center gap-1.5 text-xs font-bold">
                      {m.username}<span className={cn('rounded-full px-1.5 py-px text-[10px] font-semibold', badge.tone)}>{badge.label}</span>
                    </p>
                  )}
                  {m.image_url && (
                    <a href={m.image_url} target="_blank" rel="noopener noreferrer" className="my-1 block overflow-hidden rounded-xl">
                      <img src={m.image_url} alt="" loading="lazy" className="max-h-64 w-full object-cover" />
                    </a>
                  )}
                  {m.message_text && (
                    <p className="whitespace-pre-line break-words leading-relaxed">
                      {splitLinks(m.message_text).map((p, k) => p.href
                        ? <a key={k} href={p.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2" dir="ltr">{p.href}</a>
                        : <span key={k}>{p.text}</span>)}
                    </p>
                  )}
                  <p className={cn('mt-0.5 text-[10px]', own ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{fmtTime(m.created_at)}</p>
                </div>
                {own && (
                  <button type="button" onClick={() => remove(m)} className="mb-1 rounded-full p-1.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100" aria-label="حذف الرسالة">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <footer className="border-t border-border p-3">
        {preview && (
          <div className="relative mb-2 w-fit">
            <img src={preview} alt="" className="h-20 rounded-xl border border-border object-cover" />
            <button type="button" onClick={() => setImage(null)} className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-foreground text-background" aria-label="إزالة الصورة"><X className="h-3.5 w-3.5" /></button>
          </div>
        )}
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-1.5 focus-within:border-primary/60">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { setImage(e.target.files?.[0] ?? null); e.target.value = ''; }} />
          <button type="button" onClick={() => fileRef.current?.click()} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="أرفق صورة">
            <ImagePlus className="h-5 w-5" />
          </button>
          <textarea
            ref={taRef}
            value={text}
            onChange={(e) => { setText(e.target.value); grow(); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
            rows={1}
            maxLength={2000}
            placeholder="اكتب رسالة للصف…"
            className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm outline-none"
          />
          <button type="button" onClick={send} disabled={sending || (!text.trim() && !image)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow disabled:opacity-40" aria-label="إرسال">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4 -scale-x-100" />}
          </button>
        </div>
      </footer>
    </section>
  );
}
