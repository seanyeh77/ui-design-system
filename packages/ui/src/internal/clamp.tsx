import * as React from 'react';
import { Icon } from '../icons/Icon';
import { includeIcons } from '../icons/store';
import phCaretDown from '../icons/ph/caret-down';
import { tr } from '../i18n';
import { cx, watchSize } from './util';

includeIcons(phCaretDown);

/** True inside an open Section's content: long Markdown there starts shortened. */
export const InSection = React.createContext(false);

/** What to cut: the height to keep in px, and what the button says. null: all of it fits. */
export type Cut = { height: number; label: string } | null;

/** Long content that starts shortened, with one button that shows the rest in place. All of it stays in the page: the
 *  browser's find and Tab reach the hidden part and open it. `measure` gets the element at its full height. */
export function Clamp({ measure, fade, children }: { measure: (el: HTMLElement) => Cut; fade?: boolean; children: React.ReactNode }) {
  const id = React.useId();
  const box = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<HTMLDivElement>(null);
  const fn = React.useRef(measure);
  const [cut, setCut] = React.useState<Cut>(null);
  const [open, setOpen] = React.useState(false);
  const read = React.useCallback(() => {
    const el = inner.current;
    if (!el) return;
    const next = fn.current(el);
    setCut((c) => (c?.height === next?.height && c?.label === next?.label ? c : next));
  }, []);
  // Every render: the content may have changed without changing its height.
  React.useLayoutEffect(() => {
    fn.current = measure;
    if (inner.current?.clientWidth) read();
  });
  React.useLayoutEffect(() => (inner.current ? watchSize(inner.current, read) : undefined), [read]);
  const closed = !!cut && !open;
  return (
    <>
      <div
        ref={box}
        id={id}
        className={cx('ui-clamp', closed && 'is-closed', closed && fade && 'is-faded')}
        style={closed ? { maxHeight: cut.height } : undefined}
        // Find in page scrolls the cut box to the match: show everything instead.
        onScroll={(e) => {
          if (!closed || e.target !== box.current || !box.current.scrollTop) return;
          box.current.scrollTop = 0;
          setOpen(true);
        }}
        onFocus={(e) => {
          const b = box.current;
          if (closed && b && e.target.getBoundingClientRect().bottom > b.getBoundingClientRect().top + cut.height + 1) setOpen(true);
        }}
      >
        <div ref={inner} className="ui-clamp-in">
          {children}
        </div>
      </div>
      {cut ? (
        <button type="button" className={cx('ui-clamp-btn', open && 'is-open')} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? tr('清單::收合') : cut.label}
          <Icon name="caret-down" size={16} />
        </button>
      ) : null}
    </>
  );
}
