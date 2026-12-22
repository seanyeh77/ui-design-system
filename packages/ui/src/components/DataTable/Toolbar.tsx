import * as React from 'react';
import { format } from '../../format';
import { tr, type CountUnit } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretLeft from '../../icons/ph/caret-left';
import phCaretRight from '../../icons/ph/caret-right';
import phCheck from '../../icons/ph/check';
import phX from '../../icons/ph/x';
import { cx, monoNums, seenOnly } from '../../internal/util';
import { Button } from '../Button/Button';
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

includeIcons(phCaretLeft, phCaretRight, phCheck, phX);

type UnitOf = (n: number) => string;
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
  const text = p.loading ? tr('載入中') : filtered ? format.fractionLabel(n, total, unitOf(total)) : `${format.number(n)} ${unitOf(n)}`;
  // Shown 「6 / 24 筆」; read 「24 筆中的 6 筆」, not 「6 斜線 24 筆」. The shown one is drawn by CSS, so the page's text has
  // only the readable one (no 「6 / 24 筆24 筆中的 6 筆」 when copied or read by a tool).
  const seen = () =>
    filtered
      ? seenOnly(tr('{n} / {total} {unit}', { n: '\u0001', total: '\u0002', unit: unitOf(total) }), [format.number(n), format.number(total)])
      : seenOnly(tr('{n} {unit}', { n: '\u0001', unit: unitOf(n) }), [format.number(n)]);
  return { show: filtered || (!p.summary && rows.pages <= 1 && !p.loading), text, seen };
}

/** The toolbar, on the page and again in the 「放大表格」 dialog with the same state. One row of tools: search, 「篩選」,
 *  the count, 「排序」 and 「⋯」 (欄位, 複製成 Markdown, 放大表格), every one 40 px tall. Without a search field the title
 *  goes on the same row: the caption in front of the tools, or, when the table sits under a Card's title, the tools
 *  move into that title row (inHead). How it wraps depends on the table's own width (container query in styles.css). */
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
  copied: boolean;
}) {
  const { search = {} } = p;
  const { filters, values, setFilter, clearFilters, q, setQ, setPage, sort, sortCols, maxSort } = conditions;
  const inZoom = place === 'zoom';
  const onPage = place === 'page';
  const query = { cols, filters, values, q: conditions.mark, searchKeys: search ? search.keys : undefined };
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
        {filters.length ? (
          <FilterButton
            boundary={root}
            filters={filters}
            values={values}
            activeCount={filters.filter((f) => isActive(values[f.key])).length}
            count={(f, v) => rows.all.filter((x) => passes(query, x.r, f.key) && matches(f, x.r, f.type === 'list' ? [v] : undefined)).length}
            onChange={setFilter}
            onClear={clearFilters}
          />
        ) : null}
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
        {sortCols.length ? <SortButton cols={sortCols} levels={sort} max={maxSort} onChange={onSort} boundary={root} /> : null}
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
  return <FilterChips chips={chips} onClear={clearFilters} filterButton={() => root.current?.querySelector<HTMLElement>('.ui-dt-filterbtn') ?? null} />;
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

/** Under the table: the range of rows on this page and the page numbers. One page: the count above the table already
 *  says how many rows there are, so nothing. While loading the count is not known yet: no range from the rows of before. */
export function Pages<R extends Row>({
  rows,
  pageSize,
  loading,
  unitOf,
  onPage,
}: {
  rows: ShownRows<R>;
  pageSize: number;
  loading: boolean | undefined;
  unitOf: UnitOf;
  onPage: (n: number) => void;
}) {
  const { pages, pageNow, start } = rows;
  const n = rows.list.length;
  if (pages <= 1 || loading) return null;
  return (
    <div className="ui-dt-foot">
      <span className="ui-dt-range">
        {monoNums(tr('第 {a} 至 {b} {unit}，共 {n} {unit}', { a: '\u0001', b: '\u0002', n: '\u0003', unit: unitOf(n) }), [
          start + 1,
          Math.min(n, start + pageSize),
          format.number(n),
        ])}
      </span>
      <nav className="ui-dt-pages" aria-label={tr('分頁')}>
        <button type="button" className="ui-dt-page" aria-label={tr('上一頁')} disabled={pageNow === 0} onClick={() => onPage(pageNow - 1)}>
          <Icon name="caret-left" size={16} />
        </button>
        {Array.from({ length: pages }, (_, i) => (
          <button
            key={i}
            type="button"
            className={cx('ui-dt-page', i === pageNow && 'is-on')}
            aria-current={i === pageNow ? 'page' : undefined}
            onClick={() => onPage(i)}
          >
            {String(i + 1)}
          </button>
        ))}
        <button type="button" className="ui-dt-page" aria-label={tr('下一頁')} disabled={pageNow >= pages - 1} onClick={() => onPage(pageNow + 1)}>
          <Icon name="caret-right" size={16} />
        </button>
      </nav>
    </div>
  );
}
