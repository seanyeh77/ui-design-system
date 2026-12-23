import * as React from 'react';
import { announce } from '../../announce';
import { format } from '../../format';
import { tr } from '../../i18n';
import { groupNames, groupRows } from './useGroups';
import { holdRows, idOf, selectRows, standingsOf } from './rows';
import { useSameWhile, type Conditions } from './useConditions';
import type { DataTableProps, Row } from './types';

/** The rows the conditions keep, in the order shown, and the ones on this page. Says the new count to screen readers. */
export function useRows<R extends Row>(p: DataTableProps<R>, conditions: Conditions<R>, unitOf: (n: number) => string) {
  const { rows, search = {} } = p;
  const { memoCols, filters, values, mark, sort, sortKey, page, view, sumVal, shownKey } = conditions;
  const sumKey = p.summary?.key;
  const searchKeys = search ? search.keys : undefined;
  // Read by the memo below as a string, so a new keys array with the same keys does not search again.
  const searchKeysKey = searchKeys ? searchKeys.join('\u0001') : null;
  // View, summary, search, filters and sort run again only when one of them or the rows change, not on every render
  // (a hover, a selection, a measured width).
  const views = useSameWhile(p.views, p.views ? p.views.map((v) => v.id + '\u0002' + !!v.filter).join('\u0001') : '');
  const groupKey = p.groupBy?.key;
  const orderKey = p.groupBy?.order?.join('\u0001');
  const names = React.useMemo(() => (groupKey ? groupNames(rows, { key: groupKey, order: orderKey?.split('\u0001') }) : []), [rows, groupKey, orderKey]);
  const {
    all,
    sumAll,
    sorted: ungrouped,
  } = React.useMemo(() => {
    const keys = searchKeysKey === null ? undefined : searchKeysKey.split('\u0001');
    const query = { cols: memoCols, filters, values, q: mark, searchKeys: keys };
    return selectRows(
      rows,
      query,
      sort,
      views?.find((v) => v.id === view),
      sumKey,
      sumVal,
    );
  }, [rows, memoCols, filters, values, mark, searchKeysKey, sort, view, views, sumKey, sumVal]);
  const sorted = React.useMemo(() => (groupKey && names.length ? groupRows(ungrouped, groupKey, names) : ungrouped), [ungrouped, groupKey, names]);
  // holdOrder: the rows keep the order they were last sorted in (held) while their values change; a new sort, search,
  // filter, summary tab, view or data set sorts them at once. Rows that were not there yet come after, in sorted order.
  const holdSig = `${sortKey}|${shownKey}|${String(p.resetKey)}`;
  const freshIds = sorted.map(idOf);
  const [held, setHeld] = React.useState<{ sig: string; ids: string[] } | null>(null);
  const holding = !!p.holdOrder && held?.sig === holdSig;
  if (p.holdOrder && !holding) setHeld({ sig: holdSig, ids: freshIds });
  const list = React.useMemo(() => {
    if (!holding || !held) return sorted;
    const kept = holdRows(sorted, held.ids);
    // A row that is new, or changed its group, goes to its group.
    return groupKey && names.length ? groupRows(kept, groupKey, names) : kept;
  }, [sorted, holding, held, groupKey, names]);
  const ids = list.map(idOf);
  // How far each row moves when sorted again (+ up, − down), by its index in list; null while nothing is held.
  const freshAt = new Map(freshIds.map((id, k) => [id, k]));
  const moves = holding ? ids.map((id, k) => k - (freshAt.get(id) ?? k)) : null;
  const pending = !!moves?.some((d) => d !== 0);
  const wasPending = React.useRef(false);
  React.useEffect(() => {
    if (pending && !wasPending.current) announce(tr('名次有變動，可以重新排序'));
    wasPending.current = pending;
  }, [pending]);
  // After the search, a filter, the summary or the view changes (not on first render): 「顯示 6 筆」.
  const firstKey = React.useRef(shownKey);
  const shownN = list.length;
  const shownText = tr('顯示 {n} {unit}', { n: format.number(shownN), unit: unitOf(shownN) });
  React.useEffect(() => {
    if (shownKey === firstKey.current) return;
    firstKey.current = '';
    const t = setTimeout(() => announce(shownText), 400);
    return () => clearTimeout(t);
  }, [shownKey, shownText]);
  // Groups are not split over pages.
  const pageSize = p.groupBy ? Math.max(1, list.length) : (p.pageSize ?? 10);
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const pageNow = Math.min(page, pages - 1);
  const start = pageNow * pageSize;
  const vis = React.useMemo(() => list.slice(start, start + pageSize), [list, start, pageSize]);
  const standings = React.useMemo(() => standingsOf(rows, memoCols), [rows, memoCols]);
  return {
    /** Every row of the view and summary tab, before the search and filters; sumAll: before the tab too. */
    all,
    sumAll,
    /** The rows kept, on every page, and their ids. */
    list,
    ids,
    /** How far each row of list moves when sorted again (holdOrder); pending: whether any does. */
    moves,
    pending,
    /** The held order gives way to the sorted one. */
    release: () => setHeld({ sig: holdSig, ids: freshIds }),
    pages,
    pageNow,
    /** The place in list of this page's first row. */
    start,
    vis,
    visIds: ids.slice(start, start + pageSize),
    standings,
    /** The groups in order; empty without groups. */
    groupNames: names,
  };
}
export type ShownRows<R extends Row> = ReturnType<typeof useRows<R>>;
