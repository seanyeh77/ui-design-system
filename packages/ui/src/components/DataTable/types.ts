import type * as React from 'react';

/** A row: any object. Column keys are checked against it. */
export type Row = object;
/** The string keys of a row type. */
export type RowKey<R extends Row> = Extract<keyof R, string>;

interface ColumnBase<R extends Row> {
  /** Header text; never wraps. */
  label: string;
  /** Numbers: right-aligned with tabular figures. */
  numeric?: boolean;
  /** IDs, codes, hashes and paths: the cell (and the first column's row link) in Geist Mono with figures of one
   *  width. Not for words or Chinese text. */
  mono?: boolean;
  /** After each value: '%', 'ms', '個'. Write it here, not in the label. */
  unit?: string;
  /** false: the heading does not sort, and the column is left out of 「排序」. Default true. */
  sortable?: boolean;
  /** Which values are better: the first click on the heading puts the best first ('higher': from the largest; 'lower':
   *  from the smallest, e.g. a time), and `standing` ranks by it. Default: numbers from the largest, text from A. */
  better?: 'higher' | 'lower';
  /** A leaderboard cell: a thin bar against the best value of the column (by `better`), the number, its unit and the
   *  row's place in this column (「#2」), each part lined up from row to row. For a number field; needs `better`. Ranks
   *  count every row, not only those a search or filter keeps; equal values share a place. */
  standing?: boolean;
  /** What to sort by when it is not the field itself. */
  sortValue?: (row: R) => number | string;
  /** Least width (px), for any column. It does not change which column takes the room left: the first text column
   *  still does, with or without a width. */
  width?: number;
  /** Takes a share of the room left (like fr). Default: the first text column and long columns take it (1); numbers,
   *  units, dates, durations, status Badges and other short text hug their content (0). */
  grow?: number;
  /** money: NT$ 1,280. date: 2026/11/04（三）. dateTime: 2026/11/04（三）15:57 ('datetime' is the old spelling).
   *  relative: 「2 小時前」 within a week, kept current, the full date on hover. percent: 1 decimal, no % sign: add
   *  unit: '%'. duration: seconds as 46:42 or 1:54:49, right-aligned, sorted by the number. */
  format?: 'money' | 'date' | 'dateTime' | 'datetime' | 'relative' | 'percent' | 'duration';
  /** With format 'money': the ISO currency code. Default: the locale's currency (TWD). */
  currency?: string;
  /** Digits after the decimal point for numbers. */
  decimals?: number;
  /** A signed figure: 「+」 on positives and a color by sign. 'market': a price move in the market colors with ▲ ▼ (red up,
   *  green down by default); 'money': money in or out, in the income and expense colors. */
  sign?: 'market' | 'money';
  /** A second line under the cell's text: smaller, muted, one line cut with …. Search finds its text; phone cards show
   *  it. E.g. the reason an import failed, or 「匯入中 42%」 for a running one. Rows grow only when a column has it. */
  secondary?: (row: R) => React.ReactNode;
  /** The second line on phone cards, in place of secondary there, e.g. the date, ticker and shares joined under the
   *  title (InfoLine) while desktop keeps them as their own columns (give those mobile: 'hide'). Not shown on desktop;
   *  development warns when it repeats a field the card also shows. */
  phoneSecondary?: (row: R) => React.ReactNode;
  /** The text search matches for this column. */
  searchText?: (row: R) => string;
  /** Place on phone cards: title row left, title row right, or hidden. Default: the first column is the title. */
  mobile?: 'title' | 'status' | 'hide';
  /** Long text: 2 lines with 「顯示全部」 on phone cards, one line with an ellipsis on desktop. */
  long?: boolean;
  /** The whole text behind a short cell (a file name standing for its full path): shown in a Tooltip on hover or
   *  keyboard focus, read by screen readers as the cell's description, and listed in the row's details. */
  fullText?: (row: R) => string;
  /** A three-state check in the heading of a column of checkboxes, to check or clear them all: the column's name
   *  on the left, the check at the right end, over the rows' checkboxes (give the column only a Checkbox). Phone cards,
   *  which have no headings, show it with its label above the list. A click on it never sorts. */
  headerCheck?: DataTableHeaderCheck;
  /** Hidden at first; still listed in the 「欄位」 menu, where people can turn it on. Back to hidden on a new
   *  `resetKey`. Not for the first column, which is always shown. Default false. */
  hidden?: boolean;
}

/** The heading's check of a column of checkboxes. What it does is yours: usually, if any row is unchecked, check them
 *  all, else clear them all; leave out disabled rows; with a search or filter, act on every row they keep. */
export interface DataTableHeaderCheck {
  /** true when every row is checked, false when none is, 'mixed' between. */
  checked: boolean | 'mixed';
  /** Receives the new state: from 'mixed' or false, true; from true, false. */
  onChange: (checked: boolean) => void;
  /** Its name for screen readers and the hover tip, and its visible text on phone cards: 「全部建立（已勾 14 層，共 15 層）」. */
  label: string;
}

/** A column shows a field of the row (key is checked against the row type), or computes its cell with render (any key). */
export type DataTableColumn<R extends Row = Record<string, unknown>> = ColumnBase<R> &
  (
    | {
        /** The field shown in this column. */
        key: RowKey<R>;
        /** Your own cell content (a Badge, a link). Give searchText too, so search finds it. */
        render?: (row: R) => React.ReactNode;
      }
    | {
        /** A column that is not a field: any unique key, with render (and searchText / sortValue for search and sort). */
        key: string;
        render: (row: R) => React.ReactNode;
      }
  );

export interface FilterOption {
  value: string;
  label: string;
}

export interface DataTableFilter<R extends Row = Record<string, unknown>> {
  key: RowKey<R>;
  label: string;
  /** list: options with counts (default). range: min and max. */
  type?: 'list' | 'range';
  /** Default: every distinct value of the field. */
  options?: FilterOption[];
  /** More than one option at a time. Default true. */
  multiple?: boolean;
  /** Range inputs are multiplied by this before comparing, e.g. 1024 for MB typed against bytes. */
  scale?: number;
  /** Under the range inputs, e.g. 「單位：MB」. */
  unitLabel?: string;
  /** Your own test for a row. */
  match?: (row: R, value: FilterValue) => boolean;
}

export type RangeValue = { min: string; max: string };
export type FilterValue = string[] | RangeValue;

/** A filter with its defaults filled in. */
export type ResolvedFilter<R extends Row> = DataTableFilter<R> & { type: 'list' | 'range'; multiple: boolean; options: FilterOption[] };

export interface DataTableView<R extends Row = Record<string, unknown>> {
  id: string;
  label: string;
  filter?: (row: R) => boolean;
}

export type Total<R extends Row> = 'sum' | 'avg' | ((rows: R[]) => React.ReactNode);
