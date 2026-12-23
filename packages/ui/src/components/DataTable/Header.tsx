import * as React from 'react';
import { announce } from '../../announce';
import { tr } from '../../i18n';
import { Icon, type CustomIcon } from '../../icons/Icon';
import { CheckMark } from '../../internal/Field';
import { ColResize, MIN_COL } from '../../internal/tableTools';
import { cssZoom, cx } from '../../internal/util';
import { Tooltip } from '../Tooltip/Tooltip';
import { LeadCell, RowCheck } from './parts';
import { dirWord } from './SortButton';
import type { SortLevel } from './filters';
import type { ColumnLayout } from './columns';
import type { Conditions } from './useConditions';
import type { Selection } from './useSelection';
import { headLeast } from './useMeasured';
import type { DataTableColumn, DataTableHeaderCheck, Row } from './types';

const ARROWS: Record<'asc' | 'desc' | 'none', CustomIcon> = { asc: 'M12 19V5M6 11l6-6 6 6', desc: 'M12 5v14M6 13l6 6 6-6', none: 'M8 9l4-4 4 4M8 15l4 4 4-4' };

/** headerCheck: the heading's check, the same box as 「全選」, its label in a Tooltip on hover (the name says it to
 *  screen readers). In its own span, so a click never reaches the sort button. */
function HeadCheck({ checked, onChange, label, touch }: DataTableHeaderCheck & { touch: boolean }) {
  return (
    <span className="ui-dt-headcheck">
      <Tooltip label={label} describe={false} disabled={touch}>
        <RowCheck v={checked} label={label} onClick={() => onChange(checked !== true)} />
      </Tooltip>
    </span>
  );
}

/** better: 'lower': 「越低越好」 after the column's name. Seen beside the name; screen readers hear it as the heading's
 *  description, so the name stays short when it is read with every cell. */
const LowerHint = () => (
  <span className="ui-dt-lower" aria-hidden="true">
    {tr('越低越好')}
  </span>
);

/** The header row: a heading sorts by its column, its border sets the column's width. */
export function HeaderRow<R extends Row>({
  layout,
  grid,
  placeLabel,
  conditions,
  onSort,
  selection,
  root,
  widths,
  setWidths,
  onDragging,
  heads,
  narrow,
  touch,
}: {
  layout: ColumnLayout<R>;
  grid: React.CSSProperties;
  placeLabel: string;
  conditions: Conditions<R>;
  onSort: (next: SortLevel[]) => void;
  selection: Selection;
  /** The table this header is in: the page's, or the one in the 「放大表格」 dialog. */
  root: React.RefObject<HTMLElement | null>;
  /** The widths dragged in that table (px per column key), or null. */
  widths: Record<string, number> | null;
  setWidths: (w: Record<string, number> | null) => void;
  /** A border's drag starts (true) or ends (false). */
  onDragging: (on: boolean) => void;
  /** Each heading's measured least width. */
  heads: Record<string, number>;
  narrow: boolean;
  touch: boolean;
}) {
  const { shownCols, minOf, cellClass, stickyStyle } = layout;
  const { sort, maxSort, firstDir } = conditions;
  // A click sorts by this column alone: first click from A (numbers from the largest), second reversed, third back
  // to the rows' order. Shift + click (add) makes it the next level instead: added, reversed, removed.
  const sortBy = (c: DataTableColumn<R>, add = false) => {
    if (c.sortable === false) return;
    const first = firstDir(c.key);
    const flip = first === 'asc' ? 'desc' : 'asc';
    const i = sort.findIndex((l) => l.key === c.key);
    if (add) {
      if (i < 0) {
        if (sort.length < maxSort) onSort([...sort, { key: c.key, dir: first }]);
        else announce(tr('最多 {n} 層排序。', { n: maxSort }));
      } else if (sort[i].dir === first) onSort(sort.map((l, j) => (j === i ? { key: l.key, dir: flip } : l)));
      else onSort(sort.filter((_, j) => j !== i));
      return;
    }
    if (sort.length !== 1 || i !== 0) onSort([{ key: c.key, dir: first }]);
    else if (sort[0].dir === first) onSort([{ key: c.key, dir: flip }]);
    else onSort([]);
  };
  // The drawn width of each shown column (px), read from its header cell: where a drag starts.
  const drawn = (root: HTMLElement | null) => {
    const out: Record<string, number> = {};
    for (const c of shownCols) {
      const el = root?.querySelector<HTMLElement>(`.ui-dt-head [data-col="${CSS.escape(c.key)}"]`);
      out[c.key] = el ? Math.ceil(el.getBoundingClientRect().width / cssZoom(el)) : minOf(c);
    }
    return out;
  };
  // A column is never narrower than its heading and sort arrow (headings do not wrap), nor than 48 px.
  // A heading with a check keeps room for it too: the gap and the check after the name.
  // The live reading can be cut (a sort button shrinks with its column): the measured one, read unclipped, wins.
  const headMin = (root: HTMLElement | null, key: string) => {
    const th = root?.querySelector<HTMLElement>(`.ui-dt-head [data-col="${CSS.escape(key)}"]`);
    return Math.max(MIN_COL, heads[key] ?? 0, th ? headLeast(th) : 0);
  };
  // A drag fixes this column and the ones on its left (as they are drawn), so the border stays under the pointer; the
  // growing columns on the right make room (see grid in columns.ts).
  const fixTo = (ci: number, px: number) => {
    const now = drawn(root.current);
    const left = Object.fromEntries(shownCols.slice(0, ci).map((c) => [c.key, now[c.key]]));
    const { key } = shownCols[ci];
    setWidths({ ...left, ...widths, [key]: Math.max(headMin(root.current, key), px) });
  };
  return (
    <div className="ui-dt-row ui-dt-head" role="row" style={grid}>
      <LeadCell layout={layout} what="place" role="columnheader">
        {placeLabel}
      </LeadCell>
      <LeadCell layout={layout} what="exp" role="columnheader">
        <span className="ui-visually-hidden">{tr('展開')}</span>
      </LeadCell>
      <LeadCell layout={layout} what="sel" role="columnheader">
        <RowCheck v={selection.all} label={tr('全選')} onClick={selection.toggleAll} />
      </LeadCell>
      {shownCols.map((c, ci) => {
        const at = sort.findIndex((l) => l.key === c.key);
        const cur = at >= 0;
        const many = sort.length > 1;
        const lower = c.better === 'lower';
        return (
          <div
            key={c.key}
            role="columnheader"
            // ARIA allows aria-sort on one column: the first level. The others say their place in the button's name.
            // A column that cannot sort says nothing about sorting.
            aria-sort={c.sortable === false ? undefined : at === 0 ? (sort[0].dir === 'asc' ? 'ascending' : 'descending') : 'none'}
            className={cellClass(c, ci)}
            style={stickyStyle(ci)}
            aria-description={lower && c.sortable === false ? tr('越低越好') : undefined}
            data-col={c.key}
          >
            {c.sortable === false ? (
              // In a span of its own, so the heading's least width can read the name (see headMin).
              <span className="ui-dt-headlabel">
                {c.label}
                {lower ? <LowerHint /> : null}
              </span>
            ) : (
              <button
                type="button"
                className={cx('ui-dt-sort', cur && 'is-on')}
                aria-label={cur && many ? tr('{name}，第 {n} 排序，{dir}', { name: c.label, n: at + 1, dir: dirWord(sort[at].dir) }) : undefined}
                aria-description={lower ? tr('越低越好') : undefined}
                aria-keyshortcuts="Shift+Enter"
                onClick={(e) => sortBy(c, e.shiftKey)}
                onKeyDown={(e) => {
                  if (e.shiftKey && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    sortBy(c, true);
                  }
                }}
              >
                <span>{c.label}</span>
                {lower ? <LowerHint /> : null}
                <Icon d={ARROWS[cur ? sort[at].dir : 'none']} size={14} className="ui-dt-arrow" />
                {cur && many ? (
                  <span className="ui-dt-sortpri" aria-hidden="true">
                    {at + 1}
                  </span>
                ) : null}
              </button>
            )}
            {c.headerCheck ? <HeadCheck {...c.headerCheck} touch={touch} /> : null}
            {narrow ? null : (
              <ColResize
                name={c.label}
                min={Math.max(MIN_COL, heads[c.key] ?? 0)}
                width={widths?.[c.key] ?? minOf(c)}
                start={() => drawn(root.current)[c.key]}
                onWidth={(px) => fixTo(ci, px)}
                onReset={() => setWidths(null)}
                onDragging={onDragging}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// headerCheck on cards (no heading row): a heading bar at the top of the cards' box, the table heading's gray, with a
// line per such column, its label on the left and its box on the right, over the cards' boxes (which sit at the
// card's right edge). The whole line is the check.
export function HeadChecks<R extends Row>({ cols }: { cols: DataTableColumn<R>[] }) {
  const headChecked = cols.filter((c) => c.headerCheck);
  if (!headChecked.length) return null;
  return (
    <div className="ui-dt-headchecks">
      {headChecked.map((c) => {
        const h = c.headerCheck as DataTableHeaderCheck;
        return (
          <button
            key={c.key}
            type="button"
            role="checkbox"
            aria-checked={h.checked}
            className="ui-dt-headcheck-line"
            onClick={() => h.onChange(h.checked !== true)}
          >
            <span className="ui-dt-headcheck-text">{h.label}</span>
            <span className={cx('ui-check-box', h.checked && 'is-on')} aria-hidden="true">
              <CheckMark v={h.checked} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
