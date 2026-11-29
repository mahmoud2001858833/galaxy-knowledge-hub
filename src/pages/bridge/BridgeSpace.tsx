import { Navigate, useSearchParams } from 'react-router-dom';
import { Loader2, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageShell } from '@/components/layout/PageShell';
import { AssignmentsBoard } from '@/components/bridge/AssignmentsBoard';
import { BridgeLayout, EmptyState, type BridgeTab } from '@/components/bridge/BridgeLayout';
import { ChatPanel } from '@/components/bridge/ChatPanel';
import { NotesBoard } from '@/components/bridge/NotesBoard';
import { Overview } from '@/components/bridge/Overview';
import { TeacherInsights } from '@/components/bridge/TeacherInsights';
import { ownClass } from '@/components/bridge/api';
import { classKey, classLabel, ROLE_JOIN, type BridgeRole } from '@/components/bridge/model';
import { useBridgeAccount } from '@/components/bridge/useBridgeAccount';

/** One page for every role and section of جسر التواصل; the old routes (/teacher-dashboard,
 * /parent/assignments, /student/chat …) all render this with their role + tab. */
export default function BridgeSpace({ role, tab }: { role: BridgeRole; tab: BridgeTab }) {
  const { account } = useBridgeAccount();
  const [params, setParams] = useSearchParams();

  if (account === undefined) {
    return <PageShell><div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div></PageShell>;
  }
  if (account === null) return <Navigate to="/auth" replace />;
  if (!account[role]) return <Navigate to={ROLE_JOIN[role]} replace />;

  const isTeacher = role === 'teacher';
  const classes = isTeacher ? account.teacher!.classes : [];
  const wanted = params.get('class');
  const picked = classes.find((c) => classKey(c) === wanted) ?? null;
  // chat always needs one concrete class
  const chatClass = isTeacher ? (picked ?? classes[0] ?? null) : ownClass(role, account);
  const activeClass = isTeacher ? (tab === 'chat' ? chatClass : picked) : null;

  const setClass = (k: string) => {
    const next = new URLSearchParams(params);
    if (k) next.set('class', k); else next.delete('class');
    next.delete('new');
    setParams(next, { replace: true });
  };

  const toolbar = (
    <div className="flex items-center gap-2">
      {isTeacher && classes.length > 0 && tab !== 'insights' && (
        <select
          value={activeClass ? classKey(activeClass) : ''}
          onChange={(e) => setClass(e.target.value)}
          className="rounded-2xl border border-border bg-card px-3 py-2.5 text-sm font-semibold outline-none focus:border-primary/60"
          aria-label="الصف"
        >
          {tab !== 'chat' && <option value="">كل صفوفي</option>}
          {classes.map((c) => <option key={classKey(c)} value={classKey(c)}>{classLabel(c)}</option>)}
        </select>
      )}
      <Link to={ROLE_JOIN[role]} className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <Settings2 className="h-4 w-4" /> بياناتي
      </Link>
    </div>
  );

  return (
    <BridgeLayout role={role} tab={tab} account={account} toolbar={toolbar}>
      {tab === 'home' && <Overview role={role} account={account} activeClass={activeClass} />}
      {tab === 'assignments' && <AssignmentsBoard role={role} account={account} activeClass={activeClass} />}
      {tab === 'notes' && <NotesBoard role={role} account={account} activeClass={activeClass} />}
      {tab === 'insights' && isTeacher && <TeacherInsights account={account} />}
      {tab === 'chat' && (chatClass ? (
        <ChatPanel
          key={classKey(chatClass)}
          role={role}
          cls={chatClass}
          school={isTeacher ? account.teacher!.school_name : ownClass(role, account)!.school}
          userId={account.userId}
          username={isTeacher ? `أ. ${account.teacher!.teacher_name}` : role === 'parent' ? account.parent!.parent_name : account.student!.student_name}
        />
      ) : (
        <EmptyState icon={Settings2} title="ما في صفوف بملفك" text="أضف صفوفك وشعبك من «بياناتي» عشان تفتح دردشاتها." />
      ))}
    </BridgeLayout>
  );
}
