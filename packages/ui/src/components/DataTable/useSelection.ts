import * as React from 'react';
import { announce } from '../../announce';
import { tr } from '../../i18n';

const NONE: Record<string, boolean> = {};

/** The checked rows, by id. ids: every row the conditions keep, in the order shown; visIds: this page's. anchorKey:
 *  which rows lie between two clicks. */
export function useSelection({
  enabled,
  ids,
  visIds,
  anchorKey,
  resetting,
  unitOf,
}: {
  /** The table has checkboxes (bulkActions). While it has none, what was checked is kept but not shown. */
  enabled: boolean;
  ids: string[];
  visIds: string[];
  anchorKey: string;
  resetting: boolean;
  unitOf: (n: number) => string;
}) {
  const [kept, setSel] = React.useState<Record<string, boolean>>({});
  const sel = enabled ? kept : NONE;
  // Only rows the filters, search, view and summary still show (any page) stay selected: rows filtered out or
  // deleted are unchecked, so bulkActions acts only on what the person can see.
  const present = new Set(ids);
  const still = Object.keys(kept).filter((k) => kept[k] && present.has(k));
  const selIds = enabled ? still : [];
  if (resetting) setSel({});
  else if (Object.keys(kept).some((k) => kept[k] && !present.has(k))) setSel(Object.fromEntries(still.map((k) => [k, true])));
  const selVis = visIds.filter((id) => sel[id]).length;
  const allOn = visIds.length > 0 && selVis === visIds.length;
  const mixed = selVis > 0 && !allOn;

  const toggle = (ids: string[], v: boolean) => setSel({ ...sel, ...Object.fromEntries(ids.map((id) => [id, v])) });
  const clear = () => setSel({});
  // Shift + click on a row's checkbox: every row from the last one clicked to this one (in the shown order, any page)
  // takes this one's new state. Only rows the search, filters, view and summary keep, in the current sort.
  const lastPick = React.useRef<string | null>(null);
  // A new search, filter, summary tab, view, sort or page size changes which rows lie between two clicks: the range
  // starts again from the next click.
  React.useEffect(() => {
    lastPick.current = null;
  }, [anchorKey]);
  const pickRow = (id: string, on: boolean, shift: boolean) => {
    const from = shift && lastPick.current ? ids.indexOf(lastPick.current) : -1;
    const to = ids.indexOf(id);
    lastPick.current = id;
    if (from < 0 || to < 0 || from === to) return toggle([id], !on);
    const next = { ...sel, ...Object.fromEntries(ids.slice(Math.min(from, to), Math.max(from, to) + 1).map((k) => [k, !on])) };
    setSel(next);
    const n = ids.filter((k) => next[k]).length;
    announce(tr('已選 {n} {unit}', { n, unit: unitOf(n) }));
  };
  return {
    sel,
    selIds,
    /** The state of 「全選」, over this page's rows. */
    all: allOn ? true : mixed ? ('mixed' as const) : false,
    toggleAll: () => toggle(visIds, !allOn),
    pickRow,
    clear,
  };
}
export type Selection = ReturnType<typeof useSelection>;
