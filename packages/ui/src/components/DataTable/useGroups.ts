import * as React from 'react';
import { get } from './columns';
import { isMissing } from './filters';
import type { Indexed } from './rows';
import type { DataTableGroupBy, DataTableProps, Row } from './types';
import type { ShownRows } from './useRows';

/** A row's group; '' for a row without one. */
const groupOf = <R extends Row>(r: R, key: string): string => {
  const v = get(r, key);
  return isMissing(v) ? '' : String(v);
};

/** The groups in the order shown: the page's order, then the others as they first appear in rows, then '' (no group).
 *  Empty when no row has a group: the table is then an ordinary one. */
export function groupNames<R extends Row>(rows: R[], by: Pick<DataTableGroupBy<R>, 'key' | 'order'>): string[] {
  const there = new Set(rows.map((r) => groupOf(r, by.key)));
  const none = there.delete('');
  if (!there.size) return [];
  const first = (by.order ?? []).filter((g) => there.has(g));
  return [...new Set([...first, ...there]), ...(none ? [''] : [])];
}

/** The rows with those of one group together, the groups in the order of names; inside a group they keep their order. */
export function groupRows<R extends Row>(list: Indexed<R>[], key: string, names: string[]): Indexed<R>[] {
  const at = new Map(names.map((g, k) => [g, k]));
  const of = (x: Indexed<R>) => at.get(groupOf(x.r, key)) ?? names.length;
  return [...list].sort((a, b) => of(a) - of(b));
}

export interface RowGroup<R extends Row> {
  /** The group's value in the rows; '' for the rows without one. */
  name: string;
  rows: Indexed<R>[];
  ids: string[];
  /** The place in ShownRows.list of its first row. */
  from: number;
  foldable: boolean;
  open: boolean;
}

const NONE: readonly string[] = [];

/** The rows by group, and those of the open groups as the ones drawn (vis). found: the search and filters in force, or
 *  null without any: then every group starts open, so no match is hidden, and the groups folded meanwhile are
 *  forgotten when the search is cleared. */
export function useGroups<R extends Row>(p: DataTableProps<R>, shown: ShownRows<R>, found: string | null, resetting: boolean) {
  const by = p.groupBy;
  const [own, setOwn] = React.useState<readonly string[]>(by?.defaultClosed ?? NONE);
  const [inFound, setInFound] = React.useState<{ found: string; closed: readonly string[] } | null>(null);
  // The group of the selected row opens for each new value; the reader can still fold it (shut).
  const [pick, setPick] = React.useState({ value: p.value, shut: false });
  if (pick.value !== p.value) setPick({ value: p.value, shut: false });
  if (resetting) {
    setOwn(by?.defaultClosed ?? NONE);
    setInFound(null);
  }
  if (!by || !shown.groupNames.length) return { groups: null, vis: shown.vis, visIds: shown.visIds, toggle: () => {} };
  const closed = found === null ? (by.closed ?? own) : inFound?.found === found ? inFound.closed : NONE;
  const groups: RowGroup<R>[] = [];
  shown.list.forEach((x, k) => {
    const name = groupOf(x.r, by.key);
    let g = groups[groups.length - 1];
    if (g?.name !== name) {
      const foldable = by.header === 'band' || !!by.defaultClosed?.includes(name);
      groups.push((g = { name, rows: [], ids: [], from: k, foldable, open: !foldable || !closed.includes(name) }));
    }
    g.rows.push(x);
    g.ids.push(shown.ids[k]);
  });
  const holds = (g: RowGroup<R>) => p.value != null && g.ids.includes(p.value);
  for (const g of groups) if (!pick.shut && holds(g)) g.open = true;
  const toggle = (g: RowGroup<R>) => {
    const rest = closed.filter((n) => n !== g.name);
    const next = g.open ? [...rest, g.name] : rest;
    if (g.open && holds(g)) setPick({ value: p.value, shut: true });
    if (found !== null) return setInFound({ found, closed: next });
    if (!by.closed) setOwn(next);
    by.onClosedChange?.(next);
  };
  const open = groups.filter((g) => g.open);
  return { groups, vis: open.flatMap((g) => g.rows), visIds: open.flatMap((g) => g.ids), toggle };
}
export type Groups<R extends Row> = ReturnType<typeof useGroups<R>>;
