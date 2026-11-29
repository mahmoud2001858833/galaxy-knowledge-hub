import type { ReactNode } from 'react';
import { LayoutPanelLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { artifactMeta, type Attachment } from './artifacts';

export interface PanelItem { id: number; attachment: Attachment }

/** Desktop results canvas: every image/map/table of the conversation in one place, the selected one
 * shown large, with a strip to jump between them. On phones results stay inline in the chat. */
export function ResultsPanel({
  items, selectedId, onSelect, children,
}: { items: PanelItem[]; selectedId: number | null; onSelect: (id: number) => void; children: ReactNode }) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-3xl border border-border bg-card shadow-sm" dir="rtl" aria-label="لوحة النتائج">
      <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <LayoutPanelLeft className="h-4 w-4 text-primary" />
        <p className="text-sm font-bold text-foreground">لوحة النتائج</p>
        <span className="text-xs text-muted-foreground">{items.length ? `${items.length} نتيجة` : ''}</span>
      </header>

      {items.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
          {items.map((it) => {
            const m = artifactMeta(it.attachment);
            const Icon = m.icon;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => onSelect(it.id)}
                className={cn(
                  'inline-flex max-w-[12rem] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs',
                  it.id === selectedId ? 'border-primary bg-primary/10 font-semibold text-primary' : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{m.title}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {items.length ? children : (
          <div className="grid h-full place-items-center text-center">
            <div className="max-w-xs space-y-2">
              <LayoutPanelLeft className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-semibold text-foreground">هون بتظهر النتائج</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                الصور التعليمية والخرائط الذهنية وخرائط العلاقات والجداول — اطلبها بالمحادثة وتنفتح هنا بحجم كامل.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default ResultsPanel;
