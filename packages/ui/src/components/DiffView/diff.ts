/* DiffView's diff: Myers' O(ND) line diff, and a word-level diff inside a changed line that pairs with one line on the
   other side. No dependency. */

/** One line of the result: unchanged (in both), removed (only in the old text) or added (only in the new). `a` and `b`
 *  are 0-based line indexes in the old and new text. */
export type DiffOp = { t: 'same'; a: number; b: number } | { t: 'del'; a: number } | { t: 'add'; b: number };

/** The edit distance above which the line diff stops looking for a shorter script: the lines between the common start
 *  and end are then shown as all removed, then all added. Keeps the work and memory bounded (about D² / 2 numbers). */
export const MAX_EDITS = 1000;

/** Splits a text into lines: \n or \r\n; a final newline does not add an empty last line. */
export function splitLines(text: string): string[] {
  if (!text) return [];
  const lines = text.split(/\r?\n/);
  if (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** Myers' shortest edit script between two sequences, compared with ===. Returns, for each step, which kind it is.
 *  null when the distance is above maxD. */
function myers<T>(a: T[], b: T[], maxD: number): ('same' | 'del' | 'add')[] | null {
  const n = a.length;
  const m = b.length;
  const max = Math.min(n + m, maxD);
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= max && found < 0; d++) {
    trace.push(v.slice(off - d - 1, off + d + 2));
    for (let k = -d; k <= d; k += 2) {
      // Down (an addition) when on the lower diagonal edge or when the diagonal above reached further.
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
  }
  if (found < 0) return null;
  // Walk back through the saved rows. trace[d] holds v before step d, for k from -d-1 to d+1.
  const out: ('same' | 'del' | 'add')[] = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const row = trace[d];
    const at = (k: number) => row[k + d + 1];
    const k = x - y;
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
    const pk = down ? k + 1 : k - 1;
    const px = at(pk);
    const py = px - pk;
    while (x > px + (down ? 0 : 1) && y > py + (down ? 1 : 0)) {
      out.push('same');
      x--;
      y--;
    }
    out.push(down ? 'add' : 'del');
    if (down) y--;
    else x--;
  }
  while (x > 0 && y > 0) {
    out.push('same');
    x--;
    y--;
  }
  return out.reverse();
}

/** The line diff of two texts (already split into lines). Within each changed block the removed lines come before the
 *  added ones. Common lines at the start and end are matched first; above MAX_EDITS edits between them, the block in
 *  between is all removed, then all added. */
export function diffLines(a: string[], b: string[], maxEdits = MAX_EDITS): DiffOp[] {
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const midA = a.slice(pre, a.length - suf);
  const midB = b.slice(pre, b.length - suf);
  const steps = myers(midA, midB, maxEdits) ?? [...midA.map(() => 'del' as const), ...midB.map(() => 'add' as const)];
  const ops: DiffOp[] = [];
  for (let i = 0; i < pre; i++) ops.push({ t: 'same', a: i, b: i });
  let x = pre;
  let y = pre;
  let dels: DiffOp[] = [];
  let adds: DiffOp[] = [];
  const flush = () => {
    ops.push(...dels, ...adds);
    dels = [];
    adds = [];
  };
  for (const s of steps) {
    if (s === 'same') {
      flush();
      ops.push({ t: 'same', a: x++, b: y++ });
    } else if (s === 'del') dels.push({ t: 'del', a: x++ });
    else adds.push({ t: 'add', b: y++ });
  }
  flush();
  for (let i = 0; i < suf; i++) ops.push({ t: 'same', a: x++, b: y++ });
  return ops;
}

/** A changed stretch inside a line: [start, end) in UTF-16 units. */
export type Span = [number, number];

/** The least share of a paired line that must be unchanged (characters of unchanged words over the longer line, spaces
 *  not counted) for its changed words to be marked; below it the two lines are unrelated and only the line tint shows. */
export const SIMILAR = 0.4;
/** Lines longer than this (in characters) get no word marks. */
export const MAX_LINE = 1000;

/** Words, runs of spaces and runs of other characters (an operator such as <= stays whole). */
function words(s: string): string[] {
  return s.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]+/gu) ?? [];
}

/** The changed words of a removed line `a` and the added line `b` it pairs with, as spans in each; null when the lines
 *  are not similar enough (see SIMILAR) or too long. Neighbouring spans with only spaces between them merge. */
export function diffChars(a: string, b: string): { a: Span[]; b: Span[] } | null {
  if (a.length > MAX_LINE || b.length > MAX_LINE) return null;
  const wa = words(a);
  const wb = words(b);
  const steps = myers(wa, wb, 200);
  if (!steps) return null;
  const sa: Span[] = [];
  const sb: Span[] = [];
  let ia = 0;
  let ib = 0;
  let pa = 0;
  let pb = 0;
  let same = 0;
  const push = (spans: Span[], s: number, e: number, text: string) => {
    const last = spans[spans.length - 1];
    if (last && /^\s*$/.test(text.slice(last[1], s))) last[1] = e;
    else spans.push([s, e]);
  };
  for (const s of steps) {
    if (s === 'same') {
      const w = wa[ia++];
      ib++;
      if (!/^\s+$/.test(w)) same += w.length;
      pa += w.length;
      pb += w.length;
    } else if (s === 'del') {
      const w = wa[ia++];
      if (!/^\s+$/.test(w)) push(sa, pa, pa + w.length, a);
      pa += w.length;
    } else {
      const w = wb[ib++];
      if (!/^\s+$/.test(w)) push(sb, pb, pb + w.length, b);
      pb += w.length;
    }
  }
  const len = Math.max(a.replace(/\s+/g, '').length, b.replace(/\s+/g, '').length);
  if (!len || same / len < SIMILAR) return null;
  return { a: sa, b: sb };
}
