import React, { useState } from 'react';

/**
 * Keeps what is being typed until it parses, so a half-typed «-» or a trailing comma is not thrown away.
 * `onCommit` runs only for text that `parse` accepts; leaving the box shows the saved value again.
 */
export function DraftInput<V>({ value, parse, onCommit, ...rest }: {
  value: string;
  parse: (raw: string) => V | null;
  onCommit: (v: V) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur'>) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      {...rest}
      value={draft ?? value}
      onChange={(e) => {
        setDraft(e.target.value);
        const parsed = parse(e.target.value);
        if (parsed !== null) onCommit(parsed);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const parseNumber = (raw: string) => (raw.trim() !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null);

/** A number box that can be cleared and retyped; `onNumber` gets every finite number typed. */
export const NumberInput: React.FC<
  { value: number; onNumber: (n: number) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur' | 'type'>
> = ({ value, onNumber, ...rest }) => (
  <DraftInput type="number" value={String(value)} parse={parseNumber} onCommit={onNumber} {...rest} />
);
