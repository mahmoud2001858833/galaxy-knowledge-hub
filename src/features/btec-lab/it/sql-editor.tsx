import React, { useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { tokenizeSql, type SqlToken } from './sql-data';

interface SqlHighlightEditorProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}

const TOKEN_CLASS: Record<SqlToken['kind'], string> = {
  keyword: 'font-bold text-primary',
  string: 'text-success',
  number: 'font-semibold text-gold',
  comment: 'italic text-muted-foreground',
  plain: 'text-foreground',
};

/**
 * SQL editor with React-rendered syntax highlight overlay (no HTML injection).
 * Supports Tab indentation (2 spaces) and Escape -> Tab keyboard exit.
 */
export const SqlHighlightEditor: React.FC<SqlHighlightEditorProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const [escapeArmed, setEscapeArmed] = useState(false);

  const tokens = useMemo(() => tokenizeSql(value), [value]);

  const syncScroll = () => {
    if (preRef.current && textareaRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setEscapeArmed(true);
      return;
    }
    if (e.key === 'Tab') {
      if (escapeArmed) {
        setEscapeArmed(false);
        return;
      }
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = value.slice(0, start) + '  ' + value.slice(end);
      onChange(next);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
      return;
    }
    if (escapeArmed) setEscapeArmed(false);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-bold text-foreground">
        {label}
      </label>

      <div
        dir="ltr"
        className="relative min-h-[11rem] overflow-hidden rounded-2xl border border-border bg-background focus-within:ring-2 focus-within:ring-ring"
      >
        {/* Highlighted overlay */}
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none m-0 h-44 w-full overflow-auto whitespace-pre-wrap break-words p-3.5 font-mono text-sm leading-6"
        >
          {value.length === 0 ? (
            <span className="text-muted-foreground">{placeholder ?? ''}</span>
          ) : (
            tokens.map((t, idx) => (
              <span key={idx} className={TOKEN_CLASS[t.kind]}>
                {t.text}
              </span>
            ))
          )}
          {'\n'}
        </pre>

        {/* Transparent interactive textarea aligned identically */}
        <textarea
          ref={textareaRef}
          id={id}
          dir="ltr"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => setEscapeArmed(false)}
          onScroll={syncScroll}
          className={cn(
            'absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre-wrap break-words bg-transparent p-3.5 font-mono text-sm leading-6 text-transparent caret-foreground focus:outline-none',
          )}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          اضغط <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Esc</kbd> ثم{' '}
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Tab</kbd> للخروج من محرر SQL.
        </span>
        {escapeArmed && (
          <span className="font-bold text-primary" role="status" aria-live="polite">
            اضغط Tab الآن للانتقال خارج المحرر
          </span>
        )}
      </div>
    </div>
  );
};
