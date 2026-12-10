import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpLeft, BookOpenCheck, Brain, FileDown, FileText, GitBranch, Image as ImageIcon, Mic, Network, Send, Table2, Timer,
} from 'lucide-react';
import { callOmniMind, mapsApi, type MapRow } from '@/components/omniMind/api';
import visionPdf from '@/assets/docs/omni-mind-vision.pdf?url';

interface SessionRow { id: string; title: string; updated_at: string }

const CAPABILITIES = [
  { icon: BookOpenCheck, title: 'إجابات من الكتب', text: 'كل إجابة من كتب المنهاج المرفوعة مع صورة الصفحة كمصدر' },
  { icon: GitBranch, title: 'محرر الخرائط الذهنية', text: 'خرائط يبنيها الذكاء وتُحرَّر وتُصدَّر PDF' },
  { icon: Network, title: 'خرائط المفاهيم', text: 'المفهوم وعلاقاته بتخطيط واضح' },
  { icon: Table2, title: 'الجداول الذكية', text: 'تحرير وفرز وتصدير Excel وPDF' },
  { icon: ImageIcon, title: 'صور تعليمية', text: 'رسوم توضيحية بتسميات عربية' },
  { icon: Mic, title: 'صوت لصوت', text: 'محادثة صوتية كاملة بالعربية' },
  { icon: Timer, title: 'اختبرني على الدرس', text: 'اختبار من صفحات الكتاب يُصحَّح فوراً' },
  { icon: FileText, title: 'امتحانات وأوراق عمل', text: 'بمنشئ الامتحانات: PDF وWord ورابط إلكتروني' },
  { icon: Send, title: 'الإرسال للصف', text: 'الورقة تصل للطلاب والأهل عبر جسر التواصل' },
];

const fmt = (iso: string) => new Date(iso).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short' });

/** Admin entry point for «ذكاء آفاق العلم»: open it, jump back into recent work, and get the vision PDF. */
export default function OmniMindAdminPanel() {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [maps, setMaps] = useState<MapRow[] | null>(null);

  useEffect(() => {
    callOmniMind({ action: 'sessions' }).then((r: { sessions?: SessionRow[] }) => setSessions(r.sessions ?? [])).catch(() => setSessions([]));
    mapsApi.list().then(setMaps).catch(() => setMaps([]));
  }, []);

  return (
    <div className="space-y-6 text-right text-foreground" dir="rtl">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-6 text-primary-foreground shadow-lg sm:p-8">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30">
              <Brain className="h-7 w-7" />
            </span>
            <div>
              <p className="text-xs font-semibold opacity-80">للأدمن فقط الآن</p>
              <h2 className="text-2xl font-black sm:text-3xl">ذكاء آفاق العلم</h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed opacity-90">مساعد تعليمي موحّد يجيب من كتب المنهاج المرفوعة، ويبني الخرائط والجداول والصور والاختبارات والامتحانات.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/omni-mind" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-primary shadow hover:bg-white/90">
              افتح ذكاء آفاق العلم <ArrowUpLeft className="h-4 w-4" />
            </Link>
            <Link to="/omni-mind/maps" className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">
              <GitBranch className="h-4 w-4" /> خرائطي
            </Link>
            <a href={visionPdf} download="العقل-الموسوعي-الملف-التعريفي.pdf" className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">
              <FileDown className="h-4 w-4" /> الملف التعريفي PDF
            </a>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-3 font-bold">ما يقدر يعمله</h3>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {CAPABILITIES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3 rounded-2xl border border-border bg-background p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Icon className="h-4 w-4" /></span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-3 font-bold">الملف التعريفي</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">التصوّر النهائي للعقل الموسوعي في 11 صفحة: المبادئ، القدرات، الطالب والمعلم وولي الأمر، رحلات الاستخدام، البنية التقنية، والأمان.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={visionPdf} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary/50">
              <FileText className="h-4 w-4 text-primary" /> اعرضه
            </a>
            <a href={visionPdf} download="العقل-الموسوعي-الملف-التعريفي.pdf" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              <FileDown className="h-4 w-4" /> نزّله
            </a>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RecentList
          title="آخر المحادثات"
          empty="ما في محادثات لسا"
          rows={sessions?.slice(0, 6).map((s) => ({ id: s.id, title: s.title || 'محادثة', date: s.updated_at, to: '/omni-mind' }))}
        />
        <RecentList
          title="آخر الخرائط الذهنية"
          empty="ما في خرائط محفوظة لسا"
          rows={maps?.slice(0, 6).map((m) => ({ id: m.id, title: m.title, date: m.updated_at, to: `/omni-mind/maps/${m.id}` }))}
        />
      </div>
    </div>
  );
}

function RecentList({ title, empty, rows }: { title: string; empty: string; rows?: { id: string; title: string; date: string; to: string }[] }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
      <h3 className="mb-3 font-bold">{title}</h3>
      {!rows ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-xl bg-muted" />)}</div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => (
            <li key={r.id}>
              <Link to={r.to} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-primary">
                <span className="truncate font-medium">{r.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmt(r.date)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
