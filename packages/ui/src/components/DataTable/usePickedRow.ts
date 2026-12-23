import * as React from 'react';

/** The box when the rows scroll in it; null for cards, which scroll with the page. */
const boxOf = (ref: React.RefObject<HTMLElement | null>) => {
  const box = ref.current;
  return box && getComputedStyle(box).overflowY !== 'visible' ? box : null;
};
/** Where the rows start in the box, under the column headings (px on the page). */
const topOf = (box: HTMLElement) => box.getBoundingClientRect().top + box.clientTop + (box.querySelector<HTMLElement>('.ui-dt-head')?.offsetHeight ?? 0);

/** Scrolls the table's own box to the selected row, once for each new value: never the page, and the focus stays.
 *  Returns a function to call before a group folds or opens: a heading held at the top (its rows scrolled past) would
 *  otherwise go out of view with them. */
export function usePickedRow(scrollRef: React.RefObject<HTMLElement | null>, value: string | null | undefined, visIds: string[]) {
  const seen = React.useRef<string | null>(null);
  const there = value != null && visIds.includes(value);
  React.useLayoutEffect(() => {
    if (value == null) seen.current = null;
    if (!there || seen.current === value) return;
    seen.current = value;
    const box = boxOf(scrollRef);
    const row = box?.querySelector<HTMLElement>(`[data-rid="${CSS.escape(value)}"]`);
    if (!box || !row) return;
    const r = row.getBoundingClientRect();
    // A group's heading covers the top of the box too.
    const top = topOf(box) + (row.closest('.ui-dt-group')?.querySelector<HTMLElement>('.ui-dt-grouphead')?.offsetHeight ?? 0);
    const bottom = box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
    if (r.top < top) box.scrollTop -= top - r.top;
    else if (r.bottom > bottom) box.scrollTop += Math.min(r.bottom - bottom, r.top - top);
  }, [value, there, scrollRef]);

  const pressed = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    const group = pressed.current;
    pressed.current = null;
    if (!group?.isConnected) return;
    const box = boxOf(scrollRef);
    if (!box) {
      // Cards: the page scrolls. Only when the heading went above the screen.
      if (group.getBoundingClientRect().top < 0) group.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    const over = topOf(box) - group.getBoundingClientRect().top;
    if (over > 0) box.scrollTop -= over;
  });
  return (group: HTMLElement | null) => {
    pressed.current = group;
  };
}
