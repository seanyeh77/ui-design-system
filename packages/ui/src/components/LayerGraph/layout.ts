import type { LayerGraphEdge } from './types';
import { LANE_H, boxOf, isFlat, isUp, lanesIn, makeGrid, placeRows, type LayoutInput } from './grid';
import { routeLines, skips } from './lines';
import { placeLabels, type PlacedLabel, type PlacedNumber } from './labels';

// A label of a line up that does not fit on one line: taller gaps, GROW px at a time, up to GROW_MAX px more.
const GROW = 24;
const GROW_MAX = 144;
/** ES: the least room between two sideways runs in one gap, in px. */
const TRACK = 12;

export interface GraphLayout {
  W: number;
  H: number;
  /** Each box by its id: its top left corner and its width (its height is Rows.height). */
  boxes: Record<string, { x: number; y: number; w: number }>;
  /** Each line and its arrowhead, as SVG paths. */
  lines: { edge: LayerGraphEdge; d: string; arrow: string }[];
  labels: PlacedLabel[];
  numbers: PlacedNumber[];
  /** Labels that still cover a line: more space between boxes may help. */
  covered: number;
}

/** Layout and routing: places the rows, routes every line and places every label, with the redraws that widen gaps
 *  and the diagram. Plain data in and out, the same for the same input (and the same fonts, see text.ts). */
export function layoutGraph(input: LayoutInput): GraphLayout {
  const grid = makeGrid(input);
  const { gaps, pos, layerIndex, laneGroups, laned } = grid;
  // Room for the lanes: LANE_H px per labelled line into one box, plus the arrow and a margin.
  for (const id in laneGroups) {
    const g = layerIndex[id] - 1;
    if (g >= 0) gaps[g] = Math.max(gaps[g], laneGroups[id].length * LANE_H + 40);
  }
  // ES: the tracks of a gap at least TRACK px apart, above its lanes.
  const runsIn: Record<number, number> = {};
  for (const e of grid.edges) {
    if (isUp(grid, e) || isFlat(grid, e)) continue;
    const skip = skips(grid, e);
    const from = layerIndex[e.from];
    const above = layerIndex[e.to] - 1;
    if (skip || !laned.has(e)) runsIn[from] = (runsIn[from] ?? 0) + 1;
    if (skip && !laned.has(e)) runsIn[above] = (runsIn[above] ?? 0) + 1;
  }
  for (const key in runsIn) {
    const gi = Number(key);
    const lanesHere = lanesIn(grid, gi);
    gaps[gi] = Math.max(gaps[gi], (runsIn[gi] + 1) * TRACK + (lanesHere ? 16 + lanesHere * LANE_H : 0));
  }
  // The least each gap gets: GAP, or the lanes' room.
  const floor = gaps.slice();
  // Draws every line and places every label, with the boxes and gaps as they are.
  const draw = () => {
    const routes = routeLines(grid);
    return { lines: routes.lines, ...placeLabels(grid, routes) };
  };
  placeRows(grid);
  let drawn = draw();
  /** Widens every gap that asks for it, GROW px at a time, and draws again: at most GROW_MAX / GROW redraws. */
  const grow = (wanting: () => number[]) => {
    const grows = () => wanting().filter((g) => gaps[g] < floor[g] + GROW_MAX);
    for (let k = 0; k < GROW_MAX / GROW && grows().length; k++) {
      for (const g of grows()) gaps[g] = Math.min(floor[g] + GROW_MAX, gaps[g] + GROW);
      placeRows(grid);
      drawn = draw();
    }
  };
  grow(() => [...drawn.need]);
  // A gap that grew to the most and still did not help goes back to GAP: the room bought nothing.
  const stuck = [...drawn.need].filter((g) => gaps[g] >= floor[g] + GROW_MAX);
  if (stuck.length) {
    for (const g of stuck) gaps[g] = floor[g];
    placeRows(grid);
    drawn = draw();
    // Then only as much room as the labels need to cover a line rather than a box or each other (several labelled
    // lines into one box, too close together for any label to miss the others' lines).
    grow(() => [...drawn.crowd].filter((g) => stuck.includes(g)));
  }
  // A label written out past the left edge: everything moves right and the diagram widens by as much.
  // Moving the boxes also frees the channels beside them, which can move a label again: up to 3 times.
  for (let k = 0; k < 3 && drawn.least < 0; k++) {
    const shift = Math.ceil(-drawn.least);
    for (const id in pos) pos[id].x += shift;
    grid.W += shift;
    drawn = draw();
  }
  // Past the right edge: the diagram widens to keep it whole.
  if (drawn.wide > grid.W) {
    grid.W = Math.ceil(drawn.wide);
    drawn = draw();
  }
  return {
    W: grid.W,
    H: grid.H,
    boxes: Object.fromEntries(Object.keys(pos).map((id) => [id, { ...boxOf(grid, id), y: pos[id].y }])),
    lines: drawn.lines.map(({ edge, d, arrow }) => ({ edge, d, arrow })),
    labels: drawn.labels,
    numbers: drawn.numbers,
    covered: drawn.covered,
  };
}
