import * as React from 'react';
import { cssZoom, resizeObserver } from '../../internal/util';

// What the main column and long columns ask for before the room left is shared (px): their content on one line, up
// to these. They get it only while every column fits; otherwise they share what is left and long text is cut.
const MAIN_WANT_MAX = 320;
const LONG_WANT_MAX = 512;
// The summary tabs, the search field (at least this wide, px) and the buttons share one row when all fit.
const SEARCH_MIN = 240;
const TOOL_GAP = 8;

/** The width of what an element holds (its text and children, not absolutely placed parts such as the column border).
 *  Null where text cannot be measured (jsdom has no Range#getBoundingClientRect): the column keeps its default width. */
function contentWidth(el: Element): number | null {
  let left = Infinity;
  let right = -Infinity;
  const range = document.createRange();
  if (typeof range.getBoundingClientRect !== 'function') return null;
  for (const n of el.childNodes) {
    let r: DOMRect | null = null;
    if (n instanceof HTMLElement) {
      if (n.classList.contains('ui-col-resize') || getComputedStyle(n).position === 'absolute') continue;
      r = n.getBoundingClientRect();
    } else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
      range.selectNodeContents(n);
      r = range.getBoundingClientRect();
    }
    if (r && r.width) {
      left = Math.min(left, r.left);
      right = Math.max(right, r.right);
    }
  }
  return right > left ? (right - left) / cssZoom(el) : 0;
}

/** The least width of a heading (px): its name, its heading check (with the 12 px before it) and its padding. */
export function headLeast(th: HTMLElement): number {
  const name = th.querySelector<HTMLElement>(':scope > :first-child:not(.ui-dt-headcheck)');
  if (!name) return 0;
  const check = th.querySelector<HTMLElement>(':scope > .ui-dt-headcheck');
  const st = getComputedStyle(th);
  const pad = (parseFloat(st.paddingLeft) || 0) + (parseFloat(st.paddingRight) || 0) + (parseFloat(st.borderRightWidth) || 0);
  return Math.ceil(name.getBoundingClientRect().width + (check ? check.getBoundingClientRect().width : 0) + pad);
}

export interface Measured {
  fit: Record<string, number>;
  clipped: boolean | null;
  want: Record<string, number>;
  roomy: boolean;
  actsW: number | null;
  onerow: boolean;
  /** The least width of each hugging column's heading (name, heading check, padding), read unclipped. */
  heads: Record<string, number>;
}
const UNMEASURED: Measured = { fit: {}, clipped: null, want: {}, roomy: false, actsW: null, onerow: false, heads: {} };

/** What the drawn table says about its columns: how wide each one's content is, whether they all fit, whether long
 *  text is cut, and how much room the row actions and the toolbar take. Read in layout effects, before paint. */
export function useMeasured({
  rootRef,
  narrow,
  resetKey,
  resetting,
  contentKey,
  rows,
  widths,
  dragging,
}: {
  rootRef: React.RefObject<HTMLElement | null>;
  /** Drawn as cards: nothing to measure. */
  narrow: boolean;
  resetKey: string | number | undefined;
  /** This render is replaced by one with the new resetKey: the widths start again. */
  resetting: boolean;
  /** Which rows and columns are drawn: a new one is measured again. */
  contentKey: string;
  rows: readonly unknown[];
  /** The widths dragged in the page's table: they decide which long cells are cut. */
  widths: Record<string, number> | null;
  /** A column border is being dragged: measured when it is let go, so the caret column does not come or go under the pointer. */
  dragging: boolean;
}): Measured {
  // What the measuring effect reads from the drawn table, in one state so one measure is one render (see below).
  const [measured, setMeasured] = React.useState<Measured>(UNMEASURED);
  // fit: widths (px) that columns grew to so content that cannot wrap is not cut. clipped: whether a long cell on the
  // page is cut at its column's edge (desktop; null until measured). want, roomy: what the main and long columns ask for
  // (px), and whether every column gets it. actsW: the row actions' width (px), kept free at the end of the last cell.
  // onerow: the summary tabs, the search field and the buttons fit on one row.
  const { want, actsW } = measured;
  const wantRef = React.useRef(want);
  if (resetting) setMeasured((m) => ({ ...m, fit: {}, want: {}, clipped: null }));
  // Desktop rows: a cell whose content cannot wrap and is wider than the cell (InlineCode, a path) widens its column
  // instead of being cut. Long columns truncate on purpose and are left alone. Widths only grow, until resetKey.
  // Hugging columns take the widest of their heading, every cell on the page and the totals row, each read on one line
  // from its content's own boxes (not scrollWidth, which misses text that overflows to the left of a right-aligned cell).
  // Measured on mount, then at most once a frame when the shown rows or columns change, rows are added or removed, or
  // web fonts load; not on every render or text change. The state changes only when a column has to grow.
  const measureRef = React.useRef<() => void>(() => {});
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || narrow) return;
    // A new resetKey (or the table back from phone cards): what the columns ask for is measured afresh.
    wantRef.current = {};
    const measure = () => {
      // Hidden (width 0): nothing to read. Measured when it shows again, since its width changes then.
      if (root.clientWidth === 0) return;
      const need: Record<string, number> = {};
      for (const el of root.querySelectorAll<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-body .ui-dt-cell[data-col]:not(.is-long):not(.is-hug)')) {
        const over = el.scrollWidth - el.clientWidth;
        const key = el.dataset.col;
        if (over > 1 && key) need[key] = Math.max(need[key] ?? 0, Math.ceil(el.getBoundingClientRect().width + over));
      }
      // Hugging columns: the widest of their heading, cells and total on one line (is-measuring keeps every one
      // unwrapped for this read; the class is gone before the browser paints).
      // Each cell's own padding counts: the last one keeps the row actions' width free at its end.
      const pad = (el: HTMLElement) => {
        const st = getComputedStyle(el);
        return (parseFloat(st.paddingLeft) || 0) + (parseFloat(st.paddingRight) || 0) + (parseFloat(st.borderRightWidth) || 0);
      };
      const hugs = root.querySelectorAll<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-cell.is-hug[data-col]');
      // The main and long columns: their content on one line too, what they ask for before the room is shared.
      const growCells = root.querySelectorAll<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-cell.is-grow[data-col]');
      const asks: Record<string, number> = {};
      const headW: Record<string, number> = {};
      if (hugs.length || growCells.length) {
        root.classList.add('is-measuring');
        for (const el of hugs) {
          const key = el.dataset.col;
          if (key && el.getAttribute('role') === 'columnheader') headW[key] = headLeast(el);
          const inner = el.querySelector(':scope > .ui-dt-stack > .ui-dt-main') ?? el;
          const w = contentWidth(inner);
          if (key && w !== null) need[key] = Math.max(need[key] ?? 0, Math.ceil(w + pad(el)));
        }
        for (const el of growCells) {
          const key = el.dataset.col;
          const long = el.querySelector<HTMLElement>('.ui-dt-long-text');
          const w = long ? long.getBoundingClientRect().width : contentWidth(el.querySelector(':scope > .ui-dt-stack > .ui-dt-main') ?? el);
          if (!key || w === null || !w) continue;
          const max = el.classList.contains('is-long') ? LONG_WANT_MAX : MAIN_WANT_MAX;
          asks[key] = Math.max(asks[key] ?? 0, Math.min(max, Math.ceil(w + pad(el))));
        }
        root.classList.remove('is-measuring');
      }
      // Everything read in this pass goes into one state update (one render), and none when nothing changed.
      const next: Partial<Measured> = {};
      const head = root.querySelector<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-head');
      const scroll = root.querySelector<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-scroll');
      if (head && scroll && scroll.clientWidth > 0) {
        // Only grows, like fit, until resetKey: paging back and forth does not make columns jump.
        const before = wantRef.current;
        const more = Object.entries(asks).filter(([k, w]) => w > (before[k] ?? 0));
        const merged = more.length ? { ...before, ...Object.fromEntries(more) } : before;
        wantRef.current = merged;
        if (more.length) next.want = merged;
        // Every column gets what it asks for when the hugging columns, the checkbox column and every main or long
        // column's ask fit in the box (the caret column is left out: it goes when nothing is cut).
        let used = 0;
        for (const el of head.children as HTMLCollectionOf<HTMLElement>) {
          if (el.classList.contains('ui-dt-exp')) continue;
          const key = el.dataset.col;
          used += key && el.classList.contains('is-grow') ? Math.max(asks[key] ?? 0, merged[key] ?? 0, 48) : el.getBoundingClientRect().width;
        }
        next.roomy = used <= scroll.clientWidth;
      }
      // The row actions' width: the widest set of buttons over a row end.
      let aw = 0;
      for (const el of root.querySelectorAll<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-body .ui-dt-acts')) {
        if (el.childElementCount) aw = Math.max(aw, Math.ceil(el.getBoundingClientRect().width));
      }
      if (root.querySelector(':scope > .ui-dt-scroller .ui-dt-body .ui-dt-acts')) next.actsW = aw;
      // One toolbar row when the summary tabs, the search field at its least width and the buttons fit.
      const tools = root.querySelector<HTMLElement>(':scope > .ui-dt-tools.has-summary');
      if (tools && tools.clientWidth > 0) {
        const tabs = tools.querySelector<HTMLElement>('.ui-dt-summary');
        const actions = tools.querySelector<HTMLElement>(':scope > .ui-dt-actions');
        let need2 = (tabs?.scrollWidth ?? 0) + (tools.querySelector(':scope > .ui-dt-search') ? SEARCH_MIN + 2 * TOOL_GAP : TOOL_GAP);
        const parts = actions ? [...(actions.children as HTMLCollectionOf<HTMLElement>)].filter((e) => getComputedStyle(e).position !== 'absolute') : [];
        for (const e of parts) {
          const text = e.querySelector<HTMLElement>('.ui-dt-sortbtn-text');
          need2 += e.getBoundingClientRect().width + (text ? Math.max(0, text.scrollWidth - text.clientWidth) : 0);
        }
        need2 += Math.max(0, parts.length - 1) * TOOL_GAP;
        next.onerow = need2 <= tools.clientWidth;
      }
      // A long cell cut at its column's edge: the caret column is needed. Only where layout is real (not jsdom).
      const scroller = root.querySelector<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-scroll');
      if (scroller && scroller.clientWidth > 0) {
        const cut = [...root.querySelectorAll<HTMLElement>(':scope > .ui-dt-scroller .ui-dt-body .ui-dt-long')].some(
          (el) => el.scrollWidth > el.clientWidth + 1,
        );
        next.clipped = cut;
      }
      setMeasured((m) => {
        const grow = Object.entries(need).filter(([k, w]) => w > (m.fit[k] ?? 0));
        if (grow.length) next.fit = { ...m.fit, ...Object.fromEntries(grow) };
        if (Object.entries(headW).some(([k, w]) => w !== m.heads[k])) next.heads = { ...m.heads, ...headW };
        const aw2 = next.actsW;
        const actsSame = aw2 == null || (m.actsW !== null && Math.abs(m.actsW - aw2) <= 1);
        const same =
          !next.fit &&
          !next.want &&
          !next.heads &&
          (next.roomy === undefined || next.roomy === m.roomy) &&
          actsSame &&
          (next.onerow === undefined || next.onerow === m.onerow) &&
          (next.clipped === undefined || next.clipped === m.clipped);
        if (same) return m;
        return { ...m, ...next, actsW: actsSame ? m.actsW : (next.actsW ?? m.actsW) };
      });
    };
    let frame = 0;
    const later = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };
    measureRef.current = later;
    measure();
    // Rows added or removed (a page, a filter, new data) and the header or totals row swapped: the child lists of the
    // table and its body only, not every text change inside a cell.
    const mo = new MutationObserver(later);
    for (const el of root.querySelectorAll(':scope > .ui-dt-scroller .ui-dt-table, :scope > .ui-dt-scroller .ui-dt-body')) mo.observe(el, { childList: true });
    // Each time, not only the first: the digits' font can load after `ready` has settled, and is wider than its fallback.
    const fonts = typeof document.fonts?.addEventListener === 'function' ? document.fonts : null;
    fonts?.addEventListener('loadingdone', later);
    document.fonts?.ready.then(later).catch(() => {});
    // A wider or narrower table cuts long cells differently: the caret column follows. Only the width: a row growing
    // taller is not a reason to measure.
    let lastW = -1;
    const ro = resizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect.width ?? 0);
      if (w !== lastW && lastW >= 0) later();
      lastW = w;
    });
    ro?.observe(root);
    // The text's own size: a font that loads late, a zoom of the text only, or reader styles that add letter, word or
    // line spacing (WCAG 1.4.12) change how wide a cell's content is, though the table's width stays.
    const probe = root.querySelector<HTMLElement>(':scope > .ui-dt-probe');
    let probeSize = '';
    const po = probe
      ? resizeObserver(() => {
          const r = probe.getBoundingClientRect();
          const size = `${Math.round(r.width)}x${Math.round(r.height)}`;
          if (probeSize && size !== probeSize) later();
          probeSize = size;
        })
      : null;
    if (probe) po?.observe(probe);
    return () => {
      mo.disconnect();
      ro?.disconnect();
      po?.disconnect();
      fonts?.removeEventListener('loadingdone', later);
      cancelAnimationFrame(frame);
      measureRef.current = () => {};
    };
    // resetKey clears the widths: measured again even when the rows look the same.
  }, [rootRef, narrow, resetKey]);
  // A new width for the row actions changes the last cell's padding: measured again.
  React.useLayoutEffect(() => {
    measureRef.current();
  }, [actsW]);
  // The same rows with new content (rows replaced by the app, a search marking text, totals recomputed): once a frame.
  React.useLayoutEffect(() => {
    measureRef.current();
  }, [contentKey, rows]);
  React.useLayoutEffect(() => {
    if (!dragging) measureRef.current();
  }, [widths, dragging]);
  return measured;
}
