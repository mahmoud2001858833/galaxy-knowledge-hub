import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BarChart3, BookOpenCheck, FileBarChart, GraduationCap, Home, Mail, MessageCircle, NotebookPen, UserRound, Users, type LucideIcon } from 'lucide-react';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { ConfirmProvider } from './Confirm';
import { ROLE_HOME, ROLE_LABEL, type BridgeRole } from './model';
import type { BridgeAccount } from './useBridgeAccount';

export type BridgeTab = 'home' | 'assignments' | 'notes' | 'chat' | 'insights' | 'messages' | 'reports';

const TABS: Record<BridgeRole, { id: BridgeTab; label: string; icon: LucideIcon; to: string }[]> = {
  teacher: [
    { id: 'home', label: 'الرئيسية', icon: Home, to: '/teacher-dashboard' },
    { id: 'assignments', label: 'الواجبات', icon: BookOpenCheck, to: '/teacher/assignments' },
    { id: 'notes', label: 'الملاحظات', icon: NotebookPen, to: '/teacher/notes' },
    { id: 'chat', label: 'دردشة الصف', icon: MessageCircle, to: '/teacher/chat' },
    { id: 'messages', label: 'رسائل خاصة', icon: Mail, to: '/teacher/messages' },
    { id: 'insights', label: 'المتابعة', icon: BarChart3, to: '/teacher/statistics' },
  ],
  parent: [
    { id: 'home', label: 'الرئيسية', icon: Home, to: '/parent-dashboard' },
    { id: 'assignments', label: 'الواجبات', icon: BookOpenCheck, to: '/parent/assignments' },
    { id: 'notes', label: 'ملاحظات المعلمين', icon: NotebookPen, to: '/parent/notes' },
    { id: 'messages', label: 'راسل المعلم', icon: Mail, to: '/parent/messages' },
    { id: 'chat', label: 'دردشة الصف', icon: MessageCircle, to: '/parent/chat' },
    { id: 'reports', label: 'التقارير', icon: FileBarChart, to: '/parent/reports' },
  ],
  student: [
    { id: 'home', label: 'الرئيسية', icon: Home, to: '/student-dashboard' },
    { id: 'assignments', label: 'واجباتي', icon: BookOpenCheck, to: '/student/assignments' },
    { id: 'notes', label: 'ملاحظاتي', icon: NotebookPen, to: '/student/notes' },
    { id: 'chat', label: 'دردشة الصف', icon: MessageCircle, to: '/student/chat' },
  ],
};

const ROLE_ICON: Record<BridgeRole, LucideIcon> = { teacher: GraduationCap, parent: Users, student: UserRound };

function subtitle(role: BridgeRole, a: BridgeAccount): string {
  if (role === 'teacher' && a.teacher) return `${a.teacher.teacher_name} · ${a.teacher.subject_taught} · ${a.teacher.school_name}`;
  if (role === 'parent' && a.parent) return a.children.length ? `${a.parent.parent_name} · ولي أمر ${a.children.map((c) => c.name).join('، ')}` : a.parent.parent_name;
  if (role === 'student' && a.student) return `${a.student.student_name} · ${a.student.grade} (${a.student.section}) · ${a.student.school_name}`;
  return '';
}

export function BridgeLayout({ role, tab, account, toolbar, children }: {
  role: BridgeRole;
  tab: BridgeTab;
  account: BridgeAccount;
  /** extra controls on the nav row (e.g. the teacher's class picker) */
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  const roles = (['teacher', 'parent', 'student'] as const).filter((r) => !!account[r]);
  return (
    <PageShell>
      <PageHeader
        title="جسر التواصل"
        description={subtitle(role, account)}
        icon={Users}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'المجتمع المدرسي', to: '/school' }, { label: 'جسر التواصل', to: '/communication-bridge' }, { label: ROLE_LABEL[role] }]}
        actions={roles.length > 1 ? (
          <div className="flex rounded-full border border-border bg-card p-1 shadow-sm" role="tablist" aria-label="الدور">
            {roles.map((r) => {
              const Icon = ROLE_ICON[r];
              return (
                <Link
                  key={r}
                  to={ROLE_HOME[r]}
                  className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                    r === role ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
                >
                  <Icon className="h-3.5 w-3.5" /> {ROLE_LABEL[r]}
                </Link>
              );
            })}
          </div>
        ) : undefined}
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="أقسام جسر التواصل">
          {TABS[role].map(({ id, label, icon: Icon, to }) => (
            <NavLink
              key={id}
              to={role === 'parent' && account.child ? `${to}?child=${account.child.student_user_id}` : to}
              className={cn('inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-all',
                id === tab
                  ? 'border-transparent bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow-md shadow-brand-to/20'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground')}
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
        {toolbar}
      </div>

      <ConfirmProvider>{children}</ConfirmProvider>
    </PageShell>
  );
}

export function Panel({ title, action, children, className }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-3xl border border-border bg-card p-5 shadow-sm', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-accent-foreground"><Icon className="h-6 w-6" /></span>
      <p className="font-bold">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function SkeletonRows({ n = 3 }: { n?: number }) {
  return <div className="space-y-3">{Array.from({ length: n }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />)}</div>;
}
