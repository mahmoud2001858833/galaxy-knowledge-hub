import { useEffect, useState } from 'react';
import { Check, ChevronsUpDown, School } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { SCHOOLS } from '@/data/schoolsAndGrades';

const db = supabase as unknown as SupabaseClient;
let cache: string[] | null = null;

/** Pick the school from the schools table (so a teacher and their students match exactly); typing a
 * school that is not listed yet is still allowed. */
export function SchoolPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [names, setNames] = useState<string[]>(cache ?? SCHOOLS);

  useEffect(() => {
    if (cache) return;
    db.from('schools').select('name').eq('active', true).order('name').limit(2000).then(({ data }) => {
      const list = ((data ?? []) as { name: string }[]).map((r) => r.name.trim()).filter(Boolean);
      if (list.length) { cache = [...new Set(list)]; setNames(cache); }
    });
  }, []);

  const typed = query.trim();
  const exact = names.some((n) => n === typed);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" role="combobox" aria-expanded={open}
          className="mt-1.5 flex w-full items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-start text-sm outline-none transition-colors focus:border-primary/60">
          <School className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className={cn('min-w-0 flex-1 truncate', !value && 'text-muted-foreground')}>{value || 'اختر مدرستك'}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-72 p-0" align="start" dir="rtl">
        <Command>
          <CommandInput placeholder="ابحث باسم المدرسة…" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>لا توجد مدرسة بهذا الاسم.</CommandEmpty>
            {typed && !exact && (
              <CommandGroup>
                <CommandItem value={`__typed ${typed}`} onSelect={() => { onChange(typed); setOpen(false); }}>
                  استخدم «{typed}» كما كتبته
                </CommandItem>
              </CommandGroup>
            )}
            <CommandGroup>
              {names.map((n) => (
                <CommandItem key={n} value={n} onSelect={() => { onChange(n); setOpen(false); setQuery(''); }}>
                  <Check className={cn('h-4 w-4', value === n ? 'opacity-100' : 'opacity-0')} />{n}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
