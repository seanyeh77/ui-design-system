import type { LayerGraphEdge } from './types';
import { labelWidth, wraps } from './text';
import { PAD, boxOf, rowTop, type Grid } from './grid';
import type { Box, Mark, Pt, Routes } from './lines';

// Where the label of each line goes, once the lines run. Labels sit beside their arrowheads, inside the diagram, clear of
// every line, box and other label; one with no such spot asks for a taller gap (layout.ts draws again with it) and until
// then becomes a number on its line. No React, no DOM.

/** A label with its spot: x is its left edge, y its middle. */
export interface PlacedLabel {
  idx: number;
  edge: LayerGraphEdge;
  text: string;
  /** The text as wrapped. */
  lines: string[];
  x: number;
  y: number;
  /** NA+B: the number that stands for it on its line; 0 when it has a spot of its own. */
  num: number;
}
/** NA+B: the dot of a label without a spot, by its middle. */
export interface PlacedNumber {
  n: number;
  idx: number;
  edge: LayerGraphEdge;
  text: string;
  x: number;
  y: number;
}

export interface Placement {
  labels: PlacedLabel[];
  numbers: PlacedNumber[];
  /** The gaps where a label found no spot clear of every line, even wrapped: they grow. */
  need: Set<number>;
  /** Gaps where a label found no spot even covering a line (it would sit on a box or another label). */
  crowd: Set<number>;
  /** How far right and left the labels reach: the diagram widens to keep a label whole (MA). */
  wide: number;
  least: number;
  /** Labels that found no spot clear of every line and cover one: the space between boxes then grows (see spread). */
  covered: number;
}

/** A spot: the label's left edge, its middle height, its size and its lines of text. */
interface Spot {
  x0: number;
  top: number;
  lw: number;
  lh: number;
  lines: string[];
}

/** The diagram while its labels are placed, one after the other. */
interface Board {
  grid: Grid;
  routes: Routes;
  /** Obstacles so far: arrowheads, runs and placed labels. */
  taken: Box[];
  /** Boxes, which the labels of up lines (placed in the gaps beside the lanes) must not cover. */
  boxRects: Box[];
  out: Placement;
}

const hits = (b: Board, x0: number, x1: number, y0: number, y1: number) =>
  b.taken.some((q) => x0 < q[1] + (q[4] || 0) && q[0] < x1 + (q[4] || 0) && y0 < q[3] && q[2] < y1);
/** Nearer to a rectangle than gap, on every side. */
const near = (q: Box, gap: number, x0: number, lw: number, y0: number, y1: number) =>
  x0 < q[1] + gap && q[0] < x0 + lw + gap && y0 < q[3] + gap && q[2] < y1 + gap;
/** On its own line: the line itself, not the room around it, since the label sits beside its own arrowhead and lane. */
const cross = (q: Box, x0: number, lw: number, y0: number, y1: number) => x0 < q[1] - 1 && q[0] + 1 < x0 + lw && y0 < q[3] - 1 && q[2] + 1 < y1;
/** How far a label's box is from a straight piece of line (0 when they touch). */
const gapTo = (b: Box, x0: number, lw: number, y0: number, y1: number) =>
  Math.hypot(Math.max(0, b[0] - (x0 + lw), x0 - b[1]), Math.max(0, b[2] - y1, y0 - b[3]));

/** A spot that reads as line idx's: nearer that line than any other (by 4 px), so a reader does not take it for the
 *  label of the line beside it, and 8 px clear of every other line (text measured on a canvas can come out a little
 *  wider on the page). */
function isMine(b: Board, idx: number, x0: number, lw: number, y0: number, y1: number): boolean {
  let self = Infinity;
  let other = Infinity;
  for (const sg of b.routes.segs) {
    const d = gapTo(sg.box, x0, lw, y0, y1);
    if (sg.idx === idx) self = Math.min(self, d);
    else other = Math.min(other, d);
  }
  return self + 4 < other && other >= 8;
}

/** The label on 1 line, then wrapped onto 2 to 4, narrower, each with its size. */
function* sizes(text: string): Generator<{ lines: string[]; lw: number; lh: number }> {
  for (const lines of wraps(text)) yield { lines, lw: Math.ceil(Math.max(...lines.map(labelWidth))), lh: lines.length * 16 };
}

/** Along its own line: beside each vertical run (either side) and above or below each horizontal run, every 6 px,
 *  on one line or wrapped; clear of every other line, box, arrowhead and placed label. The clear spot nearest `to`
 *  (the arrowhead) wins. Used when the spots beside the arrowhead (or the lane, for a line up) are all blocked. */
function alongLine(b: Board, m: Mark, to: Pt = [m.tx, m.ty]): Spot | null {
  const { W, H } = b.grid;
  const { pts } = b.routes.lines[m.idx];
  const ok = (x0: number, lw: number, y0: number, y1: number) =>
    isMine(b, m.idx, x0, lw, y0, y1) &&
    x0 >= PAD / 2 &&
    x0 + lw <= W - PAD / 2 &&
    y0 >= 2 &&
    y1 <= H - 2 &&
    !hits(b, x0 - 2, x0 + lw + 2, y0 - 2, y1 + 2) &&
    !b.boxRects.some((q) => near(q, 4, x0, lw, y0, y1)) &&
    !b.routes.segs.some((sg) => (sg.idx === m.idx ? cross(sg.box, x0, lw, y0, y1) : near(sg.box, 2, x0, lw, y0, y1)));
  for (const { lines, lw, lh } of sizes(m.text)) {
    let best: { x0: number; top: number; d: number } | null = null;
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1];
      const [bx, by] = pts[k];
      const len = Math.hypot(bx - ax, by - ay);
      for (let t = 0; t <= len; t += 6) {
        const x = ax + ((bx - ax) * t) / len;
        const y = ay + ((by - ay) * t) / len;
        const cands =
          ax === bx
            ? [
                [x + 8, y],
                [x - 8 - lw, y],
              ]
            : [
                [x - lw / 2, y - 6 - lh / 2],
                [x - lw / 2, y + 6 + lh / 2],
              ];
        for (const [x0, top] of cands) {
          // The distance first: a spot no nearer than the best one is not checked against every line.
          const d = Math.hypot(x0 + lw / 2 - to[0], top - to[1]);
          if (best && d >= best.d) continue;
          if (ok(x0, lw, top - lh / 2, top + lh / 2)) best = { x0, top, d };
        }
      }
    }
    if (best) return { x0: Math.round(best.x0), top: Math.round(best.top), lw, lh, lines };
  }
  return null;
}

/** Puts a label on its clear spot; the ones placed later keep off it. */
function put(b: Board, m: Mark, spot: Spot) {
  // 4 px above and below: a label placed later keeps a visible gap from this one (2 px read as touching).
  b.taken.push([spot.x0, spot.x0 + spot.lw, spot.top - spot.lh / 2 - 4, spot.top + spot.lh / 2 + 4, 6]);
  b.out.labels.push({ idx: m.idx, edge: m.e, text: m.text, lines: spot.lines, x: spot.x0, y: spot.top, num: 0 });
}

/** NA+B: a label with no spot that reads as its own line's becomes a number on the line; the full text is listed
 *  under the diagram, and shows at its old spot (over the lines, on its ground) while the line is hovered or selected,
 *  so it takes no room. */
function putNumber(b: Board, m: Mark, spot: Spot) {
  const { labels, numbers } = b.out;
  const { pts } = b.routes.lines[m.idx];
  const cx = spot.x0 + spot.lw / 2;
  const cy = spot.top;
  let best: { x: number; y: number; d: number; clear: boolean } | null = null;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [x1, y1] = pts[k];
    const [x2, y2] = pts[k + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    for (let t = 12; t <= len - 12; t += 4) {
      const x = x1 + ((x2 - x1) * t) / len;
      const y = y1 + ((y2 - y1) * t) / len;
      // A 20 px dot, 4 px clear of other lines, boxes, labels and other dots.
      const clear =
        !b.routes.segs.some((sg) => sg.idx !== m.idx && gapTo(sg.box, x - 14, 28, y - 14, y + 14) === 0) &&
        !b.boxRects.some((q) => x + 14 > q[0] && x - 14 < q[1] && y + 14 > q[2] && y - 14 < q[3]) &&
        !hits(b, x - 14, x + 14, y - 14, y + 14) &&
        !numbers.some((o) => Math.hypot(o.x - x, o.y - y) < 28);
      const d = Math.hypot(x - cx, y - cy);
      if (!best || (clear && !best.clear) || (clear === best.clear && d < best.d)) best = { x, y, d, clear };
    }
  }
  const at = best ?? { x: m.tx, y: m.ty - 20 };
  const n = numbers.length + 1;
  numbers.push({ n, idx: m.idx, edge: m.e, text: m.text, x: Math.round(at.x), y: Math.round(at.y) });
  labels.push({ idx: m.idx, edge: m.e, text: m.text, lines: spot.lines, x: spot.x0, y: spot.top, num: n });
}

/** The label of a line between two boxes of one layer: along its own line, nearest the middle of its run; else the
 *  gap below the row grows, and as a last resort it sits above the middle of the run. */
function placeFlat(b: Board, m: Mark) {
  const { grid, out } = b;
  const spot = alongLine(b, m);
  if (spot) {
    put(b, m, spot);
    return;
  }
  const g = grid.layerIndex[m.e.from];
  if (g < grid.rows.layers.length - 1) out.need.add(g);
  out.covered++;
  // Off boxes and labels at least: below the run, moved down 18 px at a time.
  const w = Math.ceil(labelWidth(m.text));
  const x0 = Math.max(PAD / 2, Math.min(grid.W - PAD / 2 - w, m.tx - w / 2));
  const taken = (t: number) =>
    hits(b, x0, x0 + w, t - 10, t + 10) || b.boxRects.some((q) => x0 < q[1] + 2 && q[0] < x0 + w + 2 && t - 10 < q[3] && q[2] < t + 10);
  let top = m.ty + 14;
  for (let k = 0; k < 8 && taken(top); k++) top += 18;
  putNumber(b, m, { x0, top, lw: w, lh: 16, lines: [m.text] });
}

/** The label of a line up: along its own line, nearest where the line starts, and nearer its own line than any other:
 *  a label left between two lines reads as the other line's. Else beside its lane, halfway between the two ends (the
 *  gap between layers); moved up, then down, off boxes, lines and labels already placed, and kept inside the diagram.
 *  On one line when a spot is clear of every line; else wrapped onto 2 to 4 lines, narrower so it fits between the lane
 *  and the next line; else the gap grows and it is tried again. Only when the gap cannot grow further may it cover a
 *  line, on its white ground. */
function placeUp(b: Board, m: Mark) {
  const { grid, out } = b;
  const { W, H } = grid;
  const { layers } = grid.rows;
  const start = b.routes.lines[m.idx].pts[0];
  const own = start && alongLine(b, m, start);
  if (own) {
    put(b, m, own);
    return;
  }
  const x0Of = (lw: number) => Math.max(PAD / 2, Math.min(W - PAD / 2 - lw, m.left ? m.tx - lw : m.tx));
  const start0 = Math.max(10, Math.min(H - 10, m.ty));
  const find = (x0: number, lw: number, lh: number, withLines: boolean) => {
    const bad = (y0: number, y1: number) =>
      hits(b, x0, x0 + lw, y0 - 4, y1 + 4) ||
      b.boxRects.some((q) => near(q, 4, x0, lw, y0, y1)) ||
      (withLines && b.routes.segs.some((g) => (g.idx === m.idx ? cross(g.box, x0, lw, y0, y1) : near(g.box, 4, x0, lw, y0, y1)))) ||
      // Beside the lane, but not nearer another line: it would read as that line's.
      (withLines && !isMine(b, m.idx, x0, lw, y0, y1));
    for (let k = 0; k <= 16; k++)
      for (const dir of k ? [-1, 1] : [0]) {
        const t = start0 + dir * k * 18;
        if (t - lh / 2 >= 2 && t + lh / 2 <= H - 2 && !bad(t - lh / 2, t + lh / 2)) return t;
      }
    return null;
  };
  let spot: Spot | null = null;
  for (const { lines, lw, lh } of sizes(m.text)) {
    const x0 = x0Of(lw);
    const top = find(x0, lw, lh, true);
    if (top != null) {
      spot = { x0, top, lw, lh, lines };
      break;
    }
  }
  spot ??= alongLine(b, m);
  if (spot) {
    put(b, m, spot);
    return;
  }
  // The gap the label sits in: the one around its middle, else the one just above the line's source.
  const g = Math.max(
    0,
    Math.min(
      layers.length - 2,
      layers.findIndex((_, k) => k < layers.length - 1 && m.ty < rowTop(grid, k + 1)),
    ),
  );
  out.need.add(g);
  out.covered++;
  const w = Math.ceil(labelWidth(m.text));
  const x0 = x0Of(w);
  const top = find(x0, w, 16, false);
  if (top == null) out.crowd.add(g);
  putNumber(b, m, { x0, top: top ?? start0, lw: w, lh: 16, lines: [m.text] });
}

/** The label of a line down: beside its arrowhead, on its side (see left), moved up 18 px at a time off labels and
 *  arrowheads. Clear of every other line and every box too: else on the other side of the arrowhead, then wrapped onto
 *  2 to 4 lines, then the gap above the arrowhead grows and the diagram is drawn again. false: no spot clear of every
 *  line, and not the last try, so it waits. */
function placeDown(b: Board, m: Mark, last: boolean): boolean {
  const { grid, out } = b;
  const { W } = grid;
  const g = grid.layerIndex[m.e.to] - 1;
  // It stays in the gap right above its arrowhead: moved past the boxes above, it would sit beside other lines.
  const gapTop = g >= 0 ? rowTop(grid, g) + grid.rows.height : 0;
  const sideOf = (lw: number) => {
    let left = m.left;
    if (left && m.tx - 8 - lw < 0) left = false;
    else if (!left && m.tx + 8 + lw > W) left = m.tx - 8 - lw >= 0;
    return left;
  };
  const at = (left: boolean, lw: number) => (left ? m.tx - 8 - lw : Math.min(m.tx + 8, W - lw));
  type Free = (x0: number, lw: number, y0: number, y1: number) => boolean;
  const offBoxes: Free = (x0, lw, y0, y1) => !hits(b, x0, x0 + lw, y0, y1) && !b.boxRects.some((q) => near(q, 2, x0, lw, y0, y1));
  const clear: Free = (x0, lw, y0, y1) =>
    offBoxes(x0, lw, y0, y1) && !b.routes.segs.some((sg) => (sg.idx === m.idx ? cross(sg.box, x0, lw, y0, y1) : near(sg.box, 2, x0, lw, y0, y1)));
  // MA: on its own turn's height, just past the turn, on one line; the diagram widens for it.
  // One line first; then 2 to 4 lines, narrower, still centred on its turn's height beside the turn.
  const besideTurn = (lane: number): Spot | null => {
    for (const { lines, lw, lh } of sizes(m.text)) {
      const right = Math.max(m.tx, m.from ?? m.tx) + 8;
      const left = Math.min(m.tx, m.from ?? m.tx) - 8 - lw;
      // Past the left edge is allowed: the diagram then widens to the left (see the shift in layoutGraph).
      for (const x0 of m.side === 'left' ? [left, right] : [right, left])
        if (clear(x0, lw, lane - lh / 2, lane + lh / 2)) return { x0, top: lane, lw, lh, lines };
    }
    return null;
  };
  const besideArrow = (free: Free): Spot | null => {
    for (const { lines, lw, lh } of sizes(m.text)) {
      const pref = sideOf(lw);
      for (const left of [pref, !pref]) {
        const x0 = at(left, lw);
        if (x0 < 0 || x0 + lw > W) continue;
        for (let k = 0; k < 8; k++) {
          const top = m.ty - 8 - lh / 2 - k * 18;
          if (top - lh / 2 < Math.max(2, gapTop + 2)) break;
          if (free(x0, lw, top - lh / 2, top + lh / 2)) return { x0, top, lw, lh, lines };
        }
      }
    }
    return null;
  };
  const spot = (m.lane != null ? besideTurn(m.lane) : null) ?? besideArrow(clear) ?? alongLine(b, m);
  if (spot) {
    put(b, m, spot);
    // 4 px for the label's own padding and the canvas measure's rounding.
    out.wide = Math.max(out.wide, spot.x0 + spot.lw + PAD / 2 + 4);
    out.least = Math.min(out.least, spot.x0 - PAD / 2 - 4);
    return true;
  }
  if (!last) return false;
  // No spot clear of every line: the gap grows while it can. Meanwhile, and once it cannot, the same search lets
  // the label cover a line (on its white ground), never a box or another label; as a last resort, as before
  // this rule: on its side, moved up off labels only.
  if (g >= 0) out.need.add(g);
  out.covered++;
  let over = besideArrow(offBoxes);
  if (!over) {
    if (g >= 0) out.crowd.add(g);
    const w = Math.ceil(labelWidth(m.text));
    const x0 = at(sideOf(w), w);
    let top = m.ty - 16;
    for (let k = 0; k < 8 && hits(b, x0, x0 + w, top - 8, top + 8); k++) top -= 18;
    over = { x0, top, lw: w, lh: 16, lines: [m.text] };
  }
  putNumber(b, m, over);
  return true;
}

/** Places the label of every line that has one. */
export function placeLabels(grid: Grid, routes: Routes): Placement {
  const { pos, rows } = grid;
  const b: Board = {
    grid,
    routes,
    taken: [...routes.taken],
    boxRects: rows.main.map((n) => {
      const { x, w } = boxOf(grid, n.id);
      return [x, x + w, pos[n.id].y, pos[n.id].y + rows.height];
    }),
    out: { labels: [], numbers: [], need: new Set(), crowd: new Set(), wide: 0, least: 0, covered: 0 },
  };
  // A label of a line down with no spot clear of every line waits until every other label has its spot: it then
  // covers a line, and the labels that do have a clear spot keep it.
  const later: Mark[] = [];
  // Labels beside arrowheads first: their spot is fixed; the labels of lines up then look for room around them.
  const order = [...routes.marks].sort((m, n) => Number(m.kind === 'up') - Number(n.kind === 'up') || m.ty - n.ty || m.tx - n.tx);
  for (const m of order) {
    if (m.kind === 'flat') placeFlat(b, m);
    else if (m.kind === 'up') placeUp(b, m);
    else if (!placeDown(b, m, false)) later.push(m);
  }
  for (const m of later) placeDown(b, m, true);
  return b.out;
}
