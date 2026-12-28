// Where the pipes between two rows of a SystemDiagram run. Pure: px in, SVG path data out.

/** Least and most width of an equipment box, and the gap between two (px). */
export const UNIT = { min: 74, max: 160, gap: 12 };
/** Ports of a box, as a share of its width: the return pipe left, the supply pipe right. */
const PORT = { back: 0.28, out: 0.72 };
/** Room (px) a dot or a drop keeps from the other pipe's upright: half the 16 px dot, some pipe, the 3 px gap and the line. */
const CLEAR = 20;

export interface Box {
  x: number;
  w: number;
}

/** Room (px) left and right of a row, for the outline of a selected box. */
const EDGE = 8;

/** How many boxes of a row fit, and how wide every box is (all rows share one width, so ports line up). */
export function unitRow(width: number, counts: number[]): { fit: number; w: number } {
  const room = width - 2 * EDGE;
  const fit = Math.max(1, Math.floor((room + UNIT.gap) / (UNIT.min + UNIT.gap)));
  const most = Math.min(fit, Math.max(1, ...counts));
  return { fit, w: Math.min(UNIT.max, Math.floor((room - (most - 1) * UNIT.gap) / most)) };
}

/** The boxes of a row of n, centred. */
export function boxes(width: number, n: number, w: number): Box[] {
  const start = (width - n * w - (n - 1) * UNIT.gap) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: start + i * (w + UNIT.gap), w }));
}

/** The nearest place to x, within [lo, hi], at least CLEAR from every one of `avoid`; x itself when there is none. */
export function clearOf(x: number, lo: number, hi: number, avoid: number[]): number {
  const from = Math.min(hi, Math.max(lo, x));
  for (let d = 0; d <= hi - lo; d++)
    for (const at of [from - d, from + d]) if (at >= lo && at <= hi && avoid.every((a) => Math.abs(a - at) >= CLEAR)) return at;
  return from;
}

export interface Pipe {
  d: string;
  /** The arrow heads: triangles touching the box the water flows into. */
  tips: string;
  dot: { x: number; y: number };
}

const tip = (x: number, y: number, up: boolean) => (up ? `M${x - 5} ${y + 8}h10l-5 -8z` : `M${x - 5} ${y - 8}h10l-5 8z`);
const line = (y: number, from: number[], to: number[], h: number) => {
  const xs = [...from, ...to];
  // The lines have square caps, which close the corners: uprights stop short of the boxes, and inside the arrows.
  return { lo: Math.min(...xs), hi: Math.max(...xs), y, from, to, h };
};
const path = (l: ReturnType<typeof line>, up: boolean) =>
  `M${l.lo} ${l.y}H${l.hi}` + l.from.map((x) => `M${x} ${up ? 7 : 2}V${l.y}`).join('') + l.to.map((x) => `M${x} ${l.y}V${up ? l.h - 2 : l.h - 7}`).join('');

/** The two pipes of one loop. `lower` is the row under it, or null when the zones are. The supply runs down from the
 *  upper row, the return runs up to it. */
export function loopPipes(width: number, h: number, upper: Box[], lower: Box[] | null): { supply: Pipe; back: Pipe } {
  const at = (b: Box, p: number) => Math.round(b.x + b.w * p);
  const backTop = upper.map((b) => at(b, PORT.back));
  const outTop = upper.map((b) => at(b, PORT.out));
  if (lower) {
    const back = line(
      Math.round(h * 0.32),
      backTop,
      lower.map((b) => at(b, PORT.back)),
      h,
    );
    const out = line(
      Math.round(h * 0.7),
      outTop,
      lower.map((b) => at(b, PORT.out)),
      h,
    );
    const lo = Math.min(back.lo, out.lo);
    const hi = Math.max(back.hi, out.hi);
    return {
      back: {
        d: path(back, true),
        tips: back.from.map((x) => tip(x, 0, true)).join(''),
        dot: { x: clearOf(lo + (hi - lo) / 4, back.lo, back.hi, out.from), y: back.y },
      },
      supply: {
        d: path(out, false),
        tips: out.to.map((x) => tip(x, h, false)).join(''),
        dot: { x: clearOf(lo + ((hi - lo) * 3) / 4, out.lo, out.hi, back.to), y: out.y },
      },
    };
  }
  // Into the zones: one drop each. The supply's crosses the return pipe, so it keeps clear of the return's uprights.
  const dropBack = Math.round(clearOf(width * 0.28, 16, width / 2 - 16, outTop));
  const dropOut = Math.round(clearOf(width * 0.7, width / 2 + 16, width - 16, backTop));
  const out = line(Math.round(h * 0.26), outTop, [dropOut], h);
  const back = line(Math.round(h * 0.5), backTop, [dropBack], h);
  const y = Math.round((back.y + h) / 2);
  return {
    back: { d: path(back, true), tips: back.from.map((x) => tip(x, 0, true)).join(''), dot: { x: dropBack, y } },
    supply: { d: path(out, false), tips: tip(dropOut, h, false), dot: { x: dropOut, y } },
  };
}
