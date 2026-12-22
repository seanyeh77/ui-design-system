import type * as React from 'react';
import type { CountUnit } from '../../i18n';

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

export interface DataTableProps<R extends Row = Record<string, unknown>> {
  /** The columns, in order; key names a field of the row (checked by TypeScript). */
  columns: DataTableColumn<R>[];
  /** Give each row an `id` so selection and animations follow the row, not its position. */
  rows: R[];
  /** Title above the table, also its accessible name. */
  caption?: string;
  /** Segmented summary above the table: 「全部」 plus one tab per status with its count; picking one filters the rows.
   *  `unit` follows every count; default 「筆」. A function gets the count, for plurals in other languages. */
  summary?: { key: RowKey<R>; items: { value: string; label: string }[]; label?: string; unit?: CountUnit };
  /** aria-label when there is no caption. */
  label?: string;
  /** What one row is, after every count (the summary, 「24 筆」, the pages, 「已選 2 筆」): 「個」, 「件」. A function gets
   *  the count, for plurals in other languages. Default summary.unit, else 「筆」. */
  unit?: CountUnit;
  /** Data is still loading: the toolbar and header stay, and loadingRows skeleton rows of the columns' shape take the
   *  rows' place. Default false. */
  loading?: boolean;
  /** How many skeleton rows loading shows. Default pageSize, at most 10. */
  loadingRows?: number;
  /** Rows per page. Default 10. */
  pageSize?: number;
  /** Change it when the rows become a different data set: search, filters, sort, page, selection and summary reset. */
  resetKey?: string | number;
  /** The page's primary action, one primary Button (「新增」): at the right end of the toolbar, on one row with the
   *  summary tabs and the search field when they fit. Use it instead of a Card head that holds only this button. */
  action?: React.ReactNode;
  /** Checkboxes appear when a row is hovered, and on every row once any row is selected; the header's is always shown. */
  selectable?: boolean;
  /** Buttons for the bar that replaces the header while rows are selected. */
  bulkActions?: (ids: string[], clear: () => void) => React.ReactNode;
  /** IconButtons over the row's right end, shown while the row is hovered or has keyboard focus (always on touch
   *  screens and phone cards). They take no column of their own. */
  rowActions?: (row: R) => React.ReactNode;
  /** Short details under a row (a test's time and memory, the first wrong line): label and value pairs, opened by the
   *  caret at the row's start or a click on the row; in cards by 「顯示細節」. Several rows can be open. Long output
   *  belongs in a Drawer. Return nothing for a row without details. */
  details?: (row: R) => ReadonlyArray<{ label: string; value: React.ReactNode }> | null | undefined;
  /** px kept free at the end of each row's last cell for the row actions, so they never cover its content. Default:
   *  the width the actions take, measured. */
  actionsWidth?: number;
  /** false: no toolbar row at all (no search, 「篩選」, 「排序」, 「⋯」 or count), for a small table of a few rows that
   *  needs none of them. Headings still sort on click. Default true. */
  toolbar?: boolean;
  /** Search box (default on; false hides it). Searches every column unless keys is given. */
  search?: false | { placeholder?: string; keys?: RowKey<R>[] };
  /** Filters in the 「篩選」 popover. */
  filters?: DataTableFilter<R>[];
  /** @deprecated use filters. */
  filter?: { key: RowKey<R>; label?: string; options: FilterOption[] };
  /** 「/」 focuses this table's search field when focus is not in a text field (no Ctrl, Alt or ⌘). Only the first
   *  table on the page with a search field takes it; it shows a small 「/」 in the empty field on desktop. Default true. */
  searchShortcut?: boolean;
  /** Each row's page: the first cell's text becomes a link to it, and a click anywhere else on the row (not on its own
   *  links, buttons or checkbox, nor a click that ends a text selection) opens it. Like a link, Ctrl, ⌘ or Shift + click
   *  and a middle click open it in a new tab. */
  rowHref?: (row: R) => string;
  /** With rowHref (alone it does nothing, and development warns): called instead of following the link on a plain
   *  click (on the row or its first cell's link), so an app router can push the route. Ctrl, ⌘, Shift and middle clicks
   *  still open the href in a new tab. */
  onRowOpen?: (row: R, event: React.MouseEvent) => void;
  /** The rows can be dragged (a grip at the start of each row's first cell) or moved with the keyboard into another
   *  order, e.g. rules that apply top first: the whole new rows array, and the moved row with its index before and
   *  after. Not while the table is sorted by a column (the grips step aside until the sort is cleared). */
  onReorder?: (rows: R[], move: { row: R; from: number; to: number }) => void;
  /** Write search and filters into the URL. Default true. */
  urlSync?: boolean;
  /** Prefix of the URL parameters when a page has several tables. */
  urlKey?: string;
  /** The sort before anyone changes it, first level first, e.g. [{ key: 'prog' }, { key: 'dt', dir: 'desc' }]. A level
   *  without dir starts like a click on its heading: numbers from the largest, text from A. Default: the rows' order. */
  defaultSort?: readonly { key: RowKey<R>; dir?: 'asc' | 'desc' }[];
  /** How many columns can sort at once (the 「排序」 panel, Shift + click on a heading). Default: no limit, every sortable
   *  column. */
  maxSort?: number;
  /** The sort, held by the page (controlled), first level first; with onSortChange. Default: the table keeps its own,
   *  starting from defaultSort. */
  sort?: readonly { key: RowKey<R>; dir: 'asc' | 'desc' }[];
  /** Called with the sort a heading or 「排序」 asks for, first level first; [] when it is cleared. */
  onSortChange?: (sort: { key: RowKey<R>; dir: 'asc' | 'desc' }[]) => void;
  /** Live rows (a leaderboard): new rows change their cells in place, and a changed value flashes, but the rows keep
   *  their order, so the row someone is reading does not move. 「重新排序」 in the toolbar gets a dot and sorts them
   *  again; the place column shows how far each row will move. A new sort, search or filter sorts at once. */
  holdOrder?: boolean;
  /** A first column with each row's place in the order shown (1, 2, 3…). true heads it 「名次」; a string is the
   *  heading. */
  place?: boolean | string;
  /** The signed-in reader's own row: a 3 px accent bar on its left and 「你」 after its first cell. In a table that
   *  scrolls in its own box (no page numbers), it stays at the bottom of the box while its place is below the rows shown. */
  isMine?: (row: R) => boolean;
  /** The word after the reader's own row's first cell. Default 「你」. */
  mineLabel?: string;
  /** false: never cards. A table too narrow for its columns scrolls sideways (with stickyFirst the first columns
   *  stay), and under 640 px of its own width it is compact (44 px rows, 2 px bars). For a leaderboard. Default true. */
  cards?: boolean;
  /** Saved views shown as tabs above the table. */
  views?: DataTableView<R>[];
  /** Totals row: 'sum', 'avg' or a function per column key. */
  totals?: Partial<Record<string, Total<R>>>;
  /** Keep the first column visible while scrolling sideways. */
  stickyFirst?: boolean;
  /** 「欄位」 in the 「⋯」 menu, to hide columns. Default true. */
  columnMenu?: boolean;
  /** Remembers the column widths readers drag (the borders in the header) and the columns they hide or show, in
   *  localStorage under this name (ui-dt-width:<storageKey>, ui-dt-cols:<storageKey>). Without it they go back to the
   *  defaults when the page reloads. resetKey does not clear them: they are the reader's own; 「欄位」 → 「還原預設」 does. */
  storageKey?: string;
  /** @deprecated Renamed `storageKey`, like every other component that remembers a choice; the stored values carry over. */
  widthKey?: string;
  /** 「放大表格」 in the 「⋯」 menu: the whole table, with its search, filters, sort and pages, in a dialog up to
   *  1200 px wide. A click on a link inside closes the dialog. Not on phones. Default true. */
  zoom?: boolean;
  /** 「複製成 Markdown」 in the 「⋯」 menu: every row the search and filters keep (all pages), in the shown columns and
   *  order; each cell is the column's fullText, else its searchText, else its value. Default true. */
  copy?: boolean;
  /** Your own text for 「複製成 Markdown」, from the same rows (all pages, sorted). */
  copyText?: (rows: R[]) => string;
  /** Copying failed (the browser does not allow the clipboard): say so, for example in a Toast. */
  onCopyError?: () => void;
  /** Default 「沒有符合的資料」. */
  emptyText?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** onRowOpen without rowHref leaves the rows unclickable, so it does not compile: the row needs its link first. */
export type RowOpenNeedsHref<R> = { rowHref: (row: R) => string } | { rowHref?: undefined; onRowOpen?: undefined };
