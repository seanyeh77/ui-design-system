import * as React from 'react';
import { format, MINUS, plainMinus } from '../../format';
import { isZhTW, tr } from '../../i18n';
import { devWarn } from '../../internal/dev';
import { sumOf } from '../../internal/sum';
import { cx } from '../../internal/util';

export interface StatTerm {
  /** What the part is: 「收入」「支出」. */
  label: string;
  /** Its amount, as a number. */
  value: number;
  /** Added (default) or subtracted. The first term's '-' makes it negative. */
  op?: '+' | '-';
}

export interface StatEquationProps {
  /** What the result is: 「結餘」. */
  label: string;
  /** The parts, in order: [{ label: '收入', value: 85000 }, { label: '支出', value: 62300, op: '-' }]. */
  terms: StatTerm[];
  /** The result. Default: the sum of the terms; when given and not equal to it, a development warning. */
  result?: number;
  /** 'money' writes NT$ 85,000 (NT$ small before the result); 'percent' 1 decimal, pass unit="%". Default 'number'. */
  format?: 'number' | 'money' | 'percent';
  /** For money. Default: the locale's currency (TWD). */
  currency?: string;
  /** Written after every number: 人, ms, %. Not with format="money". */
  unit?: string;
  /** Digits after the decimal point for every number. Default 0 (money: the currency's; percent: 1). */
  decimals?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** The sign, the currency prefix and the digits of a formatted figure, so the prefix can be drawn small. */
function split(text: string): { sign: string; prefix: string; digits: string } {
  const m = /^(−?)([^\d−]*?)\s*(\d.*)$/.exec(text);
  return m ? { sign: m[1], prefix: m[2], digits: m[3] } : { sign: '', prefix: '', digits: text };
}

/** How a figure is computed: a label, the result as a big number, and under it one line with the formula
 *  (「= 收入 NT$ 85,000 − 支出 NT$ 62,300」). Only adding and subtracting. A block without its own card: put it in a
 *  Card or a Grid cell. */
export function StatEquation({ label, terms, result, format: fmt = 'number', currency, unit, decimals, className }: StatEquationProps) {
  const sum = sumOf(terms.map((t) => (t.op === '-' ? -t.value : t.value)));
  const dec = decimals ?? (fmt === 'percent' ? 1 : unit === '%' ? 1 : 0);
  devWarn(terms.length === 0, 'StatEquation', 'terms is empty. Give the parts the result is computed from, or use KpiCard for a single figure.');
  devWarn(
    () => result !== undefined && Math.abs(result - sum) > 0.5 * 10 ** -dec,
    'StatEquation',
    () => `result ${result} is not the sum of the terms (${sum}). Fix the terms or the result, or leave result out to show the sum.`,
  );
  devWarn(fmt === 'money' && !!unit, 'StatEquation', 'format="money" writes the currency; unit is ignored. Drop unit.');
  devWarn(fmt === 'percent' && !unit, 'StatEquation', 'format="percent" shows the number only; pass unit="%" for the % after it.');
  const value = result ?? sum;
  const showUnit = unit && fmt !== 'money' ? unit : '';
  const shown = (v: number) => {
    if (fmt !== 'money') return format.number(v, dec);
    if (decimals === undefined) return format.money(v, { currency });
    // Money with decimals: the digits follow decimals, the prefix stays the currency's.
    const p = split(format.money(v, { currency }));
    return p.sign + p.prefix + (p.prefix ? '\u00a0' : '') + format.number(Math.abs(v), decimals);
  };
  // Spoken: 「22,700 元」 for NT$ in zh-TW, as said aloud; other currencies as written.
  const spoken = (v: number) =>
    fmt === 'money' && isZhTW() && (currency ?? 'TWD') === 'TWD'
      ? tr('{n} 元', { n: format.number(v, decimals ?? 'money') })
      : shown(v) + (showUnit ? ' ' + showUnit : '');
  const res = split(shown(value));
  const sentence = tr('{label} {value}，等於{terms}', {
    label,
    value: spoken(value),
    terms: terms
      .map((t, i) => {
        const part = t.label + ' ' + spoken(t.value);
        if (i === 0) return t.op === '-' ? tr('負') + part : part;
        return (t.op === '-' ? tr('減') : tr('加')) + part;
      })
      .join(''),
  });
  return (
    <div
      className={cx('ui-stateq', className)}
      onCopy={(e) => {
        // Copied text has the hyphen minus, which spreadsheets read as a number.
        const sel = typeof window.getSelection === 'function' ? window.getSelection()?.toString() : '';
        if (!sel || !sel.includes(MINUS)) return;
        e.preventDefault();
        e.clipboardData.setData('text/plain', plainMinus(sel));
      }}
    >
      <span className="ui-visually-hidden">{sentence}</span>
      <div className="ui-stateq-label" aria-hidden="true">
        {label}
      </div>
      <div className="ui-stateq-value" aria-hidden="true">
        {res.prefix ? <span className="ui-stateq-prefix">{res.prefix}</span> : null}
        <span className="ui-stateq-num">{res.sign + res.digits}</span>
        {showUnit ? <span className="ui-stateq-unit">{showUnit}</span> : null}
      </div>
      <div className="ui-stateq-formula" aria-hidden="true">
        <span className="ui-stateq-op">=</span>
        {terms.map((t, i) => (
          <React.Fragment key={i}>
            {i > 0 || t.op === '-' ? <span className="ui-stateq-op">{t.op === '-' ? MINUS : '+'}</span> : null}
            <span className="ui-stateq-term">
              {t.label}{' '}
              <span className="ui-stateq-term-value">
                {shown(t.value)}
                {showUnit ? '\u00a0' + showUnit : ''}
              </span>
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
