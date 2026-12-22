import type { LayerGraphEdge, LayerGraphNode } from './types';
import { textWidth } from './text';

// Where the boxes stand: the rows, the gaps between them, the lanes beside them and the points where lines leave and
// arrive. Plain data and functions of it: no React, no DOM.

/** The padding around the boxes, in px. */
export const PAD = 16;
/** The least gap between two layers. */
const GAP = 56;
// T: a tag on the name's line leaves the name at least this many characters; fewer, and every tag of the diagram goes
// on its own line under the name.
const TAG_KEEP = 8;
/** From the boxes to the first lane of the lines up, and from one lane to the next. */
export const LANE = 20;
const LANE_STEP = 12;
// MA: two or more labelled lines down into one box each make their last turn at a height of their own in the gap
// above it, LANE_H px apart, the rightmost arrow lowest; each label sits on its own line's height just past its
// turn, so no other line runs through it (see laneGroups).
export const LANE_H = 28;
// External boxes form a row of their own above every layer; their lines then route like any other.
const EXTERNAL = Number.NEGATIVE_INFINITY;

export const edgeId = (e: LayerGraphEdge) => e.id ?? `${e.from}->${e.to}`;
/** Lines with a label of their own and no count: inferred, or declared by the project (DC). */
export const isRule = (e: LayerGraphEdge) => !!(e.inferred || e.declared);
/** External boxes have no size: they are not part of the code being measured. */
export const sizeOf = (n: LayerGraphNode) => (n.external && !n.shared ? undefined : n.size);

/** The boxes in their layers, and how high every box is. */
export interface Rows {
  /** The boxes drawn in the diagram: all but the shared ones. */
  main: LayerGraphNode[];
  byLayer: Map<number, LayerGraphNode[]>;
  /** The keys of byLayer, from the top. */
  layers: number[];
  /** The most boxes in one layer. */
  cols: number;
  /** Every tag on a line of its own under the name. */
  tagLine: boolean;
  /** The boxes whose name takes two lines. */
  wrapped: Set<LayerGraphNode>;
  /** The height of every box. */
  height: number;
}

/** Sorts the boxes into layers and works out the height they all share at this box width. */
export function boxRows(nodes: LayerGraphNode[], boxW: number, nameLines: 1 | 2 | undefined): Rows {
  const main = nodes.filter((n) => !n.shared);
  // T (option 1): beside the name, a tag would cut some name to fewer than TAG_KEEP characters at this box width: every
  // tag moves to its own line under the name and the boxes grow from 60 to 76 px, so all boxes stay the same height.
  const tagLine = main.some((n) => {
    if (!n.tag) return false;
    const name = n.name || n.id;
    const tagW = textWidth(n.tag, 12, false) + 12 + (n.tagTone === 'warning' ? 15 : 0);
    const room = boxW - (n.external ? 24 : 28) - 6 - tagW;
    return room < textWidth(name.slice(0, TAG_KEEP), 13, !!n.code) + (name.length > TAG_KEEP ? 1 : 0);
  });
  // S: a name on two lines (nameLines 2) when one does not fit beside its mark and tag.
  const twoLines = (n: LayerGraphNode) => {
    if (nameLines !== 2) return false;
    const tagW = n.tag && !tagLine ? textWidth(n.tag, 12, false) + 12 + (n.tagTone === 'warning' ? 15 : 0) + 6 : 0;
    const room = boxW - (n.external ? 24 : 28) - (n.status ? 21 : 0) - tagW;
    return textWidth(n.name || n.id, 13, !!n.code) > room;
  };
  const wrapped = new Set(main.filter(twoLines));
  // Every box the same height: the tallest box's rows (name, tag, external, size, state and its bar), 4 px apart,
  // with 18 px for the padding. A diagram with states keeps the bar's room in every box, so no box grows when a step
  // starts running.
  const anyStatus = main.some((n) => n.status);
  const height = Math.max(
    tagLine ? 76 : 60,
    ...(anyStatus || nameLines === 2
      ? main.map((n) => {
          const rows = [
            wrapped.has(n) ? 36 : 18,
            tagLine && n.tag ? 16 : 0,
            n.external && !n.shared ? 16 : 0,
            sizeOf(n) != null ? 16 : 0,
            anyStatus ? 16 : 0,
            anyStatus ? 4 : 0,
          ].filter(Boolean);
          return 18 + rows.reduce((a, b) => a + b, 0) + 4 * (rows.length - 1);
        })
      : []),
  );
  const byLayer = new Map<number, LayerGraphNode[]>();
  for (const n of main) {
    const l = n.external ? EXTERNAL : n.layer || 0;
    byLayer.set(l, [...(byLayer.get(l) ?? []), n]);
  }
  const layers = [...byLayer.keys()].sort((a, b) => a - b);
  const cols = Math.max(1, ...layers.map((l) => byLayer.get(l)?.length ?? 0));
  return { main, byLayer, layers, cols, tagLine, wrapped, height };
}

export interface LayoutInput {
  rows: Rows;
  /** The lines to draw: both ends are boxes of rows. */
  edges: LayerGraphEdge[];
  /** The text of each line that shows one: inferred, declared or labelled, or related to the selection, which shows
   *  the count. */
  texts: ReadonlyMap<LayerGraphEdge, string>;
  /** The width of the boxes, and what it was before they narrowed (PM). */
  boxW: number;
  fullW: number;
  /** The space between two boxes of a layer. */
  colGap: number;
  /** HC: dragged down, what each gap between layers gets of the extra height. */
  extra: number;
}

/** An empty record keyed by box id. Without Object's own properties, so a box called `constructor` has no entry yet. */
export const byId = <T>(): Record<string, T> => Object.create(null) as Record<string, T>;

type EdgesOf<K extends string | number> = Record<K, LayerGraphEdge[]>;

/** The diagram while it is laid out. pos, gaps, W and H change from one drawing to the next (see layoutGraph); the
 *  rest stays. */
export interface Grid extends LayoutInput {
  /** The width of an external box alone in its row (see boxOf). */
  extW: number;
  layerIndex: Record<string, number>;
  /** The lines that leave a box from its bottom and the ones that enter its top, from left to right. */
  outs: EdgesOf<string>;
  ins: EdgesOf<string>;
  /** The lines up, by their source and by their target, and by the side their lane is on. */
  upOut: EdgesOf<string>;
  upIn: EdgesOf<string>;
  upsL: LayerGraphEdge[];
  upsR: LayerGraphEdge[];
  /** The lines between two boxes of one layer, by their target and by their layer. */
  flatIn: EdgesOf<string>;
  flatRow: EdgesOf<number>;
  /** MA: the lines with a label into one box, two or more, the rightmost arrow first; and all of them together. */
  laneGroups: EdgesOf<string>;
  laned: Set<LayerGraphEdge>;
  /** The top left corner of each box's place. */
  pos: Record<string, { x: number; y: number }>;
  /** The gap under each layer: GAP, or more where the label of a line up needs the room (see layoutGraph). */
  gaps: number[];
  W: number;
  H: number;
}

export function makeGrid(input: LayoutInput): Grid {
  const { rows, edges, texts, boxW: NW, colGap: COL } = input;
  const { byLayer, layers, cols } = rows;
  const W = PAD * 2 + cols * NW + (cols - 1) * COL;
  // HC: dragged down, the extra height is shared by the gaps between layers.
  const between = Math.max(0, layers.length - 1);
  const pos: Grid['pos'] = byId();
  const layerIndex = byId<number>();
  layers.forEach((l, k) => {
    const row = byLayer.get(l) ?? [];
    const off = (W - (row.length * NW + (row.length - 1) * COL)) / 2;
    row.forEach((n, i) => {
      pos[n.id] = { x: off + i * (NW + COL), y: 0 };
      layerIndex[n.id] = k;
    });
  });
  const grid: Grid = {
    ...input,
    extW: Math.max(NW, Math.min(input.fullW, W - PAD)),
    layerIndex,
    outs: byId(),
    ins: byId(),
    upOut: byId(),
    upIn: byId(),
    upsL: [],
    upsR: [],
    flatIn: byId(),
    flatRow: {},
    laneGroups: byId(),
    laned: new Set(),
    pos,
    gaps: layers.map((_, k) => GAP + (k < between ? input.extra : 0)),
    W,
    H: 0,
  };
  const { outs, ins, upOut, upIn, flatIn, flatRow, upsL, upsR, laneGroups } = grid;
  for (const e of edges) {
    if (isUp(grid, e)) {
      (upOut[e.from] ??= []).push(e);
      (upIn[e.to] ??= []).push(e);
      (onLeft(grid, e) ? upsL : upsR).push(e);
      continue;
    }
    (outs[e.from] ??= []).push(e);
    if (isFlat(grid, e)) {
      (flatIn[e.to] ??= []).push(e);
      (flatRow[layerIndex[e.from]] ??= []).push(e);
      continue;
    }
    (ins[e.to] ??= []).push(e);
  }
  for (const k in outs) outs[k].sort((a, b) => pos[a.to].x - pos[b.to].x);
  for (const k in ins) ins[k].sort((a, b) => pos[a.from].x - pos[b.from].x);
  // Room beside the boxes for the lanes only: the labels sit beside the lane, between the layers (PB), so they do not
  // widen the diagram. The left side shifts every box right, the right side widens it.
  if (upsL.length) {
    const shift = Math.max(0, PAD + (upsL.length - 1) * LANE_STEP + LANE - boxesLeft(grid));
    for (const id in pos) pos[id].x += shift;
    grid.W += shift;
  }
  if (upsR.length) grid.W = Math.max(grid.W, boxesRight(grid) + LANE + (upsR.length - 1) * LANE_STEP + PAD);
  const into: EdgesOf<string> = byId();
  for (const e of edges) if (ins[e.to]?.includes(e) && texts.has(e)) (into[e.to] ??= []).push(e);
  for (const id in into) {
    if (into[id].length < 2) continue;
    // The rightmost arrow first: lane 0 (the lowest) in the default order.
    laneGroups[id] = into[id].sort((a, b) => txOf(grid, b) - txOf(grid, a));
    for (const e of laneGroups[id]) grid.laned.add(e);
  }
  return grid;
}

export const rowTop = (grid: Grid, k: number) => PAD + k * grid.rows.height + grid.gaps.slice(0, k).reduce((a, b) => a + b, 0);

/** Puts the rows at the heights the gaps give, and the diagram's height with them. */
export function placeRows(grid: Grid) {
  const { pos, rows, flatRow } = grid;
  const last = rows.layers.length - 1;
  for (const id in pos) pos[id].y = rowTop(grid, grid.layerIndex[id]);
  // The last row's flat lines need room under it; others use the gap below their row.
  const flat = flatRow[last]?.length ?? 0;
  grid.H = rowTop(grid, last) + rows.height + PAD + (flat ? 20 + 10 * (flat - 1) : 0);
}

/** An external box alone in its row keeps its full width when the others narrow (PM), centred where it was, so its
 *  name is not cut (「被追蹤的程式」). */
export function boxOf(grid: Grid, id: string): { x: number; w: number } {
  const extRow = grid.rows.byLayer.get(EXTERNAL) ?? [];
  const wide = extRow.length === 1 && extRow[0].id === id ? grid.extW : grid.boxW;
  return { x: grid.pos[id].x + (grid.boxW - wide) / 2, w: wide };
}

/** A line to a higher layer (a data channel back up): it leaves the source's right side, runs up a lane along the
 *  diagram's right edge and enters the target's right side. The diagram widens on the right for the lanes and labels. */
export const isUp = (grid: Grid, e: LayerGraphEdge) => grid.layerIndex[e.to] < grid.layerIndex[e.from];
/** A line between two boxes of one layer: out of the source's bottom, across the gap below the row, up into the
 *  target's bottom (it used to be drawn as a line down and climbed through the target box). */
export const isFlat = (grid: Grid, e: LayerGraphEdge) => e.from !== e.to && grid.layerIndex[e.to] === grid.layerIndex[e.from];

/** The boxes of the k-th layer from the top; none outside the diagram. */
export const rowAt = (grid: Grid, k: number) => grid.rows.byLayer.get(grid.rows.layers[k]) ?? [];
export const rightmost = (grid: Grid, id: string) => rowAt(grid, grid.layerIndex[id]).at(-1)?.id === id;
export const leftmost = (grid: Grid, id: string) => rowAt(grid, grid.layerIndex[id])[0]?.id === id;
/** The lane is on the side where the target is the outermost box, so the line can enter its side; the right one
 *  when both or neither (then it enters from below). */
export const onLeft = (grid: Grid, e: LayerGraphEdge) => !rightmost(grid, e.to) && leftmost(grid, e.to);

// Read from the boxes each time: they move right when a label is written out past the left edge (layoutGraph), and the
// lanes must move with them, or a lane up would run behind the boxes it should pass beside.
export const boxesLeft = (grid: Grid) => Math.min(...grid.rows.main.map((n) => grid.pos[n.id].x));
export const boxesRight = (grid: Grid) => Math.max(0, ...grid.rows.main.map((n) => grid.pos[n.id].x + grid.boxW));
export const laneX = (grid: Grid, e: LayerGraphEdge) =>
  onLeft(grid, e) ? boxesLeft(grid) - LANE - grid.upsL.indexOf(e) * LANE_STEP : boxesRight(grid) + LANE + grid.upsR.indexOf(e) * LANE_STEP;

/** Where a line leaves a box: spread over its whole width, 16 px in from each edge, so the labels of the lines
 *  that leave it have room between them; one line leaves from the middle. */
export function outX(grid: Grid, e: LayerGraphEdge): number {
  const { x } = grid.pos[e.from];
  const i = grid.outs[e.from].indexOf(e);
  const n = grid.outs[e.from].length;
  return Math.round(n < 2 ? x + grid.boxW / 2 : x + 16 + ((grid.boxW - 32) * i) / (n - 1));
}
/** Where a line arrives: spread evenly over the box's width. ES: an arrow on the same x as a line leaving a box in
 *  the row above (a box straight above, both in the middle) would join it into one line: it moves 24 px aside. */
export function txOf(grid: Grid, e: LayerGraphEdge): number {
  const { pos, ins, outs, boxW: NW } = grid;
  const x = Math.round(pos[e.to].x + (NW * (ins[e.to].indexOf(e) + 1)) / (ins[e.to].length + 1));
  const above = rowAt(grid, grid.layerIndex[e.to] - 1).filter((n) => n.id !== e.from);
  const exits = above.flatMap((n) => (outs[n.id] ?? []).filter((o) => o.to !== e.to).map((o) => outX(grid, o)));
  if (!exits.some((q) => Math.abs(q - x) < 8)) return x;
  const right = x + 24;
  return right <= pos[e.to].x + NW - 12 && !exits.some((q) => Math.abs(q - right) < 8) ? right : x - 24;
}

/** How many lanes (MA) the gap under the k-th layer holds: the most of any box below it. */
export const lanesIn = (grid: Grid, k: number) =>
  Math.max(
    0,
    ...Object.keys(grid.laneGroups)
      .filter((id) => grid.layerIndex[id] - 1 === k)
      .map((id) => grid.laneGroups[id].length),
  );
