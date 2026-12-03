import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, School, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Board, BoardStudent } from './api';
import { fmtClock } from './ui';

const PLACE = [
  { h: 'h-28 sm:h-32', tone: 'bg-gradient-to-t from-brand-from to-brand-to text-primary-foreground', ring: 'ring-primary' },
  { h: 'h-20 sm:h-24', tone: 'bg-primary/15 text-primary', ring: 'ring-primary/40' },
  { h: 'h-14 sm:h-16', tone: 'bg-warning/15 text-warning', ring: 'ring-warning/50' },
];

function initial(name: string) {
  return name.trim().charAt(0) || '؟';
}

export function Podium({ top }: { top: { name: string; score: number; sub?: string | null; me?: boolean }[] }) {
  if (!top.length) return null;
  // 2nd · 1st · 3rd
  const order = [1, 0, 2].filter((i) => top[i]);
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4" aria-label="منصة التتويج">
      {order.map((i, k) => {
        const p = top[i];
        return (
          <motion.div key={`${p.name}-${i}`} className="flex w-24 flex-col items-center sm:w-32"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * k + (i === 0 ? 0.3 : 0), type: 'spring', stiffness: 160, damping: 16 }}>
            {i === 0 && (
              <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.8, type: 'spring' }}>
                <Crown className="mb-1 h-7 w-7 text-warning" aria-hidden />
              </motion.div>
            )}
            <div className={cn('grid h-12 w-12 place-items-center rounded-full bg-card text-lg font-black ring-4 sm:h-14 sm:w-14', PLACE[i].ring)}>
              {initial(p.name)}
            </div>
            <p className={cn('mt-2 line-clamp-1 text-center text-sm font-bold', p.me && 'text-primary')}>{p.name}{p.me ? ' (أنت)' : ''}</p>
            {p.sub && <p className="line-clamp-1 text-center text-[11px] text-muted-foreground">{p.sub}</p>}
            <motion.div className={cn('mt-2 flex w-full flex-col items-center justify-start rounded-t-2xl pt-2', PLACE[i].tone, PLACE[i].h)}
              initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ originY: 1 }} transition={{ delay: 0.15 * k, duration: 0.5, ease: 'easeOut' }}>
              <span className="text-2xl font-black leading-none">{i + 1}</span>
              <span className="mt-1 text-xs font-bold tabular-nums opacity-90">{p.score}</span>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

function StudentRow({ s }: { s: BoardStudent }) {
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5', s.me ? 'bg-primary/10 ring-1 ring-primary/30' : 'odd:bg-muted/40')}>
      <span className="w-7 shrink-0 text-center text-sm font-black tabular-nums text-muted-foreground">{s.rank}</span>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate font-semibold', s.me && 'text-primary')}>{s.name}{s.me ? ' (أنت)' : ''}</span>
        <span className="block truncate text-xs text-muted-foreground">{s.school ?? (s.section ? `شعبة ${s.section}` : '')}</span>
      </span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{s.correct}/{s.total} · {fmtClock(s.time)}</span>
      <span className="w-14 shrink-0 text-end font-black tabular-nums">{s.score}</span>
    </motion.li>
  );
}

/** Students and groups (schools or sections) for one challenge; refreshes come from the parent. */
export function Leaderboard({ board }: { board: Board }) {
  const [tab, setTab] = useState<'students' | 'groups'>('students');
  const groupWord = board.group_label === 'section' ? 'الشعب' : 'المدارس';
  const top = board.students.filter((s) => s.rank <= 3).slice(0, 3);
  const rest = board.students.filter((s) => !top.includes(s));

  if (!board.students.length) {
    return <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">لم يُنهِ أحد هذا التحدي بعد. كن الأول على المنصة!</p>;
  }

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1 text-sm" role="tablist">
        {(['students', 'groups'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={cn('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors', tab === t ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
            {t === 'students' ? <Users className="h-4 w-4" /> : <School className="h-4 w-4" />}
            {t === 'students' ? 'الطلاب' : groupWord}
          </button>
        ))}
      </div>

      {tab === 'students' ? (
        <>
          <Podium top={top.map((s) => ({ name: s.name, score: s.score, sub: s.school ?? (s.section ? `شعبة ${s.section}` : null), me: s.me }))} />
          {rest.length > 0 && <ul className="space-y-1"><AnimatePresence initial={false}>{rest.map((s) => <StudentRow key={`${s.rank}-${s.name}-${s.score}`} s={s} />)}</AnimatePresence></ul>}
        </>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">نقاط {board.group_label === 'section' ? 'الشعبة' : 'المدرسة'} = متوسط أفضل {board.top_n} طلاب فيها، حتى لا تفوز الأكبر لمجرد عددها.</p>
          {board.groups.length === 0 ? (
            <p className="text-sm text-muted-foreground">لا توجد {groupWord} مرتبطة بالمشاركين بعد. يربط الطالب مدرسته من جسر التواصل.</p>
          ) : (
            <ol className="space-y-2">
              {board.groups.map((g, i) => {
                const max = board.groups[0].score || 1;
                return (
                  <li key={g.name} className="rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2 font-semibold">
                        <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black', i === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted')}>{i + 1}</span>
                        <span className="truncate">{board.group_label === 'section' ? `شعبة ${g.name}` : g.name}</span>
                      </span>
                      <span className="shrink-0 font-black tabular-nums">{g.score}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div className="h-full rounded-full bg-gradient-to-l from-brand-from to-brand-to" initial={{ width: 0 }} animate={{ width: `${(100 * g.score) / max}%` }} transition={{ duration: 0.7 }} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{g.players} مشارك · أعلى نتيجة {g.best}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
