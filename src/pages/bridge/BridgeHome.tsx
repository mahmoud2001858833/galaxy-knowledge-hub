import { Link } from 'react-router-dom';
import {
  ArrowLeft, BellRing, BookOpenCheck, CalendarClock, GraduationCap, Loader2, MessageCircle, NotebookPen, ShieldCheck, UserRound, Users, type LucideIcon,
} from 'lucide-react';
import { PageHeader, PageSection, PageShell } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { ROLE_HOME, ROLE_JOIN, ROLE_LABEL, type BridgeRole } from '@/components/bridge/model';
import { useBridgeAccount } from '@/components/bridge/useBridgeAccount';

const ROLES: { id: BridgeRole; icon: LucideIcon; title: string; points: string[] }[] = [
  { id: 'teacher', icon: GraduationCap, title: 'للمعلم', points: ['انشر واجباً أو امتحاناً لعدة شعب بضغطة', 'ملاحظات وإشادات تصل للطالب وأهله', 'دردشة لكل صف ومتابعة نشاطه'] },
  { id: 'parent', icon: Users, title: 'لولي الأمر', points: ['اربط حساب ابنك برمز من حسابه', 'أسبوعه وواجباته وحالة تسليمها وملاحظات معلميه', 'رسائل خاصة مع معلميه وتقرير أسبوعي كل جمعة'] },
  { id: 'student', icon: UserRound, title: 'للطالب', points: ['واجباتك مرتبة حسب الأقرب', 'روابط الامتحانات الإلكترونية جاهزة', 'دردشة صفك مع زملائك ومعلميك'] },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BookOpenCheck, title: 'واجبات بمواعيد', text: 'كل واجب بموعد تسليم واضح وعدّاد للأيام الباقية، مع الصور والروابط.' },
  { icon: NotebookPen, title: 'ملاحظات ثلاثة أنواع', text: 'إشادة وملاحظة وتنبيه، تصل للطالب نفسه ولولي أمره.' },
  { icon: MessageCircle, title: 'دردشة الصف ورسائل خاصة', text: 'دردشة حية لكل شعبة، ورسائل خاصة بين المعلم وولي الأمر لا يراها غيرهما.' },
  { icon: CalendarClock, title: 'لوحة اليوم', text: 'الأقرب موعداً، وآخر الرسائل، وآخر الملاحظات في صفحة واحدة.' },
  { icon: BellRing, title: 'من العقل الموسوعي للصف', text: 'الامتحانات وأوراق العمل المولّدة من الكتب تُرسل للصف مباشرة.' },
  { icon: ShieldCheck, title: 'ربط آمن لولي الأمر', text: 'لا يرى ولي الأمر إلا ابنه الذي أعطاه رمز الربط، والصلاحيات مطبّقة في قاعدة البيانات نفسها.' },
];

export default function BridgeHome() {
  const { account } = useBridgeAccount();
  const mine = account ? (['teacher', 'parent', 'student'] as const).filter((r) => !!account[r]) : [];

  return (
    <PageShell>
      <PageHeader
        title="جسر التواصل"
        description="المكان اللي بيلتقي فيه المعلم والطالب وولي الأمر لكل صف وشعبة: الواجبات، الملاحظات، ودردشة الصف."
        icon={Users}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'المجتمع المدرسي', to: '/school' }, { label: 'جسر التواصل' }]}
      />

      {account === undefined ? (
        <div className="mb-10 grid h-24 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : mine.length > 0 && (
        <PageSection title="مساحاتك">
          <div className="grid gap-3 sm:grid-cols-3">
            {mine.map((r) => {
              const R = ROLES.find((x) => x.id === r)!;
              const sub = r === 'teacher' ? account!.teacher!.school_name : r === 'parent' ? (account!.children.length ? `ولي أمر ${account!.children.map((c) => c.name).join('، ')}` : 'اربط حساب ابنك') : `${account!.student!.grade} (${account!.student!.section})`;
              return (
                <Link key={r} to={ROLE_HOME[r]} className="group flex items-center gap-4 rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-5 text-primary-foreground shadow-lg transition-transform hover:-translate-y-0.5">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-foreground/15 ring-1 ring-primary-foreground/30"><R.icon className="h-6 w-6" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-black">ادخل كـ{ROLE_LABEL[r]}</span>
                    <span className="block truncate text-sm opacity-90">{sub}</span>
                  </span>
                  <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                </Link>
              );
            })}
          </div>
        </PageSection>
      )}

      {mine.length < 3 && <PageSection title={mine.length ? 'أضف دوراً آخر' : 'اختر دورك'}>
        <div className="grid gap-4 md:grid-cols-3">
          {ROLES.map(({ id, icon: Icon, title, points }) => {
            const has = mine.includes(id);
            return (
              <div key={id} className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent text-accent-foreground"><Icon className="h-5 w-5" /></span>
                  <h3 className="text-lg font-bold">{title}</h3>
                </div>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
                  {points.map((p) => <li key={p} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{p}</li>)}
                </ul>
                <Link to={has ? ROLE_HOME[id] : ROLE_JOIN[id]}
                  className={cn('mt-5 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition-colors',
                    has ? 'border border-border hover:border-primary/40' : 'bg-primary text-primary-foreground hover:bg-primary/90')}>
                  {has ? 'ادخل' : `سجّل كـ${ROLE_LABEL[id]}`} <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </PageSection>}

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
