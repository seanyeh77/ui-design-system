import { describe, expect, test } from 'vitest';
import { boxRows } from './grid';
import { layoutGraph, type GraphLayout } from './layout';
import { labelWidth } from './text';
import type { LayerGraphEdge, LayerGraphNode } from './types';

// The layout without a browser: there is no canvas here, so text widths are estimated from the number of characters.

const NW = 200;
function layout(nodes: LayerGraphNode[], edges: LayerGraphEdge[], boxW = NW) {
  const rows = boxRows(nodes, boxW, 1);
  const texts = new Map(edges.filter((e) => e.label).map((e) => [e, e.label ?? '']));
  return { rows, out: layoutGraph({ rows, edges, texts, boxW, fullW: NW, colGap: 40, extra: 0 }) };
}

type Rect = { l: number; r: number; t: number; b: number };
const overlap = (a: Rect, b: Rect) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
function overlaps(rects: [string, Rect][]): string[] {
  return rects.flatMap(([a, x], i) =>
    rects
      .slice(i + 1)
      .filter(([, y]) => overlap(x, y))
      .map(([b]) => `${a} / ${b}`),
  );
}
const boxRects = (out: GraphLayout, height: number): [string, Rect][] =>
  Object.entries(out.boxes).map(([id, q]) => [id, { l: q.x, r: q.x + q.w, t: q.y, b: q.y + height }]);
/** The labels with a spot of their own (the others show as numbers). */
const labelRects = (out: GraphLayout): [string, Rect][] =>
  out.labels
    .filter((q) => !q.num)
    .map((q) => {
      const h = q.lines.length * 16;
      return [q.text, { l: q.x, r: q.x + Math.max(...q.lines.map(labelWidth)), t: q.y - h / 2, b: q.y + h / 2 }];
    });

const nodes: LayerGraphNode[] = [
  { id: 'app', name: '被追蹤的程式', external: true },
  { id: 'cli', layer: 0, size: 18 },
  { id: 'worker', layer: 0, size: 91 },
  { id: 'tools', layer: 0 },
  { id: 'lib', layer: 1, size: 114 },
  { id: 'net', layer: 1 },
  { id: 'store', layer: 2 },
];
const cases: [string, LayerGraphEdge[]][] = [
  ['no lines', []],
  [
    'labelled lines into one box',
    [
      { from: 'cli', to: 'lib', label: '環境變數 `APP_SHM`' },
      { from: 'worker', to: 'lib', label: '攔截 17 個呼叫' },
      { from: 'tools', to: 'lib', label: '需要' },
    ],
  ],
  [
    'lines down, up, past a layer and within one',
    [
      { from: 'app', to: 'worker', label: '攔截 `verbs`' },
      { from: 'cli', to: 'store', label: '寫入' },
      { from: 'worker', to: 'lib', count: 7 },
      { from: 'lib', to: 'net', label: '通知' },
      { from: 'store', to: 'cli', label: '回傳結果' },
      { from: 'store', to: 'tools', label: '回報' },
    ],
  ],
];

describe.each(cases)('LayerGraph layout: %s', (_, edges) => {
  test.each([200, 120])('%d px boxes: no two boxes and no two labels overlap, no label covers a box', (boxW) => {
    const { rows, out } = layout(nodes, edges, boxW);
    const boxes = boxRects(out, rows.height);
    const labels = labelRects(out);
    expect(boxes).toHaveLength(nodes.length);
    expect(labels.length + out.numbers.length).toBe(edges.filter((e) => e.label).length);
    expect(overlaps([...boxes, ...labels])).toEqual([]);
    for (const [, q] of [...boxes, ...labels]) {
      expect(q.l).toBeGreaterThanOrEqual(0);
      expect(q.r).toBeLessThanOrEqual(out.W);
      expect(q.t).toBeGreaterThanOrEqual(0);
      expect(q.b).toBeLessThanOrEqual(out.H);
    }
  });

  test('the same input gives the same output, and the input is left as it was', () => {
    const before = structuredClone({ nodes, edges });
    expect(layout(nodes, edges).out).toEqual(layout(nodes, edges).out);
    expect({ nodes, edges }).toEqual(before);
  });
});

test('LayerGraph layout: the boxes of one layer share a height, the layers follow each other downwards, external on top', () => {
  const { rows, out } = layout(nodes, cases[2][1]);
  const tops = rows.layers.map((l) => (rows.byLayer.get(l) ?? []).map((n) => out.boxes[n.id].y));
  for (const row of tops) expect(new Set(row).size).toBe(1);
  expect(tops.map((row) => row[0])).toEqual([...tops.map((row) => row[0])].sort((a, b) => a - b));
  expect(out.boxes.app.y).toBe(Math.min(...Object.values(out.boxes).map((q) => q.y)));
});

test('LayerGraph layout: a line down starts at the bottom of its source and points at the top of its target', () => {
  const { rows, out } = layout(nodes, [{ from: 'cli', to: 'lib' }]);
  const [line] = out.lines;
  const [x, y] = line.d.slice(1).split(' ').map(parseFloat);
  expect(x).toBe(out.boxes.cli.x + NW / 2);
  expect(y).toBe(out.boxes.cli.y + rows.height);
  expect(line.arrow).toMatch(new RegExp(` ${out.boxes.lib.y} Z$`));
});
