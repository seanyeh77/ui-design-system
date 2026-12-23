import * as React from 'react';
import { format } from '../../format';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phArrowDown from '../../icons/ph/arrow-down';
import phArrowUp from '../../icons/ph/arrow-up';
import phCaretRight from '../../icons/ph/caret-right';
import { ReorderGrip, type useReorder } from '../../internal/reorder';
import { cx, idPart } from '../../internal/util';
import { Button } from '../Button/Button';
import { Skeleton } from '../Skeleton/Skeleton';
import { absDate, cellContent, cellValue, newTab, totalContent, type CellContext } from './cells';
import { get, isNum, type ColumnLayout } from './columns';
import { cellText } from './filters';
import { LeadCell, RowCheck } from './parts';
import { GroupHead } from './GroupHead';
import type { RowGroup } from './useGroups';
import type { Selection } from './useSelection';
import type { Indexed } from './rows';
import type { ShownRows } from './useRows';
import type { DataTableColumn, Row } from './types';

includeIcons(phArrowDown, phArrowUp, phCaretRight);

type Grid = { gridTemplateColumns: string; minWidth: number };
type Reorder = ReturnType<typeof useReorder>;

// What a row click leaves alone: links, buttons, fields, checkboxes and anything else that acts on its own.
const ROW_CONTROLS =
  'a, button, input, select, textarea, label, [role="checkbox"], [role="button"], [role="menuitem"], [role="link"], [role="combobox"], [role="switch"], [role="radio"], [role="slider"], [role="tab"], [contenteditable]';

// A click on the row itself: not on one of its own controls, and not the end of a text selection.
const rowClick = (e: React.MouseEvent<HTMLElement>) => {
  const t = e.target as Element;
  // A click inside a portal (a Select's options, a Menu, a Popover opened from the row) reaches the row through
  // React's tree, not the page's: it is never the row's own click.
  if (!e.currentTarget.contains(t)) return false;
  const ctl = t.closest(ROW_CONTROLS);
  if (ctl && ctl !== e.currentTarget) return false;
  const s = window.getSelection();
  return !(s && !s.isCollapsed && String(s).trim());
};

/** How far a row moves when sorted again (holdOrder): 「↑2」 in the success color, 「↓1」 in the danger color, said in
 *  words to screen readers. */
function PlaceMove({ d }: { d: number }) {
  const up = d > 0;
  const n = Math.abs(d);
  return (
    <span className={cx('ui-dt-move', up ? 'is-up' : 'is-down')}>
      <Icon name={up ? 'arrow-up' : 'arrow-down'} size={12} />
      <span aria-hidden="true">{n}</span>
      <span className="ui-visually-hidden">{tr(up ? '，重新排序後上升 {n} 名' : '，重新排序後下降 {n} 名', { n })}</span>
    </span>
  );
}

function DetailItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ui-dt-detail-item">
      <div className="ui-dt-detail-label">{label}</div>
      <div className="ui-dt-detail-text">{children}</div>
    </div>
  );
}

/** What every row is drawn with. */
export interface RowModel<R extends Row> {
  layout: ColumnLayout<R>;
  cells: CellContext<R>;
  selection: Selection;
  placeLabel: string;
  /** Whether a row has a place: a row without a value in the column sorted by has none. */
  placed: (row: R) => boolean;
  narrow: boolean;
  /** Columns whose whole text the row's details show. */
  longCols: DataTableColumn<R>[];
  /** Rows whose details are open, by id. */
  opened: Record<string, boolean>;
  setOpened: (v: Record<string, boolean>) => void;
}

/** One row (a card on phones) and, under it, its open details. */
function BodyRow<R extends Row>({
  model,
  grid,
  row: r,
  id,
  odd,
  at,
  place,
  groupId,
  move,
  idPrefix,
  rowRef,
  reorder,
}: {
  model: RowModel<R>;
  grid: Grid;
  row: R;
  id: string;
  /** Its place on the page is odd (from 0): the striped rows. */
  odd: boolean;
  /** Its place among the rows on every page, from 0. */
  at: number;
  /** Its place in the order shown, from 0: in its group, or among all the rows. */
  place: number;
  /** The id of its group's name. */
  groupId?: string;
  /** How far it moves when sorted again (holdOrder). */
  move: number | undefined;
  /** For ids in this table: the page's table and the zoomed one each have their own. */
  idPrefix: string;
  rowRef: ((el: HTMLDivElement | null) => void) | undefined;
  /** Moving the row by hand: its shift while a row is dragged, and its grip while rows can be moved. */
  reorder: (ReturnType<Reorder['rowProps']> & { grip?: ReturnType<Reorder['gripProps']> }) | undefined;
}) {
  const { layout, cells, selection, placeLabel, placed, narrow, longCols, opened, setOpened } = model;
  const { shownCols, expander, selectable, cellClass, mobileClass, stickyStyle } = layout;
  const { p } = cells;
  const on = !!selection.sel[id];
  const picked = p.value != null && p.value === id;
  const extra = p.details?.(r) ?? [];
  const canOpen = longCols.length > 0 || extra.length > 0;
  const open = expander && canOpen && !!opened[id];
  const toggle = (v: boolean) => setOpened({ ...opened, [id]: v });
  const detailId = `${idPrefix}-d-${idPart(id)}`;
  const nameId = `${idPrefix}-n-${at}`;
  const rowName = shownCols[0] ? String(cellText(shownCols[0], get(r, shownCols[0].key)) ?? '') : '';
  const openRow = (e: React.MouseEvent<HTMLElement>) => {
    const href = p.rowHref?.(r);
    if (href == null) return;
    if (newTab(e)) {
      e.preventDefault();
      window.open(href, '_blank', 'noopener');
    } else if (p.onRowOpen) p.onRowOpen(r, e);
    else e.currentTarget.querySelector<HTMLAnchorElement>('a.ui-dt-rowlink')?.click();
  };
  return (
    <>
      <div
        data-rid={id}
        ref={rowRef}
        role="row"
        // Named by its first cell (the function name, say), not by every cell and the caret's 「展開 …」.
        aria-labelledby={shownCols.length ? nameId : undefined}
        aria-describedby={groupId}
        aria-current={picked ? 'true' : undefined}
        className={cx(
          'ui-dt-row',
          reorder?.className,
          odd && 'is-even',
          p.rowActions && 'has-acts',
          (on || picked) && 'is-selected',
          selectable && 'has-sel',
          expander && canOpen && !p.rowHref && 'has-exp',
          p.onChange && !p.rowHref && 'has-pick',
          p.rowHref && 'has-href',
          p.isMine?.(r) && 'is-mine',
        )}
        style={reorder?.style ? { ...grid, ...reorder.style } : grid}
        // EC: a click anywhere on the row opens or closes its details, except on its own controls
        // and when the click ends a text selection. Keyboard users have the caret button. With rowHref
        // the click opens the row's page instead (its first cell's link, or onRowOpen); Ctrl, ⌘,
        // Shift and the middle button open it in a new tab, as on a link.
        onClick={
          (expander && canOpen) || p.rowHref || p.onChange
            ? (e) => {
                if (!rowClick(e)) return;
                if (p.rowHref) return openRow(e);
                if (p.onChange) return p.onChange(id, r);
                toggle(!open);
              }
            : undefined
        }
        // Shift + click would select text up to here and the middle button would start autoscroll:
        // neither, so those clicks open the row like a link.
        onMouseDown={
          p.rowHref
            ? (e) => {
                if ((e.shiftKey || e.button === 1) && !(e.target as Element).closest(ROW_CONTROLS)) e.preventDefault();
              }
            : undefined
        }
        onAuxClick={
          p.rowHref
            ? (e) => {
                if (e.button === 1 && rowClick(e)) openRow(e);
              }
            : undefined
        }
      >
        <LeadCell layout={layout} what="place" role="cell" data-label={placeLabel}>
          {placed(r) ? (
            <>
              <span className="ui-dt-place-n">{format.number(place + 1)}</span>
              {move ? <PlaceMove d={move} /> : null}
            </>
          ) : (
            <span className="ui-dt-none">-</span>
          )}
        </LeadCell>
        <LeadCell layout={layout} what="exp" role="cell">
          {canOpen ? (
            <button
              type="button"
              className={cx('ui-dt-exp-btn', open && 'is-open')}
              aria-expanded={open}
              aria-controls={open ? detailId : undefined}
              aria-label={tr(open ? '收合 {name}' : '展開 {name}', { name: rowName })}
              onClick={() => toggle(!open)}
            >
              <Icon name="caret-right" size={16} />
            </button>
          ) : null}
        </LeadCell>
        <LeadCell layout={layout} what="sel" role="cell">
          <RowCheck v={on} label={tr('選取第 {n} 筆', { n: at + 1 })} onClick={(e) => selection.pickRow(id, on, e.shiftKey)} />
        </LeadCell>
        {shownCols.map((c, ci) => (
          <div
            key={c.key}
            role="cell"
            id={ci === 0 ? nameId : undefined}
            // fullText: the whole text as the cell's description, not hidden text beside the short one
            // (that put 「ucp.c:62，src/…/ucp.c:62」 in the page's text and the phone card).
            aria-description={[c.fullText?.(r), absDate(r, c)].filter(Boolean).join(tr('，')) || undefined}
            data-label={c.label}
            data-col={c.key}
            className={cellClass(c, ci, c.long && 'is-long', mobileClass(c, ci))}
            style={stickyStyle(ci)}
          >
            {ci === 0 && p.onReorder ? (
              reorder?.grip ? (
                <ReorderGrip {...reorder.grip} />
              ) : (
                // Sorted by a column: the grip steps aside, its room kept so the names do not move.
                <span className="ui-reorder-grip" aria-hidden="true" />
              )
            ) : null}
            {cellContent(cells, r, c, ci, id)}
          </div>
        ))}
        {narrow && extra.length ? (
          // Cards have no caret: the details open under the fields, by a text button like 「顯示全部」.
          <div className="ui-dt-cell ui-dt-carddetail" role="cell">
            {opened[id] ? (
              <div id={detailId} className="ui-dt-detail-cell">
                {extra.map((d, k) => (
                  <DetailItem key={k} label={d.label}>
                    {d.value}
                  </DetailItem>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="ui-dt-more"
              aria-expanded={!!opened[id]}
              aria-controls={opened[id] ? detailId : undefined}
              onClick={(e) => {
                e.stopPropagation();
                toggle(!opened[id]);
              }}
            >
              {opened[id] ? tr('清單::收合') : tr('顯示細節')}
            </button>
          </div>
        ) : null}
        {p.rowActions ? (
          <div className="ui-dt-cell ui-dt-acts" role="cell">
            {p.rowActions(r)}
          </div>
        ) : null}
      </div>
      {open ? (
        <div id={detailId} role="row" className={cx('ui-dt-detail', odd && 'is-even')} style={{ minWidth: grid.minWidth }}>
          <div role="cell" className="ui-dt-detail-cell" style={{ paddingLeft: layout.detailIndent }}>
            {longCols.map((c) => (
              <DetailItem key={c.key} label={c.label}>
                {c.fullText ? c.fullText(r) : cellValue(cells, r, c)}
              </DetailItem>
            ))}
            {extra.map((d, k) => (
              <DetailItem key={'x' + k} label={d.label}>
                {d.value}
              </DetailItem>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

// Bars as wide as typical content (px), so the hugging columns are measured as when loaded and nothing jumps.
// relative: as wide as dateTime, since format.relative shows a full date and time from 7 days back.
const TYPICAL: Record<string, number> = { date: 128, dateTime: 184, relative: 184, duration: 64, money: 96, percent: 56 };
// The main column's bars: a few widths, so they look like names.
const MAIN = ['72%', '56%', '64%', '48%'];

/** loading: n rows of the columns' shape, each cell a bar as wide as what it will hold. One row says 「載入中」 to screen
 *  readers; the bars are hidden from them. */
function SkeletonRows<R extends Row>({ layout, grid, n }: { layout: ColumnLayout<R>; grid: Grid; n: number }) {
  const { shownCols, mainKey, cellClass, mobileClass, stickyStyle } = layout;
  const widthOf = (c: DataTableColumn<R>, i: number) =>
    c.key === mainKey
      ? MAIN[i % MAIN.length]
      : c.mobile === 'status'
        ? 64
        : (TYPICAL[c.format ?? ''] ?? (isNum(c) ? 56 : c.mono ? 112 : c.long ? '80%' : '60%'));
  return (
    <>
      <div role="row" className="ui-visually-hidden">
        <div role="cell">{tr('載入中')}</div>
      </div>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} aria-hidden="true" className={cx('ui-dt-row ui-dt-skelrow', i % 2 && 'is-even')} style={grid}>
          <LeadCell layout={layout} what="place" role="cell" />
          <LeadCell layout={layout} what="exp" />
          <LeadCell layout={layout} what="sel" />
          {shownCols.map((c, ci) => (
            <div key={c.key} data-label={c.label} data-col={c.key} className={cellClass(c, ci, mobileClass(c, ci))} style={stickyStyle(ci)}>
              <Skeleton width={widthOf(c, i)} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/** The rows of this page; skeleton rows while loading; or that nothing matches, with 「清除篩選」 (onClear) when a search
 *  or filter is on. */
export function BodyRows<R extends Row>({
  model,
  grid,
  rows,
  groups,
  unitOf,
  onToggleGroup,
  onFocusHead,
  idPrefix,
  rowEls,
  reorder,
  onClear,
}: {
  model: RowModel<R>;
  grid: Grid;
  rows: ShownRows<R>;
  /** The rows under headings; null without groups. */
  groups: RowGroup<R>[] | null;
  unitOf: (n: number) => string;
  /** A heading got the keyboard's focus. */
  onFocusHead: (head: HTMLElement) => void;
  /** A heading was pressed; head: its row. */
  onToggleGroup: (group: RowGroup<R>, head: HTMLElement | null) => void;
  idPrefix: string;
  /** Where each row's element is kept by id, for the page's table only (the zoomed one moves nothing). */
  rowEls?: React.RefObject<Record<string, HTMLDivElement | null>>;
  /** Moving rows by hand, on the page's table only. */
  reorder?: Reorder & { enabled: boolean };
  onClear: (() => void) | undefined;
}) {
  const { p } = model.cells;
  const { vis, visIds, start, moves } = rows;
  if (p.loading) return <SkeletonRows layout={model.layout} grid={grid} n={Math.max(1, Math.min(p.pageSize ?? 10, 10))} />;
  if (!vis.length && !groups)
    // A row with one cell, so the table keeps the rows its role needs (ARIA table > rowgroup > row).
    return (
      <div className="ui-dt-emptyrow" role="row">
        <div className="ui-dt-empty" role="cell">
          {p.emptyText || tr('沒有符合的資料')}
          {onClear ? (
            <div>
              <Button onClick={onClear}>{tr('清除篩選')}</Button>
            </div>
          ) : null}
        </div>
      </div>
    );
  const row = (x: Indexed<R>, id: string, i: number, at: number, group?: { id: string; from: number }) => {
    return (
      <BodyRow
        key={id}
        model={model}
        grid={grid}
        row={x.r}
        id={id}
        // Groups have no stripes: they would mix with the headings.
        odd={!group && i % 2 === 1}
        at={at}
        place={at - (group?.from ?? 0)}
        groupId={group?.id}
        move={moves?.[at]}
        idPrefix={idPrefix}
        rowRef={
          rowEls
            ? (el) => {
                rowEls.current[id] = el;
              }
            : undefined
        }
        reorder={reorder ? { ...reorder.rowProps(i), grip: reorder.enabled ? reorder.gripProps(i) : undefined } : undefined}
      />
    );
  };
  if (!groups) return vis.map((x, i) => row(x, visIds[i], i, start + i));
  let drawn = 0;
  return groups.map((g, gi) => {
    const nameId = `${idPrefix}-g-${gi}`;
    return (
      <div key={g.name} role="rowgroup" aria-labelledby={nameId} className="ui-dt-group" id={nameId + '-rows'}>
        <GroupHead
          group={g}
          nameId={nameId}
          rowsId={nameId + '-rows'}
          unit={unitOf(g.rows.length)}
          note={p.groupBy?.note?.(
            g.rows.map((x) => x.r),
            g.name,
          )}
          onToggle={(head) => onToggleGroup(g, head)}
          onFocusHead={onFocusHead}
        />
        {g.open ? g.rows.map((x, k) => row(x, g.ids[k], drawn++, g.from + k, { id: nameId, from: g.from })) : null}
      </div>
    );
  });
}

/** The totals row, over every row the search and filters keep. */
export function TotalRow<R extends Row>({ model, grid, rows, unitOf }: { model: RowModel<R>; grid: Grid; rows: ShownRows<R>; unitOf: (n: number) => string }) {
  const { layout } = model;
  const { totals } = model.cells.p;
  if (!totals || !rows.list.length) return null;
  const kept = rows.list.map((x) => x.r);
  return (
    <div className="ui-dt-row ui-dt-total" role="row" style={grid}>
      <LeadCell layout={layout} what="place" role="cell" />
      <LeadCell layout={layout} what="exp" role="cell" />
      <LeadCell layout={layout} what="sel" role="cell" />
      {layout.shownCols.map((c, ci) => (
        <div
          key={c.key}
          role="cell"
          className={layout.cellClass(c, ci)}
          style={layout.stickyStyle(ci)}
          data-col={c.key}
          // On a phone the totals row is a summary under the cards: each total as 「label value」.
          data-label={ci > 0 && totals[c.key] ? c.label : undefined}
        >
          {totalContent(totals[c.key], kept, c, ci, unitOf)}
        </div>
      ))}
    </div>
  );
}
