import * as React from 'react';
import { format, MINUS } from '../../format';
import { tr } from '../../i18n';
import { useFitText } from '../../internal/chart';
import { devWarn } from '../../internal/dev';
import { cx, digits, useCut } from '../../internal/util';
import { codeText } from '../InlineCode/InlineCode';
import { Tooltip } from '../Tooltip/Tooltip';

interface StatBase {
  /** What is measured: 「氣溫」. One line, cut with 「…」. */
  label: string;
  /** The figure, as a number. No value (null, undefined, NaN): a muted 「-」, read as 「無資料」. Never 0 for a missing
   *  reading. */
  value: number | null | undefined;
  /** Written after the number: °C, %, 人. Not with format 'money'. */
  unit?: string;
  /** 'money' writes NT$ 1,280. Default 'number'. Never abbreviated. */
  format?: 'number' | 'money';
  /** For money. Default: the locale's currency (TWD). */
  currency?: string;
  /** Digits after the decimal point, for the figure and delta. Default 0 (1 with unit="%"). */
  decimals?: number;
  /** The difference from the reading before, in the figure's own unit: 0.3 writes 「+0.3 °C 較上次」. */
  delta?: number;
  /** What delta compares with. Default 「較上次」. */
  compareLabel?: string;
  /** Which way is better: colors delta and adds 「（改善）」 or 「（變差）」. Leave it out when neither is (a temperature). */
  direction?: 'up' | 'down';
}

/** One figure of a StatList. tone colors the figure and its note; it needs a note, as color alone says nothing to
 *  people who cannot see it. */
export type StatItem = StatBase &
  (
    | {
        /** 'warning' or 'danger': the figure needs attention. */
        tone: 'warning' | 'danger';
        /** One line under the figure: why it needs attention, 「接近上限」. `backticks` are code. */
        note: string;
      }
    | {
        tone?: undefined;
        /** One muted line under the figure: 「上限 35 °C」. `backticks` are code. */
        note?: string;
      }
  );

export interface StatListProps {
  /** The figures, 2 to 4 of them. */
  items: StatItem[];
  /** Extra class on the root element. */
  className?: string;
}

const NONE = /^[^1-9]*$/;

function Stat({ item }: { item: StatItem }) {
  const { label, value, unit, format: fmt, currency, decimals = unit === '%' ? 1 : 0, delta, compareLabel, direction, tone, note } = item;
  const name = React.useRef<HTMLSpanElement>(null);
  const cut = useCut(name, label);
  const missing = value === null || value === undefined || Number.isNaN(value);
  const money = fmt === 'money';
  const text = (v: number) => (money ? format.money(v, { currency }) : format.number(v, decimals));
  const shown = missing ? '-' : text(value);
  const figure = React.useRef<HTMLElement>(null);
  useFitText(figure, [shown, unit]);
  // NT$ and the unit are words: the text font, small, as on KpiCard.
  const parts = /^(−?)([^\d−]*?)\s*(\d.*)$/.exec(shown);
  const size = delta === undefined || missing || Number.isNaN(delta) ? null : text(Math.abs(delta));
  const same = size !== null && NONE.test(size);
  const good = direction && !same && delta !== undefined ? delta > 0 === (direction === 'up') : undefined;
  return (
    <div className={cx('ui-stat', tone && !missing && 'is-' + tone)}>
      <dt>
        <Tooltip label={label} wrap describe={false} tap disabled={!cut}>
          <span ref={name} className="ui-stat-name" tabIndex={cut ? 0 : undefined}>
            {label}
          </span>
        </Tooltip>
      </dt>
      <dd ref={figure} className={cx('ui-stat-value', missing && 'is-missing')}>
        {missing ? (
          <>
            <span aria-hidden="true">-</span>
            <span className="ui-visually-hidden">{tr('無資料')}</span>
          </>
        ) : (
          <>
            <span className="ui-stat-num">
              {parts?.[2] ? (
                <>
                  {parts[1]}
                  <span className="ui-stat-word">{parts[2] + '\u00a0'}</span>
                  {parts[3]}
                </>
              ) : (
                shown
              )}
            </span>
            {unit && !money ? <span className="ui-stat-word ui-stat-unit">{'\u00a0' + unit}</span> : null}
          </>
        )}
      </dd>
      {size !== null && delta !== undefined ? (
        <dd className="ui-stat-under">
          <span className={cx('ui-stat-delta', good !== undefined && (good ? 'is-good' : 'is-bad'))}>
            {digits((same ? '' : delta > 0 ? '+' : MINUS) + size)}
            {unit && !money ? '\u00a0' + unit : null}
          </span>{' '}
          {(compareLabel || tr('較上次')) + (good === undefined ? '' : good ? tr('（改善）') : tr('（變差）'))}
        </dd>
      ) : null}
      {note ? <dd className="ui-stat-under ui-stat-note">{codeText(note)}</dd> : null}
    </div>
  );
}

/** A few figures side by side inside a Card: the label above, the number and its unit under it. Only space between
 *  them, no lines. Two columns when narrow. A figure that is a card of its own: KpiCard. */
export function StatList({ items, className }: StatListProps) {
  const n = items.length;
  // Even rows: 5 and 6 as threes, more as fours.
  const cols = n <= 4 ? n : n <= 6 ? 3 : 4;
  devWarn(n > 8, 'StatList', `${n} figures in one list are hard to compare. Use a DataTable, or keep the 2 to 4 that matter.`);
  return (
    <div className={cx('ui-stats', className)}>
      <dl className={'is-' + cols}>
        {items.map((item, i) => (
          <Stat key={i} item={item} />
        ))}
      </dl>
    </div>
  );
}
