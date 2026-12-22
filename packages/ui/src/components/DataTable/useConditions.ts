import * as React from 'react';
import { readSort, readUrl, resolveFilters, writeSort, writeUrl, type SortLevel } from './filters';
import { columnsSig, filtersSigOf, isNum } from './columns';
import type { DataTableColumn, DataTableProps, FilterValue, ResolvedFilter, Row, RowKey } from './types';

/** The value from the render where sig last changed: a new array that says the same thing keeps the old one, so memos
 *  that depend on it do not run again. */
export function useSameWhile<T>(value: T, sig: string): T {
  const [kept, setKept] = React.useState({ value, sig });
  if (kept.sig !== sig) {
    setKept({ value, sig });
    return value;
  }
  return kept.value;
}

/** What the reader asks the table for: search, filters, summary tab, view, sort and page, with the search, filters and
 *  sort kept in the URL. resetting: the rows become another data set, so all of it starts again (the view stays). */
export function useConditions<R extends Row>(p: DataTableProps<R>, cols: DataTableColumn<R>[], resetting: boolean) {
  const { rows, urlSync = true, urlKey, search = {} } = p;
  // Columns, filters and views are often written inline (a new array every render): the memos below follow what they
  // say (keys, formats, options), read through refs, not the arrays' identity, so a render does not sort and filter again.
  const memoCols = useSameWhile(cols, columnsSig(cols));
  const given = useSameWhile({ filters: p.filters, filter: p.filter }, filtersSigOf(p.filters, p.filter));
  const filters: ResolvedFilter<R>[] = React.useMemo(() => {
    const list = given.filters ? [...given.filters] : [];
    const f = given.filter;
    if (f && !list.length) list.push({ key: f.key, label: f.label || memoCols.find((c) => c.key === f.key)?.label || f.key, options: f.options });
    return resolveFilters(list, rows);
  }, [given, memoCols, rows]);
  const fromUrl = () => (urlSync && typeof location !== 'undefined' ? readUrl(urlKey, filters) : { q: '', values: {} });
  const maxSort = Math.max(1, p.maxSort ?? Infinity);
  // better: the first sort puts the best first ('lower' from the smallest).
  const firstOf = (c: DataTableColumn<R>): SortLevel['dir'] | undefined => (c.better ? (c.better === 'lower' ? 'asc' : 'desc') : undefined);
  const sortCols = cols.filter((c) => c.sortable !== false).map((c) => ({ key: c.key, label: c.label, numeric: isNum(c), first: firstOf(c) }));
  const firstDir = (key: string): SortLevel['dir'] => {
    const c = sortCols.find((x) => x.key === key);
    return c?.first ?? (c?.numeric ? 'desc' : 'asc');
  };
  // Only sortable columns, each once, at most maxSort.
  const validSort = (l: readonly { key: string; dir?: SortLevel['dir'] }[]): SortLevel[] =>
    l
      .filter((x, i) => sortCols.some((c) => c.key === x.key) && l.findIndex((y) => y.key === x.key) === i)
      .slice(0, maxSort)
      .map((x) => ({ key: x.key, dir: x.dir ?? firstDir(x.key) }));
  const initialSort = validSort(p.defaultSort ?? []);
  const [sortOwn, setSortOwn] = React.useState<SortLevel[]>(() =>
    validSort((urlSync && typeof location !== 'undefined' ? readSort(urlKey) : null) ?? initialSort),
  );
  // sort given (controlled): the page's sort; else the table's own. The same array while it says the same.
  const sortGiven = p.sort ? validSort(p.sort) : null;
  const sort = useSameWhile(sortGiven ?? sortOwn, JSON.stringify(sortGiven ?? sortOwn));
  const setSort = (next: SortLevel[]) => {
    if (!p.sort) setSortOwn(next);
    p.onSortChange?.(next as { key: RowKey<R>; dir: SortLevel['dir'] }[]);
  };
  const [page, setPage] = React.useState(0);
  const [q, setQ] = React.useState(() => fromUrl().q);
  const [values, setValues] = React.useState<Record<string, FilterValue>>(() => fromUrl().values);
  const [view, setView] = React.useState(p.views?.[0]?.id ?? null);
  const [sumVal, setSumVal] = React.useState('all');
  if (resetting) {
    setQ('');
    setValues({});
    setPage(0);
    setSumVal('all');
    setSortOwn(initialSort);
  }
  const valuesKey = JSON.stringify(values);
  const sortKey = JSON.stringify(sort);
  React.useEffect(() => {
    if (urlSync && typeof location !== 'undefined') writeSort(urlKey, sort, initialSort);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- written when the sort changes
  }, [sortKey]);
  React.useEffect(() => {
    if (urlSync && filters.length) writeUrl(urlKey, filters, values, q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- written when the conditions change, not when the filter list is rebuilt
  }, [valuesKey, q]);

  const setFilter = (key: string, v: FilterValue | undefined) => {
    setValues(v === undefined ? Object.fromEntries(Object.entries(values).filter(([k]) => k !== key)) : { ...values, [key]: v });
    setPage(0);
  };
  const clearFilters = () => {
    setValues({});
    setPage(0);
  };
  /** The search and the filters: what 「清除篩選」 under an empty table clears. */
  const clearAll = () => {
    clearFilters();
    setQ('');
  };
  return {
    memoCols,
    filters,
    /** The columns that can sort. */
    sortCols,
    firstDir,
    maxSort,
    sort,
    setSort,
    sortKey,
    q,
    setQ,
    /** The searched text to find and mark; '' without a search. */
    mark: search !== false ? q : '',
    values,
    setFilter,
    clearFilters,
    clearAll,
    page,
    setPage,
    view,
    setView,
    sumVal,
    setSumVal,
    /** Which rows are kept: changes with the search, a filter, the summary tab or the view. */
    shownKey: `${q}|${valuesKey}|${sumVal}|${view}`,
  };
}
export type Conditions<R extends Row> = ReturnType<typeof useConditions<R>>;
