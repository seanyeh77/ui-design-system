import * as React from 'react';
import { useUrlKeyCheck } from './devChecks';
import { hasSearchField, readSort, readUrl, resolveFilters, urlParams, writeSort, writeUrl, type SortLevel } from './filters';
import { columnsSig, filtersSigOf, isNum } from './columns';
import type { DataTableColumn, DataTableProps, FilterValue, ResolvedFilter, Row, RowKey } from './types';

const noSubscribe = () => () => {};
const yes = () => true;
const no = () => false;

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
  const { rows, urlSync = true, urlKey } = p;
  // Columns, filters and views are often written inline (a new array every render): the memos below follow what they
  // say (keys, formats, options), read through refs, not the arrays' identity, so a render does not sort and filter again.
  const memoCols = useSameWhile(cols, columnsSig(cols));
  const given = useSameWhile(p.filters, filtersSigOf(p.filters));
  const filters: ResolvedFilter<R>[] = React.useMemo(() => resolveFilters(given ?? [], rows), [given, rows]);
  // Without a search field nothing is searched: the URL's q is the page's own, neither read nor written.
  const searches = hasSearchField(p);
  // The server does not know the address: it renders without it, the first browser render says the same, and the
  // render right after hydration reads it. A table first rendered in the browser reads it at once.
  const hydrating = React.useSyncExternalStore(noSubscribe, no, yes);
  const [urlRead, setUrlRead] = React.useState(!hydrating);
  const synced = urlSync && typeof location !== 'undefined';
  const fromUrl = () => (synced ? readUrl(urlKey, filters, searches) : { q: '', values: {} });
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
  const sortFromUrl = () => validSort((synced ? readSort(urlKey) : null) ?? initialSort);
  const [sortOwn, setSortOwn] = React.useState<SortLevel[]>(() => (hydrating ? initialSort : sortFromUrl()));
  // sort given (controlled): the page's sort; else the table's own. The same array while it says the same.
  const sortGiven = p.sort ? validSort(p.sort) : null;
  const sort = useSameWhile(sortGiven ?? sortOwn, JSON.stringify(sortGiven ?? sortOwn));
  const setSort = (next: SortLevel[]) => {
    if (!p.sort) setSortOwn(next);
    p.onSortChange?.(next as { key: RowKey<R>; dir: SortLevel['dir'] }[]);
  };
  const [page, setPage] = React.useState(0);
  const [q, setQ] = React.useState(() => (hydrating ? '' : fromUrl().q));
  const [values, setValues] = React.useState<Record<string, FilterValue>>(() => (hydrating ? {} : fromUrl().values));
  const [view, setView] = React.useState(p.views?.[0]?.id ?? null);
  const [sumVal, setSumVal] = React.useState('all');
  if (!hydrating && !urlRead) {
    setUrlRead(true);
    const got = fromUrl();
    setQ(got.q);
    setValues(got.values);
    setSortOwn(sortFromUrl());
  }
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
    if (synced && urlRead) writeSort(urlKey, sort, initialSort);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- written when the sort changes
  }, [sortKey, urlRead]);
  React.useEffect(() => {
    if (synced && urlRead && (searches || filters.length)) writeUrl(urlKey, filters, values, searches ? q : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- written when the conditions change, not when the filter list is rebuilt
  }, [valuesKey, q, urlRead]);
  useUrlKeyCheck(urlSync ? urlParams(urlKey, filters, searches, sortCols.length > 0) : []);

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
    mark: searches ? q : '',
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
