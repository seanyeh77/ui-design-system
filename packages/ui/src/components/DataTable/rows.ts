import { get } from './columns';
import { asDate, isDateCol, isMissing, matches, rowText, searchHit, type SortLevel } from './filters';
import type { DataTableColumn, DataTableView, FilterValue, ResolvedFilter, Row } from './types';

/** A row with its place in `rows`. */
export interface Indexed<R> {
  r: R;
  i: number;
}
export const idOf = <R extends Row>(x: Indexed<R>): string => {
  const id = get(x.r, 'id');
  return id != null ? String(id) : String(x.i);
};

/** What the search and the filters ask for. */
export interface RowQuery<R extends Row> {
  cols: DataTableColumn<R>[];
  filters: ResolvedFilter<R>[];
  values: Record<string, FilterValue>;
  /** The searched text; '' without a search. */
  q: string;
  /** The fields to search; every column without it. */
  searchKeys?: string[];
}
/** Whether a row passes the search and every filter; skip leaves one filter out. */
export const passes = <R extends Row>({ cols, filters, values, q, searchKeys }: RowQuery<R>, r: R, skip?: string): boolean =>
  (!q || searchHit(r, cols, filters, q, searchKeys)) && filters.every((f) => f.key === skip || matches(f, r, values[f.key]));

/** What a column sorts a row by: its sortValue, a date's time (an ISO string or a Date, not its text), or the field. */
function sortBy<R extends Row>(cols: DataTableColumn<R>[], key: string): (r: R) => unknown {
  const col = cols.find((c) => c.key === key);
  return (r) => {
    if (col?.sortValue) return col.sortValue(r);
    const v = get(r, key);
    return v instanceof Date || (col && isDateCol(col)) ? asDate(v)?.getTime() : v;
  };
}
/** Whether a row has a place in the order: it has a value in the column the rows are sorted by first. */
export function hasPlace<R extends Row>(cols: DataTableColumn<R>[], sort: SortLevel[]): (r: R) => boolean {
  if (!sort.length) return () => true;
  const val = sortBy(cols, sort[0].key);
  return (r) => !isMissing(val(r));
}

/** The rows of a view and a summary tab (all, sumAll before the tab), then those the search and filters keep, sorted. */
export function selectRows<R extends Row>(
  rows: R[],
  query: RowQuery<R>,
  sort: SortLevel[],
  view: DataTableView<R> | undefined,
  sumKey: string | undefined,
  sumVal: string,
): { all: Indexed<R>[]; sumAll: Indexed<R>[]; sorted: Indexed<R>[] } {
  const { cols } = query;
  let all = rows.map((r, i) => ({ r, i }));
  if (view?.filter) all = all.filter((x) => view.filter?.(x.r));
  const sumAll = all;
  if (sumKey && sumVal !== 'all') all = all.filter((x) => String(get(x.r, sumKey)) === sumVal);
  let list = all.filter((x) => passes(query, x.r));
  if (sort.length) {
    // The first level decides; the next only between rows the first finds equal; then the rows' own order.
    // A row with no value comes last in both directions.
    const by = sort.map((l) => ({ val: sortBy(cols, l.key), d: l.dir === 'asc' ? 1 : -1 }));
    list = [...list].sort((a, b) => {
      for (const { val, d } of by) {
        const x = val(a.r);
        const y = val(b.r);
        const none = Number(isMissing(x)) - Number(isMissing(y));
        if (none) return none;
        if (isMissing(x)) continue;
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'zh-Hant');
        if (c) return c * d;
      }
      return a.i - b.i;
    });
  }
  return { all, sumAll, sorted: list };
}

/** The sorted rows back in the order they were held in (ids); rows that were not there yet come after, in sorted order. */
export function holdRows<R extends Row>(sorted: Indexed<R>[], ids: string[]): Indexed<R>[] {
  const at = new Map(ids.map((id, k) => [id, k]));
  const keyOf = (x: Indexed<R>, k: number) => at.get(idOf(x)) ?? ids.length + k;
  return sorted
    .map((x, k) => ({ x, o: keyOf(x, k) }))
    .sort((a, b) => a.o - b.o)
    .map((y) => y.x);
}

export type Standings<R> = Record<string, { rank: Map<R, number>; best: number; nw: number; rw: number }>;
// standing columns: each row's place among all the rows (not only those a search or filter keeps; equal values
// share a place, the next one skipped: 1, 2, 2, 4), the best value, and the widest number (characters) and place
// (digits and 「#」), so every row draws its parts at one width.
export function standingsOf<R extends Row>(rows: R[], cols: DataTableColumn<R>[]): Standings<R> {
  const out: Standings<R> = {};
  for (const c of cols) {
    if (!c.standing) continue;
    const lower = c.better === 'lower';
    const vals = rows
      .map((r) => ({ r, v: get(r, c.key) }))
      .filter((x): x is { r: R; v: number } => typeof x.v === 'number' && Number.isFinite(x.v))
      .sort((a, b) => (lower ? a.v - b.v : b.v - a.v));
    const rank = new Map<R, number>();
    vals.forEach((x, k) => rank.set(x.r, k > 0 && x.v === vals[k - 1].v ? (rank.get(vals[k - 1].r) ?? k + 1) : k + 1));
    const nw = Math.max(1, ...vals.map((x) => [...rowText({ ...c, unit: undefined }, x.r)].length));
    out[c.key] = { rank, best: vals[0]?.v ?? 0, nw, rw: String(vals.length).length + 1 };
  }
  return out;
}
