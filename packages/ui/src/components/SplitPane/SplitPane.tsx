import * as React from 'react';
import { tr } from '../../i18n';
import { cssZoom, cx, useWidth } from '../../internal/util';
import { useStored } from '../../internal/stored';
import { devWarn } from '../../internal/dev';
import { announce } from '../../announce';
import { nextPreset, useDivider } from '../../internal/divider';

export interface SplitPaneProps {
  /** The main area, on the left. */
  a: React.ReactNode;
  /** The side panel, on the right; its width is what the divider changes. */
  b: React.ReactNode;
  /** px. The side panel's width at first and after a double-click on the divider. Default 420. */
  defaultB?: number;
  /** px. The main area never gets narrower than this. Default 360. */
  minA?: number;
  /** px. The side panel never gets narrower than this. Default 280. */
  minB?: number;
  /** Remembers the side panel's width in localStorage under this name. Without it the width lasts until the page reloads. */
  storageKey?: string;
  /** Names the divider for screen readers. Default 「調整面板寬度」. */
  label?: string;
  /** After every change, with the side panel's new width in px. */
  onResize?: (b: number) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Width of the divider between the two areas, in px; a 48 px hit area is drawn over it. */
const HANDLE = 16;
/** Narrower than this (px, the component's own width), the two areas stack and the divider goes away. */
const STACK = 960;

const parseWidth = (raw: string): number => {
  const v = Number(raw);
  if (!(Number.isFinite(v) && v > 0)) throw new Error('not a width');
  return v;
};

/** A main area and a side panel with a divider between them that can be dragged, moved with the arrow keys, stepped
 *  through preset widths with a click (narrowest, default, 1.5 times the default) and reset with a double-click or Enter. Under 960 px (its own width) the two stack, side panel below, without the divider. */
export function SplitPane({ a, b, defaultB = 420, minA = 360, minB = 280, storageKey, label, onResize, className }: SplitPaneProps) {
  devWarn(defaultB < minB, 'SplitPane', `defaultB (${defaultB} px) is under minB (${minB} px): the panel starts at ${minB} px. Raise defaultB or lower minB.`);
  const root = React.useRef<HTMLDivElement>(null);
  const width = useWidth(root);
  // The width the reader chose, remembered under storageKey; while dragging, the width under the pointer. The grid
  // columns are set only once the component has measured itself, so the server's render and the first one in the
  // browser match.
  const [stored, setStored] = useStored<number | null>(storageKey ? 'ui-split:' + storageKey : undefined, parseWidth, null);
  const [live, setLive] = React.useState<number | null>(null);
  const side = live ?? stored ?? defaultB;
  const id = React.useId();
  const stacked = width > 0 && width < STACK;
  // The side panel's width as it can be now: both areas keep their minimum.
  const maxB = Math.max(minB, width - HANDLE - minA);
  const shown = Math.round(Math.min(maxB, Math.max(minB, side)));
  const valueA = Math.max(0, width - HANDLE - shown);
  // The width after the last move of a drag, for the release that stores it (the render with it may not have happened yet).
  const latest = React.useRef<number | null>(null);
  const set = (v: number, live = false) => {
    const next = Math.round(Math.min(maxB, Math.max(minB, v)));
    latest.current = live ? next : null;
    setLive(latest.current);
    if (!live) setStored(next);
    onResize?.(next);
    return next;
  };
  // The size is the panel's width, the aria value the main area's: Home makes the main area as narrow as it goes.
  const divider = useDivider({
    axis: 'x',
    grow: -1,
    size: () => shown,
    onSize: set,
    // The middle of the divider under the pointer.
    sizeAt: (e) => (root.current ? (root.current.getBoundingClientRect().right - e.clientX) / cssZoom(root.current) - HANDLE / 2 : shown),
    // A click without dragging (WCAG 2.5.7): the next preset width of the panel, announced.
    onClick: () => announce(tr('面板 {n} px', { n: set(nextPreset(shown, [minB, defaultB, defaultB * 1.5])) })),
    onReset: () => set(defaultB),
    onDragging: (on) => {
      if (on || latest.current == null) return;
      setStored(latest.current);
      setLive(null);
      latest.current = null;
    },
    ends: { home: maxB, end: minB },
  });
  return (
    <div
      ref={root}
      className={cx('ui-split', stacked && 'is-stacked', divider.dragging && 'is-dragging', className)}
      style={stacked || !width ? undefined : { gridTemplateColumns: `minmax(0, 1fr) ${HANDLE}px ${shown}px` }}
    >
      <div className="ui-split-a">{a}</div>
      {stacked ? null : (
        <div
          {...divider.props}
          onPointerDown={(e) => {
            divider.props.onPointerDown(e);
            if (e.button === 0) e.currentTarget.focus({ preventScroll: true });
          }}
          aria-label={label || tr('調整面板寬度')}
          aria-controls={id}
          aria-valuenow={valueA}
          aria-valuemin={minA}
          aria-valuemax={Math.max(minA, width - HANDLE - minB)}
          aria-valuetext={tr('主要區域 {a} px，面板 {b} px', { a: valueA, b: shown })}
          aria-description={tr('拖曳或按左右方向鍵調整；按一下切換預設寬度，按兩下或 Enter 還原')}
          className="ui-split-handle"
        >
          {/* GB: a small handle in the middle of the line, so the divider reads as something to drag. */}
          <span className="ui-split-grip" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      )}
      <div id={id} className="ui-split-b">
        {b}
      </div>
    </div>
  );
}
