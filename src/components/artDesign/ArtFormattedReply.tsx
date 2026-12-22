import React from 'react';
import { parseStructuredReply } from './ArtTextFormat';

interface ArtFormattedReplyProps {
  text: string;
  className?: string;
}

/**
 * Renders AI or structured Arabic text as clean headings, bullet lists, numbered steps,
 * and paragraphs without raw Markdown symbols.
 */
export const ArtFormattedReply: React.FC<ArtFormattedReplyProps> = ({ text, className = '' }) => {
  const blocks = parseStructuredReply(text);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-3 text-sm leading-relaxed text-foreground ${className}`} dir="rtl">
      {blocks.map((block, index) => {
        if (block.kind === 'heading') {
          return (
            <h4
              key={index}
              className="flex items-center gap-2 pt-1 text-sm font-black text-foreground"
            >
              <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
              <span>{block.text}</span>
            </h4>
          );
        }

        if (block.kind === 'bullets') {
          return (
            <ul key={index} className="space-y-1.5 pr-4">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2 text-foreground/90">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.kind === 'numbered') {
          return (
            <ol key={index} className="space-y-1.5 pr-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2.5 text-foreground/90">
                  <span
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[11px] font-bold text-primary"
                    dir="ltr"
                  >
                    {itemIdx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={index} className="text-foreground/90">
            {block.text}
          </p>
        );
      })}
    </div>
  );
};

export default ArtFormattedReply;
