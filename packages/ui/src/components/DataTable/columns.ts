import type * as React from 'react';
import { cx } from '../../internal/util';
import { MIN_COL } from '../../internal/tableTools';
import { isDateCol } from './filters';
import type { Measured } from './useMeasured';
import type { DataTableColumn, DataTableFilter, Row } from './types';

// The checkbox column (px): the 22 px box with 9 px on each side.
const SEL = 40;
// The caret column (px).
const EXP = 40;
// The place column (px, `place`): up to 4 digits and a move such as 「↑12」; compact (cards={false} under 640 px) 56.
const PLACE = 72;
const PLACE_COMPACT = 56;
// cards={false}: under this width (px) of its own the table is compact, and its main column may be as narrow as
// MAIN_MIN_COMPACT, so the columns kept in view (stickyFirst) leave room for the ones that scroll.
export const COMPACT_BELOW = 640;
const MAIN_MIN_COMPACT = 120;
// A plain text column that is not the main one hugs its content up to this width (px); longer text wraps.
const TEXT_HUG_MAX = 280;
// Columns sized by props only, before the first measure (px).
const HUG_START = 96;
// A plain text column that hugs its content is at least this wide (px, 8 em), so a short name does not look cramped.
const TEXT_HUG_MIN = 128;
// The main text column is at least this wide (px, about 12 characters a line): narrower, it reads two or three
// characters a line. When the columns do not fit at their least widths, the table turns into cards (CARDS_BELOW).
const MAIN_MIN = 200;
// A table narrower than this (px) that cannot fit its columns becomes cards; a wider one scrolls sideways.
export const CARDS_BELOW = 960;

export const get = (row: Row, key: string): unknown => (row as Record<string, unknown>)[key];
export const isNum = (c: DataTableColumn<never>) => c.numeric || c.standing || c.format === 'money' || c.format === 'percent' || c.format === 'duration';
// Short by what it holds: numbers, units, dates, durations and status. It hugs its content instead of taking the room
// left (see columnLayout). A width is only a least width: it never makes a column short.
// A column of checkboxes with a check in its heading hugs its heading (name, gap, check) and is never the main column.
const isShort = (c: DataTableColumn<never>) => isNum(c) || !!c.unit || isDateCol(c) || c.mobile === 'status' || !!c.headerCheck;

/** What the columns say, as text: changes when a key, label or format changes, not when the array is rebuilt. */
export function columnsSig(cols: readonly DataTableColumn<never>[]): string {
  return cols
    .map((c) =>
      [
        c.key,
        c.label,
        c.format,
        c.numeric,
        c.mono,
        c.unit,
        c.currency,
        c.decimals,
        c.sortable,
        c.better,
        c.standing,
        c.sign,
        !!c.secondary,
        !!c.sortValue,
        !!c.searchText,
        !!c.valueText,
        !!c.render,
      ].join('\u0002'),
    )
    .join('\u0001');
}
/** The same for the filters: keys, labels, types and options; a match function counts only by being there. */
export function filtersSigOf(fs: readonly DataTableFilter<never>[] | undefined): string {
  return JSON.stringify(fs?.map((x) => [x.key, x.label, x.type, x.multiple, x.scale, x.unitLabel, x.options, !!x.match])) ?? '';
}

/** How the shown columns are drawn: which take the room left, each one's least width, the grid's template, and the
 *  classes and offsets of their cells. Worked out from the columns, the measured widths and which lead columns (place,
 *  caret, checkbox) there are. */
export function columnLayout<R extends Row>({
  shownCols,
  measured: { fit, want, roomy },
  compact,
  place,
  expander,
  selectable,
  sticky,
  boxW,
}: {
  shownCols: DataTableColumn<R>[];
  measured: Measured;
  compact: boolean;
  place: boolean;
  expander: boolean;
  selectable: boolean;
  sticky: boolean;
  /** The table's width (px); 0 until measured. */
  boxW: number;
}) {
  // Widths by default. The main column (the first text column) and long ones take the room left; the others hug their
  // content: numbers, units, dates, durations, status Badges and other short text. A width is a least width for any
  // column and never decides which column is the main one. A grow prop wins either way. Hugging columns are
  // measured in useMeasured (their heading and every cell on the page, widest wins).
  // A mono column (an ID, a hash) is never the main one: without another text column, none takes the room left.
  const mainKey = shownCols.find((c) => !isShort(c) && !c.long && !c.mono && c.grow !== 0)?.key;

  const hasTitle = shownCols.some((c) => c.mobile === 'title');

  // The phone card's title: the first column, unless it is a mono ID, a short column (a number such as 「順序」, a date,
  // a status) or placed elsewhere on the card (mobile): then the main column (a text column that is not mono, long or
  // short), else the first column with no mobile place. The skipped column becomes a field of the card.
  const titleIdx = () => {
    if (hasTitle) return -1;
    const c0 = shownCols[0];
    if (c0 && !c0.mono && !isShort(c0) && !c0.mobile) return 0;
    const main = shownCols.findIndex((c) => c.key === mainKey && !c.mobile);
    if (main >= 0) return main;
    const free = shownCols.findIndex((c) => !c.mobile);
    return free < 0 ? 0 : free;
  };

  const mobileClass = (c: DataTableColumn<R>, ci: number) => {
    const m = c.mobile || (ci === titleIdx() ? 'title' : null);
    return m ? 'is-m-' + m : null;
  };

  const grows = (c: DataTableColumn<R>) => (c.grow != null ? c.grow > 0 : c.long || c.key === mainKey);
  // A column is at least as wide as content that cannot wrap (a code chip, a link with a path): measured in
  // useMeasured.
  // ask: with what the main and long columns ask for while everything fits (roomy); without it, the true least width.
  const minOf = (c: DataTableColumn<R>, ask = true): number => {
    if (grows(c))
      return Math.max(
        c.width || (isNum(c) ? 96 : c.key === mainKey && !c.long ? (compact ? MAIN_MIN_COMPACT : MAIN_MIN) : 120),
        fit[c.key] || 0,
        ask && asksFit() ? want[c.key] || 0 : 0,
      );
    const text = c.width == null && !isShort(c);
    const cap = text ? TEXT_HUG_MAX : Infinity;
    return Math.max(c.width || 0, MIN_COL, text ? TEXT_HUG_MIN : 0, Math.min(fit[c.key] ?? c.width ?? HUG_START, cap));
  };

  const placeW = place ? (compact ? PLACE_COMPACT : PLACE) : 0;
  // The lead columns' widths together.
  const leadW = placeW + (expander ? EXP : 0) + (selectable ? SEL : 0);
  // What the main and long columns ask for is given only while the table then still fits its box (without its two 1 px
  // borders): roomy does not count the least widths, and the table would scroll instead of cutting a long text.
  let fits: boolean | undefined;
  const asksFit = () =>
    (fits ??= roomy && (boxW === 0 || leadW + shownCols.reduce((a, c) => a + Math.max(minOf(c, false), grows(c) ? want[c.key] || 0 : 0), 0) <= boxW - 2));
  // A table that scrolls sideways past a sticky first column, all its other columns numbers: as it opens, whole columns
  // fill the box exactly. With one width for all (snap) they do so wherever the scroll comes to rest. Where that would
  // show fewer columns than their own widths do, each keeps its own, and those in view first share the room left.
  // viewW: the box's inner width (px). Null when the columns fit, one is text, or not even one fits.
  const evenly = (viewW: number): { widths: Record<string, number>; start: number; snap: boolean } | null => {
    const rest = shownCols.slice(1);
    if (!sticky || !viewW || rest.length < 2 || !rest.every(isNum)) return null;
    const least = rest.map((c) => minOf(c, false));
    const start = leadW + minOf(shownCols[0], false);
    const room = viewW - start;
    let own = 0; // how many fit at their own widths
    let used = 0;
    while (own < rest.length && used + least[own] <= room) used += least[own++];
    if (own === rest.length) return null;
    const same = Math.floor(room / Math.max(...least));
    const snap = same > 0 && same >= own;
    if (!snap && !own) return null;
    const width = (i: number) => (snap ? room / same : least[i] + (i < own ? (room - used) / own : 0));
    return { widths: Object.fromEntries(rest.map((c, i) => [c.key, width(i)])), start, snap };
  };
  // Dragged widths fix the columns they name. The growing columns not dragged share what is left, down to their true
  // least widths, so the table stays filled and scrolls only when they cannot give more. With none left, the last
  // column takes the rest.
  const grid = (w: Record<string, number> | null, even: ReturnType<typeof evenly> = null): { gridTemplateColumns: string; minWidth: number } => {
    const least = (c: DataTableColumn<R>) => w?.[c.key] ?? even?.widths[c.key] ?? minOf(c, !w && !even);
    const flexes = (c: DataTableColumn<R>) => grows(c) && w?.[c.key] == null && !even;
    const filler = w && !shownCols.some(flexes) ? shownCols[shownCols.length - 1] : null;
    const colW = (c: DataTableColumn<R>) => (flexes(c) || c === filler ? `minmax(${least(c)}px, ${c.grow || 1}fr)` : `${least(c)}px`);
    // Row actions take no column: they show over the row's end (see .ui-dt-acts). On touch screens, where they always
    // show, the rows keep --dt-acts-w free at their end instead.
    const template = [placeW ? placeW + 'px' : null, expander ? EXP + 'px' : null, selectable ? SEL + 'px' : null, ...shownCols.map(colW)]
      .filter(Boolean)
      .join(' ');
    const minW = leadW + shownCols.reduce((a, c) => a + least(c), 0);
    return { gridTemplateColumns: template, minWidth: minW };
  };

  // What the columns need as a table, at their true least widths. Widths the reader dragged do not count: a column
  // dragged wider makes the table scroll sideways, it does not turn it into cards under the pointer.
  const leastWidth = leadW + shownCols.reduce((a, c) => a + minOf(c, false), 0);
  const stickyStyle = (ci: number): React.CSSProperties | undefined => (ci === 0 && sticky ? { left: leadW } : undefined);
  const cellClass = (c: DataTableColumn<R>, ci: number, ...more: unknown[]) =>
    cx(
      'ui-dt-cell',
      isNum(c) && 'is-num',
      c.mono && 'is-mono',
      grows(c) ? 'is-grow' : 'is-hug',
      ci === 0 && sticky && 'is-sticky is-sticky-end',
      ci === shownCols.length - 1 && 'is-lastcol',
      c.headerCheck && 'is-checkcol',
      ...more,
    );
  // stickyFirst: the caret and checkbox columns before the first column stay too, so nothing scrolls under them.
  const lead = (what: LeadColumn) =>
    sticky
      ? { className: 'is-sticky', style: { left: what === 'place' ? 0 : placeW + (what === 'sel' && expander ? EXP : 0) } }
      : { className: undefined, style: undefined };

  // Where a row's details start: under the first column (the caret column is there while one is open).
  const detailIndent = placeW + EXP + (selectable ? SEL : 0) + 12;
  return { shownCols, expander, selectable, placeW, mainKey, minOf, grid, evenly, leastWidth, mobileClass, cellClass, stickyStyle, lead, detailIndent };
}
export type ColumnLayout<R extends Row> = ReturnType<typeof columnLayout<R>>;
/** The columns before the first one: the place, the caret and the checkbox. */
export type LeadColumn = 'place' | 'exp' | 'sel';
