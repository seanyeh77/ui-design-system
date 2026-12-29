import * as React from 'react';
import { Tooltip as Base } from '@base-ui/react/tooltip';

export interface TooltipProps {
  /** Short text, also announced as the trigger's description. Never the only place important information lives. */
  label: string;
  /** Preferred side; flips when there is no room. 'right' for controls at a sidebar's edge. Default 'top'. */
  side?: 'top' | 'bottom' | 'right';
  /** One focusable element that accepts a ref (a button, IconButton, Button, a link). */
  children: React.ReactElement;
  /** false: the label only repeats the trigger's own name (an IconButton's aria-label), so it is not added as its description. Default true. */
  describe?: boolean;
  /** Long text (a cut-off table cell): wraps at 360 px in regular weight instead of one bold line. */
  wrap?: boolean;
  /** A tap on a touch screen shows it too: for cut-off text that does nothing itself, never for a button or a link. Default false. */
  tap?: boolean;
  /** Turns it off without unmounting the trigger, e.g. while a cell's text still fits. */
  disabled?: boolean;
}

// The Tooltips open right now: opening one closes the others, so moving fast (Tab through a table) never stacks them.
const openNow = new Set<() => void>();

/** Dark label above the element (below when there is no room), with an arrow. Appears at once on hover and focus. */
export function Tooltip({ label, side = 'top', describe = true, wrap = false, tap = false, disabled = false, children }: TooltipProps) {
  // Base UI tooltips are visual only; a hidden copy gives screen readers the description.
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const tapped = React.useRef(false);
  const close = React.useCallback(() => {
    tapped.current = false;
    setOpen(false);
  }, []);
  const shown = open && !disabled;
  // A tap elsewhere or any scroll closes it: on a touch screen the trigger keeps focus after a tap, so focus alone
  // would leave the Tooltip over the next row.
  React.useEffect(() => {
    if (!shown) return;
    const away = (e: Event) => {
      const t = e.target;
      if (!(t instanceof Element) || !t.closest(`[data-ui-tip="${id}"]`)) close();
    };
    document.addEventListener('pointerdown', away, true);
    // Tab to something out of view scrolls it into view, and that scroll event comes a frame after the focus opened
    // this: it must not close it, so scrolls count from the second frame on.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => document.addEventListener('scroll', close, true));
    });
    return () => {
      document.removeEventListener('pointerdown', away, true);
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', close, true);
    };
  }, [shown, close, id]);
  React.useEffect(() => {
    if (!shown) return;
    for (const other of openNow) if (other !== close) other();
    openNow.add(close);
    return () => {
      openNow.delete(close);
    };
  }, [shown, close]);
  // Base UI opens on hover (a mouse only) and keyboard focus. On click, after its own close on pointerdown. The browser
  // sends mouse events after a tap too: the mouseleave among them must not close what the tap opened.
  const onTap = (e: React.MouseEvent) => {
    if ((e.nativeEvent as PointerEvent).pointerType !== 'touch') return;
    tapped.current = true;
    setOpen(true);
  };
  const onOpenChange = (next: boolean, details: Base.Root.ChangeEventDetails) => {
    if (!next && tapped.current && details.reason === 'trigger-hover') return;
    tapped.current = false;
    setOpen(next);
  };
  return (
    <Base.Root disabled={disabled} open={shown} onOpenChange={onOpenChange}>
      <Base.Trigger
        delay={0}
        render={children}
        aria-describedby={describe && !disabled ? id : undefined}
        onBlur={close}
        onClick={tap ? onTap : undefined}
        data-ui-tip={id}
      />
      {describe && !disabled ? (
        <span id={id} hidden>
          {label}
        </span>
      ) : null}
      <Base.Portal>
        <Base.Positioner side={side} sideOffset={8} className="ui-tooltip-positioner">
          <Base.Popup className={wrap ? 'ui-tooltip is-wrap' : 'ui-tooltip'}>
            {label}
            <Base.Arrow className="ui-tooltip-arrow" />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
