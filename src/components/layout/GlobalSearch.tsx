import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Atom, Box, CornerDownLeft, Search } from 'lucide-react';
import { Command as CommandPrimitive } from 'cmdk';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CORE_SECTIONS, FUTURE_PROJECTS } from '@/config/platformSections';
import type { LabExperiment } from '@/features/labs/api';
import { OPEN_SEARCH_EVENT } from './globalSearchEvents';

/**
 * بحث شامل (Ctrl/⌘+K) بالأقسام والصفحات والتجارب، بدون ذكاء اصطناعي (المرحلة 7).
 * الفهرس من platformSections، والتجارب بتنحمّل أول مرة بينفتح فيها البحث بس.
 * أي زر بالمنصة بيقدر يفتحه بـ openGlobalSearch() من globalSearchEvents.
 */

const norm = (s: string) =>
  s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و').replace(/ء/g, '');

/** كل كلمة من البحث لازم تكون موجودة (بأي ترتيب)، والعنوان أعلى من الوصف. */
const filter = (value: string, search: string, keywords?: string[]) => {
  const words = norm(search).split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const title = norm(value);
  const rest = norm((keywords ?? []).join(' '));
  if (!words.every((w) => title.includes(w) || rest.includes(w))) return 0;
  return words.every((w) => title.includes(w)) ? 1 : 0.5;
};

type Entry = { id: string; title: string; hint: string; path: string; icon: React.ElementType; keywords: string[] };

const STATIC: { group: string; items: Entry[] }[] = [
  {
    group: 'الأقسام',
    items: CORE_SECTIONS.map((s) => ({ id: `s:${s.id}`, title: s.title, hint: s.tagline, path: s.path, icon: s.icon, keywords: [s.navLabel, s.tagline] })),
  },
  {
    group: 'الصفحات',
    items: CORE_SECTIONS.flatMap((s) =>
      s.pages.map((p) => ({ id: `p:${p.path}`, title: p.title, hint: `${s.navLabel} · ${p.description}`, path: p.path, icon: p.icon, keywords: [p.description, s.navLabel] })),
    ),
  },
  {
    group: 'ذكاء المنصة',
    items: FUTURE_PROJECTS.map((p) => ({ id: `f:${p.path}`, title: p.title, hint: p.description, path: p.path, icon: p.icon, keywords: [p.description] })),
  },
];

const itemCls =
  'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled=true]:pointer-events-none';

export const GlobalSearch: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [labs, setLabs] = useState<LabExperiment[] | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open || labs) return;
    import('@/features/labs/api')
      .then((m) => m.fetchLabExperiments())
      .then((rows) => setLabs(rows.filter((r) => r.is_published && r.route)))
      .catch(() => setLabs([]));
  }, [open, labs]);

  const labEntries = useMemo<Entry[]>(
    () =>
      (labs ?? []).map((l) => ({
        id: `l:${l.id}`,
        title: l.title.replace(/\s*3D\s*$/i, ''),
        hint: l.description ?? '',
        path: l.route as string,
        icon: l.kind === '3d' ? Box : Atom,
        keywords: [l.description ?? '', l.concept ?? '', ...(l.aliases ?? [])],
      })),
    [labs],
  );

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const groups = [...STATIC.slice(0, 2), { group: 'التجارب والمحاكاة', items: labEntries }, STATIC[2]];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl overflow-hidden rounded-3xl p-0" dir="rtl">
        <DialogTitle className="sr-only">البحث في المنصة</DialogTitle>
        <CommandPrimitive filter={filter} loop className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-border px-4">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <CommandPrimitive.Input
              autoFocus
              placeholder="ابحث عن درس، تجربة، أداة أو صفحة…"
              className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <CommandPrimitive.List className="max-h-[60vh] overflow-y-auto p-2">
            <CommandPrimitive.Empty className="py-10 text-center text-sm text-muted-foreground">ما لقينا إشي. جرّب كلمة ثانية.</CommandPrimitive.Empty>
            {groups.map(({ group, items }) =>
              items.length ? (
                <CommandPrimitive.Group
                  key={group}
                  heading={group}
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {items.map(({ id, title, hint, path, icon: Icon, keywords }) => (
                    <CommandPrimitive.Item key={id} value={`${title} ${id}`} keywords={keywords} onSelect={() => go(path)} className={itemCls}>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-foreground">{title}</span>
                        {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
                      </span>
                      <CornerDownLeft className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 [[aria-selected=true]_&]:opacity-100" aria-hidden />
                    </CommandPrimitive.Item>
                  ))}
                </CommandPrimitive.Group>
              ) : null,
            )}
          </CommandPrimitive.List>
          <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ للتنقل · Enter للفتح · Esc للإغلاق</span>
            <kbd className="rounded-md border border-border bg-secondary px-1.5 py-0.5 font-sans">Ctrl K</kbd>
          </div>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  );
};

export default GlobalSearch;
