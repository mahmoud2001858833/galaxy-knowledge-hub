import React, { useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface PythonCodeEditorProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  errorLine?: number | null;
  minRows?: number;
  placeholder?: string;
}

/**
 * Accessible monospace Python editor with line numbers, auto-indentation on Enter,
 * 4-space Tab indentation, and Escape -> Tab keyboard exit.
 */
export const PythonCodeEditor: React.FC<PythonCodeEditorProps> = ({
  id,
  label,
  value,
  onChange,
  errorLine = null,
  minRows = 11,
  placeholder,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [escapeArmed, setEscapeArmed] = useState(false);

  const lineCount = useMemo(() => Math.max(minRows, value.split('\n').length), [value, minRows]);

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const applyEdit = (nextValue: string, selStart: number, selEnd = selStart) => {
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.selectionStart = selStart;
        el.selectionEnd = selEnd;
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;

    if (e.key === 'Escape') {
      setEscapeArmed(true);
      return;
    }

    if (e.key === 'Tab') {
      if (escapeArmed) {
        setEscapeArmed(false);
        return; // Allow browser focus traversal out of editor
      }
      e.preventDefault();
      const start = el.selectionStart;
      const end = el.selectionEnd;

      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const lineText = value.slice(lineStart, end);
        const match = lineText.match(/^ {1,4}/);
        if (match) {
          const removed = match[0].length;
          const next = value.slice(0, lineStart) + value.slice(lineStart + removed);
          applyEdit(next, Math.max(lineStart, start - removed), Math.max(lineStart, end - removed));
        }
        return;
      }

      const indent = '    ';
      const next = value.slice(0, start) + indent + value.slice(end);
      applyEdit(next, start + indent.length);
      return;
    }

    if (escapeArmed) {
      setEscapeArmed(false);
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const beforeCursor = value.slice(lineStart, start);
      const leading = beforeCursor.match(/^ */)?.[0] ?? '';
      const extra = beforeCursor.trimEnd().endsWith(':') ? '    ' : '';
      const insert = `\n${leading}${extra}`;
      const next = value.slice(0, start) + insert + value.slice(end);
      applyEdit(next, start + insert.length);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-bold text-foreground">
          {label}
        </label>
        {errorLine !== null && (
          <span className="rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-bold text-destructive">
            خطأ عند السطر {errorLine}
          </span>
        )}
      </div>

      <div
        dir="ltr"
        className="flex overflow-hidden rounded-2xl border border-border bg-background focus-within:ring-2 focus-within:ring-ring"
      >
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="select-none overflow-hidden border-r border-border bg-muted/50 py-3 text-right font-mono text-xs leading-6 text-muted-foreground"
          style={{ width: '2.75rem' }}
        >
          {Array.from({ length: lineCount }, (_, idx) => {
            const num = idx + 1;
            const isErr = errorLine === num;
            return (
              <div
                key={num}
                className={cn(
                  'px-2',
                  isErr && 'bg-destructive/15 font-bold text-destructive',
                )}
              >
                {num}
              </div>
            );
          })}
        </div>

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
          rows={minRows}
          placeholder={placeholder}
          className="min-h-[16rem] w-full flex-1 resize-y bg-transparent px-3 py-3 font-mono text-sm leading-6 text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          اضغط <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Tab</kbd> لإدراج 4 مسافات،
          واضغط <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Esc</kbd> ثم{' '}
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Tab</kbd> لمغادرة المحرر.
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
