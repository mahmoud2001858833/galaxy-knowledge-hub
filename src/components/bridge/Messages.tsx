import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCheck, ImagePlus, Loader2, Mail, MessageSquarePlus, SendHorizontal, Trash2, UserRound, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import {
  childTeachers, classParents, deleteDirectMessage, listConversations, listDirectMessages, markConversationRead, openConversation, sendDirectMessage,
} from './api';
import { EmptyState } from './BridgeLayout';
import { useConfirm } from './Confirm';
import { fmtDate, fmtTime, relTime, splitLinks, type ChildTeacher, type ClassParent, type Conversation, type DirectMessage } from './model';
import type { BridgeAccount } from './useBridgeAccount';

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

interface Contact { userId: string; studentId: string; title: string; subtitle: string }

/** Private teacher ↔ parent conversations about one child. ?c= opens a conversation; ?to=&child= starts one. */
export function MessagesPanel({ role, account }: { role: 'teacher' | 'parent'; account: BridgeAccount }) {
  const [params, setParams] = useSearchParams();
  const [convs, setConvs] = useState<Conversation[] | null>(null);
  const [picking, setPicking] = useState(false);
  const active = params.get('c');
  const child = account.child;

  const reload = useCallback(() => listConversations().then(setConvs).catch(() => setConvs([])), []);
  useEffect(() => { void reload(); }, [reload]);

  const open = useCallback((id: string | null) => {
    const next = new URLSearchParams(params);
    next.delete('to');
    if (id) next.set('c', id); else next.delete('c');
    setParams(next, { replace: !id });
    setPicking(false);
  }, [params, setParams]);

  // ?to=<teacher or parent>&child=<student>: open (or create) that conversation.
  const to = params.get('to');
  const toChild = params.get('child') ?? child?.student_user_id ?? null;
  useEffect(() => {
    if (!to || !toChild) return;
    openConversation(toChild, to).then((id) => { void reload(); open(id); }).catch(() => toast.error('تعذّر فتح المحادثة.'));
  }, [to, toChild]); // eslint-disable-line react-hooks/exhaustive-deps

  // Any new message in my conversations refreshes the list (RLS limits the stream to them).
  useEffect(() => {
    const ch = supabase.channel(`dm-list-${account.userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bridge_messages' }, () => { void reload(); })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [account.userId, reload]);

  // A parent sees the conversations about the child chosen at the top.
  const shown = useMemo(() => (convs ?? []).filter((c) => c.my_role === role && (role === 'teacher' || !child || c.student_user_id === child.student_user_id)), [convs, role, child]);
  const current = shown.find((c) => c.id === active) ?? (convs ?? []).find((c) => c.id === active) ?? null;

  return (
    <section className="grid h-[72vh] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-sm md:grid-cols-[300px_1fr]">
      <aside className={cn('flex min-h-0 flex-col border-border md:border-e', current && 'hidden md:flex')}>
        <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="font-bold">{picking ? 'محادثة جديدة' : 'الرسائل الخاصة'}</h2>
          <button type="button" onClick={() => setPicking((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary/40" aria-pressed={picking}>
            {picking ? <><X className="h-3.5 w-3.5" />إلغاء</> : <><MessageSquarePlus className="h-3.5 w-3.5" />جديدة</>}
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {picking ? (
            <ContactPicker role={role} account={account} onPick={(c) => openConversation(c.studentId, c.userId).then((id) => { void reload(); open(id); }).catch(() => toast.error('تعذّر فتح المحادثة.'))} />
          ) : convs === null ? (
            <div className="grid h-full place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : shown.length === 0 ? (
            <div className="p-2"><EmptyState icon={Mail} title="ما في رسائل بعد"
              text={role === 'parent' ? 'اضغط «جديدة» واختر معلم ابنك لترسل له رسالة خاصة.' : 'اضغط «جديدة» واختر ولي أمر أحد طلابك.'} /></div>
          ) : (
            <ul className="space-y-1">
              {shown.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => open(c.id)}
                    className={cn('flex w-full items-start gap-3 rounded-2xl p-3 text-start transition-colors', c.id === active ? 'bg-primary/10' : 'hover:bg-muted')}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{c.other_name.replace(/^أ\.\s*/, '').trim()[0]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold">{c.other_name}</span>
                        {c.last_message_at && <span className="shrink-0 text-[10px] text-muted-foreground">{relTime(c.last_message_at)}</span>}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{role === 'teacher' ? `ولي أمر ${c.student_name}` : c.other_subject || `بخصوص ${c.student_name}`}</span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className={cn('min-w-0 flex-1 truncate text-xs', c.unread ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                          {c.last_sender === account.userId && 'أنت: '}{c.last_body ?? 'لا رسائل بعد'}
                        </span>
                        {c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{c.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {current ? (
        <Thread key={current.id} conv={current} userId={account.userId} onBack={() => open(null)} onRead={reload} />
      ) : (
        <div className="hidden place-items-center bg-background/60 p-6 md:grid">
          <EmptyState icon={Mail} title="اختر محادثة"
            text={role === 'parent' ? 'رسائلك مع معلمي ابنك، لا يراها غيركما.' : 'رسائلك مع أولياء أمور طلابك، لا يراها غيركما.'} />
        </div>
      )}
    </section>
  );
}

function ContactPicker({ role, account, onPick }: { role: 'teacher' | 'parent'; account: BridgeAccount; onPick: (c: Contact) => void }) {
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const child = account.child;
  useEffect(() => {
    if (role === 'parent') {
      if (!child) { setContacts([]); return; }
      childTeachers(child.student_user_id).then((ts: ChildTeacher[]) => setContacts(ts.map((t) => ({
        userId: t.teacher_user_id, studentId: child.student_user_id, title: `أ. ${t.teacher_name}`, subtitle: `${t.subject}${t.homeroom ? ' · مربّي الصف' : ''}`,
      })))).catch(() => setContacts([]));
    } else {
      classParents().then((ps: ClassParent[]) => setContacts(ps.map((p) => ({
        userId: p.parent_user_id, studentId: p.student_user_id, title: p.parent_name, subtitle: `ولي أمر ${p.student_name} · ${p.grade} (${p.section})`,
      })))).catch(() => setContacts([]));
    }
  }, [role, child]);

  if (contacts === null) return <div className="grid h-32 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  if (!contacts.length) {
    return (
      <p className="p-3 text-sm leading-relaxed text-muted-foreground">
        {role === 'parent'
          ? (child?.grade ? 'لم يسجّل أي معلم صفَّ ابنك على المنصة بعد.' : 'ابنك لم يسجّل صفه وشعبته في جسر التواصل بعد، فلا نعرف معلميه.')
          : 'لا يوجد أولياء أمور مرتبطون بطلاب صفوفك بعد. يربط الطالب ولي أمره برمز من حسابه.'}
      </p>
    );
  }
  return (
    <ul className="space-y-1">
      {contacts.map((c) => (
        <li key={`${c.userId}-${c.studentId}`}>
          <button type="button" onClick={() => onPick(c)} className="flex w-full items-center gap-3 rounded-2xl p-3 text-start hover:bg-muted">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-foreground"><UserRound className="h-4 w-4" /></span>
            <span className="min-w-0"><span className="block truncate text-sm font-bold">{c.title}</span><span className="block truncate text-xs text-muted-foreground">{c.subtitle}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Thread({ conv, userId, onBack, onRead }: { conv: Conversation; userId: string; onBack: () => void; onRead: () => void }) {
  const confirm = useConfirm();
  const [msgs, setMsgs] = useState<DirectMessage[] | null>(null);
  const [text, setText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const read = useCallback(() => markConversationRead(conv.id).then(onRead).catch(() => {}), [conv.id, onRead]);

  useEffect(() => {
    let alive = true;
    listDirectMessages(conv.id).then((m) => { if (alive) { setMsgs(m); if (m.some((x) => x.sender_id !== userId && !x.read_at)) void read(); } })
      .catch(() => alive && setMsgs([]));
    const ch = supabase.channel(`dm-${conv.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bridge_messages', filter: `conversation_id=eq.${conv.id}` }, (p) => {
        const m = p.new as DirectMessage;
        setMsgs((list) => (list && !list.some((x) => x.id === m.id) ? [...list, m] : list));
        if (m.sender_id !== userId) void read();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bridge_messages', filter: `conversation_id=eq.${conv.id}` }, (p) => {
        const m = p.new as DirectMessage;
        setMsgs((list) => list?.map((x) => (x.id === m.id ? m : x)) ?? list);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'bridge_messages' }, (p) => {
        const id = (p.old as { id?: number }).id;
        if (id) setMsgs((list) => list?.filter((x) => x.id !== id) ?? list);
      })
      .subscribe();
    return () => { alive = false; void supabase.removeChannel(ch); };
  }, [conv.id, userId, read]);

  useLayoutEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs]);

  async function send() {
    if (sending || (!text.trim() && !image)) return;
    setSending(true);
    try {
      const m = await sendDirectMessage(conv.id, userId, text, image);
      setMsgs((list) => (list && !list.some((x) => x.id === m.id) ? [...list, m] : list));
      setText(''); setImage(null);
    } catch (e) { toast.error(String((e as Error).message).slice(0, 140)); }
    finally { setSending(false); }
  }

  async function remove(m: DirectMessage) {
    if (!(await confirm({ title: 'حذف الرسالة؟', text: 'تُحذف الرسالة ما دامت لم تُقرأ بعد.' }))) return;
    try { await deleteDirectMessage(m.id); setMsgs((list) => list?.filter((x) => x.id !== m.id) ?? list); }
    catch (e) { toast.error(String((e as Error).message)); }
  }

  return (
    <div className="flex min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <button type="button" onClick={onBack} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted md:hidden" aria-label="رجوع للمحادثات"><ArrowRight className="h-5 w-5" /></button>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-from to-brand-to text-sm font-bold text-primary-foreground">{conv.other_name.replace(/^أ\.\s*/, '').trim()[0]}</span>
        <div className="min-w-0">
          <h3 className="truncate font-bold">{conv.other_name}</h3>
          <p className="truncate text-xs text-muted-foreground">{conv.my_role === 'teacher' ? `ولي أمر ${conv.student_name}` : `${conv.other_subject ?? ''} · بخصوص ${conv.student_name}`}</p>
        </div>
      </header>

      <div ref={scroller} className="flex-1 space-y-1 overflow-y-auto bg-background/60 px-3 py-4 sm:px-5">
        {msgs === null ? (
          <div className="grid h-full place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : msgs.length === 0 ? (
          <div className="grid h-full place-items-center"><EmptyState icon={Mail} title="ابدأ المحادثة" text="رسالة خاصة لا يراها إلا أنتما." /></div>
        ) : msgs.map((m, i) => {
          const own = m.sender_id === userId;
          const prev = msgs[i - 1];
          const newDay = !prev || !sameDay(prev.created_at, m.created_at);
          return (
            <div key={m.id}>
              {newDay && <div className="my-3 flex justify-center"><span className="rounded-full bg-muted px-3 py-1 text-[11px] font-semibold text-muted-foreground">{fmtDate(m.created_at)}</span></div>}
              <div className={cn('group mt-1.5 flex items-end gap-2', own ? 'flex-row-reverse' : 'flex-row')}>
                <div className={cn('max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%]',
                  own ? 'rounded-bl-md bg-primary text-primary-foreground' : 'rounded-br-md border border-border bg-card')}>
                  {m.image_url && (
                    <a href={m.image_url} target="_blank" rel="noopener noreferrer" className="my-1 block overflow-hidden rounded-xl">
                      <img src={m.image_url} alt="" loading="lazy" className="max-h-64 w-full object-cover" />
                    </a>
                  )}
                  {m.body && (
                    <p className="whitespace-pre-line break-words leading-relaxed">
                      {splitLinks(m.body).map((p, k) => p.href
                        ? <a key={k} href={p.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2" dir="ltr">{p.href}</a>
                        : <span key={k}>{p.text}</span>)}
                    </p>
                  )}
                  <p className={cn('mt-0.5 flex items-center gap-1 text-[10px]', own ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                    {fmtTime(m.created_at)}
                    {own && <CheckCheck className={cn('h-3 w-3', m.read_at ? 'opacity-100' : 'opacity-40')} aria-label={m.read_at ? 'قُرئت' : 'لم تُقرأ بعد'} />}
                  </p>
                </div>
                {own && !m.read_at && (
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
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={4000} placeholder="اكتب رسالة خاصة…"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
            className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm outline-none" />
          <button type="button" onClick={send} disabled={sending || (!text.trim() && !image)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow disabled:opacity-40" aria-label="إرسال">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4 -scale-x-100" />}
          </button>
        </div>
      </footer>
    </div>
  );
}
