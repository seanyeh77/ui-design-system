import * as React from 'react';
import { watchSize } from './util';

// Toasts keep clear of an open drawer: beside it where a toast fits there, else above its footer. The drawer opened last
// decides. Toast.css reads the two lengths from the root element.
let rooms: { beside: number; above: number }[] = [];
const write = () => {
  const r = rooms[rooms.length - 1];
  const st = document.documentElement.style;
  for (const [name, v] of [
    ['--ui-toast-beside', r?.beside],
    ['--ui-toast-above', r?.above],
  ] as const) {
    if (v) st.setProperty(name, `${v}px`);
    else st.removeProperty(name);
  }
};
/** px a toast needs beside the drawer: a readable line, the action, × and the space at both sides. */
const LEAST = 360;

/** Rendered inside a drawer: while it is open, toasts do not cover it. */
export function ToastRoom({ side }: { side: 'left' | 'right' }) {
  const mark = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const drawer = mark.current?.closest<HTMLElement>('.ui-drawer');
    const body = drawer?.querySelector<HTMLElement>('.ui-drawer-body');
    if (!drawer || !body) return;
    const room = { beside: 0, above: 0 };
    rooms = [...rooms, room];
    const read = () => {
      const fits = innerWidth - drawer.offsetWidth >= LEAST;
      // At the left edge a drawer is out of the way of the corner the toasts are in.
      room.beside = fits && side === 'right' ? drawer.offsetWidth : 0;
      room.above = fits ? 0 : (drawer.querySelector<HTMLElement>('.ui-drawer-foot')?.offsetHeight ?? 0);
      write();
    };
    // The body too: it gets shorter when the footer grows (the unsaved-changes question).
    const stop = watchSize(drawer, read, [body]);
    addEventListener('resize', read);
    return () => {
      stop();
      removeEventListener('resize', read);
      rooms = rooms.filter((r) => r !== room);
      write();
    };
  }, [side]);
  return React.createElement('span', { ref: mark, hidden: true });
}
