export interface DiffLine { kind: 'same' | 'add' | 'remove'; text: string }

/** Line-by-line comparison (longest common subsequence). Removed lines come before the added ones that replace them. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r/g, '').split('\n'), b = after.replace(/\r/g, '').split('\n');
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ kind: 'same', text: a[i] }); i++; j++; }
    else if (i < a.length && (j === b.length || L[i + 1][j] >= L[i][j + 1])) out.push({ kind: 'remove', text: a[i++] });
    else out.push({ kind: 'add', text: b[j++] });
  }
  return out;
}
