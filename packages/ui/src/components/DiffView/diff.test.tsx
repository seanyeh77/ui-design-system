// The algorithm of DiffView (a .tsx file so that the browser project runs it, as it runs every src/**/*.test.tsx).
import { expect, test } from 'vitest';
import { diffChars, diffLines, splitLines, type DiffOp } from './diff';

/** Rebuilds both texts from the ops: they must give back the inputs exactly. */
function check(a: string[], b: string[], ops: DiffOp[]) {
  const oldOut: string[] = [];
  const newOut: string[] = [];
  for (const o of ops) {
    if (o.t !== 'add') oldOut.push(a[o.a]);
    if (o.t !== 'del') newOut.push(b[o.b]);
    if (o.t === 'same') expect(a[o.a]).toBe(b[o.b]);
  }
  expect(oldOut).toEqual(a);
  expect(newOut).toEqual(b);
}
const kinds = (ops: DiffOp[]) => ops.map((o) => o.t[0]).join('');

test('splitLines: \\n or \\r\\n, and a final newline adds no empty line', () => {
  expect(splitLines('')).toEqual([]);
  expect(splitLines('a\nb\n')).toEqual(['a', 'b']);
  expect(splitLines('a\r\nb')).toEqual(['a', 'b']);
  expect(splitLines('a\n\n')).toEqual(['a', '']);
});

test('the shortest script, with removed lines before added ones in each block', () => {
  const a = ['a', 'b', 'c', 'd', 'e'];
  const b = ['a', 'x', 'c', 'd', 'y', 'e', 'f'];
  const ops = diffLines(a, b);
  check(a, b, ops);
  expect(kinds(ops)).toBe('sdassasa');
});

test('equal, empty and one-sided inputs', () => {
  expect(kinds(diffLines(['a', 'b'], ['a', 'b']))).toBe('ss');
  expect(diffLines([], [])).toEqual([]);
  expect(kinds(diffLines([], ['a', 'b']))).toBe('aa');
  expect(kinds(diffLines(['a', 'b'], []))).toBe('dd');
});

test('random inputs always rebuild both texts, with no more edits than the trivial script', () => {
  let seed = 7;
  const rnd = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % n);
  for (let t = 0; t < 200; t++) {
    const a = Array.from({ length: rnd(30) }, () => 'l' + rnd(6));
    const b = Array.from({ length: rnd(30) }, () => 'l' + rnd(6));
    const ops = diffLines(a, b);
    check(a, b, ops);
    // Removed lines never follow added ones inside a block.
    expect(kinds(ops)).not.toMatch(/ad/);
  }
});

test('above the edit limit the middle becomes all removed, then all added', () => {
  const a = ['top', ...Array.from({ length: 50 }, (_, i) => 'a' + i), 'end'];
  const b = ['top', ...Array.from({ length: 50 }, (_, i) => 'b' + i), 'end'];
  const ops = diffLines(a, b, 10);
  check(a, b, ops);
  expect(kinds(ops)).toBe('s' + 'd'.repeat(50) + 'a'.repeat(50) + 's');
});

test('a large file stays fast', () => {
  const a = Array.from({ length: 20000 }, (_, i) => 'line ' + i);
  const b = a.map((l, i) => (i % 500 === 0 ? l + ' changed' : l));
  const t0 = performance.now();
  const ops = diffLines(a, b);
  expect(performance.now() - t0).toBeLessThan(2000);
  check(a, b, ops);
  expect(ops.filter((o) => o.t === 'del').length).toBe(40);
});

test('diffChars marks the changed words of similar lines', () => {
  const a = '    for (int i = 0; i <= n; i++)';
  const b = '    for (int i = 0; i < n; i++)';
  const d = diffChars(a, b);
  expect(d).not.toBeNull();
  expect(d?.a.map(([s, e]) => a.slice(s, e))).toEqual(['<=']);
  expect(d?.b.map(([s, e]) => b.slice(s, e))).toEqual(['<']);
  const c = diffChars('    int *a = malloc(n * sizeof(int));', '    int *a = calloc(n, sizeof(int));');
  expect(c?.a.length).toBeGreaterThan(0);
});

test('diffChars: unrelated or very long lines get no word marks', () => {
  expect(diffChars('return total;', 'printf("%d\\n", x + y);')).toBeNull();
  expect(diffChars('x'.repeat(1001), 'y' + 'x'.repeat(1000))).toBeNull();
});
