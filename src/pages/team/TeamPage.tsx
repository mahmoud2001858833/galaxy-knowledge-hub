import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Briefcase, Loader2, RefreshCw } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { TeamPortal } from '@/components/team/TeamPortal';
import { useTeamRoles } from '@/components/team/teamApi';

/** Keeps a failure inside a dashboard on screen as a readable message (with a retry) instead of a blank page. */
class DashboardBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('team dashboard crashed:', error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Problem
        title="تعذّر فتح لوحة الموظفين"
        detail={this.state.error.message}
        onRetry={() => window.location.reload()}
      />
    );
  }
}

const Problem: React.FC<{ title: string; detail?: string | null; onRetry: () => void }> = ({ title, detail, onRetry }) => (
  <div role="alert" className="rounded-3xl border border-destructive/40 bg-destructive/10 p-6 text-center text-sm">
    <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-destructive" aria-hidden />
    <p className="font-bold text-foreground">{title}</p>
    {detail && <p className="mt-1 break-words text-xs text-muted-foreground" dir="ltr">{detail}</p>}
    <p className="mt-2 text-xs text-muted-foreground">صوّر هاي الرسالة وابعثها للإدارة إذا ضلت تطلع.</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90"
    >
      <RefreshCw className="h-3.5 w-3.5" aria-hidden /> حاول مرة ثانية
    </button>
  </div>
);

/** /team — workspace for members of the competition team. */
const TeamPage: React.FC = () => {
  const { loading, userId, roles, error, retry } = useTeamRoles();
  const [params] = useSearchParams();

  return (
    <PageShell>
      <SEO title="فريق العمل | ذروة العلم" description="لوحات أدوار فريق العمل والمهام والقروب الجامعي" />
      <PageHeader
        title="فريق العمل"
        description="مهامك، القروب الجامعي، ولوحة دورك في الفريق."
        icon={Briefcase}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'فريق العمل' }]}
      />
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : !userId ? (
        <div className="rounded-3xl border border-border bg-card p-8 text-center text-sm">
          <Link to="/auth" className="font-bold text-primary hover:underline">
            سجّل الدخول
          </Link>{' '}
          لفتح لوحة فريق العمل.
        </div>
      ) : roles.length === 0 && error ? (
        <Problem title="ما قدرنا نتحقق من عضويتك بالفريق هلأ" detail={error} onRetry={retry} />
      ) : roles.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          حسابك ليس ضمن فريق العمل. اطلب من المشرف إضافة إيميلك إلى أحد الأدوار.
        </div>
      ) : (
        <DashboardBoundary>
          <TeamPortal me={userId} roles={roles} initialTab={params.get('tab') ?? undefined} />
        </DashboardBoundary>
      )}
    </PageShell>
  );
};

export default TeamPage;
