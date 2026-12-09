// Emails the Friday parent reports (weekly_reports, built by build_weekly_reports() in pg_cron).
//
// { scheduled: true }: called by pg_cron after the reports are built. It claims the reports of the last
// three days that were not emailed yet (sets emailed_at), for parents who did not turn the email off
// (parents.weekly_email), and sends one email per report. Safe to call by anyone: a report is only
// ever claimed once, and a failed send releases it for the next run.
//
// Sender: TEAM_EMAIL_FROM on a domain verified in Resend (same as team-task-email).
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

interface Week {
  name: string; from: string; to: string; activities: number; active_days: number; minutes: number; graded: number;
  acc: number | null; prev_acc: number | null;
  subjects: { subject: string; n: number; acc: number | null }[];
  exams: { title: string; pct: number | null }[];
  assignments: { due: number; done: number } | null;
  notes: { kind: string; teacher: string; text: string }[];
  alerts: { kind: string; details: Record<string, unknown> }[];
}

const NOTE: Record<string, string> = { positive: 'إشادة', concern: 'تنبيه', general: 'ملاحظة' };
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('ar-JO', { day: 'numeric', month: 'long', timeZone: 'Asia/Amman' });

function alertLine(a: Week['alerts'][number]): string {
  const d = a.details as Record<string, string | number>;
  if (a.kind === 'inactive') return `لا نشاط على المنصة منذ ${d.days} يوماً.`;
  if (a.kind === 'accuracy_drop') return `تراجعت الدقة من ${d.before}% إلى ${d.recent}% في الأسبوعين الأخيرين.`;
  if (a.kind === 'missed_assignments') return `${d.missed} واجبات لم تُسلَّم في الأسبوعين الأخيرين.`;
  return `علامة ${d.pct}% في امتحان «${d.exam}».`;
}

function html(w: Week, parent: string, link: string): string {
  const tile = (label: string, value: string) =>
    `<td style="width:25%;padding:6px"><div style="background:#f1f5f9;border-radius:12px;padding:12px;text-align:center"><div style="font-size:12px;color:#64748b">${label}</div><div style="font-size:22px;font-weight:bold;margin-top:4px">${esc(value)}</div></div></td>`;
  const delta = w.acc !== null && w.prev_acc !== null ? w.acc - w.prev_acc : null;
  const acc = w.acc === null ? '—' : `${w.acc}%${delta !== null ? ` (${delta >= 0 ? '+' : ''}${delta})` : ''}`;
  const hw = w.assignments && w.assignments.due ? `${w.assignments.done}/${w.assignments.due}` : '—';
  const list = (title: string, rows: string[]) => rows.length
    ? `<h3 style="margin:20px 0 8px;font-size:15px">${title}</h3><ul style="margin:0;padding-right:18px;color:#334155;line-height:1.9">${rows.map((r) => `<li>${r}</li>`).join('')}</ul>` : '';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير ${esc(w.name)} الأسبوعي</title></head>
<body style="margin:0;background:#f1f5f9;padding:24px;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#0f172a">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:linear-gradient(135deg,#2563eb,#0ea5e9);padding:22px 24px;color:#fff">
      <div style="font-size:13px;opacity:.9">آفاق العلم · إلى ${esc(parent)}</div>
      <h1 style="margin:6px 0 0;font-size:21px;line-height:1.5">أسبوع ${esc(w.name)}</h1>
      <div style="font-size:13px;opacity:.9;margin-top:2px">${esc(day(w.from))} – ${esc(day(w.to))}</div>
    </div>
    <div style="padding:20px 18px">
      <table role="presentation" style="width:100%;border-collapse:collapse"><tr>
        ${tile('أيام نشاط', `${w.active_days}/7`)}${tile('الدقة', acc)}${tile('وقت التعلم', `${w.minutes} د`)}${tile('الواجبات', hw)}
      </tr></table>
      ${w.activities === 0 ? '<p style="color:#64748b;margin:16px 6px 0">لا نشاط مسجّل على المنصة هذا الأسبوع.</p>' : ''}
      ${list('المواد', w.subjects.map((s) => `${esc(s.subject)}: ${s.n} نشاط${s.acc !== null ? `، دقة ${s.acc}%` : ''}`))}
      ${list('الامتحانات', w.exams.map((e) => `${esc(e.title)}${e.pct !== null ? ` — ${e.pct}%` : ''}`))}
      ${list('ملاحظات المعلمين', w.notes.map((n) => `<b>${NOTE[n.kind] ?? 'ملاحظة'}</b> من أ. ${esc(n.teacher)}: ${esc(n.text)}`))}
      ${list('تحتاج متابعة', w.alerts.map((a) => esc(alertLine(a))))}
      <div style="margin-top:26px;text-align:center">
        <a href="${link}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;font-weight:bold;padding:12px 28px;border-radius:12px">افتح مساحة ولي الأمر</a>
      </div>
      <p style="margin:22px 6px 0;font-size:12px;color:#94a3b8;line-height:1.8">الأرقام من نشاط ابنك الفعلي على المنصة. لإيقاف هذا البريد: مساحة ولي الأمر ← التقارير ← «بالبريد كل جمعة».</p>
    </div>
  </div>
</body></html>`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const body = await req.json().catch(() => ({}));
  if (!body?.scheduled) return json({ error: 'expected { scheduled: true }' }, 400);

  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return json({ error: 'RESEND_API_KEY is not set' }, 500);
  const from = Deno.env.get('TEAM_EMAIL_FROM') ?? 'آفاق العلم <onboarding@resend.dev>';
  const site = (Deno.env.get('SITE_URL') ?? 'https://www.afaqalilm.com').replace(/\/$/, '');
  const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // Parents who turned the email off are skipped (their reports stay in the platform).
  const { data: optedOut } = await service.from('parents').select('user_id').eq('weekly_email', false);
  const skip = new Set((optedOut ?? []).map((r: { user_id: string }) => r.user_id));

  const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const { data: pending, error } = await service.from('weekly_reports').select('id, parent_user_id')
    .is('emailed_at', null).gte('created_at', since).limit(500);
  if (error) return json({ error: error.message }, 500);
  const ids = (pending ?? []).filter((r: { parent_user_id: string }) => !skip.has(r.parent_user_id)).map((r: { id: number }) => r.id);
  if (!ids.length) return json({ sent: 0, failed: 0 });

  // Claim them, so a second run at the same time cannot send them again.
  const { data: claimed } = await service.from('weekly_reports').update({ emailed_at: new Date().toISOString() })
    .in('id', ids).is('emailed_at', null).select('id, parent_user_id, student_user_id, data');

  let sent = 0, failed = 0;
  const reasons: string[] = [];
  for (const r of (claimed ?? []) as { id: number; parent_user_id: string; student_user_id: string; data: Week }[]) {
    const [{ data: u }, { data: p }] = await Promise.all([
      service.auth.admin.getUserById(r.parent_user_id),
      service.from('parents').select('parent_name').eq('user_id', r.parent_user_id).maybeSingle(),
    ]);
    const to = u?.user?.email;
    if (!to) { failed++; await service.from('weekly_reports').update({ emailed_at: null }).eq('id', r.id); continue; }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [to], subject: `تقرير ${r.data.name} الأسبوعي`,
        html: html(r.data, p?.parent_name ?? 'ولي الأمر', `${site}/parent/reports?child=${r.student_user_id}`),
      }),
    });
    if (res.ok) sent++;
    else {
      failed++;
      const t = await res.text();
      reasons.push(/domain/i.test(t) ? 'domain_unverified' : t.slice(0, 120));
      await service.from('weekly_reports').update({ emailed_at: null }).eq('id', r.id);
    }
  }
  return json({ sent, failed, reasons: [...new Set(reasons)] });
});
