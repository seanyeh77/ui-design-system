import * as React from 'react';
import { announce } from '../../announce';
import { tr } from '../../i18n';
import { includeIcons } from '../../icons/store';
import phCaretLeft from '../../icons/ph/caret-left';
import phCaretRight from '../../icons/ph/caret-right';
import { cssZoom, cx, watchSize } from '../../internal/util';
import { IconButton } from '../IconButton/IconButton';
import type { DataTableColumn, Row } from './types';

includeIcons(phCaretLeft, phCaretRight);

type Side = 'left' | 'right';
/** The keys not fully shown on each side, and whether the right edge runs through a column. */
type Beside = Record<Side, string[]> & { cut: boolean };
const NONE: Beside = { left: [], right: [], cut: false };
const same = (a: string[], b: string[]) => a.length === b.length && a.every((k, i) => k === b[i]);

/** The box's visible part (screen px): from the end of the sticky first column, or the box's left edge, to its right. */
function view(box: HTMLElement, sticky: boolean) {
  const zoom = cssZoom(box);
  const heads = [...box.querySelectorAll<HTMLElement>('.ui-dt-head > [data-col]')];
  const start = box.getBoundingClientRect().left + box.clientLeft * zoom;
  return {
    zoom,
    heads: sticky ? heads.slice(1) : heads,
    from: sticky && heads[0] ? heads[0].getBoundingClientRect().right : start,
    to: start + box.clientWidth * zoom,
  };
}

/** Under a table that scrolls sideways: which columns are not fully shown on each side, and a button that brings the
 *  next one in. It stays while the table overflows, so nothing below moves; nothing is drawn while every column fits. */
export function ColumnsBeside<R extends Row>({
  box,
  cols,
  sticky,
  onCut,
}: {
  box: React.RefObject<HTMLElement | null>;
  /** The shown columns, in order. */
  cols: DataTableColumn<R>[];
  sticky: boolean;
  /** Told the columns not fully in view, except one wider than the box, which never is. */
  onCut: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const [beside, setBeside] = React.useState(NONE);
  const btns = React.useRef<Partial<Record<Side, HTMLButtonElement | null>>>({});
  const pressed = React.useRef<Side | null>(null);
  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      // Hidden (width 0): the last answer stays.
      if (el.clientWidth === 0) return;
      const { heads, from, to } = view(el, sticky);
      const next: Beside = { left: [], right: [], cut: false };
      const part: string[] = [];
      for (const th of heads) {
        const r = th.getBoundingClientRect();
        const key = th.dataset.col as string;
        // A column wider than the box can be cut on both sides.
        if (r.left < from - 1) next.left.push(key);
        if ((r.left < from - 1 || r.right > to + 1) && r.width <= to - from + 1) part.push(key);
        if (r.right > to + 1) {
          next.right.push(key);
          if (r.left < to - 1) next.cut = true;
        }
      }
      onCut((o) => (same(o, part) ? o : part));
      setBeside((b) => (b.cut === next.cut && same(b.left, next.left) && same(b.right, next.right) ? b : next));
    };
    el.addEventListener('scroll', read, { passive: true });
    // Each heading too: a dragged border can change the columns while the table stays as wide.
    const stop = watchSize(el, read, el.querySelectorAll('.ui-dt-table, .ui-dt-head > [data-col]'));
    return () => {
      el.removeEventListener('scroll', read);
      stop();
    };
  }, [box, sticky, cols, onCut]);

  const textOf = (side: Side) => {
    const names = beside[side].flatMap((k) => {
      const c = cols.find((x) => x.key === k);
      return c ? [c.unit ? `${c.label} ${c.unit}` : c.label] : [];
    });
    if (!names.length) return '';
    const list = names.length > 3 ? tr('{list} 等', { list: names.slice(0, 2).join(tr('、')) }) : names.join(tr('、'));
    return side === 'left' ? tr('左邊還有 {n} 欄：{list}', { n: names.length, list }) : tr('右邊還有 {n} 欄：{list}', { n: names.length, list });
  };
  const text = [textOf('left'), textOf('right')].filter(Boolean).join(tr('；'));
  // At the end the button pressed goes: the focus moves to the other one. Only a press is announced: the table's cells
  // are all there for screen readers, so scrolling says nothing.
  React.useLayoutEffect(() => {
    const side = pressed.current;
    pressed.current = null;
    if (!side) return;
    if (text) announce(text);
    if (!beside[side].length) btns.current[side === 'left' ? 'right' : 'left']?.focus({ preventScroll: true });
  }, [beside, text]);

  const go = (side: Side) => {
    const el = box.current;
    if (!el) return;
    const { zoom, heads, from, to } = view(el, sticky);
    const keys = beside[side];
    const next = heads.find((th) => th.dataset.col === (side === 'left' ? keys[keys.length - 1] : keys[0]))?.getBoundingClientRect();
    if (!next) return;
    pressed.current = side;
    // A column wider than the box is read a box at a time.
    const by = Math.min(side === 'left' ? from - next.left : next.right - to, to - from) / zoom;
    el.scrollBy({ left: side === 'left' ? -Math.ceil(by) : Math.ceil(by) });
  };
  const button = (side: Side) => (
    <IconButton
      ref={(el: HTMLButtonElement | null) => {
        btns.current[side] = el;
      }}
      variant="quiet"
      icon={side === 'left' ? 'caret-left' : 'caret-right'}
      label={side === 'left' ? tr('往左看') : tr('往右看')}
      // Its place stays, so a click too many at the end does not press the other button.
      style={beside[side].length ? undefined : { visibility: 'hidden' }}
      onClick={() => go(side)}
    />
  );
  if (!text) return null;
  return (
    <div className={cx('ui-dt-beside', !beside.cut && 'is-whole')}>
      <span className="ui-dt-beside-text">{text}</span>
      {button('left')}
      {button('right')}
    </div>
  );
}
