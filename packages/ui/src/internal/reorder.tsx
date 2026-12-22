import * as React from 'react';
import { tr } from '../i18n';
import { announce } from '../announce';
import { cx } from './util';
import { Icon } from '../icons/Icon';
import { includeIcons } from '../icons/store';
import phDotsSixVertical from '../icons/ph/dots-six-vertical';

includeIcons(phDotsSixVertical);

/* Drag to reorder, shared by DataTable rows and TreeList items. A grip at the row's start (its room kept, shown on
   hover, focus and drag; always on touch screens) is the only place a drag starts, so scrolling a list on a phone
   never moves a row. While dragging, the row follows the pointer and the other rows slide apart to show where it
   lands; in a tree, moving the pointer 24 px sideways changes its level, and an item moves with everything under it.
   The keyboard does the same: Space or Enter on the grip picks the row up, ↑ ↓ move it, ← → change its level in a
   tree, Space or Enter puts it down, Esc puts it back. Each step is read aloud. */

/** One row as the reorder sees it: its level (0 in a flat list) and how many rows after it move with it (its
 *  descendants in a tree). */
export interface ReorderRow {
  level: number;
  block: number;
}

export interface ReorderDrop {
  /** Index of the moved row before the move (in the rows given). */
  from: number;
  /** Index it lands at among the rows left once its block is taken out: the rows before it there. */
  to: number;
  /** Its level after the move (0 in a flat list). */
  level: number;
}

const STEP = 24; // px of sideways drag per tree level

interface Drag {
  from: number;
  to: number;
  level: number;
  /** Pointer drag: the dragged row's offset in px; null while the keyboard moves it. */
  dy: number | null;
  dx: number;
  keyboard: boolean;
}

/** Where a row may land at `to` (among the rest): from the next row's level up to one below the row before it. */
function levelRange(rest: ReorderRow[], to: number): [number, number] {
  const prev = rest[to - 1];
  const next = rest[to];
  const hi = prev ? prev.level + 1 : 0;
  const lo = next ? Math.min(next.level, hi) : 0;
  return [lo, hi];
}

export function useReorder({
  rows,
  enabled,
  rowEls,
  names,
  onDrop,
}: {
  rows: ReorderRow[];
  enabled: boolean;
  /** The rows' elements, in the same order (read when a drag starts). */
  rowEls: () => HTMLElement[];
  /** Each row's name, for the grip's label and what is read aloud. */
  names: string[];
  onDrop: (d: ReorderDrop) => void;
}) {
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const geo = React.useRef<{ tops: number[]; heights: number[] } | null>(null);
  // Bumped once the rows are measured, so the offsets show.
  const [, setMeasured] = React.useState(0);
  const tree = rows.some((r) => r.level > 0 || r.block > 0);
  const restOf = (from: number) => [...rows.slice(0, from), ...rows.slice(from + 1 + rows[from].block)];
  const where = (to: number, level: number, n: number) => tr('第 {i} 項，共 {n} 項', { i: to + 1, n }) + (tree ? tr('，第 {l} 層', { l: level + 1 }) : '');

  // Visual offsets: the dragged block follows (or jumps, for the keyboard), the rows between slide by its height.
  const offset = (i: number): { y: number; x: number } | null => {
    if (!drag || !geo.current) return null;
    const { from, to } = drag;
    const { tops, heights } = geo.current;
    const blockEnd = from + rows[from].block;
    const blockH = tops[blockEnd] + heights[blockEnd] - tops[from];
    // The row the block lands before, in the original order.
    const targetOrig = to < from ? to : to + 1 + rows[from].block;
    if (i >= from && i <= blockEnd) {
      const landTop = to < from ? tops[to] : (tops[targetOrig - 1] ?? tops[tops.length - 1]) + (heights[targetOrig - 1] ?? 0) - blockH;
      const y = drag.dy ?? landTop - tops[from];
      return { y, x: (drag.level - rows[from].level) * STEP };
    }
    if (to < from && i >= to && i < from) return { y: blockH, x: 0 };
    if (to >= from && i > blockEnd && i < targetOrig) return { y: -blockH, x: 0 };
    return { y: 0, x: 0 };
  };

  const measure = () => {
    const tops: number[] = [];
    const heights: number[] = [];
    // A folded row (display: none) reports 0 everywhere: it sits, 0 px tall, where the row before it ends.
    rowEls().forEach((el, k) => {
      const r = el.getBoundingClientRect();
      const hidden = r.height === 0 && el.getClientRects().length === 0;
      tops.push(hidden && k ? tops[k - 1] + heights[k - 1] : r.top);
      heights.push(hidden ? 0 : r.height);
    });
    geo.current = { tops, heights };
    setMeasured((n) => n + 1);
  };
  // Measured once the drag has started and an item's descendants are folded away (they move with it, hidden).
  React.useLayoutEffect(() => {
    if (drag && !geo.current) measure();
  });

  const finish = (d: Drag | null, commit: boolean) => {
    setDrag(null);
    geo.current = null;
    if (!d) return;
    const rest = restOf(d.from);
    if (commit && (d.to !== d.from || d.level !== rows[d.from].level)) {
      // The keyboard stays on the moved row's grip once the list has rendered its new order (rows are keyed, so the
      // element stays the same one).
      const moved = rowEls()[d.from];
      onDrop({ from: d.from, to: d.to, level: d.level });
      // In a tree an item that changes parent is drawn anew: then its grip is found by its name.
      const label = tr('移動 {name}', { name: names[d.from] });
      if (d.keyboard)
        requestAnimationFrame(() => {
          const grip = moved?.isConnected
            ? moved.querySelector<HTMLElement>('.ui-reorder-grip')
            : rowEls()
                .map((el) => el.querySelector<HTMLElement>('.ui-reorder-grip'))
                .find((g) => g?.getAttribute('aria-label') === label);
          grip?.focus();
        });
      announce(tr('已放下 {name}，', { name: names[d.from] }) + where(d.to, d.level, rest.length + 1));
    } else if (commit) announce(tr('已放下 {name}，', { name: names[d.from] }) + where(d.from, rows[d.from].level, rows.length));
    else announce(tr('已取消，{name} 回到原位', { name: names[d.from] }));
  };

  const gripProps = (i: number): React.ButtonHTMLAttributes<HTMLButtonElement> & { 'aria-roledescription': string } => ({
    type: 'button',
    className: cx('ui-reorder-grip', drag?.from === i && 'is-on'),
    'aria-label': tr('移動 {name}', { name: names[i] }),
    'aria-roledescription': tr('拖曳把手'),
    'aria-pressed': drag?.from === i && drag.keyboard,
    'aria-describedby': undefined,
    onKeyDown: (e) => {
      if (!enabled) return;
      const k = e.key;
      if (!drag || !drag.keyboard || drag.from !== i) {
        if (k === ' ' || k === 'Enter') {
          e.preventDefault();
          setDrag({ from: i, to: i, level: rows[i].level, dy: null, dx: 0, keyboard: true });
          announce(tr('已拿起 {name}，', { name: names[i] }) + where(i, rows[i].level, rows.length) + tr('。上下方向鍵移動，空白鍵放下，Esc 取消。'));
        }
        return;
      }
      const rest = restOf(i);
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        return finish(drag, true);
      }
      if (k === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        return finish(drag, false);
      }
      let { to, level } = drag;
      if (k === 'ArrowUp') to = Math.max(0, to - 1);
      else if (k === 'ArrowDown') to = Math.min(rest.length, to + 1);
      else if (tree && k === 'ArrowLeft') level -= 1;
      else if (tree && k === 'ArrowRight') level += 1;
      else return;
      e.preventDefault();
      const [lo, hi] = levelRange(rest, to);
      // Up and down keep the item's own level where it can stay at it.
      level = Math.max(lo, Math.min(hi, k === 'ArrowUp' || k === 'ArrowDown' ? rows[i].level : level));
      setDrag({ ...drag, to, level });
      announce(where(to, level, rest.length + 1));
    },
    onBlur: () => {
      if (drag?.keyboard && drag.from === i) finish(drag, false);
    },
    onPointerDown: (e) => {
      if (!enabled || e.button !== 0) return;
      e.preventDefault();
      const grip = e.currentTarget;
      try {
        // eslint-disable-next-line no-restricted-syntax -- a row moved in a list, not a divider
        grip.setPointerCapture?.(e.pointerId);
      } catch {
        /* the browser no longer tracks this pointer: the drag still follows it inside the list */
      }
      const startY = e.clientY;
      const startX = e.clientX;
      const rest = restOf(i);
      const blockEnd = i + rows[i].block;
      let cur: Drag = { from: i, to: i, level: rows[i].level, dy: 0, dx: 0, keyboard: false };
      setDrag(cur);
      const move = (ev: PointerEvent) => {
        const g = geo.current;
        if (!g) return;
        const blockH = g.tops[blockEnd] + g.heights[blockEnd] - g.tops[i];
        // The rest's tops as they stand without the block.
        const restTops = g.tops.filter((_, k) => k < i || k > blockEnd).map((t, k) => (k >= i ? t - blockH : t));
        const restHeights = g.heights.filter((_, k) => k < i || k > blockEnd);
        const dy = ev.clientY - startY;
        const top = g.tops[i] + dy;
        let to = restTops.findIndex((t, k) => top < t + restHeights[k] / 2);
        if (to < 0) to = rest.length;
        const [lo, hi] = levelRange(rest, to);
        const level = Math.max(lo, Math.min(hi, rows[i].level + Math.round((ev.clientX - startX) / STEP)));
        cur = { ...cur, dy, dx: ev.clientX - startX, to, level };
        setDrag(cur);
      };
      const end = (ev: PointerEvent) => {
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', end);
        grip.removeEventListener('pointercancel', end);
        finish(cur, ev.type === 'pointerup');
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', end);
      grip.addEventListener('pointercancel', end);
    },
  });

  /** Style and class of row i while something is dragged. */
  const rowProps = (i: number): { className?: string; style?: React.CSSProperties } => {
    if (!drag) return {};
    const inBlock = i >= drag.from && i <= drag.from + rows[drag.from].block;
    const o = offset(i);
    return {
      className: cx('ui-reorder-row', inBlock && 'is-dragged', inBlock && i > drag.from && 'is-under'),
      style: o && (o.y || o.x) ? { transform: `translate(${o.x}px, ${o.y}px)` } : undefined,
    };
  };

  return { drag, gripProps, rowProps, active: !!drag };
}

/** The grip: six dots, 24 px wide, its room kept when hidden so the row's text never moves. */
export function ReorderGrip(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props}>
      <Icon name="dots-six-vertical" size={16} />
    </button>
  );
}

/** A moved row's new order: the rows (items) with the block from `from` taken out and put back at `to`. */
export function moveBlock<T>(items: readonly T[], from: number, block: number, to: number): T[] {
  const moving = items.slice(from, from + 1 + block);
  const rest = [...items.slice(0, from), ...items.slice(from + 1 + block)];
  return [...rest.slice(0, to), ...moving, ...rest.slice(to)];
}
