import * as React from 'react';
import { cx } from '../../internal/util';
import { format } from '../../format';
import { tr } from '../../i18n';
import { devWarn } from '../../internal/dev';
import { OTHER, SLICE } from '../DonutChart/DonutChart';

export interface BarListItem {
  /** The row's name: 「餐飲」, a merchant. Unique; also what onChange gives back. */
  label: string;
  /** Its amount, 0 or more. */
  value: number;
}

export interface BarListProps {
  /** The rows, largest first. */
  items: BarListItem[];
  /** What the list ranks, for screen readers: 「本月支出分類」. */
  label: string;
  /** Write amounts as money in this currency ('TWD'): NT$ 18,420. */
  currency?: string;
  /** After each amount when there is no currency: 「筆」「次」. */
  unit?: string;
  /** Decimals of the amounts. Default 0. */
  decimals?: number;
  /** 'category': each row in its category's color, in DonutChart's order (chart-1, 2, 3, 5, 6, 7; 「其他」 chart-4), so a
   *  list beside its donut matches it. 'single' (default): every bar chart-1, for rankings without fixed colors such as
   *  merchants. */
  colors?: 'single' | 'category';
  /** What each share is of. Default: the sum of items (give the whole when the list is a top 10 of more). */
  total?: number;
  /** The selected row's label (controlled); null for none. */
  value?: string | null;
  /** A row was picked (a click, Enter or Space): its label and item, e.g. to list that category's transactions. Without
   *  it the rows only show. */
  onChange?: (label: string, item: BarListItem) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** A ranking: each row its name, amount and share on one line, with a thin bar under it whose length is the row's
 *  value against the largest. Rows can be picked (to see that category's or merchant's transactions). */
export function BarList({ items, label, currency, unit, decimals = 0, colors = 'single', total, value, onChange, className }: BarListProps) {
  devWarn(
    () => items.some((i) => i.value < 0),
    'BarList',
    'a value is negative, and a bar cannot be shorter than nothing: it shows as 0. Rank amounts that are 0 or more; for money in and out use BarChart with signColors="money".',
  );
  const rows = items.map((i) => ({ ...i, value: Math.max(0, i.value) }));
  const sum = total ?? rows.reduce((s, r) => s + r.value, 0);
  const max = Math.max(0, ...rows.map((r) => r.value));
  const amount = (v: number) => (currency ? format.money(v, { currency }) : format.number(v, decimals) + (unit ? ' ' + unit : ''));
  const share = (v: number) => (sum > 0 ? format.percent((v / sum) * 100, 1) : '-');
  const other = tr('其他');
  let k = 0;
  const color = rows.map((r) => (colors === 'category' ? (r.label === other ? OTHER : SLICE[k++ % SLICE.length]) : 'var(--chart-1)'));
  return (
    <ul className={cx('ui-barlist', className)} aria-label={label}>
      {rows.map((r, i) => {
        const inner = (
          <>
            <span className="ui-barlist-top">
              <span className="ui-barlist-name">{r.label}</span>
              <span className="ui-barlist-amount">{amount(r.value)}</span>
              <span className="ui-barlist-share">{share(r.value)}</span>
            </span>
            <span className="ui-barlist-track" aria-hidden="true">
              {/* At least 4 px for any value above 0, so a 0.3 % row still shows a bar. */}
              <span className="ui-barlist-bar" style={{ width: max > 0 && r.value > 0 ? `max(4px, ${(r.value / max) * 100}%)` : 0, background: color[i] }} />
            </span>
          </>
        );
        return (
          <li key={r.label}>
            {onChange ? (
              <button type="button" className="ui-barlist-row" aria-pressed={value === r.label} onClick={() => onChange(r.label, r)}>
                {inner}
              </button>
            ) : (
              <span className="ui-barlist-row">{inner}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
