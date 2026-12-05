import React from 'react';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CONNECTED_PLATFORMS, connectedPlatformHref, type ConnectedPlatform } from '@/config/platformSections';
import { cn } from '@/lib/utils';

const isExternal = (href: string) => /^https?:\/\//.test(href);

type RowProps = { p: ConnectedPlatform; compact?: boolean } & React.HTMLAttributes<HTMLElement>;

// forwardRef + rest props: DropdownMenuItem asChild hands its ref, focus and key handlers to the row
const PlatformRow = React.forwardRef<HTMLElement, RowProps>(({ p, compact, className, ...rest }, ref) => {
  const href = connectedPlatformHref(p);
  const Icon = p.icon;
  const body = (
    <>
      <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <span className="flex min-w-0 flex-col">
        <span className="text-xs font-semibold text-foreground">{p.title}</span>
        {!compact && <span className="truncate text-[11px] text-muted-foreground">{p.description}</span>}
      </span>
      {!href && (
        <span className="ms-auto rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">قريباً</span>
      )}
    </>
  );
  const cls = cn('flex w-full items-center gap-2 rounded-xl px-2 py-2', className);
  if (!href) {
    return (
      <div ref={ref as React.Ref<HTMLDivElement>} {...rest} className={cn(cls, 'opacity-60')} aria-disabled>
        {body}
      </div>
    );
  }
  return (
    <a
      ref={ref as React.Ref<HTMLAnchorElement>}
      {...rest}
      href={href}
      className={cn(cls, 'hover:bg-muted')}
      {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {body}
    </a>
  );
});
PlatformRow.displayName = 'PlatformRow';

/** «منصاتنا» in the desktop top bar: the four sister platforms, same account. */
export const ConnectedPlatformsMenu: React.FC = () => (
  <DropdownMenu>
    <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
      <LayoutGrid className="h-3.5 w-3.5 opacity-80" aria-hidden />
      <span>منصاتنا</span>
      <ChevronDown className="h-3 w-3 opacity-70" aria-hidden />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-64 rounded-2xl border border-border bg-card p-2 text-foreground">
      <DropdownMenuLabel className="px-2 py-1.5 text-xs text-muted-foreground">منصاتنا · نفس الحساب</DropdownMenuLabel>
      <DropdownMenuSeparator className="bg-border" />
      {CONNECTED_PLATFORMS.map((p) => (
        <DropdownMenuItem key={p.id} asChild className="cursor-pointer p-0 focus:bg-muted">
          <PlatformRow p={p} />
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

/** The same list for the phone menu drawer. */
export const ConnectedPlatformsList: React.FC = () => (
  <div className="space-y-1">
    <span className="mb-2 block px-2 text-[11px] font-bold text-muted-foreground">منصاتنا · نفس الحساب</span>
    {CONNECTED_PLATFORMS.map((p) => (
      <PlatformRow key={p.id} p={p} compact />
    ))}
  </div>
);

export default ConnectedPlatformsMenu;
