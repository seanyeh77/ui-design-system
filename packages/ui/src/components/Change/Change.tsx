import { cx } from '../../internal/util';
import { format, MINUS } from '../../format';
import { tr } from '../../i18n';
import { TrendIcon } from '../../internal/glyphs';

export interface ChangeProps {
  /** The change or amount, signed: 1.85, −15, 52000. */
  value: number;
  /** 'market' (default): a price move, colored by direction with the market colors (red up, green down by default;
   *  setMarketColors('green-up') swaps them), with ▲ or ▼, read as 「上漲」「下跌」. 'money': an amount in or out, in the
   *  income or expense color, read by its sign. */
  kind?: 'market' | 'money';
  /** Digits after the decimal point. Default 2 for 'market', 0 for 'money'. */
  decimals?: number;
  /** After the number, with a space: '%', '元'. Ignored with currency. */
  unit?: string;
  /** Write the value as money in this currency ('TWD', 'USD'): +NT$ 52,000. */
  currency?: string;
  /** Extra class on the element. */
  className?: string;
}

/** The direction of a signed number: up above zero, down below, flat when it rounds to zero. */
export function changeDir(value: number, decimals: number): 'up' | 'down' | 'flat' {
  const r = Number(value.toFixed(decimals));
  return r > 0 ? 'up' : r < 0 ? 'down' : 'flat';
}

/** A signed number in color: a market move (▲ +1.85 %, read 「上漲 1.85 %」) or an amount in or out (+NT$ 52,000 in the
 *  income color, −NT$ 2,340 in the expense color). Its sign is always written; color only adds to it. */
export function Change({ value, kind = 'market', decimals, unit, currency, className }: ChangeProps) {
  const dec = decimals ?? (kind === 'money' ? 0 : 2);
  const dir = changeDir(value, dec);
  const abs = Math.abs(value);
  const body = currency ? format.money(abs, { currency }) : format.number(abs, dec) + (unit ? ' ' + unit : '');
  const sign = dir === 'up' ? '+' : dir === 'down' ? MINUS : '';
  const shown = sign + body;
  if (kind === 'money')
    return (
      <span className={cx('ui-change', 'is-' + dir, className)} data-kind="money">
        <span className="ui-change-num">{shown}</span>
      </span>
    );
  // Market: the arrow and the signed figure are shown; screen readers hear the word and the figure once
  // (「上漲 1.85 %」), not 「上漲 加 1.85」.
  const word = dir === 'up' ? tr('上漲') : dir === 'down' ? tr('下跌') : tr('持平');
  return (
    <span className={cx('ui-change', 'is-' + dir, className)} data-kind="market">
      <span aria-hidden="true">
        {dir !== 'flat' ? (
          <span className="ui-change-arrow">
            <TrendIcon up={dir === 'up'} />
          </span>
        ) : null}
        <span className="ui-change-num">{shown}</span>
      </span>
      <span className="ui-visually-hidden">{word + ' ' + body}</span>
    </span>
  );
}
