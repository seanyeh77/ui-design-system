import * as React from 'react';
import { format } from '../../format';
import { tr, type CountUnit } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretDoubleLeft from '../../icons/ph/caret-double-left';
import phCaretDoubleRight from '../../icons/ph/caret-double-right';
import phCheck from '../../icons/ph/check';
import phCornersOut from '../../icons/ph/corners-out';
import phX from '../../icons/ph/x';
import { cx, monoNums, seenOnly } from '../../internal/util';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { SearchField } from '../SearchField/SearchField';
import { Tabs } from '../Tabs/Tabs';
import { get } from './columns';
import { isActive, matches, type SortLevel } from './filters';
import { FilterButton, FilterChips, MoreMenu, RowCheck, type FilterChip } from './parts';
import { passes } from './rows';
import { SortButton } from './SortButton';
import type { SlashHint } from './toolbarHooks';
import type { DataTableColumn, DataTableProps, Row } from './types';
import type { Conditions } from './useConditions';
import type { ShownRows } from './useRows';
import type { Selection } from './useSelection';

includeIcons(phCaretDoubleLeft, phCaretDoubleRight, phCheck, phCornersOut, phX);

export type UnitOf = (n: number) => string;
/** The table a part belongs to: the page's, or the one in the 「放大表格」 dialog. */
type Root = React.RefObject<HTMLDivElement | null>;

/** The saved views, as tabs above the table. */
export function ViewTabs<R extends Row>({ p, conditions, unitOf }: { p: DataTableProps<R>; conditions: Conditions<R>; unitOf: UnitOf }) {
  if (!p.views) return null;
  return (
    <div className="ui-dt-views" role="tablist" aria-label={tr('檢視')}>
      {p.views.map((v) => {
        const on = v.id === conditions.view;
        const vn = p.rows.filter((r) => !v.filter || v.filter(r)).length;
        return (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={on}
            className={cx('ui-dt-view', on && 'is-on')}
            onClick={() => {
              conditions.setView(v.id);
              conditions.setPage(0);
            }}
          >
            {v.label}{' '}
            <span className="ui-dt-view-n">
              {format.number(vn)}
              <span className="ui-visually-hidden"> {unitOf(vn)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** The summary tabs: the first part of the toolbar (on the same row as the search and buttons when they all fit, see
 *  onerow), or above it when the tools moved into a Card's title row. */
export function SummaryTabs<R extends Row>({
  summary,
  unit,
  loading,
  rows,
  value,
  onChange,
}: {
  summary: NonNullable<DataTableProps<R>['summary']>;
  unit: CountUnit;
  loading: boolean | undefined;
  rows: ShownRows<R>;
  value: string;
  onChange: (v: string) => void;
}) {
  const { sumAll } = rows;
  return (
    <Tabs
      className="ui-dt-summary"
      label={summary.label || tr('依狀態篩選')}
      unit={unit}
      value={value}
      onChange={onChange}
      items={[
        // No counts while loading: 「全部 0」 would be wrong.
        { id: 'all', label: tr('全部'), count: loading ? undefined : sumAll.length },
        ...summary.items.map((it) => ({
          id: String(it.value),
          label: it.label,
          count: loading ? undefined : sumAll.filter((x) => String(get(x.r, summary.key)) === String(it.value)).length,
        })),
      ]}
      hideUnit
    />
  );
}

/** The count of rows. With summary tabs: 「6 / 24 筆」 only while a search or filter keeps fewer rows (「全部 24」 already
 *  says how many). Without them: 「24 筆」 on one page, 「6 / 24 筆」 after a search or filter; with pages the range under
 *  the table says it. Screen readers always have the count (text), shown or not. */
export function rowCount<R extends Row>(p: DataTableProps<R>, rows: ShownRows<R>, unitOf: UnitOf) {
  const n = rows.list.length;
  const total = rows.all.length;
  const filtered = n !== total;
  const text = p.loading
    ? tr('載入中')
    : filtered
      ? format.fractionLabel(n, total, unitOf(total))
      : p.partial
        ? tr('已載入 {n} {unit}', { n: format.number(n), unit: unitOf(n) })
        : `${format.number(n)} ${unitOf(n)}`;
  // Shown 「6 / 24 筆」; read 「24 筆中的 6 筆」, not 「6 斜線 24 筆」. The shown one is drawn by CSS, so the page's text has
  // only the readable one (no 「6 / 24 筆24 筆中的 6 筆」 when copied or read by a tool).
  const seen = () =>
    filtered
      ? seenOnly(tr('{n} / {total} {unit}', { n: '\u0001', total: '\u0002', unit: unitOf(total) }), [format.number(n), format.number(total)])
      : seenOnly(tr(p.partial ? '已載入 {n} {unit}' : '{n} {unit}', { n: '\u0001', unit: unitOf(n) }), [format.number(n)]);
  return { show: filtered || (!p.summary && rows.pages <= 1 && !p.loading), text, seen };
}

/** The toolbar, on the page and again in the 「放大表格」 dialog with the same state. Search on the left; at the right end
 *  the count, then the tools as quiet icons (篩選, 排序, 放大表格 and the settings menu), in accent while in use, and
 *  the page's `action`, the one with words. 「»」 puts the tools not in use away. Without a search field the title goes on
 *  the same row: the caption in front of the tools, or, when the table sits under a Card's title, the tools move into
 *  that title row (inHead). How it wraps depends on the table's own width (container query in DataTable.css). */
export function Toolbar<R extends Row>({
  p,
  cols,
  conditions,
  rows,
  count,
  root,
  place,
  summary,
  onerow,
  narrow,
  slash,
  onSort,
  onResort,
  menu,
  onZoom,
  folded,
  onFold,
  copied,
}: {
  p: DataTableProps<R>;
  cols: DataTableColumn<R>[];
  conditions: Conditions<R>;
  rows: ShownRows<R>;
  count: ReturnType<typeof rowCount>;
  root: Root;
  /** page: above the table. head: in a Card's title row. zoom: in the dialog. */
  place: 'page' | 'head' | 'zoom';
  /** The summary tabs, on the page's own row only. */
  summary: React.ReactNode;
  /** The summary tabs, the search field and the buttons share one row. */
  onerow: boolean;
  narrow: boolean;
  slash: SlashHint;
  onSort: (next: SortLevel[]) => void;
  onResort: () => void;
  menu: React.ComponentProps<typeof MoreMenu<R>>;
  onZoom: (() => void) | undefined;
  /** The tools not in use are put away (the reader's choice). */
  folded: boolean;
  onFold: (folded: boolean) => void;
  copied: boolean;
}) {
  const { search = {} } = p;
  const { filters, values, setFilter, clearFilters, q, setQ, setPage, sort, sortCols, maxSort } = conditions;
  const inZoom = place === 'zoom';
  const onPage = place === 'page';
  const query = { cols, filters, values, q: conditions.mark, searchKeys: search ? search.keys : undefined };
  // Folding puts away the tools that change nothing now; one in use stays, as do the count, the settings and the action.
  // Not on phones, whose row has only the few that are left, nor for a single icon.
  const activeCount = filters.filter((f) => isActive(values[f.key])).length;
  const idle = { filter: filters.length > 0 && !activeCount, sort: sortCols.length > 0 && !sort.length, zoom: !!onZoom && !narrow };
  const tools = [filters.length > 0, sortCols.length > 0, !!onZoom].filter(Boolean).length;
  const canFold = !narrow && tools > 1 && Object.values(idle).some(Boolean);
  // A tool whose panel was opened stays until the tools are folded again: clearing a filter in its own panel must not
  // take the panel's button away.
  const [opened, setOpened] = React.useState<{ filter?: boolean; sort?: boolean }>({});
  const away = canFold && folded;
  return (
    <div className={cx('ui-dt-tools', place === 'head' && 'is-inhead', !!summary && onPage && 'has-summary', onerow && onPage && 'is-onerow')}>
      {summary && onPage ? <div className="ui-dt-sumwrap">{summary}</div> : null}
      {search === false && p.caption && onPage ? <div className="ui-dt-caption">{p.caption}</div> : null}
      {search !== false ? (
        <div className="ui-dt-search" onFocus={() => slash.setFocused(true)} onBlur={() => slash.setFocused(false)}>
          <SearchField
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(0);
            }}
            placeholder={search.placeholder || tr('搜尋')}
            label={search.placeholder || tr('搜尋')}
            aria-keyshortcuts={slash.owner && !inZoom ? '/' : undefined}
            className="ui-dt-searchfield"
          />
          {slash.owner && !inZoom && !narrow && !q && !slash.focused ? (
            <kbd className="ui-dt-kbd" aria-hidden="true">
              /
            </kbd>
          ) : null}
        </div>
      ) : null}
      <div className="ui-dt-actions">
        {count.show ? (
          <span className="ui-dt-result">
            <span aria-hidden="true">{count.seen()}</span>
            <span className="ui-visually-hidden">{count.text}</span>
          </span>
        ) : null}
        {p.holdOrder ? (
          <Button className="ui-dt-resort" disabled={!rows.pending} onClick={onResort}>
            {tr('重新排序')}
            {rows.pending ? <span className="ui-dt-dot" aria-hidden="true" /> : null}
          </Button>
        ) : null}
        {canFold ? (
          <IconButton
            className="ui-dt-tool ui-dt-fold"
            variant="quiet"
            icon={folded ? 'caret-double-left' : 'caret-double-right'}
            label={folded ? tr('顯示所有工具') : tr('收合工具')}
            aria-expanded={!folded}
            onClick={() => {
              setOpened({});
              onFold(!folded);
            }}
          />
        ) : null}
        {filters.length && !(away && idle.filter && !opened.filter) ? (
          <FilterButton
            boundary={root}
            filters={filters}
            values={values}
            activeCount={activeCount}
            count={(f, v) => rows.all.filter((x) => passes(query, x.r, f.key) && matches(f, x.r, f.type === 'list' ? [v] : undefined)).length}
            onChange={setFilter}
            onClear={clearFilters}
            onOpen={() => setOpened((o) => ({ ...o, filter: true }))}
          />
        ) : null}
        {sortCols.length && !(away && idle.sort && !opened.sort) ? (
          <SortButton cols={sortCols} levels={sort} max={maxSort} onChange={onSort} boundary={root} onOpen={() => setOpened((o) => ({ ...o, sort: true }))} />
        ) : null}
        {idle.zoom && !away ? (
          <IconButton className="ui-dt-tool ui-dt-zoombtn" variant="quiet" icon="corners-out" label={tr('放大表格')} onClick={onZoom} />
        ) : null}
        {narrow ? null : <MoreMenu {...menu} />}
        {p.action && !inZoom ? <div className="ui-dt-primary">{p.action}</div> : null}
        {copied && !narrow ? (
          <span className="ui-dt-copied" aria-hidden="true">
            <Icon name="check" size={16} />
            {tr('已複製')}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** The applied conditions as removable chips under the toolbar: 「狀態：失敗 ×」, one per picked option or range. */
export function ConditionChips<R extends Row>({ conditions, root }: { conditions: Conditions<R>; root: Root }) {
  const { filters, values, setFilter, clearFilters } = conditions;
  const chips: FilterChip[] = [];
  for (const f of filters) {
    const v = values[f.key];
    if (!v || !isActive(v)) continue;
    if (Array.isArray(v))
      for (const val of v)
        chips.push({
          id: f.key + '=' + val,
          text: tr('{name}：{value}', { name: f.label, value: f.options.find((o) => String(o.value) === val)?.label ?? val }),
          remove: () =>
            setFilter(
              f.key,
              v.filter((x) => x !== val),
            ),
        });
    else {
      const range = v.min && v.max ? tr('{a} 至 {b}', { a: v.min, b: v.max }) : v.min ? tr('{a} 以上', { a: v.min }) : tr('{b} 以下', { b: v.max });
      chips.push({ id: f.key, text: tr('{name}：{value}', { name: f.label, value: range }), remove: () => setFilter(f.key, undefined) });
    }
  }
  return (
    <FilterChips
      chips={chips}
      onClear={clearFilters}
      filterButton={() => root.current?.querySelector<HTMLElement>('.ui-dt-filterbtn') ?? root.current?.querySelector<HTMLElement>('.ui-dt-fold') ?? null}
    />
  );
}

/** While rows are selected: the count, the bulk actions and 「取消選取」 in a toolbar above the table (not a row of the
 *  table: the header row and its column headers stay). */
export function BulkBar({
  selection,
  narrow,
  unitOf,
  actions,
}: {
  selection: Selection;
  narrow: boolean;
  unitOf: UnitOf;
  actions: (ids: string[], clear: () => void) => React.ReactNode;
}) {
  const { selIds, clear } = selection;
  const unit = unitOf(selIds.length);
  return (
    <div className="ui-dt-bulk" role="toolbar" aria-label={tr('已選 {n} {unit}', { n: selIds.length, unit })}>
      <span className="ui-dt-bulk-lead">
        {/* Phone cards hide the header row and its 「全選」: the bar carries it, in the rows' checkbox column. */}
        {narrow ? <RowCheck v={selection.all} label={tr('全選')} onClick={selection.toggleAll} /> : null}
        <span className="ui-dt-bulk-count">{monoNums(tr('已選 {n} {unit}', { n: '\u0001', unit }), [format.number(selIds.length)])}</span>
      </span>
      <span className="ui-dt-bulk-actions">{actions(selIds, clear)}</span>
      <button type="button" className="ui-dt-bulk-close" aria-label={tr('取消選取')} onClick={clear}>
        <Icon name="x" size={16} />
      </button>
    </div>
  );
}
