import * as React from 'react';
import { createPortal } from 'react-dom';
import { announce } from '../../announce';
import { plainMinus } from '../../format';
import { tr, unitFor, type CountUnit } from '../../i18n';
import { devWarn } from '../../internal/dev';
import { moveBlock, useReorder } from '../../internal/reorder';
import { useScrollHint } from '../../internal/scrollHint';
import { ColumnsBeside } from './ColumnsBeside';
import { useStored } from '../../internal/stored';
import { TableDialog, markdownTable } from '../../internal/tableTools';
import { TOUCH_ONLY, cssZoom, cx, useMedia, useNarrow, watchSize, useWidth } from '../../internal/util';
import { BodyRows, TotalRow, type RowModel } from './Body';
import { CARDS_BELOW, COMPACT_BELOW, columnLayout, get } from './columns';
import { checkProps } from './devChecks';
import { cellText, isActive, rowText, type SortLevel } from './filters';
import { HeadChecks, HeaderRow } from './Header';
import { sortSentence } from './SortButton';
import { Pages } from './Pages';
import { BulkBar, ConditionChips, SummaryTabs, Toolbar, ViewTabs, rowCount } from './Toolbar';
import { hasPlace } from './rows';
import { useCopyTable, useSlashHint } from './toolbarHooks';
import type { DataTableProps, Row, RowOpenNeedsHref } from './types';
import { useConditions } from './useConditions';
import { useGroups } from './useGroups';
import { useMeasured } from './useMeasured';
import { useChangedFlash, useRowMotion } from './useRowMotion';
import { toHead, usePickedRow } from './usePickedRow';
import { useRows } from './useRows';
import { useSelection } from './useSelection';

export type {
  DataTableColumn,
  DataTableFilter,
  DataTableGroupBy,
  DataTableHeaderCheck,
  DataTableProps,
  DataTableView,
  FilterOption,
  FilterValue,
  RangeValue,
  Row,
  RowKey,
  Total,
} from './types';

// Stored column choices and widths (storageKey): an object, else the default.
const NO_TOGGLED: Record<string, boolean> = {};
const parseObject = (raw: string) => {
  const v: unknown = JSON.parse(raw);
  if (!v || typeof v !== 'object') throw new Error('not an object');
  return v;
};
const parseToggled = (raw: string) => parseObject(raw) as Record<string, boolean>;
const parseFolded = (raw: string) => raw === '1';
const parseWidths = (raw: string) => parseObject(raw) as Record<string, number>;

/** The table for records: sort, search, filters, page numbers, selection with a bulk bar, row actions. Cards (one per
 *  row) on phones, and wherever the table itself is under 960 px and too narrow for its columns at their least widths
 *  (a settings page, a side panel): its own width decides, not the screen's. */
export function DataTable<R extends Row = Record<string, unknown>>(p: DataTableProps<R> & RowOpenNeedsHref<R>) {
  const { columns: colsIn, rows, pageSize = 10, search = {}, stickyFirst: sticky = false } = p;
  // The checkboxes are for the bulk actions.
  const selectable = !!p.bulkActions;
  // Rows the person orders by hand have no column sort: a sort would hide that order and turn the grips off, so with
  // onReorder no heading sorts and there is no 「排序」 button.
  const reorderable = !!p.onReorder;
  const cols = React.useMemo(() => (reorderable ? colsIn.map((c) => ({ ...c, sortable: false })) : colsIn), [colsIn, reorderable]);
  const countUnit: CountUnit = p.unit ?? '筆';
  const unitOf = (n: number) => unitFor(countUnit, n);
  // A new resetKey starts the table's state again, each part in its own hook: this render's result is dropped.
  const [resetKey, setResetKey] = React.useState(p.resetKey);
  const resetting = resetKey !== p.resetKey;
  if (resetting) setResetKey(p.resetKey);
  const conditions = useConditions(p, cols, resetting);
  const { sort } = conditions;
  checkProps(p, conditions.filters);
  // Columns people turned on or off in the 「欄位」 menu; the others follow their own `hidden`. Remembered under storageKey.
  const { storageKey } = p;
  const colsKey = storageKey ? 'ui-dt-cols:' + storageKey : null;
  // None on the server and the first browser render, then the stored choice (useStored); an empty choice is removed.
  const [toggled, setToggled] = useStored<Record<string, boolean>>(colsKey ?? undefined, parseToggled, NO_TOGGLED, (t) =>
    Object.keys(t).length ? JSON.stringify(t) : null,
  );
  // Rows opened with the caret on the left: their long columns in full, below the row.
  const [opened, setOpened] = React.useState<Record<string, boolean>>({});
  if (resetting) {
    // Remembered columns (storageKey) are the reader's own, like the widths: a new data set keeps them.
    if (!colsKey) setToggled({});
    setOpened({});
  }
  const phone = useNarrow();
  const touch = useMedia(TOUCH_ONLY);
  const uid = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  // Cards on a phone, and wherever the table itself is too narrow for its columns at their least widths (a settings
  // page, a side panel): its own width decides, not the screen's. Only below CARDS_BELOW: a wide data table on a
  // desktop keeps its columns and scrolls sideways. tableMin is the least width the columns asked for, from the last
  // render as a table.
  const [boxW, setBoxW] = React.useState(0);
  const [tableMin, setTableMin] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    // A hidden table (a closed tab or panel) keeps its last width: cards do not turn into a table and back.
    return watchSize(el, () => setBoxW(Math.round(el.getBoundingClientRect().width / cssZoom(el))));
  }, []);
  const narrow = p.cards !== false && (phone || (boxW > 0 && boxW < CARDS_BELOW && boxW < tableMin));
  const compact = p.cards === false && boxW > 0 && boxW < COMPACT_BELOW;
  // A2: widths readers dragged (px per column key); null = width and grow decide. Remembered under storageKey.
  const [widths, setWidths] = useStored<Record<string, number> | null>(storageKey ? 'ui-dt-width:' + storageKey : undefined, parseWidths, null);
  // The toolbar's icons not in use are put away (「»」): the reader's own choice, remembered like the widths.
  const [folded, setFolded] = useStored<boolean>(storageKey ? 'ui-dt-tools:' + storageKey : undefined, parseFolded, false, (v) => (v ? '1' : null));
  const [dragging, setDragging] = React.useState(false);
  // In the 「放大表格」 dialog: open, and the widths dragged there (not kept; the page's widths stay).
  const [zoomed, setZoomed] = React.useState(false);
  const [zoomWidths, setZoomWidths] = React.useState<Record<string, number> | null>(null);
  const zoomRef = React.useRef<HTMLDivElement>(null);
  // Without a search field, a table right under a Card's title puts its tools in that title row instead of a row of
  // their own: the Card's head element, found after the first render.
  const [headSlot, setHeadSlot] = React.useState<HTMLElement | null>(null);
  const noSearch = search === false && !p.caption;
  React.useLayoutEffect(() => {
    const prev = noSearch ? rootRef.current?.previousElementSibling : null;
    setHeadSlot(prev instanceof HTMLElement && prev.classList.contains('ui-card-head') && prev.parentElement?.classList.contains('ui-card') ? prev : null);
  }, [noSearch]);
  // A Card head with only buttons above the table (the old way to place 「新增」) leaves a row of its own for one button.
  React.useEffect(() => {
    const prev = rootRef.current?.previousElementSibling;
    devWarn(
      prev?.classList.contains('ui-card-head') && !prev.querySelector('.ui-card-title') && prev.querySelector('.ui-card-actions'),
      'DataTable',
      "the Card around this table has actions but no title, so its one button takes a row of its own above the table. Pass the page's primary action to DataTable's action instead: it goes at the right end of the toolbar.",
    );
  }, []);
  const hidden: Record<string, boolean> = {};
  cols.forEach((c, i) => (hidden[c.key] = i > 0 && (toggled[c.key] ?? !!c.hidden)));
  const shownCols = cols.filter((c) => !hidden[c.key]);
  const { ref: scrollRef, more: scrollMore, overflows, onScroll } = useScrollHint();
  const viewW = useWidth(scrollRef);
  const zoomScroll = React.useRef<HTMLDivElement>(null);
  // The columns not fully in view, on the page and in the 「放大表格」 dialog: their numbers are not drawn.
  const [cut, setCut] = React.useState<string[]>([]);
  const [zoomCut, setZoomCut] = React.useState<string[]>([]);
  React.useImperativeHandle(p.scrollRef, () => scrollRef.current as HTMLDivElement, [scrollRef]);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const rowEls = React.useRef<Record<string, HTMLDivElement | null>>({});

  const filtering = !!conditions.q || conditions.filters.some((f) => isActive(conditions.values[f.key]));
  const allShown = useRows(p, conditions, unitOf);
  const grouping = useGroups(p, allShown, filtering ? conditions.shownKey : null, resetting);
  const { vis, visIds } = grouping;
  // The rows drawn: those of the open groups.
  const shown = { ...allShown, vis, visIds };
  const { list } = shown;
  const keepHead = usePickedRow(scrollRef, p.value, visIds);
  const selection = useSelection({
    enabled: selectable,
    ids: shown.ids,
    visIds,
    anchorKey: `${conditions.shownKey}|${conditions.sortKey}|${pageSize}`,
    resetting,
    unitOf,
  });
  useChangedFlash(bodyRef, rows, conditions.memoCols, p.holdOrder);
  const capture = useRowMotion(bodyRef, rowEls, visIds);
  // Reorder: the shown page's rows, back into their own places in rows (a filtered page keeps the hidden rows where
  // they are). Not while a column sorts the table (its order is not the rows' own) or a row's details are open.
  const canReorder = !!p.onReorder && !p.groupBy && !sort.length && !visIds.some((id) => opened[id]);
  const reorder = useReorder({
    rows: vis.map(() => ({ level: 0, block: 0 })),
    enabled: canReorder,
    rowEls: () => visIds.map((id) => rowEls.current[id]).filter((el): el is HTMLDivElement => !!el),
    names: vis.map((x) => (shownCols[0] ? String(cellText(shownCols[0], get(x.r, shownCols[0].key)) ?? '') : '')),
    onDrop: ({ from, to }) => {
      const moved = moveBlock(vis, from, 0, to);
      const next = [...rows];
      vis.forEach((x, k) => (next[x.i] = moved[k].r));
      const row = vis[from].r;
      p.onReorder?.(next, { row, from: vis[from].i, to: vis[to].i });
    },
  });
  const measured = useMeasured({
    rootRef,
    narrow,
    resetKey,
    resetting,
    contentKey: `${visIds.join('\u0001')}|${shownCols.map((c) => c.key).join(',')}|${list.length}|${conditions.q}|${!!p.totals}|${folded}`,
    rows,
    widths,
    dragging,
  });

  // A caret on the left of each row when there are long columns (desktop; phone cards have 「顯示全部」).
  // Columns whose whole text the row's details show: long ones, and short ones with fullText.
  const longCols = shownCols.filter((c) => c.long || c.fullText);
  // A long column only needs the caret while a cell on the page is cut (measured; null until measured, and where
  // layout cannot be measured). fullText always says more than the cell, so it keeps the caret. An open row keeps it.
  const expander =
    !narrow && ((longCols.length > 0 && (measured.clipped !== false || longCols.some((c) => c.fullText) || visIds.some((id) => opened[id]))) || !!p.details);
  const layout = columnLayout({ shownCols, measured, compact, place: !!p.place, expander, selectable, sticky, boxW });
  // As a table: remember what its columns need (read at once, so a table that does not fit turns into cards before it
  // paints squeezed).
  const leastW = layout.leastWidth;
  if (!narrow && leastW !== tableMin) setTableMin(leastW);

  const changeSort = (next: SortLevel[]) => {
    capture('sort');
    conditions.setSort(next);
    announce(sortSentence(next, conditions.sortCols));
  };
  // 「重新排序」: the held order gives way to the sorted one, the rows moving to their new places.
  const resort = () => {
    capture('sort');
    shown.release();
    announce(tr('已重新排序'));
  };
  const goPage = (n: number) => {
    if (n === shown.pageNow || n < 0 || n >= shown.pages) return;
    capture(n > shown.pageNow ? 'next' : 'prev');
    conditions.setPage(n);
  };
  // C2: every row the search and filters keep (all pages, in the current order), as a Markdown table.
  const copyMarkdown = () => {
    const all = list.map((x) => x.r);
    if (typeof p.copy === 'function') return p.copy(all);
    return markdownTable(
      shownCols.map((c) => c.label),
      all.map((r) => shownCols.map((c) => String(c.fullText?.(r) ?? c.searchText?.(r) ?? rowText(c, r)))),
    );
  };
  const { copied, copy } = useCopyTable(copyMarkdown, p.onCopyError);
  // 「/」 focuses the search field of the first table on the page that has one; that table shows the 「/」 hint.
  const slash = useSlashHint(rootRef, search !== false && p.toolbar !== false && p.searchShortcut !== false);

  // The parts drawn on the page, and again in the 「放大表格」 dialog with the same state: the toolbar, the table and the
  // page numbers.
  const summary = p.summary ? (
    <SummaryTabs
      summary={p.summary}
      unit={countUnit}
      loading={p.loading}
      rows={shown}
      value={conditions.sumVal}
      onChange={(v) => {
        capture('sort');
        conditions.setSumVal(v);
        conditions.setPage(0);
      }}
    />
  ) : null;
  const count = rowCount(p, shown, unitOf);
  const toolbar = (place: 'page' | 'head' | 'zoom') => (
    <Toolbar
      p={p}
      cols={cols}
      conditions={conditions}
      rows={shown}
      count={count}
      root={place === 'zoom' ? zoomRef : rootRef}
      place={place}
      summary={summary}
      onerow={measured.onerow && !narrow}
      narrow={narrow}
      slash={slash}
      onSort={changeSort}
      onResort={resort}
      menu={{
        columns:
          p.columnMenu !== false && cols.length > 2
            ? {
                cols,
                hidden,
                onToggle: (k) => setToggled({ ...toggled, [k]: !hidden[k] }),
                onReset: () => {
                  setToggled({});
                  setWidths(null);
                  setZoomWidths(null);
                  announce(tr('已還原預設的欄位與欄寬'));
                },
              }
            : undefined,
        onCopy: p.copy !== false ? copy : undefined,
      }}
      onZoom={p.zoom !== false && place !== 'zoom' ? () => setZoomed(true) : undefined}
      folded={folded}
      onFold={setFolded}
      copied={copied}
    />
  );
  const bulk = p.bulkActions && selection.selIds.length ? <BulkBar selection={selection} narrow={narrow} unitOf={unitOf} actions={p.bulkActions} /> : null;
  const placeLabel = typeof p.place === 'string' ? p.place : tr('名次');
  const model: RowModel<R> = {
    layout,
    cells: { p, hidden, mark: conditions.mark, standings: shown.standings, touch, narrow },
    selection,
    placeLabel,
    placed: p.place ? hasPlace(p.columns, conditions.sort) : () => true,
    narrow,
    longCols,
    opened,
    setOpened,
  };
  const table = (inZoom: boolean) => {
    const even = inZoom || narrow || widths ? null : layout.evenly(viewW);
    const grid = layout.grid(inZoom ? zoomWidths : widths, even);
    // Whole columns at rest: nothing to leave out, and nothing blinks while it scrolls.
    const part = inZoom ? zoomCut : overflows && !narrow && !even?.snap ? cut : [];
    const drawn: RowModel<R> = part.length
      ? { ...model, layout: { ...layout, cellClass: (c, ci, ...more) => layout.cellClass(c, ci, part.includes(c.key) && 'is-part', ...more) } }
      : model;
    return (
      <div className={cx('ui-dt-scroller', scrollMore && !narrow && !inZoom && 'has-more')}>
        <div
          className={cx('ui-dt-scroll', shown.pages > 1 && 'is-paged', even?.snap && 'is-snap')}
          style={even?.snap ? { scrollPaddingLeft: even.start } : undefined}
          ref={inZoom ? zoomScroll : scrollRef}
          onScroll={inZoom ? undefined : onScroll}
        >
          {narrow && !inZoom ? <HeadChecks cols={shownCols} /> : null}
          <div className="ui-dt-table" role="table" aria-label={p.label || p.caption} aria-busy={p.loading || undefined}>
            <HeaderRow
              layout={layout}
              grid={grid}
              placeLabel={placeLabel}
              conditions={conditions}
              onSort={changeSort}
              selection={selection}
              root={inZoom ? zoomRef : rootRef}
              widths={inZoom ? zoomWidths : widths}
              setWidths={inZoom ? setZoomWidths : setWidths}
              onDragging={setDragging}
              heads={measured.heads}
              narrow={narrow}
              touch={touch}
            />
            <div ref={inZoom ? undefined : bodyRef} className="ui-dt-body" role={grouping.groups ? undefined : 'rowgroup'}>
              <BodyRows
                model={drawn}
                grid={grid}
                rows={shown}
                groups={grouping.groups}
                unitOf={unitOf}
                onFocusHead={(head) => toHead(scrollRef, head)}
                onToggleGroup={(g, head) => {
                  keepHead(head);
                  grouping.toggle(g);
                }}
                idPrefix={inZoom ? uid + 'z' : uid}
                rowEls={inZoom ? undefined : rowEls}
                reorder={inZoom ? undefined : { ...reorder, enabled: canReorder }}
                onClear={filtering ? conditions.clearAll : undefined}
              />
            </div>
            <TotalRow model={drawn} grid={grid} rows={shown} unitOf={unitOf} />
          </div>
        </div>
      </div>
    );
  };
  const pages = <Pages rows={shown} pageSize={pageSize} loading={p.loading} partial={p.partial} unitOf={unitOf} onPage={goPage} />;

  return (
    <div
      ref={rootRef}
      className={cx(
        'ui-dt',
        narrow && 'is-cards',
        p.cards === false && 'is-tableonly',
        grouping.groups && 'is-grouped',
        p.density === 'compact' && 'is-compact',
        p.groupBy?.header === 'band' && 'is-band',
        p.fill && 'is-fill',
        selection.selIds.length > 0 && 'has-sel',
        !!p.rowActions && 'has-acts',
        p.className,
      )}
      style={p.rowActions ? ({ '--dt-acts-w': (measured.actsW ?? 72) + 'px' } as React.CSSProperties) : undefined}
      // Selected text copied with the keyboard or the menu: 「−」 goes out as 「-」, so a spreadsheet reads the number.
      onCopy={(e) => {
        const text = typeof window !== 'undefined' ? (window.getSelection()?.toString() ?? '') : '';
        if (!text.includes('\u2212') || !e.clipboardData) return;
        e.preventDefault();
        e.clipboardData.setData('text/plain', plainMinus(text));
      }}
    >
      {p.caption && search !== false ? <div className="ui-dt-caption">{p.caption}</div> : null}
      <ViewTabs p={p} conditions={conditions} unitOf={unitOf} />
      {/* Measures the text's size (see the measuring effect): its text is drawn by CSS, so it is not in the page's text. */}
      <span className="ui-dt-probe" aria-hidden="true" />
      {summary && (headSlot || p.toolbar === false) ? <div className="ui-dt-top">{summary}</div> : null}
      {p.toolbar === false ? null : headSlot ? createPortal(toolbar('head'), headSlot) : toolbar('page')}
      <ConditionChips conditions={conditions} root={rootRef} />
      {/* The count for screen readers when it is not shown (summary tabs or the page range say it on screen). */}
      {count.show && p.toolbar !== false ? null : <span className="ui-visually-hidden">{count.text}</span>}
      {bulk}
      {table(false)}
      {/* Cards never scroll sideways: the answer measured for the table is not theirs. */}
      {overflows && !narrow ? <ColumnsBeside box={scrollRef} cols={shownCols} sticky={sticky} onCut={setCut} /> : null}
      {pages}
      <TableDialog open={zoomed} onClose={() => setZoomed(false)} title={p.caption || p.label}>
        <div
          ref={zoomRef}
          className={cx(
            'ui-dt ui-dt-zoomed',
            grouping.groups && 'is-grouped',
            p.density === 'compact' && 'is-compact',
            p.groupBy?.header === 'band' && 'is-band',
          )}
        >
          {p.toolbar === false ? null : toolbar('zoom')}
          <ConditionChips conditions={conditions} root={zoomRef} />
          {bulk}
          {table(true)}
          <ColumnsBeside box={zoomScroll} cols={shownCols} sticky={sticky} onCut={setZoomCut} />
          {pages}
        </div>
      </TableDialog>
    </div>
  );
}
