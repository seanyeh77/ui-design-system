import * as React from 'react';
import { Popover } from '@base-ui/react/popover';
import { Tooltip } from '../components/Tooltip/Tooltip';
import { baseReason, type OpenChangeReason } from './open';

export interface FloatingPanelProps {
  open: boolean;
  onOpenChange: (open: boolean, reason?: OpenChangeReason) => void;
  /** The element that opens the panel; it must accept a ref (a native element or a component that passes ref on). Leave
   *  it out for a panel opened only from code (a key): it stands at `anchor`. */
  trigger?: React.ReactElement;
  /** What an icon-only trigger does, in a Tooltip (its accessible name is its own aria-label). */
  tooltip?: string;
  side?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  /** Class of the panel (it carries the look: .ui-datepop, .ui-noti …). */
  className?: string;
  /** Accessible name of the panel. */
  'aria-label'?: string;
  /** Position against this element instead of the trigger (e.g. the whole field around a calendar button). */
  anchor?: React.RefObject<Element | null>;
  /** Open on hover as well as on press. */
  openOnHover?: boolean;
  /** Keeps the panel inside this element (shifting it sideways, then flipping), not just inside the window: a menu of
   *  a table stays over the table instead of covering the panel beside it. */
  boundary?: React.RefObject<Element | null>;
  /** Hover delay before opening, in ms (with openOnHover). Default 0. */
  delay?: number;
  /** Id of the panel, for aria-describedby on the trigger. */
  id?: string;
  /** Move focus into the panel when it opens: true (the first focusable element), false, or a CSS selector of the
   *  element to focus inside the panel (the first focusable element when none matches). Default true. */
  focusOnOpen?: boolean | string;
  /** false: closing leaves the focus alone, for a panel whose choice moves it elsewhere. Default true (the trigger). */
  returnFocus?: boolean | (() => boolean);
  children: React.ReactNode;
}

/** A positioned panel next to its trigger: flips when there is no room, closes on Esc and outside press, returns focus. */
export function FloatingPanel({
  open,
  onOpenChange,
  trigger,
  tooltip,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  className,
  openOnHover,
  anchor,
  boundary,
  delay = 0,
  id,
  focusOnOpen = true,
  returnFocus = true,
  children,
  ...aria
}: FloatingPanelProps) {
  const within = boundary?.current ?? undefined;
  const popup = React.useRef<HTMLDivElement>(null);
  const button = trigger ? <Popover.Trigger render={trigger} openOnHover={openOnHover} delay={delay} closeDelay={150} /> : null;
  const initialFocus =
    focusOnOpen === false ? false : typeof focusOnOpen === 'string' ? () => popup.current?.querySelector<HTMLElement>(focusOnOpen) ?? true : undefined;
  return (
    <Popover.Root open={open} onOpenChange={(next, details) => onOpenChange(next, baseReason(details?.reason))}>
      {button && tooltip ? (
        <Tooltip label={tooltip} describe={false} disabled={open}>
          {button}
        </Tooltip>
      ) : (
        button
      )}
      <Popover.Portal>
        {/* Fixed, and no taller than the room left (floating.css): a tall panel scrolls inside itself instead of making the
            document taller than the window (AppShell scrolls its own main area). */}
        <Popover.Positioner
          className="ui-float is-panel"
          positionMethod="fixed"
          side={side}
          align={align}
          sideOffset={sideOffset}
          anchor={anchor}
          collisionBoundary={within}
          collisionPadding={within ? 0 : undefined}
          // Inside a boundary: slid sideways until it fits, rather than swapping its alignment.
          collisionAvoidance={within ? { side: 'flip', align: 'shift' } : undefined}
        >
          <Popover.Popup
            ref={popup}
            id={id}
            className={className}
            aria-label={aria['aria-label']}
            initialFocus={initialFocus}
            finalFocus={typeof returnFocus === 'function' ? () => returnFocus() : returnFocus ? undefined : false}
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
