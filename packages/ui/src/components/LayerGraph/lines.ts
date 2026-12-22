import type { LayerGraphEdge } from './types';
import { labelWidth } from './text';
import {
  LANE,
  LANE_H,
  PAD,
  boxesLeft,
  boxesRight,
  isFlat,
  isUp,
  laneX,
  lanesIn,
  leftmost,
  onLeft,
  outX,
  rightmost,
  rowAt,
  rowTop,
  txOf,
  type Grid,
} from './grid';

// Where every line runs, for boxes that stand where the grid says. No React, no DOM.

export type Pt = [number, number];
/** A rectangle: [left, right, top, bottom], and for a placed label the gap to keep beside it. */
export type Box = number[];

/** Rounded orthogonal path through the points. */
function route(pts: Pt[], R: number): string {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const r = Math.min(R, Math.abs(b[0] - a[0] + b[1] - a[1]) / 2, Math.abs(c[0] - b[0] + c[1] - b[1]) / 2);
    const ux = Math.sign(b[0] - a[0]);
    const uy = Math.sign(b[1] - a[1]);
    const vx = Math.sign(c[0] - b[0]);
    const vy = Math.sign(c[1] - b[1]);
    d += ` L${b[0] - ux * r} ${b[1] - uy * r} Q${b[0]} ${b[1]} ${b[0] + vx * r} ${b[1] + vy * r}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L${z[0]} ${z[1]}`;
}

/** Drops repeated points and points in the middle of a straight run. */
const clean = (pts: Pt[]): Pt[] =>
  pts
    .filter((q, i) => {
      const o = pts[i - 1];
      return !o || o[0] !== q[0] || o[1] !== q[1];
    })
    .filter((q, i, arr) => {
      const a = arr[i - 1];
      const c = arr[i + 1];
      return !a || !c || !((a[0] === q[0] && q[0] === c[0]) || (a[1] === q[1] && q[1] === c[1]));
    });

/** The label a line asks for, before it has a spot: what it says and where on its line it belongs. */
export interface Mark {
  /** The line's place in Routes.lines. */
  idx: number;
  e: LayerGraphEdge;
  text: string;
  /** The arrowhead of a line down, the middle of a flat line's run, the inside of a line up's lane. */
  tx: number;
  ty: number;
  /** On the left of that point. */
  left: boolean;
  kind: 'down' | 'flat' | 'up';
  /** MA: the height of the line's last turn, where that turn starts, and the side of it the label goes on. */
  lane?: number | null;
  from?: number;
  side?: 'right' | 'left';
}

export interface RoutedLine {
  edge: LayerGraphEdge;
  /** The corner points, for the search for a spot along the line. */
  pts: Pt[];
  /** The line and its arrowhead, as SVG paths. */
  d: string;
  arrow: string;
}

export interface Routes {
  /** One for each edge of the grid, in the same order. */
  lines: RoutedLine[];
  marks: Mark[];
  /** What labels must not cover: the arrowheads, and the horizontal runs of the lines up and of the flat lines. */
  taken: Box[];
  /** Every straight piece of every line. */
  segs: { idx: number; box: Box }[];
}

/** One line: its points, its arrowhead, the runs labels must miss and its label. */
interface Drawn {
  pts: Pt[];
  arrow: string;
  taken: Box[];
  mark: Omit<Mark, 'idx' | 'e' | 'text'>;
}

/** Heights of the sideways runs, and of the last turns of the lines with a label (MA). */
interface Turns {
  /** Key: the edge and which run (0 under its source, 1 above its target when it skips a layer). */
  tracks: Map<LayerGraphEdge, number[]>;
  lanes: Map<LayerGraphEdge, { y: number; side: 'right' | 'left' }>;
}

const byKey = <T>(rec: Record<number, T>) => Object.keys(rec).map((k) => [Number(k), rec[Number(k)]] as const);

/** Whether a line down passes a layer on its way. */
export const skips = (grid: Grid, e: LayerGraphEdge) => grid.layerIndex[e.to] - grid.layerIndex[e.from] > 1;

/** Where a line down leaves and arrives, and the channel of a line that skips a layer (no heights yet). */
function baseOf(grid: Grid, e: LayerGraphEdge) {
  const { pos, outs, layerIndex, colGap: COL, boxW: NW } = grid;
  const oi = outs[e.from].indexOf(e);
  const on = outs[e.from].length;
  const sx = outX(grid, e);
  const sy = pos[e.from].y + grid.rows.height;
  const tx = txOf(grid, e);
  const ty = pos[e.to].y;
  const off = (oi - (on - 1) / 2) * 6;
  const skip = skips(grid, e);
  let chx = sx;
  if (skip) {
    // Skipping a layer: go down a channel between the boxes of the next layer, the one nearest the middle.
    const next = rowAt(grid, layerIndex[e.from] + 1).map((n) => pos[n.id]);
    const mid = (sx + tx) / 2;
    const chans = [next[0].x - COL / 2, ...next.map((q) => q.x + NW + COL / 2)].map((c) => Math.max(PAD / 2, Math.min(grid.W - PAD / 2, c)));
    chx = chans.reduce((best, c) => (Math.abs(c - mid) < Math.abs(best - mid) ? c : best), chans[0]) + off;
  }
  return { sx, sy, tx, ty, off, skip, chx };
}

/** ES: the heights of the sideways runs in each gap. Every line down that turns in a gap gets a track of its own,
 *  and the tracks divide the gap evenly (above the lanes of MA, which keep their own heights), in the order that
 *  crosses the fewest lines. */
function findTracks(grid: Grid): Turns['tracks'] {
  const { layerIndex, laned } = grid;
  type Run = { e: LayerGraphEdge; k: 0 | 1; top: number; bot: number; l: number; r: number };
  const tracks: Turns['tracks'] = new Map();
  const byGap: Record<number, Run[]> = {};
  for (const e of grid.edges) {
    if (isUp(grid, e) || isFlat(grid, e)) continue;
    const g = baseOf(grid, e);
    const add = (gap: number, k: 0 | 1, top: number, bot: number) => {
      // A straight drop needs no run sideways.
      if (top === bot) return;
      (byGap[gap] ??= []).push({ e, k, top, bot, l: Math.min(top, bot), r: Math.max(top, bot) });
    };
    const gi = layerIndex[e.from];
    if (!g.skip) {
      if (!laned.has(e)) add(gi, 0, g.sx, g.tx);
    } else {
      add(gi, 0, g.sx, g.chx);
      if (!laned.has(e)) add(layerIndex[e.to] - 1, 1, g.chx, g.tx);
    }
  }
  for (const [gi, runs] of byKey(byGap)) {
    // The lanes of MA sit at the bottom of the gap above their box: the tracks share what is above them.
    const lanesHere = lanesIn(grid, gi);
    const y0 = rowTop(grid, gi) + grid.rows.height;
    const y1 = y0 + grid.gaps[gi] - (lanesHere ? 16 + lanesHere * LANE_H : 0);
    // A run above another crosses it where its drop down (bot) lands inside the lower run, or where the lower
    // run's drop in from above (top) passes through it.
    const inside = (x: number, q: Run) => x > q.l && x < q.r;
    const cost = (hi: Run, lo: Run) => Number(inside(hi.bot, lo)) + Number(inside(lo.top, hi));
    const n = runs.length;
    let order = runs.map((_, i) => i);
    if (n <= 6) {
      let best = Infinity;
      const permute = (rest: number[], acc: number[], sum: number) => {
        if (sum >= best) return;
        if (!rest.length) {
          best = sum;
          order = acc;
          return;
        }
        rest.forEach((x, k) => permute([...rest.slice(0, k), ...rest.slice(k + 1)], [...acc, x], sum + acc.reduce((s, h) => s + cost(runs[h], runs[x]), 0)));
      };
      permute(order, [], 0);
    } else {
      // Many runs: lines going right with the rightmost start highest, then lines going left with the leftmost
      // start highest, which keeps each kind from crossing itself.
      order.sort((i, j) => {
        const a = runs[i];
        const b = runs[j];
        const ra = a.bot > a.top;
        const rb = b.bot > b.top;
        return ra !== rb ? (ra ? -1 : 1) : ra ? b.top - a.top : a.top - b.top;
      });
    }
    order.forEach((i, j) => {
      const q = runs[i];
      const t = tracks.get(q.e) ?? [];
      t[q.k] = Math.round(y0 + ((y1 - y0) * (j + 1)) / (n + 1));
      tracks.set(q.e, t);
    });
  }
  return tracks;
}

/** Where a line down leaves, turns and arrives (no lanes yet): shared by the lane search and the drawing. */
function geomOf(grid: Grid, tracks: Turns['tracks'], e: LayerGraphEdge) {
  const g = baseOf(grid, e);
  const y1 = tracks.get(e)?.[0] ?? g.sy + grid.gaps[grid.layerIndex[e.from]] / 2 + g.off;
  // The height of the run above the target of a line that skips a layer.
  const y2 = g.skip ? (tracks.get(e)?.[1] ?? g.ty - grid.gaps[grid.layerIndex[e.to] - 1] / 2 + g.off) : y1;
  // The last turn starts at from, after a vertical from startY.
  return { ...g, y1, y2, from: g.skip ? g.chx : g.sx, startY: g.skip ? y1 : g.sy };
}

/** A flat line (same layer): its source x, its run's height in the gap below the row, its target x. */
function flatOf(grid: Grid, e: LayerGraphEdge) {
  const a = grid.pos[e.from];
  const b = grid.pos[e.to];
  const NH = grid.rows.height;
  const j = grid.flatRow[grid.layerIndex[e.from]].indexOf(e);
  const ti = grid.flatIn[e.to].indexOf(e);
  const tx = Math.round(b.x + grid.boxW - 24 - ti * 12);
  return { sx: outX(grid, e), sy: a.y + NH, y: a.y + NH + 14 + j * 10, tx, ty: b.y + NH };
}

/** The vertical runs of a line, as drawn before lanes are chosen: what a label of the group must also miss (a line
 *  skipping a layer down its channel, the lines into other boxes, the lanes of the lines up). */
function vertsOf(grid: Grid, tracks: Turns['tracks'], e: LayerGraphEdge) {
  if (isFlat(grid, e)) {
    const f = flatOf(grid, e);
    return [
      { x: f.sx, y0: f.sy, y1: f.y },
      { x: f.tx, y0: f.ty, y1: f.y },
    ];
  }
  if (isUp(grid, e)) return [{ x: laneX(grid, e), y0: grid.pos[e.to].y, y1: grid.pos[e.from].y + grid.rows.height }];
  const g = geomOf(grid, tracks, e);
  if (!g.skip)
    return [
      { x: g.sx, y0: g.sy, y1: g.y1 },
      { x: g.tx, y0: g.y1, y1: g.ty },
    ];
  return [
    { x: g.sx, y0: g.sy, y1: g.y1 },
    { x: g.chx, y0: g.y1, y1: g.y2 },
    { x: g.tx, y0: g.y2, y1: g.ty },
  ];
}

/** MA: the turn heights of the labelled lines into one box. Every order is tried (up to 6 lines), each label on
 *  either side of its own turn, and the order where the most labels miss every vertical line of the group wins;
 *  a tie keeps the rightmost arrow lowest. A label still blocked falls back to the search in labels.ts. */
function findLanes(grid: Grid, tracks: Turns['tracks']): Turns['lanes'] {
  const lanes: Turns['lanes'] = new Map();
  for (const id in grid.laneGroups) {
    const edges = grid.laneGroups[id];
    const group = edges.map((e) => ({ e, g: geomOf(grid, tracks, e), w: Math.ceil(labelWidth(grid.texts.get(e) ?? '')) }));
    const others = grid.edges.filter((e) => !edges.includes(e)).flatMap((e) => vertsOf(grid, tracks, e).map((v) => ({ k: -1, ...v })));
    const n = group.length;
    const laneY = (j: number) => group[0].g.ty - 8 - 16 - j * LANE_H;
    const perms: number[][] = [];
    const permute = (rest: number[], acc: number[]) => {
      if (!rest.length) perms.push(acc);
      else rest.forEach((x, k) => permute([...rest.slice(0, k), ...rest.slice(k + 1)], [...acc, x]));
    };
    if (n <= 6) permute([...group.keys()], []);
    else perms.push([...group.keys()]);
    let best: { fails: number; ys: number[]; sides: ('right' | 'left')[] } | null = null;
    for (const perm of perms) {
      // perm[j] is the edge on lane j (0 the lowest).
      const ys: number[] = [];
      perm.forEach((k, j) => (ys[k] = laneY(j)));
      const verts = [
        ...group.flatMap((q, k) => [
          { k, x: q.g.from, y0: q.g.startY, y1: ys[k] },
          { k, x: q.g.tx, y0: ys[k], y1: q.g.ty - 8 },
        ]),
        ...others,
      ];
      // Past the left edge is fine: the diagram widens to the left for it.
      const free = (k: number, x0: number, x1: number) =>
        verts.every((v) =>
          v.k === k
            ? !(v.x > x0 - 1 && v.x < x1 + 1 && v.y0 < ys[k] + 7 && v.y1 > ys[k] - 7)
            : !(v.x > x0 - 5 && v.x < x1 + 5 && v.y0 < ys[k] + 10 && v.y1 > ys[k] - 10),
        );
      let fails = 0;
      const sides: ('right' | 'left')[] = [];
      group.forEach((q, k) => {
        const r0 = Math.max(q.g.from, q.g.tx) + 8;
        const l1 = Math.min(q.g.from, q.g.tx) - 8;
        if (free(k, r0, r0 + q.w)) sides[k] = 'right';
        else if (free(k, l1 - q.w, l1)) sides[k] = 'left';
        else {
          sides[k] = 'right';
          fails++;
        }
      });
      if (!best || fails < best.fails) best = { fails, ys, sides };
      if (!fails) break;
    }
    if (best) group.forEach((q, k) => lanes.set(q.e, { y: best.ys[k], side: best.sides[k] }));
  }
  return lanes;
}

function drawUp(grid: Grid, e: LayerGraphEdge): Drawn {
  const a = grid.pos[e.from];
  const b = grid.pos[e.to];
  const { boxW: NW, upOut, upIn } = grid;
  const NH = grid.rows.height;
  const lx = laneX(grid, e);
  const L = onLeft(grid, e);
  const si = upOut[e.from].indexOf(e);
  const sn = upOut[e.from].length;
  const ti = upIn[e.to].indexOf(e);
  const tn = upIn[e.to].length;
  const start: Pt[] = [];
  let y0: number;
  if (L ? leftmost(grid, e.from) : rightmost(grid, e.from)) {
    // From the right side, a little apart when several leave the same box.
    y0 = Math.round(a.y + NH / 2 + (si - (sn - 1) / 2) * 10);
    start.push([L ? a.x : a.x + NW, y0], [lx, y0]);
  } else {
    // A box to its right: leave from the top edge, just under the lines of the gap above.
    const px = L ? a.x + 20 + si * 10 : a.x + NW - 20 - si * 10;
    y0 = a.y - 12 - si * 6;
    start.push([px, a.y], [px, y0], [lx, y0]);
  }
  let pts: Pt[];
  let arrow: string;
  let y1: number;
  const taken: Box[] = [];
  if (L || rightmost(grid, e.to)) {
    // Into the side facing the lane, the arrow pointing at the box.
    y1 = Math.round(b.y + NH / 2 + (ti - (tn - 1) / 2) * 10);
    const tx = L ? b.x : b.x + NW;
    const back = L ? tx - 9 : tx + 9;
    pts = [...start, [lx, y1], [back, y1]];
    arrow = `M${back} ${y1 - 5} L${back} ${y1 + 5} L${tx} ${y1} Z`;
    taken.push([Math.min(tx, back), Math.max(tx, back), y1 - 5, y1 + 5]);
    taken.push([Math.min(tx, lx), Math.max(tx, lx), y1 - 3, y1 + 3]);
  } else {
    // A box to its right: come in from below, into the bottom edge.
    const tx = b.x + NW - 20 - ti * 10;
    const ty = b.y + NH;
    y1 = b.y + NH + 12 + ti * 6;
    pts = [...start, [lx, y1], [tx, y1], [tx, ty + 9]];
    arrow = `M${tx - 5} ${ty + 9} L${tx + 5} ${ty + 9} L${tx} ${ty} Z`;
    taken.push([tx - 5, tx + 5, ty, ty + 9]);
    taken.push([tx, lx, y1 - 3, y1 + 3]);
  }
  const sx0 = start[start.length - 2][0];
  taken.push([Math.min(sx0, lx), Math.max(sx0, lx), y0 - 3, y0 + 3]);
  // A label starts just inside the innermost lane on the left, or ends just inside it on the right.
  const inside = L ? boxesLeft(grid) - LANE + 8 : boxesRight(grid) + LANE - 8;
  return { pts, arrow, taken, mark: { kind: 'up', tx: inside, ty: Math.round((y0 + y1) / 2), left: !L } };
}

function drawFlat(grid: Grid, e: LayerGraphEdge): Drawn {
  const { sx, sy, y, tx, ty } = flatOf(grid, e);
  return {
    pts: [
      [sx, sy],
      [sx, y],
      [tx, y],
      [tx, ty + 9],
    ],
    arrow: `M${tx - 5} ${ty + 9} L${tx + 5} ${ty + 9} L${tx} ${ty} Z`,
    taken: [
      [tx - 5, tx + 5, ty, ty + 9],
      [Math.min(sx, tx), Math.max(sx, tx), y - 3, y + 3],
    ],
    mark: { kind: 'flat', tx: Math.round((sx + tx) / 2), ty: y, left: false },
  };
}

function drawDown(grid: Grid, { tracks, lanes }: Turns, e: LayerGraphEdge): Drawn {
  const { sx, sy, tx, ty, skip, chx, from, ...g } = geomOf(grid, tracks, e);
  const lane = lanes.get(e);
  const y1 = skip ? g.y1 : (lane?.y ?? g.y1);
  const y2 = lane?.y ?? g.y2;
  return {
    pts: skip
      ? [
          [sx, sy],
          [sx, y1],
          [chx, y1],
          [chx, y2],
          [tx, y2],
          [tx, ty - 8],
        ]
      : [
          [sx, sy],
          [sx, y1],
          [tx, y1],
          [tx, ty - 8],
        ],
    arrow: `M${tx - 5} ${ty - 9} L${tx + 5} ${ty - 9} L${tx} ${ty} Z`,
    taken: [[tx - 5, tx + 5, ty - 9, ty]],
    mark: {
      kind: 'down',
      tx,
      ty,
      // Several arrows into one box: an arrow in the left half puts its label on its left.
      left: grid.ins[e.to].length > 1 && tx < grid.pos[e.to].x + grid.boxW / 2,
      lane: lane?.y ?? null,
      from,
      side: lane?.side ?? 'right',
    },
  };
}

/** Routes every line of the grid, with its boxes and gaps as they are now. */
export function routeLines(grid: Grid): Routes {
  const tracks = findTracks(grid);
  const turns: Turns = { tracks, lanes: findLanes(grid, tracks) };
  const out: Routes = { lines: [], marks: [], taken: [], segs: [] };
  grid.edges.forEach((e, idx) => {
    const { pts, arrow, taken, mark } = isUp(grid, e) ? drawUp(grid, e) : isFlat(grid, e) ? drawFlat(grid, e) : drawDown(grid, turns, e);
    const cpts = clean(pts);
    for (let k = 1; k < cpts.length; k++) {
      const [ax, ay] = cpts[k - 1];
      const [bx, by] = cpts[k];
      out.segs.push({ idx, box: [Math.min(ax, bx) - 3, Math.max(ax, bx) + 3, Math.min(ay, by) - 3, Math.max(ay, by) + 3] });
    }
    out.lines.push({ edge: e, pts: cpts, d: route(cpts, 10), arrow });
    out.taken.push(...taken);
    const text = grid.texts.get(e);
    if (text != null) out.marks.push({ idx, e, text, ...mark });
  });
  return out;
}
