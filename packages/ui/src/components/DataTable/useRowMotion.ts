import * as React from 'react';
import { reduced } from '../../internal/util';
import { get } from './columns';
import { idOf } from './rows';
import type { DataTableColumn, Row } from './types';

const MOVE = { dur: 320, stagger: 25, ease: 'cubic-bezier(.2,.8,.2,1)' };

interface Snapshot {
  kind: 'sort' | 'next' | 'prev';
  rows: Record<string, { top: number; bg: string; node: HTMLElement }>;
  order: string[];
}

type BodyRef = React.RefObject<HTMLDivElement | null>;

// holdOrder: a value that changed in a row already shown flashes (is-changed, 1.6 s), so new results are seen
// without the rows moving.
export function useChangedFlash<R extends Row>(bodyRef: BodyRef, rows: R[], memoCols: DataTableColumn<R>[], holdOrder: boolean | undefined): void {
  const lastVals = React.useRef<Map<string, unknown[]> | null>(null);
  React.useLayoutEffect(() => {
    if (!holdOrder) {
      lastVals.current = null;
      return;
    }
    const prev = lastVals.current;
    const next = new Map<string, unknown[]>();
    for (const x of rows.map((r, i) => ({ r, i })))
      next.set(
        idOf(x),
        memoCols.map((c) => get(x.r, c.key)),
      );
    lastVals.current = next;
    const body = bodyRef.current;
    if (!prev || !body) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const [id, vals] of next) {
      const old = prev.get(id);
      if (!old) continue;
      memoCols.forEach((c, k) => {
        if (Object.is(old[k], vals[k])) return;
        const el = body.querySelector<HTMLElement>(`[data-rid="${CSS.escape(id)}"] > [data-col="${CSS.escape(c.key)}"]`);
        if (!el) return;
        el.classList.remove('is-changed');
        void el.offsetWidth;
        el.classList.add('is-changed');
        timers.push(setTimeout(() => el.classList.remove('is-changed'), 1600));
      });
    }
    // Timers are not cleared on the next change: a cell changed again restarts its own flash above.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- compared when the rows change
  }, [rows]);
}

/** The shown rows move to their new places after a sort, a filter or a page change: call the function it returns just
 *  before changing the state. */
export function useRowMotion(bodyRef: BodyRef, rowEls: React.RefObject<Record<string, HTMLDivElement | null>>, visIds: string[]) {
  const snap = React.useRef<Snapshot | null>(null);
  // Remember where every row is; the layout effect then animates from there (FLIP).
  const capture = (kind: Snapshot['kind']) => {
    const body = bodyRef.current;
    if (!body) return;
    const top0 = body.getBoundingClientRect().top;
    const snapRows: Snapshot['rows'] = {};
    const order: string[] = [];
    for (const id of visIds) {
      const el = rowEls.current[id];
      if (!el) continue;
      snapRows[id] = { top: el.getBoundingClientRect().top - top0, bg: getComputedStyle(el).backgroundColor, node: el };
      order.push(id);
    }
    snap.current = { kind, rows: snapRows, order };
  };
  React.useLayoutEffect(() => {
    const sn = snap.current;
    snap.current = null;
    const body = bodyRef.current;
    if (!sn || !body || reduced() || typeof Element.prototype.animate !== 'function') return;
    const top0 = body.getBoundingClientRect().top;
    const n = Math.max(sn.order.length, visIds.length);
    let k = 0;
    let rh = 48;
    visIds.forEach((id, i) => {
      const el = rowEls.current[id];
      if (!el) return;
      const r = el.getBoundingClientRect();
      rh = r.height || rh;
      const old = sn.rows[id];
      const timing = { duration: MOVE.dur, delay: i * MOVE.stagger, easing: MOVE.ease, fill: 'backwards' as const };
      if (old) {
        const from = old.top - (r.top - top0);
        el.animate(
          [
            { transform: `translateY(${from}px)`, backgroundColor: old.bg },
            { transform: 'none', backgroundColor: getComputedStyle(el).backgroundColor },
          ],
          timing,
        );
      } else {
        const off = sn.kind === 'next' ? n : sn.kind === 'prev' ? -n : n + k - i;
        k++;
        el.animate(
          [
            { transform: `translateY(${off * rh}px)`, opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          timing,
        );
      }
    });
    // Rows that left the page: animate a copy out.
    sn.order.forEach((id, j) => {
      if (visIds.includes(id)) return;
      const o = sn.rows[id];
      const ghost = o.node.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('data-rid');
      ghost.setAttribute('aria-hidden', 'true');
      // A picture of the leaving row only: nothing in it takes focus or repeats an id of the live table.
      ghost.inert = true;
      for (const el of ghost.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')) el.tabIndex = -1;
      for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>('[id]')]) el.removeAttribute('id');
      ghost.classList.add('ui-dt-ghost');
      ghost.style.top = o.top + 'px';
      ghost.style.backgroundColor = o.bg;
      body.appendChild(ghost);
      const to = sn.kind === 'next' ? -n : sn.kind === 'prev' ? n : n + 1 - j;
      // Clipped to the table body while copies leave (is-leaving): they never draw below the table or its Card.
      body.classList.add('is-leaving');
      ghost.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: `translateY(${to * rh}px)`, opacity: 0 },
        ],
        { duration: MOVE.dur, easing: MOVE.ease, fill: 'forwards' },
      ).onfinish = () => {
        ghost.remove();
        if (!body.querySelector(':scope > .ui-dt-ghost')) body.classList.remove('is-leaving');
      };
    });
  });
  return capture;
}
