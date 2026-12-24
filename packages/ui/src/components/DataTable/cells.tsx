import * as React from 'react';
import { format, isoDay } from '../../format';
import { tr } from '../../i18n';
import { DEV, devWarn } from '../../internal/dev';
import { TrendIcon } from '../../internal/glyphs';
import { sumOf } from '../../internal/sum';
import { cx, monoNums, nodeText } from '../../internal/util';
import { changeDir } from '../Change/Change';
import { RelativeTime } from '../RelativeTime/RelativeTime';
import { Tooltip } from '../Tooltip/Tooltip';
import { get } from './columns';
import { asDate, cellText, isDateCol, isMissing, rowText } from './filters';
import { FullText, LongText, markMatch } from './parts';
import type { Standings } from './rows';
import type { DataTableColumn, DataTableProps, Row, Total } from './types';

/** What every cell of the table is drawn with. */
export interface CellContext<R extends Row> {
  p: DataTableProps<R>;
  /** Columns turned off, by key. */
  hidden: Record<string, boolean>;
  /** The searched text, marked where it matches; '' without a search. */
  mark: string;
  standings: Standings<R>;
  touch: boolean;
  /** Drawn as cards: on a phone, or in a box too narrow for the columns. */
  narrow: boolean;
}

// Ctrl, ⌘, Shift or the middle button: a link opens in a new tab or window.
export const newTab = (e: React.MouseEvent) => e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1;

// <time dateTime>: a date alone for 'date', the moment for the others.
const isoOf = (d: Date, dateOnly: boolean) => (dateOnly ? isoDay(d) : d.toISOString());

/** A date with its time, 「2026/11/18（三）04:51」: the date and the time each stay whole, and a phone card that has no
 *  room for both breaks the line between them only. Text without 「）」 (other locales, 「2 小時前」) as it is. */
function dateParts(text: string, mark: string): React.ReactNode {
  const i = text.indexOf('）');
  if (i < 0 || i === text.length - 1) return markMatch(text, mark);
  return (
    <>
      <span className="ui-dt-nowrap">{markMatch(text.slice(0, i + 1), mark)}</span>
      <wbr />
      <span className="ui-dt-nowrap">{markMatch(text.slice(i + 1), mark)}</span>
    </>
  );
}

// A relative date's full date and time: in a Tooltip on hover and as the cell's description (no extra tab stop).
export const absDate = <R extends Row>(r: R, c: DataTableColumn<R>) => {
  if (c.format !== 'relative' || c.render) return '';
  const d = asDate(get(r, c.key));
  const abs = d ? format.dateTime(d) : '';
  return abs && abs !== format.relative(d) ? abs : '';
};
/** What a cell shows: the column's own render, or its field formatted. */
export function cellValue<R extends Row>({ mark, standings, touch }: CellContext<R>, r: R, c: DataTableColumn<R>): React.ReactNode {
  const raw = get(r, c.key);
  let v: React.ReactNode;
  if (c.render) v = c.render(r);
  else if (isDateCol(c) && asDate(raw)) {
    const d = asDate(raw) as Date;
    const abs = absDate(r, c);
    // Relative times stay current (one shared minute timer) and render the same on the server and at hydration.
    const t =
      c.format === 'relative' ? (
        <RelativeTime className="ui-dt-time" value={d}>
          {(text) => dateParts(text, mark)}
        </RelativeTime>
      ) : (
        <time className="ui-dt-time" dateTime={isoOf(d, c.format === 'date')}>
          {dateParts(String(cellText(c, raw) ?? ''), mark)}
        </time>
      );
    v = abs ? (
      <Tooltip label={abs} describe={false} disabled={touch}>
        {t}
      </Tooltip>
    ) : (
      t
    );
  } else if (c.standing && typeof raw === 'number' && !isMissing(raw) && standings[c.key]) {
    // standing: bar, number, unit and place, each as wide in every row of the column (see DataTable.css).
    const s = standings[c.key];
    const n = s.rank.get(r);
    // Against the best value: the best is a full bar, half as good half a bar (at least 4 %, so every value shows).
    const rel = c.better === 'lower' ? (raw > 0 && s.best > 0 ? s.best / raw : raw <= s.best ? 1 : 0) : s.best > 0 ? raw / s.best : 0;
    const w = Math.max(4, Math.min(100, Math.round(rel * 100)));
    v = (
      <span className="ui-dt-standing" style={{ '--dt-nw': s.nw, '--dt-rw': s.rw } as React.CSSProperties}>
        <span className="ui-dt-bar" aria-hidden="true">
          <span style={{ width: w + '%' }} />
        </span>
        <span className="ui-dt-standing-n">{markMatch(rowText({ ...c, unit: undefined }, r), mark)}</span>
        <span className="ui-unit">{c.unit ?? ''}</span>
        <span className={cx('ui-dt-rank', n !== undefined && n <= 3 && 'is-top')}>
          {n !== undefined ? (
            <>
              <span aria-hidden="true">#{n}</span>
              <span className="ui-visually-hidden">{tr('，第 {n} 名', { n })}</span>
            </>
          ) : null}
        </span>
      </span>
    );
  } else if (c.unit && !isMissing(raw))
    // One inline element: the cell is a flex box, which drops a bare space between the number and the unit.
    v = (
      <span className="ui-dt-qty">
        {markMatch(rowText({ ...c, unit: undefined }, r), mark)} <span className="ui-unit">{c.unit}</span>
      </span>
    );
  else if (isMissing(raw))
    // Nothing to show: a quiet dash, so an empty cell does not read as content.
    v = <span className="ui-dt-none">{cellText(c, raw)}</span>;
  else v = markMatch(rowText(c, r), mark);
  // sign: a signed figure in the market or income / expense color (as Change); 「+」 comes from cellText.
  if (c.sign && typeof raw === 'number') {
    const dir = changeDir(raw, c.format === 'money' ? 0 : (c.decimals ?? 0));
    v = (
      <span className={cx('ui-change', 'is-' + dir)} data-kind={c.sign}>
        {c.sign === 'market' && dir !== 'flat' ? (
          <span className="ui-change-arrow" aria-hidden="true">
            <TrendIcon up={dir === 'up'} />
          </span>
        ) : null}
        {v}
      </span>
    );
  }
  return v;
}

/** The whole cell: its value, long or with a whole text behind it, the first one a link to the row's page, and the
 *  second line. */
export function cellContent<R extends Row>(ctx: CellContext<R>, r: R, c: DataTableColumn<R>, ci: number, id: string): React.ReactNode {
  const { p, hidden } = ctx;
  let v = c.long ? <LongText narrow={ctx.narrow}>{cellValue(ctx, r, c)}</LongText> : cellValue(ctx, r, c);
  if (c.fullText) v = <FullText text={c.fullText(r)}>{v}</FullText>;
  if (ci === 0 && p.rowHref)
    v = (
      <a
        className="ui-dt-rowlink"
        href={p.rowHref(r)}
        onClick={
          p.onRowOpen
            ? (e) => {
                if (newTab(e)) return;
                e.preventDefault();
                p.onRowOpen?.(r, e);
              }
            : undefined
        }
      >
        {v}
      </a>
    );
  else if (ci === 0 && p.onChange)
    // The row's button: the keyboard's way to select the row (a click anywhere on it does the same).
    v = (
      <button
        type="button"
        className="ui-dt-rowlink ui-dt-rowpick"
        aria-pressed={p.rowPopup ? undefined : id === p.value}
        aria-haspopup={p.rowPopup}
        aria-current={(p.rowPopup && id === p.value) || undefined}
        onClick={() => p.onChange?.(id, r)}
      >
        {v}
      </button>
    );
  if (ci === 0 && p.isMine?.(r))
    v = (
      <>
        {v}
        <span className="ui-dt-mine">{p.mineLabel ?? tr('你')}</span>
      </>
    );
  const given = (x: React.ReactNode) => x != null && x !== '' && x !== false;
  const sub = c.secondary?.(r);
  const phone = c.phoneSecondary?.(r);
  if (!given(sub) && !given(phone)) return v;
  if (DEV && given(phone)) {
    // phoneSecondary takes secondary's place on a card; what it says should not show twice on the card.
    const said = nodeText(phone).trim();
    const again = p.columns.filter(
      (o) =>
        o.key !== c.key &&
        o.mobile !== 'hide' &&
        !hidden[o.key] &&
        (() => {
          const t = rowText(o, r).trim();
          return t.length >= 2 && t !== '-' && said.includes(t);
        })(),
    );
    devWarn(
      again.length > 0,
      'DataTable',
      () =>
        `phoneSecondary of 「${c.label}」 repeats ${again.map((o) => `「${o.label}」`).join(', ')}, which the card also shows as a field. Give ${again.length > 1 ? 'those columns' : 'that column'} mobile: 'hide'.`,
    );
    devWarn(
      given(sub) && nodeText(sub).trim() === said,
      'DataTable',
      `secondary and phoneSecondary of 「${c.label}」 say the same: phoneSecondary replaces secondary on phone cards, so drop phoneSecondary.`,
    );
  }
  // On a card, phoneSecondary takes secondary's place (is-desk: the desktop row only); on desktop only secondary shows.
  return (
    <span className={cx('ui-dt-stack', !given(sub) && 'is-phone-only')}>
      <span className="ui-dt-main">{v}</span>
      {given(sub) ? <span className={cx('ui-dt-sub', given(phone) && 'is-desk')}>{sub}</span> : null}
      {given(phone) ? <span className="ui-dt-sub is-phone">{phone}</span> : null}
    </span>
  );
}

/** A cell of the totals row, over every row the search and filters keep. */
export function totalContent<R extends Row>(
  how: Total<R> | undefined,
  rowsAll: R[],
  c: DataTableColumn<R>,
  ci: number,
  unitOf: (n: number) => string,
): React.ReactNode {
  // Numbers in Geist Mono, the words (「合計」「平均」「筆」) and the unit in the text font.
  if (ci === 0 && !how)
    return <span className="ui-dt-qty">{monoNums(tr('合計 {n} {unit}', { n: '\u0001', unit: unitOf(rowsAll.length) }), [format.number(rowsAll.length)])}</span>;
  if (typeof how === 'function') return how(rowsAll);
  if (how === 'sum' || how === 'avg') {
    const sum = sumOf(rowsAll.map((r) => Number(get(r, c.key)) || 0));
    const val = how === 'sum' ? sum : sum / (rowsAll.length || 1);
    const num = cellText({ ...(how === 'avg' && !c.format ? { ...c, decimals: 1 } : c), unit: undefined }, val);
    return (
      <span className="ui-dt-qty">
        {how === 'avg' ? <span className="ui-unit">{tr('平均')} </span> : null}
        {num}
        {c.unit ? (
          <>
            {' '}
            <span className="ui-unit">{c.unit}</span>
          </>
        ) : null}
      </span>
    );
  }
  return '';
}
