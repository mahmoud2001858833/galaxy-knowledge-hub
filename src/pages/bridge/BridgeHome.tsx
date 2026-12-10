import { Link } from 'react-router-dom';
import {
  ArrowLeft, BellRing, BookOpenCheck, CalendarClock, ChevronLeft, GraduationCap, Loader2, MessageCircle, MessagesSquare, NotebookPen, ShieldCheck,
  UserRound, Users, type LucideIcon,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageSection, PageShell } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { ROLE_HOME, ROLE_JOIN, ROLE_LABEL, type BridgeRole } from '@/components/bridge/model';
import { useBridgeAccount } from '@/components/bridge/useBridgeAccount';

/**
 * /communication-bridge: the bridge's front door. Open to everyone (joining a role needs an account).
 * Shows the signed-in user's spaces first, then the ways to communicate (teacher / parent / student,
 * plus the open student community), how it works, and what it holds.
 */

const ROLES: { id: BridgeRole; icon: LucideIcon; title: string; lead: string; accent: [string, string]; points: string[] }[] = [
  {
    id: 'teacher', icon: GraduationCap, title: 'المعلم', lead: 'تواصل مع شعبك وأولياء الأمور', accent: ['--brand-to', '--chart-4'],
    points: ['انشر واجباً أو امتحاناً لعدة شعب بضغطة', 'ملاحظات وإشادات تصل للطالب وأهله', 'دردشة لكل صف ومتابعة نشاطه'],
  },
  {
    id: 'parent', icon: Users, title: 'ولي الأمر', lead: 'تابع ابنك وتواصل مع معلميه', accent: ['--chart-5', '--gold'],
    points: ['اربط حساب ابنك برمز من حسابه', 'أسبوعه وواجباته وحالة تسليمها وملاحظات معلميه', 'رسائل خاصة مع معلميه وتقرير أسبوعي'],
  },
  {
    id: 'student', icon: UserRound, title: 'الطالب', lead: 'واجباتك وصفّك ومعلموك', accent: ['--brand-from', '--brand-to'],
    points: ['واجباتك مرتبة حسب الأقرب', 'روابط الامتحانات الإلكترونية جاهزة', 'دردشة صفك مع زملائك ومعلميك'],
  },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BookOpenCheck, title: 'واجبات بمواعيد', text: 'كل واجب بموعد تسليم واضح وعدّاد للأيام الباقية، مع الصور والروابط.' },
  { icon: NotebookPen, title: 'ملاحظات بثلاثة أنواع', text: 'إشادة وملاحظة وتنبيه، تصل للطالب نفسه ولولي أمره.' },
  { icon: MessageCircle, title: 'دردشة الصف ورسائل خاصة', text: 'دردشة حية لكل شعبة، ورسائل خاصة بين المعلم وولي الأمر لا يراها غيرهما.' },
  { icon: CalendarClock, title: 'لوحة اليوم', text: 'الأقرب موعداً، وآخر الرسائل، وآخر الملاحظات في صفحة واحدة.' },
  { icon: BellRing, title: 'من المساعد إلى الصف', text: 'الامتحانات وأوراق العمل المولّدة من الكتب تُرسل للصف مباشرة.' },
  { icon: ShieldCheck, title: 'ربط آمن لولي الأمر', text: 'لا يرى ولي الأمر إلا ابنه الذي أعطاه رمز الربط، والصلاحيات مطبّقة في قاعدة البيانات نفسها.' },
];

const grad = ([a, b]: [string, string]) => `linear-gradient(135deg, hsl(var(${a})), hsl(var(${b})))`;

export default function BridgeHome() {
  const { account } = useBridgeAccount();
  const mine = account ? (['teacher', 'parent', 'student'] as const).filter((r) => !!account[r]) : [];

  return (
    <PageShell>
      <SEO
        title="جسر التواصل: المعلم والطالب وولي الأمر | آفاق العلم"
        description="جسر التواصل في آفاق العلم: واجبات بمواعيد، ملاحظات وإشادات، دردشة الصف، ورسائل خاصة بين المعلم وولي الأمر، وتقرير أسبوعي."
        canonicalUrl="/communication-bridge"
      />

      {/* ── hero ── */}
      <section className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14" style={{ background: grad(['--chart-5', '--brand-to']) }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Users aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-64 w-64 -rotate-12 text-white/15" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/connect" className="hover:text-white">قسم التواصل</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">جسر التواصل</span>
          </nav>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">جسر التواصل</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            المكان اللي بيلتقي فيه المعلم والطالب وولي الأمر لكل صف وشعبة: الواجبات، الملاحظات، ودردشة الصف، ورسائل خاصة.
          </p>
          {account === null && (
            <Link to="/auth?returnUrl=%2Fcommunication-bridge" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-foreground shadow-lg transition hover:bg-white/90">
              سجّل دخولك وابدأ
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      </section>

      {/* ── my spaces ── */}
      {account === undefined ? (
        <div className="mb-10 grid h-24 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : mine.length > 0 && (
        <PageSection title="مساحاتك">
          <div className="grid gap-3 sm:grid-cols-3">
            {mine.map((r) => {
              const R = ROLES.find((x) => x.id === r)!;
              const sub = r === 'teacher' ? account!.teacher!.school_name : r === 'parent' ? (account!.children.length ? `ولي أمر ${account!.children.map((c) => c.name).join('، ')}` : 'اربط حساب ابنك') : `${account!.student!.grade} (${account!.student!.section})`;
              return (
                <Link key={r} to={ROLE_HOME[r]} className="afaq-on-color group flex items-center gap-4 rounded-3xl p-5 text-white shadow-lg transition-transform hover:-translate-y-0.5" style={{ background: grad(R.accent) }}>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30"><R.icon className="h-6 w-6" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-black">ادخل كـ{ROLE_LABEL[r]}</span>
                    <span className="block truncate text-sm text-white/90">{sub}</span>
                  </span>
                  <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                </Link>
              );
            })}
          </div>
        </PageSection>
      )}

      {/* ── ways to communicate ── */}
      <PageSection title={mine.length ? 'خيارات التواصل الأخرى' : 'اختر طريقة تواصلك'}>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {ROLES.map(({ id, icon: Icon, title, lead, accent, points }) => {
            const has = mine.includes(id);
            return (
              <div key={id} className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="afaq-on-color relative flex items-center gap-3 p-5 text-white" style={{ background: grad(accent) }}>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30"><Icon className="h-6 w-6" /></span>
                  <span>
                    <span className="block text-xl font-black">{title}</span>
                    <span className="block text-xs text-white/85">{lead}</span>
                  </span>
                </div>
                <ul className="flex-1 space-y-2.5 p-5 text-sm text-muted-foreground">
                  {points.map((p) => <li key={p} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />{p}</li>)}
                </ul>
                <div className="p-5 pt-0">
                  <Link
                    to={has ? ROLE_HOME[id] : ROLE_JOIN[id]}
                    className={cn('inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold transition-colors',
                      has ? 'border border-border hover:border-primary/40' : 'bg-primary text-primary-foreground hover:bg-primary/90')}
                  >
                    {has ? 'ادخل مساحتك' : `سجّل كـ${ROLE_LABEL[id]}`} <ArrowLeft className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
          <div className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
            <div className="afaq-on-color relative flex items-center gap-3 p-5 text-white" style={{ background: grad(['--gold', '--chart-5']) }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30"><MessagesSquare className="h-6 w-6" /></span>
              <span>
                <span className="block text-xl font-black">مجتمع الطلبة</span>
                <span className="block text-xs text-white/85">نقاش مفتوح مع طلبة من كل المدارس</span>
              </span>
            </div>
            <ul className="flex-1 space-y-2.5 p-5 text-sm text-muted-foreground">
              {['اسأل عن أي درس وخذ إجابات من زملائك', 'شارك ملخصاتك وطرق حلّك', 'بدون تسجيل بشعبة، مفتوح للجميع'].map((p) => (
                <li key={p} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />{p}</li>
              ))}
            </ul>
            <div className="p-5 pt-0">
              <Link to="/community" className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-border px-4 py-2.5 text-sm font-bold transition-colors hover:border-primary/40">
                ادخل المجتمع <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </PageSection>

      <PageSection title="كيف يعمل">
        <ol className="grid gap-3 md:grid-cols-3">
          {[
            ['سجّل بصفّك', 'المدرسة والصف والشعبة نفسها اللي بالمدرسة، مرة وحدة بس.'],
            ['المعلم ينشر', 'واجب، امتحان إلكتروني، ملاحظة، أو رسالة للصف.'],
            ['الكل بيوصله', 'الطلاب وأولياء الأمور بالشعبة يشوفونه فوراً مع موعده.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-lg font-black text-primary-foreground">{i + 1}</span>
              <span><span className="block font-bold">{t}</span><span className="mt-1 block text-sm text-muted-foreground">{d}</span></span>
            </li>
          ))}
        </ol>
      </PageSection>

      <PageSection title="بيحتوي على">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Icon className="h-5 w-5" /></span>
              <span><span className="block text-sm font-bold">{title}</span><span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{text}</span></span>
            </div>
          ))}
        </div>
      </PageSection>
    </PageShell>
  );
}
