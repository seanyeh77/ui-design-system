import * as React from 'react';
import { watchSize } from '../../internal/util';

/** Where the bar stands, in window px: the scrolling area's top, left and width, and the header's own side padding. */
export interface BarPlace {
  top: number;
  left: number;
  width: number;
  start: number;
  end: number;
}

/** The nearest element that scrolls up and down, or null for the window. */
function scrollerOf(el: Element): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return null;
}

/** The place of PageHeader's bar once its actions have scrolled out at the top, else null. While it shows, the
 *  scrolling area knows its height: a focused field stops under it (scroll-padding) and so does a held Section header. */
export function useBar(actions: React.RefObject<HTMLElement | null>, on: boolean): BarPlace | null {
  const [place, setPlace] = React.useState<BarPlace | null>(null);
  React.useEffect(() => {
    const el = actions.current;
    const header = el?.parentElement;
    if (!on || !el || !header || typeof IntersectionObserver !== 'function') return;
    const scroller = scrollerOf(el);
    const area = scroller ?? document.documentElement;
    let shown = false;
    const measure = () => {
      if (!shown) return;
      const a = scroller ? scroller.getBoundingClientRect() : { top: 0, left: 0 };
      const h = header.getBoundingClientRect();
      const left = a.left + (scroller?.clientLeft ?? 0);
      const next = { top: a.top, left, width: area.clientWidth, start: h.left - left, end: left + area.clientWidth - h.right };
      setPlace((p) => (p && (Object.keys(next) as (keyof BarPlace)[]).every((k) => p[k] === next[k]) ? p : next));
    };
    const show = (next: boolean) => {
      if (next === shown) return;
      shown = next;
      area.classList.toggle('ui-has-pagehead-bar', next);
      if (next) return measure();
      // The focused button leaves with the bar: focus goes to the same button in the header.
      const bar = header.querySelector('.ui-pagehead-bar');
      const from = bar ? [...bar.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement) : -1;
      if (from >= 0) el.querySelectorAll('button')[from]?.focus({ preventScroll: true });
      setPlace(null);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        // Hidden (a closed tab): nothing to stand for.
        if (!e.boundingClientRect.width) return show(false);
        show(!e.isIntersecting && e.boundingClientRect.bottom <= (e.rootBounds?.top ?? 0));
      },
      { root: scroller },
    );
    io.observe(el);
    const stop = watchSize(area, measure, [header]);
    return () => {
      io.disconnect();
      stop();
      area.classList.remove('ui-has-pagehead-bar');
    };
  }, [actions, on]);
  return on ? place : null;
}
