import React, { useEffect, useMemo, useRef } from 'react';
import { logPractice } from '@/lib/learning/events';
import { ToolPracticeContext, type ToolPracticeApi } from './toolPracticeContext';

/** A visit counts as practice only after this much active time and this many interactions. */
const MIN_ACTIVE_S = 30;
const MIN_TOUCHES = 3;
/** Time stops counting this long after the last touch, so an open, forgotten page adds nothing. */
const IDLE_MS = 60_000;

/**
 * Wraps a tool page and reports the student's work to the growth profile (guests are ignored by logPractice):
 * one «lab» row with the active time, plus one row per graded answer. The unit is the tool's title,
 * which toolPathForUnit() turns back into a link.
 */
export const ToolPractice: React.FC<{ subject: string; title: string; path: string; children: React.ReactNode }> = ({ subject, title, path, children }) => {
  const use = useRef({ active: 0, touches: 0, last: 0 });

  useEffect(() => {
    const u = use.current;
    const flush = () => {
      if (u.active < MIN_ACTIVE_S || u.touches < MIN_TOUCHES) return;
      const duration_s = u.active;
      u.active = 0;
      u.touches = 0;
      void logPractice([{ kind: 'lab', subject, unit: title, item_ref: path, duration_s }]);
    };
    const tick = window.setInterval(() => {
      if (document.visibilityState === 'visible' && u.last && Date.now() - u.last < IDLE_MS) u.active += 1;
    }, 1000);
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, [subject, title, path]);

  const api = useMemo<ToolPracticeApi>(() => {
    const seen = new Set<string>();
    return {
      attempt: (item, correct) => {
        if (seen.has(item)) return;
        seen.add(item);
        void logPractice([{ kind: 'sim_quiz', subject, unit: title, item_ref: `${path}#${item}`, correct }]);
      },
      skip: (item) => { seen.add(item); },
      selfRated: (item, remembered) => {
        if (seen.has(item)) return;
        seen.add(item);
        void logPractice([{ kind: 'review', subject, unit: title, item_ref: `${path}#${item}`, meta: { remembered } }]);
      },
    };
  }, [subject, title, path]);

  const touch = () => { use.current.touches += 1; use.current.last = Date.now(); };
  return (
    <ToolPracticeContext.Provider value={api}>
      <div onPointerDown={touch} onKeyDown={touch} onInput={touch}>{children}</div>
    </ToolPracticeContext.Provider>
  );
};
