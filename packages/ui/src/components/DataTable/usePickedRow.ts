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
    const head = pressed.current;
    pressed.current = null;
    if (head?.isConnected) toHead(scrollRef, head);
  });
  return (head: HTMLElement | null) => {
    pressed.current = head;
  };
}

/** Scrolls back to a heading whose own place is above what is seen: held at the top, it may be under the next one. */
export function toHead(scrollRef: React.RefObject<HTMLElement | null>, head: HTMLElement) {
  const box = boxOf(scrollRef);
  // Its own place, not where it is held.
  head.style.position = 'static';
  const { top } = head.getBoundingClientRect();
  // Cards: the page scrolls. Only when the heading went above the screen.
  if (!box && top < 0) head.scrollIntoView?.({ block: 'nearest' });
  head.style.position = '';
  if (box && top < topOf(box)) box.scrollTop -= topOf(box) - top;
}
