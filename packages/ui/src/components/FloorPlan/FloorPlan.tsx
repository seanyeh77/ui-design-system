import * as React from 'react';
import { devWarn } from '../../internal/dev';
import { cssZoom, cx, reduced, resizeObserver, useMedia, useNarrow } from '../../internal/util';
import { heatRange, noData, signedNumber, zoneText } from '../../internal/zone';
import { tr } from '../../i18n';
import phCornersOut from '../../icons/ph/corners-out';
import phMinus from '../../icons/ph/minus';
import phPlus from '../../icons/ph/plus';
import { includeIcons } from '../../icons/store';
import { IconButton } from '../IconButton/IconButton';
import type { Zone } from '../ZoneMap/ZoneMap';
import { WarnIcon } from '../../internal/glyphs';

includeIcons(phPlus, phMinus, phCornersOut);

/** A MultiPolygon in metres: [polygon][ring][point][x, y]. The first ring of a polygon is its outline, the others are
 *  holes (even-odd). y points north (up). */
export type MultiPolygon = number[][][][];

export interface FloorPlanZone extends Omit<Zone, 'area'> {
  /** The zone's outline, a MultiPolygon in metres (y up): several polygons for a zone in pieces, inner rings for holes. */
  outline: MultiPolygon;
  /** Where its label sits, [x, y] in metres, worked out by the caller (e.g. the pole of inaccessibility). */
  label: [number, number];
  /** 'muted': a secondary zone, drawn fainter with a smaller label; still selectable, and the warning icon still shows. Default
   *  'primary'. */
  emphasis?: 'primary' | 'muted';
  /** The id of the group it belongs to (`groups`). */
  group?: string;
  /** Higher numbers get label room first (default 0); among equals, zones over the limit, then under watch, then
   *  primary zones and then smaller ones first. The selected zone always gets room first. Above 0, a zone whose pill
   *  does not fit inside it first gets its named pill led out (with a leader line), and only then the figure alone. */
  labelPriority?: number;
  /** More lines in the tooltip after `detail`, e.g. 「濕度 48 %」; screen readers read them too. */
  tooltip?: string[];
}

/** Where the plan is looked at: the centre in metres (y up) and the zoom (1 is the whole plan, at most 8). */
export interface FloorPlanView {
  /** Centre, east–west, in metres. */
  x: number;
  /** Centre, south–north, in metres (y up). */
  y: number;
  /** 1: the whole plan; up to 8. */
  zoom: number;
}

export interface FloorPlanGroup {
  /** Unique id, named by the zones' `group`. */
  id: string;
  /** Shown on its outline, e.g. 「北側機櫃列」. */
  name: string;
}

export interface FloorPlanEdge {
  /** The id of the zone on one side. */
  a: string;
  /** The id of the zone on the other side. */
  b: string;
  /** The boundary as polylines in metres: [line][point][x, y]. */
  segs: [number, number][][];
}

export interface FloorPlanProps {
  /** The zones. Tab moves through primary zones before muted ones, each from the smallest area up. */
  zones: FloorPlanZone[];
  /** What the plan shows, for screen readers, e.g. 「機房平面圖」. */
  label: string;
  /** Groups of zones: each gets a thin outline around its zones and its name. No group figures are worked out. */
  groups?: FloorPlanGroup[];
  /** The building's outline, drawn under the zones (a MultiPolygon in metres, y up). */
  shell?: MultiPolygon;
  /** Boundaries between zones, drawn as dashed lines. */
  edges?: FloorPlanEdge[];
  /** Bottom of the heat scale for zones without a fill. Default: the smallest value among the zones. */
  min?: number;
  /** Top of the heat scale for zones without a fill. Default: the largest value among the zones. */
  max?: number;
  /** The watch line on the legend's scale, in the zones' unit (from the caller; nothing is assumed). */
  warn?: number;
  /** The limit mark on the legend's scale, in the zones' unit. */
  limit?: number;
  /** false: no legend under the plan. Default true. */
  legend?: boolean;
  /** 'strong': every zone outlined in line-strong (3:1 on the page), so zones whose fills are alike stay apart.
   *  Default 'surface': the outline is the page colour, a gap between fills. */
  borders?: 'surface' | 'strong';
  /** Zones without a value can be hovered, focused and selected too (mouse, touch, keyboard), e.g. picking a room on
   *  a settings page before any reading exists. They show their name only: no figure, no 「沒有資料」, no state
   *  colour. Default false: they are dashed outlines that cannot be picked. */
  selectEmpty?: boolean;
  /** The selected zone's id (controlled); null for none. */
  value?: string | null;
  /** A zone was picked (click, tap, Enter or Space): its id, and the zone. */
  onChange?: (id: string, zone: FloorPlanZone) => void;
  /** The plan grows to fill the height it is given (in ConsoleLayout's main view, or any flex column), never below
   *  240 px. Without it the plan keeps the outline's proportions, 240 to 640 px high. */
  fill?: boolean;
  /** The view to start from (e.g. the one onViewChange last gave, when the plan is shown again). Default: the whole
   *  plan. */
  defaultView?: FloorPlanView;
  /** The view changed and settled (after a drag, a pinch, a wheel step, a key or a button): keep it to start from it
   *  next time. */
  onViewChange?: (view: FloorPlanView) => void;
  /** Extra class on the root element. */
  className?: string;
}

/* ---------- Geometry (exported for tests) ---------- */

/** One ring as SVG path data, y flipped (north up on screen). */
export function ringPath(ring: number[][]): string {
  return ring.length ? 'M' + ring.map(([x, y]) => fmt(x) + ' ' + fmt(-y)).join('L') + 'Z' : '';
}
const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** A MultiPolygon as one SVG path; drawn with fill-rule evenodd, inner rings are holes. */
export function polygonPath(mp: MultiPolygon): string {
  return mp.map((poly) => poly.map(ringPath).join('')).join('');
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The viewBox (in flipped coordinates: y down) holding every zone and the shell, with a margin of 4 % of the longer
 *  side on each edge. */
export function planBox(shapes: MultiPolygon[]): Box {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const mp of shapes)
    for (const poly of mp)
      for (const ring of poly)
        for (const [x, y] of ring) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, -y);
          y1 = Math.max(y1, -y);
        }
  if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 1, h: 1 };
  const w = Math.max(x1 - x0, 1e-6);
  const h = Math.max(y1 - y0, 1e-6);
  const m = Math.max(w, h) * 0.04;
  return { x: x0 - m, y: y0 - m, w: w + 2 * m, h: h + 2 * m };
}

/** The area in m²: outlines minus holes. */
export function polygonArea(mp: MultiPolygon): number {
  let total = 0;
  for (const poly of mp)
    poly.forEach((ring, i) => {
      let a = 0;
      for (let k = 0; k < ring.length; k++) {
        const [xa, ya] = ring[k];
        const [xb, yb] = ring[(k + 1) % ring.length];
        a += xa * yb - xb * ya;
      }
      total += (i === 0 ? 1 : -1) * Math.abs(a / 2);
    });
  return total;
}

/** Whether [x, y] (metres, y up) is inside, by the even-odd rule over every ring. */
export function insidePolygon(x: number, y: number, mp: MultiPolygon): boolean {
  let inside = false;
  for (const poly of mp)
    for (const ring of poly)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
  return inside;
}

function bounds(mp: MultiPolygon) {
  return planBox([mp]);
}

/** Primary zones first, then muted ones; each from the smallest area up. The Tab order, and the order labels are
 *  given room in. */
export function zoneOrder<T extends Pick<FloorPlanZone, 'outline' | 'emphasis'>>(zones: readonly T[]): T[] {
  const area = new Map(zones.map((z) => [z, polygonArea(z.outline)]));
  return [...zones].sort((a, b) => Number(a.emphasis === 'muted') - Number(b.emphasis === 'muted') || (area.get(a) ?? 0) - (area.get(b) ?? 0));
}

/** The order labels get room in: the selected zone, then higher `labelPriority`, then over the limit, then attention,
 *  then primary before muted, then the smaller area first. */
export function labelOrder<T extends Pick<FloorPlanZone, 'id' | 'outline' | 'emphasis' | 'labelPriority'> & { tone?: string }>(
  zones: readonly T[],
  selected?: string | null,
): T[] {
  const area = new Map(zones.map((z) => [z, polygonArea(z.outline)]));
  const alarm = (z: T) => (z.tone === 'danger' ? 2 : z.tone === 'warning' ? 1 : 0);
  return [...zones].sort(
    (a, b) =>
      Number(b.id === selected) - Number(a.id === selected) ||
      (b.labelPriority ?? 0) - (a.labelPriority ?? 0) ||
      alarm(b) - alarm(a) ||
      Number(a.emphasis === 'muted') - Number(b.emphasis === 'muted') ||
      (area.get(a) ?? 0) - (area.get(b) ?? 0),
  );
}

/** A view as a viewBox of the plan's box (base), and back. */
export function viewBoxOf(v: FloorPlanView, base: Box): Box {
  const zoom = Math.min(8, Math.max(1, v.zoom));
  const w = base.w / zoom;
  const h = base.h / zoom;
  return { x: v.x - w / 2, y: -v.y - h / 2, w, h };
}
export function viewOf(b: Box, base: Box): FloorPlanView {
  return { x: b.x + b.w / 2, y: -(b.y + b.h / 2), zoom: base.w / b.w };
}

/** The screen transform for a viewBox shown in W × H px (preserveAspectRatio xMidYMid meet): px per metre, and the
 *  screen point of a point in metres (y up). */
export function screenOf(view: Box, W: number, H: number) {
  const s = Math.min(W / view.w, H / view.h);
  const ox = (W - view.w * s) / 2 - view.x * s;
  const oy = (H - view.h * s) / 2 - view.y * s;
  return {
    s,
    at: (x: number, y: number): [number, number] => [x * s + ox, -y * s + oy],
    back: (px: number, py: number): [number, number] => [(px - ox) / s, -(py - oy) / s],
  };
}

/** Width in px of text at a font size: a fixed estimate (CJK 1 em, symbols such as 「⚠」 1.1 em, Geist Mono 0.6 em, other Latin 0.58 em), so
 *  labels are laid out the same before and after web fonts load, on the server and in tests. */
/** The warning icon before a name or figure in a label: 1 em at 12 to 13 px and a quarter em after it (px). */
const WARN_W = 17;

export function textWidth(text: string, size: number, mono = false): number {
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    // Symbols (arrows, 「⚠」, shapes) come from a fallback font, about as wide as a CJK character or wider.
    const symbol = (c >= 0x2190 && c < 0x2c00) || c >= 0x1f000;
    w += symbol ? 1.1 : c >= 0x2e80 ? 1 : ch === ' ' || ch === ' ' ? (mono ? 0.6 : 0.3) : mono ? 0.6 : /[A-Z0-9]/.test(ch) ? 0.64 : 0.54;
  }
  return Math.ceil(w * size);
}

export type LabelKind = 'full' | 'pill' | 'short' | null;
export interface LabelSpot {
  kind: LabelKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** A pill outside its zone: the line from the zone's label point (x1, y1) to the pill's nearest edge (x2, y2). */
  leader?: [number, number, number, number];
}

interface LabelInput {
  id: string;
  outline: MultiPolygon;
  label: [number, number];
  muted: boolean;
  slender: boolean;
  full: [number, number];
  pill: [number, number];
  /** The figure alone, smaller (20 px tall): for a zone too narrow for the pill. None for a zone without data. */
  short?: [number, number];
  /** labelPriority above 0: when its pill does not fit inside, a named pill led out comes before the figure alone. */
  priority?: boolean;
  /** Over the limit or under watch: when nothing fits inside, its figure is led out too (other zones keep their
   *  tooltip only, so the plan does not fill with lines). */
  alert?: boolean;
}

/** Places labels in the given order (labelOrder), each clear of labels already placed and inside the canvas:
 *  1. the full label, centred, where it fits inside the zone's outline (not for slender zones);
 *  2. the one-line pill inside the outline, centred or slid along the zone's long axis;
 *  3. the figure alone in a smaller pill, the same way;
 *  4. the pill outside the zone, beside it (right, left, below, above, stepping along that side), with a leader line
 *     back to the label point;
 *  else none (the zone still shows its tooltip). `taken` holds boxes already in use (group names). */
/** Drawing order of labels by state: the ones over the limit on top. */
const TONE_RANK: Record<string, number> = { warning: 1, danger: 2 };

export function placeLabels(items: readonly LabelInput[], view: Box, W: number, H: number, taken: Box[] = []): Map<string, LabelSpot> {
  const { at, back } = screenOf(view, W, H);
  const out = new Map<string, LabelSpot>();
  const used = [...taken];
  const clear = (b: Box) =>
    b.x >= 0 &&
    b.y >= 0 &&
    b.x + b.w <= W &&
    b.y + b.h <= H &&
    used.every((u) => b.x + b.w + 2 <= u.x || u.x + u.w + 2 <= b.x || b.y + b.h + 2 <= u.y || u.y + u.h + 2 <= b.y);
  const probes = (b: Box): [number, number][] => [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x, b.y + b.h],
    [b.x + b.w, b.y + b.h],
    [b.x + b.w / 2, b.y],
    [b.x + b.w / 2, b.y + b.h],
    [b.x, b.y + b.h / 2],
    [b.x + b.w, b.y + b.h / 2],
  ];
  // Every zone's label point: a pill led away from its zone never covers another zone's point.
  const points = items.map((it) => ({ id: it.id, p: at(it.label[0], it.label[1]) }));
  const away: {
    it: LabelInput;
    cx: number;
    cy: number;
    sx: { l: number; r: number; t: number; b: number };
    slide: (size: [number, number]) => Box | null;
  }[] = [];
  for (const it of items) {
    const [cx, cy] = at(it.label[0], it.label[1]);
    const inside = (b: Box) => probes(b).every(([px, py]) => insidePolygon(...back(px, py), it.outline));
    // The zone's box on screen: its long axis is where a label can slide.
    const sx = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    for (const poly of it.outline)
      for (const [px, py] of poly[0] ?? []) {
        const [qx, qy] = at(px, py);
        sx.l = Math.min(sx.l, qx);
        sx.r = Math.max(sx.r, qx);
        sx.t = Math.min(sx.t, qy);
        sx.b = Math.max(sx.b, qy);
      }
    const horizontal = sx.r - sx.l >= sx.b - sx.t;
    const centred = ([w, h]: [number, number], dx = 0, dy = 0): Box => ({ x: cx - w / 2 + dx, y: cy - h / 2 + dy, w, h });
    // Centred, then 8 px steps either way along the long axis, as far as the zone reaches.
    const slide = (size: [number, number]): Box | null => {
      const reach = horizontal ? sx.r - sx.l : sx.b - sx.t;
      for (let k = 0; k * 8 <= reach / 2; k++)
        for (const d of k ? [k * 8, -k * 8] : [0]) {
          const b = centred(size, horizontal ? d : 0, horizontal ? 0 : d);
          if (inside(b) && clear(b)) return b;
        }
      return null;
    };
    let spot: LabelSpot = { kind: null, x: cx, y: cy, w: 0, h: 0 };
    if (!it.slender) {
      const b = centred(it.full);
      if (inside(b) && clear(b)) spot = { kind: 'full', ...b };
    }
    if (!spot.kind) {
      const b = slide(it.pill);
      if (b) spot = { kind: 'pill', ...b };
    }
    if (!spot.kind && it.short && !it.priority) {
      const b = slide(it.short);
      if (b) spot = { kind: 'short', ...b };
    }
    // Labels inside their zones first, for every zone; then the ones led out, in the same order.
    if (spot.kind) used.push(spot);
    else away.push({ it, cx, cy, sx, slide });
    out.set(it.id, spot);
  }
  // Placed leader lines: a new one may not cross one of them, nor run through a placed label.
  const lines: [number, number, number, number][] = [];
  const cross = (a: [number, number, number, number], b: [number, number, number, number]) => {
    const d = (p: number, q: number, r: number, s2: number, t: number, u: number) => (r - p) * (u - q) - (s2 - q) * (t - p);
    const d1 = d(b[0], b[1], b[2], b[3], a[0], a[1]);
    const d2 = d(b[0], b[1], b[2], b[3], a[2], a[3]);
    const d3 = d(a[0], a[1], a[2], a[3], b[0], b[1]);
    const d4 = d(a[0], a[1], a[2], a[3], b[2], b[3]);
    return d1 * d2 < 0 && d3 * d4 < 0;
  };
  // A segment through a box (shrunk by 2 px, so a line ending on a box's edge is not 「through」 it).
  const through = (l: [number, number, number, number], r: Box) => {
    const x0 = r.x + 2;
    const y0 = r.y + 2;
    const x1 = r.x + r.w - 2;
    const y1 = r.y + r.h - 2;
    if (x1 <= x0 || y1 <= y0) return false;
    const inBox = (x: number, y: number) => x > x0 && x < x1 && y > y0 && y < y1;
    // A zone whose label point lies under another label starts its line there: that label is not in its way.
    if (inBox(l[0], l[1])) return false;
    if (inBox(l[2], l[3])) return true;
    const edges: [number, number, number, number][] = [
      [x0, y0, x1, y0],
      [x1, y0, x1, y1],
      [x1, y1, x0, y1],
      [x0, y1, x0, y0],
    ];
    return edges.some((e) => cross(l, e));
  };
  // How much of a box lies over other zones (its probe points in their outlines): a pill led out goes to empty floor
  // or the plan's margin first.
  const overOthers = (b: Box, own: string) =>
    probes(b).filter(([px, py]) => {
      const [mx, my] = back(px, py);
      return items.some((o) => o.id !== own && insidePolygon(mx, my, o.outline));
    }).length;
  for (const { it, cx, cy, sx, slide } of away) {
    let spot: LabelSpot = { kind: null, x: cx, y: cy, w: 0, h: 0 };
    // A pill led out stays off every line already drawn, as a line stays off every placed pill.
    const free = (b: Box) =>
      clear(b) &&
      !lines.some((l) => through(l, b)) &&
      points.every(({ id, p: [px, py] }) => id === it.id || px < b.x - 4 || px > b.x + b.w + 4 || py < b.y - 4 || py > b.y + b.h + 4);
    {
      // Beside the zone, 8 px off its edge, moving along that side in steps of the pill's height.
      // The named pill first; with no room for it, the figure alone (kind 'short'), also led out.
      const sizes: ['pill' | 'short', [number, number]][] = [
        ['pill', it.pill],
        ...(it.short && (it.priority || it.alert) ? [['short', it.short] as ['short', [number, number]]] : []),
      ];
      for (const [kind, [w, h]] of sizes) {
        const gap = 8;
        const sides: ((k: number) => Box)[] = [
          (k) => ({ x: sx.r + gap, y: cy - h / 2 + k, w, h }),
          (k) => ({ x: sx.l - gap - w, y: cy - h / 2 + k, w, h }),
          (k) => ({ x: cx - w / 2 + k, y: sx.b + gap, w, h }),
          (k) => ({ x: cx - w / 2 + k, y: sx.t - gap - h, w, h }),
        ];
        // Every free spot on the four sides, then the one over the fewest other zones, nearest its zone.
        let best: { b: Box; l: [number, number, number, number]; score: number } | null = null;
        sides.forEach((side, si) => {
          for (let k = 0; k <= 6; k++)
            for (const d of k ? [k * (h + 4), -k * (h + 4)] : [0]) {
              const b = side(d);
              if (!free(b)) continue;
              // The line ends on the pill's edge nearest the label point.
              const ex = Math.max(b.x, Math.min(cx, b.x + b.w));
              const ey = Math.max(b.y, Math.min(cy, b.y + b.h));
              const l: [number, number, number, number] = [cx, cy, ex, ey];
              if (lines.some((o) => cross(l, o)) || used.some((u) => through(l, u))) continue;
              const score = overOthers(b, it.id) * 1000 + Math.hypot(ex - cx, ey - cy) + si;
              if (!best || score < best.score) best = { b, l, score };
            }
        });
        // (TypeScript does not follow the assignment inside forEach.)
        const found = best as { b: Box; l: [number, number, number, number]; score: number } | null;
        if (found) {
          const { b, l } = found;
          spot = { kind, ...b, leader: l };
          lines.push(l);
          break;
        }
        // A priority zone tries its figure inside before leading the figure out.
        if (it.priority && it.short) {
          const b = slide(it.short);
          if (b) {
            spot = { kind: 'short', ...b };
            break;
          }
        }
      }
    }
    if (spot.kind) used.push(spot);
    out.set(it.id, spot);
  }
  return out;
}

/* ---------- Component ---------- */

/** A view kept inside the plan: zoom 1 to MAX_ZOOM, the centre on the plan; the whole plan does not pan. */
function clampTo(v: Box, base: Box): Box {
  if (v.w >= base.w * 0.999) return base;
  const w = Math.max(base.w / MAX_ZOOM, v.w);
  const h = (w * base.h) / base.w;
  const cx = Math.min(base.x + base.w, Math.max(base.x, v.x + v.w / 2));
  const cy = Math.min(base.y + base.h, Math.max(base.y, v.y + v.h / 2));
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** A pointer position in CSS px from an element's top left corner (screen px divided by any CSS zoom). */
function localPoint(el: Element, e: { clientX: number; clientY: number }): [number, number] {
  const r = el.getBoundingClientRect();
  const z = cssZoom(el);
  return [(e.clientX - r.left) / z, (e.clientY - r.top) / z];
}

const MIN_H = 240;
const MAX_H = 640;
const MAX_ZOOM = 8;

/** A floor plan of zones with any outline (L shapes, pieces, holes), each filled by its value on the heat scale with
 *  its name, figure and state. Zones are buttons in Tab order (primary first, smaller first); Enter or Space selects.
 *  Wheel, pinch, drag, + − and the arrow keys zoom and pan; 「重設視角」 shows the whole plan again. */
export function FloorPlan({
  zones,
  label,
  groups = [],
  shell,
  edges = [],
  legend = true,
  fill = false,
  borders = 'surface',
  selectEmpty = false,
  className,
  ...p
}: FloorPlanProps) {
  // selectEmpty: a zone without a value is a button that shows its name alone.
  const bare = (z: FloorPlanZone) => selectEmpty && noData(z);
  // A bare zone with tone warning or danger: the warning outline, icon and state text, still no figure.
  const bareAlert = (z: FloorPlanZone) => bare(z) && !!z.tone && z.tone !== 'normal';
  // Its state in words: the zone's own state, else the tone's word.
  const alertWord = (z: FloorPlanZone) => z.state ?? (z.tone === 'danger' ? tr('危險') : tr('注意'));
  const id = 'fp' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const ids = React.useMemo(() => new Map(zones.map((z) => [z.id, z])), [zones]);
  devWarn(ids.size !== zones.length, 'FloorPlan', 'two zones share an id: give each zone its own id, value and onChange use it.');
  devWarn(
    () => edges.some((e) => !ids.has(e.a) || !ids.has(e.b)),
    'FloorPlan',
    () =>
      `an edge names a zone that is not in zones (${edges
        .filter((e) => !ids.has(e.a) || !ids.has(e.b))
        .map((e) => e.a + '–' + e.b)
        .join(', ')}).`,
  );
  devWarn(
    () => zones.some((z) => !insidePolygon(z.label[0], z.label[1], z.outline)),
    'FloorPlan',
    () =>
      `the label point of ${zones
        .filter((z) => !insidePolygon(z.label[0], z.label[1], z.outline))
        .map((z) => z.id)
        .join(', ')} is outside its outline: pass a point inside (e.g. the pole of inaccessibility).`,
  );

  const [min, max] = heatRange(zones, p.min, p.max);
  const base = React.useMemo(() => planBox([...zones.map((z) => z.outline), ...(shell ? [shell] : [])]), [zones, shell]);
  const order = React.useMemo(() => zoneOrder(zones), [zones]);
  const paths = React.useMemo(() => new Map(zones.map((z) => [z.id, polygonPath(z.outline)])), [zones]);

  // Size of the drawing in px, measured; a first guess for the server and the first render.
  const box = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<[number, number]>(() => [800, Math.max(MIN_H, Math.min(MAX_H, (800 * base.h) / base.w))]);
  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      // CSS px (clientWidth), not screen px: labels are placed in CSS px, which differ under CSS zoom (ConsoleLayout).
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (w > 0 && h > 0) setSize((s) => (Math.abs(s[0] - w) < 0.5 && Math.abs(s[1] - h) < 0.5 ? s : [w, h]));
    };
    measure();
    const ro = resizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const [W, H] = size;

  // The view: a viewBox inside (or around) the whole plan. Zoom is base.w / view.w, from 1 to MAX_ZOOM.
  // Kept with the plan it was made for: a new outline shows the whole plan again.
  const baseKey = `${base.x},${base.y},${base.w},${base.h}`;
  const [viewState, setViewState] = React.useState<{ key: string; view: Box }>(() => ({
    key: baseKey,
    view: p.defaultView ? clampTo(viewBoxOf(p.defaultView, base), base) : base,
  }));
  const view = viewState.key === baseKey ? viewState.view : base;
  const setView = React.useCallback((v: Box) => setViewState({ key: baseKey, view: v }), [baseKey]);
  const clampView = React.useCallback((v: Box): Box => clampTo(v, base), [base]);
  // Tells onViewChange about a view that has settled.
  const onViewChange = p.onViewChange;
  const settle = React.useCallback((b: Box) => onViewChange?.(viewOf(b, base)), [onViewChange, base]);
  const viewRef = React.useRef(view);
  React.useLayoutEffect(() => {
    viewRef.current = view;
  });
  const anim = React.useRef(0);
  const goTo = React.useCallback(
    (to: Box, animate: boolean, notify = true) => {
      cancelAnimationFrame(anim.current);
      const target = clampView(to);
      if (!animate || reduced() || typeof requestAnimationFrame !== 'function') {
        setView(target);
        if (notify) settle(target);
        return;
      }
      const from = viewRef.current;
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 200);
        const e = 1 - (1 - t) ** 3;
        if (t >= 1) {
          setView(target);
          settle(target);
          return;
        }
        setView({
          x: from.x + (target.x - from.x) * e,
          y: from.y + (target.y - from.y) * e,
          w: from.w + (target.w - from.w) * e,
          h: from.h + (target.h - from.h) * e,
        });
        anim.current = requestAnimationFrame(step);
      };
      anim.current = requestAnimationFrame(step);
    },
    [clampView, setView, settle],
  );
  React.useEffect(() => () => cancelAnimationFrame(anim.current), []);
  /** Zoom by factor around a screen point (px in the drawing); default its middle. */
  const zoomAt = React.useCallback(
    (factor: number, px = W / 2, py = H / 2, animate = false, notify = true) => {
      const v = viewRef.current;
      const { back } = screenOf(v, W, H);
      const [mx, my] = back(px, py);
      const fy = -my;
      const w = v.w / factor;
      const h = v.h / factor;
      goTo({ x: mx - ((mx - v.x) / v.w) * w, y: fy - ((fy - v.y) / v.h) * h, w, h }, animate, notify);
    },
    [W, H, goTo],
  );
  const zoomed = Math.abs(view.w - base.w) > base.w * 1e-3 || Math.abs(view.x - base.x) > base.w * 1e-3 || Math.abs(view.y - base.y) > base.h * 1e-3;

  const svg = React.useRef<SVGSVGElement>(null);
  // The wheel zooms (a non-passive listener, so the page does not scroll under the plan).
  React.useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)), ...localPoint(el, e));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  // Drag pans, two fingers pinch. A press that moved more than 4 px is not a click.
  const pointers = React.useRef(new Map<number, [number, number]>());
  const gesture = React.useRef<{ moved: boolean; start: [number, number]; dist?: number }>({ moved: false, start: [0, 0] });
  const local = (e: React.PointerEvent): [number, number] => {
    return svg.current ? localPoint(svg.current, e) : [0, 0];
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 1) gesture.current = { moved: false, start: local(e) };
    else gesture.current.dist = undefined;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = local(e);
    const g = gesture.current;
    if (!g.moved && Math.hypot(now[0] - g.start[0], now[1] - g.start[1]) > 4) {
      g.moved = true;
      // eslint-disable-next-line no-restricted-syntax -- pans and zooms the plan, not a divider
      if (typeof svg.current?.setPointerCapture === 'function') for (const pid of pointers.current.keys()) svg.current.setPointerCapture(pid);
    }
    if (!g.moved) {
      pointers.current.set(e.pointerId, now);
      return;
    }
    const v = viewRef.current;
    const s = Math.min(W / v.w, H / v.h);
    if (pointers.current.size === 1) goTo({ ...v, x: v.x - (now[0] - prev[0]) / s, y: v.y - (now[1] - prev[1]) / s }, false, false);
    pointers.current.set(e.pointerId, now);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (g.dist) zoomAt(d / g.dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, false, false);
      g.dist = d;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    // A drag or a pinch ends: the view it left settles.
    if (pointers.current.has(e.pointerId) && pointers.current.size === 1 && gesture.current.moved) settle(viewRef.current);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current.dist = undefined;
  };
  const pick = (z: FloorPlanZone) => {
    if (gesture.current.moved) return;
    p.onChange?.(z.id, z);
  };

  // Keyboard: + − zoom, arrows pan (anywhere in the plan, including on a zone).
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const v = viewRef.current;
    const pan: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (e.key === '+' || e.key === '=') zoomAt(1.5, undefined, undefined, true);
    else if (e.key === '-' || e.key === '_') zoomAt(1 / 1.5, undefined, undefined, true);
    else if (pan[e.key]) goTo({ ...v, x: v.x + pan[e.key][0] * v.w * 0.15, y: v.y + pan[e.key][1] * v.h * 0.15 }, true);
    else return;
    e.preventDefault();
  };

  // Hover and focus show a tooltip at the pointer, or at the label point for focus.
  const [tip, setTip] = React.useState<{ id: string; x: number; y: number } | null>(null);
  const [focused, setFocused] = React.useState<string | null>(null);
  const [focusRing, setFocusRing] = React.useState<string | null>(null);

  const narrow = useNarrow();
  const coarse = useMedia('(pointer: coarse)');
  const scr = screenOf(view, W, H);
  const s = scr.s;

  // Labels: sizes in px, then placed for the current view.
  const texts = new Map(zones.map((z) => [z.id, zoneText(z, min, max, z.emphasis === 'muted' ? [tr('次要')] : [], z.tooltip)]));
  const textOf = (z: FloorPlanZone) => texts.get(z.id) ?? zoneText(z, min, max);
  const groupBoxes: { g: FloorPlanGroup; members: FloorPlanZone[]; b: Box }[] = [];
  for (const g of groups) {
    const members = zones.filter((z) => z.group === g.id);
    if (members.length) groupBoxes.push({ g, members, b: planBox(members.map((m) => m.outline)) });
  }
  // The + − 重設視角 buttons at the bottom right (40 px, 48 px on phones and touch screens, 4 px apart, 8 px in).
  const buttons = ((btn: number) => ({ x: W - 8 - 3 * btn - 8, y: H - 8 - btn, w: 3 * btn + 8, h: btn }))(narrow || coarse ? 48 : 40);
  const spots = placeLabels(
    labelOrder(zones, p.value).map((z) => {
      const t = textOf(z);
      const muted = z.emphasis === 'muted' || noData(z);
      const warn = !!z.tone && z.tone !== 'normal';
      const bb = bounds(z.outline);
      const ratio = Math.max(bb.w, bb.h) / Math.max(1e-9, Math.min(bb.w, bb.h));
      const unitW = z.unit ? textWidth(' ' + z.unit, muted ? 13 : 16) : 0;
      const head = bareAlert(z) ? alertWord(z) : bare(z) ? '' : noData(z) ? tr('沒有資料') : t.state;
      const full: [number, number] = muted
        ? [Math.max((warn ? WARN_W : 0) + textWidth(z.name, 13), textWidth(noData(z) ? head : t.figure, 16, !noData(z)) + unitW) + 12, 46]
        : [Math.max(textWidth(z.name, 16), textWidth(t.figure, 25, true) + unitW, (t.alert && !noData(z) ? WARN_W : 0) + textWidth(head, 13)) + 16, 80];
      const pillText = z.name + ' ';
      const pill: [number, number] = [
        (warn ? WARN_W : 0) +
          textWidth(pillText, 13) +
          (bareAlert(z)
            ? textWidth(alertWord(z), 13)
            : bare(z)
              ? 0
              : noData(z)
                ? textWidth(tr('沒有資料'), 13)
                : textWidth(t.figure, 13, true) + (z.unit ? textWidth(' ' + z.unit, 13) : 0)) +
          18,
        24,
      ];
      // The figure alone, without its unit (as every short pill on the plan): the warning icon and 「31.2」.
      const short: [number, number] | undefined = noData(z) ? undefined : [(warn ? WARN_W : 0) + textWidth(t.figure, 12, true) + 16, 20];
      return { id: z.id, outline: z.outline, label: z.label, muted, slender: ratio > 4, full, pill, short, priority: (z.labelPriority ?? 0) > 0, alert: warn };
    }),
    view,
    W,
    H,
    [buttons],
  );
  // GN: group names after the zones' labels, which outrank them: above the group's top left corner, else above its top
  // right, under its bottom left, inside its top left; clear of every label, leader, button and other group name.
  // Where none is free the name is cut (「…」, at least 4 characters' room), and as a last resort not written (the
  // outline stays).
  const placedBoxes: Box[] = [buttons];
  for (const sp of spots.values()) {
    placedBoxes.push({ x: sp.x, y: sp.y, w: sp.w, h: sp.h });
    if (sp.leader) {
      const [x1, y1, x2, y2] = sp.leader;
      placedBoxes.push({ x: Math.min(x1, x2) - 2, y: Math.min(y1, y2) - 2, w: Math.abs(x2 - x1) + 4, h: Math.abs(y2 - y1) + 4 });
    }
  }
  const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const groupLabels: { g: FloorPlanGroup; box: Box }[] = [];
  for (const { g, b } of groupBoxes) {
    // The group's corners on screen (b holds the 4 % margin of planBox; undo it).
    const m = (Math.max(b.w, b.h) / 1.08) * 0.04;
    const [l, t] = scr.at(b.x + m, -(b.y + m));
    const [r, btm] = scr.at(b.x + b.w - m, -(b.y + b.h - m));
    const full = textWidth(g.name, 13) + 12;
    const minW = Math.min(full, textWidth(g.name.slice(0, 4) + '…', 13) + 12);
    const at = (w: number): Box[] => [
      { x: l, y: t - 26, w, h: 22 },
      { x: r - w, y: t - 26, w, h: 22 },
      { x: l, y: btm + 4, w, h: 22 },
      { x: l + 4, y: t + 4, w, h: 22 },
    ];
    const fits = (q: Box) => q.x >= 0 && q.y >= 0 && q.x + q.w <= W && q.y + q.h <= H && !placedBoxes.some((o) => hit(o, q));
    let box: Box | undefined;
    for (let w = full; !box && w >= minW; w = w > minW && w - 16 < minW ? minW : w - 16) box = at(w).find(fits);
    if (!box) continue;
    placedBoxes.push(box);
    groupLabels.push({ g, box });
  }

  const u = (px: number) => px / s; // px in user units (metres) at the current zoom
  const all = { x: view.x - view.w, y: view.y - view.h, w: view.w * 3, h: view.h * 3 };
  const selected = p.value != null ? ids.get(p.value) : undefined;
  const ring = (zid: string, inner: number, width: number, color: string, key: string) => (
    <React.Fragment key={key}>
      <mask id={`${id}-${key}`} maskUnits="userSpaceOnUse" x={all.x} y={all.y} width={all.w} height={all.h}>
        <path d={paths.get(zid)} fill="#fff" stroke="#fff" strokeWidth={u(2 * (inner + width))} strokeLinejoin="round" fillRule="evenodd" />
        <path d={paths.get(zid)} fill="#000" stroke="#000" strokeWidth={u(2 * inner)} strokeLinejoin="round" fillRule="evenodd" />
      </mask>
      <rect x={all.x} y={all.y} width={all.w} height={all.h} style={{ fill: color }} mask={`url(#${id}-${key})`} pointerEvents="none" />
    </React.Fragment>
  );
  const hasMuted = zones.some((z) => z.emphasis === 'muted');
  const unit = zones.find((z) => z.unit)?.unit;
  const tipZone = tip ? ids.get(tip.id) : undefined;
  const tipAt = tip ?? { x: 0, y: 0 };
  const tipText = tipZone ? texts.get(tipZone.id) : undefined;
  const hint = `${id}-hint`;

  return (
    <div
      className={cx('ui-floorplan', fill && 'is-fill', borders === 'strong' && 'has-strong-borders', className)}
      role="group"
      aria-label={label}
      aria-describedby={hint}
      onKeyDown={onKeyDown}
    >
      <span id={hint} className="ui-visually-hidden">
        {tr('+ − 縮放，方向鍵平移')}
      </span>
      <div
        ref={box}
        className="ui-fp-box"
        style={fill ? undefined : ({ aspectRatio: `${base.w} / ${base.h}` } as React.CSSProperties)}
        onPointerLeave={() => setTip((t) => (t && focused === t.id ? t : null))}
      >
        <svg
          ref={svg}
          className="ui-fp-svg"
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <defs>
            <pattern id={`${id}-stripes`} patternUnits="userSpaceOnUse" width={u(9)} height={u(9)} patternTransform="rotate(45)">
              <rect width={u(4)} height={u(9)} className="ui-fp-stripe" />
            </pattern>
            {zones.map((z) =>
              z.tone && z.tone !== 'normal' && !noData(z) ? (
                <clipPath key={z.id} id={`${id}-clip-${z.id}`}>
                  <path d={paths.get(z.id)} clipRule="evenodd" />
                </clipPath>
              ) : null,
            )}
          </defs>
          {shell ? <path className="ui-fp-shell" d={polygonPath(shell)} fillRule="evenodd" /> : null}
          {order.map((z) => {
            const d = paths.get(z.id) ?? '';
            if (noData(z) && !selectEmpty) return <path key={z.id} className="ui-fp-empty" d={d} fillRule="evenodd" />;
            const empty = noData(z);
            const t = textOf(z);
            const muted = z.emphasis === 'muted';
            const on = p.value === z.id;
            return (
              <g
                key={z.id}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={empty ? (bareAlert(z) ? z.name + tr('，') + alertWord(z) : z.name) : t.label}
                className={cx('ui-fp-zone', empty && 'is-empty', (!empty || bareAlert(z)) && 'is-' + t.tone, muted && 'is-muted', on && 'is-selected')}
                data-id={z.id}
                onClick={() => pick(z)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    p.onChange?.(z.id, z);
                  }
                }}
                onPointerEnter={(e) => {
                  if (box.current && e.pointerType === 'mouse') {
                    const [x, y] = localPoint(box.current, e);
                    setTip({ id: z.id, x, y });
                  }
                }}
                onPointerMove={(e) => {
                  if (box.current && e.pointerType === 'mouse' && pointers.current.size === 0) {
                    const [x, y] = localPoint(box.current, e);
                    setTip({ id: z.id, x, y });
                  }
                }}
                onPointerLeave={() => setTip((v) => (v?.id === z.id && focused !== z.id ? null : v))}
                onFocus={(e) => {
                  setFocused(z.id);
                  if ((e.target as Element).matches?.(':focus-visible')) {
                    setFocusRing(z.id);
                    const [x, y] = scr.at(z.label[0], z.label[1]);
                    setTip({ id: z.id, x, y });
                  }
                }}
                onBlur={() => {
                  setFocused(null);
                  setFocusRing(null);
                  setTip((v) => (v?.id === z.id ? null : v));
                }}
              >
                {empty ? (
                  <path className="ui-fp-empty" d={d} fillRule="evenodd" />
                ) : (
                  <path className="ui-fp-fill" d={d} fillRule="evenodd" style={{ fill: muted ? `color-mix(in srgb, ${t.bg} 40%, var(--surface))` : t.bg }} />
                )}
                {z.forecast && !empty ? <path d={d} fillRule="evenodd" fill={`url(#${id}-stripes)`} pointerEvents="none" /> : null}
                {t.tone !== 'normal' && (!empty || bareAlert(z)) ? (
                  <path className="ui-fp-tone" d={d} fill="none" strokeWidth={u(8)} clipPath={`url(#${id}-clip-${z.id})`} pointerEvents="none" />
                ) : null}
                {/* Small zones on touch screens get a 48 px round target at their label point. */}
                {(narrow || coarse) && (Math.min(bounds(z.outline).w, bounds(z.outline).h) / 1.08) * s < 48 ? (
                  <circle cx={z.label[0]} cy={-z.label[1]} r={u(24)} fill="transparent" />
                ) : null}
              </g>
            );
          })}
          {edges.map((e, i) =>
            e.segs.map((seg, k) => (
              <polyline
                key={i + '-' + k}
                className="ui-fp-edge"
                points={seg.map(([x, y]) => `${fmt(x)},${fmt(-y)}`).join(' ')}
                vectorEffect="non-scaling-stroke"
              />
            )),
          )}
          {groupBoxes.map(({ g, members }) => (
            <React.Fragment key={g.id}>
              <mask id={`${id}-g-${g.id}`} maskUnits="userSpaceOnUse" x={all.x} y={all.y} width={all.w} height={all.h}>
                {members.map((m) => (
                  <path key={m.id} d={paths.get(m.id)} fill="#fff" stroke="#fff" strokeWidth={u(2 * 3.5)} strokeLinejoin="round" fillRule="evenodd" />
                ))}
                {members.map((m) => (
                  <path key={m.id} d={paths.get(m.id)} fill="#000" stroke="#000" strokeWidth={u(2 * 2)} strokeLinejoin="round" fillRule="evenodd" />
                ))}
              </mask>
              <rect x={all.x} y={all.y} width={all.w} height={all.h} className="ui-fp-group" mask={`url(#${id}-g-${g.id})`} />
            </React.Fragment>
          ))}
          {selected && (!noData(selected) || selectEmpty) ? ring(selected.id, 4, 2, 'var(--ink)', 'sel') : null}
          {focusRing ? ring(focusRing, 1, 2, 'var(--focus)', 'focus') : null}
          {/* A zone whose label sits away from it: its outline shows while the pointer is on the zone or its pill. */}
          {tip && spots.get(tip.id)?.leader && tip.id !== selected?.id ? ring(tip.id, 1, 2, 'var(--ink)', 'away') : null}
        </svg>
        <div className="ui-fp-labels" aria-hidden="true">
          {groupLabels.map(({ g, box: b }) => (
            <span key={g.id} className="ui-fp-group-name" style={{ left: b.x, top: b.y, width: b.w }} title={g.name}>
              {g.name}
            </span>
          ))}
          {/* Leader lines under the pills they lead to. */}
          {spots.size ? (
            <svg className="ui-fp-leaders" width={W} height={H} aria-hidden="true">
              {order.map((z) => {
                const l = spots.get(z.id)?.leader;
                return l ? (
                  <g key={z.id} className={cx(tip?.id === z.id && 'is-on')}>
                    <line x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} />
                    <circle cx={l[0]} cy={l[1]} r={2.5} />
                  </g>
                ) : null;
              })}
            </svg>
          ) : null}
          {/* Over the limit last, so its pill is never under another one. */}
          {[...order]
            .sort((a, b) => (TONE_RANK[textOf(a).tone] ?? 0) - (TONE_RANK[textOf(b).tone] ?? 0))
            .map((z) => {
              const spot = spots.get(z.id);
              if (!spot?.kind) return null;
              const t = textOf(z);
              const empty = noData(z);
              const muted = z.emphasis === 'muted' || empty;
              const warn = t.tone !== 'normal' && (!empty || bareAlert(z));
              const pos = { left: spot.x, top: spot.y, width: spot.w, height: spot.h };
              const unitEl = z.unit && !empty ? <span className="ui-fp-unit">{' ' + z.unit}</span> : null;
              // A pill away from its zone takes the pointer: hovering it shows the zone's tooltip and outline, a click
              // selects the zone.
              const away = spot.leader
                ? {
                    onPointerEnter: (e: React.PointerEvent) => {
                      if (box.current) {
                        const [x, y] = localPoint(box.current, e);
                        setTip({ id: z.id, x, y });
                      }
                    },
                    onPointerLeave: () => setTip((v) => (v?.id === z.id && focused !== z.id ? null : v)),
                    onClick: () => pick(z),
                  }
                : {};
              if (spot.kind === 'pill' || spot.kind === 'short')
                return (
                  <span
                    key={z.id}
                    className={cx(
                      'ui-fp-pill',
                      spot.kind === 'short' && 'is-short',
                      spot.leader && 'is-away',
                      tip?.id === z.id && 'is-on',
                      empty && 'is-empty',
                      warn && 'is-' + t.tone,
                    )}
                    style={pos}
                    {...away}
                  >
                    {spot.kind === 'short' ? (
                      <span className={empty ? undefined : 'ui-fp-num'}>
                        {warn ? <WarnIcon /> : null}
                        {empty ? '-' : t.figure}
                      </span>
                    ) : (
                      <>
                        {warn ? <WarnIcon /> : null}
                        {z.name + ' '}
                        {bareAlert(z) ? (
                          <span>{alertWord(z)}</span>
                        ) : bare(z) ? null : (
                          <span className={empty ? undefined : 'ui-fp-num'}>{empty ? tr('沒有資料') : t.figure}</span>
                        )}
                        {unitEl}
                      </>
                    )}
                  </span>
                );
              return (
                <span
                  key={z.id}
                  className={cx('ui-fp-label', muted && 'is-muted', empty && 'is-empty')}
                  data-fill={muted ? undefined : t.fill}
                  style={{ ...pos, color: muted ? undefined : t.color }}
                >
                  <span className="ui-fp-name">
                    {muted && warn ? <WarnIcon /> : null}
                    {z.name}
                  </span>
                  {empty ? (
                    bareAlert(z) ? (
                      // The warning icon is already before the name (a muted label).
                      <span className="ui-fp-state">{alertWord(z)}</span>
                    ) : bare(z) ? null : (
                      <span className="ui-fp-state">{tr('沒有資料')}</span>
                    )
                  ) : (
                    <span className="ui-fp-value">
                      {t.figure}
                      {unitEl}
                    </span>
                  )}
                  {muted ? null : (
                    <span className="ui-fp-state">
                      {t.alert ? <WarnIcon /> : null}
                      {t.state}
                    </span>
                  )}
                </span>
              );
            })}
        </div>
        {tipZone && tipText ? (
          <div className="ui-fp-tip" aria-hidden="true" style={tipStyle(tipAt.x, tipAt.y, W, H)}>
            <span className="ui-fp-tip-name">{tipZone.name}</span>
            {bareAlert(tipZone) ? (
              <span>{alertWord(tipZone)}</span>
            ) : bare(tipZone) ? null : (
              <span>
                <span className="ui-fp-num">{tipText.figure}</span>
                {tipZone.unit ? ' ' + tipZone.unit : ''}
                {tr('，') + tipText.state}
                {tipZone.emphasis === 'muted' ? tr('，') + tr('次要') : ''}
              </span>
            )}
            {tipZone.detail ? <span>{tipZone.detail}</span> : null}
            {(tipZone.tooltip ?? []).map((line, k) => (
              <span key={k}>{line}</span>
            ))}
          </div>
        ) : null}
        <div className="ui-fp-controls">
          <IconButton
            icon="plus"
            label={tr('放大')}
            tooltip={false}
            onClick={() => zoomAt(1.5, undefined, undefined, true)}
            disabled={view.w <= base.w / MAX_ZOOM + 1e-9}
          />
          <IconButton icon="minus" label={tr('縮小')} tooltip={false} onClick={() => zoomAt(1 / 1.5, undefined, undefined, true)} disabled={!zoomed} />
          <IconButton icon="corners-out" label={tr('重設視角')} tooltip={false} onClick={() => goTo(base, true)} disabled={!zoomed} />
        </div>
      </div>
      {legend ? (
        <Legend
          min={min}
          max={max}
          unit={unit}
          warn={p.warn}
          limit={p.limit}
          decimals={zones.find((z) => z.decimals != null)?.decimals ?? 1}
          muted={hasMuted}
          signed={zones.some((z) => z.value != null) && zones.every((z) => z.value == null || z.signed)}
        />
      ) : null}
    </div>
  );
}

/** The tooltip beside the point, kept inside the drawing. */
function tipStyle(x: number, y: number, W: number, H: number): React.CSSProperties {
  const right = x > W - 240;
  const below = y < 90;
  return {
    left: right ? undefined : Math.max(4, x + 14),
    right: right ? Math.max(4, W - x + 14) : undefined,
    top: below ? Math.min(H - 4, y + 18) : undefined,
    bottom: below ? undefined : Math.max(4, H - y + 10),
  };
}

function Legend({
  min,
  max,
  unit,
  warn,
  limit,
  decimals,
  muted,
  signed = false,
}: {
  min: number;
  max: number;
  unit?: string;
  warn?: number;
  limit?: number;
  decimals: number;
  signed?: boolean;
  muted: boolean;
}) {
  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`;
  const fmt = (v: number) => signedNumber(v, decimals, signed);
  const num = (v: number) => fmt(v) + (unit ? ' ' + unit : '');
  return (
    <div className="ui-fp-legend">
      <span className="ui-fp-scale">
        <span className="ui-fp-num">{fmt(min)}</span>
        <span className="ui-fp-bar">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <span key={n} style={{ background: `var(--heat-${n})` }} />
          ))}
          {warn != null ? <span className="ui-fp-tick is-warning" style={{ left: pct(warn) }} /> : null}
          {limit != null ? <span className="ui-fp-tick is-danger" style={{ left: pct(limit) }} /> : null}
        </span>
        <span>
          <span className="ui-fp-num">{fmt(max)}</span>
          {unit ? ' ' + unit : ''}
        </span>
      </span>
      {warn != null ? <span className="ui-fp-key is-warning">{tr('注意 {v}', { v: num(warn) })}</span> : null}
      {limit != null ? <span className="ui-fp-key is-danger">{tr('上限 {v}', { v: num(limit) })}</span> : null}
      {muted ? <span className="ui-fp-key is-muted">{tr('淡色：次要區域')}</span> : null}
    </div>
  );
}
