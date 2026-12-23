import * as React from 'react';
import { Icon } from '../icons/Icon';
import { tr } from '../i18n';
import { cx, useMedia, resizeObserver } from './util';
import { includeIcons } from '../icons/store';
import phArrowRight from '../icons/ph/arrow-right';

includeIcons(phArrowRight);

/** A box that may be wider than its container: whether it overflows, whether more is to the right, and whether the
 *  person has scrolled yet. Used by LayerGraph and DataTable for the right-edge fade; LayerGraph also
 *  shows the 「左右滑動」 hint (DataTable names the columns instead: ColumnsBeside). */
export function useScrollHint<E extends HTMLElement = HTMLDivElement>() {
  const ref = React.useRef<E>(null);
  const [more, setMore] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [overflows, setOverflows] = React.useState(false);
  const measure = React.useCallback(() => {
    const el = ref.current;
    // Hidden (width 0): whether it overflows is not known, so the last answer stays and the hint keeps its line.
    if (!el || el.clientWidth === 0) return;
    // Only a box that scrolls sideways can have more to the right: with overflow visible (DataTable's phone cards)
    // scrollWidth still counts content past the edge, which drew a fade and 「左右滑動」 where nothing scrolls.
    const ox = getComputedStyle(el).overflowX;
    const wide = ox !== 'visible' && ox !== 'clip' && el.scrollWidth > el.clientWidth + 1;
    setOverflows(wide);
    setMore(wide && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const ro = resizeObserver(measure);
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    // Content that changes without resizing the box (a column hidden, rows replaced, text measured again) and web
    // fonts that load late change the scroll width too: measured again after each.
    let raf = 0;
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    const mo = new MutationObserver(later);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    document.fonts?.ready.then(later).catch(() => {});
    return () => {
      ro?.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [measure]);
  const onScroll = React.useCallback(() => {
    const el = ref.current;
    // Only a sideways scroll counts: a table also scrolls down.
    if (el && el.scrollLeft > 0) setScrolled(true);
    measure();
  }, [measure]);
  return { ref, more, overflows, scrolled, onScroll, measure };
}

/** 「→ 左右滑動」 (touch) or 「→ 向右捲動」 (mouse, trackpad) under the box, right-aligned. Hidden after the first sideways
 *  scroll but keeps its line, so nothing below jumps. */
export function ScrollHint({ show, done }: { show: boolean; done: boolean }) {
  const touch = useMedia('(pointer: coarse)');
  return show ? (
    <span className={cx('ui-scroll-hint', done && 'is-done')} aria-hidden="true">
      <Icon name="arrow-right" size={14} />
      {touch ? tr('左右滑動') : tr('向右捲動')}
    </span>
  ) : null;
}
