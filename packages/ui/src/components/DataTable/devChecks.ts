import * as React from 'react';
import { DEV, devWarn } from '../../internal/dev';
import { get } from './columns';
import type { DataTableProps, ResolvedFilter, Row } from './types';

// How many mounted tables write each URL parameter.
const urlTables = new Map<string, number>();

/** Development warning for two tables on the page that write the same URL parameter: each overwrites the other's search,
 *  filters or sort, and both read it on the next visit. */
export function useUrlKeyCheck(params: string[]): void {
  const names = params.join('\u0001');
  React.useEffect(() => {
    if (!DEV || !names) return;
    const mine = names.split('\u0001');
    for (const n of mine) urlTables.set(n, (urlTables.get(n) ?? 0) + 1);
    const twice = mine.filter((n) => (urlTables.get(n) ?? 0) > 1);
    devWarn(
      twice.length,
      'DataTable',
      `two tables on this page use the same URL parameter (${twice.join(', ')}), so they overwrite each other's search, filters or sort. Give each table its own urlKey, or urlSync={false}.`,
    );
    return () => {
      for (const n of mine) urlTables.set(n, (urlTables.get(n) ?? 1) - 1);
    };
  }, [names]);
}

/** Development warnings for props that work against each other or do nothing. */
export function checkProps<R extends Row>(p: DataTableProps<R>, filters: ResolvedFilter<R>[]): void {
  const { columns: cols, rows } = p;
  devWarn(
    !!p.onReorder && cols.some((c) => c.sortable === true),
    'DataTable',
    'a column has sortable: true, but onReorder turns column sorting off (the rows keep the order the person gives them). Drop sortable, or onReorder.',
  );
  // A field's name in a card has 6 em (about six characters) before it is cut with no way to read the rest.
  devWarn(
    () => p.cards !== false && cols.slice(1).some((c) => [...c.label].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e80 ? 1 : 0.55), 0) > 6.2),
    'DataTable',
    () =>
      `a column name is longer than the 6 em a card gives it (${cols
        .slice(1)
        .filter((c) => [...c.label].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e80 ? 1 : 0.55), 0) > 6.2)
        .map((c) => c.label)
        .join(', ')}), so phone cards cut it off. Use a shorter name (six characters at most), as table headings should be.`,
  );
  devWarn(
    p.sort !== undefined && !p.onSortChange,
    'DataTable',
    'sort is given without onSortChange, so clicking a heading cannot change it. Pass onSortChange={(sort) => …} too, or use defaultSort.',
  );
  devWarn(
    !!p.onReorder && !!p.defaultSort?.length,
    'DataTable',
    'onReorder with defaultSort: the table starts sorted, so rows cannot be moved until the sort is cleared. Drop defaultSort and give rows in their own order.',
  );
  devWarn(
    () => cols.some((c) => c.standing && !c.better),
    'DataTable',
    "a column has standing but no better, so it ranks the largest first. Say which is better: better: 'higher' (a score) or 'lower' (a time).",
  );
  devWarn(!!p.onReorder && !!p.groupBy, 'DataTable', 'onReorder does nothing with groupBy: the rows stay in their groups. Drop one of them.');
  devWarn(
    !!p.onChange && !!p.rowHref,
    'DataTable',
    'a row with rowHref opens its page, so onChange is never called. Drop rowHref to select rows, or drop onChange and value.',
  );
  devWarn(
    p.value !== undefined && !p.onChange,
    'DataTable',
    'value is given without onChange, so rows cannot be selected in the table. Pass onChange={(id, row) => …} too.',
  );
  devWarn(p.rowPopup !== undefined && !p.onChange, 'DataTable', 'rowPopup does nothing without onChange. Pass onChange={(id, row) => …} too.');
  devWarn(
    p.groupBy?.closed !== undefined && !p.groupBy.onClosedChange,
    'DataTable',
    'groupBy.closed is given without onClosedChange, so pressing a group heading does nothing. Pass onClosedChange, or use defaultClosed.',
  );
  devWarn(
    p.onRowOpen !== undefined && p.rowHref === undefined,
    'DataTable',
    'onRowOpen is only called with rowHref, so clicking a row does nothing. Pass rowHref too: it gives each row a link that keyboard users can open, and onRowOpen still takes the plain click (e.g. for a router).',
  );
  devWarn(
    () => cols.some((c) => c.format === 'percent' && !c.unit),
    'DataTable',
    "format: 'percent' sets 1 decimal and shows no % sign; add unit: '%' to that column.",
  );
  devWarn(
    () => rows.length > 1 && rows.every((r) => get(r, 'id') == null) && !!p.bulkActions,
    'DataTable',
    'rows have no id, so a selection follows the position, not the row. Add an id to each row.',
  );

  devWarn(!!cols[0]?.hidden, 'DataTable', 'the first column is always shown, so its hidden: true does nothing. Move the column, or drop hidden.');
  devWarn(
    () => (p.columnMenu === false || cols.length <= 2) && cols.some((c, i) => i > 0 && c.hidden),
    'DataTable',
    'a column has hidden: true but there is no 「欄位」 menu (columnMenu is false, or the table has 2 columns or fewer), so nobody can turn it on. Turn the menu on, or leave the column out.',
  );
  // One condition in one place: a status the summary tabs pick should not be a filter or a view as well.
  const sumKey = p.summary?.key;
  if (DEV) {
    const twiceFilter = sumKey ? filters.find((f) => f.key === sumKey) : undefined;
    devWarn(
      twiceFilter,
      'DataTable',
      `the filter 「${twiceFilter?.label}」 filters ${String(sumKey)}, which the summary tabs already filter, so the same condition is in two places. Drop it from filters (or drop summary).`,
    );
    // A view filters the same key when the rows it keeps are exactly the rows of one summary value.
    const twiceView =
      sumKey && rows.length
        ? p.views?.find((v) => {
            if (!v.filter) return false;
            const kept = rows.filter((r) => v.filter?.(r));
            if (!kept.length || kept.length === rows.length) return false;
            const val = String(get(kept[0], sumKey));
            return kept.every((r) => String(get(r, sumKey)) === val) && rows.filter((r) => String(get(r, sumKey)) === val).length === kept.length;
          })
        : undefined;
    devWarn(
      twiceView,
      'DataTable',
      `the view 「${twiceView?.label}」 keeps exactly the rows of one ${String(sumKey)} value, which a summary tab already picks, so the same condition is in two places. Drop the view (or drop summary).`,
    );
    // A number with its unit baked into a string cannot be formatted, aligned or sorted as a number.
    for (const c of cols) {
      if (!c.unit && !c.numeric) continue;
      const bad = rows
        .map((r) => get(r, c.key))
        .find((v) => typeof v === 'string' && /\d/.test(v) && (c.unit ? v.includes(c.unit) : !/^\s*-?[\d,]*\.?\d+\s*$/.test(v)));
      devWarn(
        bad !== undefined,
        'DataTable',
        `column 「${c.label}」 got the string 「${String(bad)}」. Pass a number${c.unit ? '' : ' and the unit in unit'} (e.g. { numeric: true, unit: '${c.unit || 'items'}' } with 1234), so it is formatted, right-aligned and sorted as a number.`,
      );
    }
  }
}
