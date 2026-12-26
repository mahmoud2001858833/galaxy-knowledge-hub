import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Loader2, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { geminiRequest } from '@/services/geminiTransport';
import type { Sim } from './sim';
import { fmt } from './format';

/** What the student sees right now, in words, so the answer is about this experiment and not a general one. */
function situation(sim: Sim): string {
  const p = sim.def.params.filter((q) => !q.show || q.show(sim.v)).map((q) => {
    const x = sim.v[q.id];
    return `${q.label}: ${q.kind === 'choice' ? q.options.find((o) => o.value === x)?.label ?? x : q.kind === 'switch' ? (x ? 'نعم' : 'لا') : `${fmt(x as number, q.digits ?? 2)} ${q.unit ?? ''}`}`;
  });
  const r = sim.def.readings.filter((q) => !q.show || q.show(sim.v)).map((q) => `${q.label}: ${fmt(sim.r[q.id], q.digits ?? 2)} ${q.unit ?? ''}`);
  return `الضبط: ${p.join('، ')}. القراءات: ${r.join('، ')}.`;
}

async function ask(sim: Sim, question: string): Promise<string | null> {
  const prompt = `أنت معلّم مختبر يساعد طالباً في المدرسة. التجربة: «${sim.def.title}». ${sim.def.aim}
${situation(sim)}
سؤال الطالب: ${question}
أجب بالعربية الفصحى المبسطة في أقل من 110 كلمات، واربط الجواب بالأرقام الظاهرة أمامه، واختم بشيء واحد يجرّبه الآن في هذه التجربة. لا تخترع أرقاماً غير المذكورة. لا تستخدم رموز LaTeX.`;
  try {
    const { url, headers } = await geminiRequest('gemini-3.1-flash-lite', { stream: false });
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 900 } }) });
    if (res.ok) {
      const j = await res.json();
      const t = j?.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text ?? '').join('').trim();
      if (t) return t;
    }
  } catch { /* try the other route */ }
  try {
    const { data, error } = await supabase.functions.invoke('ai-assistant', { body: { prompt, subject: sim.def.subject, useGemini: true } });
    if (!error && typeof data?.response === 'string' && data.response.trim()) return data.response;
  } catch { /* told to the student below */ }
  return null;
}

export function Ask({ sim }: { sim: Sim }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    setBusy(true); setFailed(false); setAnswer(null);
    const a = await ask(sim, text.trim());
    setBusy(false); setAnswer(a); setFailed(!a);
  };
  return (
    <section>
      <h3 className="font-bold">اسأل عن تجربتك</h3>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="مثال: لماذا تغيّرت القراءة؟" aria-label="سؤالك عن التجربة"
          className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-border bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <button type="submit" disabled={busy || !q.trim()} aria-label="إرسال السؤال" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground disabled:opacity-50">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 -scale-x-100" />}
        </button>
      </form>
      <button onClick={() => void send('اشرح لي ما يحدث أمامي الآن ولماذا.')} disabled={busy} className="mt-2 min-h-[36px] text-sm font-bold text-primary disabled:opacity-50">اشرح ما أراه الآن</button>
      {failed && <p className="mt-2 text-sm text-destructive">لم يصل جواب. تحقق من الاتصال بالإنترنت وأعد المحاولة.</p>}
      {answer && <div className="mt-3 space-y-2 leading-loose [&_li]:ms-5 [&_li]:list-disc"><ReactMarkdown>{answer}</ReactMarkdown><p className="text-xs text-muted-foreground">جواب من الذكاء الاصطناعي وقد يخطئ. القراءات والقوانين هنا محسوبة وليست منه.</p></div>}
    </section>
  );
}
