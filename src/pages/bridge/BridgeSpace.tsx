import { useMemo } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Link2, Loader2, Plus, Settings2 } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AssignmentsBoard } from '@/components/bridge/AssignmentsBoard';
import { BridgeLayout, EmptyState, Panel, type BridgeTab } from '@/components/bridge/BridgeLayout';
import { ChatPanel } from '@/components/bridge/ChatPanel';
import { MessagesPanel } from '@/components/bridge/Messages';
import { NotesBoard } from '@/components/bridge/NotesBoard';
import { Overview } from '@/components/bridge/Overview';
import { ParentOverview } from '@/components/bridge/ParentOverview';
import { RedeemCodeForm } from '@/components/bridge/ParentLink';
import { TeacherInsights } from '@/components/bridge/TeacherInsights';
import { WeeklyReports } from '@/components/bridge/WeeklyReports';
import { ownClass } from '@/components/bridge/api';
import { classKey, classLabel, ROLE_JOIN, type BridgeRole } from '@/components/bridge/model';
import { useBridgeAccount } from '@/components/bridge/useBridgeAccount';

const ALL = 'all';

/** One page for every role and section of جسر التواصل; the old routes (/teacher-dashboard,
 * /parent/assignments, /student/chat …) all render this with their role + tab. */
export default function BridgeSpace({ role, tab }: { role: BridgeRole; tab: BridgeTab }) {
  const { account: loaded, reload } = useBridgeAccount();
  const [params, setParams] = useSearchParams();
  const wantedChild = params.get('child');

  // A parent looks at one linked child at a time (?child=, else the first).
  const account = useMemo(() => {
    if (!loaded || role !== 'parent') return loaded;
    const child = loaded.children.find((c) => c.student_user_id === wantedChild) ?? loaded.children[0] ?? null;
    return { ...loaded, child };
  }, [loaded, role, wantedChild]);

  if (account === undefined) {
    return <PageShell><div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div></PageShell>;
  }
  if (account === null) return <Navigate to="/auth" replace />;
  if (!account[role]) return <Navigate to={ROLE_JOIN[role]} replace />;

  const isTeacher = role === 'teacher';
  const isParent = role === 'parent';
  const classes = isTeacher ? account.teacher!.classes : [];
  const wanted = params.get('class');
  const picked = classes.find((c) => classKey(c) === wanted) ?? null;
  // chat always needs one concrete class
  const chatClass = isTeacher ? (picked ?? classes[0] ?? null) : ownClass(role, account);
  const activeClass = isTeacher ? (tab === 'chat' ? chatClass : picked) : null;

  const setParam = (key: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(key, v); else next.delete(key);
    next.delete('new');
    if (key === 'child') next.delete('c');
    setParams(next, { replace: true });
  };

  const toolbar = (
    <div className="flex items-center gap-2">
      {isTeacher && classes.length > 0 && tab !== 'insights' && tab !== 'messages' && (
        <Select value={activeClass ? classKey(activeClass) : ALL} onValueChange={(k) => setParam('class', k === ALL ? null : k)}>
          <SelectTrigger className="h-auto w-auto min-w-36 rounded-2xl bg-card py-2.5 font-semibold" aria-label="الصف"><SelectValue /></SelectTrigger>
          <SelectContent dir="rtl">
            {tab !== 'chat' && <SelectItem value={ALL}>كل صفوفي</SelectItem>}
            {classes.map((c) => <SelectItem key={classKey(c)} value={classKey(c)}>{classLabel(c)}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {isParent && account.children.length > 1 && (
        <Select value={account.child?.student_user_id} onValueChange={(id) => setParam('child', id)}>
          <SelectTrigger className="h-auto w-auto min-w-36 rounded-2xl bg-card py-2.5 font-semibold" aria-label="الابن"><SelectValue /></SelectTrigger>
          <SelectContent dir="rtl">
            {account.children.map((c) => <SelectItem key={c.student_user_id} value={c.student_user_id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <Link to={ROLE_JOIN[role]} className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        {isParent ? <><Plus className="h-4 w-4" /> أبنائي</> : <><Settings2 className="h-4 w-4" /> بياناتي</>}
      </Link>
    </div>
  );

  // A parent with no linked child yet: the only thing to do is enter the child's code.
  if (isParent && !account.child) {
    return (
      <BridgeLayout role={role} tab={tab} account={account} toolbar={toolbar}>
        <Panel className="mx-auto max-w-md" title={<span className="inline-flex items-center gap-2"><Link2 className="h-4 w-4 text-primary" />اربط حساب ابنك</span>}>
          <RedeemCodeForm onLinked={() => void reload()} />
        </Panel>
      </BridgeLayout>
    );
  }

  return (
    <BridgeLayout role={role} tab={tab} account={account} toolbar={toolbar}>
      {tab === 'home' && (isParent ? <ParentOverview account={account} /> : <Overview role={role} account={account} activeClass={activeClass} />)}
      {tab === 'assignments' && <AssignmentsBoard role={role} account={account} activeClass={activeClass} />}
      {tab === 'notes' && <NotesBoard role={role} account={account} activeClass={activeClass} />}
      {tab === 'insights' && isTeacher && <TeacherInsights account={account} />}
      {tab === 'messages' && role !== 'student' && <MessagesPanel role={role} account={account} />}
      {tab === 'reports' && isParent && <WeeklyReports account={account} onEmailChange={() => void reload()} />}
      {tab === 'chat' && (chatClass ? (
        <ChatPanel
          key={classKey(chatClass)}
          role={role}
          cls={chatClass}
          school={isTeacher ? account.teacher!.school_name : ownClass(role, account)!.school}
          userId={account.userId}
          username={isTeacher ? `أ. ${account.teacher!.teacher_name}` : isParent ? account.parent!.parent_name : account.student!.student_name}
        />
      ) : (
        <EmptyState icon={Settings2} title={isParent ? 'ابنك لم يسجّل صفه بعد' : 'ما في صفوف بملفك'}
          text={isParent ? 'حين يسجّل ابنك صفه وشعبته في جسر التواصل تفتح لك دردشة صفه.' : 'أضف صفوفك وشعبك من «بياناتي» عشان تفتح دردشاتها.'} />
      ))}
    </BridgeLayout>
  );
}
