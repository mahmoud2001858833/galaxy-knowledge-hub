/**
 * Pure formatting helpers for AI replies and Arabic counts.
 * No React, no DOM, no @/ imports.
 */

export type FormattedBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'numbered'; items: string[] }
  | { kind: 'paragraph'; text: string };

/** Strip raw Markdown syntax and decorative symbol runs without losing meaning. */
export function stripMarkdownInline(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?/g, '').trim())
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,،؛:!?؟]|$)/g, '$1$2')
    .replace(/(^|\s)_([^_\n]+)_(?=\s|[.,،؛:!?؟]|$)/g, '$1$2')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/^#{1,6}\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const DIVIDER_RE = /^\s*([-_*=~—–]{3,})\s*$/;
const HEADING_RE = /^\s*#{1,6}\s+(.+)$/;
const BOLD_HEADING_RE = /^\s*\*\*([^*]+?)\*\*\s*:?\s*$/;
const BULLET_RE = /^\s*(?:[-*•▪▫–—])\s+(.+)$/;
const NUMBERED_RE = /^\s*(?:\d+|[٠-٩]+)[.)\-:]\s+(.+)$/;

/** Split an AI reply into clean semantic blocks (headings, bullets, numbered lists, paragraphs). */
export function parseStructuredReply(raw: string): FormattedBlock[] {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: FormattedBlock[] = [];

  const pushBullet = (text: string) => {
    const clean = stripMarkdownInline(text);
    if (!clean) return;
    const last = blocks[blocks.length - 1];
    if (last && last.kind === 'bullets') {
      last.items.push(clean);
    } else {
      blocks.push({ kind: 'bullets', items: [clean] });
    }
  };

  const pushNumbered = (text: string) => {
    const clean = stripMarkdownInline(text);
    if (!clean) return;
    const last = blocks[blocks.length - 1];
    if (last && last.kind === 'numbered') {
      last.items.push(clean);
    } else {
      blocks.push({ kind: 'numbered', items: [clean] });
    }
  };

  let paragraphBuffer: string[] = [];
  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    const merged = stripMarkdownInline(paragraphBuffer.join(' '));
    paragraphBuffer = [];
    if (merged) blocks.push({ kind: 'paragraph', text: merged });
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || DIVIDER_RE.test(line)) {
      flushParagraph();
      continue;
    }

    const headingMatch = HEADING_RE.exec(line);
    if (headingMatch) {
      flushParagraph();
      const text = stripMarkdownInline(headingMatch[1]).replace(/:+$/, '').trim();
      if (text) blocks.push({ kind: 'heading', text });
      continue;
    }

    const boldHeadingMatch = BOLD_HEADING_RE.exec(line);
    if (boldHeadingMatch && boldHeadingMatch[1].length <= 90) {
      flushParagraph();
      const text = stripMarkdownInline(boldHeadingMatch[1]).replace(/:+$/, '').trim();
      if (text) blocks.push({ kind: 'heading', text });
      continue;
    }

    const bulletMatch = BULLET_RE.exec(line);
    if (bulletMatch) {
      flushParagraph();
      pushBullet(bulletMatch[1]);
      continue;
    }

    const numberedMatch = NUMBERED_RE.exec(line);
    if (numberedMatch) {
      flushParagraph();
      pushNumbered(numberedMatch[1]);
      continue;
    }

    // Inline bold-label heading followed by content on the same line: "**التقييم العام:** النص..."
    const inlineSection = /^\*\*([^*]{2,60}?):?\*\*\s*:?\s+(.+)$/.exec(line);
    if (inlineSection) {
      flushParagraph();
      const title = stripMarkdownInline(inlineSection[1]).replace(/:+$/, '').trim();
      const rest = stripMarkdownInline(inlineSection[2]);
      if (title) blocks.push({ kind: 'heading', text: title });
      if (rest) blocks.push({ kind: 'paragraph', text: rest });
      continue;
    }

    paragraphBuffer.push(line);
  }

  flushParagraph();
  return blocks;
}

/**
 * Arabic grammatical number agreement (without tanween).
 * Example: formatArabicCount(3, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة') -> '3 دقائق'
 */
export function formatArabicCount(
  count: number,
  singular: string,
  dual: string,
  plural3to10: string,
  singular11Plus: string,
): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 0) return `0 ${plural3to10}`;
  if (n === 1) return `${singular} واحدة`;
  if (n === 2) return dual;
  const mod100 = n % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${n} ${plural3to10}`;
  return `${n} ${singular11Plus}`;
}

/** Compact numeric Arabic count for labels (e.g., 1 عمل، عملان، 3 أعمال، 11 عملا). */
export function formatCompactCount(
  count: number,
  singular: string,
  dual: string,
  plural3to10: string,
  singular11Plus: string,
): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 0) return `لا يوجد ${singular}`;
  if (n === 1) return `1 ${singular}`;
  if (n === 2) return dual;
  const mod100 = n % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${n} ${plural3to10}`;
  return `${n} ${singular11Plus}`;
}
