import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { MindElixirData } from 'mind-elixir';
import { ArrowRight, Check, Loader2, Plus, Sparkles, Trash2, Workflow } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';
import { MindMapEditor } from '@/components/omniMind/mindmap/MindMapEditor';
import { countNodes, emptyMindData } from '@/components/omniMind/mindmap/convert';
import { getTheme, type ArtifactThemeId } from '@/components/omniMind/themes';
import { mapsApi, type MapRow } from '@/components/omniMind/api';

/** /omni-mind/maps (list) and /omni-mind/maps/:id (full-screen editor). Admin-only, like /omni-mind. */
export default function OmniMindMaps() {
  const { isAdmin, loading } = useIsPlatformAdmin();
  const { id } = useParams();
  if (loading) return <Shell><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /></Shell>;
  if (!isAdmin) return <Shell><p className="text-center text-muted-foreground">هذه الصفحة لمدير المنصة فقط حالياً.</p></Shell>;
  return id ? <EditorPage key={id} id={id} /> : <MapsList />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <PageHeader title="خرائطي الذهنية" icon={Workflow} />
      {children}
    </PageShell>
  );
}

function MapsList() {
  const navigate = useNavigate();
  const [maps, setMaps] = useState<MapRow[] | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    mapsApi.list().then(setMaps).catch((e) => { toast.error(String(e?.message ?? e)); setMaps([]); });
  }, []);

  async function create() {
    setCreating(true);
    try {
      const id = await mapsApi.save({ title: 'خريطة جديدة', theme_id: 'zarwa', data: emptyMindData('فكرة رئيسية') });
      navigate(`/omni-mind/maps/${id}`);
    } catch (e) {
      toast.error(String((e as Error)?.message ?? e));
    } finally {
      setCreating(false);
    }
  }

  async function remove(m: MapRow) {
    if (!window.confirm(`حذف «${m.title}» نهائياً؟`)) return;
    await mapsApi.remove(m.id);
    setMaps((ms) => (ms ?? []).filter((x) => x.id !== m.id));
  }

  return (
    <PageShell>
      <PageHeader
        title="خرائطي الذهنية"
        description="كل الخرائط التي أنشأها ذكاء آفاق العلم أو أنشأتها بنفسك — افتح أي خريطة لتحريرها بالكامل."
        icon={Workflow}
        crumbs={[{ label: 'ذكاء آفاق العلم', to: '/omni-mind' }, { label: 'خرائطي' }]}
        actions={
          <button
            type="button"
            onClick={create}
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-sm font-semibold text-primary-foreground shadow disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} خريطة جديدة
          </button>
        }
      />
      {maps === null && <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />}
      {maps?.length === 0 && (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
          <Sparkles className="mx-auto mb-2 h-8 w-8 text-primary" />
          <p className="font-semibold text-foreground">لا توجد خرائط بعد</p>
          <p className="mt-1 text-sm text-muted-foreground">اطلب من ذكاء آفاق العلم «اعمل خريطة ذهنية لدرس…» أو ابدأ خريطة فارغة.</p>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {maps?.map((m) => {
          const t = getTheme(m.theme_id);
          return (
            <div key={m.id} className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
              <Link to={`/omni-mind/maps/${m.id}`} className="block">
                <div className="h-24" style={{ background: `linear-gradient(135deg, ${t.rootFrom}, ${t.rootTo})` }}>
                  <div className="flex h-full items-center justify-center gap-2 opacity-80">
                    {t.palette.slice(0, 5).map((c) => <span key={c} className="h-3 w-3 rounded-full border border-white/60" style={{ background: c }} />)}
                  </div>
                </div>
                <div className="p-4">
                  <p className="truncate font-bold text-foreground">{m.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.label} · {new Date(m.updated_at).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => remove(m)}
                aria-label="حذف"
                className="absolute left-3 top-3 rounded-full bg-card/90 p-1.5 text-muted-foreground opacity-0 shadow transition-opacity hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}

function EditorPage({ id }: { id: string }) {
  const [map, setMap] = useState<MapRow | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [themeId, setThemeId] = useState<ArtifactThemeId>('zarwa');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const latest = useRef<{ data: MindElixirData; title: string; themeId: ArtifactThemeId } | null>(null);
  const saveTimer = useRef<number>();

  useEffect(() => {
    mapsApi.get(id)
      .then((m) => {
        setMap(m);
        setTitle(m.title);
        setThemeId(getTheme(m.theme_id).id);
        latest.current = { data: m.data!, title: m.title, themeId: getTheme(m.theme_id).id };
      })
      .catch((e) => setErr(String(e?.message ?? e)));
  }, [id]);

  const save = useCallback((patch: Partial<{ data: MindElixirData; title: string; themeId: ArtifactThemeId }>) => {
    if (!latest.current) return;
    latest.current = { ...latest.current, ...patch };
    setSaveState('saving');
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      const cur = latest.current!;
      try {
        await mapsApi.save({ id, title: cur.title, theme_id: cur.themeId, data: cur.data });
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }, 600);
  }, [id]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  if (err) return <Shell><p className="text-center text-destructive">{err}</p></Shell>;
  if (!map) return <Shell><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /></Shell>;

  return (
    <PageShell className="max-w-[1600px] py-4">
      <div className="mb-3 flex flex-wrap items-center gap-3" dir="rtl">
        <Link to="/omni-mind/maps" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50">
          <ArrowRight className="h-3.5 w-3.5" /> خرائطي
        </Link>
        <input
          value={title}
          onChange={(e) => { setTitle(e.target.value); save({ title: e.target.value }); }}
          className="min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 py-1 text-xl font-black text-foreground outline-none hover:border-border focus:border-primary/60"
          aria-label="عنوان الخريطة"
        />
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          {saveState === 'saving' && <><Loader2 className="h-3 w-3 animate-spin" /> يحفظ…</>}
          {saveState === 'saved' && <><Check className="h-3 w-3 text-primary" /> محفوظة · {countNodes(latest.current!.data.nodeData)} فكرة</>}
          {saveState === 'error' && <span className="text-destructive">تعذّر الحفظ — سيعاد المحاولة مع التعديل التالي</span>}
        </span>
      </div>
      <MindMapEditor
        data={map.data!}
        themeId={themeId}
        title={title}
        height="calc(100vh - 13rem)"
        onChange={(data) => save({ data })}
        onThemeChange={(t) => { setThemeId(t); save({ themeId: t }); }}
        onExpand={mapsApi.expand}
      />
    </PageShell>
  );
}
