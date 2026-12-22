import * as React from 'react';
import { browserKey } from './util';

/* The dividers one can drag (a DataTable or Markdown column border, SplitPane, the Workbench borders, LayerGraph's
   height bar): one implementation of the drag, the click, the double-click and the keys. */

/** A pointer that moves less than this (px) between down and up clicked; more is a drag. */
const DRAG_MIN = 4;
/** One arrow key (px). */
const STEP = 16;

/** A click on a divider without dragging (one pointer, WCAG 2.5.7) steps through preset sizes: the smallest preset
 *  larger than now, after the largest back to the smallest. Presets are rounded, sorted and kept unique; within 1 px of
 *  a preset counts as on it. */
export function nextPreset(now: number, presets: readonly number[]): number {
  const list = [...new Set(presets.map((v) => Math.round(v)))].sort((a, b) => a - b);
  return list.find((v) => v > now + 1) ?? list[0] ?? now;
}

export interface DividerOptions {
  /** The direction it moves in: x for a vertical line between columns, y for a horizontal one. */
  axis: 'x' | 'y';
  /** 1: moving right or down makes the size larger; -1: moving left or up does. Default 1. */
  grow?: 1 | -1;
  /** The size now (px): where a drag or a key starts from. */
  size: () => number;
  /** A new size (px, not limited yet): `live` during a drag, not live from a key. */
  onSize: (size: number, live: boolean) => void;
  /** Pressed and released without a drag; `size` is the one at the press. */
  onClick: (size: number) => void;
  /** Back to the default size: a double-click or Enter. */
  onReset: () => void;
  /** A press starts (true) or ends (false: released or cancelled), before onClick. */
  onDragging?: (on: boolean) => void;
  /** The size under the pointer, for a line that comes to the pointer; without it the line keeps its distance. */
  sizeAt?: (e: React.PointerEvent) => number;
  /** The sizes Home and End go to; without them the two keys do nothing. */
  ends?: { home: number; end: number };
  /** Shift with an arrow key goes 4 steps instead of one. */
  shiftSteps?: boolean;
  /** Enter does nothing. */
  noEnter?: boolean;
  /** Takes its keys also with Alt, Ctrl or Meta held, instead of leaving them to the browser. */
  anyModifier?: boolean;
  /** Leaves the browser's own mousedown (focus, text selection) alone. */
  keepMouseDown?: boolean;
  /** What it handles does not reach the elements around it. */
  contained?: boolean;
}

/** Returns whether it is pressed, and the props of the divider's element; its name, aria-value* and aria-description
 *  are the caller's. */
export function useDivider(o: DividerOptions) {
  const [dragging, setDragging] = React.useState(false);
  // In a ref, not in state: a move can come before the render that follows the press. `moved` turns the press into a
  // drag once the pointer has gone DRAG_MIN px.
  const press = React.useRef<{ at: number; size: number; moved: boolean } | null>(null);
  const grow = o.grow ?? 1;
  const pos = (e: React.PointerEvent) => (o.axis === 'x' ? e.clientX : e.clientY);
  const take = (e: React.SyntheticEvent) => {
    if (o.contained) e.stopPropagation();
  };
  const drag = (on: boolean) => {
    setDragging(on);
    o.onDragging?.(on);
  };
  const end = () => {
    press.current = null;
    drag(false);
  };
  const props = {
    role: 'separator',
    'aria-orientation': o.axis === 'x' ? 'vertical' : 'horizontal',
    tabIndex: 0,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      if (!o.keepMouseDown) e.preventDefault();
      take(e);
      try {
        // Keeps getting the moves when the pointer leaves the divider (a fast drag).
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // No such pointer (a synthetic event): moves still come while over the divider.
      }
      press.current = { at: pos(e), size: o.size(), moved: false };
      drag(true);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const f = press.current;
      const by = f ? pos(e) - f.at : 0;
      if (!f || (!f.moved && Math.abs(by) < DRAG_MIN)) return;
      f.moved = true;
      o.onSize(o.sizeAt ? o.sizeAt(e) : f.size + by * grow, true);
    },
    onPointerUp: () => {
      const f = press.current;
      if (!f) return;
      end();
      if (!f.moved) o.onClick(f.size);
    },
    onPointerCancel: end,
    onDoubleClick: (e: React.MouseEvent) => {
      take(e);
      o.onReset();
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (!o.anyModifier && browserKey(e)) return;
      const dir = e.key === (o.axis === 'x' ? 'ArrowRight' : 'ArrowDown') ? grow : e.key === (o.axis === 'x' ? 'ArrowLeft' : 'ArrowUp') ? -grow : 0;
      const to = dir
        ? o.size() + dir * STEP * (o.shiftSteps && e.shiftKey ? 4 : 1)
        : e.key === 'Home'
          ? o.ends?.home
          : e.key === 'End'
            ? o.ends?.end
            : undefined;
      const reset = e.key === 'Enter' && !o.noEnter;
      if (to == null && !reset) return;
      e.preventDefault();
      take(e);
      if (to == null) o.onReset();
      else o.onSize(to, false);
    },
  } as const;
  return { dragging, props };
}
